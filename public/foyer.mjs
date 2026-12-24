import * as T from '/vendor/three.module.js';
function manor41(){
 const area=document.querySelector('#castle-art'),home=document.querySelector('#landing');
 const still=matchMedia('(prefers-reduced-motion: reduce)');
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,2,.1,90);
 const view=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});
 view.domElement.setAttribute('aria-hidden','true');
 scene.background=new T.Color(0x102032);scene.fog=new T.FogExp2(0x142331,.033);
 const world=new T.Group();scene.add(world);
 const box=new T.BoxGeometry(),roof=new T.ConeGeometry(1,1,4),tree=new T.ConeGeometry(1,1,7);
 function part(parent,material,x,y,z,w,h,d,geo=box){
   const m=new T.Mesh(geo,material);m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m
 }
 const mat=color=>new T.MeshStandardMaterial({color});
 const stone=mat(0x736459),slate=mat(0x1a232e),dark=mat(0x080e11),trim=mat(0xb69b77),gold=new T.MeshBasicMaterial({color:0xffac50});
 const glass=[];
 part(world,dark,0,-.2,0,120,.4,70);
 for(let i=-1;i<=1;i++){
   const x=i*6,z=i?1:0,w=i?4:8,h=i?8:6;
   part(world,stone,x,h/2,z,w,h,4);
   part(world,slate,x,h+1.6,z,w*.81,3.6,3.6,roof).rotation.y=Math.PI/4;
   for(let j=0;j<=h;j+=2)part(world,trim,x,j,z,w+.19,.14,4.23);
   for(let a=1;a<h;a+=2)for(let b=1;b<w;b+=2){
     const u=x+b-w/2;
     part(world,slate,u,a,z+2,1.04,1.56,.14);
     if((a+b+i*3)%5!==0)glass.push(part(world,gold,u,a,z+2.1,.78,1.28,.08));
     part(world,dark,u,a,z+2.19,.07,1.36,.06);part(world,dark,u,a+.16,z+2.19,.84,.075,.05);
   }
 }
 part(world,dark,0,1.5,2.4,2.8,3,.6);part(world,slate,0,3.55,2.7,2.8,1.45,1.45,roof).rotation.y=Math.PI/4;
 for(const x of [-1.4,1.4])part(world,trim,x,1.5,3.42,.22,3,.22);
 for(let i=0;i<5;i++)part(world,stone,0,.29-i*.06,3.35+i*.34,3.4+i*.33,.12,.42);
 for(let i=0;i<42;i++)part(world,dark,(i%2?1:-1)*(10+(i*3.1)%9),3,9-(i*7.7)%27,2,6+i%9,2,tree);
 const moon=new T.MeshBasicMaterial({color:0xc2d7e2,fog:false});
 part(world,moon,-14,10,-16,3,3,3,new T.SphereGeometry(.5,28,16));
 for(const side of [-1,1]){
   part(world,stone,side*4.65,7,0,.92,3,.83);
   part(world,slate,side*4.65,8.52,0,1.12,.3,1.04);
   part(world,stone,side*3.1,.45,6,.49,.9,.49);
   part(world,gold,side*3.1,1.19,6,.34,.58,.34);
   part(world,slate,side*3.1,1.55,6,.62,.22,.62,roof);
   part(world,slate,side*.54,1.28,2.77,1.02,2.34,.1);
   part(world,gold,side*.12,1.24,2.89,.07,.17,.1);
   for(let j=0;j<20;j++){
     const x=side*(4+j*.48);
     part(world,dark,x,1,7,.068,2,.07);
     part(world,dark,x,2.14,7,.135,.38,.135,roof)
   }
   for(const y of [.5,1.7])part(world,dark,side*8.6,y,7,9.5,.1,.1);
 }
 for(let i=0;i<14;i++)part(world,slate,0,.02,5.2+i*.78,3.8,.05,.74);
 const lamp=new T.PointLight(0xff9b42,48,10);lamp.position.set(0,2,5);scene.add(lamp);
 const sky=new T.DirectionalLight(0xb3d9ff,2);sky.position.set(-5,9,4);scene.add(sky,new T.AmbientLight(0x9cbfee,.7));
 const shade=new T.Group();world.add(shade);
 part(shade,dark,0,-.21,0,.46,.59,.19);part(shade,dark,0,.18,0,.29,.35,.2,new T.SphereGeometry(.5));
 const rain=new T.BufferGeometry(),pts=new Float32Array(1800);
 for(let i=0;i<pts.length;i+=6){pts[i]=Math.random()*40-20;pts[i+1]=Math.random()*25;pts[i+2]=Math.random()*19;pts[i+3]=pts[i]-.07;pts[i+4]=pts[i+1]-.41;pts[i+5]=pts[i+2]}
 rain.setAttribute('position',new T.BufferAttribute(pts,3));
 const drops=new T.LineSegments(rain,new T.LineBasicMaterial({color:0x9abbcb,transparent:true,opacity:.32}));scene.add(drops);
 let frame=0,last=-100,which=-1;
 const visible=()=>!home.classList.contains('hidden')&&!document.hidden;
 function draw(t){
   frame=0;if(!visible())return;
   const move=!still.matches&&document.querySelector('#scene-speed').value!=='off';
   if(move)frame=requestAnimationFrame(draw);
   if(t-last<48&&move)return;last=t;
   const w=area.clientWidth,h=area.clientHeight;if(!w||!h)return;
   if(view.domElement.width!==w||view.domElement.height!==h){view.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
   const u=move?t/1000:0;
   camera.position.set(4*Math.sin(u*.15),4.6+.7*Math.sin(u*.22),Math.max(20,25/camera.aspect)+Math.cos(u*.17));camera.lookAt(0,4.4,0);
   sky.intensity=2+Math.max(0,1-(u%14-10)**2*13)*4;
   drops.position.y=-u*8%10;drops.visible=move;
   if(Math.floor(u/8)!==which){which=Math.floor(u/8);shade.position.copy(glass[Math.floor(Math.random()*glass.length)].position);shade.position.z+=.13}
   shade.visible=u%8>5.6;
   view.render(scene,camera);
 }
 function resume(){if(!frame&&visible())frame=requestAnimationFrame(draw)}
 new MutationObserver(resume).observe(home,{attributes:true,attributeFilter:['class']});
 new ResizeObserver(resume).observe(area);
 document.addEventListener('visibilitychange',resume);still.addEventListener('change',resume);
 document.querySelector('#scene-speed').addEventListener('change',resume);
 view.domElement.addEventListener('webglcontextlost',()=>view.domElement.hidden=true);
 view.domElement.addEventListener('webglcontextrestored',()=>{view.domElement.hidden=false;resume()});
 area.append(view.domElement);resume()
}
if(window.WebGL2RenderingContext)try{manor41()}catch{/* Keep the original illustration on unsupported devices. */}
