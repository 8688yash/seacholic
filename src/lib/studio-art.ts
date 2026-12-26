import type {StudioLayer,Placement} from "@/lib/studio";
const imageCache=new Map<string,Promise<HTMLImageElement>>();
function loadImage(src:string){
 let result=imageCache.get(src);
 if(!result){result=new Promise<HTMLImageElement>((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error("Could not read an artwork image."));img.src=src});imageCache.set(src,result);result.catch(()=>imageCache.delete(src))}
 return result;
}
export function readStudioFile(file:File):Promise<string>{
 return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error("Could not read the file."));reader.readAsDataURL(file)});
}
export async function renderStudioArt(layers:StudioLayer[],placement:Placement,width=768){
 const canvas=document.createElement("canvas");canvas.width=width;canvas.height=Math.round(width*1.25);
 const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Canvas is unavailable.");
 for(const layer of layers.filter(l=>l.placement===placement)){
  ctx.save();ctx.translate(layer.x*canvas.width,layer.y*canvas.height);ctx.rotate(layer.rotation*Math.PI/180);ctx.globalAlpha=layer.opacity;
  const w=layer.width*canvas.width;
  if(layer.kind==="image"&&layer.src){
   const image=await loadImage(layer.src);const h=w*image.naturalHeight/image.naturalWidth;
   ctx.drawImage(image,-w/2,-h/2,w,h);
  }else if(layer.kind==="text"&&layer.text){
   const font=layer.font==="serif"?"Georgia":layer.font==="mono"?"monospace":"Arial";
   ctx.font="700 100px "+font;const measured=ctx.measureText(layer.text).width||1;
   const fontSize=Math.min(w/measured*100,canvas.height*.3);
   ctx.font="700 "+fontSize+"px "+font;ctx.fillStyle=layer.color||"#ffffff";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(layer.text,0,0,w);
  }
  ctx.restore();
 }
 return canvas;
}
export async function artworkFile(layers:StudioLayer[],placement:Placement){
 for(const width of [1200,1000,800]){
  const canvas=await renderStudioArt(layers,placement,width);
  const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/png"));
  if(blob&&blob.size<=4*1024*1024)return new File([blob],placement+".png",{type:"image/png"});
 }
 throw new Error("The print file is too large. Simplify the artwork and try again.");
}

