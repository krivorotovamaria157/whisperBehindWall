import * as T from '/vendor/three.module.js';

// Coordinates are the board's logical units. The floor projects back to its exact 413×320 hit grid.
export function makeStage(board,angle,onLost){
 const canvas=document.createElement('canvas');
 canvas.setAttribute('aria-hidden','true');canvas.className='dollhouse';
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFShadowMap;
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();onLost()});
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-206.5,206.5,160,-160,1,1000);
 const sun=new T.DirectionalLight(0xffdfac,2.25);
 sun.position.set(-90,-284,345);sun.target.position.set(206,-160,0);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-265,right:265,top:260,bottom:-260,near:100,far:900});
 sun.shadow.bias=-.0006;sun.shadow.normalBias=.3;sun.shadow.mapSize.set(1024,1024);
 scene.add(sun,sun.target,new T.HemisphereLight(0xffeeda,0x8999ba,1.9));
 const light=new T.SpotLight(0xffdc86,12000,74,.38,.76,1.8);
 scene.add(light,light.target);
 const ground=new T.Mesh(new T.PlaneGeometry(413,320),new T.ShadowMaterial({opacity:.43}));
 ground.position.set(206.5,-160,-.2);ground.receiveShadow=true;scene.add(ground);
 const sphere=new T.SphereGeometry(1,12,9),cube=new T.BoxGeometry(),cone=new T.CylinderGeometry(.63,1,1,12).rotateX(Math.PI/2);
 const mats=new Map();
 function mat(c){
   if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.72}));
   return mats.get(c);
 }
 function group(parent,x=0,y=0,z=0){
   const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
 }
 function part(g,geo,c,x,y,z,w,d,h){
   const mesh=new T.Mesh(geo,typeof c==='object'?c:mat(c));
   mesh.position.set(x,y,z);mesh.scale.set(w,d,h);
   mesh.castShadow=mesh.receiveShadow=true;g.add(mesh);return mesh;
 }
 const box=(g,...args)=>part(g,cube,...args),ball=(g,...args)=>part(g,sphere,...args);
 const brass=0xbe8a42,oak=0x613720,ink=0x211c22,steel=0xa9bbc0,ivory=0xffdb9e;
 const doors=Object.values(MANOR.doorMarks),walls=[],seen=new Set(),leaves=[];
 function wall(x,y,bx,by){
   const len=Math.hypot(bx-x,by-y);if(len<3)return;
   const key=[[x,y],[bx,by]].map(p=>p.map(Math.round).join(',')).sort().join(':');
   if(seen.has(key))return;seen.add(key);
   const cx=(x+bx)/2,cy=(y+by)/2;
   const mesh=box(scene,0x70472e,cx,-cy,3.8,len,2.2,7.6);
   mesh.rotation.z=Math.atan2(y-by,bx-x);
   const cap=box(scene,0xbf9055,cx,-cy,7.8,len,2.55,.65);cap.rotation.z=mesh.rotation.z;
   walls.push({x,y,bx,by,len,mesh,cap});
 }
 for(const [id,outline] of Object.entries(MANOR.outlines)){
   if(id.startsWith('z')&&id!=='z4')continue;
   outline.forEach(([x,y],i)=>{
     const [a,b]=outline[(i+1)%outline.length],len=Math.hypot(a-x,b-y),dx=(a-x)/len,dy=(b-y)/len;
     const gaps=doors.map(([u,v])=>({pos:(u-x)*dx+(v-y)*dy,dist:Math.abs((u-x)*dy-(v-y)*dx)}))
       .filter(g=>g.dist<2&&g.pos>0&&g.pos<len).sort((a,b)=>a.pos-b.pos);
     let start=0;
     for(const g of gaps){const stop=g.pos-7;if(stop>start)wall(x+start*dx,y+start*dy,x+stop*dx,y+stop*dy);start=g.pos+7}
     if(start<len)wall(x+start*dx,y+start*dy,a,b);
   });
 }
 for(const [x,y,a] of doors){
   const frame=group(scene,x,-y);frame.rotation.z=-a*Math.PI/180;
   const pivot=group(frame,-6.8);box(pivot,oak,6.8,0,3.4,13.6,1,6.8);box(pivot,brass,11,-.8,4,1.2,1.2,1.2);
   leaves.push({x,y,pivot});
 }
 const furniture=[];
 const block=(x,y,z,w,d,h,c)=>furniture.push([x,-y,z,w,d,h,c]);
 for(const [x,y,w,d] of [[137,46,16,36],[47,51,17,9],[247,24,31,9],[52,221,17,10],[184,189,19,10]]){
   block(x,y,6,w,d,1.4,0x89502d);
   for(const a of [-1,1])for(const b of [-1,1])block(x+a*(w*.5-1.6),y+b*(d*.5-1.6),3,1.6,1.6,6,oak);
   block(x,y,7.4,5,3,.6,ivory);
 }
 for(const [x,y] of [[116,256],[142,256],[168,256],[194,256],[309,24],[334,24],[31,99]]){
   block(x,y,4.2,24,5,8,oak);
   for(let j=0;j<10;j++)block(x-10+j*2.15,y-2.2,5,1.7,2,4+j%3,[0x872e20,0x41645b,0x8c7041][j%3]);
   block(x,y,8.7,25,6,1.2,brass);
 }
 for(const [x,y] of [[231,225],[266,215],[275,242],[263,161],[340,255],[359,267],[346,235],[311,65],[21,66]]){
   const crate=x>290;block(x,y,3,10,9,6,crate?oak:0x455929);
   block(x,y,6.2,9,8,.7,crate?brass:0x728442);
 }
 const props=new T.InstancedMesh(cube,new T.MeshStandardMaterial({roughness:.86}),furniture.length);
 furniture.forEach(([x,y,z,w,d,h,c],i)=>{props.setMatrixAt(i,new T.Matrix4().makeScale(w,d,h).setPosition(x,y,z));props.setColorAt(i,new T.Color(c))});
 props.castShadow=props.receiveShadow=true;scene.add(props);
 const faded=new T.MeshStandardMaterial({color:0xc39c6c,transparent:true,opacity:.18,depthWrite:false});
 const suits={sofia:0x287a77,anna:0xb84c32,marco:0x895337,johnson:0xb99957,william:0x3c5573,maniac:0x343238,butcher:0x80362c,ghost:0x7f9bbb};
 const actors=new Map();
 function figure(id,weapon){
   const root=group(scene),body=group(root,0,0,8),coat=suits[id]||oak;
   const phantom=id==='ghost',killer=phantom||id==='maniac'||id==='butcher';
   const face=killer?0xd4c6ab:0xe6a16c;
   const limbs=[];
   if(phantom){
     part(body,cone,0x657595,0,0,-1,5,4,11);
     for(let i=0;i<5;i++)part(body,cone,coat,i*2-4,1,-6,.8,1,4+i%3);
   }
   for(const sign of [-1,1]){
     const thigh=group(root,sign*1.35,0,8),calf=group(thigh,0,0,-3.6);
     if(!phantom){
       ball(thigh,0x433330,0,0,-1.7,1.16,1.16,2.4);
       ball(calf,ink,0,0,-1.7,1,1,2.1);box(calf,ink,0,-.55,-3.6,2.1,3,1.55);
     }
     const arm=group(body,sign*3.1,0,5),elbow=group(arm,0,0,-3.1);
     ball(arm,coat,0,0,-1.4,1.25,1.25,2.1);
     ball(elbow,coat,0,0,-1.15,1,1,1.8);ball(elbow,face,0,0,-2.8,.93,.92,.89);
     limbs.push({thigh,calf,arm,elbow,sign});
   }
   ball(body,coat,0,0,3,3.25,2.2,4.4);part(body,cone,ink,0,0,.7,3.4,2.3,.8);
   const head=group(body,0,-.2,8.4);
   ball(head,face,0,0,0,2.35,2.17,2.62);
   const hair=({anna:0xe19740,sofia:0x4d2723,johnson:0xa79981,ghost:0x273650})[id]||ink;
   ball(head,hair,0,.43,1.1,2.53,2.22,1.95);
   if(['sofia','anna','ghost'].includes(id))ball(head,hair,0,1.56,-.56,2.42,1.4,3);
   for(const s of [-1,1])ball(head,killer?0xa00000:ink,s*.93,-2,.15,.4,.29,.35);
   if(id==='sofia'){part(head,cone,0x91241f,0,0,2.6,3,3,2);part(head,cone,0xaa2f1e,0,-.4,1.9,4,4,.32)}
   if(id==='marco'||id==='johnson'){box(body,oak,0,2.25,3,4,2,5);box(body,brass,0,3.28,3,1,.4,4)}
   if(id==='butcher'){box(body,0xd3ac84,0,-2,2,4.5,.4,7);box(body,0x83271e,.83,-2.26,1,1,.2,3)}
   const hand=group(limbs[1].elbow,0,0,-2.7);
   if(id==='butcher'){
     box(hand,0xd06917,0,-.4,0,3.7,5,3);
     box(hand,steel,0,-6,0,.9,7,2);
     for(let i=0;i<6;i++)box(hand,ink,0,-3.6-i,1,1.15,.42,.55);
   }else if(id==='maniac'||['sword','shortSword','axe'].includes(weapon)){
     box(hand,steel,0,-3,0,.85,7,.6);box(hand,weapon==='axe'?steel:brass,0,weapon==='axe'?-5:-1,0,3,.65,1);
   }else if(weapon==='revolver'){box(hand,ink,0,-1.5,.5,1,4,1.4);box(hand,oak,0,0,-.6,1,1,2)}
   else if(weapon==='lantern'){box(hand,brass,0,0,-1,2,2,3);ball(hand,0xffed96,0,-1,-1,.86,.86,1)}
   return {id,root,body,head,limbs,weapon,x:0,y:0,yaw:0,phantom,hand};
 }

 let active=false,state,last=0,raf,prevAngle,size='',visible=true;
 const observer=new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)start()});
 observer.observe(board);
 const boardNode=document.querySelector('#game');
 const still=()=>document.body.matches('.economy,.still-manor')||matchMedia('(prefers-reduced-motion:reduce)').matches;
 function tick(time){
   raf=0;if(!active||!visible||document.hidden||boardNode.classList.contains('hidden'))return;
   start();
   if(time-last<32)return;
   last=time;
   const bounds=board.getBoundingClientRect();if(!bounds.width)return;
   const dim=board.clientWidth+'x'+board.clientHeight;
   if(dim!==size){
     renderer.setPixelRatio(Math.min(1.6,devicePixelRatio,1660/board.clientWidth));renderer.setSize(board.clientWidth,board.clientHeight,false);size=dim;
   }
   const tilt=Number(angle.value)*Math.PI/180;
   if(tilt!==prevAngle){
     camera.position.set(206.5,-160-500*Math.sin(tilt),500*Math.cos(tilt));camera.up.set(0,Math.cos(tilt),Math.sin(tilt));
     camera.lookAt(206.5,-160,0);camera.top=160*Math.cos(tilt);camera.bottom=-camera.top;
     camera.updateProjectionMatrix();prevAngle=tilt;
   }
   const tokens=new Map();
   for(const node of board.querySelectorAll('.map-room .token[data-piece]:not(.dead):not(.in-transit),.moving-piece[data-piece]'))tokens.set(node.dataset.piece,node);
   const spots=[],now=still()?0:time/1000;
   light.visible=false;
   for(const [key,f] of actors)if(!tokens.has(key)){scene.remove(f.root);actors.delete(key)}
   for(const [key,node] of tokens){
     const isHunter=key==='killer',p=state.players.find(v=>isHunter?v.role==='monster':v.id===key);
     if(!p||!p.position||p.escaped||!isHunter&&!p.hp){
       const old=actors.get(key);
       if(old){scene.remove(old.root);actors.delete(key)}
       continue;
     }
     const id=p.character;
     const weapon=p.inventory?.find(c=>['axe','sword','shortSword','revolver','lantern'].includes(c.kind))?.kind;
     let f=actors.get(key);
     if(!f||f.id!==id||f.weapon!==weapon){
       if(f)scene.remove(f.root);
       f=figure(id,weapon);actors.set(key,f);
     }
     const b=node.getBoundingClientRect(),x=(b.left+b.width*.5-bounds.left)/bounds.width*413,y=(b.top+b.height*.73-bounds.top)/bounds.height*320;
     const moving=node.classList.contains('moving-piece'),walking=moving&&!still(),dx=x-f.x,dy=y-f.y;
     const scale=Math.min(1.9,Math.max(.78,b.width/bounds.width*413/13))*(id==='butcher'?1.16:1);
     if(walking&&Math.hypot(dx,dy)>.1&&Math.hypot(dx,dy)<30)f.yaw=Math.atan2(dx,dy);
     if(!moving)f.yaw*=.77;
     f.x=x;f.y=y;spots.push({x,y});
     f.root.visible=b.width>0;f.root.scale.setScalar(scale);f.root.rotation.z=f.yaw;
     const beat=now*(p.hp===1?8:12),work=node.querySelector('.working-pose,.strike,.guard,.cheer,.hurt')||node.matches('.working');
     f.root.position.set(x,-y,f.phantom?2+1.3*Math.sin(now*3):walking?.6*Math.abs(Math.sin(beat)):0);
     f.body.rotation.x=(p.hp===1?.36:id==='maniac'?.28:.05)+(walking?.15:Math.sin(now*2)*.033);
     f.head.rotation.z=Math.sin(now*1.6+key.length)*.29;
     for(const {sign,thigh,calf,arm,elbow} of f.limbs){
       const cycle=walking?sign*Math.sin(beat):0;
       thigh.rotation.x=-cycle*.58*(p.hp===1&&sign===1?.28:1);
       calf.rotation.x=Math.max(0,cycle)*.75;
       arm.rotation.x=work?-1.35-Math.sin(now*14)*.72:cycle*.46-(isHunter?.64:.13);
       arm.rotation.y=-sign*(f.phantom?.97:.14);elbow.rotation.x=work?-.62:-.31;
     }
     f.hand.rotation.x=id==='butcher'?Math.sin(now*53)*.06:0;
     if(p.inventory?.some(c=>c.kind==='lantern')&&(!light.visible||key===state.youId)){
       light.visible=true;light.position.set(x,-y,15);light.target.position.set(x+32*Math.sin(now*.55+f.yaw),-y-25,0);
     }
   }
   for(const w of walls){
     const block=spots.some(p=>{
       const u=Math.max(0,Math.min(1,((p.x-w.x)*(w.bx-w.x)+(p.y+4-w.y)*(w.by-w.y))/(w.len*w.len)));
       return Math.hypot(w.x+u*(w.bx-w.x)-p.x,w.y+u*(w.by-w.y)-p.y-4)<11;
     });
     w.mesh.material=block?faded:mat(0x70472e);w.cap.material=block?faded:mat(0xbf9055);
   }
   for(const d of leaves){
     const open=spots.some(p=>Math.hypot(d.x-p.x,d.y-p.y)<15);
     d.pivot.rotation.z+=((open?1.5:0)-d.pivot.rotation.z)*.35;
   }
   renderer.render(scene,camera);
 }
 function start(){if(active&&!raf&&!document.hidden)raf=requestAnimationFrame(tick)}
 document.addEventListener('visibilitychange',start);
 board.prepend(canvas);
 return (s,on)=>{
   state=s;active=!!(s&&on);
   if(!active){cancelAnimationFrame(raf);raf=0;renderer.clear()}
   board.classList.toggle('volume',active);start();
 };
}
