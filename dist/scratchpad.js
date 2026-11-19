export function mountScratchpad(canvas,{onDirty=()=>{}}={}){
  if(!canvas?.getContext)return ()=>{};const ctx=canvas.getContext('2d');if(!ctx)return ()=>{};let drawing=false,last=null;
  function resize(){const ratio=Math.max(1,globalThis.devicePixelRatio||1),rect=canvas.getBoundingClientRect();const width=Math.max(280,Math.round(rect.width||canvas.clientWidth||320)),height=Math.max(180,Math.round(rect.height||canvas.clientHeight||220));if(canvas.width!==width*ratio||canvas.height!==height*ratio){const copy=document.createElement('canvas');copy.width=canvas.width;copy.height=canvas.height;copy.getContext('2d')?.drawImage(canvas,0,0);canvas.width=width*ratio;canvas.height=height*ratio;ctx.setTransform(ratio,0,0,ratio,0,0);ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=4;ctx.strokeStyle='#40392f';if(copy.width)ctx.drawImage(copy,0,0,copy.width,copy.height,0,0,width,height)}}
  const point=e=>{const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}};
  function down(e){drawing=true;last=point(e);canvas.setPointerCapture?.(e.pointerId);e.preventDefault()}
  function move(e){if(!drawing)return;const p=point(e);ctx.beginPath();ctx.moveTo(last.x,last.y);ctx.lineTo(p.x,p.y);ctx.stroke();last=p;onDirty();e.preventDefault()}
  function up(e){drawing=false;last=null;canvas.releasePointerCapture?.(e.pointerId)}
  resize();canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);globalThis.addEventListener?.('resize',resize);
  return ()=>{canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);globalThis.removeEventListener?.('resize',resize)};
}

export const scratchpadMarkup=()=>`<details class="scratchpad"><summary>✏️ Mở bảng nháp</summary><p>Viết nháp bằng ngón tay. Bảng nháp không ảnh hưởng việc chấm bài.</p><canvas id="scratchpad" aria-label="Bảng nháp ba cột Trăm, Chục, Đơn vị"></canvas><button type="button" class="text-btn" id="scratch-clear">Xóa bảng nháp</button></details>`;
