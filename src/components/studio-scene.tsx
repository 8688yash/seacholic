"use client";
import {useEffect,useRef,useState} from "react";
import * as THREE from "three";
import {OrbitControls} from "three/examples/jsm/controls/OrbitControls.js";
import {RoundedBoxGeometry} from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {type StudioShape,type Placement} from "@/lib/studio";

type Props={shape:StudioShape;color:string;art:Partial<Record<Placement,HTMLCanvasElement>>;view:Placement;mode:"3d"|"flat";zoom:number;grid:boolean};
function shirtOutline(long:boolean){
 const s=new THREE.Shape();
 s.moveTo(-.46,-.83);s.quadraticCurveTo(0,-.87,.46,-.83);
 s.lineTo(.48,.12);s.lineTo(.58,.02);
 if(long){s.lineTo(.83,-.55);s.lineTo(1.02,-.48);s.lineTo(.82,.36)}
 else{s.lineTo(.86,.19);s.lineTo(.76,.48)}
 s.quadraticCurveTo(.68,.58,.47,.65);s.lineTo(.22,.73);
 s.quadraticCurveTo(.18,.56,0,.56);s.quadraticCurveTo(-.18,.56,-.22,.73);
 s.lineTo(-.47,.65);s.quadraticCurveTo(-.68,.58,-.76,.48);
 if(long){s.lineTo(-1.02,-.48);s.lineTo(-.83,-.55);s.lineTo(-.58,.02)}
 else{s.lineTo(-.86,.19);s.lineTo(-.58,.02)}
 s.lineTo(-.48,.12);s.closePath();return s;
}
function line(points:THREE.Vector3[],color:number,opacity:number){
 return new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color,transparent:true,opacity}));
}
function model(shape:StudioShape,color:string,art:Props["art"]){
 const group=new THREE.Group();
 const fabric=new THREE.MeshStandardMaterial({color,roughness:.94,metalness:0,side:THREE.DoubleSide});
 const seam=new THREE.MeshStandardMaterial({color:new THREE.Color(color).multiplyScalar(.72),roughness:1});
 const mesh=(geo:THREE.BufferGeometry,mat:THREE.Material=fabric)=>{const m=new THREE.Mesh(geo,mat);m.castShadow=true;m.receiveShadow=true;group.add(m);return m};
 const apparel=typeof shape==="string"&&["tee","polo","hoodie","ziphoodie","sweatshirt","jacket"].includes(shape);
 if(apparel){
  const long=["hoodie","ziphoodie","sweatshirt","jacket"].includes(shape);
  const g=new THREE.ExtrudeGeometry(shirtOutline(long),{depth:.18,bevelEnabled:true,bevelThickness:.055,bevelSize:.045,bevelSegments:5,curveSegments:24});
  g.translate(0,0,-.09);mesh(g);
  const collar=new THREE.TorusGeometry(.215,.024,10,48,Math.PI*1.12);
  const c=mesh(collar,seam);c.position.set(0,.69,.14);c.rotation.z=Math.PI*.94;c.scale.y=.58;
  if(shape==="hoodie"||shape==="ziphoodie"){
   const hood=mesh(new THREE.SphereGeometry(1,32,20,0,Math.PI*2,0,Math.PI*.77));
   hood.scale.set(.31,.33,.23);hood.position.set(0,.81,-.11);
   const rim=mesh(new THREE.TorusGeometry(.235,.035,12,40),seam);rim.position.set(0,.82,.08);rim.scale.set(.92,1.08,1);
   if(shape==="hoodie"){
    const pocket=mesh(new RoundedBoxGeometry(.56,.23,.035,4,.04));pocket.position.set(0,-.52,.159);
   }
  }
  if(shape==="polo"){
   for(const side of [-1,1]){
    const collar=mesh(new RoundedBoxGeometry(.18,.21,.045,3,.02),seam);
    collar.position.set(side*.13,.56,.155);collar.rotation.z=side*.42;
   }
   const placket=mesh(new RoundedBoxGeometry(.055,.23,.02,2,.01),seam);placket.position.set(0,.42,.15);
  }
  if(shape==="ziphoodie"||shape==="jacket"){
   const zip=mesh(new THREE.BoxGeometry(.014,1.36,.012),seam);zip.position.set(0,-.08,.153);
  }
  group.add(line([new THREE.Vector3(-.43,-.77,.151),new THREE.Vector3(0,-.79,.151),new THREE.Vector3(.43,-.77,.151)],0x101b20,.38));
 }else if(shape==="mug"){
  const body=mesh(new THREE.CylinderGeometry(.47,.42,1.12,64,1,true));
  const inner=mesh(new THREE.CylinderGeometry(.425,.38,1.09,64,1,true),seam);
  const handle=mesh(new THREE.TorusGeometry(.29,.075,16,48));handle.position.set(.48,0,0);handle.rotation.y=Math.PI/2;
  const rim=mesh(new THREE.TorusGeometry(.45,.027,12,64));rim.rotation.x=Math.PI/2;rim.position.y=.56;
  void body;void inner;
 }else if(shape==="cap"){
  const crown=mesh(new THREE.SphereGeometry(.55,40,24,0,Math.PI*2,0,Math.PI/2));crown.scale.y=.85;crown.position.y=.03;
  const brim=mesh(new RoundedBoxGeometry(.85,.055,.55,4,.12));brim.position.set(0,.02,.45);
 }else if(shape==="shorts"){
  for(const side of [-1,1]){const m=mesh(new RoundedBoxGeometry(.42,1.2,.27,4,.08));m.position.x=side*.23}
  const waist=mesh(new RoundedBoxGeometry(.91,.14,.29,3,.04),seam);waist.position.y=.58;
 }else if(shape==="bag"){
  const bag=mesh(new RoundedBoxGeometry(.9,1.1,.25,5,.08));bag.position.y=-.19;
  const strap=mesh(new THREE.TorusGeometry(.34,.047,12,48,Math.PI));strap.position.y=.36;
 }else{
  const dims=shape==="phone"?[.65,1.29,.12]:shape==="coaster"||shape==="grip"?[.85,.85,.09]:[.94,1.34,.11];
  mesh(new RoundedBoxGeometry(dims[0],dims[1],dims[2],5,shape==="phone"?.09:.035));
  if(shape==="phone"){const camera=mesh(new RoundedBoxGeometry(.17,.22,.025,3,.04),seam);camera.position.set(-.18,.45,.075)}
 }
 const addArt=(placement:Placement,z:number,rotation:number,w:number,h:number,x=0,y=0)=>{
  const canvas=art[placement];if(!canvas)return;
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
  const material=new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});
  const m=mesh(new THREE.PlaneGeometry(w,h),material);m.castShadow=false;m.position.set(x,y,z);m.rotation.y=rotation;m.renderOrder=3;
 };
 if(apparel){
  addArt("front",.153,0,.70,.875,0,.03);
  addArt("back",-.153,Math.PI,.70,.875,0,.03);
  addArt("sleeve",.153,0,.19,.28,.65,.24);
 }else if(shape==="mug"){
  addArt("front",.476,0,.57,.71,0,0);addArt("back",-.476,Math.PI,.57,.71,0,0);
 }else{
  const z=shape==="phone"?.066:shape==="bag"?.133:shape==="cap"?.45:.061;
  addArt("front",z,0,.53,.66,0,shape==="cap"?.18:0);
  addArt("back",-z,Math.PI,.53,.66);
 }
 return group;
}
function disposeGroup(g:THREE.Object3D){
 g.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Line){o.geometry.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];for(const m of mats){if(m instanceof THREE.MeshBasicMaterial&&m.map)m.map.dispose();m.dispose()}}});
}
export default function StudioScene({shape,color,art,view,mode,zoom,grid}:Props){
 const host=useRef<HTMLDivElement>(null);
 const [fallback,setFallback]=useState(false);
 const sceneRef=useRef<{scene:THREE.Scene;group:THREE.Group;camera:THREE.PerspectiveCamera;controls:OrbitControls;floor:THREE.Group}|null>(null);
 useEffect(()=>{
  const el=host.current;if(!el)return;
  let renderer:THREE.WebGLRenderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:"high-performance"})}
  catch{setFallback(true);return}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  el.appendChild(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(34,1,.1,100);
  camera.position.set(0,.12,4.5);
  const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.enablePan=false;controls.minDistance=2.5;controls.maxDistance=8;controls.minPolarAngle=Math.PI*.28;controls.maxPolarAngle=Math.PI*.72;
  scene.add(new THREE.AmbientLight(0xcfe7ef,1.7));
  const key=new THREE.DirectionalLight(0xfff3df,3.1);key.position.set(3,4,5);key.castShadow=true;scene.add(key);
  const rim=new THREE.DirectionalLight(0x45dfd5,2.5);rim.position.set(-3,2,-3);scene.add(rim);
  const fill=new THREE.DirectionalLight(0xa0c7ff,1.4);fill.position.set(-4,0,3);scene.add(fill);
  const floor=new THREE.Group();const shadow=new THREE.Mesh(new THREE.PlaneGeometry(12,12),new THREE.ShadowMaterial({opacity:.24}));
  shadow.rotation.x=-Math.PI/2;shadow.position.y=-1.05;shadow.receiveShadow=true;floor.add(shadow);
  for(const radius of [1.08,1.16,1.32]){
   const ring=new THREE.Mesh(new THREE.RingGeometry(radius,radius+.007,96),new THREE.MeshBasicMaterial({color:0x3dafa8,transparent:true,opacity:.38,side:THREE.DoubleSide}));
   ring.rotation.x=-Math.PI/2;ring.position.y=-1.04;floor.add(ring);
  }
  scene.add(floor);
  const group=new THREE.Group();scene.add(group);sceneRef.current={scene,group,camera,controls,floor};
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()};
  const observer=new ResizeObserver(resize);observer.observe(el);resize();
  let frame=0;const animate=()=>{frame=requestAnimationFrame(animate);controls.update();renderer.render(scene,camera)};animate();
  return ()=>{cancelAnimationFrame(frame);observer.disconnect();controls.dispose();disposeGroup(group);disposeGroup(floor);renderer.dispose();renderer.domElement.remove();sceneRef.current=null};
 },[]);
 useEffect(()=>{
  const ref=sceneRef.current;if(!ref)return;
  for(const child of [...ref.group.children]){disposeGroup(child);ref.group.remove(child)}
  ref.group.add(model(shape,color,art));
 },[shape,color,art]);
 useEffect(()=>{
  const ref=sceneRef.current;if(!ref)return;
  ref.controls.enabled=mode==="3d";ref.floor.visible=grid&&mode==="3d";
  const distance=4.5/(zoom/100);
  const angle=view==="back"?Math.PI:view==="sleeve"?Math.PI*.42:0;
  ref.camera.position.set(Math.sin(angle)*distance,.12,Math.cos(angle)*distance);
  ref.controls.target.set(0,0,0);ref.controls.update();
 },[view,mode,zoom,grid]);
 if(fallback){
  const garment=["tee","polo","hoodie","ziphoodie","sweatshirt","jacket"].includes(shape);
  const canvas=art[view];
  return <div className="pro-scene pro-fallback" aria-label="Two-dimensional product preview">
   <svg viewBox="0 0 400 400" role="img" aria-label="Flat product preview" style={{transform:`scale(${zoom/100})`}}>
    {garment?<path d="M150 60 Q170 85 200 85 Q230 85 250 60 L292 75 L354 140 L310 174 L280 146 L280 345 Q200 358 120 345 L120 146 L90 174 L46 140 L108 75 Z" fill={color} stroke="#71858b" strokeWidth="2"/>:
     <rect x="110" y="45" width="180" height="310" rx={shape==="mug"?32:12} fill={color} stroke="#71858b" strokeWidth="2"/>}
    {canvas&&<image href={canvas.toDataURL()} x="151" y="115" width="98" height="123"/>}
   </svg><small>2D preview · 3D is unavailable on this device</small>
  </div>;
 }
 return <div className="pro-scene" ref={host} aria-label="Interactive three-dimensional product preview"/>;
}
