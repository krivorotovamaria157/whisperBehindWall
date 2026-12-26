import * as T from '/vendor/three.module.js';
function manor42(){
 const area=document.querySelector('#castle-art'),home=document.querySelector('#landing');
 const still=matchMedia('(prefers-reduced-motion: reduce)');
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,2,.1,80);
 const canvas=document.createElement('canvas');
 const context=canvas.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'low-power'});
 if(!context)return;
 const view=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
 view.domElement.setAttribute('aria-hidden','true');
 const house=new T.Group();scene.add(house);
 const texture=new T.TextureLoader().load('/assets/manor42.webp',resume);
 texture.colorSpace=T.SRGBColorSpace;
 const facade=new T.Mesh(new T.PlaneGeometry(38,16.53),new T.MeshBasicMaterial({map:texture}));
 house.add(facade);
 const silhouette=new T.Group();house.add(silhouette);
 const dark=new T.MeshBasicMaterial({color:0x15110d});
 for(const [w,h,y] of [[.23,.31,.22],[.46,.63,-.21]]){
   const part=new T.Mesh(new T.SphereGeometry(.5,12,10),dark);part.position.y=y;part.scale.set(w,h,.12);silhouette.add(part)
 }
 const windows=[[.393,.401],[.61,.393],[.724,.422],[.499,.363],[.39,.627]];
 const sky=new T.Mesh(new T.PlaneGeometry(40,19),new T.MeshBasicMaterial({color:0xb2d9ff,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));
 sky.position.z=.2;scene.add(sky);
 const buf=document.createElement('canvas');buf.width=buf.height=128;
 const ctx=buf.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64);
 grad.addColorStop(0,'#a5cfcd');grad.addColorStop(1,'#a5cfcd00');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
 const haze=new T.SpriteMaterial({map:new T.CanvasTexture(buf),opacity:.16,transparent:true,depthWrite:false});
 const fog=Array.from({length:10},(_,i)=>{const a=new T.Sprite(haze);scene.add(a);a.scale.set(8+i%4,1.3+i%3,1);a.position.set(0,-3-i%3,1+i%6);return a});
 const rain=new T.BufferGeometry(),pts=new Float32Array(4200);
 for(let i=0;i<pts.length;i+=6){pts[i]=Math.random()*40-20;pts[i+1]=Math.random()*24-9;pts[i+2]=Math.random()*14+.4;pts[i+3]=pts[i]-.07;pts[i+4]=pts[i+1]-.41;pts[i+5]=pts[i+2]}
 rain.setAttribute('position',new T.BufferAttribute(pts,3));
 const drops=new T.LineSegments(rain,new T.LineBasicMaterial({color:0xc2dcdf,transparent:true,opacity:.27}));scene.add(drops);
 let frame=0,last=-100,which=-1;
 const visible=()=>!home.classList.contains('hidden')&&!document.hidden&&!view.domElement.hidden;
 function draw(t){
   frame=0;if(!visible())return;
   const move=!still.matches&&!document.body.matches('.economy,.still-manor')&&document.querySelector('#scene-speed').value!=='off';
   if(move)frame=requestAnimationFrame(draw);
   if(t-last<48&&move)return;last=t;
   const w=area.clientWidth,h=area.clientHeight;if(!w||!h||!texture.image)return;
   if(view.domElement.width!==w||view.domElement.height!==h){view.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
   const u=move?t/1000:0;
   camera.position.set(.9*Math.sin(u*.15),.14*Math.sin(u*.23),Math.min(20,46/camera.aspect)-.51*Math.sin(u*.17));camera.lookAt(0,0,0);
   sky.material.opacity=Math.max(0,1-(u%17-10)**2*8)*.21;
   drops.position.y=-u*8%6;drops.visible=move;
   fog.forEach((v,i)=>v.position.x=(i-4.5)*3+2*Math.sin(u*.26+i));
   if(Math.floor(u/8)!==which){
     which=Math.floor(u/8);const [x,y]=windows[Math.floor(Math.random()*windows.length)];
     silhouette.position.set((x-.5)*38,(.5-y)*16.53,.1)
   }
   silhouette.visible=u%8>5.6;silhouette.rotation.z=.09*Math.sin(u*2);
   view.render(scene,camera);
 }
 function resume(){if(!frame&&visible())frame=requestAnimationFrame(draw)}
 new MutationObserver(()=>{
   if(home.classList.contains('hidden'))view.setSize(1,1,false);
   else resume();
 }).observe(home,{attributes:true,attributeFilter:['class']});
 new ResizeObserver(resume).observe(area);
 document.addEventListener('visibilitychange',resume);still.addEventListener('change',resume);
 document.querySelector('#scene-speed').addEventListener('change',resume);
 view.domElement.addEventListener('webglcontextlost',()=>view.domElement.hidden=true);
 view.domElement.addEventListener('webglcontextrestored',()=>{view.domElement.hidden=false;resume()});
 area.append(view.domElement);resume()
}
if(window.WebGL2RenderingContext)try{manor42()}catch{/* CSS keeps the illustration visible without WebGL. */}
