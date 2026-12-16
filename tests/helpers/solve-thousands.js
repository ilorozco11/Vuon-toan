// Use only the supplied task data, never the renderer or a precomputed path.
export function solveThousands(p) {
  const {kind,n,unit,values,desc,a,b,op}=p.params;
  if(kind==='exchange1000') return ['bind','bay-'+unit*10];
  if(kind==='read1000') return [...String(n)].map(x=>'digit-'+x);
  if(kind==='place1000') return [100,10,1].map(w=>Math.floor(n/w)%10*w).filter(Boolean).map(v=>'tile-'+v);
  if(kind==='compare1000') return [values[0]===values[1]?'eq':values[0]<values[1]?'lt':'gt'];
  if(kind==='order1000') return values.map((_,i)=>i).sort((i,j)=>(desc?-1:1)*(values[i]-values[j])).map(i=>'car-'+i);
  if(kind==='round1000') return values.flatMap((v,i)=>v%unit===0?['car-'+i]:[]);
  const path=p.initial.sign?[]:[op===1?'in':'out'];
  for(const w of [1,10,100]) {
    const digit=Math.floor(b/w)%10, available=Math.floor(a/w)%10;
    if(op===-1 && digit>available) path.push('open-'+w*10);
    path.push(...Array(digit).fill('shift-'+w));
    if(op===1 && digit+available>=10) path.push('bind-'+w);
  }
  return path;
}
