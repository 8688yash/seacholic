"use client";
import {useEffect,useRef,useState} from "react";
import {Pause,Play} from "lucide-react";

export function HeroVideo(){
 const video=useRef<HTMLVideoElement>(null);
 const [playing,setPlaying]=useState(true);
 useEffect(()=>{
  const el=video.current;
  if(!el)return;
  if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)el.pause();
 },[]);
 function toggle(){
  const el=video.current;
  if(!el)return;
  if(el.paused)void el.play().catch(()=>setPlaying(false));
  else el.pause();
 }
 return <div className="campaign-photo campaign-video">
  <video ref={video} autoPlay loop muted playsInline preload="auto" aria-hidden="true"
   onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)}>
   <source src="/editorial/seacholic-hero.mp4" type="video/mp4"/>
  </video>
  <div className="campaign-photo-label"><span>THE STYLE EDIT</span><span>SEACHOLIC</span></div>
  <button type="button" className="campaign-video-toggle" onClick={toggle} aria-label={playing?"Pause hero video":"Play hero video"}>{playing?<Pause size={15}/>:<Play size={15}/>}</button>
 </div>;
}
