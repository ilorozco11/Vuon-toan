const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ALPHANUMERIC='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
const gfMultiply=(x,y)=>{let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11d);if((y>>>i)&1)z^=x}return z};
function divisor(degree){const result=Array(degree).fill(0);result[degree-1]=1;let root=1;for(let i=0;i<degree;i++){for(let j=0;j<degree;j++){result[j]=gfMultiply(result[j],root);if(j+1<degree)result[j]^=result[j+1]}root=gfMultiply(root,2)}return result}
function remainder(data,gen){const result=Array(gen.length).fill(0);for(const byte of data){const factor=byte^result.shift();result.push(0);for(let i=0;i<result.length;i++)result[i]^=gfMultiply(gen[i],factor)}return result}
function appendBits(bits,value,length){for(let i=length-1;i>=0;i--)bits.push((value>>>i)&1)}
function dataCodewords(text){const bits=[];appendBits(bits,2,4);appendBits(bits,text.length,9);for(let i=0;i<text.length;i+=2){const a=ALPHANUMERIC.indexOf(text[i]),b=i+1<text.length?ALPHANUMERIC.indexOf(text[i+1]):-1;if(a<0||b< -1)throw Error('Mã Hộ Chiếu có ký tự không hỗ trợ.');appendBits(bits,b<0?a:a*45+b,b<0?6:11)}appendBits(bits,0,Math.min(4,272-bits.length));while(bits.length%8)bits.push(0);const bytes=[];for(let i=0;i<bits.length;i+=8)bytes.push(bits.slice(i,i+8).reduce((n,b)=>n*2+b,0));for(let pad=0;bytes.length<34;pad++)bytes.push(pad%2?0x11:0xec);return bytes}
const bit=(value,index)=>((value>>>index)&1)!==0;

// QR Version 2-L: 34 data codewords + 10 Reed-Solomon correction codewords.
export function passportQrMatrix(passport){
 const text=String(passport).toUpperCase().replace(/[^A-Z2-7]/g,'');if(text.length!==26)throw Error('Mã Hộ Chiếu cần đủ 26 ký tự.');
 const data=dataCodewords(text),codewords=[...data,...remainder(data,divisor(10))],size=25;
 const modules=Array.from({length:size},()=>Array(size).fill(false)),func=Array.from({length:size},()=>Array(size).fill(false));
 const set=(x,y,dark)=>{if(x>=0&&x<size&&y>=0&&y<size){modules[y][x]=dark;func[y][x]=true}};
 const finder=(cx,cy)=>{for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const distance=Math.max(Math.abs(dx),Math.abs(dy));set(cx+dx,cy+dy,distance!==2&&distance!==4)}};
 finder(3,3);finder(size-4,3);finder(3,size-4);
 for(let i=0;i<size;i++){if(!func[6][i])set(i,6,i%2===0);if(!func[i][6])set(6,i,i%2===0)}
 for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(18+dx,18+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);
 const drawFormat=mask=>{const formatData=(1<<3)|mask;let rem=formatData;for(let i=0;i<10;i++)rem=(rem<<1)^((rem>>>9)*0x537);const value=((formatData<<10)|rem)^0x5412;for(let i=0;i<=5;i++)set(8,i,bit(value,i));set(8,7,bit(value,6));set(8,8,bit(value,7));set(7,8,bit(value,8));for(let i=9;i<15;i++)set(14-i,8,bit(value,i));for(let i=0;i<8;i++)set(size-1-i,8,bit(value,i));for(let i=8;i<15;i++)set(8,size-15+i,bit(value,i));set(8,size-8,true)};
 drawFormat(0);
 const payload=codewords.flatMap(byte=>Array.from({length:8},(_,i)=>bit(byte,7-i)));let index=0,up=true;
 for(let right=size-1;right>=1;right-=2){if(right===6)right=5;for(let vertical=0;vertical<size;vertical++){const y=up?size-1-vertical:vertical;for(let j=0;j<2;j++){const x=right-j;if(func[y][x])continue;let dark=index<payload.length?payload[index]:false;index++;if((x+y)%2===0)dark=!dark;modules[y][x]=dark}}up=!up}
 drawFormat(0);return modules;
}

export function passportSvg(passport){const matrix=passportQrMatrix(passport),size=matrix.length,cells=[];for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(matrix[y][x])cells.push(`<rect x="${x}" y="${y}" width="1" height="1"/>`);return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 ${size+8} ${size+14}" role="img" aria-label="Mã QR hộ chiếu ${esc(passport)}"><rect x="-4" y="-4" width="${size+8}" height="${size+14}" rx="1" fill="white"/><g fill="#211e19">${cells.join('')}</g><text x="${size/2}" y="${size+6}" text-anchor="middle" font-size="1.55" font-family="system-ui">${esc(passport)}</text></svg>`}
