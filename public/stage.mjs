import * as T from '/vendor/three.module.js';
import {suit53} from '/skin53.mjs?v=4';

// Coordinates are the board's logical units. The floor projects back to its exact 413×320 hit grid.
export function makeStage(board,angle,onLost){
 const canvas=document.createElement('canvas');
 canvas.setAttribute('aria-hidden','true');canvas.className='dollhouse';
 const context50=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
 if(!context50){onLost();return ()=>{}}
 const renderer=new T.WebGLRenderer({canvas,context:context50,alpha:true,antialias:true});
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
 const beam51=new T.Group();scene.add(beam51);
 for(let i=0;i<3;i++){
   const geo=new T.ConeGeometry(5+i*3,36,16,1,true);
   geo.translate(0,-18,0);geo.rotateX(.4);
   beam51.add(new T.Mesh(geo,new T.MeshBasicMaterial({color:0xffdb94,transparent:true,opacity:.028,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending})));
 }
 const ground=new T.Mesh(new T.PlaneGeometry(413,320),new T.ShadowMaterial({opacity:.43}));
 ground.position.set(206.5,-160,-.2);ground.receiveShadow=true;scene.add(ground);
 const sphere=new T.SphereGeometry(1,12,9),cube=new T.BoxGeometry(),cone=new T.CylinderGeometry(.63,1,1,12).rotateX(Math.PI/2);
 // Seeded quarter-sawn timber. Share one filtered texture across wooden props.
 const wood=document.createElement('canvas');wood.width=512;wood.height=128;
 const grain=wood.getContext('2d');grain.fillStyle='#efe4d9';grain.fillRect(0,0,512,128);
 for(let i=0;i<160;i++){
   grain.strokeStyle=i%4?'#4e220e25':'#ffffff77';grain.beginPath();
   for(let x=0;x<=512;x+=4)grain.lineTo(x,i*.81+Math.sin(x*.022+i*.013)*2+Math.cos(x*.06+i*.25)*.66);
   grain.stroke();
 }
 const timber=new T.CanvasTexture(wood);timber.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
 const mats=new Map();
 function mat(c){
   if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:c===steel?.34:.76,metalness:c===brass||c===steel?.48:0,map:[oak,0x70472e,0xbc8143].includes(c)?timber:null}));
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
 // Reuse material maps, including for occlusion transitions.
 function print43(draw){
   const el=document.createElement('canvas');el.width=el.height=256;
   draw(el.getContext('2d'));
   const tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;
   tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
   return tex;
 }
 const damask43=print43(g=>{
   g.fillStyle='#774d35';g.fillRect(0,0,256,256);
   g.strokeStyle='#c69258';g.lineWidth=2;
   for(let x=0;x<256;x+=32){
     g.strokeRect(x,0,32,256);
     for(let y=48;y<256;y+=80){
       g.beginPath();g.moveTo(x+16,y-28);g.bezierCurveTo(x-25,y+27,x+57,y+27,x+16,y-28);g.stroke();
       g.fillStyle='#4b372a';g.fillRect(x+14,y-6,5,12);
     }
   }
   for(let i=0;i<24;i++){
     g.fillStyle='rgba(38,23,13,.4)';g.fillRect(i*17%256,0,6,i*29%58);
   }
   g.strokeStyle='#301c17';g.beginPath();g.moveTo(185,0);g.lineTo(129,84);g.lineTo(147,92);g.lineTo(98,175);g.stroke();
   g.fillStyle='#482718';g.fillRect(0,201,256,55);g.fillStyle='#bd8549';g.fillRect(0,205,256,7);
 });
 const paper43=new T.MeshStandardMaterial({map:damask43,roughness:.83});
 const floors43=print43(g=>{
   for(let i=0;i<16;i++)for(let j=0;j<5;j++){
     g.fillStyle=['#a47750','#7b5439','#bc905a','#916041'][(i*7+j*3)%4];
     g.fillRect(i*16,j*64-(i%2)*32,15,63);
   }
 });
 const tile43=print43(g=>{
   g.fillStyle='#524438';g.fillRect(0,0,256,256);
   for(let i=0;i<8;i++)for(let j=0;j<8;j++){
     g.fillStyle=(i+j)%2?'#9b9280':'#554d47';g.fillRect(32*i,32*j,30,30);
   }
 });
 const rug43=print43(g=>{
   g.fillStyle='#712d22';g.fillRect(0,0,256,256);g.strokeStyle='#ce994d';
   for(const i of [4,10,26,34])g.strokeRect(i,i,256-2*i,256-2*i);
   g.translate(128,128);
   for(let i=0;i<16;i++){g.rotate(Math.PI/8);g.strokeRect(-52,-52,104,104)}
 });
 const inlays43=group(scene);inlays43.visible=false;
 for(const [x,y,w,h,map] of [[173,244,77,32,floors43],[173,244,42,19,rug43],[48,148,49,53,floors43],[48,148,25,42,rug43],[242,41,46,34,tile43],[148,134,64,18,floors43],[47,48,53,35,rug43]]){
   const floor=part(inlays43,ground.geometry,new T.MeshStandardMaterial({map,roughness:map===tile43?.41:.87}),x,-y,map===rug43?.06:0,w/413,h/320,1);
   floor.castShadow=false;
 }
 const doors=Object.values(MANOR.doorMarks),walls=[],seen=new Set(),leaves=[];
 function wall(x,y,bx,by){
   const len=Math.hypot(bx-x,by-y);if(len<3)return;
   const key=[[x,y],[bx,by]].map(p=>p.map(Math.round).join(',')).sort().join(':');
   if(seen.has(key))return;seen.add(key);
   const cx=(x+bx)/2,cy=(y+by)/2;
   const mesh=box(scene,paper43,cx,-cy,3.8,len,2.2,7.6);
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
 for(const [edge,[x,y,a]] of Object.entries(MANOR.doorMarks)){
   const frame=group(scene,x,-y);frame.rotation.z=-a*Math.PI/180;
   const pivot=group(frame,-6.8),knob55=group(pivot,11,0,4);box(pivot,oak,6.8,0,3.4,13.6,1,6.8);for(const side of [-1,1]){
     ball(pivot,brass,11,.88*side,4,.65,.6,.65);box(knob55,brass,-.7,1.31*side,0,1.85,.32,.38);
     for(const z of [1.35,5.4])box(pivot,brass,.55,.64*side,z,1.45,.44,.92);
   }

   for(const side of [-1,1]){
     box(frame,oak,side*7.3,0,4,1.3,3.8,8.5);
     box(frame,brass,side*7.3,0,8.2,1.9,4.1,.55);
   }
   for(const z of [1.4,5.5])box(pivot,brass,1,-.62,z,2.4,.28,.6);
   for(const side of [-1,1]){
      box(pivot,0x805034,6.8,side*.54,3.8,9.3,.14,4.2);
      box(pivot,brass,11,side*.83,4,1.9,.45,.38);
    }
    const crack=group(pivot,0,0,0);
    for(const side of [-1,1])for(let i=0;i<3;i++)
      box(crack,ink,8+i*.8,side*.67,5.6-i*1.6,.24,.08,2.1).rotation.y=i===1?.4:-.72;
    crack.visible=false;
    const marker=box(frame,new T.MeshBasicMaterial({color:0xffdc94}),0,0,9.4,12,1.1,.55);
    marker.visible=false;
    leaves.push({edge,x,y,pivot,knob55,crack,marker,angle:a*Math.PI/180,velocity:0});
 }
 let previewEdge;
 function peek(e){
   const dest=e.target.closest('.map-room.reachable')?.dataset.room;
   const start=board.querySelector('.map-room.current')?.dataset.room;
   previewEdge=start&&dest?[start,dest].sort().join('|'):null;
 }
 for(const evt of ['pointerover','focusin'])board.addEventListener(evt,peek);
 for(const evt of ['pointerleave','focusout','pointerdown'])board.addEventListener(evt,()=>{previewEdge=null});
 const doorway=new T.PointLight(0xffc36c,0,45,1.65);scene.add(doorway);
 const link23=new T.TorusGeometry(.62,.16,4,9);
 const rails=[];
 for(const [edge,[x,y,a]] of Object.entries(MANOR.doorMarks)){
   const barrier=group(scene,x,-y,0);barrier.rotation.z=-a*Math.PI/180;
   barrier.visible=false;
   for(let i=0;i<3;i++){
     const plank=group(barrier,0,0,3*i+2);
     const halves=[];
     for(const side of [-1,1]){
       const half=group(plank,side*4.25,0,0);halves.push(half);
       box(half,i===1?oak:0xbc8143,0,0,0,8.5,1.3,2.2);
       for(let tooth=0;tooth<3;tooth++)box(half,0xc98847,-side*4.22,0,tooth*.63-.6,.88,1.21,.36).rotation.y=side*(tooth-1)*.52;
     }
     plank.userData.halves=halves;
     for(const side of [-1,1]){
       const pin=box(halves[side===1?1:0],steel,side*2.55,-.72,.1,.61,.21,.65);
       pin.userData.nail46=true;
     }
   }
   const debris=group(scene,x,-y,0);debris.rotation.z=-a*Math.PI/180;
   const splinter=box(debris,oak,0,0,.4,9,1.6,.72);
   splinter.rotation.z=.24;
   const shards=group(debris);shards.visible=false;
   for(let j=0;j<7;j++)box(shards,j%2?oak:0xce935c,0,0,.4,1+j*.41,.55,.42);
   rails.push({edge,barrier,down:null,splinter,shards});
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

 // Joinery and stair treads stay in the shared furniture draw call.
 for(const [x,y] of [[121,39],[153,39],[121,55],[153,55],[45,62],[181,201],[252,35]]){
   block(x,y,4,8,7,1.3,0x793331);
   block(x,y+3,7,8,1,7,oak);
   for(const dx of [-3,3])for(const dy of [-2,2])block(x+dx,y+dy,2,1,1,4,oak);
 }
 for(let i=0;i<8;i++){
   block(72,113+i*3,4-i*.48,21,3,8-i*.96,0x92613a);
   for(const dx of [-10,10])block(72+dx,113+i*3,8-i,1,1,10,brass);
 }
 const fabric=[],lamps=[];
 const silk=new T.MeshStandardMaterial({color:0x782335,side:T.DoubleSide});
 const pleat=new T.PlaneGeometry(8,15,8,1);
 const pos=pleat.attributes.position;
 for(let j=0;j<pos.count;j++)pos.setZ(j,Math.cos(pos.getX(j)*Math.PI)*.52);
 pleat.computeVertexNormals();
 const windows=[[53,18],[138,18],[218,18],[309,18],[45,201]];
 // Two shared buffers, irrespective of how many motes and raindrops are visible.
 const rain=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xb1e5ff,transparent:true,opacity:.64,depthWrite:false}));
 const dust=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({color:0xffdf98,size:1.6,sizeAttenuation:false,transparent:true,opacity:.7,depthWrite:false}));
 for(const obj of [rain,dust]){
   obj.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(obj===rain?600:240),3).setUsage(T.DynamicDrawUsage));
   obj.frustumCulled=false;scene.add(obj);
 }
 const weather=document.querySelector('#cinema18');
 function atmosphere(t,storm){
   rain.visible=dust.visible=!!t&&weather.checked&&board.dataset.weather!=='off';
   if(!rain.visible)return;
   const drops=rain.geometry.attributes.position,flecks=dust.geometry.attributes.position;
   for(let i=0;i<100;i++){
     const [x,y]=windows[i%windows.length],z=2+(i*7.13+t*(16+storm*12+i%7))%14;
     const u=x+9*Math.sin(i*17)+z*(.06+.14*storm*Math.sin(t*.68));
     drops.setXYZ(i*2,u,-y-1.1,18-z);drops.setXYZ(i*2+1,u+.21,-y-1.1,16.3-z);
   }
   for(let i=0;i<flecks.count;i++){
     const p=lamps[i%lamps.length].bulb.position;
     flecks.setXYZ(i,p.x+12*Math.sin(i*17+t*.4),p.y+10*Math.cos(i*13+t*.23),3+(i*2.7+t*.85)%10);
   }
   drops.needsUpdate=flecks.needsUpdate=true;
 }
 for(const [x,y] of windows){
   block(x,y,9,23,1,17,0x6695aa);
   for(const d of [-11,0,11])block(x+d,y+1,9,1,1,18,oak);
   for(const z of [1,9,17])block(x,y+1,z,24,1,1,oak);
   for(const side of [-1,1]){
     const curtain=group(scene,x+9*side,-y-2,17);
     part(curtain,pleat,silk,0,0,-7,1,1,1).rotation.x=Math.PI/2;
     fabric.push(curtain);
   }
 }
 const shafts52=[];
 for(const [x,y] of windows)for(let j=0;j<9;j++){
   const a=x-9+j*2;
   shafts52.push(a,-y-2,16,a+1,-y-16,.5,a+1.6,-y-16,.5);
 }
 const rays52=new T.BufferGeometry();
 rays52.setAttribute('position',new T.Float32BufferAttribute(shafts52,3));
 const storm52=new T.Mesh(rays52,new T.MeshBasicMaterial({color:0xbce5ff,transparent:true,opacity:.08,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));
 scene.add(storm52);
 const glow=document.createElement('canvas');glow.width=glow.height=64;
 const ctx=glow.getContext('2d'),grad=ctx.createRadialGradient(32,32,1,32,32,32);
 grad.addColorStop(0,'#ffb757');grad.addColorStop(1,'#ffb75700');ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);
 const halo=new T.CanvasTexture(glow),pool=new T.PlaneGeometry(52,52);
 for(const [x,y] of [[101,65],[201,116],[27,158],[198,188],[285,204],[320,82]]){
   block(x,y,5,1.4,1.4,10,brass);
   const bulb=ball(scene,new T.MeshBasicMaterial({color:0xffdc87}),x,-y,11,2,2,2.4);
   const m=new T.MeshBasicMaterial({map:halo,transparent:true,opacity:.38,depthWrite:false,blending:T.AdditiveBlending});
   const patch=new T.Mesh(pool,m);patch.position.set(x,-y,.2);scene.add(patch);
   const reflection=new T.Mesh(pool,m);
   reflection.scale.set(.12,.61,1);reflection.position.set(x,-y-9,.31);
   reflection.rotation.z=.16;scene.add(reflection);
   lamps.push({m,bulb});
 }
 const shadow=group(scene,0,-19.2,0);
 const shade=new T.MeshBasicMaterial({color:0x151420,transparent:true,opacity:.76});
 ball(shadow,shade,0,0,11,2,1.3,2.4);ball(shadow,shade,0,0,5,3.8,1.6,5);
 // Rugs, inlaid frames and upholstered benches share the furniture draw call.
 for(const [x,y,w,d] of [[48,148,42,45],[166,239,57,19],[132,50,33,45]]){
   for(const [i,tone] of [0x412123,brass,0x762939,0x473236].entries())block(x,y,.06+i*.05,w-i*2.7,d-i*2.7,.08,tone);
   for(const s of [-1,1])for(let n=-4;n<=4;n++)block(x+n*w*.1,y+s*d*.51,.17,.6,2,.15,ivory);
 }
 for(const x of [25,63,79]){
   block(x,201,7,10,1,13,brass);block(x,202,7,8,1,11,0x24212a);
   block(x,202.6,8,3,.6,4,0xb87753);block(x,202.6,4,6,.6,3,0x624136);
 }
 for(const [x,y] of [[27,50],[189,190],[66,237]]){
   block(x,y,3,16,6,5,oak);block(x,y,6,16,6,2,0x23504b);
   block(x,y-3,8,16,2,7,0x23504b);
   for(const side of [-1,1])block(x+side*8,y,6,2,7,5,brass);
 }
 const shine29=windows.map(([x,y])=>{
   const m=new T.MeshBasicMaterial({map:halo,color:0xb1ddff,opacity:.2,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
   const patch=part(scene,pool,m,x,-y-14,.32,.54,.91,1);
   patch.castShadow=false;return patch;
 });
 // One draw for all streaks. Keep droplets on the glazing, not in the rooms.
 const rain58=new T.BufferGeometry(),drops58=new Float32Array(windows.length*16*6);
 rain58.setAttribute('position',new T.BufferAttribute(drops58,3).setUsage(T.DynamicDrawUsage));
 const streaks58=new T.LineSegments(rain58,new T.LineBasicMaterial({color:0xc2dcff,transparent:true,opacity:.32,depthWrite:false}));
 streaks58.frustumCulled=false;scene.add(streaks58);
 const visitor=group(scene);
 ball(visitor,ink,0,0,10,1.66,1.23,2.1);
 ball(visitor,ink,0,0,4,3.55,1.62,4.7);
 visitor.visible=false;
 const shelves23=new Map();
 const bench25=MANOR.rooms.find(r=>r.id==='s1');
 const panel25=group(scene,bench25.x*413-14,-bench25.y*320+9);
 box(panel25,0x243633,0,0,5,11,5,9);
 box(panel25,brass,0,-2.62,6,9,.35,4);
 const dial25=box(panel25,ink,0,-2.96,6,.47,.3,3);
 box(panel25,steel,4,0,13,.4,.4,10);
 const waves54=[0,1,2].map(()=>{
   const wave=new T.Mesh(new T.RingGeometry(.94,1,40),new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,color:0x84ffcc}));
   wave.position.set(4,0,18);panel25.add(wave);return wave;
 });
 const bulbs25=Array.from({length:5},(_,i)=>ball(panel25,brass,i*1.8-3.6,-2.7,2.4,.59,.49,.59));
 const lamp25=new T.PointLight(0xffaa52,0,49,1.8);
 scene.add(lamp25);
 for(const r of MANOR.rooms.filter(r=>r.search)){
   const x=r.x*413,y=r.y*320-13;
   const cupboard=group(scene,x,-y);
   box(cupboard,oak,0,0,5,14,4,10);
   box(cupboard,ink,0,-2.14,5,12,.3,8);
   box(cupboard,brass,0,-2.45,4.7,11,.5,.5);
   const doors=[-1,1].map(side=>{
     const hinge=group(cupboard,side*6.2,-2.7,5);
     box(hinge,0x895032,-side*3,0,0,6,.6,8.5);
     ball(hinge,brass,-side*5,-.6,0,.49,.5,.49);return hinge;
   });
   const tray=group(cupboard,0,-2.4,6);
   box(tray,0x71442d,0,-1.6,.57,10.3,.5,1.74);
   box(tray,brass,0,-1.88,.59,2.1,.13,.95);
   ball(tray,ink,0,-1.98,.65,.16,.12,.19);
   for(const side of [-1,1]){
     box(tray,oak,side*4.98,0,.62,.27,3,1.46);
     box(cupboard,brass,side*6.66,-2.12,5,.24,.46,9);
     for(const z of [-3,3])box(doors[side===1?1:0],brass,-side*3,-.36,z,4.82,.14,.12);
   }
   box(cupboard,oak,0,0,10.22,15.2,5.1,.62);
   box(cupboard,brass,0,-2.44,9.78,14.4,.22,.21);
   box(tray,oak,0,0,0,10,3,.6);
   for(let j=0;j<3;j++)box(tray,j===1?ivory:brass,j*3-3,0,.72,2,2,.75).rotation.z=j*.32;
   const slip=group(tray);
   box(slip,ivory,0,0,0,4,.23,5.6);box(slip,0x345348,0,-.15,0,3.54,.15,5.18);
   for(const a of [-1,1])box(slip,brass,0,-.26,0,.26,.12,3.1).rotation.y=a*.79;
   slip.visible=false;
   shelves23.set(r.id,{x,y,doors,open:0,tray,cupboard,slip});
 }
 const bulbs=Array.from({length:5},(_,i)=>ball(scene,new T.MeshBasicMaterial({color:0x493827}),41+i*3, -51,9,1,1,1));
 const aura=new T.PointLight(0xffa442,0,45,1.8);scene.add(aura);
 const sparks=new T.InstancedMesh(cube,new T.MeshBasicMaterial({color:0xffc15e}),14);
 sparks.frustumCulled=false;scene.add(sparks);
 const chandeliers=[[49,136],[147,58],[184,224]].map(([x,y])=>{
   const pivot=group(scene,x,-y,28);
   box(pivot,brass,0,0,-6,.48,.48,12);
   for(let i=0;i<4;i++){
     const a=i*Math.PI/2,dx=5*Math.cos(a),dy=5*Math.sin(a);
     box(pivot,brass,dx/2,dy/2,-12,Math.abs(dx)+.7,Math.abs(dy)+.7,.7);
     box(pivot,ivory,dx,dy,-10.7,.9,.9,2.4);
     ball(pivot,new T.MeshBasicMaterial({color:0xffe6a1}),dx,dy,-9,.52,.52,1);
   }
   const spill=new T.Mesh(pool,new T.MeshBasicMaterial({map:halo,color:0xffb467,transparent:true,opacity:.38,depthWrite:false,blending:T.AdditiveBlending}));
   spill.position.set(x,-y,.4);scene.add(spill);
   return {pivot,spill,x,y};
 });
 // Room-scale details share a single instance buffer. Coordinates match the board.
 const brassClock=(x,y)=>{
   block(x,y,8,7,5,16,oak);block(x,y+2.6,13,5,.3,5,ivory);
   block(x,y+3,14,.34,.45,2,ink);block(x+1,y+3,13,2,.4,.32,ink);
   block(x,y+2.7,5,.7,.5,6,brass);block(x,y+2.9,3,2,.6,2,brass);
 };
 brassClock(24,118); // К1
 for(const x of [24,48,72]){ // К2
   block(x,247,4,5,5,8,ivory);block(x,247,10,4,3,4,0xb7a58d);
   block(x,247,13,2.4,2.5,2.7,ivory);
 }
 for(let i=0;i<5;i++){ // К3
   block(108+6*i,133,2,4,4,4,0x35463d);
   block(108+6*i,133,6+i%2,2,2,5,0x638054);
 }
 block(190,187,8,6,4,2,ivory); // К4
 for(const d of [0,1])block(190,187,9.3,d?4:1,d?1:3,.4,0xa31c24);
 for(let i=0;i<6;i++)block(181+i*2,192,8.2,1.3,1.3,3,0x3e705c);
 for(let i=0;i<6;i++)block(119+i%2,246,1+i*1.1,8,5,1,[0x3b584b,0x733936,brass][i%3]); // К5
 block(44,49,10,20,7,8,ink); // С1
 for(let j=0;j<5;j++)block(39+j*3,52.7,12,1.6,.6,1.6,brass);
 for(const side of [-1,1])for(let i=0;i<3;i++){ // С2
   block(137+side*5,35+i*11,7,5,5,.5,ivory);
   block(137+side*13,35+i*11,3,6,7,5,oak);
   block(137+side*16,35+i*11,7,1,7,8,oak);
 }
 block(218,29,5,18,11,10,ink); // С3
 for(const x of [213,222]){block(x,29,11,6,6,2,steel);block(x,29,12,4,4,1,ink)}
 for(const x of [305,317,329])for(let k=0;k<3;k++){ // С4
   block(x,36,2.5+5*k,9,7,4.8,oak);block(x,39.6,3+5*k,4,.4,1,ivory);
 }
 for(let i=0;i<5;i++){ // С5
   block(237+i*9,108,5,7,6,7,0x813c25);block(237+i*9,108,11,5,5,7+i%3,0x30543d);
 }
 for(let i=0;i<7;i++)block(73+10*i,294+i%2*2,.4,8,5,.7,0x776b56); // З1
 for(const x of [179,204,229]){block(x,296,6,2,2,12,0x9b9a91);block(x,296,9,7,2,2,0x9b9a91)} // З2
 for(let i=0;i<4;i++){block(300+i*4,303,6,.8,1,12,oak);block(300+i*4,303,12,3,2,2,steel)} // З3
 for(let j=0;j<3;j++)for(let i=0;i<5;i++){ // З4
   block(235+i*5,245+j*4,2,4,3,4,0x234931);block(235+i*5,245+j*4,5,1,1,2,j?0xbd734c:ivory);
 }
 for(let i=0;i<9;i++){ // З5
   block(379,110+i*9,5,6,8,10,0x193828);block(380,110+i*9,11,2,3,1,0x91334a);
 }
 // Furnishings share a single instanced mesh with the existing scenery.
 const rug=(x,y,w,h,tone)=>{
   block(x,y,.19,w,h,.12,brass);
   block(x,y,.29,w-1,h-1,.12,tone);
   for(const side of [-1,1]){
     block(x+side*(w/2-2),y,.39,.45,h-4,.08,ivory);
     for(let j=0;j<7;j++)block(x+w*(j-3)/8,y+side*(h*.5+.6),.2,.6,1.2,.18,ivory);
   }
 };
 rug(47,153,25,32,0x733125);rug(143,50,37,48,0x29544b);rug(188,190,21,15,0x624139);
 // Framed landscapes in the gallery, bookcases and a reading desk.
 for(const x of [25,49,73]){
   block(x,203,8,15,1,11,brass);block(x,203.64,8,13,.4,9,0x486570);
   block(x,204,6,13,.24,5,0x2a4639);block(x+3,204,10,2,.4,2,ivory);
   for(let j=0;j<3;j++)block(x-5+j*2,204.3,7,1,.25,3+j,0x172b27);
 }
 for(const x of [111,131]){
   block(x,236,7,18,3,14,oak);
   for(let k=0;k<3;k++){
     block(x,238,1+k*4,18,3,.6,brass);
     for(let j=0;j<9;j++)block(x-8+j*2,238.7,3+k*4,1.66,1.5,2.4+(j%3)*.43,[0x72312a,0x173d36,0x906138,0x2a313c][(j+k)%4]);
   }
 }
 for(const x of [33,69,219,314]){
   block(x,19,7,17,1,13,oak);
   for(const side of [-1,1])for(const z of [4,10])if(x!==219||side!==1||z!==10)block(x+side*4,19.65,z,7,.35,5,0x668894);
   block(x,20,7,.5,.5,12,brass);
 }
 for(const x of [30,39,48]){block(x,59,3,6,3,5,0x523b2b);block(x,59,6,6,3,1,ivory)}
 for(const x of [158,172,186]){block(x,100,4,2,2,8,oak);block(x,100,9,4,4,2,brass)}
 for(let i=0;i<5;i++){
   block(319+i*3,40,12,2,2,4,0x37534a);block(319+i*3,40,15,.9,.9,2,brass);
   block(249+i*7,115,3,4,3,5,0x904339);block(249+i*7,115,7,6,5,4,0x296245);
 }
 // Brass inlays, flaking edges and garden gravel use the existing instanced batch.
 for(const [x,y] of [[47,153],[49,221],[177,100],[184,189],[119,246],[44,49],[137,46],[218,29],[317,36],[255,108]]){
   const z=Math.max(.4,...furniture.filter(([a,b,,w,d])=>Math.abs(a-x)<=w/2&&Math.abs(b+y)<=d/2).map(([,,z,,,h])=>z+h/2));
   for(let j=0;j<7;j++)block(x-3+j,y+Math.sin(j*x)*1.6,z+.08,.45+j%2,.34,.14,j%3===0?brass:oak);
   block(x,y,z+.45,3,2,.75,0x522922);block(x,y,z+.86,2.4,1.8,.12,ivory);
   block(x-.95,y,z+.97,.4,2,.19,brass);
 }
 for(const [x,y] of [[98,294],[245,226],[346,258],[260,161],[372,154]]){
   for(let j=1;j<=23;j++)block(x+Math.cos(j*2.4)*Math.sqrt(j)*3,y+Math.sin(j*2.4)*Math.sqrt(j)*2,.36,1+j%3,1,.48,[0x485538,0x866952,0x505751][j%3]);
 }
 const shafts37=new T.MeshBasicMaterial({color:0xb1d9ff,transparent:true,opacity:.055,depthWrite:false,blending:T.AdditiveBlending});
 const rays37=group(scene);
 for(const x of [33,69,219,314])for(const dx of [-4,4]){
   const ray=box(rays37,shafts37,x+dx,-32,7,5.8,27,3.8);ray.castShadow=ray.receiveShadow=false;ray.rotation.x=.44;
 }
 const grove=[[95,283],[274,227],[359,112],[377,178]].map(([x,y])=>{
   const tree=group(scene,x,-y,0);box(tree,oak,0,0,6,2,2,12);
   for(const side of [-1,1]){
     box(tree,oak,side*2,0,12,1.2,1.3,8).rotation.y=side*.62;
     ball(tree,0x24432f,side*4,0,16,5.6,5.5,5);
   }
   return tree;
 });
 const mist=Array.from({length:5},(_,i)=>{
   const cloud=new T.Mesh(pool,new T.MeshBasicMaterial({map:halo,color:0x9ecfd1,transparent:true,opacity:.23,depthWrite:false,blending:T.AdditiveBlending}));
   cloud.scale.set(2.4,.58,1);cloud.position.set(45+76*i,-285,3);scene.add(cloud);return cloud;
 });
 // Additional scenery uses the same instanced timber pass.
 for(let i=0;i<9;i++){
   block(102+10*i,228,.6,6,4,.2,i%2?ivory:0xb78d60);
   block(102+10*i,228,.78,.28,4,.1,oak);
   block(208+i*3,21,9,1,1,6,steel);
   block(208+i*3,21,12,.9,1,2,oak);
   block(228+i*9,292,4,4,1.3,8,0x697475);
   block(228+i*9,292,8,3,1.3,1,0x8c9382);
   block(228+i*9,291,5,.3,.3,4,ink);block(228+i*9,291,6,2,.3,.35,ink);
 }
 for(let i=0;i<7;i++){
   block(222+10*i,204,7,.7,.8,14,0x485e50);
   block(222+10*i,203,14,9.8,1,.6,0x476550);
   for(let j=0;j<4;j++)block(224+10*i+j,207,3+j%2,1.6,1.6,4+j,0x396040+j*0x080600);
 }
 for(const x of [25,31,37,43,49]){
   block(x,28,5,1.5,2,8,ink);block(x,28,9.3,3,2,.6,brass);
   block(x,28,10,1,1,1.5,0xaac780);
 }
 for(const side of [-1,1]){
   block(15,155+side*7,8,2,13,16,0x57351d);
   for(const z of [3,11])block(16,155+side*7,z,1,12,1,brass);
   block(17,155+side*2,7,1,1,2,brass);
 }
 const vapor38=Array.from({length:6},(_,i)=>{
   const cloud=new T.Mesh(pool,new T.MeshBasicMaterial({map:halo,color:0xecf5e1,transparent:true,opacity:.25,depthWrite:false}));
   scene.add(cloud);return cloud;
 });
 const roof38=group(scene);
 const glass38=new T.MeshBasicMaterial({color:0x9be5de,transparent:true,opacity:.105,depthWrite:false});
 for(const sign of [-1,1]){
   const sheet=box(roof38,glass38,251,-215+sign*7,16,64,15,.2);sheet.rotation.x=-sign*.24;sheet.castShadow=false;
 }
 // Distinct fixtures and upholstery in one instanced pass, clear of the doorways.
 const fabric42=[0x90392e,0x366164,0x3e4543,0x845d34,0x76302e,0x1a4b41,0x6a2e36,0x365764,0x705038,0x215240];
 MANOR.rooms.forEach((r,i)=>{
   const x=r.x*413,y=r.y*320;
   if(i<10){
     if(![0,3,6].includes(i))rug(x,y,18+i%3*3,13+i%2*4,fabric42[i]);
     for(let j=0;j<5;j++)for(const a of [-1,1]){
       block(x+j*3-6,y+a*4,.51,1.5,.61,.09,brass);
       block(x+j*3-6,y+a*3,.51,.51,1.4,.09,ivory);
     }
   }
 });
 // Hall grandfather clock, corridor mirror and a roll-top desk.
 block(27,139,8,7,4,16,oak);block(27,141.2,12,5,.42,5,ivory);
 const minute44=group(scene,27,-141.6,12),hour44=group(scene,27,-141.85,12),weight44=group(scene,27,-141.3,8);
 box(minute44,ink,0,0,.98,.25,.23,2.16);box(hour44,ink,0,0,.63,.39,.24,1.52);
 box(weight44,brass,0,0,-3,.24,.4,6);ball(weight44,brass,0,-.12,-6,1,.28,1);
 block(147,114,7,12,1,14,brass);const glass43=new T.WebGLRenderTarget(128,154),mirrorEye43=new T.PerspectiveCamera(39,10/12,.3,99);
 mirrorEye43.up.set(0,0,1);
 const silver43=box(scene,new T.MeshBasicMaterial({map:glass43.texture,color:0xb5cfd7}),147,-114.6,7,10,.53,12);
 // Visible only to the reflection camera, independent of game positions.
 const visitor48=group(scene,147,-130,6);
 ball(visitor48,ink,0,0,1,6,2,8);ball(visitor48,ink,0,0,8,2.4,2,3);
 visitor48.visible=false;
 let reflected43=-Infinity;
 function mirror43(time){
   const eye=orbit39.position;
   if(eye.y>=-115||Math.abs(aim39.x-147)>55||Math.abs(aim39.y+135)>48||time-reflected43<160)return;
   reflected43=time;
   const near=115+eye.y,depth=Math.abs(near);
   // Off-axis frustum through the four corners, with an eye behind the glass.
   mirrorEye43.position.set(eye.x,-115-near,eye.z);
   mirrorEye43.lookAt(eye.x,-116-near,eye.z);
   mirrorEye43.projectionMatrix.makePerspective(142-eye.x,152-eye.x,13-eye.z,1-eye.z,depth+.2,depth+105);
   mirrorEye43.projectionMatrixInverse.copy(mirrorEye43.projectionMatrix).invert();
   silver43.visible=false;const target=renderer.getRenderTarget();
   const phase48=time*.001%19;
   visitor48.visible=!still()&&phase48<2.8;
   visitor48.position.x=135+phase48*8;
   renderer.setRenderTarget(glass43);renderer.render(scene,mirrorEye43);visitor48.visible=false;renderer.setRenderTarget(target);silver43.visible=true;
 }
 for(let i=0;i<8;i++)block(143+i,115,10-i*.65,.92,.35,.36,ink);
 for(let i=0;i<12;i++)block(179+i,188,7, .77,3,1+Math.sin(i*.27)*2,oak);
 for(const [x,y] of [[47,48],[140,55],[182,189],[173,245]]){
   for(const a of [-1,0,1]){
     block(x+6+a*1.6,y-6,9,1,1,4,ivory);
     block(x+6+a*1.6,y-6,11.3,.58,.58,1,0xffac42)
   }
   block(x+6,y-6,7,5.3,1,.6,brass);block(x+6,y-6,4,.65,.65,6,brass);
 }
 for(let i=0;i<6;i++){
   block(226+4*i,28,8,2.4,2,2.6,i%2?steel:brass);
   block(325+4*i,39,4,3.8,5,7,oak);
   block(325+4*i,41.6,4,2,.3,1,brass);
   block(308+4*i,281,3,3.8,7,6,0x624632);
 }
 for(const [x,y] of [[100,279],[224,283],[371,176],[237,226],[266,117]]){
   for(let j=0;j<11;j++){
     const a=j*2.39,b=Math.sqrt(j)*1.8;
     block(x+Math.sin(a)*b,y+Math.cos(a)*b,1+j%4,2.4,2.4,2.5,j%3===0?0x675436:0x32512e);
     if(j%3===1)block(x+Math.sin(a)*b,y+Math.cos(a)*b,3+j%4,1.35,1.3,1.5,0xc45c46)
   }
 }
 const props=new T.InstancedMesh(cube,new T.MeshStandardMaterial({roughness:.86,map:timber}),furniture.length);
 furniture.forEach(([x,y,z,w,d,h,c],i)=>{props.setMatrixAt(i,new T.Matrix4().makeScale(w,d,h).setPosition(x,y,z));props.setColorAt(i,new T.Color(c))});
 props.castShadow=props.receiveShadow=true;scene.add(props);
 const faded=new T.MeshStandardMaterial({color:0xc39c6c,transparent:true,opacity:.18,depthWrite:false});
 const suits={sofia:0x287a77,anna:0xb84c32,marco:0x895337,johnson:0xb99957,william:0x3c5573,maniac:0x343238,butcher:0x80362c,ghost:0x7f9bbb};
 const actors=new Map();
 const trace55=group(scene);
 const scars55=Array.from({length:10},(_,i)=>{
   const material=new T.MeshBasicMaterial({transparent:true,opacity:.35,depthWrite:false,side:T.DoubleSide});
   const n=new T.Mesh(i%2?new T.RingGeometry(.87,1,24):new T.PlaneGeometry(1,1),material);
   trace55.add(n);return n;
 });

 // A separate lens follows public actor transforms without changing the map's hit grid.
 const portrait=new T.PerspectiveCamera(42,413/320,.2,190);
 portrait.up.set(0,0,1);
 const floor38=new T.Mesh(ground.geometry,new T.MeshStandardMaterial({roughness:.92,color:0xdfd5c7}));
 floor38.position.copy(ground.position);floor38.position.z=-.26;floor38.visible=false;scene.add(floor38);
 const blue38=new T.Color(0x97cfff);
 const orbit38=new T.PerspectiveCamera(54,413/320,.2,1100);
 orbit38.up.set(0,0,1);
 let last38=0,anchor38='',shadow38=0;
 const eye38=new T.Vector3(),aim38=new T.Vector3();
 const fog57=new T.FogExp2(0x152025,.0092);
 const orbit39=new T.PerspectiveCamera(49,413/320,.2,1200);
 orbit39.up.set(0,0,1);
 board.project54=(x,y,z)=>{
   const p=new T.Vector3(x,-y,z).project(orbit39);
   return [(1+p.x)*206.5,(1-p.y)*160];
 };
 const aim39=new T.Vector3(),eye39=new T.Vector3(),point39=new T.Vector3();
 const locks39=Array.from({length:5},(_,i)=>{
   const x=14+i*6,root=group(scene,x,-100,1),shackle=group(root,0,0,3);
   box(root,brass,0,0,1.9,4,2,3.8);box(root,0x261815,0,-1.1,2,.75,.3,1.7);
   for(const side of [-1,1])box(shackle,steel,side*1.35,0,1.2,.55,.55,2.4);
   box(shackle,steel,0,0,2.4,3.1,.55,.55);
   return {root,shackle,open:0};
 });
 const beacon39=[group(scene,351,-81,1),group(scene,23,-42,1)];
 for(const root of beacon39){
   box(root,steel,0,0,4,.9,.9,8);
   ball(root,new T.MeshBasicMaterial({color:0x9fffcb}),0,0,9,2,2,2);
 }
 function perspective39(time){
   const c=board.orbit39;
   if(!c){board.classList.remove("shoulder57");return false}
   const dt=still()?1:1-Math.exp(-Math.min(70,time-(c.last||time-16))/85);
   c.last=time;
   const follow54=board.observe54&&!still()&&!board.close43&&board.camera51!=='free'&&board.camera51!=='wide';
   const directing=board.camera51==='director';
   const target57=board.camera51==='shoulder'&&board.choosing57?.();
   const mode=target57?'wide':board.camera51==='shoulder'?'shoulder':directing||follow54?'film':board.camera51;
   const shot52=mode==='film'&&!still()&&!state.paused&&!board.close43&&board.cut52;
   const age52=shot52?(time-shot52.start)/shot52.ms:2;
   const focus52=age52>=0&&age52<1?Math.min(T.MathUtils.smoothstep(age52,0,.24),1-T.MathUtils.smoothstep(age52,.69,1)):0;
   if(mode&&mode!=='free'&&!board.close43){
     const key=directing||mode==='shoulder'?board.subject57:follow54?board.observe54:mode==='ally'?board.ally51:state.pendingAttack?.currentTargetId||(state.phase==='monster'?'killer':state.actingHeroId||state.youId);
     const actor=(mode==='film'||mode==='active')&&[...actors.values()].find(v=>v.moving41&&v.root.visible)||actors.get(key);
     const follow=mode!=='wide'&&actor?.root.visible&&Number.isFinite(actor.x);
     const rate=still()||target57?1:dt*.47;
     c.x+=((follow?actor.x:206.5)-c.x)*rate;c.y+=((follow?actor.y:160)-c.y)*rate;
     const zoom=mode==='film'?(state.pendingAttack?96:actor?.moving41?171:follow54?148:130):205;
     c.range+=((follow?zoom:477)-c.range)*rate;
     c.dirty=true;
   }
   if(!mode&&board.follow41&&!board.watch49&&!board.close43&&!still()){
     const moving=[...actors.values()].find(a=>a.moving41&&a.root.visible);
     const actor=moving||actors.get(state.phase==='monster'?'killer':state.actingHeroId||state.youId);
     if(moving)c.until41=time+950;
     const follow=actor&&actor.root.visible&&Number.isFinite(actor.x)&&(!c.until41||time<c.until41||state.pendingAttack);
     const rate=dt*.31;
     c.x+=((follow?actor.x:206.5)-c.x)*rate;c.y+=((follow?actor.y:160)-c.y)*rate;
     c.range+=((follow?state.pendingAttack?145:208:477)-c.range)*rate;
     c.dirty=true;
   }
   if((!mode||mode==='film')&&board.search42&&time-board.search42.at<1550&&!still()){
     const shelf=shelves23.get(board.search42.id);
     if(shelf){
       const v=Math.sin(Math.PI*(time-board.search42.at)/1550)*.62;
       c.frame42=[c.x+(shelf.x-c.x)*v,c.y+(shelf.y-c.y)*v,c.range+(148-c.range)*v];
       c.dirty=true
     }
   }else c.frame42=null;
   let [x,y,range]=c.frame42||[c.x,c.y,c.range];
   const shot54=!still()&&!board.close43&&(mode==='film'||!mode)&&!state.paused;
   const work54=shot54&&board.repair54;
   const phase54=work54?(time-work54.start)/work54.ms:2;
   const install54=phase54>=0&&phase54<1?Math.sin(Math.PI*phase54)**2:0;
   if(install54){
     x+=(panel25.position.x-x)*install54;y+=(-panel25.position.y-y)*install54;
     range+=(82-range)*install54;c.dirty=true;
   }
   const pan54=shot54&&board.find54?(time-board.find54.start)/board.find54.ms:2;
   const inspect54=pan54>=0&&pan54<1?Math.sin(Math.PI*pan54)**2:0;
   if(inspect54){
     const shelf=shelves23.get(board.find54.room);
     if(shelf){x+=(shelf.x-x)*inspect54;y+=(shelf.y-y)*inspect54;range+=(84-range)*inspect54;c.dirty=true}
   }
   let yaw=c.yaw+install54*.35-inspect54*.23+focus52*.37+(mode==='film'&&!still()&&!state.paused?.12*Math.sin(time*.00037):0),pitch=c.pitch+(Math.min(.56,c.pitch)-c.pitch)*Math.max(install54,inspect54), shot=(!mode||mode==='film')&&board.watch49;
   if(shot){
     const actor=actors.get(shot.key),elapsed=performance.now()-shot.at;
     if(elapsed>=shot.ms||!actor?.root.visible||board.close43||still()||!Number.isFinite(actor.x))board.watch49=null;
     else{
       const t=T.MathUtils.smoothstep(Math.min(elapsed,shot.ms-elapsed),0,440);
       x+=(actor.x-x)*t;y+=(actor.y-y)*t;range+=(Math.min(range,shot.range)-range)*t;c.dirty=true;
     }
   }
   if(focus52){
     x+=(shot52.x-x)*focus52;y+=(shot52.y-y)*focus52;
     range+=(shot52.zoom-range)*focus52;c.dirty=true;
   }
   if(mode==='film'&&!still()&&!board.close43&&range<215){
     const due=!c.ray56||Math.hypot(x-c.ray56.x,y-c.ray56.y)>5||Math.abs(c.yaw-c.ray56.yaw)>.2;
     if(due)c.ray56={x,y,yaw:c.yaw,offset:angle56(x,y,yaw,pitch)};
     c.bias56=(c.bias56||0)+(c.ray56.offset-(c.bias56||0))*dt*.48;
     yaw+=c.bias56;c.dirty=true;
   }else{c.bias56=0;c.ray56=null}
   let aimZ57=0;
   const subject=mode==='shoulder'&&!board.close43&&actors.get(board.subject57);
   const shoulder=!!(subject?.root?.visible&&Number.isFinite(subject.x)&&!state.paused);
   if(board.classList.contains('shoulder57')!==shoulder)board.classList.toggle('shoulder57',shoulder);
   if(shoulder){
     // The front of a figure is local -Y. Look past the right shoulder, along its heading.
     const size=subject.root.scale.z,angle=subject.root.rotation.z;
     const rightX=Math.cos(angle),rightY=Math.sin(angle);
     const forwardX=rightY,forwardY=-rightX;
     const p=subject.root.position;
     const back=22*size,side=5.8*size;
     eye39.set(p.x-forwardX*back+rightX*side,p.y-forwardY*back+rightY*side,p.z+20.5*size);
     x=p.x+forwardX*14*size+rightX*2.9*size;
     y=-(p.y+forwardY*14*size+rightY*2.9*size);
     aimZ57=p.z+9.4*size;
     c.soundYaw57=angle;c.dirty=true;range=55;
   }else{
     delete c.soundYaw57;
     eye39.set(x+range*Math.cos(pitch)*Math.sin(yaw),-y-range*Math.cos(pitch)*Math.cos(yaw),range*Math.sin(pitch));
   }
   if(!c.ready){orbit39.position.copy(eye39);aim39.set(x,-y,0);c.ready=true}
   const ease58=target57?1:shoulder?1-Math.pow(1-dt,.68):dt;
   orbit39.position.lerp(eye39,ease58);
   aim39.lerp(point39.set(x,-y,aimZ57),ease58);orbit39.lookAt(aim39);
   orbit39.updateMatrixWorld();cull55(orbit39);
   if(c.dirty||orbit39.position.distanceToSquared(eye39)>.001||!c.done){
     c.done=orbit39.position.distanceToSquared(eye39)<=.001;c.dirty=false;
     c.paint((x,y,z=0)=>{
       point39.set(x,-y,z).project(orbit39);
       return [(1+point39.x)*206.5,(1-point39.y)*160,point39.z];
     });
   }
   inlays43.visible=range<240;floor38.visible=true;
   if(!shoulder&&range<165&&!lean55&&!board.classList.contains('lite21'))mirror43(time);
   if(shoulder)scene.fog=fog57;
   renderer.render(scene,orbit39);
   scene.fog=null;inlays43.visible=false;floor38.visible=false;
   return true;
 }
 function texture39(){
   if(floor38.material.map)return;
   const surface=board.querySelector('.painting');
   if(surface?.naturalWidth){
     const texture=new T.Texture(surface);texture.colorSpace=T.SRGBColorSpace;texture.needsUpdate=true;
     texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
     floor38.material.map=texture;floor38.material.needsUpdate=true;
   }
 }
 function camera38(time){
   const c=board.camera38,v=document.getElementById('view38');
   if(!c||!v||v.hidden||state.paused||fight||time-last38<40)return;
   const out=document.getElementById('lens38'),ctx=out.getContext('2d');
   const personal=c.mode==='personal',f=personal&&actors.get(c.id);
   if(personal&&(!f?.root.visible||c.id==='killer'&&!state.killerPosition)){
     ctx.clearRect(0,0,out.width,out.height);anchor38='';return;
   }
   const target=personal?f.root.position:aim38.set(c.x,-c.y,0);
   const yaw=personal?f.root.rotation.z+.4:c.yaw,pitch=personal?.42:c.pitch,d=personal?39*f.root.scale.z:c.range;
   eye38.set(target.x+d*Math.cos(pitch)*Math.sin(yaw),target.y-d*Math.cos(pitch)*Math.cos(yaw),target.z+d*Math.sin(pitch)+(personal?7:0));
   const tag=personal?c.id:'free';
   orbit38.position.lerp(eye38,anchor38===tag?1-Math.exp(-(time-last38)/90):1);
   orbit38.lookAt(target.x,target.y,target.z+(personal?9:0));
   texture39();
   floor38.visible=true;renderer.render(scene,orbit38);floor38.visible=false;ctx.clearRect(0,0,out.width,out.height);ctx.drawImage(canvas,0,0,out.width,out.height);
   last38=time;anchor38=tag;
 }
 let shot34;
 board.addEventListener('skip36',()=>{
   shot34=null;
   const panel=document.getElementById('film34');if(panel)panel.hidden=true;
 });
 board.addEventListener('portrait34',e=>{
   const start=performance.now();shot34={...e.detail,start,last:0};
 });
 function film34(time,lite){
   if(!shot34)return;
   if(['personal','free'].includes(board.dataset.view38)){shot34=null;document.getElementById('film34').hidden=true;return}
   const {id,start,level,time:duration,last}=shot34,actor=actors.get(id);
   const screen=document.getElementById('film34'),out=document.getElementById('lens34');
   const u=(time-start)/duration;
   if(!screen||u>=1||still()||!actor?.root.visible||state.paused||state.status!=='playing'||fight||
     (id==='killer'&&!state.killerPosition)||boardNode.classList.contains('still34')){
     shot34=null;if(screen)screen.hidden=true;return;
   }
   if(time-last<(lite?100:45))return;
   shot34.last=time;
   const {x,y,z}=actor.root.position,k=actor.root.scale.x,angle=actor.root.rotation.z;
   const zoom=Math.min(1,Math.max(0,Math.min(u*4,(1-u)*4))),t=zoom*zoom*(3-2*zoom);
   const d=(54-t*(8+6*level))*k;
   const a=angle+.67+.32*u;
   const eye=eye36.set(x+d*Math.sin(a),y-d*Math.cos(a),z+(39-t*(12+level*3))*k);
   if(last)portrait.position.lerp(eye,1-Math.exp(-(time-last)/145));else portrait.position.copy(eye);
   portrait.lookAt(x,y,z+8*k);
   renderer.render(scene,portrait);
   const ctx=out.getContext('2d');ctx.clearRect(0,0,out.width,out.height);ctx.drawImage(canvas,0,0,out.width,out.height);
   screen.hidden=false;
 }
 // Elliptical sections run from the hem to the shoulders in local bone space.
 function sections24(rows){
   const positions=[],indices=[],n=24;
   for(const [j,[z,w,d,front=0]] of rows.entries())for(let i=0;i<n;i++){
     const a=i*Math.PI*2/n;
     positions.push(w*Math.cos(a),d*Math.sin(a)+front,z);
     if(!j)continue;
     const k=(j-1)*n+i,b=(j-1)*n+(i+1)%n;
     indices.push(k,b,b+n,k,b+n,k+n);
   }
   const geom=new T.BufferGeometry();
   geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));geom.setIndex(indices);geom.computeVertexNormals();
   return geom;
 }

 const damage24=new Map();
 let incident,shake;
 board.addEventListener('impact28',e=>{
   incident={...e.detail,time:performance.now()};
   if(incident.room)shake={room:incident.room,time:incident.time};
 });
 const broken27=new Map(),chase=new T.PerspectiveCamera(48,413/320,.35,500);
 function scars24(){
   for(const g of broken27.values())g.visible=false;
   for(const [edge,count] of Object.entries(state.doorDamage||{})){
     if(!MANOR.doorMarks[edge])continue;
     let g=broken27.get(edge);
     if(!g){
       const [x,y,a]=MANOR.doorMarks[edge];
       g=group(scene,x,-y,0);g.rotation.z=-a*Math.PI/180;
       for(let i=0;i<12;i++){
         const chip=box(g,i%2?oak:0xbc8143,(i%2?1:-1)*(3+i%6),Math.sin(i*17)*6,.4,4-i%3,.64,.65);
         chip.rotation.z=i*2.23;
       }
       broken27.set(edge,g);
     }
     g.visible=true;g.children.forEach((v,i)=>v.visible=i<count*3);
   }
   const marks=state.floorMarks||{};
   for(const [id,g] of damage24)g.visible=!!marks[id];
   for(const [id,m] of Object.entries(marks)){
     const r=MANOR.rooms.find(x=>x.id===id);if(!r)continue;
     let g=damage24.get(id);
     if(!g){g=group(scene,r.x*413+9,-r.y*320+6);damage24.set(id,g)}
     g.visible=true;
     for(const child of g.children)child.visible=!!m[child.name];
     for(const kind of Object.keys(m)){
       if(!['drawer','chair','lamp','wood','blood','shell','glass','window','steps'].includes(kind)||g.children.some(o=>o.name===kind))continue;
       const obj=group(g);obj.name=kind;
       if(kind==='drawer'){
         for(let j=0;j<6;j++){
           const a=j*2.4,x=-15+Math.cos(a)*5,y=6+Math.sin(a)*4;
           box(obj,j%2?ivory:0x987959,x,y,.3+j*.07,3.8,5.4,.09).rotation.z=a;
           box(obj,0x523b2b,x,y,.36+j*.07,2.6,.24,.05).rotation.z=a;
         }
         batch38(obj,'papers52');
       }else if(kind==='window'){
         box(obj,0x354854,-15,14,6,9,.48,11);
         for(let j=0;j<7;j++){
           const angle=j*.91;
           box(obj,steel,-15+Math.sin(angle)*2,13.6,6+Math.cos(angle)*2,.15,.2,4.4).rotation.y=angle;
         }
         batch38(obj,'glass45');
       }else if(kind==='steps'){
         for(let i=0;i<6;i++)ball(obj,0x382820,3+i*1.38,-9+i*2.15+i%2*1.6,.19,.54,1.12,.13).rotation.z=-.42;
         batch38(obj,'prints45');
       }else if(kind==='shell'){
         for(let j=0;j<3;j++){
           const casing=group(obj,-5+j*2.7,10+Math.sin(j*4)*2,.66);casing.rotation.z=j*2.1;
           ball(casing,ink,1.14,0,0,.29,.45,.45);
           box(casing,brass,-.84,0,0,.21,1.16,1.16);
           ball(casing,brass,0,0,0,1.36,.52,.52);box(casing,ivory,-1,0,0,.24,1,1);
         }
       }else if(kind==='glass'){
         for(let j=0;j<10;j++)box(obj,j%3?0x4ab3a4:ivory,-10+Math.sin(j*2.7)*j*.8,7+Math.cos(j*2.7)*j*.8,.58,.47,1.45,.25).rotation.z=j*.83;
         box(obj,0x236155,-9,6,.74,2.4,.95,1).rotation.z=.62;
       }else if(kind==='chair'){
         box(obj,oak,0,0,2,6,1,4);box(obj,oak,0,3,.6,6,7,1);
         for(const side of [-1,1])box(obj,oak,side*2,-2.5,3,.7,5,.7);
         obj.rotation.z=.62;
       }else if(kind==='lamp'){
         for(let j=0;j<5;j++)box(obj,ivory,-17+j,Math.cos(j*2)*2,.36,.83,1.2,.35).rotation.z=j;
       }else if(kind==='wood'){
         for(let j=0;j<3;j++)box(obj,oak,j*3-18,-7,.4,6,.86,.54).rotation.z=j*1.3;
       }else{
         for(let j=0;j<15;j++)ball(obj,0x701f1c,Math.cos(j*2.1)*(.46*j),-9+Math.sin(j)*5,.28,.14+j*.019,.26,.09);
         batch38(obj,'spatter52');
         for(let j=0;j<6;j++)ball(obj,0x651e19,Math.sin(j)*4,-11+j,.29,1.43-j*.18,1.01-j*.09,.14).castShadow=false;
       }
     }
   }
 }
 board.addEventListener('photo24',e=>{
   if(!active)return;
   const {ctx,x,y,width}=e.detail,focus=camera.clone();
   const h=width*413/640;
   const left=Math.max(0,Math.min(1-width,x-width/2)),top=Math.max(0,Math.min(1-h,y-h/2));
   focus.setViewOffset(413,320,left*413,top*320,width*413,h*320);
   try{
     renderer.render(scene,focus);
     ctx.drawImage(canvas,0,0,ctx.canvas.width,ctx.canvas.height);
   }finally{renderer.render(scene,camera)}
 });
 const mistMat=new T.MeshBasicMaterial({map:halo,color:0x69edff,transparent:true,opacity:.36,depthWrite:false,blending:T.AdditiveBlending});
 const veil=new T.MeshStandardMaterial({color:0x94bbd2,transparent:true,opacity:.7,roughness:.85});
 const exhaustMat=new T.MeshBasicMaterial({color:0xb6b8b2,transparent:true,opacity:.32,depthWrite:false});
 function joint(parent,x,y,z){
   const bone=new T.Bone();bone.position.set(x,y,z);parent.add(bone);return bone;
 }
 const prints35=Array.from({length:16},()=>{
   const mat=new T.MeshBasicMaterial({color:0x402817,transparent:true,opacity:0,depthWrite:false});
   const print=ball(scene,mat,0,0,.4,.72,1.66,.08);
   print.castShadow=print.visible=false;
   return print;
 });
 let nextPrint=0;
 const gates35=[0,1].map(()=>{
   const root=group(scene),hinge=group(root,-5,-.4,0);
   box(root,ink,0,0,8,10,.5,16);
   box(hinge,oak,5,0,8,10,.7,16);
   for(const z of [3,13])box(hinge,brass,5,-.5,z,10,.4,.7);
   ball(hinge,brass,8,-.7,8,.95,.8,.95);
   root.visible=false;
   return {root,hinge,at:-10};
 });
 const gears35=bulbs25.map((_,i)=>{
   const gear=group(panel25,i*2-4,-2.87,3.8);
   for(let j=0;j<3;j++)box(gear,brass,0,0,0,1.96,.29,.48).rotation.y=j*Math.PI/3;
   ball(gear,ink,0,-.17,0,.34,.23,.34);
   return gear;
 });
 const glow36=new Map();
 // One cached draw per rigid part. Keep eyelids, fingers and other articulated groups independent.
 const rigid38=new Map(),paint38=new T.MeshStandardMaterial({vertexColors:true,roughness:.72});
 const wood55=new T.MeshStandardMaterial({map:timber,vertexColors:true,roughness:.79});
 function batch38(group,key){
   // Static timber uses the same grain atlas. Preserve UVs when merging the meshes.
   const wood=group.children.filter(n=>n.isMesh&&!n.isSkinnedMesh&&n.geometry.index&&n.geometry.attributes.uv&&n.material.map===timber&&!n.material.transparent);
   if(wood.length>1)merge55(group,'wood55.'+key,wood,wood55);
   const parts=group.children.filter(n=>n.isMesh&&!n.isSkinnedMesh&&n.geometry.index&&!n.material.transparent&&!n.material.map);
   if(parts.length>1)merge55(group,key,parts,paint38);
 }
 function merge55(group,key,parts,material){
   const uv=[];
   if(!rigid38.has(key)){
     const positions=[],normals=[],colors=[],indices=[];
     for(const part of parts){
       part.updateMatrix();
       const geom=part.geometry.clone().applyMatrix4(part.matrix);
       const base=positions.length/3,attr=geom.attributes;
       positions.push(...attr.position.array);normals.push(...attr.normal.array);
       if(material===wood55)uv.push(...attr.uv.array);
       for(let j=0;j<attr.position.count;j++)colors.push(...part.material.color.toArray());
       for(const index of geom.index.array)indices.push(base+index);
       geom.dispose();
     }
     const mesh=new T.BufferGeometry();
     for(const [name,values] of Object.entries({position:positions,normal:normals,color:colors}))mesh.setAttribute(name,new T.Float32BufferAttribute(values,3));
     if(uv.length)mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
     mesh.setIndex(indices);mesh.computeBoundingSphere();rigid38.set(key,mesh);
   }
   group.remove(...parts);
   const one=new T.Mesh(rigid38.get(key),material);one.matrixAutoUpdate=false;one.castShadow=one.receiveShadow=true;group.add(one);
 }
 // One static batch per room. Moving details keep their own pivots.
 const flames48=[];
 for(const id of ['s1','k2','z4','k5']){
   const r=MANOR.rooms.find(room=>room.id===id);
   const c=group(scene,r.x*413+r.w*139,-r.y*320+r.h*96,0);
   box(c,oak,0,0,3,2,2,6);box(c,brass,0,0,6,4,4,.5);
   for(const side of [-1,1]){
     box(c,ivory,side,0,7.5,.7,.7,2.8);
     flames48.push(ball(c,new T.MeshBasicMaterial({color:0xffbf55}),side,0,9.5,.48,.48,1.2));
   }
 }
 const twilight47=new T.Color(0xacc7ff),signal47=new T.Color(0xff7857);
 const glint53=part(scene,pool,new T.MeshBasicMaterial({map:halo,color:0x96ceff,transparent:true,opacity:.35,depthWrite:false,blending:T.AdditiveBlending}),206,-160,.66,6,.86,1);
 glint53.rotation.z=.42;glint53.castShadow=glint53.receiveShadow=false;
 const bounce53=part(scene,pool,new T.MeshBasicMaterial({map:halo,color:0xffdf96,transparent:true,opacity:.38,depthWrite:false,blending:T.AdditiveBlending}),0,0,.61,.54,.32,1);
 bounce53.castShadow=bounce53.receiveShadow=false;
 const interiors45=group(scene),moving45=[],sets53=new Map();
 for(const r of MANOR.rooms){
   const g=group(interiors45,r.x*413,-r.y*320);
   const y=r.h*133,x=r.w*165;
   g.userData.radius55=Math.hypot(y,x)+22;
   // Architectural details are merged once into each room's rigid batch.
   const index56=MANOR.rooms.indexOf(r);
   if(r.id.startsWith('z')&&r.id!=='z4'){
     const rail=0x46514a;
     for(let j=0;j<7;j++){
       const px=(j-3)*2.5;
       box(g,rail,px,y*.79,3,.32,.38,6);
       ball(g,brass,px,y*.79,6.32,.37,.37,.61);
       ball(g,j%2?0x374837:0x52613b,px,y*.88,1.35+Math.sin(j),1.87,1.98,2.1);
     }
     for(const z of [1,5])box(g,rail,0,y*.79,z,16,.49,.39);
   }else{
     const fabric=[0x752f28,0x245449,0x443649,0x4c3a2f][index56%4];
     const w=Math.min(x*.55,13),d=Math.min(y*.49,9);
     box(g,fabric,0,0,.19,2*w,2*d,.09);
     for(const a of [-1,1]){
       box(g,brass,a*(w-.78),0,.26,.23,d*1.86,.04);
       box(g,brass,0,a*(d-.68),.26,w*1.87,.23,.04);
       for(let j=-4;j<=4;j++)box(g,ivory,a*(w+.4),j*d*.2,.2,1.1,.17,.08);
     }
     for(let j=0;j<8;j++)box(g,brass,Math.sin(j*.785)*3,Math.cos(j*.785)*3,.27,1.5,.4,.05).rotation.z=-j*.785;
     // A gilt miniature with a different skyline in each room.
     const left=-x*.55;
     box(g,oak,left,y*.91,7,9,.78,9);
     box(g,0x25313b,left,y*.91-.5,7,7,.25,7);
     ball(g,ivory,left+1.3,y*.91-.71,8.35,.86,.08,.86);
     for(let j=0;j<6;j++){
       const h=1.1+Math.abs(Math.sin(j*3.7+index56))*2.7;
       box(g,ink,left-2.6+j,y*.91-.77,3.55+h/2,.95,.1,h);
     }
     for(const a of [-1,1]){
       box(g,brass,left+a*4,y*.91-.84,7,.4,.36,8.4);
       box(g,brass,left,y*.91-.84,7+a*4,8.35,.36,.4);
     }
     if(r.id==='k1'||r.id==='k3'){
       for(let j=0;j<6;j++)box(g,j%2?oak:0x845431,x*.57,y*.25+j*1.85,j*.45+.32,9,1.85,.64+j*.9);
     }
   }
   // Parquet inlays, fluted wainscot and a stained-glass fanlight.
   for(const side of [-1,1]){
     box(g,brass,side*x*.91,0,.24,.21,1.8*y,.13);
     box(g,oak,side*x*.84,y,5,1.65,1.4,10);
     for(const z of [1,8.9,9.65])box(g,brass,side*x*.84,y,z,2.1,1.75,.42);
     for(let j=0;j<5;j++)box(g,j%2?oak:0x75472b,side*x*.81,y*(j-2)*.31,.21,.23,y*.36,.12).rotation.z=side*.51;
     for(let j=0;j<5;j++){
       const a=side*(j+.5)*.31;
       box(g,j%2?0x4c8387:0x923e29,Math.sin(a)*3.2,y,9+Math.cos(a)*3.2,1.16,.52,3.8).rotation.y=a;
       ball(g,brass,Math.sin(a)*5.24,y,9+Math.cos(a)*5.24,.91,.46,.43).rotation.y=a;
     }
   }
   box(g,brass,0,y,9,11,.74,.38);
   if(r.id==='k2'){
     for(let i=0;i<3;i++){
       const f=group(g,-x+9+i*11,y,8);f.rotation.y=i===2?.37:0;
       box(f,brass,0,0,0,10,1,13);box(f,ink,0,-.55,0,8.6,.3,11.4);
       ball(f,[0xa6593d,steel,oak][i],0,-.78,-3,3.2,.33,2);
       ball(f,0xb68768,0,-.84,1,1.8,.4,2.4);
       box(f,ivory,0,-1,-1,2.7,.45,.6);
       if(i===2)box(f,ink,.2,-1.34,.3,.38,.2,9).rotation.y=-.42;
       batch38(f,'frame45'+i);
     }
   }else if(r.id==='s3'){
     box(g,oak,x-13,y,6,25,5,1.5);box(g,steel,x-13,y+1,16,24,.5,.5);
     for(let i=0;i<5;i++){
       const a=x-22+i*4.4;
       box(g,brass,a,y+1,14,.62,.65,4);ball(g,i%2?steel:0x955632,a,y+1,11,1.6,.46,1.8);
       ball(g,0x651e17,a,y-1,6.81,.5+i*.19,.35,.08);
     }
     box(g,steel,x-10,y,7.8,5,.36,2).rotation.y=.3;box(g,ink,x-6,y,9,4,.65,.82).rotation.y=.3;
   }else if(r.id==='z2'){
     for(let j=0;j<3;j++){
       const a=-x+5+j*11;
       box(g,0x555952,a,y,3,5,2,6).rotation.y=.12*j;ball(g,0x555952,a,y,6,2.5,1,1.6);
       box(g,ink,a,y-1,4,.47,.3,3);box(g,ink,a,y-1,4.6,2.2,.3,.47);
       if(j===1)continue;
       ball(g,ink,a,y,9,2,1.2,1.4);ball(g,ink,a+1.5,y,10,1,1,1);
       box(g,brass,a+2.7,y,10,1,.6,.35);
       for(const side of [-1,1]){
         const wing=group(g,a,y+side*.65,9);ball(wing,ink,-.7,side*1.1,0,2.5,1.3,.5);
         moving45.push(t=>wing.rotation.x=side*(.35+Math.max(0,Math.sin(t+j))**8*Math.sin(t*21)));
       }
     }
   }else if(r.id==='s1'){
     box(g,ink,-x+5,y,6,12,2,12);
     for(const side of [-1,1]){
       const wheel=group(g,-x+5+3*side,y-1.6,7);
       ball(wheel,brass,0,0,0,2.45,.65,2.45);
       for(let i=0;i<6;i++)box(wheel,steel,0,0,0,.62,.6,6).rotation.y=i*Math.PI/6;
       box(wheel,oak,0,-.76,1,.6,.5,2);batch38(wheel,'wheel45');
       moving45.push(t=>wheel.rotation.y=t*side*(state.radio?.complete?2:.24));
     }
   }else if(r.id==='z5'){
     for(let j=0;j<4;j++){
       const a=x-2,b=y-j*15;
       box(g,oak,a,b,7,2,2,14).rotation.y=.08*j;
       for(let i=0;i<6;i++)ball(g,i%2?0x254437:0x16362c,a+Math.cos(i)*3,b+Math.sin(i)*3,14+i,4,4,5);
     }
   }else{
     // Brass wall sconces with a shaded cup.
     for(const side of [-1,1]){
       box(g,brass,x*side,y,4,.8,1,8);ball(g,oak,x*side,y,6,1.6,1.6,.8);
       ball(g,ivory,x*side,y,8,.69,.69,1.54);
     }
   }
   // A miniature still life at the edge of each room, outside the token lane.
   // Static room furnishings share the room batch and distance culling.
   if(!r.id.startsWith('z')||r.id==='z3'){
     const at=x*.53,back=y*.81;
     // Window muntins, fractured panes and broken plaster.
     for(const side of [-1,1]){
       box(g,oak,at+side*4.3,back,8,.47,.91,12);
       box(g,oak,at,back,8+side*5.7,9.3,.96,.62);
       for(const z of [-1,1]){
         const missing=(index56+side+z)%4===0;
         if(!missing)box(g,z>0?0x58728a:0x344c61,at+side*2,back,8+z*2.7,3.78,.16,5.04);
         else for(let j=0;j<3;j++)
           box(g,0x829ead,at+side*(1+j),back,8+z*(4.45+j*.24),1,.2,1.16).rotation.y=j*.36;
       }
     }
     box(g,brass,at,back-.32,8,.21,.53,11);
     box(g,oak,at,back-.38,8,8.5,.51,.42);
     for(let j=0;j<5;j++)box(g,0xa3b3b8,at-2+Math.cos(j*1.25),back-.27,10+Math.sin(j*1.25),2.28,.09,.078).rotation.y=-j*1.25;
     box(g,oak,at,back-.42,2,10,2,.75);
     for(let j=0;j<6;j++)box(g,j%2?0xa78a65:0xc2a787,at-4+j,back-j*.56,.23,.79,.64,.36).rotation.z=j*1.89;
     if(index56%3===0){
       const cx=-x*.68,cy=-y*.46;
       box(g,oak,cx,cy,6,4,3.4,12);
       box(g,ink,cx,cy-1.8,6,3,.27,8.4);
       for(const z of [1,11.1,14.4])box(g,brass,cx,cy,z,5.4,4,.32);
       ball(g,ivory,cx,cy-1.91,12,2.18,.34,2.18);
       box(g,ink,cx+.49,cy-2.25,12.46,.13,.16,1.58).rotation.y=.8;
       box(g,ink,cx,cy-2.25,11.26,.15,.13,1.7);
       const arm=group(g,cx,cy-2.11,9.6);
       box(arm,brass,0,0,-3,.16,.17,6);
       ball(arm,brass,0,0,-6,.78,.28,.78);
       moving45.push(t=>arm.rotation.y=.18*Math.sin(t*3.14));
     }
   }
   const vignette=group(g,x*.55,-y*.68,.28);
   const block=(...args)=>box(vignette,...args),oval=(...args)=>ball(vignette,...args);
   const red=0x9f4338,green=0x447158;
   switch(r.id){
     case 'k1':
       block(oak,0,0,7,6,3,14);oval(brass,0,-1.7,11,2.7,.3,2.7);oval(ivory,0,-2,11,2.25,.25,2.25);
       block(ink,0,-2.31,11.8,.22,.17,1.8);block(ink,.64,-2.35,11,1.36,.15,.23);
       {const arm=group(vignette,0,-1.9,8);box(arm,brass,0,0,-2,.21,.23,4);ball(arm,brass,0,0,-4,1,.4,1);
       moving45.push(t=>arm.rotation.y=.27*Math.sin(t*3.14))}break;
     case 'k2':
       block(steel,0,0,2.4,6,5,4.8);oval(ivory,0,0,6,3,1.6,1.6);oval(ivory,0,0,8.7,1.7,1.66,2.1);oval(ivory,0,-1.6,8.6,.33,.41,.58);break;
     case 'k3':
       for(let i=0;i<3;i++){block(i===1?red:oak,i*2,0,1.3+2.6*i,10-2*i,4,2.58);block(brass,i*2,-2.1,1.3+i*2.6,1.7,.3,.76)}break;
     case 'k4':
       block(oak,0,0,2,9,6,4);oval(ink,-2,0,4.8,1.1,1,1);oval(ivory,-1,0,7,.54,.42,2.5).rotation.y=.43;block(ivory,2,0,4.2,3,4,.2).rotation.z=.28;break;
     case 'k5':
       for(let j=0;j<7;j++)block([red,green,oak][j%3],0,0,j+.58,6,4,1).rotation.z=Math.sin(j)*.34;
       oval(brass,0,0,9.3,2.32,2.32,2.32);oval(green,0,-1.75,9.65,1.24,.81,1);break;
     case 's1':
       block(red,0,0,2.6,10,6,4);block(red,0,2,6,10,2,7);for(const d of [-1,1])oval(oak,d*5,0,5,1.2,3.8,1.5);oval(ivory,1,0,6,2,1,2);break;
     case 's2':
       oval(steel,0,0,1,4,3,.6);for(let i=0;i<6;i++)oval(i%2?red:green,Math.sin(i)*2,Math.cos(i)*1.6,2,1.2,1.3,1.3);oval(brass,0,0,3.3,1.5,1.5,1.5);break;
     case 's3':
       oval(steel,0,0,2.2,3.3,3.3,2.6);oval(ink,0,0,4.4,2.8,2.8,.3);block(oak,1,0,6,.45,.56,6).rotation.y=.46;break;
     case 's4':
       block(oak,0,0,2,10,5,4);for(let j=-1;j<2;j++){oval(j?green:red,j*3,0,6,1.31,1.31,1.96);block(brass,j*3,0,8,2,2,.56)}break;
     case 'z1':
       block(oak,0,0,5,1,1,10);for(const d of [-1,1])block(oak,d*2,0,7+d*1.6,8,1.3,2).rotation.y=d*.17;break;
     case 'z2':
       for(let i=0;i<8;i++){const a=i*Math.PI/4;oval(i%2?red:ivory,Math.cos(a)*2,Math.sin(a)*2,.6,.81,.81,.66)}break;
     case 'z3':
       for(let i=-1;i<=1;i++){block(oak,3*i,0,5,.54,.54,10).rotation.y=i*.16;block(steel,3.8*i,0,10,2.9,.68,i?2:4)}break;
     case 'z4':
       oval(red,0,0,2,3,3,2.4);for(let i=0;i<7;i++){const leaf=oval(green,Math.sin(i)*2,Math.cos(i)*2,6,.86,1,3.2);leaf.rotation.y=Math.sin(i)*.67;leaf.rotation.x=-Math.cos(i)*.67}break;
     case 'z5':
       oval(steel,0,0,3,1.5,1.5,3);oval(steel,0,0,6,5,5,1.2);oval(0x5b8796,0,0,6.6,4.45,4.45,.78);oval(ivory,0,0,8,1,1,1.5);break;
   }
   const alcove=group(g,-x*.59,y*.75,.25);
   const accent=[0x336059,0x815134,0x794139,0x45596b,0x647453][Number(r.id[1])-1];
   if(r.id==='k1'||r.id==='s5'){
     for(let j=0;j<6;j++){
       box(alcove,oak,0,j-3,j*.8,10,1.3,1.25);
       box(alcove,accent,0,j-3,j*.8+.69,5,1.27,.14);
       for(const side of [-1,1])box(alcove,brass,side*4,j-3,j*.8+2.6,.3,.3,4);
     }
   }else if(r.id[0]==='z'){
     for(let j=-2;j<=2;j++){
       box(alcove,oak,j*2,0,4,.45,.55,8);
       ball(alcove,accent,j*2,0,4+Math.sin(j)*2,1.6,1.3,2.1);
       ball(alcove,ivory,j*2,-1,5+Math.sin(j)*2,.66,.58,.67);
     }
     box(alcove,oak,0,0,7.8,10,.6,.6);
   }else{
     box(alcove,oak,0,0,6,11,1,12);
     box(alcove,brass,0,-.58,8,7,.2,6);box(alcove,accent,0,-.72,8,6.4,.15,5.4);
     ball(alcove,ivory,-1,-.9,9,1,.1,1);
     ball(alcove,ink,1,-1,6.7,2.3,.14,1.4);
     for(const z of [.3,4.7,12])box(alcove,oak,0,-1,z,11,3,.54);
     for(let j=-4;j<=4;j++)box(alcove,[accent,green,red,ivory][(j+4)%4],j,-1.45,2,1,1.6,3+Math.sin(j)).rotation.y=.06*j;
   }
   batch38(alcove,'alcove53'+r.id);
   batch38(vignette,'vignette51'+r.id);
   sets53.set(r.id,[alcove,vignette]);
   batch38(g,'interior45'+r.id);
 }
 const details46=group(scene);
 const rat46=group(details46);
 ball(rat46,0x665145,0,0,1.08,1.17,2.1,1);ball(rat46,0x765c4d,0,-1.92,.88,.86,1.1,.81);
 for(const side of [-1,1]){
   ball(rat46,0xbd8b72,side*.6,-1.63,1.57,.42,.3,.49);
   ball(rat46,ink,side*.47,-2.41,1.12,.15,.13,.16);
 }
 batch38(rat46,'mouse46');
 const tail46=group(rat46,0,1.55,.65);
 for(let i=0;i<6;i++)ball(tail46,0xa37e6e,Math.sin(i*.72)*.43,i*.64,0,.2-i*.02,.54,.15);
 batch38(tail46,'tail46');
 const leaf46=Array.from({length:11},(_,i)=>ball(details46,i%2?0xa48942:0x647035,0,0,0,1.15,.52,.09));
 const steam46=Array.from({length:7},()=>ball(details46,new T.MeshBasicMaterial({color:0xe9e0ca,transparent:true,opacity:.08,depthWrite:false}),0,0,0,1,1,1));
 const portrait46=group(details46,73,-202,15);
 box(portrait46,brass,0,0,0,11,.8,13);box(portrait46,ink,0,-.55,0,9,.36,11);
 ball(portrait46,0x805034,0,-.86,-3,3.7,.32,2.3);ball(portrait46,0xbf966f,0,-.84,1,2,.39,2.5);
 batch38(portrait46,'fall46');
 const spill46=new T.Mesh(pool,new T.MeshBasicMaterial({map:halo,color:0xffcc79,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 scene.add(spill46);
 // Two weighted joints per segment. Garment vertices are in the proximal bone's bind space.

 // Metallic fittings share geometry between every hinge on the board.
 for(const d of leaves){
   batch38(d.pivot,'hardware43');batch38(d.crack,'damage43');batch38(d.pivot.parent,'posts43');
 }

 function retire43(...figures){
   for(const f of figures){
     f.root.removeFromParent();
     f.root.traverse(n=>{if(n.isSkinnedMesh)n.skeleton.dispose()});
   }
 }

 const boot44=sections24([[-4.34,1.06,1.91,-.79],[-4.09,1.08,1.93,-.79],[-3.61,1.01,1.82,-.76],[-3.24,.96,1.29,-.39],[-2.83,.93,1],[-1.95,1.06,1.08]]);
 function figure(id,weapon){
   const root=group(scene),body=joint(root,0,0,8),coat=suits[id]||oak;
   const phantom=id==='ghost',killer=phantom||id==='maniac'||id==='butcher';
   const face=killer?0xd4c6ab:({anna:0xeab18b,william:0xc38d6c,johnson:0xb98062,marco:0xc48760,sofia:0xeab694})[id]||0xe6a16c;

   const limbs=[],hands37=[];
   if(phantom){
     part(body,cone,veil,0,0,-1,5,4,11);
     for(let i=0;i<5;i++)part(body,cone,coat,i*2-4,1,-6,.8,1,4+i%3);
   }
   for(const sign of [-1,1]){
     const thigh=joint(root,sign*1.35,0,8),calf=joint(thigh,0,0,-3.6);
     if(!phantom){
       part(calf,boot44,ink,0,0,0,1,1,1);
     }
     const arm=joint(body,sign*3.1,0,5),elbow=joint(arm,0,0,-3.1);

     ball(elbow,face,0,0,-2.8,.93,.92,.89);
     if(!phantom){
       ball(calf,0x382d2e,0,-.38,-.1,.92,.75,.93);
       ball(elbow,coat,0,.19,-.12,.84,.83,.94);
       for(let j=0;j<3;j++)box(calf,0xa88b69,0,-1.06,-2.35-j*.34,1.31,.14,.12).rotation.y=(j%2?1:-1)*.16;
       ball(elbow,brass,sign*.84,-.16,-1.95,.13,.15,.15);
     }
     if(!phantom)ball(arm,coat,0,0,-.33,1.04,1.06,1.26);
     if(!phantom){
       const hand37=group(elbow);hands37.push(hand37);
       ball(hand37,face,-sign*.71,-.53,-2.83,.34,.35,.55);
       for(let j=0;j<4;j++)ball(hand37,face,sign*(j-1.5)*.37,-.43,-3.39,.21,.33,.51-.04*j);
       box(hand37,brass,0,-.96,-1.98,.44,.22,.38);
       ball(calf,ink,0,-1.47,-3.66,1.08,1.22,.71);
       for(let i=0;i<3;i++)box(calf,0x936643,0,-1.18,-2.62-i*.27,1.22,.42,.12).rotation.z=i%2?.15:-.15;
       box(calf,0x261e1b,0,-.63,-4.22,2.12,3.14,.36);
     }
     limbs.push({thigh,calf,arm,elbow,sign});
   }
   const cut=({anna:.82,sofia:.85,marco:.98,johnson:1.05,william:.92,butcher:1.23,maniac:.95})[id]||1;
   body.scale.x=cut;
   if(!killer)body.scale.y=.87;
   if(!phantom){
     for(const l of limbs){
       ball(l.elbow,face,0,-.38,-3.11,.82,.41,.58);
       box(l.elbow,brass,0,0,-2.16,1.85,1.8,.22);
       part(l.thigh,cone,ink,0,0,-2.5,1.1,1.08,.48);
     }
     if(id==='william')for(const l of limbs)box(l.thigh,ivory,l.sign,0,-1.7,.32,.56,3.5);
     if(id==='anna'||id==='marco')part(body,cone,coat,0,0,-.8,3.1,2.25,3.4);
     for(const s of [-1,1])ball(body,coat,2.29*s,0,5.05,1.24,1.57,1.39);
   }
   part(body,cone,ink,0,0,.7,3.4,2.3,.8);
   const head=joint(body,0,-.2,8.4);
   if(!killer){
     const [width,height]=({anna:[.84,.98],sofia:[.85,1.02],johnson:[1.04,1.06],marco:[.97,.98],william:[.91,1.04]})[id]||[1,1];
     body.scale.set(width,.94,height);
     for(const l of limbs){l.thigh.position.x*=width;l.calf.scale.set(.94,.94,1);l.arm.position.x=l.sign*2.99}
   }

   if(!killer){
     for(const side of [-1,1]){
       box(body,oak,side*1.48,-1.96,2.31,1.07,.23,.6);
       ball(body,brass,side*1.48,-2.14,2.31,.13,.11,.14);
       ball(head,face,side*.4,-2.06,-.57,.29,.26,.27);
     }
     box(body,brass,0,-2.39,.74,1.3,.23,.64);
     for(const l of limbs)box(l.elbow,id==='marco'?ivory:oak,0,0,-1.61,1.94,1.93,.36)
   }
   const hair=({anna:0x9c5028,sofia:0x4d2723,johnson:0xa79981,ghost:0x273650})[id]||ink;

   if(['sofia','anna','ghost'].includes(id))ball(head,hair,0,1.56,-.56,2.42,1.4,3);
   for(const s of [-1,1])if(killer)ball(head,0xa00000,s*.93,-2,.15,.4,.29,.35);
   if(id==='sofia')for(const s of [-1,1])ball(head,hair,s*1.98,.16,-.52,.83,1.68,2.92);
   if(id==='marco'||id==='johnson'){box(body,oak,0,2.25,3,4,2,5);box(body,brass,0,3.28,3,1,.4,4)}


   // Facial details, costume seams and carried equipment.
   ball(head,face,0,-2.16,-.25,.36,.38,.54);
   box(head,killer?ink:0x9f4b39,0,-2,-1.03,1.3,.22,.21);
   for(const side of [-1,1]){
     box(head,hair,side,-2,.75,1.23,.25,.23).rotation.y=side*(killer?-.53:-.15);
     ball(head,face,side*2.28,0,-.25,.39,.45,.72);
     box(body,id==='anna'?ivory:oak,side*1.6,-1.84,4,.55,.42,4.2).rotation.y=side*.16;
   }
   if(!killer){
     for(const side of [-1,1]){
       ball(head,face,side*1.23,-1.62,-.51,.74,.46,.58);
       box(body,coat,side*1.33,-2.06,5.1,.64,.29,2.4).rotation.y=side*.37;
     }
     for(const z of [1.7,2.6,3.5])ball(body,brass,0,-2.23,z,.13,.14,.13);
   }
   if(id==='william'){
     for(const side of [-1,1])box(body,ivory,side*1.98,-1.69,4.1,.42,.3,4.35).rotation.y=side*.16;
     box(body,ivory,0,-2.16,4.68,1.2,.31,3.8);
   }
   if(id==='anna')for(let i=0;i<4;i++)ball(head,hair,1.75,1.54,-i*1.05,1-i*.11,.97,1.22);
   if(id==='johnson'){ball(head,hair,0,-1.25,-1.64,1.9,1.2,1.25);box(body,steel,2.3,-1,0,1.3,1.4,3)}
   if(id==='marco'){box(body,0x526847,0,3.55,2,3.6,.89,2.5);box(head,0x823822,0,-1,1.66,5.1,4,.56)}
   if(id==='sofia')part(body,cone,coat,0,0,-.6,3.65,2.7,3.8);
   if(id==='maniac'){
     ball(head,ivory,0,-1.97,-.21,2.18,.59,2.38);
     for(const side of [-1,1]){
       ball(head,ink,side,-2.5,.32,.61,.22,.42);
       for(let i=0;i<3;i++)ball(head,ink,side*(.34+i*.31),-2.46,-.71-i*.25,.13,.15,.19);
     }
   }
   if(phantom){
     ball(head,ink,0,-1.98,-.25,2.18,.7,2.55);
     for(const side of [-1,1])ball(head,0x98faff,side,-2.68,.22,.59,.22,.2);
   }
   if(id==='butcher'){box(head,0x6a4432,0,-2,-1,4,1.4,1.8);box(head,steel,0,-2.87,-1,2.4,.4,1)}
   const hand=joint(limbs[1].elbow,0,0,-2.7);
   if(id==='butcher'){
     box(hand,0xd06917,0,-.4,0,3.7,5,3);
     box(hand,steel,0,-6,0,.9,7,2);
     ball(hand,steel,0,-9.4,0,.45,.97,1);
     for(const side of [-1,1]){
       box(hand,ink,side*.5,-6,0,.12,6,.37);
       ball(hand,brass,side*.49,-9.35,0,.14,.32,.32);
       for(let j=0;j<4;j++)box(hand,ink,side*1.9,-1.7+j*.52,.31,.16,.25,1.56);
       box(hand,ink,side*1.42,-1.6,1.93,.32,.46,1.8);
     }
     box(hand,ink,0,-1.6,2.77,3.2,.47,.42);
     for(let i=0;i<6;i++)box(hand,ink,0,-3.6-i,1,1.15,.42,.55);
   }else if(id==='maniac'||['sword','shortSword','axe'].includes(weapon)){
     box(hand,steel,0,-3,0,.85,7,.6);box(hand,weapon==='axe'?steel:brass,0,weapon==='axe'?-5:-1,0,3,.65,1);
   }else if(weapon==='revolver'){box(hand,ink,0,-1.5,.5,1,4,1.4);box(hand,oak,0,0,-.6,1,1,2)}
   else if(weapon==='lantern'){box(hand,brass,0,0,-1,2,2,3);ball(hand,0xffed96,0,-1,-1,.86,.86,1)}
   if(!killer&&weapon){
     if(weapon==='lantern'){
       for(const side of [-1,1])box(hand,ink,side*.88,-1,-1,.18,.18,2.9);
       box(hand,brass,0,0,.81,2.42,2.4,.33);
       ball(hand,0xffd184,0,-1.23,-1,.51,.5,1.04);
     }
     if(weapon==='axe'){
       box(hand,oak,0,-2.18,0,.61,7.95,.74);
       box(hand,steel,1,-5.1,0,1.67,1.95,.84);
       box(hand,ivory,1.97,-5.11,0,.19,2.55,.61);
     }
     if(['sword','shortSword'].includes(weapon)){
       box(hand,ivory,.43,-4,0,.15,5.51,.35);
       ball(hand,brass,0,.83,0,.46,.54,.42);
     }
   }
   const tool=group(hand),parcel=group(hand);
   box(tool,oak,0,-1,0,.7,5,.65);box(tool,steel,0,-3.3,0,3.4,1.1,1.2);
   box(parcel,ivory,-2,-1,0,3.3,2.1,.5);box(parcel,oak,-2,-1,.3,2.8,1.6,.15);
   const plume=group(root);
   if(phantom){
     for(let i=0;i<4;i++)part(plume,pool,mistMat,0,0,1,.28,.19,1);
   }
   if(id==='butcher'){
     box(hand,steel,1.9,.45,.65,1,1.5,1.3);
     for(let i=0;i<5;i++)ball(plume,exhaustMat,0,0,1,1,1,1).castShadow=false;
   }
   if(id==='maniac'){
     box(hand,ivory,0,-4,.4,1.4,5,.24);
     box(hand,0x92221d,.6,-5,.5,.4,3,.18);
   }
   if(!phantom){
     head.scale.set(.74,.77,.84);
     for(const {thigh,calf,elbow,sign} of limbs){
       ball(calf,0x423739,0,0,0,1.08,1.08,1.14);
       box(calf,oak,0,-1.23,-3.18,1.92,1.7,.58);
       part(elbow,cone,coat,0,0,-2.14,1.06,1.09,.77);
       ball(elbow,face,-sign*.68,-.46,-2.63,.43,.48,.64);
     }
   }
   const detail=group(head);
   const eyes=[];
   if(!killer){
     for(const side of [-1,1]){
       const lid=box(detail,face,side*.92,-2.46,.17,1.05,.14,.7);eyes.push(lid);
       box(detail,hair,side*1.93,-1.08,.96,.52,.7,2.06).rotation.y=side*.27;
     }
     if(id==='sofia')for(const s of [-1,1])ball(detail,brass,s*2.35,-.32,-1,.21,.23,.49);
     if(id==='marco')for(const s of [-1,1])box(detail,hair,s*.45,-2.18,-.78,.98,.28,.32).rotation.y=s*.15;
   }
   if(!killer){
     for(const side of [-1,1]){
       ball(detail,ivory,side*.92,-2.14,.13,.48,.17,.29);
       ball(detail,ink,side*.9,-2.32,.15,.22,.11,.235);
       ball(detail,ivory,side*.9+.07,-2.42,.24,.065,.04,.06);
       box(body,coat,side*1.05,-2.04,5.25,1.24,.42,2.9).rotation.y=side*.51;
     }
     if(id==='anna')for(let i=0;i<3;i++)box(body,ivory,0,-2.16,2+i*1.1,.35,.3,.34);
     if(id==='johnson')for(let i=-1;i<=1;i++)box(body,steel,i*.84,3.6,2.6,.39,.45,2.4);
     if(id==='sofia'){box(body,ink,-1.34,-2.64,2.45,2.14,.7,1.6);ball(body,steel,-1.35,-3,2.5,.57,.45,.57)}
     if(id==='marco'){box(body,ivory,0,3.99,2.35,.48,.36,1.68);box(body,ivory,0,4,2.35,1.68,.37,.48)}
   }
   if(id==='butcher')for(let i=-1;i<=1;i++)box(detail,ink,i*.55,-3.11,-1,.21,.25,.78);
   if(weapon==='revolver'){ball(hand,steel,0,-1.35,.58,.82,.94,.88);box(hand,steel,0,-3.55,.72,.69,2,.68)}
   const medic40=group(limbs[0].elbow,0,-1,-3.3);
   box(medic40,0x9f3026,0,0,0,3.8,1.3,2.7);box(medic40,ivory,0,-.7,0,2,.22,.52);box(medic40,ivory,0,-.7,0,.52,.22,2);
   medic40.visible=false;
   const dressing=group(body);
   if(!killer){
     for(const side of [-1,1])box(body,oak,side*1.94,-1.62,3,.52,.45,5.1).rotation.y=side*.16;
     box(body,brass,0,-2.16,.85,1.3,.55,1);
     box(dressing,ivory,0,-2.24,3.8,5,.36,1.6).rotation.y=-.44;
     box(dressing,0xb0201e,.35,-2.5,4,1.15,.22,1.2);
   }
   const links=[],teeth=[],cuffs=[];
   if(!killer){
     for(const side of [-1,1]){
       ball(detail,face,side*2.38,-.22,.04,.39,.45,.69);
       for(let j=0;j<3;j++)ball(detail,hair,side*(1.9-j*.42),-.55-j*.39,1.76+j*.21,.65,.76,.83);
       ball(detail,hair,side*.92,-2.31,.65,.6,.095,.092).rotation.y=side*.16;
       const wrist=group(limbs[side===1?1:0].elbow,0,0,-2.35);
       cuffs.push(wrist);box(wrist,ivory,0,0,.2,1.51,1.35,.39);
       box(wrist,brass,0,-.68,.22,.33,.2,.23);
     }
     box(detail,0x854435,0,-2.25,-1.03,.96,.2,.17);
   }
   if(id==='butcher'){
     for(let j=0;j<11;j++)links.push(part(root,link23,steel,0,0,0,.86,1.4,.86));
     for(let j=0;j<7;j++)teeth.push(box(hand,steel,0,-3-j,-1,.91,.35,.55));
   }
   if(id==='maniac')for(let j=0;j<3;j++)box(detail,ink,(j-1)*.52,-2.58,-.8,.22,.33,.93);
   const locks=[];
   if(id==='anna'||id==='sofia'||phantom){
     for(const sign of [-1,1]){
       const lock=joint(head,sign*1.86,.75,1);locks.push(lock);
       for(let j=0;j<4;j++)ball(lock,hair,sign*Math.sin(j)*.34,j*.41,-j*1.17,.71,.68,1.2);
     }
   }
   if(id==='william')for(let j=-2;j<=2;j++)ball(detail,hair,j*.79,-.8,2.1,.78,.85,1-.08*j);
   if(id==='johnson')for(const s of [-1,1])box(body,brass,s*2.35,-1.62,.47,.81,.82,1.41);
   if(id==='marco')box(body,0xa43d35,-2,-1.76,4,.83,.5,1.92);
   if(!killer){
     for(const side of [-1,1]){
       ball(head,0xa66552,side*1.38,-1.79,-.56,.43,.16,.22);
       box(body,brass,side*1.6,-2.1,3.8,.66,.28,.62);
       box(limbs[side===1?1:0].calf,oak,0,-1,-2.6,1.85,.44,.53);
     }
     if(id==='william')for(const s of [-1,1])box(head,brass,s,-2.42,.62,1.67,.17,.13);
     if(id==='anna')ball(body,0x368b8b,0,-2.27,5,.53,.27,.68);
     if(id==='sofia')box(head,brass,1,-2.1,2.2,1.25,.25,.6);
     if(id==='marco')box(body,oak,0,4.35,2.2,2.65,.5,1.4);
     if(id==='johnson')for(let j=0;j<4;j++)box(body,brass,-2.2+j*.64,-2.14,1,.43,.37,1.34);
   }else if(id==='maniac'){
     for(const s of [-1,1])box(head,oak,s*2.15,0,.4,.44,4,.63);
     box(hand,ivory,0,-5.7,.35,.29,2.5,.25);
   }else if(id==='butcher'){
     for(let j=0;j<4;j++)box(hand,ink,1.87,-1+j*.73,.3,.22,.28,1.6);
     box(hand,ink,0,.3,2.35,3.35,.8,.62);
   }
   const curls26=[];
   if(!killer){
     const shade=({anna:0xb9622b,sofia:0x321f24,johnson:0xdfc9aa,marco:0x452c22,william:0x70442c})[id];
     for(let j=0;j<6;j++){
       const a=.1+j*.56;
       const curl=ball(detail,shade,2.02*Math.cos(a),.3+1.53*Math.sin(a),1.69,.55,.69,1.1);
       curl.rotation.y=Math.cos(a)*.58;curls26.push(curl);
     }
     for(const side of [-1,1]){
       if(id!=='william')ball(detail,ivory,side*.98,-2.27,.23,.12,.1,.12);
       box(body,coat,side*1.72,-1.69,2.1,1.47,.5,1.45);
       box(body,brass,side*1.72,-2,2.46,.38,.2,.26);
     }
     if(weapon==='revolver')box(hand,steel,0,-2.3,1.24,.21,3.6,.16);
     if(weapon==='axe')box(hand,steel,1,-5.19,.15,1.8,1.46,.56).rotation.z=.34;
   }else if(phantom){
     for(const side of [-1,1])part(detail,cone,veil,side*2.35,.8,-1.48,.76,1,5.9);
   }else if(id==='butcher'){
     for(const side of [-1,1])box(body,0x513428,side*1.61,-2.1,5,.79,.51,3.2).rotation.y=.3*side;
   }else for(const side of [-1,1])box(detail,brass,side*2.1,-1.42,.59,.4,.4,.51);
   const features=group(head),eyes29=[];
   const lips38=group(features,0,-2.14,-1.02);
   if(!killer){
     ball(lips38,0x793f36,0,0,0,.61,.14,.12);
     ball(lips38,0xbd7962,0,-.015,-.14,.47,.12,.1);
     for(const side of [-1,1]){
       ball(features,face,side*1.29,-1.75,-.53,.81,.45,.52);
       ball(features,hair,side*1.87,-1.09,1.21,.56,.52,.96).rotation.y=side*.39;
       ball(features,face,side*2.35,.04,-.15,.42,.29,.7);
       ball(features,0xb47657,side*2.49,-.18,-.16,.19,.16,.41);
       ball(features,hair,side*1.52,-1.36,1.44,.57,.53,.9).rotation.y=side*.49;
     }
   }
   if(!killer){
     const width44=({johnson:.73,sofia:.64,anna:.66,william:.65,marco:.71})[id]||.68;
     head.scale.set(width44/body.scale.x,.81,.82/body.scale.z);
     // A curved hairline follows the dome rather than the eyebrow plane.
     for(let j=0;j<13;j++){
       const a=j*.245+.09;
       const lock=ball(features,hair,2.02*Math.cos(a),1.96*Math.sin(a),.38,.46,.51,1.64+(id==='sofia'?.8:0));
       lock.rotation.x=.14;lock.rotation.y=.16*Math.cos(a);
     }
     for(const side of [-1,1]){
       for(let j=0;j<5;j++)ball(features,hair,side*(.35+j*.36),-1.6+j*.11,1.96-j*.11,.45,.52,.8).rotation.y=.8*side;
       ball(features,face,side*.4,-1.94,-1.43,.68,.34,.54);
       if(id==='marco'){
         for(let j=0;j<12;j++){
           const a=j*Math.PI/6;
           box(features,brass,side*.94+.78*Math.cos(a),-2.62,.12+.66*Math.sin(a),.44,.095,.086).rotation.y=Math.PI/2-a;
         }
         box(features,brass,0,-2.67,.17,.46,.12,.1);
       }
       if(id==='anna')for(let j=0;j<6;j++)ball(features,hair,side*(2.19+.23*Math.sin(j)),.38,-j*.76,.63,.79,.87);
       if(id==='johnson'||id==='marco')for(let j=0;j<5;j++)ball(features,hair,side*(.2+.33*j),-1.67,-1.84+.16*j,.47,.42,.65);
     }
     for(const side of [-1,1]){
       const eye=group(features,side*.93,-2.38,.14);
       ball(eye,ivory,0,0,0,.37,.11,.26);
       ball(eye,id==='anna'?0x29615c:0x493122,0,-.09,0,.19,.09,.22);
       ball(eye,ivory,.07,-.19,.07,.057,.05,.05);
       ball(eye,ink,0,-.175,0,.088,.036,.13);
       ball(features,hair,side*.95,-2.28,.65,.68,.17,.14).rotation.y=side*.16;
       for(let j=0;j<3;j++)ball(features,hair,side*(1.9+.14*j),-.84+.3*j,.9+.2*j,.33,.48,1.04);
       for(let j=-2;j<=2;j++){
         ball(eye,hair,j*.141,-.078,.208-j*j*.022,.106,.066,.044).rotation.y=j*.19;
         ball(features,face,side*.93+j*.151,-2.41,-.112+j*j*.016,.13,.084,.057);
       }
       ball(eye,0x97a69b,-.08,-.174,-.103,.056,.021,.036);
       ball(features,face,side*1.52,-1.79,-.54,.63,.45,.56);
       for(let j=0;j<6;j++)ball(features,hair,side*(.35+j*.29),-1.81+j*.035,2.05-j*.041,.29,.26,.75).rotation.y=side*.59;
       eyes29.push(eye);
       ball(features,face,side*1.12,-1.7,-.66,.86,.35,.72);
       const lapel=box(body,id==='marco'?ivory:coat,side*.91,-1.96,5.25,1.05,.39,3.4);
       lapel.rotation.y=.38*side;
       ball(features,face,side*.18,-2.5,-.55,.18,.16,.13);
       ball(features,0x874737,side*.14,-2.61,-.61,.086,.055,.044);
       ball(features,hair,side*.94,-2.42,.39,.39,.057,.046).rotation.y=-.12*side;
       for(let j=0;j<3;j++){
         const fold=ball(body,coat,side*1.14,-1.69,1.43+j*.34,1.14,.28,.13);
         fold.rotation.y=side*(.29-j*.06);fold.rotation.z=side*.37;
       }
       const seam=ball(body,id==='marco'?brass:ivory,side*.58,-2.15,5.08,.063,.078,1.3);
       seam.rotation.y=.38*side;
     }
     if(id==='johnson')for(let j=-3;j<=3;j++)ball(features,hair,j*.38,-1.84,-1.46,.44,.34,1.12-.13*Math.abs(j));
     if(id==='anna')for(let j=0;j<5;j++)ball(features,hair,1.4+j*.21,2.15,1-j*.93,.84,.83,.83);
     if(id==='marco')for(const s of [-1,1])box(body,0xb32b26,-1.96,-2.13,4.88,s===1?1.12:.35,.26,s===1?.35:1.12);
   }
   // Character-specific brows, collars, hair strands and curved shoulder seams.
   if(!killer){
     const fabric=({anna:0x9b2720,marco:0xf0dcb0,sofia:0x647b70,johnson:0x41332d,william:0xad804c})[id];
     for(const side of [-1,1]){
       ball(features,hair,side*.94,-2.36,.62,.56,.105,.083).rotation.y=side*(id==='sofia'?.2:-.12);
       ball(features,face,side*2.28,-.12,-.16,.35,.48,.67);
       box(features,fabric,side*.79,-2.03,-2.69,1.62,.45,.75).rotation.y=side*.37;
       if(id==='sofia'||id==='anna')ball(features,brass,side*2.31,-.27,-.82,.17,.17,.32);
       for(let j=0;j<3;j++){
         const curl=ball(features,hair,side*(1.72+j*.14),-.9+j*.44,1.01-j*.18,.41,.58,id==='sofia'?2.77:1.04);
         curl.rotation.x=.21*j;
       }
     }
     ball(features,face,0,-2.42,-.33,.29,.34,.45);
     box(features,0x844c40,0,-2.2,-1.01,1.14,.27,.12);
   }
   const prop48=group(hand);
   const paper48=box(prop48,0xe4c690,0,-1.7,0,2.32,3.8,.14);
   const cable48=group(prop48),wrap48=group(prop48);
   for(let j=0;j<7;j++){
     box(cable48,j%2?0xa23520:brass,.55*Math.sin(j),-.43*j,0,.32,.7,.36).rotation.z=.76*Math.cos(j);
     box(wrap48,ivory,0,-.46*j,.25*Math.sin(j),1.25,.62,.18);
   }
   prop48.visible=false;
   const trim=group(body),tails=[],fumes=[],gear47={},fringe47=[];
   if(killer){
     for(const side of [-1,1]){
       if(phantom){
         for(let j=0;j<4;j++){
           const veil=group(body,side*(3+j*.24),j*.9,6);
           ball(veil,j%2?0x356071:0x6497a1,0,0,-6,.62,.58,7+j*.85);
           fringe47.push(veil);
         }
         ball(features,0xaaffff,side*.95,-2.62,.12,.65,.16,.12).rotation.y=-side*.31;
       }else if(id==='butcher'){
         box(trim,0x542a1f,side*1.53,-2,4.7,.76,.44,5.2).rotation.y=side*.22;
         for(let j=0;j<4;j++)ball(trim,brass,side*1.57,-2.25,4+j*.65,.16,.11,.16);
         ball(features,steel,side*1.84,-1.91,-.6,.41,.42,.49);
         for(let j=0;j<4;j++)box(features,ink,side*(.21+j*.4),-2.67,-1.12,.18,.16,.9);
       }else{
         for(let j=0;j<4;j++){
           box(features,0xe2d7b6,side*(1.35+j*.21),-2.25+j*.21,-.51+j*.42,.76,.2,.13).rotation.y=side*.49;
           const rag=group(body,side*(1+j*.58),2,1);
           box(rag,j%2?0x341e1f:0x542325,0,0,-2,.68,.43,4+j%3);
           fringe47.push(rag);
         }
         ball(features,0xff842e,side*.88,-2.64,.18,.41,.14,.12).rotation.y=-side*.36;
       }
     }
     if(id==='butcher'){
       box(trim,0x904635,0,-1.98,.49,4.45,.49,6.6);
       for(let j=0;j<7;j++)ball(trim,0x461e17,Math.sin(j*8)*1.6,-2.24,2-j*.57,.28,.14,.67);
       box(features,steel,0,-2.46,-1.12,3.52,.23,1.25);
     }
   }else{
     for(const kind of ['revolver','axe','lantern','sword','shortSword','bandage']){
       const g=gear47[kind]=group(body);
       g.visible=false;
       if(kind==='axe'){
         g.position.set(0,3.77,3);g.rotation.y=.72;
         box(g,oak,0,0,0,.52,.52,10);box(g,steel,-1,0,4,3.1,.81,2.3);
       }else if(kind==='revolver'){
         box(g,oak,2.91,0,.1,1.4,1.73,2.8);box(g,steel,2.91,0,1.8,1,1,1.6);box(g,ink,2.91,.73,2.35,.93,2.16,.7);
       }else if(kind==='lantern'){
         box(g,brass,2.52,2.51,0,2,2,3);ball(g,0xffda73,2.56,2.53,0,2.3,2.3,2.3);
       }else if(kind==='bandage'){
         box(g,ivory,0,-2.1,1,2.4,.75,2);box(g,0xa62c1e,0,-2.54,1,.41,.12,1.6);box(g,0xa62c1e,0,-2.54,1,1.6,.12,.41);
       }else{
         g.position.set(-2.87,kind==='sword'?1:-1,1);g.rotation.x=.71;
         box(g,steel,0,0,-2,.81,.38,kind==='sword'?7:4);
         box(g,brass,0,0,1.5,2,.61,.41);box(g,oak,0,0,2.5,.51,.51,2);
       }
     }
   }
   if(!phantom){
     for(const {calf,sign} of limbs){
       box(trim,coat,sign*1.35,1.56,3.8,.52,.45,5.6).rotation.y=-sign*.19;
       box(trim,brass,sign*1.62,1.84,2,.74,.34,.69);
       box(calf,0x211d1a,0,-.55,-4.32,2.18,3.11,.34);
       for(let j=0;j<3;j++)box(calf,oak,0,-1.02,-2.1-.33*j,1.26,.24,.14).rotation.y=j%2?.18:-.18;
       const tail=group(trim,sign*1.31,1.29,.35);
       box(tail,coat,0,0,-1.42,2.5,.65,id==='johnson'?4.7:3.26);tails.push(tail);
     }
     if(!killer){
       box(trim,id==='marco'?0x713028:oak,0,2.24,3,3.14,1.53,id==='marco'?5:3.2);
       box(trim,0x482d20,0,3.06,3.85,3.26,.44,1.25);
       box(trim,brass,0,3.39,3.36,.63,.24,.84);
     }
   }
   if(killer){
     for(let j=0;j<7;j++){
       const puff=ball(phantom?root:hand,phantom?0x96edff:id==='butcher'?0xd6ac6c:steel,0,0,0,.36,.36,.36);
       puff.castShadow=false;fumes.push(puff);
     }
   }
   // Character-specific equipment follows the rig, including a working wrist joint.
   const kit=group(trim),wrist=limbs[0].elbow;
   if(!killer){
     const accent={johnson:0xb57338,anna:0xb63b32,marco:0x709a77,sofia:0x7abab6,william:0x789bc1}[id];
     for(const side of [-1,1]){
       box(kit,accent,side*1.72,-1.47,3.8,.46,.39,4.4).rotation.y=-side*.16;
       box(kit,brass,side*1.81,-1.72,3.1,.69,.27,.54);
     }
     box(wrist,ink,0,0,-2.14,2,.98,.62);
     ball(wrist,brass,-.84,-.32,-2.12,.32,.56,.58);
     if(id==='johnson'){
       box(kit,oak,2.5,-.3,.55,1.3,2.4,2.8);
       for(const y of [-.9,.2])box(kit,steel,2.66,y,2.3,.46,.4,2.4);
     }else if(id==='sofia'){
       box(kit,ink,0,-2,3,2.45,1.46,1.6);
       ball(kit,steel,0,-2.84,3,.72,.44,.72);
     }else if(id==='marco'){
       box(kit,0x793624,0,3.56,1.8,2.91,.73,1.7);
       box(kit,ivory,0,4,1.8,.36,.15,1.26);box(kit,ivory,0,4,1.8,1.26,.15,.36);
     }else if(id==='william'){
       for(let i=0;i<5;i++)ball(kit,brass,-1.7+i*.42,-1.72,2.3-Math.sin(i*.78)*.65,.29,.26,.29);
     }else{
       box(kit,0xa5231b,0,-1.64,5.82,4,.65,1.14);
       box(kit,0x84261d,1.04,-1.92,4.42,1.26,.48,2.95).rotation.y=.26;
     }
   }else if(!phantom){
     for(const sign of [-1,1])for(let i=0;i<3;i++)
       box(kit,id==='butcher'?steel:0x773421,sign*1.72,-1.81,1+i*1.36,.74,.38,.31).rotation.y=sign*.33;
   }
   if(weapon==='revolver'){
     box(hand,brass,0,-4.21,1.25,.18,.35,.36);
     ball(hand,ink,0,-4.56,.72,.24,.14,.24);
   }
   if(id==='butcher')for(let j=0;j<7;j++)box(hand,steel,0,-3-j,.89,.75,.44,.54).rotation.x=.4;
   const pickup=group(limbs[0].elbow,0,-.5,-3.6);
   const paper=box(pickup,ivory,0,0,0,3.7,.35,4.5);
   const ribbon=box(pickup,brass,0,-.23,0,.57,.45,4.7);
   const axe=group(hand);
   box(axe,oak,0,-2.7,0,.67,7,.64);
   box(axe,steel,0,-5.7,-.8,1.15,2,3);
   box(axe,ivory,0,-5.7,-2.36,.41,2.4,.51);
   axe.visible=pickup.visible=false;
   const joints=[body,head,...limbs.flatMap(l=>[l.arm,l.elbow,l.thigh,l.calf])].map(node=>({node,last:node.quaternion.clone()}));
   const hammer25=group(hand);
   box(hammer25,oak,0,-2,0,.64,5,.64);box(hammer25,steel,0,-4,0,3.4,1.4,1.3);
   const accents=group(phantom?root:hand);
   if(killer){
     if(!glow36.has(id))glow36.set(id,new T.MeshBasicMaterial({color:phantom?0x9ce8ff:id==='butcher'?0xffbb60:0xfff4d0,transparent:true,opacity:.76,depthWrite:false}));
     const glow=glow36.get(id);
     for(let i=0;i<(phantom?6:5);i++){
       const shard=ball(accents,glow,0,0,0,1,1,1);shard.castShadow=false;
     }
   }
   // Extra relief on the zoomed character rigs, batched with the existing costume.
   for(const side of [-1,1]){
     if(!killer){
       ball(features,0xb27659,side*2.35,-.4,-.08,.14,.26,.38);
       for(let j=0;j<4;j++){
         const strand=ball(features,j%2?hair:0x684632,side*(1.55+j*.14),-1.25+j*.34,1.46-j*.27,.21,.37,1.18);
         strand.rotation.y=-side*.38;
       }
       for(let i=0;i<4;i++)ball(features,0xb47659,side*(.67+i*.21),-2.22,-.32+Math.sin(i*4)*.09,.042,.065,.044);
       box(trim,oak,side*1.64,-1.84,4.14,.36,.35,4.51).rotation.y=side*.16;
       box(trim,brass,side*1.61,-2.07,3.8,.55,.18,.39);
       for(let i=0;i<7;i++)box(trim,ivory,side*1.58,-2.04,4.15+i*.23,.051,.07,.12);
     }else if(id==='butcher'){
       for(let j=0;j<4;j++)ball(features,steel,side*(1.83-j*.18),-2.15,-.13-j*.41,.14,.21,.14);
       box(trim,0x603023,side*1.92,-2.38,4.8,.59,.22,4).rotation.y=side*.18;
     }else if(id==='maniac'){
       for(let j=0;j<3;j++)box(features,0x732f27,side*(1.64-j*.22),-2.28,-.48,.12,.17,1.56).rotation.y=side*.49;
     }else{
       for(let j=0;j<4;j++)ball(features,0x7d9aab,side*(2.06+j*.14),.75+j*.22,-1.42,.25,.49,3+j*.47);
     }
   }
   if(!killer){
     for(const {sign,arm,elbow,thigh,calf} of limbs){
       ball(arm,coat,0,-.12,-.82,1.11,1.08,1.42);
       for(let j=0;j<3;j++)ball(elbow,j===2?oak:coat,0,-.05,-1.31-j*.37,.98,1.01,.22).rotation.y=sign*(.11-j*.08);
       box(elbow,brass,sign*.91,-.36,-2.14,.2,.29,.26);
       ball(calf,0x443832,0,-.75,-.24,.88,.53,.85);
       for(let j=0;j<4;j++)box(thigh,0x745d46,sign*.96,-.3,-.56-j*.64,.075,.09,.43);
       ball(trim,id==='marco'?ivory:coat,sign*.97,-1.83,6.11,.57,.53,1.81).rotation.y=sign*.63;
       for(let j=0;j<6;j++){
         const tuft=ball(features,j%3?hair:id==='anna'?0xb86a3f:0x684d3e,sign*(.3+j*.31),-1.42+j*.09,2.25-j*.078,.21,.6,.79);
         tuft.rotation.y=.78*sign;tuft.rotation.x=-.44;
       }
     }
     if(id==='johnson')for(let i=-5;i<=5;i++)ball(features,0x765d4c,i*.24,-1.76,-1.66+.017*i*i,.21,.26,.38);
     if(id==='sofia')for(const side of [-1,1])ball(features,brass,side*2.38,-.46,-1.13,.14,.16,.37);
     if(id==='anna')ball(trim,0x42796d,0,-2.44,5.23,.47,.29,.63);
   }
   if(!killer){
     for(const side of [-1,1]){
       // Folded lapels, stitched cuffs and a raised collar.
       box(trim,coat,side*1.04,-1.98,5.08,.82,.39,2.4).rotation.y=side*.51;
       box(trim,0xb99465,side*.73,-2.24,4.88,.07,.08,2.24).rotation.y=side*.51;
       ball(trim,coat,side*.98,.22,6.17,.73,1.29,.57);
       ball(features,hair,side*.94,-2.29,.63,.66,.095,.099).rotation.y=side*.18;
     }
     for(const l of limbs)for(let j=0;j<3;j++)
       ball(l.elbow,brass,l.sign*.85,-.37,-2.18+j*.28,.106,.106,.106);
   }
   if(!killer){
     // Swept strands follow the crown. Distinct parting and sideburns per survivor.
     const parting={anna:-.44,william:.36,johnson:-.31,marco:.16,sofia:.47}[id];
     for(let j=-7;j<=7;j++){
       const u=j/7,base=2.24-.81*u*u;
       const curl=ball(features,j%3?hair:id==='anna'?0xb26637:0x63442f,
         u*1.9,-1.23+.61*u*u,base,.31,.89,.53);
       curl.rotation.x=-.26+.26*Math.sin(j);curl.rotation.y=u*.48+parting;
     }
     for(const side of [-1,1]){
       ball(features,face,side*1.22,-1.66,-.81,.53,.44,.56);
       ball(features,hair,side*2.06,-.67,.43,.22,.33,.79).rotation.x=.22;
       if(id==='johnson'||id==='marco'){
         for(let j=0;j<8;j++)ball(features,hair,side*(.21+j*.18),-2.19+j*.085,-1.41+.36*j/8,.16,.16,.34).rotation.y=side*.37;
       }
     }
     if(id==='william'){
       for(const side of [-1,1]){
         box(trim,0x70342e,side*.37,-2.36,5.86,.8,.42,.52).rotation.y=side*.19;
         box(trim,brass,side*1.83,-1.72,2.51,.64,.16,.27);
       }
     }
   }
   for(const [i,node] of [features,trim,...hands37,...eyes29,...limbs.map(l=>l.calf),...limbs.flatMap(l=>[l.thigh,l.arm,l.elbow])].entries())batch38(node,id+'.'+i);
   accents.visible=false;
   const lod57=suit53(T,id,{root,head,body,limbs},coat,face,hair);
   if(id==='maniac'){
     for(const side of [-1,1]){
       box(head,0xe4cfa5,side*1.12,-2.14,.86,2,.26,.38).rotation.y=-side*.38;
       for(let j=0;j<3;j++)box(head,ink,side*(.29+j*.42),-2.6,-1,.18,.19,1.26-j*.19).rotation.y=side*.15;
     }
   }
   const case53=group(hand),lid53=group(case53,0,.8,.42);
   box(case53,0x773431,0,0,0,3,1.6,1);
   box(lid53,0xb44333,0,-.8,0,3,1.6,.24);
   for(const a of [0,1])box(lid53,ivory,0,-.8,.15,a?.34:1.28,a?1.28:.34,.09);
   case53.visible=false;
   const jaws53=group(root,0,-4,.59),loader53=group(hand,0,-1.27,.91);
   for(const side of [-1,1]){
     const jaw=group(jaws53);
     for(let j=-4;j<=4;j++){
       const angle=j*.34,x=3*Math.sin(angle),y=side*3*Math.cos(angle);
       box(jaw,steel,x,y,0,1.3,.51,.51).rotation.z=-side*angle;
       box(jaw,ivory,x,y,.54,.24,.31,.89).rotation.x=.39*side;
     }
     batch38(jaw,'jaw53'+side);
   }
   for(let i=0;i<6;i++)ball(loader53,brass,.72*Math.cos(i*1.047),0,.72*Math.sin(i*1.047),.2,.43,.2);
   batch38(loader53,'cylinder53');
   jaws53.visible=loader53.visible=false;
   return {lod57,jaws53,loader53,case53,lid53,prop48,paper48,cable48,wrap48,gear47,fringe47,medic40,lips38,hands37,joints,axe,pickup,paper,ribbon,accents,kit,features,eyes29,trim,tails,fumes,curls26,hammer25,locks,links,teeth,cuffs,eyes,detail,plume,dressing,tool,parcel,id,root,body,head,limbs,weapon,x:0,y:0,yaw:0,phantom,hand};
 }

 // Reuse the board renderer and shared geometry. No hidden map positions enter this scene.
 // Share the actual drawer geometry and pose. A separate scene excludes intervening walls.
 const cabinet44=new T.Scene(),findLens44=new T.PerspectiveCamera(40,413/320,.24,65);
 cabinet44.background=new T.Color(0x151919);
 const gold44=new T.PointLight(0xffc475,260,32,1.8);
 cabinet44.add(gold44,new T.HemisphereLight(0xffeee0,0x8b9fc2,1.48));
 const drawer44=[...shelves23.values()][0].cupboard.clone();
 drawer44.position.set(0,0,0);cabinet44.add(drawer44);
 const door44=drawer44.children.filter(n=>n.isGroup);
 const back44=new T.DirectionalLight(0x94c4d2,1.65);back44.position.set(6,5,8);cabinet44.add(back44);
 box(cabinet44,oak,0,0,-.25,60,60,.5);
 box(cabinet44,0x273b34,0,3,6,60,.4,32);
 for(let i=-6;i<=6;i++)box(cabinet44,oak,i*3,2.64,6,.22,.42,26);
 const glint44=group(cabinet44);
 ball(glint44,0xffdb79,0,0,0,.17,.17,.17);
 for(const sign of [-1,1])box(glint44,ivory,0,0,0,.055,.05,1.66).rotation.y=sign*.79;
 findLens44.up.set(0,0,1);
 function glimpse44(time){
   const f=board.find44,shelf=shelves23.get(f?.id);
   if(!f||!shelf||still()||fight||time>f.at+f.duration||!f.canvas.isConnected)return;
   const t=Math.max(0,(time-f.at)/f.duration);
   const lift=Math.sin(Math.PI*t);
   shelf.doors.forEach((v,i)=>door44[i].rotation.copy(v.rotation));
   door44[2].position.copy(shelf.tray.position);
   glint44.position.set(0,door44[2].position.y,7.23+.6*lift);
   glint44.rotation.y=t*4;
   gold44.intensity=260+340*lift;
   glint44.scale.setScalar(Math.max(0,1-Math.abs(t-.45)*5));
   gold44.position.set(-5+7*t,-9,10+lift);
   findLens44.position.set(6-t*9,-22+lift*6,12+lift*3);
   findLens44.lookAt(0,-2.4-lift*2,5.8);
   renderer.render(cabinet44,findLens44);
   const out=f.canvas;
   const crop=Math.min(canvas.height,canvas.width*230/380),w=crop*380/230;
   out.getContext('2d').drawImage(canvas,(canvas.width-w)/2,(canvas.height-crop)/2,w,crop,0,0,out.width,out.height);out.hidden=false;
 }
 const tourLens53=new T.PerspectiveCamera(51,413/320,.2,1200);
 const atlas55=new T.TextureLoader().load('/assets/rooms55.webp');
 atlas55.colorSpace=T.SRGBColorSpace;
 const wall55=new T.Mesh(new T.PlaneGeometry(83,51),new T.MeshBasicMaterial({map:atlas55,color:0xbbada2}));
 wall55.rotation.x=Math.PI/2;wall55.position.set(0,11.3,18);
 const ring=new T.Scene(),lens=new T.PerspectiveCamera(42,413/320,.2,160);
 ring.background=new T.Color(0x151515);lens.up.set(0,0,1);
 const rim=new T.DirectionalLight(0xffc28b,3),flare=new T.PointLight(0xff984a,0,38);
 rim.position.set(-15,-12,28);flare.position.set(0,0,12);
 const moon44=new T.DirectionalLight(0x9bc7fb,2.3);
 moon44.position.set(4,14,16);
 ring.add(wall55,new T.HemisphereLight(0xffecd6,0x596c86,1.24),rim,flare,moon44);
 box(ring,oak,0,0,-.8,80,74,1);
 for(let i=-3;i<=3;i++){
   box(ring,0x322523,i*11,14,14,10.9,1,29);
   box(ring,brass,i*11+5,13,14,.4,1,29);
   box(ring,0x2a424c,i*11,13,16,8,1,16);
   box(ring,ink,i*11,12,16,.5,1,16);
 }
 const embers38=Array.from({length:12},()=>box(ring,brass,0,0,0,.18,.18,1.4));
 const shell40=group(ring);
 box(shell40,brass,0,0,0,1.16,.52,.52);box(shell40,ivory,-.56,0,0,.12,.61,.61);
 const mist43=Array.from({length:10},()=>ball(ring,exhaustMat,0,0,0,.4,.4,.4));
 const smoke36=Array.from({length:7},()=>ball(ring,exhaustMat,0,0,0,.4,.4,.4));
 const muzzle36=new T.Vector3();
 const backdrop42=group(ring);
 const themes42=MANOR.rooms.map((r,i)=>{
   const g=group(backdrop42);
   sets53.get(r.id).forEach((piece,j)=>{
     const copy=piece.clone();copy.position.set(j?16:-16,6,.25);copy.scale.setScalar(1.38);g.add(copy);
   });
   if(i>=10){
     for(let j=-4;j<=4;j++){
       const z=5+(i+j*3+12)%9;
       box(g,i===11?0x5c6466:oak,j*6,10,z/2,2,3,z);
       if(i!==11)ball(g,0x254338,j*6,10,z,3.5,3.3,4);
       else box(g,steel,j*6,10,z*.72,4,.67,1);
     }
   }else{
     for(const side of [-1,1]){
       box(g,fabric42[i],side*16,9,10,5,1,20);
       box(g,brass,side*16,8,8,5.1,.4,.83);
       box(g,oak,side*10,8,2,10,4,4);
       for(let j=0;j<5;j++)box(g,j%2?ivory:brass,side*10+j-2,7,5,.8,1,1+i%4)
     }
   }
   g.visible=false;return g;
 });
 const contacts42=[-1,1].map(()=>{const n=part(ring,pool,new T.MeshBasicMaterial({map:halo,color:0x000000,transparent:true,opacity:.8,depthWrite:false}),0,0,-.17,.41,.26,1);n.castShadow=false;return n});
 let fight;
 const trap45=group(ring,5,0,.35),jaws45=[];
 for(const sign of [-1,1]){
   const jaw=group(trap45);jaws45.push(jaw);
   for(let j=-4;j<=4;j++){
     const a=j*.34;
     box(jaw,steel,4*Math.sin(a),sign*4*Math.cos(a),0,1.65,.6,.65).rotation.z=-sign*a;
     box(jaw,ivory,4*Math.sin(a),sign*4*Math.cos(a),.73,.27,.39,1.33).rotation.x=.4*sign;
   }
   batch38(jaw,'jaw45'+sign);
 }
 board.addEventListener('duel33',({detail:d})=>{
   if(!active&&!d.fallen||still())return;
   if(fight)retire43(fight.h,fight.k);
   const h=figure(d.hero,d.weapon),k=figure(d.killer,'');
   for(const f of [h,k]){
     ring.add(f.root);
     f.tool.visible=f.parcel.visible=f.hammer25.visible=false;
   }
   themes42.forEach((g,i)=>g.visible=MANOR.rooms[i].id===d.room);
   const tile=MANOR.rooms.findIndex(r=>r.id===d.room);
   wall55.visible=tile>=0;
   atlas55.repeat.set(.197,.328);
   atlas55.offset.set((tile%5)/5+.0015,(2-Math.floor(tile/5))/3+.0026);
   fight={...d,h,k,start:d.start52??performance.now()};
   if(d.fallen){
     const ending=fight;
     function finalFrame(time){
       if(fight!==ending||active)return;
       showFight(time);
       if(fight===ending)requestAnimationFrame(finalFrame);
     }
     requestAnimationFrame(finalFrame);
   }
 });
 const contact56=new T.PointLight(0xffc891,0,32,1.8);
 ring.add(contact56);
 function showFight(time){
   if(!fight)return;
   if(!fight.started43&&fight.canvas.closest('#cut43')){fight.start=time;fight.started43=true}
   const {canvas:out,h,k,start,duration,defended,weapon}=fight,raw53=Math.max(0,((fight.clock44?.(time)??time)-start)/duration);
   const delta53=raw53-.65;
   const t=raw53-.66*delta53*Math.exp(-delta53*delta53/.005);
   if(t>1||still()||!out.isConnected||out.closest('[hidden]')){
     retire43(h,k);fight=null;return;
   }
   const push=Math.sin(Math.PI*Math.min(1,t/.38));
   const sting=Math.max(0,1-Math.abs(t-.65)*16);
   rim.intensity=1.15+Math.min(1,t*5)*1.62+sting*1.4;
   moon44.color.setHex(k.phantom?0x88e9ff:k.id==='butcher'?0x93b4de:0xff9a86);
   const swing=Math.sin(Math.PI*Math.min(1,Math.max(0,(t-.3)/.7)));
   const recoil=Math.sin(Math.PI*Math.min(1,Math.max(0,(t-.65)/.35)));
   k.root.position.set(12-7*swing+(defended?4*recoil:0),1,k.phantom?1.5+swing:0);
   h.root.position.set(-10+2*swing-(defended?0:4*recoil),0,0);
   k.body.rotation.z=0;h.body.rotation.y=0;
   k.root.rotation.z=-1.24;h.root.rotation.z=1.28;
   h.limbs[1].calf.rotation.x=.32*push;
   h.limbs[1].thigh.rotation.x=-.24*push;
   k.limbs[1].thigh.rotation.x=.39*push;
   k.limbs[1].calf.rotation.x=-.25*push;
   if(weapon==='sword'||weapon==='axe'){
     h.hand.rotation.z=(weapon==='axe'?-.56:.75)*(swing-recoil);
     h.limbs[1].arm.rotation.y=(weapon==='axe'?-.55:.68)*swing;
   }
   const snap45=Math.min(1,Math.max(0,(t-.58)*19));
   trap45.visible=!!fight.trap;
   if(trap45.visible){
     jaws45.forEach((v,i)=>v.rotation.x=(i?1:-1)*snap45*1.16);
     k.limbs[1].calf.rotation.x-=snap45*.54;
     k.root.position.z+=Math.sin(Math.PI*snap45)*1.5;
   }
   if(weapon==='axe'){
     h.limbs[1].arm.rotation.x-=1.18*push;h.limbs[1].elbow.rotation.x-=.55*push;
   }else if(weapon==='sword'){
     h.body.rotation.z=.62*push-.41*swing;
     h.hand.rotation.z+=.77*swing;
   }
   h.eyes29.forEach(eye=>eye.scale.z=1-.91*sting);
   k.body.rotation.x=.4*swing-(defended?.85*recoil:0);
   h.body.rotation.x=defended?-.17*swing:-.66*recoil;
   k.limbs[1].arm.rotation.x=-.5-2.25*swing+1.45*recoil;
   h.limbs[1].arm.rotation.x=-.48-(weapon==='revolver'?1.06:1.55)*swing;
   h.limbs[0].arm.rotation.x=-1.6*swing;
   h.hand.rotation.x=k.hand.rotation.x=1.48;
   for(const f of [h,k])f.limbs[0].thigh.rotation.x=-.48*swing;
   flare.color.set(defended?0xffdb94:0xd43a20);flare.intensity=Math.max(0,1-12*Math.abs(.65-t))*1600;
   shell40.visible=false;
   if(weapon==='revolver'){
     const reload=Math.sin(Math.PI*Math.min(1,Math.max(0,(t-.15)/.23)));
     h.limbs[0].elbow.rotation.x=-1.24*reload;h.limbs[0].arm.rotation.y=-.83*reload;
     h.hand.rotation.z=.87*reload;h.head.rotation.x+=reload*.38;
     h.limbs[1].arm.rotation.x-=.33*Math.sin(Math.PI*Math.min(1,Math.max(0,t-.65)*8));
     if(!fight.origin&&t>=.65){
       muzzle36.set(0,-4.55,.72);h.hand.localToWorld(muzzle36);fight.origin=muzzle36;
     }
   }
   if(fight.origin){
     const u=Math.max(0,(t-.65)*3);
     shell40.visible=u>0&&u<1;
     shell40.position.copy(fight.origin);shell40.position.x-=4+u*6;shell40.position.y-=u*4;shell40.position.z+=9*u-21*u*u;
     shell40.rotation.y=u*18;shell40.rotation.z=3*u;
   }
   for(const [i,puff] of smoke36.entries()){
     const u=(t-.65)*3.2-i*.05;
     puff.visible=!!fight.origin&&u>0&&u<1;
     if(!puff.visible)continue;
     puff.position.copy(fight.origin);puff.position.x+=4*u;puff.position.z+=6*u+Math.sin(i)*u;
     puff.position.y+=Math.cos(i*3)*u*2;puff.scale.setScalar(Math.sin(Math.PI*u)*1.28);
   }
   if(k.id==='butcher'){k.hand.rotation.y=.076*Math.sin(time*.06);k.teeth.forEach((v,i)=>v.position.y=-3-i-(time*.021)%1)}
   if(k.id==='maniac')k.head.rotation.z=-.42*swing+.68*recoil;
   if(k.phantom){
     k.root.position.z+=1.3*Math.sin(Math.PI*t);
     const reveal=Math.min(1,.32+4*t);
     k.root.scale.set(reveal,reveal,1+(1-reveal)*.47);
     k.root.rotation.z+=.77*(1-reveal);
   }
   if(k.phantom){
     const haunt=Math.sin(Math.PI*Math.min(1,t/.64));
     k.root.position.x-=22*haunt;k.root.position.y+=8*haunt;
     k.root.rotation.z+=2.63*haunt;h.head.rotation.z=-.73*haunt;
   }
   if(k.id==='maniac')k.root.position.x-=1.6*Math.sin(Math.PI*Math.max(0,Math.min(1,(t-.53)/.24)));
   if(k.id==='butcher')k.body.rotation.z=.17*swing*Math.sin(time*.026);
   const hit=Math.max(0,Math.min(1,(t-.65)*4.4)),slo=1-Math.pow(1-hit,2);
   h.limbs[1].elbow.rotation.x=-.36-.61*swing;
   h.limbs[0].calf.rotation.x=recoil*.67;
   h.head.rotation.z=-.42*swing;h.head.rotation.x=(defended?.21*recoil:-.51*recoil)+(weapon==='revolver'?.37*Math.sin(Math.PI*Math.min(1,Math.max(0,(t-.15)/.23))):0);
   k.limbs[1].elbow.rotation.x=-.72*(1-swing);
   rim.color.setHex(k.phantom?0x9bdbfa:k.id==='butcher'?0xffba70:0xff9a91);
   embers38.forEach((v,i)=>{
     v.visible=hit>0&&hit<1&&!!weapon;
     if(!v.visible)return;
     const a=i*2.4,r=slo*(5+i*.62);
     v.position.set(-4+Math.cos(a)*r,-2+Math.sin(a)*r,11+hit*(11+i)-hit*hit*23);
     v.rotation.y=Math.cos(a)*1.5;v.scale.z=1.8*(1-hit);
   });
   const wind43=Math.sin(Math.PI*Math.min(1,t/.35));
   if(k.id==='butcher'){
     k.limbs[0].arm.rotation.x=-1.24+wind43*.74;
     k.limbs[0].elbow.rotation.y=-.83+wind43*.54;
     k.hand.rotation.z=.14*Math.sin(time*.095)*wind43;
     const right=k.limbs[1];
     right.arm.rotation.x=-.69-.52*wind43-.87*swing+.31*recoil;
     right.elbow.rotation.x=-.59-.23*wind43+.22*swing;
     // Keep the guide bar roughly level in world space while the elbow pulls back.
     k.hand.rotation.x=.16-.43*wind43-.18*swing+.18*recoil-k.body.rotation.x-right.arm.rotation.x-right.elbow.rotation.x;
     k.hand.rotation.y+=.018*Math.cos(time*.16);
     flare.intensity+=wind43*260;
     k.links.forEach((v,i)=>{v.position.set(-2.2+i*.45,-2.16,7+Math.sin(i*.314)*-1.6);v.rotation.z=i%2*.87});
   }else if(k.id==='maniac'){
     k.limbs[1].arm.rotation.z=wind43*.64;
     k.body.rotation.z=.64*wind43-.38*swing;
   }
   for(const [i,puff] of mist43.entries()){
     const u=(t*2.35+i*.1)%1;
     puff.visible=k.id==='butcher'||k.phantom;
     if(!puff.visible)continue;
     k.hand.getWorldPosition(puff.position);
     puff.position.x+=Math.cos(i*4)*u*3;puff.position.z+=u*8;
     puff.position.y+=Math.sin(i*3)*u*4;puff.scale.setScalar(Math.sin(Math.PI*u)*(k.phantom?2:1.2));
   }
   const guard46=defended?Math.sin(Math.PI*Math.min(1,Math.max(0,(t-.44)/.43))):0;
   if(k.phantom)h.head.rotation.z-=.73*Math.sin(Math.PI*Math.min(1,t/.64));
   h.limbs[0].elbow.rotation.x=-.57*guard46;
   if(weapon==='sword'||weapon==='axe'){
     h.hand.rotation.y=guard46*(weapon==='axe'?-.71:1.04);
     h.limbs[1].arm.rotation.x-=.4*guard46;
     h.limbs[0].arm.rotation.y=-.89*guard46;
   }
   if(!defended){
     h.limbs[0].arm.rotation.x-=.84*hit;
     h.limbs[0].elbow.rotation.y=-1.24*hit;
     h.limbs[1].calf.rotation.x+=.92*hit;
     h.root.position.z-=1.12*hit;
   }
   const attack40=Math.sin(Math.PI*t),drift40=k.phantom?7*Math.sin(t*5):k.id==='maniac'?Math.sin(t*14)*3:0;
   lens.position.set(12*Math.sin((t-.5)*2.1)+drift40,-49+14*swing+recoil*2+attack40*(k.id==='butcher'?4:0),20-8*swing+Math.sin(21*hit)*(1-hit)+(k.phantom?6*attack40:0));
   ring.background.setHex(k.phantom?0x10232d:k.id==='butcher'?0x2d1611:0x19141e);
   contacts42[0].position.x=h.root.position.x;contacts42[1].position.x=k.root.position.x;
   lens.position.x+=4*push-4*recoil;
   lens.position.z+=4*(1-swing)-2.4*push;
   const detail45=Math.sin(Math.PI*Math.min(1,Math.max(0,(t-.17)/.32)));
   lens.position.x-=detail45*(weapon?9:3);
   lens.zoom=1.01+detail45*.16+.12*swing+.04*recoil+.22*wind43+.1*sting;lens.updateProjectionMatrix();
   lens.lookAt(5*wind43-3*swing+(defended?4:-5)*recoil,0,9+1.6*swing);
   if(!fight.preview47){
     const dodge=defended?Math.sin(Math.PI*T.MathUtils.smoothstep(t,.49,.93)):0;
     const stagger=defended?0:Math.sin(Math.PI*T.MathUtils.smoothstep(t,.64,1));
     h.root.position.y-=3.9*dodge;
     h.body.rotation.y=.49*dodge-.27*stagger;
     h.head.rotation.z+=.58*dodge-.34*stagger;
     h.limbs[0].calf.rotation.x+=.66*dodge+.92*stagger;
     h.limbs[0].thigh.rotation.x-=.56*dodge-.54*stagger;
     h.root.position.z-=1.4*stagger+.62*dodge;
     k.root.position.y+=k.phantom?3*Math.sin(t*6.28):k.id==='maniac'?2.7*wind43:0;
     if(k.phantom)k.root.position.z+=4*wind43+1.8*recoil;
     const aim=T.MathUtils.smoothstep(t,.07,.29)-T.MathUtils.smoothstep(t,.35,.53);
     const finish=T.MathUtils.smoothstep(t,.69,.88);
     lens.position.x+=aim*7+finish*(defended?5:-5);
     lens.position.y+=aim*5+finish*3;lens.position.z-=aim*4+finish*3;
     // Leave space for the hovering ghost and the HUD along the top.
     lens.position.y-=k.phantom?13:6;
     lens.position.z+=k.phantom?4:1.6;
     lens.lookAt(4*aim+(defended?3:-5)*finish,0,(k.phantom?12.9:10.2)+1.2*aim);
     lens.rotateZ(.047*aim+.048*sting*(defended?1:-1));
   }
   if(fight.preview47){
     lens.position.set(-3,-49,17);lens.lookAt(0,0,10.5);
     h.limbs[1].arm.rotation.x=-1.24+.07*Math.sin(time*.004);
     h.limbs[1].elbow.rotation.x=-.48;
     k.head.rotation.z=Math.sin(time*.002)*.25;
     k.body.rotation.x=.13+.08*Math.sin(time*.003);
   }
   if(!fight.preview47){
     const close=Math.exp(-(((t-.51)/.105)**2));
     const focus=(weapon?h:k).hand.getWorldPosition(new T.Vector3());
     lens.position.lerp(focus,.25*close);
     const target=lens.getWorldDirection(new T.Vector3()).multiplyScalar(36).add(lens.position);
     lens.lookAt(target.lerp(focus,.46*close));
   }
   if(!fight.preview47){
     const brace=Math.sin(Math.PI*T.MathUtils.smoothstep(t,.28,.67));
     const snap=Math.exp(-(((t-.59)/.043)**2));
     if(weapon==='revolver'){
       h.limbs[1].elbow.rotation.x-=snap*.52;
       lens.position.z+=snap*1.15;
       ring.background.lerp(new T.Color(0xe4b879),snap*.47);
     }
     if(weapon==='sword'||weapon==='axe'){
       h.limbs[0].arm.rotation.y+=brace*.38;
       lens.rotateZ(.047*brace);
     }
     if(k.phantom)lens.rotateZ(.084*Math.sin(t*7)*brace);
     else if(k.id==='butcher')lens.position.z-=1.6*brace;
     else lens.position.x+=.58*Math.sin(t*61)*brace;
   }
   if(fight.fallen){
     const fall=T.MathUtils.smoothstep(t,.66,.97);
     const lift=k.phantom?Math.sin(fall*Math.PI)*6:0;
     const roll=k.id==='maniac'?-1:1;
     h.root.rotation.y=roll*fall*1.5;h.root.position.z=lift+fall*2.4;
     h.root.position.x-=fall*5;
     k.body.rotation.x+=fall*(k.phantom?-.3:k.id==='butcher'?.48:.22);
     k.limbs[1].arm.rotation.x-=fall*(k.id==='butcher'?1.1:.52);
     lens.position.x+=roll*fall*11;lens.position.z+=fall*(k.phantom?12:5);
     lens.lookAt(-4*fall,0,10-5*fall+lift*.5);
     rim.intensity*=1-.76*fall;
     if(k.phantom){
       const drain=T.MathUtils.smoothstep(t,.58,.96);
       h.root.scale.set(1-.51*drain,1-.56*drain,1+.21*drain);
       k.root.position.z+=drain*2.9;
       lens.rotateZ(.115*drain);moon44.color.setHex(0x56bacc);
     }else if(k.id==='butcher'){
       k.limbs[1].arm.rotation.x-=.46*fall;
       k.hand.rotation.z=.034*Math.sin(t*280)*fall;
       lens.position.z-=3.8*fall;lens.rotateZ(.037*Math.sin(t*90)*fall);
     }else{
       k.root.position.y-=fall*3.1;
       k.head.rotation.z+=.5*fall;
       lens.position.x-=fall*5.2;lens.rotateZ(-.13*fall);
     }
   }
   if(!fight.preview47&&!fight.fallen){
     // Tight cut on the wind-up, followed by a parry or a stagger.
     const anticipation=Math.sin(Math.PI*T.MathUtils.smoothstep(t,.04,.43));
     const after=Math.sin(Math.PI*T.MathUtils.smoothstep(t,.63,.985));
     k.body.rotation.z-=anticipation*.25;
     h.head.rotation.z+=anticipation*.29;
     h.root.position.y+=(defended?-1:1)*after*2.3;
     h.limbs[0].thigh.rotation.x-=after*(defended?.45:.76);
     h.limbs[0].calf.rotation.x+=after*(defended?.51:1);
     if(defended){
       h.body.rotation.y-=.23*after;
       k.root.rotation.z+=after*.34;
     }else{
       h.body.rotation.x+=.45*after;
       h.limbs[0].elbow.rotation.x-=1.4*after;
     }
     const pan=anticipation*4-(defended?-1:1)*after*3;
     lens.position.x+=pan;lens.position.z+=2*after;
     lens.rotateY(.021*pan);lens.rotateZ(.019*after);
     contact56.position.set(.5,-3,weapon==='revolver'?12:9);
     contact56.color.setHex(defended?0xb7e4ff:0xff9d64);
     contact56.intensity=390*sting+60*after;
   }else contact56.intensity=0;
   renderer.render(ring,lens);out.getContext('2d').drawImage(canvas,0,0,out.width,out.height);
   out.classList.add('ready');
 }
 // Shared lighting for the item preview studio.
 const key36=new T.DirectionalLight(0xffe3bd,3.8),back36=new T.DirectionalLight(0xbde9ff,1.8);
 key36.position.set(6,-14,22);back36.position.set(-6,6,9);

 // Reuse the board context. One small preview per frame, then keep the pixels in its slot.
 const shelf39=new T.Scene(),lens39=new T.OrthographicCamera(-7.3,7.3,5.1,-5.1,.1,80);
 lens39.up.set(0,0,1);lens39.position.set(6,-19,8);lens39.lookAt(0,0,0);
 shelf39.add(key36.clone(),back36.clone(),new T.HemisphereLight(0xffefd6,0x65555b,1.15));
 const models39=new Map();
 function model39(id){
   const g=new T.Group();
   const b=(...a)=>box(g,...a),o=(...a)=>ball(g,...a);
   switch(id){
     case 'key':
       o(brass,-2.7,0,0,1.6,.6,1.6);b(brass,1,0,0,6,.68,.72);
       for(const x of [2.4,3.8])b(brass,x,0,-.7,.58,.64,1.6);break;
     case 'revolver':
       b(oak,-3,0,-1.7,1.8,1.6,4).rotation.y=.3;b(steel,0,0,1.55,9,1,1.2);
       b(ink,4.5,0,1.55,.15,1.12,1.3);b(steel,3.8,0,2.4,.51,.36,.53);
       o(steel,-1,0,1,1.97,1.5,1.68);b(brass,-1,0,-.8,.26,.4,1.18);break;
     case 'ammo':
       for(let i=-2;i<=2;i++){b(brass,i*1.65,0,0,1.25,1.25,4);o(steel,i*1.65,0,2,.61,.61,1.1);b(ink,i*1.65,0,-1.6,1.35,1.35,.2)}break;
     case 'axe':
       b(oak,0,0,0,.8,.8,9);b(ink,0,0,2.9,3,1,2.5);b(steel,-1.7,0,2.8,1.4,.66,3.45);g.rotation.y=.85;break;
     case 'sword':case 'shortSword':
       b(steel,1,0,0,id==='sword'?8:5,.4,1.13);b(oak,-3.6,0,0,2.9,.7,.66);b(brass,-2.5,0,0,.53,.9,3.1);o(brass,-5,0,0,.6,.6,.6);g.rotation.y=-.43;break;
     case 'lantern':
       b(0xffdc87,0,0,0,3,3,4);
       for(const sign of [-1,1]){
         b(ink,0,0,sign*2.35,4,4,.72);
         for(const side of [-1,1])b(brass,sign*1.61,side*1.61,0,.32,.32,4);
       }
       o(brass,0,0,2.87,.93,.93,.44);break;
     case 'bandage':case 'toolbox':
       b(id==='bandage'?0x9c302a:0x36554c,0,0,-.42,8,3,5);b(brass,0,0,2.49,3,.8,.76);
       for(const s of [-1,1])b(ink,s*2.88,-1.56,0,.53,.42,4.66);
       if(id==='bandage'){b(ivory,0,-1.6,0,1,.36,3);b(ivory,0,-1.6,0,3,.36,1)}
       else b(brass,0,-1.6,.6,1,.42,1.2);break;
     case 'map':
       for(let i=-1;i<=1;i++){b(ivory,i*2.9,0,0,3.2,.25,6).rotation.z=i===0?.34:-.34;
         b(oak,i*2.9,-.63,i*.78,2.2,.15,.22);b(ink,i*2.9,-.64,0,.21,.2,3.7)}break;
     case 'camera':
       b(ink,0,0,0,8,3,5);b(steel,0,0,2.77,3,2,.7);o(steel,0,-1.6,0,2.1,1.8,2.1);o(0x1d3d4c,0,-2.8,0,1.6,1.4,1.6);break;
     case 'barricade':
       for(const s of [-1,1]){b(oak,0,s*.4,0,10,.75,1.6).rotation.y=s*.54;b(brass,s*3,-.56,1.8,.49,.5,.5)}break;
     case 'herb':
       for(let i=-2;i<=2;i++)o(0x549852,i*1.33,0,0,.93,.72,3.36).rotation.y=i*.4;break;
     case 'trap':case 'amulet':
       for(let i=0;i<16;i++){const a=i*.392699;b(id==='trap'?steel:brass,3*Math.sin(a),0,3*Math.cos(a),1.37,1,id==='trap'?1.5:.6).rotation.y=a}
       if(id==='amulet')o(0x17836e,0,0,0,1.7,1,2.25);break;
     default:
       b(({whiskey:0x985121,flare:0xa83929,adrenaline:0x663444,fertilizer:0x49713d})[id]||0x558a81,0,0,-.71,3.2,2.6,5);
       b(ivory,0,-1.32,-.4,2.84,.12,2.4);b(steel,0,0,2.3,1.5,1.3,1.6);b(brass,0,0,3.22,1.8,1.6,.42);
   }
   batch38(g,'gear39.'+id);
   return g;
 }
 const props41=new Map();
 function show41(time){
   const v=board.prop41;
   for(const a of props41.values())a.visible=false;
   if(!v||still()||time-v.at>1300)return;
   const f=actors.get(v.id);if(!f||!f.root.visible)return;
   const t=Math.max(0,(time-v.at)/1300),s=Math.sin(Math.PI*t);
   let g=props41.get(v.kind);
   if(!g){g=model39(v.kind);scene.add(g);props41.set(v.kind,g)}
   g.visible=true;g.rotation.set(.5,t*1.6,.12);
   g.position.set(f.x+7,-f.y,14+8*s);g.scale.setScalar(2.2*Math.min(1,s*3));
   if(v.kind==='trap'){g.rotation.x=1.57;g.position.z=1+11*(1-t);g.scale.y*=1-.83*Math.max(0,2*t-1)}
   if(v.kind==='whiskey'){g.position.x+=t*16;g.position.z+=6*s-14*t;g.rotation.y=t*6}
   if(v.kind==='key'){g.rotation.x=.4+t*3;g.rotation.y=0}
 }
 function gear39(){
   const out=document.querySelector('#tactics35[open] canvas[data-model39]:not(.ready39)');
   if(!out)return;
   const id=out.dataset.model39;
   if(!models39.has(id))models39.set(id,model39(id));
   const prop=models39.get(id);
   const v=renderer.getViewport(new T.Vector4()),size=renderer.getSize(new T.Vector2()),width=Math.min(size.x,size.y,180);
   shelf39.add(prop);renderer.setViewport(0,0,width,width*.7);
   renderer.render(shelf39,lens39);
   const w=width*renderer.getPixelRatio();
   out.getContext('2d').drawImage(canvas,0,canvas.height-w*.7,w,w*.7,0,0,out.width,out.height);
   out.classList.add('ready39');shelf39.remove(prop);renderer.setViewport(v);
 }
 const sparkMatrix36=new T.Matrix4(),sparkScale36=new T.Vector3(),eye36=new T.Vector3();

 // Four draw calls for the wall runs, including their translucent cutaways.
 // Detached originals retain the exact static transforms used for line-of-sight tests.
 const wallRuns56=[paper43,mat(0xbf9055),faded,faded].map((material,i)=>{
   const m=new T.InstancedMesh(cube,material,walls.length);
   m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);
   m.castShadow=m.receiveShadow=i<2;
   scene.add(m);return m;
 });
 for(const w of walls){
   for(const n of [w.mesh,w.cap]){n.updateMatrix();scene.remove(n)}
 }
 function rebuildWalls56(){
   for(const m of wallRuns56)m.count=0;
   for(const w of walls){
     if(w.hidden56)continue;
     const i=w.cut56?2:0;
     for(const j of [0,1]){
       const m=wallRuns56[i+j];
       m.setMatrixAt(m.count++,(j?w.cap:w.mesh).matrix);
     }
   }
   for(const m of wallRuns56)m.instanceMatrix.needsUpdate=true;
 }
 rebuildWalls56();
 // Score camera rays at torso height. Keep the chosen side until the subject moves.
 function angle56(x,y,yaw,pitch){
   const distance=10/Math.max(.15,Math.tan(pitch));
   function score(a){
     const dx=Math.sin(a)*distance,dy=Math.cos(a)*distance;
     let hits=0;
     for(const w of walls){
       const ax=w.bx-w.x,ay=w.by-w.y,det=dx*ay-dy*ax;
       if(Math.abs(det)<.001)continue;
       const t=((w.x-x)*ay-(w.y-y)*ax)/det,u=((w.x-x)*dy-(w.y-y)*dx)/det;
       if(t>=0&&t<1&&u>=0&&u<=1)hits+=2-t;
     }
     return hits;
   }
   let best=score(yaw),offset=0;
   if(best)for(const d of [.45,-.45,.87,-.87]){
     const n=score(yaw+d)+Math.abs(d)*.42;
     if(n<best){best=n;offset=d}
   }
   return offset;
 }
 const ornaments=group(scene),flames=[],webThreads=[];
 const wax=new T.MeshBasicMaterial({color:0xffdd85});
 for(const w of walls.filter(w=>w.len>24).filter((_,i)=>i%3===0)){
   const g=group(ornaments,w.x,-w.y,8);g.rotation.z=w.mesh.rotation.z;
   box(g,brass,5,0,.4,3,2,.8);box(g,ivory,5,0,2,1.3,1.3,3);
   flames.push(ball(g,wax,5,0,4,.6,.6,1));
   const point=(u,v)=>new T.Vector3(w.x+u*Math.cos(g.rotation.z),-w.y+u*Math.sin(g.rotation.z),8-v);
   for(let j=1;j<=4;j++){
     webThreads.push(point(0,0),point(3*j,6-j));
     for(let r=1;r<4;r++)webThreads.push(point(j*r,(6-j)*r/3),point((j-1)*r,(7-j)*r/3));
   }
 }
 ornaments.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(webThreads),new T.LineBasicMaterial({color:0xe5dfcf,transparent:true,opacity:.45})));
 const shadeGeo=new T.CircleGeometry(1,18),shadeMat=new T.MeshBasicMaterial({color:0x140e0c,transparent:true,opacity:.28,depthWrite:false});
 const preview40=group(scene),ghostPaint40=new T.MeshBasicMaterial({color:0x9effe1,transparent:true,opacity:.32,depthWrite:false});
 const pulse40=new T.MeshBasicMaterial({color:0xffe399,transparent:true,opacity:.6,depthWrite:false});
 const trail40=Array.from({length:7},()=>ball(preview40,pulse40,0,0,0,1,1,.4));
 const outline40=group(preview40),limb40=[];
 const part40=(g,x,z,a,b,c)=>{const o=ball(g,ghostPaint40,x,0,z,a,b,c);o.castShadow=o.receiveShadow=false};
 part40(outline40,0,16,2.04,2.07,2.49);part40(outline40,0,10.6,3.2,2,4.14);
 for(const sign of [-1,1]){
   const leg=group(outline40,sign*1.35,0,7.8),arm=group(outline40,sign*3.1,0,13);
   part40(leg,0,-3.6,1,1,3.8);part40(arm,0,-3,.88,.95,3.4);
   limb40.push({leg,arm,sign});
 }
 let walk40,pts40=[],start40=0;
 function previewPath40(time){
   const route=board.route44||board.walk40;
   if(route!==walk40){
     walk40=route;start40=time;pts40=route?window.trace40(route):[];
     trail40.forEach((v,i)=>{v.visible=!!pts40[i];v.castShadow=false;if(v.visible)v.position.set(pts40[i][0],-pts40[i][1],1.3)});
   }
   preview40.visible=!state.paused&&!fight&&pts40.length>1;
   if(!preview40.visible)return;
   const limit=pts40.length-1,progress=still()?limit:Math.min(limit,(time-start40)/310%(limit+2));
   const j=Math.min(limit-1,Math.floor(progress)),fraction=progress-j;
   const [x,y]=pts40[j],[a,b]=pts40[j+1];
   outline40.position.set(x+(a-x)*fraction,-y-(b-y)*fraction,1.2);
   outline40.rotation.z=Math.atan2(a-x,b-y);
   for(const {leg,arm,sign} of limb40){
     leg.rotation.x=progress===limit?0:sign*.6*Math.sin(progress*6.28);
     arm.rotation.x=-leg.rotation.x;
   }
 }
 const glow40=Array.from({length:11},()=>box(panel25,ivory,0,0,0,.16,.22,.85));
 let lastGear40=-1;
 const reflections40=chandeliers.map(l=>{
   const o=new T.Mesh(pool,new T.MeshBasicMaterial({map:halo,color:0xffdb9c,transparent:true,opacity:.2,depthWrite:false,blending:T.AdditiveBlending}));
   o.position.set(l.x,-l.y-6,.41);o.scale.set(.31,.8,1);scene.add(o);return o;
 });
 const adaptive={level:0,slow:0,fast:0};
 let frames50=0,since50=0;
 const flecks50=Array.from({length:12},()=>ball(scene,new T.MeshBasicMaterial({color:0xffbb56}),0,0,0,.35,.35,.35));
 const haze50=Array.from({length:6},()=>ball(scene,new T.MeshBasicMaterial({color:0xd9e4ed,transparent:true,opacity:.2,depthWrite:false}),0,0,0,.4,.4,.4));
 let sampleStart=0,rendered=0;
 let active=false,state,last=0,raf,prevAngle,size='',visible=true;
 const observer=new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)start()});
 observer.observe(board);
 const boardNode=document.querySelector('#game');
 let lean55=false,slow55=0,quick55=0;
 const frustum55=new T.Frustum(),projection55=new T.Matrix4(),sphere55=new T.Sphere();
 function cull55(camera){
   frustum55.setFromProjectionMatrix(projection55.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   for(const g of interiors45.children){
     sphere55.center.copy(g.position);sphere55.center.z=8;
     sphere55.radius=g.userData.radius55||85;
     g.visible=frustum55.intersectsSphere(sphere55);
   }
 }
 const motionPref=matchMedia('(prefers-reduced-motion:reduce)');
 const still=()=>document.body.matches('.economy,.still-manor,.quiet50')||motionPref.matches;
 function tick(time){
   raf=0;if(!active||!visible||document.hidden||boardNode.classList.contains('hidden'))return;
   start();
   if(board.overview55&&!fight&&!board.tour53)return;
   const waiting57=state?.status==='playing'&&state.phase!=='survivors'&&state.phase!=='monster'&&!fight&&!board.tour53&&!board.orbit39?.dirty&&!board.cut52&&!board.search42;
   if(!fight&&time-last<(state?.paused?110:waiting57?65:0))return;
   if(!fight&&time-last<180&&document.querySelector('#sheet55[open],#opts54[open]'))return;
   if(time-last<(still()?80:adaptive.level===2?47:board.dataset.fps38==='60'?15.5:lean55?28:32))return;
   // Update shadow maps at most once per scene tick, including inset renders.
   sun.shadow.autoUpdate=false;
   if(time-shadow38>(adaptive.level?200:board.orbit39?.range>340?165:98)){sun.shadow.needsUpdate=true;shadow38=time}
   const interval=time-last;
   const auto=board.classList.contains('safe50')&&board.dataset.quality!=='low'&&(board.dataset.quality!=='auto'||document.querySelector('#auto21')?.checked);
   frames50++;
   if(time-since50>=1500){
     const n=document.querySelector('#meter50');
     if(n)n.textContent=Math.round(1000*frames50/(time-since50))+' FPS · '+(['Полная детализация','Снижены тени','Экономия ресурсов'][adaptive.level]);
     frames50=0;since50=time;
   }
   for(const p of flecks50)p.visible=false;
   for(const p of haze50)p.visible=false;
   if(!auto)Object.assign(adaptive,{level:0,slow:0,fast:0});
   else if(!still())tune33(adaptive,adaptive.level===2&&interval<53?40:interval);
   const level=auto&&navigator.connection?.saveData?2:adaptive.level;
   if(board.dataset.auto33!==String(level)){
     board.dataset.auto33=level;
     board.classList.toggle('lite21',level===2);
     board.dispatchEvent(new Event('quality21'));
   }
   let tracking=null;
   const quality=board.dataset.quality||'auto';
   if(auto&&quality==='auto'&&!still()&&interval<250){
     slow55=interval>44?slow55+1:Math.max(0,slow55-1);
     quick55=interval<37?quick55+1:0;
     if(slow55>=6)lean55=true;
     if(quick55>=240)lean55=false;
   }else if(!auto||quality!=='auto')lean55=false;
   const lite=quality==='low'||level===2;
   const density=({low:1,normal:1.25,high:1.75,ultra:2.25})[quality];
   last=time;
   const bounds=board.getBoundingClientRect();if(!bounds.width)return;
   const dim=board.clientWidth+'x'+board.clientHeight+':'+lite+quality+level+auto+lean55;
   const cap52=auto?(level===2?290000:lean55?340000:level?720000:3000000):quality==='low'?520000:Infinity;
   if(dim!==size){
     ornaments.visible=!lean55&&!lite&&!level;
     rain.geometry.setDrawRange(0,level?80:quality==='normal'?128:200);dust.geometry.setDrawRange(0,level?32:quality==='normal'?48:80);
     renderer.shadowMap.enabled=!lite&&!lean55&&!(auto&&level);
     const pixels=level||quality==='normal'?512:quality==='ultra'?2048:1024;
     if(sun.shadow.mapSize.x!==pixels){
       sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(pixels,pixels);
     }
     renderer.setPixelRatio(Math.min(Math.sqrt(cap52/Math.max(1,board.clientWidth*board.clientHeight)),lite?1:level?1.12:density||Math.min(board.clientWidth<640?1.35:2,Math.max(1.25,devicePixelRatio)),(quality==='ultra'?3456:2304)/board.clientWidth));renderer.setSize(board.clientWidth,board.clientHeight,false);size=dim;
   }
   const tilt=Number(angle.value)*Math.PI/180;
   if(tilt!==prevAngle){
     camera.position.set(206.5,-160-500*Math.sin(tilt),500*Math.cos(tilt));camera.up.set(0,Math.cos(tilt),Math.sin(tilt));
     camera.lookAt(206.5,-160,0);camera.top=160*Math.cos(tilt);camera.bottom=-camera.top;
     camera.updateProjectionMatrix();prevAngle=tilt;
   }
   const tokens=new Map();
   for(const node of board.querySelectorAll('.map-room .token[data-piece]:not(.dead):not(.in-transit),.moving-piece[data-piece]:not([data-wait26])'))tokens.set(node.dataset.piece,node);
   const spots=[],now=still()?0:time/1000;
   trace55.visible=false;
   interiors45.visible=!lite&&(!level||bounds.width>board.clientWidth*1.12);
   if(interiors45.visible){
     if(!board.orbit39)for(const g of interiors45.children)g.visible=true;
     for(const tick of moving45)tick(now);
   }
   locks39.forEach((v,i)=>{
     v.root.visible=i<state.keysRequired&&state.keysFound!=null&&(!state.crossroads||state.youRole==='survivor'||state.players.some(p=>p.id===state.youId&&p.role==='survivor'));
     v.open+=((i<state.keysFound?1:0)-v.open)*(still()?1:.21);
     v.shackle.rotation.y=-v.open*1.1;v.shackle.position.z=3+v.open*2;
   });
   beacon39[0].visible=state.players.some(p=>p.role==='survivor'&&p.hp&&!p.escaped&&p.inventory?.some(c=>c.kind==='map')&&(!state.crossroads||p.id===state.youId))&&state.keysFound>=state.keysRequired;
   beacon39[1].visible=state.radio?.complete;
   for(const b of beacon39)b.children[1].scale.setScalar(1.7+.55*Math.sin(now*6));
   const rich38=!lite&&!level&&board.dataset.mood38==='1';
   roof38.visible=rich38;
   vapor38.forEach((v,i)=>{
     v.visible=rich38&&!!now;
     if(!v.visible)return;
     const t=(now*.39+i/6)%1;
     v.position.set(213+i%2*9+2*Math.sin(i+now),-29-t*2,12+12*t);
     v.scale.set(.12+t*.28,.14+t*.24,1);v.material.opacity=.32*Math.sin(Math.PI*t);
   });
   for(const mark of prints35){
     mark.visible=!!now&&!lite&&now<mark.until&&tokens.has(mark.owner);
     if(mark.visible)mark.material.opacity=.32*(mark.until-now);
   }
   for(const gate of gates35){
     const u=(now-gate.at)/1.45;
     gate.root.visible=!!now&&!lite&&u>=0&&u<1;
     if(gate.root.visible){
       gate.hinge.rotation.z=-1.52*Math.sin(Math.PI*u);
       gate.hinge.position.y=-.4-Math.sin(Math.PI*u)*.8;
     }
   }
   const install40=(time-lastGear40)/950;
   glow40.forEach((v,i)=>{
     v.visible=!lite&&!!now&&lastGear40>0&&install40<1;
     if(!v.visible)return;
     const a=i*2.4;
     v.position.set(Math.sin(a)*install40*9,-3-install40*2,4+Math.cos(a)*install40*8+9*install40-11*install40*install40);
     v.rotation.y=a+install40*4;
   });
   gears35.forEach((v,i)=>{
     v.position.z=3.8+(now&&lastGear40>0&&install40<1&&i===state.radio.progress-1?8*(1-install40)**2:0);
     v.visible=!lite&&i<state.radio?.progress;
     v.rotation.y=(i%2?1:-1)*now*(state.radio?.complete?1.6:.31);
   });

   const storm=Math.min(1,state.round/9),flash=weather.checked&&board.dataset.weather!=='off'&&now&&now%18>17.35?Math.max(0,Math.sin(now*31))**6:0;
   glint53.visible=!lite&&flash>.01;glint53.material.opacity=flash*.47;
   // A scenic silhouette follows a fixed clock, independent of hidden movement.
   const breeze=!lite&&weather.checked&&board.dataset.weather!=='off'&&now;
   flames48.forEach((flame,i)=>{
     flame.scale.z=breeze?1.18+.28*Math.sin(now*13+i)+.18*Math.cos(now*17-i):1;
     flame.rotation.y=breeze?.23*Math.sin(now*6+i):0;
   });
   details46.visible=!lean55&&!!breeze&&!level&&board.haunt54!==false;
   if(details46.visible){
     const u=(now%24)/3.3;
     rat46.visible=u<1;
     if(rat46.visible){
       rat46.position.set(160+65*u,-145-6*Math.sin(u*6.28),.19+.23*Math.abs(Math.sin(now*24)));
       rat46.rotation.z=1.57-.54*Math.cos(u*6.28);tail46.rotation.z=.32*Math.sin(now*13);
     }
     leaf46.forEach((v,i)=>{
       const t=(now*.16+i*.33)%1;
       v.position.set(339+t*41,-135-i*4+5*Math.sin(t*7+i),1+8*Math.sin(Math.PI*t));
       v.rotation.set(now*4+i,t*6,i+now*2);
     });
     steam46.forEach((v,i)=>{
       const t=(now*.31+i/7)%1;
       v.position.set(261+Math.sin(t*6)*2,-27,8+t*14);v.scale.setScalar(.6+t*2.9);
       v.material.opacity=Math.sin(Math.PI*t)*.125;
     });
     const fall=Math.min(1,Math.max(0,(now%45-36)*1.25));
     portrait46.visible=now%45<42;
     portrait46.position.z=15-14*fall*fall;
     portrait46.position.y=-202-7*fall;
     portrait46.rotation.set(1.57*fall,.26*(1-fall)*Math.sin(fall*5),.31*fall);
   }
   atmosphere(breeze?now:0,storm);
   grove.forEach((g,i)=>{g.rotation.y=breeze?Math.sin(now*1.6+i)*.12*(.4+storm):0});
   mist.forEach((g,i)=>{g.visible=!!breeze;if(breeze){
     g.position.x=42+i*77+Math.sin(now*.35+i)*26;g.position.y=-286+6*Math.sin(now*.42+i);g.material.opacity=.16+storm*.18;
   }});
   streaks58.visible=!!breeze&&!lite&&!lean55&&weather.checked&&board.dataset.weather!=='off';
   if(streaks58.visible){
     for(let i=0;i<drops58.length/6;i++){
       const [x,y]=windows[i>>4],z=2+12*(1-(now*(.55+.12*(i%6))+i*.618)%1);
       const dx=x-8+(i*13.4)%16+.35*Math.sin(z+i);
       drops58.set([dx,-y-.8,z,dx+.23,-y-.8,z+1+storm],6*i);
     }
     rain58.attributes.position.needsUpdate=true;
     streaks58.material.opacity=.2+.23*storm+.35*flash;
   }
   shine29.forEach((v,i)=>{
     v.visible=!lite;v.material.opacity=.16+flash*.33+(breeze?.036*Math.sin(i+now*2.7):0);
     v.rotation.z=-.29+i*.11+(breeze?.03*Math.cos(now+i):0);
   });
   const drift=now%28;
   visitor.visible=!!breeze&&!lite&&drift>22&&drift<24;
   if(visitor.visible){
     const [wx,wy]=windows[Math.floor(now/28)%windows.length];
     visitor.position.set(wx+(drift-23)*9,-wy+1,1);
     visitor.scale.setScalar(Math.sin(Math.PI*(drift-22)/2));
   }
   if(lite)rain.visible=dust.visible=false;
   for(const [i,l] of chandeliers.entries()){
     const hit40=shake&&now?Math.max(0,1-(time-shake.time)/1250):0;
     const sway=breeze?Math.sin(now*1.38+i)*(.075+.07*storm)+.075*flash+.21*hit40*Math.sin(now*8+i):0;
     const reflection=reflections40[i];
     reflection.visible=!lean55&&!lite&&!level;
     reflection.position.x=l.x+18*sway;reflection.rotation.z=sway*.91;
     reflection.material.opacity=.13+.05*Math.sin(now*3+i)+.1*hit40;
     l.pivot.rotation.y=sway;l.pivot.rotation.x=sway*.4;
     l.pivot.rotation.z=breeze?.045*Math.sin(now*.88+i)+sway*.26:0;
     l.spill.position.y=-l.y+8*sway;
     l.spill.position.x=l.x-24*sway;l.spill.material.opacity=.32+.04*Math.sin(now*8+i);
     l.pivot.visible=!lite;
   }
   const flicker=breeze?Math.sin(now*6.7)*.09+Math.sin(now*14)*.04:0;
   const lead=actors.get(state.actingHeroId||state.youId);
   const source25=lead?chandeliers.reduce((best,c)=>Math.hypot(c.x-lead.x,c.y-lead.y)<Math.hypot(best.x-lead.x,best.y-lead.y)?c:best):chandeliers[0];
   const danger=Number(board.dataset.danger28||0);
   lamp25.color.setHex(danger===2?0xff653b:danger?0xff9951:0xffaa52);
   light.intensity=lite?0:12000*(1+flicker*.52);
   if(shake){
     const dt=(time-shake.time)/1000;
     const r=MANOR.rooms.find(v=>v.id===shake.room);
     if(r){
       const g=damage24.get(r.id);
       const wave=still()||dt>1?0:Math.sin(dt*24)*Math.exp(-dt*4);
       if(g)g.rotation.z=wave*.64;
       const shelf=shelves23.get(r.id);
       if(shelf)shelf.tray.parent.rotation.y=wave*.15;
     }
     if(dt>1)shake=null;
   }
   const glide56=still()?1:1-Math.exp(-interval/240);
   lamp25.position.x+=(source25.spill.position.x-lamp25.position.x)*glide56;
   lamp25.position.y+=(source25.spill.position.y-lamp25.position.y)*glide56;
   lamp25.position.z=17+1.5*flicker;
   const dip56=breeze&&danger?Math.max(0,Math.sin(now*1.83))**28:0;
   lamp25.intensity=lite?0:345*(1+flicker)*(1-flash*.5)*(1-.56*dip56);
   source25.spill.material.opacity*=1-.68*dip56;
   if(breeze)source25.spill.position.x+=1.46*Math.sin(now*2.7);
   sun.position.x=-90+(breeze?Math.sin(now*.33)*24+flash*83:0);
   sun.position.y=-284+(breeze?Math.cos(now*.26)*17:0);
   if(ornaments.visible)flames.forEach((f,i)=>f.scale.z=1+(breeze?.27*Math.sin(i+now*11):0));
   const signal54=board.repair54?(time-board.repair54.start)/board.repair54.ms:2;
   const transmitting=state.radio?.complete||signal54>=0&&signal54<1;
   dial25.rotation.y=-.89+.35*(state.radio?.progress||0)+(transmitting?.13*Math.sin(now*23):0);
   waves54.forEach((wave,i)=>{
     wave.visible=!!transmitting&&!lite&&!still();
     if(!wave.visible)return;
     const t=(now*.85+i/3)%1;
     wave.scale.setScalar(1+12*t);wave.material.opacity=.76*(1-t);
     wave.position.z=18+t*5;
   });
   bulbs25.forEach((v,i)=>v.material=mat(i<(state.radio?.progress||0)?0x63ffb7:0x493325));
   const pass=now%35;
   shadow.visible=board.haunt54!==false&&pass>31&&pass<34;
   if(board.haunt54&&breeze&&now%37<1.38)lamp25.intensity*=.57+.43*Math.cos(now*43);
   shadow.position.x=131+(pass-31)*5;
   sun.position.x=-90+(breeze?Math.sin(now*.23)*12+flash*65:0);
   sun.position.y=-284+(breeze?Math.cos(now*.23)*11:0);
   sun.intensity=2.3-storm*.48+flash*2.5+(breeze?.11*storm*Math.sin(now*1.7):0);
   const dusk47=breeze?storm:0;
   const beacon47=dusk47&&state.radio?.complete&&state.radio.countdown<=2?.5+.5*Math.sin(now*2.6):0;
   sun.color.setHex(flash>.28?0xb7dcff:0xffdfac);
   sun.color.lerp(twilight47,dusk47*.52).lerp(signal47,beacon47*.38);
   lamp25.intensity*=state.killerPosition?.length&&state.players.some(p=>p.role==='survivor'&&p.hp&&p.position===state.killerPosition)?.53:1;
   lamp25.intensity*=1+dusk47*.25+beacon47*.54;
   minute44.rotation.y=(state.round||0)*Math.PI/6;
   hour44.rotation.y=(state.round||0)*Math.PI/72;
   weight44.rotation.y=breeze?.29*Math.sin(now*3.14):0;
   storm52.visible=!lean55&&!!breeze&&!lite&&!level;
   storm52.material.opacity=.027+.04*storm+.19*flash;
   const gust52=breeze?Math.max(0,Math.sin(now*.63))**8*(.17+.27*storm):0;
   fabric.forEach((v,i)=>{
     v.rotation.x=.12+gust52*(.82+.18*Math.sin(i+now*4))+(breeze?.055*Math.sin(now*.55+i*.15):0)+(breeze?Math.sin(now*1.62+i)*(.07+storm*.09)+flash*.21:0);
     v.rotation.y=breeze?.09*Math.sin(now*2.7+i):0;
     v.rotation.z=breeze?.08*Math.sin(now*1.75+i)+.16*flash:0;
     v.scale.x=1+(breeze?.055*Math.cos(now*2+i):0);
   });
   rays37.visible=!lite;shafts37.opacity=.046+.012*Math.sin(now*.63);
   const haunting46=breeze&&state.killerCharacter==='ghost'&&state.killerPosition&&MANOR.rooms.find(r=>r.id===state.killerPosition);
   lamps.forEach(({m,bulb},i)=>{
     const near=haunting46&&Math.hypot(bulb.position.x-haunting46.x*413,bulb.position.y+haunting46.y*320)<74;
     const lit=(i===0||state.round<i*3+1)&&(!near||Math.sin(now*6+i)>.2);
     m.opacity=lit?.46+.07*Math.sin(now*9+i)+.05*Math.cos(now*17-i):.025;
     bulb.material.color.setHex(lit?0xffdc87:0x544238);
   });
   const tension23=state.round>=9||state.keysFound>=4||state.radio.complete;
   if(tension23&&!still()){sun.color.setHex(flash>.28?0xb7dcff:0xffbb95);sun.intensity*=.91}
   if(!lite&&weather.checked&&board.dataset.weather!=='off'){
     const ghost=state.killerCharacter==='ghost';
     sun.color.setHex(flash>.28?0xd4eafa:ghost?0xb5dcfc:state.killerCharacter==='butcher'?0xffc28d:0xffcab9);
     mist.forEach((g,i)=>{
       g.material.color.setHex(ghost?0xc1ebff:state.killerCharacter==='butcher'?0xcea462:0xc1969a);
       if(ghost&&breeze){g.position.y=-272+Math.sin(now*.33+i)*34;g.material.opacity=.34+storm*.16}
       else {g.material.opacity=state.killerCharacter==='butcher'?.19:.25;g.position.y=-272+Math.sin(i)*23}
     });
   }
   if(rich38){
     sun.intensity*=1-Math.min(.17,(state.killerLevel||0)*.032);
     if(state.radio?.complete&&state.radio.countdown<=2)sun.color.lerp(blue38,.25+.2*Math.sin(now*3));
   }
   bounce53.visible=false;beam51.visible=false;light.visible=false;aura.intensity=0;sparks.visible=false;
   bulbs.forEach((v,i)=>v.material.color.setHex(state.radio.progress>i?0x84ffb3:0x503929));
   for(const [key,f] of actors)if(!tokens.has(key)){
     const dead=state.players.find(v=>v.id===key&&v.hp===0&&!v.escaped);
     if(dead&&!still()){
       f.fall??=now;
       const t=Math.min(1,(now-f.fall)*1.8);
       f.root.rotation.x=t*t*1.52;f.root.position.z=t*2;
       f.root.rotation.y=.25*Math.sin(t*Math.PI);
       for(const l of f.limbs){l.calf.rotation.x=.8*Math.sin(t*Math.PI);l.arm.rotation.y=-l.sign*t*.96}
       f.head.rotation.z=t*.53;
       if(t<1)continue;
     }
     retire43(f);actors.delete(key);
   }
   for(const [key,node] of tokens){
     const isHunter=key==='killer',p=state.players.find(v=>isHunter?v.role==='monster':v.id===key);
     if(!p||!p.position||p.escaped||!isHunter&&!p.hp){
       const old=actors.get(key);
       if(old){retire43(old);actors.delete(key)}
       continue;
     }
     const id=p.character;
     const weapon=window.held55(p,board.held55?.get(key));
     let f=actors.get(key);
     if(!f||f.id!==id||f.weapon!==weapon){
       if(f)retire43(f);
       f=figure(id,weapon);actors.set(key,f);
     }
     const b=node.getBoundingClientRect(),x=(b.left+b.width*.5-bounds.left)/bounds.width*413,y=(b.top+b.height*.73-bounds.top)/bounds.height*320;
     const moving=node.classList.contains('moving-piece'),walking=moving&&!still(),dx=x-f.x,dy=y-f.y;
     if(walking&&!lite&&Math.hypot(dx,dy)>.01){
       tracking=f;
       if(!f.phantom&&(!isHunter||state.killerPosition)&&now>(f.step35||0)){
         const print=prints35[nextPrint++%prints35.length],side=nextPrint%2?1.3:-1.3;
         print.position.set(x+side*Math.cos(f.yaw),-y+side*Math.sin(f.yaw),.54);
         print.material.color.setHex(p.hp===1?0x9a1f12:0x402817);print.rotation.z=f.yaw;print.until=now+(p.hp===1?2.45:1.35);print.owner=key;f.step35=now+.102;
       }
     }
     const scale=Math.min(1.9,Math.max(.78,b.width/bounds.width*413/13))*(id==='butcher'?1.16:1);
     if(walking&&Number.isFinite(node.heading53)&&!f.moving41)f.aim53=node.heading53;
     if(walking&&Number.isFinite(f.aim53)){
       if(Math.hypot(dx,dy)>.1)delete f.aim53;
       else f.yaw+=Math.atan2(Math.sin(f.aim53-f.yaw),Math.cos(f.aim53-f.yaw))*.63;
     }
     if(walking&&Math.hypot(dx,dy)>.1&&Math.hypot(dx,dy)<30){
       const angle=Math.atan2(dx,dy)-f.yaw;
       f.yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(.89,.46+interval*.007);
     }
     if(!moving){
       const cue=state.noises?.at(-1);
       const r=cue&&MANOR.rooms.find(n=>n.id===cue.roomId);
       const nearby=!isHunter&&!still()&&!lite&&state.players.find(v=>v.role==='survivor'&&v.id!==p.id&&v.hp&&!v.escaped&&v.position===p.position);
       const partner=nearby&&actors.get(nearby.id);
       const danger=!isHunter&&state.killerPosition===p.position&&actors.get('killer');
       const focus=danger||partner;
       const target=r?Math.atan2(r.x*413-x,r.y*320-y):focus?Math.atan2(focus.x-x,focus.y-y):0;
       f.support26=partner&&nearby.hp===1&&!danger&&p.hp>1;
       f.yaw+=Math.atan2(Math.sin(target-f.yaw),Math.cos(target-f.yaw))*.18;
     }
     f.moving41=walking;f.x=x;f.y=y;spots.push({x,y,walking,ghost:f.phantom});
     for(const lid of f.eyes)lid.visible=!!now&&(now+id.length*.7)%4.8<.12;
     f.detail.visible=!lite&&!level&&(!board.orbit39||board.orbit39.range<320||walking);
     if(!f.shade33){f.shade33=new T.Mesh(shadeGeo,shadeMat);f.root.add(f.shade33)}
     const shade=f.shade33,src=lamp25.position;
     shade.visible=!lite&&!f.phantom;
     const dir=Math.atan2(-y-src.y,x-src.x)-f.yaw,len=4+Math.min(5,Math.hypot(x-src.x,y+src.y)*.055);
     shade.position.set(Math.cos(dir)*len*.6,Math.sin(dir)*len*.6,.08);
     shade.rotation.z=dir;shade.scale.set(len,2.4,1);
     for(const lock of f.locks){lock.rotation.x=walking?.19+.18*Math.sin(now*9):.045*Math.sin(now*2);lock.rotation.y=.09*Math.sin(now*3)}
     f.root.visible=b.width>0;f.root.scale.setScalar(scale);f.root.rotation.z=f.yaw;

     if(isHunter&&state.killerPosition&&f.root.visible&&now&&!lite&&!state.paused){
       trace55.visible=true;trace55.position.set(x,-y,.7);trace55.rotation.z=f.yaw;
       scars55.forEach((n,j)=>{
         const u=(now*.63+j*.217)%1;
         n.visible=id==='ghost'?!!(j%2):!(j%2);
         if(!n.visible)return;
         n.material.color.setHex(id==='ghost'?0x86dced:id==='butcher'?0xe2903b:0xec3431);
         n.material.opacity=.52*Math.sin(Math.PI*u);
         if(id==='ghost'){
           n.position.set(1.7*Math.sin(now+j),0,1.3+u*9);n.scale.set(4+u*7,4+u*6,1);
         }else if(id==='butcher'){
           n.position.set(-1.7+(j%4)*2,2+9*u,walking?3.5*Math.sin(Math.PI*u):0);
           n.rotation.z=j+u*3;n.scale.set(.55,1.6,1);
         }else{
           n.position.set(0,-5-u*9,0);n.scale.set(2+u*6,.39,1);
         }
       });
     }
     const jitter=Math.sin(now*6+id.length)*.07;
     f.plume.visible=weather.checked&&board.dataset.weather!=='off'&&!still();
     f.medic40.visible=false;
     f.dressing.visible=!isHunter&&p.hp===1;
     const striking=isHunter&&board.dataset.strike===id&&!still();
     const pose=node.dataset.pose,phase=Math.sin(now*10);
     if(pose==='duel'){
       const rival=state.players.find(v=>v.role!==p.role&&v.position===p.position);
       const other=rival&&actors.get(isHunter?rival.id:'killer');
       if(other)f.yaw=Math.atan2(other.x-x,other.y-y);
     }
     if(walking)f.travel53=(f.travel53||0)+Math.min(14,Math.hypot(dx,dy))/scale*(({anna:.42,william:.35,sofia:.4,marco:.36,johnson:.33,butcher:.31,maniac:.45})[id]||.39);
     const beat=walking?f.travel53:now*(p.hp===1?8:({butcher:7,maniac:9,anna:14,sofia:11,marco:10,johnson:9,william:13}[id]||12)),work=node.querySelector('.working-pose,.strike,.guard,.cheer,.hurt')||node.matches('.working');
     f.root.position.set(x,-y,f.phantom?2+1.3*Math.sin(now*3):walking?.6*Math.abs(Math.sin(beat)):0);
     f.body.rotation.x=(p.hp===1?.36:id==='maniac'?.28:.05)+(walking?.15:Math.sin(now*2)*.033);
     const idle={sofia:1.9,anna:2.1,johnson:1.1,william:1.6,marco:1.35,maniac:.76,butcher:1,ghost:.82}[id]||1;
     f.head.rotation.z=Math.sin(now*idle+id.length)*.23+(p.fear||0)*.35*Math.sin(now*4)*(window.fear44??55)/100;
     f.head.rotation.x=walking?0:.1*Math.sin(now*idle)+(p.hp===1?.28:0);
     if(walking&&!isHunter){
       f.head.rotation.y=Math.cos(beat)*.058;
       f.body.rotation.z=Math.sin(beat)*({anna:.14,william:.24,johnson:.09,marco:.126,sofia:.17}[id]||.12);
       f.body.position.z=8+Math.cos(beat*2)*.21;
     }else{f.head.rotation.y=0;f.body.rotation.z=0;f.body.position.z=8}
     f.body.rotation.y=walking&&p.hp===1?.15*Math.sin(beat):jitter*.35;
     if(f.phantom&&!still()){
       if(walking&&!f.flying)f.takeoff=now;
       if(f.flying&&!walking)f.land=now;
       f.flying=walking;
       const fade=walking?Math.max(.12,1-(now-f.takeoff)*5):Math.min(1,.12+(now-(f.land??-1))*4);
       f.root.scale.x*=fade;f.root.scale.y*=fade;f.root.position.z+=6*(1-fade);
     }
     for(const {sign,thigh,calf,arm,elbow} of f.limbs){
       calf.rotation.z=0;elbow.rotation.y=0;arm.rotation.z=0;
       const stride=({william:1.26,johnson:.83,anna:1.08,sofia:.94,marco:.86,butcher:.77,maniac:1.17})[id]||1;
       const cycle=walking?stride*sign*Math.sin(beat)*(p.hp===1&&sign===1?.59:1):0;
       thigh.rotation.x=-cycle*.58*(p.hp===1&&sign===1?.28:1);
       calf.rotation.x=Math.max(0,cycle)*.75;
       arm.rotation.x=work?-1.35-Math.sin(now*14)*.72:cycle*.46-(isHunter?.64:.13)+(walking?0:Math.sin(now*idle+sign)*.09);
       arm.rotation.y=-sign*(f.phantom?.97:.14);elbow.rotation.x=work?-.62:-.31;
     }

     if(!isHunter&&!still()){
       if(pose==='duel'||node.querySelector('.guard')){
         for(const l of f.limbs){l.arm.rotation.x=-1.05;l.elbow.rotation.x=-1.74;l.arm.rotation.y=l.sign*.3}
         f.body.rotation.x=.22;
       }
       if(f.hp>p.hp)f.hurt=now;
       if(now-f.hurt<.48)f.body.rotation.x-=.55*Math.sin((now-f.hurt)*Math.PI/.48);
       f.hp=p.hp;
     }
     if(f.phantom||striking&&id==='butcher'){
       aura.color.setHex(f.phantom?0x52dfff:0xff8a30);
       aura.position.set(x,-y,10);aura.intensity=f.phantom?180+60*Math.sin(now*3):620+220*Math.sin(now*43);
       if(!f.phantom){
         sparks.visible=true;
         for(let j=0;j<sparks.count;j++){
           const t=(now*2+j*.37)%1,a=j*2.4;
           sparks.setMatrixAt(j,sparkMatrix36.makeRotationZ(a).scale(sparkScale36.set(2-t,.36,.33)).setPosition(x+Math.cos(a)*t*16,-y-5+Math.sin(a)*t*13,9+t*16-t*t*24));
         }
         sparks.instanceMatrix.needsUpdate=true;
       }
     }
     if(f.work23!==pose){f.work23=pose;f.started23=now}
     if(!walking&&!still()&&!isHunter&&(pose==='search'||pose==='repair')){
       const t=Math.min(1,(now-f.started23)/1.58),reach=T.MathUtils.smoothstep(t,0,.26)*(1-T.MathUtils.smoothstep(t,.74,1));
       const r=MANOR.rooms.find(r=>r.id===p.position);
       const shelf=shelves23.get(r.id);
       if(shelf&&pose==='search')shelf.open=reach;
       const approach46=Math.sin(Math.PI*Math.min(1,t*4))+.8*Math.sin(Math.PI*Math.max(0,t*4-3));
       f.limbs[1].thigh.rotation.x+=.66*approach46;
       f.limbs[1].calf.rotation.x+=.91*approach46;
       f.body.rotation.y+=.13*approach46;
       const aimX=pose==='repair'?panel25.position.x:(shelf?.x??44),aimY=pose==='repair'?panel25.position.y:-(shelf?.y??49);
       if(pose==='repair')dial25.rotation.y=phase*.8;
       const a=Math.atan2(aimX-x,y+aimY);
       f.root.rotation.z=a;
       f.root.translateY(-reach*Math.min(22,Math.max(0,Math.hypot(aimX-x,y+aimY)-8)));
       f.body.position.z-=reach*1.65;
       f.limbs[0].thigh.rotation.x=-reach*.95;
       f.limbs[0].calf.rotation.x=reach*1.32;
       f.limbs[1].calf.rotation.x=reach*.57;
       f.head.rotation.x+=.45*reach;
     }
     if(!isHunter)f.hand.rotation.y=0;
     f.prop48.visible=false;
     if(!lite&&!still()&&!isHunter){
       f.paper48.visible=pose==='search'&&Math.sin(now*5)>.15;
       f.cable48.visible=pose==='repair';
       f.wrap48.visible=false;
       f.prop48.visible=f.paper48.visible||f.cable48.visible;
       f.paper48.rotation.x=.45*Math.sin(now*6);
       f.cable48.rotation.z=.53*phase;
     }
     f.tool.visible=pose==='repair';
     f.parcel.visible=pose==='give'||pose==='search'&&phase>.2;
     if(pose&&!still()){
       const right=f.limbs[1],left=f.limbs[0];
       if(pose==='search'){
         f.head.rotation.x+=.24+.14*Math.cos(now*5);right.elbow.rotation.x=-.68+.46*phase;
         f.body.rotation.x+=.62;right.arm.rotation.x=-1.52+phase*.47;left.arm.rotation.x=-1.15;
         right.arm.rotation.y=phase*.6;
       }else if(pose==='repair'){
         f.hand.rotation.y=.72*phase;f.head.rotation.z+=.13*phase;
         right.arm.rotation.x=-1.18+phase*.44;left.arm.rotation.x=-1.18-phase*.44;f.body.rotation.x+=.25;
       }else if(pose==='give'){right.arm.rotation.x=-1.48;right.elbow.rotation.x=-.14;left.arm.rotation.x=-1.22}
       else if(pose==='duel'){right.arm.rotation.x=-1.54+phase*.65;left.arm.rotation.x=-1;f.root.rotation.z=f.yaw}
     }
     if(node.dataset.turn22&&!still()){
       f.root.rotation.z=Number(node.dataset.turn22)*1.48;
       f.limbs[1].arm.rotation.x=-1.24;f.limbs[1].elbow.rotation.x=-.48;
     }
     if(gateNear()&&!still()&&!isHunter){
       const [gx,gy]=node.dataset.gate.split(',').map(Number);
       const reach=Math.max(0,1-Math.hypot(gx-f.root.position.x,gy+f.root.position.y)/16);
       f.body.rotation.z+=.24*reach;
       f.limbs[1].arm.rotation.x=-.58-.94*reach;f.limbs[1].elbow.rotation.x=-.5+.43*reach;
     }
     f.links.forEach((v,i)=>{
       v.visible=!lite;v.position.set(-4+Math.sin(i*.65-now*3)*(walking?1.5:.24),i*1.26,Math.max(.57,5-i*1.12)+(walking?.24*Math.sin(i+beat):0));v.rotation.y=i%2*1.38;
     });
     f.teeth.forEach((v,i)=>v.position.y=-3-i-(now*(striking?29:7))%1);
     if(id==='butcher'&&striking&&!still()){
       f.hand.rotation.y=.14*Math.sin(now*53);
       f.limbs[1].elbow.rotation.x-=.18+.08*Math.sin(now*35);
     }
     f.cuffs.forEach((v,i)=>v.rotation.z=pose?Math.sin(now*8+i)*.44:0);
     if(!still()&&!walking){
       const act=node.dataset.act23;
       if(f.act23!==act){f.act23=act;f.since23=now}
       const t=Math.min(1,(now-(f.since23??now))/1.38),swing=Math.sin(t*Math.PI);
       if(!lite&&(act==='fire'||act==='blade'||pose==='repair'||striking&&id==='butcher')){
         const shot=act==='fire';
         const arm=f.limbs[1].elbow;
         arm.updateWorldMatrix(true,false);
         const at=point39.set(0,0,-3.1).applyMatrix4(arm.matrixWorld);
         if(shot&&t<.84){
           haze50.forEach((v,i)=>{
             const u=Math.max(0,t*1.35-i*.055);
             v.visible=true;v.position.set(at.x+3*Math.sin(i+u)*u,at.y+2*u,at.z+9*u);
             v.scale.setScalar(.52+u*1.8);v.material.opacity=.19*(1-u);
           });
         }else if(!shot){
           flecks50.forEach((v,i)=>{
             const u=act==='blade'?(t-.32)*3.2:(now*2.7+i*.42)%1;
             v.visible=u>0&&u<1;
             v.position.set(at.x+Math.sin(i*7)*u*6,at.y+Math.cos(i*7)*u*6,at.z+4*u-8*u*u);
             v.scale.set(.12,.12,.58);v.rotation.y=i+u*4;
           });
         }
       }
       if(act==='recoil'||act==='strike')f.root.translateY((act==='recoil'?4:-3)*swing);
       if(act==='recoil')f.body.rotation.x-=.4*swing;
       if(act==='fire'||act==='blade'||act==='guard'){
         f.limbs[1].arm.rotation.x=act==='blade'?-2.4+1.6*swing:-1.6;
         f.body.rotation.z+=swing*(act==='blade'?.69:.14);
         if(act==='fire'){
           const kick=Math.sin(Math.PI*Math.min(1,t*3));
           f.limbs[1].arm.rotation.x-=kick*.43;f.limbs[1].elbow.rotation.x-=kick*.37;
           f.body.rotation.x-=kick*.17;
         }
         if(act==='fire'&&t<.22){aura.color.setHex(0xffbc57);aura.intensity=1100*(1-t/.22);aura.position.set(x,-y,12)}
       }
       if(act==='medic'||act==='wrap'){
          f.limbs[1].elbow.rotation.y+=.36*Math.sin(4*Math.PI*t)*swing;
          if(!lite){f.prop48.visible=f.wrap48.visible=true;f.wrap48.scale.y=.35+swing;f.wrap48.rotation.x=t*6.28}
          f.medic40.visible=t<.97;
          f.medic40.rotation.z=-swing*.61;
          f.body.position.z-=1.85*swing;f.body.rotation.x+=.26*swing;
          f.limbs[0].arm.rotation.x=-1.38*swing;f.limbs[1].arm.rotation.x=-1.22*swing;
          f.limbs[1].elbow.rotation.x-=.65*swing;f.head.rotation.x+=swing*.22;
        }
        if(act==='wrap'){f.limbs[0].arm.rotation.x=-1.24;f.limbs[0].elbow.rotation.y=1.21*swing;f.body.rotation.x+=.34*swing;f.dressing.visible=true;f.limbs[1].arm.rotation.x=-1.24;f.limbs[1].elbow.rotation.y=-1.27*swing}
     }
     if(!lite)f.curls26.forEach((lock,j)=>lock.rotation.x=(walking?.22:.04)*Math.sin(beat+j*.45));
     if(!still()&&!walking&&!isHunter){
       if(pose==='search')f.head.rotation.z+=Math.sin(now*6)*.61;
       else if(!pose&&f.support26){
         f.limbs[0].arm.rotation.x=-1.24+.15*Math.sin(now*2);
         f.limbs[0].elbow.rotation.x=-.43;
         f.head.rotation.x+=.21;
       }
       if(!pose&&state.killerPosition===p.position){f.head.rotation.z*=.25;f.body.rotation.x-=.21;f.limbs[0].arm.rotation.x=-.9}
     }
     f.axe.visible=f.hammer25.visible=false;
     if(!walking&&!still()&&!pose&&!striking&&!isHunter&&p.hp>1){
       const idle25=now*({anna:1.2,william:.81,sofia:.96,marco:.62,johnson:.48}[id]||1);
       f.body.rotation.y+=Math.sin(idle25)*.065;
       f.limbs[0].elbow.rotation.x-=Math.pow(Math.max(0,Math.sin(idle25)),8)*(id==='marco'?1.1:.6);
       if(weapon)f.limbs[1].arm.rotation.x-=.48;
     }
     if(f.door25&&!still()&&!walking){
       const u=(now-f.door25.at)/1.1;
       if(u>=0&&u<1){
         const {x:gx,y:gy,build}=f.door25;
         f.root.rotation.z=Math.atan2(gx-x,gy-y);
         f.root.translateY(-Math.sin(Math.PI*u)*Math.min(20,Math.max(0,Math.hypot(gx-x,gy-y)-7)));
         f.hammer25.visible=build;
         f.axe.visible=!build&&f.door25.chop;
         f.limbs[0].arm.rotation.x=build?-1.35:-1.6+.43*Math.cos(u*Math.PI*6);
         f.limbs[0].elbow.rotation.x=build?-.34:-1.1;
         f.body.position.z-=.8*Math.sin(Math.PI*u);
         f.body.rotation.z+=.27*Math.sin(u*Math.PI*6);
         f.limbs[1].arm.rotation.x=-1.85+.9*Math.cos(u*Math.PI*6);
         f.body.rotation.x+=.32*Math.sin(Math.PI*u);
         f.head.rotation.x+=.19*Math.sin(Math.PI*u);
         f.limbs[1].elbow.rotation.x=-.67-.49*Math.sin(u*Math.PI*6);
         f.limbs[0].thigh.rotation.x-=.33*Math.sin(Math.PI*u);
       }
     }
     if(pose==='give'&&!still()){
       const mate=state.players.find(v=>v.role==='survivor'&&v.id!==p.id&&v.position===p.position&&v.hp);
       const friend=actors.get(mate?.id);
       if(friend){
         f.root.rotation.z=Math.atan2(friend.x-x,friend.y-y);
         f.limbs[1].elbow.rotation.x=-.34-.28*phase;
         f.body.rotation.x+=.12+.13*phase;
       }
     }
     function gateNear(){return node.dataset.gate&&walking}
     f.hand.rotation.x=id==='butcher'?Math.sin(now*53)*(striking?.28:.06):0;
     if(f.plume.visible)f.plume.children.forEach((v,i)=>{
       const t=(now*(striking?1.9:.64)+.2*i)%1;
       if(f.phantom)v.position.set(6*Math.cos(now+i*1.6),4*Math.sin(now+i*1.6),1+t*3);
       else{
         v.position.set(5+3*t,2*t-3,11+10*t);
         v.scale.setScalar(Math.sin(Math.PI*t)*1.24);
       }
     });
     if(id==='maniac'&&walking)f.body.rotation.y+=Math.sin(beat)*.14;
     if(!isHunter&&p.hp===1&&!walking&&!pose){
       f.limbs[0].arm.rotation.x=-.76;
       f.limbs[0].elbow.rotation.y=-1.24;
     }
     if(striking){
       const right=f.limbs[1].arm;
       if(f.phantom){
         f.root.position.z+=4+3*Math.sin(now*7);
         for(const l of f.limbs)l.arm.rotation.y=-l.sign*1.45;
       }else if(id==='maniac'){
         right.rotation.x=-1.85+1.23*Math.cos(now*8);
         f.body.rotation.y=.42*Math.sin(now*8);
       }else{
         right.rotation.x=-1.31+.14*Math.sin(now*48);
         f.limbs[0].arm.rotation.x=-1.5;f.body.rotation.x=.39;
       }
     }
     const focus38=board.camera51==='shoulder'&&board.subject57===key||board.orbit39?.range<200||shot34?.id===key||board.camera38?.mode==='personal'&&board.camera38.id===key||board.camera38?.mode==='free'&&board.camera38.range<150;
     const near57=focus38||walking||b.width>(lean55?53:31);
     f.lod57(!near57||lite&&!focus38);
     f.features.visible=near57&&(!lite||focus38);
     f.lips38.scale.z=1+Math.max(0,Math.sin(now*(p.fear?7:3)))*(p.hp===1?.9:.35);
     for(const hand of f.hands37)hand.visible=!lite&&!level&&(focus38||walking||!!pose||!!work||b.width>=28);
     const blink=(now+id.length*.7)%4.5;
     f.eyes29.forEach(e=>e.scale.z=still()?1:Math.min(1,.08+Math.abs(blink-.12)*9));
     f.trim.visible=!lite&&(near57||!lean55);
     if(board.orbit39&&board.orbit39.ready&&!shot34&&!board.tour53&&!board.camera38?.id&&!walking&&key!==board.subject57){
       const r=f.root.position;
       sphere55.center.set(r.x,r.y,r.z+9*scale);sphere55.radius=24*scale;
       if(!frustum55.intersectsSphere(sphere55))f.root.visible=false;
     }
     f.tails.forEach((v,j)=>v.rotation.x=walking?.24+Math.sin(beat+j*Math.PI)*.21:.04*Math.sin(now*2+j));
     if(walking&&!f.phantom){
       const limp=p.hp===1?Math.max(0,Math.sin(beat)):.15;
       f.root.position.z+=.48*Math.abs(Math.cos(beat))-.51*limp;
       f.body.rotation.y+=Math.sin(beat)*.047+limp*.19;
       f.head.rotation.y=-limp*.19;
       if(!isHunter&&!pose&&!striking){
         const roll={william:.1,marco:.17,sofia:.055,johnson:.13,anna:.085}[id]||.09;
         f.body.rotation.z+=roll*Math.sin(beat);
         f.head.rotation.z-=roll*.6*Math.sin(beat);
         if(p.hp===1){f.limbs[0].arm.rotation.x=-.8;f.limbs[0].elbow.rotation.y=-1.24;f.body.rotation.x+=.12*limp}
         if(weapon){f.limbs[1].arm.rotation.x=-.7+.12*Math.sin(beat);f.limbs[1].elbow.rotation.x=-.64}
       }
       if(id==='maniac'){f.limbs[1].arm.rotation.x=.46;f.hand.rotation.x=-1.1}
       if(id==='butcher'){f.limbs[1].arm.rotation.x=-.48;f.hand.rotation.x=.67}
     }
     const age=(time-(incident?.time??-10000))/1000;
     const fighting=age<1.6&&!still()&&(isHunter||key===incident.target);
     const force=fighting?Math.sin(Math.PI*Math.min(1,age/.9)):0;
     if(fighting){
       if(isHunter){
         f.limbs[1].arm.rotation.x-=force*(f.phantom?1.31:1.75);
         f.body.rotation.x+=force*.33;
         if(id==='butcher')f.hand.rotation.y=.16*Math.sin(now*48);
       }else{
         for(const l of f.limbs){l.arm.rotation.x-=force*1.14;l.elbow.rotation.x-=force*.91}
         f.body.rotation.x-=force*(incident.hit?.75:.22);
       }
     }
     if(id==='butcher'&&!fighting)f.hand.rotation.y=0;
     if(isHunter&&!still()&&!walking){
       if(striking&&!f.wasStriking36)f.attack36=now;
       f.wasStriking36=striking;
       if(fighting&&f.phantom)f.head.rotation.z+=.22*Math.sin(age*12);
       const u=(now-f.attack36)/1.4;
       if(u>=0&&u<1&&f.phantom){
         f.root.position.z+=6*Math.sin(Math.PI*u);
         f.root.rotation.z+=.56*Math.sin(2*Math.PI*u);
       }
       if(fighting&&age>.8){
         const wave=Math.sin((age-.8)*Math.PI/.8);
         if(!incident.hit)f.body.rotation.x+=wave*(f.phantom?-.55:.53);
         else if(id==='maniac')f.limbs[1].arm.rotation.x-=wave*1.65;
         else if(id==='butcher')f.body.rotation.z+=.6*wave;
         else f.root.position.z+=3.5*wave;
       }
     }
     if(id==='butcher'&&striking){
       f.rev35??=now;
       const t=Math.min(1,(now-f.rev35)*1.12);
       f.limbs[0].arm.rotation.x=-1.38;
       f.limbs[0].elbow.rotation.y=-.93;
       f.limbs[1].arm.rotation.x=-1.38-.63*Math.sin(t*Math.PI)+.08*Math.sin(now*48);
       f.body.rotation.z+=.49*Math.sin(t*Math.PI*2);
     }else f.rev35=null;
     if(now&&!f.phantom){
       const cycle=now*({anna:1.9,william:1.45,sofia:1.21,marco:1.75,johnson:1.34}[id]||1.1)+id.length;
       if(!walking&&!pose&&!fighting&&!isHunter){
         const guard=state.killerPosition===p.position;
         f.guard39=((f.guard39||0)*.8)+(guard?.2:0);
         f.head.rotation.y+=.078*Math.sin(cycle);
         f.body.rotation.z+=.09*Math.cos(cycle*.7);
         for(const l of f.limbs){
           l.arm.rotation.x-=.55*f.guard39;
           l.elbow.rotation.x-=.85*f.guard39;
           l.thigh.rotation.x-=.22*f.guard39;l.calf.rotation.x+=.38*f.guard39;
         }
         f.body.position.z-=.64*f.guard39;
       }
       if(walking)for(const l of f.limbs)l.elbow.rotation.x-=.24*Math.max(0,l.sign*Math.sin(beat));
       if(fighting&&id==='maniac'){f.head.rotation.x+=force*.75;f.body.position.z-=force*1.25;f.head.rotation.z+=force*.55}
       if(fighting&&id==='butcher'){f.body.position.z-=force*.88;f.head.rotation.y+=.22*force*Math.sin(now*26)}
     }
     if(f.phantom&&now){
       if(walking)f.drift39=now;
       if(f.drift39&&!walking){
         const t=Math.min(1,(now-f.drift39)/.56);
         f.root.scale.x*=.6+.4*t;f.root.scale.y*=.63+.37*t;
         f.root.position.z+=4*(1-t);f.root.rotation.z+=.52*(1-t);
         if(t>=1)f.drift39=null;
       }
     }
     if(f.phantom&&now&&(walking||fighting)){
       const ripple=Math.sin(now*12);
       f.root.scale.x*=.88+.12*ripple;f.root.scale.z*=1.09-.09*ripple;
       f.root.rotation.z+=.19*ripple;
     }
     if(!lite&&now&&!f.phantom){
       const gate43=node.dataset.gate&&node.dataset.gate.split(',').map(Number);
       const obj=gate43||(pose==='repair'?{x:panel25.position.x,y:-panel25.position.y}:pose==='search'&&shelves23.get(p.position));
       if(obj){
         const yaw=Math.atan2((obj[0]??obj.x)-x,(obj[1]??obj.y)-y)-f.root.rotation.z;
         f.head.rotation.z+=T.MathUtils.clamp(Math.atan2(Math.sin(yaw),Math.cos(yaw)),-.8,.8)*.72;
         if(gate43){
           const reach=Math.max(0,1-Math.hypot(x-obj[0],y-obj[1])/13);
           f.limbs[0].arm.rotation.x-=reach*1.35;f.limbs[0].elbow.rotation.x-=reach*.35;
         }
       }
     }
     f.kit.visible=!lite;
     if(!lite&&!still()&&!work&&!striking&&!pose&&!fighting&&!state.paused){
       if(walking){
         const roll=Math.sin(beat)*({johnson:.1,marco:.135,anna:.045,sofia:.052,william:.074}[id]||.09);
         f.body.rotation.y+=roll;
         f.body.position.z+=Math.abs(Math.sin(beat))*(id==='butcher'?.49:.22);
       }else{
         const cycle=(now+id.charCodeAt(0)*.27)%8;
         const glance=cycle<2.8?Math.sin(cycle*Math.PI/2.8)**2:0;
         if(f.phantom){
           const drift=1-.63*glance;
           f.root.scale.multiplyScalar(drift);f.root.position.z+=glance*4;
         }else if(id==='butcher'){
           f.limbs[1].arm.rotation.x-=glance*.88;f.limbs[0].arm.rotation.x-=glance;
           f.limbs[0].arm.rotation.y+=glance*.63;f.head.rotation.x+=glance*.35;
         }else{
           f.head.rotation.z+=glance*(id==='maniac'?-1.1:.88);
           f.body.rotation.z+=glance*.28;
           if(id==='william'||id==='sofia'){
             f.limbs[0].arm.rotation.x-=glance*.82;
             f.limbs[0].elbow.rotation.x-=glance*1.28;
           }
         }
       }
     }
     const vivid=!!now&&!lite&&!boardNode.classList.contains('still34');
     if(vivid&&!state.paused&&!work&&!striking&&!pose&&!fighting){
       const left=f.limbs[0],right=f.limbs[1],u=((now+id.length*1.3)%6.5)/6.5;
       const bend=Math.sin(Math.PI*Math.min(1,u*3))**2;
       if(id==='william'&&walking&&node.dataset.gate){
         left.thigh.rotation.x-=.52;left.calf.rotation.x+=.56;f.body.rotation.x+=.15;
       }else if(id==='ghost'){
         f.root.rotation.z+=.19*Math.sin(now*1.9);left.arm.rotation.y+=.4*Math.cos(now*2);
         right.arm.rotation.y-=.4*Math.cos(now*2);
       }else if(!walking){
         if(id==='anna'){
           left.arm.rotation.x-=bend*.92;left.elbow.rotation.x-=bend*1.86;f.head.rotation.y+=bend*.27;
         }else if(id==='marco'){
           right.arm.rotation.y-=bend*.52;right.elbow.rotation.x-=1.26*bend;
           f.head.rotation.x+=bend*.42;f.medic40.visible=bend>.36&&!!p.inventory?.some(c=>c.kind==='bandage');
         }else if(id==='sofia'&&p.inventory?.some(c=>c.kind==='lantern')){
           right.arm.rotation.x-=1.18*bend;right.elbow.rotation.x-=.43*bend;f.head.rotation.z+=.56*bend;
         }else if(id==='johnson'){
           left.arm.rotation.x-=bend;right.elbow.rotation.x-=bend*(1.3+.39*Math.sin(now*13));f.head.rotation.x+=.36*bend;
         }else if(id==='butcher'){
           right.arm.rotation.x+=bend*.61;f.hand.rotation.x+=bend*(.63+.09*Math.sin(now*57));
         }else if(id==='maniac'){
           right.elbow.rotation.x-=1.36*bend;f.hand.rotation.x+=Math.PI*2*Math.min(1,u*3);
         }
       }
     }
     if(vivid&&!isHunter){
       const stress=(p.fear||0)*(window.fear44??55)/55;
       const breath=Math.sin(now*(2.5+stress*.47+(p.hp===1?.7:0))+id.length);
       f.body.position.z+=breath*(.086+stress*.018);
       f.head.rotation.y+=breath*.033;
       for(const eye of f.eyes29)eye.position.y=-2.38-.03*breath;
       if(walking){
         const step=Math.sin(beat);
         for(const l of f.limbs){
           l.thigh.rotation.x+=.09*Math.max(0,step*l.sign);
           l.elbow.rotation.x-=.14*(1+step*l.sign);
         }
         f.head.rotation.z-=.09*step;
       }
     }
     if(vivid&&walking&&isHunter){
       const step=Math.sin(beat);
       if(id==='butcher'){f.body.position.z-=.44*Math.max(0,step);f.head.rotation.y+=.12*step}
       if(id==='maniac'){f.body.rotation.z+=.14*step;f.head.rotation.z-=.12*step}
       if(f.phantom)f.body.rotation.y+=.13*Math.sin(now*2);
     }
     if(vivid&&p.fear&&!isHunter&&!walking&&window.fear44!==0){
       f.head.rotation.z+=.19*Math.sin(now*13)*Math.min(1,p.fear/3);
       f.body.rotation.y+=.037*Math.sin(now*23)*p.fear;
       f.limbs[0].elbow.rotation.x-=.21*p.fear;
     }
     if(vivid&&walking&&!isHunter){
       f.body.rotation.y+=Math.sin(beat)*({sofia:.05,william:.07,johnson:.12,marco:.16,anna:.09}[id]||.09);
       if(p.hp===1){
         f.body.position.z-=.58*Math.max(0,Math.sin(beat));
         f.limbs[0].arm.rotation.x=-.84;f.limbs[0].elbow.rotation.y=1.2;
         f.head.rotation.x+=.12*Math.sin(beat);
       }
       f.limbs[0].calf.rotation.z=.09*Math.sin(beat);
       f.limbs[1].calf.rotation.z=-.09*Math.sin(beat);
     }
     f.accents.visible=vivid&&isHunter;
     if(f.accents.visible){
       const hot=striking||fighting;
       if(f.phantom)f.root.position.z+=.48*Math.sin(now*2);
       if(id==='maniac'&&!walking&&!hot)f.head.rotation.z+=.48*Math.tanh(Math.sin(now*1.6)*8);
       if(state.status==='ended'&&state.winner==='monster'){
         if(f.phantom)f.root.position.z+=4+2*Math.sin(now*2);
         else if(id==='maniac')f.limbs[1].arm.rotation.x=-2.6+.24*Math.sin(now*3);
         else {f.limbs[1].arm.rotation.x=-1.85;f.body.rotation.z+=.28*Math.sin(now*3)}
       }
       f.accents.children.forEach((v,j)=>{
         const u=(now*(f.phantom?.39:id==='butcher'?4:1.3)+j/6)%1;
         if(f.phantom){
           v.position.set(Math.sin(j+now)*3.9,Math.cos(j+now)*3,1+u*5);
           v.scale.set(1.7*(1-u),.48,.5);v.material.opacity=.32;
         }else if(id==='butcher'){
           v.visible=hot||walking;
           v.position.set((j%2?1:-1)*u*3,-8-u*3,1+5*u-7*u*u);
           v.scale.set(.12,1-u,.12);v.rotation.z=j*.41;
         }else{
           v.visible=j<2;v.position.set(0,-2-u*4,.42);
           v.scale.set((j?.07:.66)*Math.sin(Math.PI*u),j?.65:.08,.1);
         }
       });
     }
     f.fumes.forEach((o,j)=>{
       o.visible=!still()&&!lite&&(striking||fighting||walking||f.phantom);
       const t=(now*(f.phantom?.61:2.6)+j/7)%1;
       if(f.phantom)o.position.set(4*Math.sin(j*4+now),4*Math.cos(j*4+now),t*10);
       else if(id==='butcher')o.position.set(Math.sin(j*51)*t*2,-1+t*3,1+t*4);
       else o.position.set(.1,-6+t*3,Math.sin(j)*.25);
       o.scale.setScalar((1-t)*(f.phantom?1.85:id==='butcher'?.49:.27));
     });
     const lift=(now-f.found35)/1.55;
     f.pickup.visible=vivid&&!walking&&!pose&&lift>=0&&lift<1;
     if(f.pickup.visible){
       const reach=Math.min(1,lift*5,(1-lift)*5);
       f.limbs[0].arm.rotation.x=-1.25*reach;
       f.limbs[0].elbow.rotation.x=-1.21*reach;
       f.pickup.rotation.z=.27*Math.sin(now*5);
       f.head.rotation.x+=.32*reach;
     }
     if(vivid&&!state.paused){
       const left=f.limbs[0],right=f.limbs[1];
       if(!isHunter&&!pose&&!work&&!fighting){
         const threat=state.killerPosition&&MANOR.neighbors[p.position]?.includes(state.killerPosition);
         const gasp=threat||state.killerPosition===p.position?1:Math.min(1,(p.fear||0)/3);
         const breath=Math.sin(now*(2.5+gasp*3.1)+id.length);
         f.body.position.z+=(.055+.16*gasp)*breath;f.head.rotation.x+=.052*breath;
         if(!walking&&threat){
           const r=MANOR.rooms.find(v=>v.id===state.killerPosition);
           const a=Math.atan2(r.x*413-x,r.y*320-y)-f.root.rotation.z;
           f.head.rotation.z+=T.MathUtils.clamp(Math.atan2(Math.sin(a),Math.cos(a)),-.84,.84)*(.7+.24*breath);
           left.arm.rotation.x-=.4;right.elbow.rotation.x-=.29;
         }
         if(p.hp===1){
           f.body.rotation.y-=.11;left.arm.rotation.x=-.71+.04*breath;left.elbow.rotation.x=-1.24;
           left.elbow.rotation.y=-.94;left.arm.rotation.z=.45;
         }
       }else if(id==='butcher'&&striking){
         f.rev52??=now;
         const pull=Math.sin(Math.PI*Math.min(1,(now-f.rev52)*2.65));
         left.arm.rotation.x=-1.2+1.54*pull;left.elbow.rotation.x=-.64-.48*pull;
         f.body.rotation.z+=.44*pull;f.hand.rotation.z=.052*Math.sin(now*86);
       }else if(f.phantom&&walking){
         const fade=Math.min(1,(now-f.takeoff)*5);
         f.root.position.z+=fade*(2.2+.65*Math.sin(now*7));f.root.rotation.z+=fade*.16*Math.sin(now*6);
       }else if(id==='maniac'&&walking&&node.dataset.gate){
         const [gx,gy]=node.dataset.gate.split(',').map(Number);
         const ram=Math.max(0,1-Math.hypot(gx-x,gy-y)/17);
         f.body.rotation.x+=.43*ram;f.body.rotation.z-=.63*ram;
         right.arm.rotation.x-=ram;right.elbow.rotation.x-=.67*ram;
       }
     }
     if(!striking&&id==='butcher'){f.rev52=null;f.hand.rotation.z=0}
     if(vivid){
       if(walking&&!state.paused&&!pose&&!work&&!fighting&&!striking&&id!=='ghost'){
         const sway=Math.sin(f.limbs[0].thigh.rotation.x)*.18;
         f.body.rotation.z+=sway;f.head.rotation.z-=sway*.8;
         f.body.rotation.y+=sway*.45;
         const weight=Math.abs(sway)*(id==='johnson'?1.3:id==='anna'?.72:1);
         f.head.rotation.x+=weight*.27;
         f.body.position.z-=weight*(p.hp===1?2.45:.82);
         for(const l of f.limbs){
           l.arm.rotation.z=l.sign*weight*.36;
           if(p.hp===1&&l.sign===1){l.elbow.rotation.x-=.4;f.body.rotation.y+=.089}
         }
         for(const l of f.limbs)l.elbow.rotation.x-=.12+.18*Math.abs(l.thigh.rotation.x);
       }
       const blend=1-Math.exp(-18*Math.max(0,now-(f.last35??now-1)));
       for(const {node,last} of f.joints)node.quaternion.copy(last.slerp(node.quaternion,blend));
       const target=f.root.rotation.z,prev=f.turn35??target;
       f.root.rotation.z=f.turn35=prev+blend*Math.atan2(Math.sin(target-prev),Math.cos(target-prev));
     }
     if(vivid&&walking&&!isHunter&&!pose){
       const load=p.hp===1?1.38:1;
       for(const limb of f.limbs){
         const plant=Math.max(0,limb.sign*Math.cos(beat));
         limb.calf.rotation.x+=.19*plant*load;
         limb.elbow.rotation.x-=.12*plant;
       }
       f.body.rotation.y+=.064*Math.sin(beat)*load;
       f.head.rotation.y-=.042*Math.sin(beat);
     }
     if(node.dataset.tunnel46){
       const t=node.getAnimations().find(a=>a.effect?.getTiming().duration===1100)?.effect.getComputedTiming().progress??1;
       const depth=Math.sin(Math.PI*t);
       f.root.position.z-=depth*15;
       f.root.scale.multiplyScalar(Math.max(.02,1-depth*depth));
       f.body.rotation.x+=.5*depth;
       f.limbs[0].thigh.rotation.x-=.88*depth;
     }
     for(const [kind,g] of Object.entries(f.gear47))g.visible=!lite&&kind!==weapon&&!!p.inventory?.some(c=>c.kind===kind);
     f.fringe47.forEach((g,i)=>{
       g.rotation.x=vivid?.17+.16*Math.sin(now*2+i*.64)+(walking?.36:0):.13;
       g.rotation.y=(i<4?1:-1)*(.13+(vivid?.07*Math.sin(now*3+i):0));
     });
     if(vivid&&isHunter&&walking){
       if(id==='maniac')f.head.rotation.z+=.28*Math.sin(beat*.41)**7;
       if(id==='butcher')f.body.rotation.y+=.09*Math.sin(beat);
       if(id==='ghost')f.body.position.z+=.62*Math.sin(beat*.53);
     }
     if(vivid&&isHunter&&!walking&&!pose){
       if(f.phantom)f.body.position.z+=.51*Math.sin(now*1.8);
       if(id==='butcher')f.body.rotation.x+=.06*(1+Math.sin(now*2.7));
       if(id==='maniac')f.head.rotation.y+=.21*Math.pow(Math.sin(now*2),9);
     }
     f.case53.visible=f.loader53.visible=f.jaws53.visible=false;
     if(!isHunter)f.hand.rotation.z=0;
     const cue53=board.item53,age53=cue53?.id===key?(time-cue53.start)/cue53.duration:2;
     if(!still()&&age53>=0&&age53<1){
       const reach=Math.sin(age53*Math.PI),pulse=Math.sin(age53*Math.PI*6)*reach;
       const [a,b]=f.limbs;
       const low=cue53.kind==='trap',aid=['bandage','medkit','heal','herb'].includes(cue53.kind);
       f.body.rotation.x+=(low?1.17:.37)*reach;
       b.arm.rotation.x-=reach*(low?.22:1.07);a.arm.rotation.x-=reach*1.12;
       a.elbow.rotation.x-=reach+.4*pulse;a.arm.rotation.y-=.55*reach;
       b.arm.rotation.y+=.49*reach;b.elbow.rotation.x-=.55*reach;
       if(aid){
         f.case53.visible=age53<.62;f.lid53.rotation.x=-1.95*reach;
         if(age53>.46){f.prop48.visible=f.wrap48.visible=true;f.wrap48.scale.y=reach;f.wrap48.rotation.x=age53*15}
       }else if(low){
         f.body.position.z-=reach*2;f.hand.rotation.z=reach*1.4;
         f.jaws53.visible=age53>.12;
         f.jaws53.position.z=.66+Math.max(0,.52-age53)*12;
         f.jaws53.children.forEach((jaw,i)=>jaw.rotation.x=(i?1:-1)*Math.max(0,.73-age53)*2.1);
       }
       else if(cue53.kind==='repair'){f.hammer25.visible=true;b.arm.rotation.x+=.45*pulse}
       else{
         f.hand.rotation.z=.98*pulse;b.elbow.rotation.x-=.6*reach;
         f.loader53.visible=true;f.loader53.position.x=-reach*1.63;f.loader53.rotation.y=age53*6.28;
       }
     }
     if(vivid&&!isHunter&&!pose&&!state.paused&&age53>=1){
       const wary=T.MathUtils.clamp((p.fear||0)/3,0,1);
       const glance=Math.sin(now*1.72+id.length);
       f.head.rotation.z+=wary*glance**7*.89;
       f.body.rotation.x+=wary*.08*(1+Math.sin(now*7));
       if(p.hp===1){
         const limp=walking?Math.max(0,Math.sin(beat)):.23;
         f.body.position.z-=limp*.58;f.body.rotation.y+=.11*limp;
         f.limbs[0].arm.rotation.y-=.53;f.limbs[0].elbow.rotation.x-=.62;
       }
       if(['sword','shortSword','axe','revolver'].includes(weapon)&&!walking&&!state.pendingAttack){
         f.limbs[1].arm.rotation.x-=.34+wary*.24;f.limbs[1].elbow.rotation.x-=.38;
       }
     }
     if(!isHunter&&weapon&&!walking&&!pose&&!striking&&age53>=1&&!still()){
       const ready=state.pendingAttack?.currentTargetId===key;
       const lift=ready?1:weapon==='lantern'?.68:.27;
       f.limbs[1].arm.rotation.x-=lift*.81;
       f.limbs[1].elbow.rotation.x-=lift*.38;
       f.hand.rotation.x+=lift*.79;
     }
     if(vivid&&!state.paused&&!striking&&!fighting&&!work&&!pose){
       const left=f.limbs[0],right=f.limbs[1];
       if(walking&&!f.phantom){
         // Match weight transfer to distance travelled, including the stop at a door.
         const speed=Math.min(1,Math.hypot(dx,dy)*38/Math.max(1,interval));
         const roll=Math.sin(beat+.35)*speed;
         f.body.rotation.y+=roll*(p.hp===1?.084:.052);
         f.head.rotation.y-=roll*.047;
         for(const l of f.limbs){
           const foot=Math.sin(beat)*l.sign;
           l.calf.rotation.x+=.31*speed*Math.max(0,Math.cos(beat)*l.sign);
           l.arm.rotation.z-=.1*foot*speed;
           l.elbow.rotation.x-=.21*Math.max(0,foot)*speed;
         }
         const turning=f.yaw-f.root.rotation.z;
         f.head.rotation.z+=.34*Math.sin(turning);
         f.body.rotation.z+=.18*Math.sin(turning);
       }
       if(!isHunter){
         const fear=Math.min(1,(p.fear||0)/3)*(window.fear44??55)/100;
         const flinch=fear*Math.pow(Math.max(0,Math.cos(now*1.72+id.length)),6);
         f.head.rotation.z+=flinch*Math.sin(now*6)*.92;
         f.body.position.z+=.24*fear*Math.sin(now*8);
         left.elbow.rotation.x-=flinch;
         if(p.hp===1){
           left.arm.rotation.x=-.67+.06*Math.sin(now*4);
           left.arm.rotation.y=-.31;
           left.elbow.rotation.x=-1.42;
           left.elbow.rotation.y=-.93;
           f.body.rotation.y-=.13;
           f.head.rotation.x+=.15*Math.sin(now*2);
         }
       }else if(id==='butcher'&&walking){
         right.arm.rotation.x=.58+.08*Math.sin(beat);
         right.elbow.rotation.x=-.18;f.hand.rotation.x=-1.05+.12*Math.sin(beat*2);
         f.body.rotation.y+=.14;
       }else if(id==='maniac'){
         const twitch=Math.max(0,Math.sin(now*2.35))**12;
         f.head.rotation.z+=twitch*Math.sin(now*12)*.88;
         f.body.rotation.x+=twitch*.15;right.elbow.rotation.x-=twitch*.68;
       }else if(f.phantom&&walking){
         const veil=.5+.5*Math.cos(beat*.41);
         f.root.scale.x*=1-.56*veil;f.root.scale.y*=1-.34*veil;
         f.root.position.z+=veil*2.8;
         for(const l of f.limbs)l.arm.rotation.y+=l.sign*.6*veil;
       }
     }
     if(!isHunter&&!walking&&!still()&&!state.paused&&(pose==='search'||pose==='repair')){
       const u=T.MathUtils.clamp((now-f.started23)/1.58,0,1);
       const active=T.MathUtils.smoothstep(u,.09,.28)*(1-T.MathUtils.smoothstep(u,.77,.98));
       const grip=Math.sin(u*Math.PI*6)*active;
       const repair=pose==='repair';
       f.limbs[0].arm.rotation.x=-active*1.34;
       f.limbs[0].elbow.rotation.x=-.37-active*.64;
       f.limbs[1].arm.rotation.x=-active*1.51+.29*grip;
       f.limbs[1].elbow.rotation.x=-.32-active*.78-.42*grip;
       f.hand.rotation.z=repair?grip*1.26:active*.32;
       f.head.rotation.z+=repair?.11*grip:.29*grip;
       f.body.rotation.x+=.18*active;
     }
     if(vivid&&!state.paused&&!still()){
       if(walking&&!f.phantom){
         const foot=Math.sin(beat),lame=p.hp===1?Math.max(0,foot):0;
         f.body.rotation.y+=foot*(id==='marco'?.105:id==='johnson'?.088:.052)+lame*.19;
         f.body.position.z-=lame*.82;
         f.head.rotation.x+=lame*.16;
         f.body.rotation.z+=Math.cos(beat)*(id==='william'?.13:.072);
       }
       if(!walking&&!pose&&!work&&!fighting&&!striking){
         if(!isHunter){
           const watch=Math.min(1,(p.fear||0)*.46)*(window.fear44??55)/100;
           f.head.rotation.z+=watch*Math.sin(now*2)*Math.pow(Math.cos(now*.83),6);
           if(p.hp===1){
             f.body.rotation.x+=.053*Math.sin(now*5.3);
             f.limbs[0].elbow.rotation.y+=.63;
           }
         }else if(id==='maniac')f.head.rotation.z+=.31*Math.sin(now*28)*Math.pow(Math.sin(now*1.6),10);
         else if(id==='butcher')f.body.rotation.y+=.067*Math.sin(now*1.7);
         else if(f.phantom)f.root.position.x+=1.3*Math.sin(now*1.45);
       }
       if(!walking&&(pose==='search'||pose==='repair')){
         const q=T.MathUtils.clamp((now-f.started23)/1.58,0,1);
         const pull=Math.sin(Math.PI*T.MathUtils.smoothstep(q,.28,.96));
         f.body.position.z-=1.5*Math.sin(Math.PI*q);
         f.body.rotation.z+=pull*(pose==='repair'?.21:-.31);
         f.limbs[1].arm.rotation.x-=.55*pull;
         f.limbs[1].elbow.rotation.x-=.58*pull;
         if(pose==='search'&&pull>.26){f.parcel.visible=true;f.hand.rotation.z+=.45*pull}
       }
       if(node.dataset.act23==='blade'&&f.since23!=null){
         const q=T.MathUtils.clamp((now-f.since23)/1.38,0,1);
         f.body.rotation.y+=.22*Math.sin(2*Math.PI*q);
         f.limbs[0].arm.rotation.x-=1.2*Math.sin(Math.PI*q);
       }
     }
     const reaction57=board.reactions57;
     if(vivid&&!isHunter&&!walking&&!work&&!striking&&!fighting&&!pose&&reaction57&&!state.paused){
       const u=(time-reaction57.start)/1750;
       const event=reaction57.acts.find(e=>e.kind==='noise'||e.room===p.position);
       if(event&&u>=0&&u<1){
         const weight=Math.sin(Math.PI*u)**2;
         const target=actors.get(event.target),room=MANOR.rooms.find(r=>r.id===event.room);
         if(room){
           const gx=target?.root.visible?target.x:room.x*413,gy=target?.root.visible?target.y:room.y*320;
           const turn=Math.atan2(gx-x,gy-y)-f.root.rotation.z;
           if(key!==event.target){
             f.head.rotation.z+=weight*.72*Math.sin(turn);
             f.body.rotation.z+=weight*.38*Math.sin(turn);
           }
           if(event.kind==='loss'){
             f.body.position.z-=weight*1.17;f.head.rotation.x+=weight*.6;
             f.limbs[0].arm.rotation.x-=weight*1.06;f.limbs[0].elbow.rotation.x-=weight*1.88;
           }else if(event.kind==='signal'){
             f.limbs[1].arm.rotation.x-=weight*2.42;f.head.rotation.x-=weight*.32;
           }else if(event.kind==='gift'||event.kind==='meet'){
             f.limbs[0].arm.rotation.x-=weight*1.27;
             f.limbs[0].elbow.rotation.x-=weight*(event.kind==='meet'?1.5:.65);
             f.head.rotation.x+=weight*.24*Math.sin(u*11);
           }else f.body.rotation.x+=weight*.23;
         }
       }
     }
     if(isHunter&&vivid&&board.power57?.room===state.killerPosition&&state.killerPosition&&!state.paused){
       const u=(time-board.power57.start)/board.power57.ms;
       if(u>=0&&u<1){
         const m=Math.sin(Math.PI*u);
         if(id==='ghost'){f.root.position.z+=4*m;f.limbs.forEach(l=>l.arm.rotation.y+=l.sign*m)}
         if(id==='maniac'){f.head.rotation.z+=m*.73;f.limbs[1].arm.rotation.x-=m*1.37}
         if(id==='butcher'){f.body.rotation.z+=.49*m;f.hand.rotation.x-=m*.84}
       }
     }
     f.last35=vivid?now:undefined;
     if(p.inventory?.some(c=>c.kind==='lantern')&&(!light.visible||key===state.youId)){
       beam51.visible=!lite&&!level;beam51.position.set(x,-y,15);
       beam51.rotation.z=.18*Math.sin(now*.55)+f.root.rotation.z;
       light.visible=true;light.position.set(x,-y,15);light.target.position.set(x+32*Math.sin(.18*Math.sin(now*.55)+f.root.rotation.z),-y-32*Math.cos(.18*Math.sin(now*.55)+f.root.rotation.z),0);
       bounce53.visible=!lite;bounce53.position.copy(light.target.position);bounce53.position.z=.61;
       const reach58=light.target.position;
       let reach=1;
       for(const wall of walls){
         const ax=wall.bx-wall.x,ay=wall.by-wall.y,dx=reach58.x-x,dy=-reach58.y-y;
         const den=dx*ay-dy*ax;
         if(Math.abs(den)<.001)continue;
         const t=((wall.x-x)*ay-(wall.y-y)*ax)/den,u=((wall.x-x)*dy-(wall.y-y)*dx)/den;
         if(t>0&&t<reach&&u>=0&&u<=1)reach=t;
       }
       bounce53.position.lerp(light.position,1-reach);
       bounce53.position.z=.61;
       bounce53.scale.y=.25+.75*reach;
       beam51.scale.y=reach;
       bounce53.rotation.z=f.yaw+Math.PI*.5;bounce53.material.opacity=.32+.26*flash;
     }
   }
   for(const [id,shelf] of shelves23){
     if(board.search42?.id===id&&!still()){
       const v=(time-board.search42.at)/1800;
       if(v>=0&&v<1)shelf.open=Math.max(shelf.open,Math.min(1,Math.sin(v*Math.PI)*2.5))
     }
     if(state.floorMarks?.[id]?.drawer)shelf.open=Math.max(shelf.open,.42);
     shelf.doors.forEach((hinge,i)=>hinge.rotation.z=(i?1:-1)*shelf.open*1.38);
     const reveal54=board.find54?.room===id?(time-board.find54.start)/board.find54.ms:2;
     shelf.slip.visible=!still()&&reveal54>=0&&reveal54<1;
     if(shelf.slip.visible){
       const open=T.MathUtils.smoothstep(reveal54,0,.26);
       shelf.open=Math.max(shelf.open,open);
       shelf.slip.position.set(0,-2.5,1+9*T.MathUtils.smoothstep(reveal54,.14,.8));
       shelf.slip.rotation.set((1-open)*1.55,0,reveal54*Math.PI*2);
       shelf.slip.scale.setScalar(Math.min(open,1-T.MathUtils.smoothstep(reveal54,.83,1)));
     }
     shelf.tray.position.y=-1.35-shelf.open*4;
     shelf.open=0;
   }
   for(const b of rails){
     const up=state.barricades.includes(b.edge);
     if(b.up!=null&&b.up!==up&&!still()){
       const gate=MANOR.doorMarks[b.edge];
       const actor=state.log?.[0]?.actorId||state.actingHeroId;
       const worker=state.players.find(v=>v.role==='survivor'&&v.id===actor&&b.edge.split('|').includes(v.position));
       if(worker&&gate&&actors.has(worker.id))actors.get(worker.id).door25={at:now,x:gate[0],y:gate[1],build:up,chop:state.log?.[0]?.sound==='axe'};
       if(up)b.raise25=now;
     }
     if(!up&&b.up)b.down=now;
     if(up)b.down=null;
     else if(b.down==null&&state.doorDamage?.[b.edge])b.down=now-3;
     b.up=up;b.splinter.visible=!up&&!!state.doorDamage?.[b.edge]&&(b.down==null||now-b.down>.4||still());
     const dt=now-(b.down??-10);
     b.shards.visible=!up&&!lite&&b.down!=null&&dt>=0;
     if(b.shards.visible&&(!b.rest57||dt<2))b.shards.children.forEach((v,j)=>{
       const t=still()?2:Math.min(2,dt),a=j*2.39;
       const vz=10+j*1.72,g=78,hit=Math.sqrt(vz*vz+2*g*4.6),first=(vz+hit)/g;
       let u=t-first,z=5+vz*t-g*t*t/2;
       if(u>=0){
         z=.4;
         for(const k of [.38,.135]){
           const span=2*hit*k/g;
           if(u<span){z+=hit*k*u-g*u*u/2;break}
           u-=span;
         }
       }
       const slide=Math.min(t,first)+.16*(1-Math.exp(-6*Math.max(0,t-first)));
       v.position.set(Math.sin(a)*slide*(9+j),Math.cos(a)*slide*12,z);
       v.rotation.set(Math.min(1,(z-.4)*.68)*Math.sin(t*14+j),0,a+slide*5);v.scale.z=.42;
     });
     b.rest57=b.shards.visible&&dt>=2;
     b.barrier.visible=up||(!still()&&dt>=0&&dt<.88);
     if(!b.barrier.visible)continue;
     b.barrier.children.forEach((plank,i)=>{
       const t=up?0:Math.max(0,dt-i*.06),sign=i===1?-1:1;
       plank.userData.halves.forEach((half,j)=>{
         const side=j?1:-1,split=Math.min(1,t*3.4);
         half.position.x=side*(4.25+split*3.1);
         half.position.y=side*split*2.7;
         half.rotation.y=side*sign*split*.78;
         half.rotation.z=side*split*(1+i*.36);
       });
       plank.position.set(t*sign*7,t*(i-1)*15,Math.max(.75,2+i*3+12*t-46*t*t));
       plank.rotation.set(sign*t*6,(i-1)*.21*(1-t),sign*t*3);
       if(up&&b.raise25!=null&&!still()){
         const lift=T.MathUtils.smoothstep(now-b.raise25-i*.265,0,.33);
         const strike=Math.max(0,now-b.raise25-i*.265-.32);
         const kick=.36*Math.sin(strike*49)*Math.exp(-strike*12);
         plank.position.x=sign*(1-lift)*6+kick;
         plank.rotation.y+=sign*(1-lift)*.73;
         for(const half of plank.userData.halves)for(const pin of half.children)if(pin.userData.nail46)pin.position.y=-.72-1.6*(1-T.MathUtils.smoothstep(strike,0,.16));
         plank.position.y+=-3*(1-lift)+kick;
         plank.position.z*=lift;plank.rotation.z=(1-lift)*sign*.55;
       }
     });
   }
   let dirty56=false;
   for(const w of walls){
     const block=spots.some(p=>{
       if(board.orbit39){
         const dx=orbit39.position.x-p.x,dy=-orbit39.position.y-p.y;
         const ax=w.bx-w.x,ay=w.by-w.y,den=dx*ay-dy*ax;
         const t=((w.x-p.x)*ay-(w.y-p.y)*ax)/den,u=((w.x-p.x)*dy-(w.y-p.y)*dx)/den;
         // Test the line from eye height to the lens, with clearance for the shoulders.
         const height=7+t*(orbit39.position.z-7);
         if(t>0&&t<1&&height<15&&u>=-2/w.len&&u<=1+2/w.len)return true;
       }
       const u=Math.max(0,Math.min(1,((p.x-w.x)*(w.bx-w.x)+(p.y+4-w.y)*(w.by-w.y))/(w.len*w.len)));
       return Math.hypot(w.x+u*(w.bx-w.x)-p.x,w.y+u*(w.by-w.y)-p.y-4)<14;
     });
     if(block)w.clear58=time+145;
     const hidden=(block||time<w.clear58)&&(board.orbit39?.range<180||board.camera51==='shoulder');
     if(w.cut56!==block||w.hidden56!==hidden){w.cut56=block;w.hidden56=hidden;dirty56=true}
   }
   if(dirty56)rebuildWalls56();
   const crossing=board.querySelector('.moving-piece[data-gate]')?.dataset;
   const gate=crossing?.gate;
   for(const l of chandeliers)if(l.pivot.visible&&spots.some(p=>Math.hypot(p.x-l.x,p.y-l.y)<16))l.pivot.visible=false;
   doorway.intensity=0;spill46.visible=false;
   for(const d of leaves){
     if(gate===d.x+','+d.y){
       d.hold=time+460;d.ajar44=time+1470;
       const [x,y]=(crossing.approach||'0,0').split(',').map(Number);
       d.side=Math.sign((y-d.y)*Math.cos(d.angle)-(x-d.x)*Math.sin(d.angle))||1;
     }
     const passing=spots.find(p=>p.walking&&!p.ghost&&Math.hypot(d.x-p.x,d.y-p.y)<12);
     if(passing&&!state.barricades.includes(d.edge)){
       if(!(time<d.hold))d.side=Math.sign((passing.y-d.y)*Math.cos(d.angle)-(passing.x-d.x)*Math.sin(d.angle))||1;
       d.hold=Math.max(d.hold||0,time+350);
     }
     const open=time<d.hold;
     if(!lite&&open&&!still()){
       spill46.visible=!state.barricades.includes(d.edge);
       spill46.position.set(d.x,-d.y,.36);spill46.rotation.z=-d.angle;
       spill46.scale.set(.36,1.1,1);spill46.material.opacity=Math.min(.59,Math.abs(d.pivot.rotation.z)*.46);
       doorway.position.set(d.x,-d.y,8);doorway.intensity=230+Math.sin(now*6)*32;
     }
      const broken=d.broken&&!state.barricades.includes(d.edge);
      d.crack.visible=broken||!!state.doorDamage?.[d.edge];
      d.marker.visible=!!board.gates51?.has(d.edge)&&!state.paused;
      const peeked=previewEdge===d.edge&&!state.paused&&!state.barricades.includes(d.edge)&&!still();
      // Independent of actor data so it cannot signal an unseen player.
      const clock54=(now+leaves.indexOf(d)*2.71)%61;
      const gust54=board.haunt54&&breeze&&!state.paused&&!state.barricades.includes(d.edge)&&clock54<2.6?.46*Math.sin(clock54*Math.PI/2.6)**2:0;
      const target=(open||broken)?(d.side||1)*(broken?1.78:1.51):peeked?.34:!still()&&d.ajar44>time&&!state.barricades.includes(d.edge)?(d.side||1)*.39*(d.ajar44-time)/1470:gust54;
      const tilt=broken?.68:0;
      d.pivot.rotation.x+=(tilt-d.pivot.rotation.x)*(still()||lite?1:.16);
      d.pivot.position.z=broken?-.9:0;
     const grip55=open?Math.min(1,Math.abs(d.pivot.rotation.z)*3):0;
     d.knob55.rotation.y=grip55*.53;
     const dt=Math.min(.07,interval*.001);
     if(still()||lite){d.velocity=0;d.pivot.rotation.z=target}
     else {
       const k=open?26:6.25;
       const delta=d.pivot.rotation.z-target,slope=d.velocity+k*delta,decay=Math.exp(-k*dt);
       d.pivot.rotation.z=target+(delta+slope*dt)*decay;
       d.velocity=(d.velocity-slope*k*dt)*decay;
     }
   }
   const inset=document.getElementById('follow27');
   const duel=incident&&time-incident.time<1700&&!still()&&!lite&&actors.get(incident.target);
   if(duel)tracking=duel;
   if(tracking&&!shot34&&inset?.dataset.on==='1'&&boardNode.dataset.camera36!=='tactical'&&document.getElementById('scene-speed').value!=='off'){
     const {x,y,z}=tracking.root.position,a=tracking.yaw,k=tracking.root.scale.x;
     chase.up.set(0,0,1);
     chase.position.set(x-26*k*Math.sin(a),y+26*k*Math.cos(a),z+22*k);
     chase.lookAt(x+4*Math.sin(a),y-4*Math.cos(a),z+6*k);
     if(duel){
       const rival=actors.get('killer');
       const other=rival?.root.position||duel.root.position;
       const u=(time-incident.time)/1700,cx=(x+other.x)/2,cy=(y+other.y)/2;
       const angle=Math.atan2(other.y-y,other.x-x)+Math.PI/2+.38*(u-.5);
       const radius=(32+Math.hypot(other.x-x,other.y-y))*(1-.18*Math.sin(Math.PI*u));
       chase.position.set(cx+radius*Math.cos(angle),cy+radius*Math.sin(angle),23);
       chase.lookAt(cx,cy,7);
     }
     renderer.render(scene,chase);
     const ctx=inset.getContext('2d');
     ctx.clearRect(0,0,inset.width,inset.height);
     ctx.drawImage(canvas,0,0,inset.width,inset.height);
     inset.classList.add('on');
     clearTimeout(inset.fade);inset.fade=setTimeout(()=>inset.classList.remove('on'),430);
   }
   previewPath40(time);
   if(!fight&&!lite)gear39();

   show41(time);
   if(!board.orbit39){film34(time,lite);camera38(time)}else texture39();
   if(!lite)glimpse44(time);
   if(board.tour53&&!still()){
     const tour=board.tour53,v=T.MathUtils.smoothstep((time-tour.start)/tour.duration,0,1);
     tourLens53.position.set(65+207*v,-405+121*v,270-134*v);
     tourLens53.lookAt(200,-150,0);renderer.render(scene,tourLens53);
     tour.canvas.getContext('2d').drawImage(canvas,0,0,tour.canvas.width,tour.canvas.height);
   }
   showFight(time);
   if(!perspective39(time))renderer.render(scene,camera);
   if(interval>500||!sampleStart){sampleStart=time;rendered=0}
   rendered++;
   if(time-sampleStart>=1500){
     board.dispatchEvent(new CustomEvent('fps22',{detail:Math.round(1000*rendered/(time-sampleStart))}));
     sampleStart=time;rendered=0;
   }
 }
 function start(){if(active&&!raf&&!document.hidden)raf=requestAnimationFrame(tick)}
 document.addEventListener('visibilitychange',start);
 board.prepend(canvas);
 return (s,on)=>{
   if(state?.matchId!==s?.matchId){
     board.walk40=null;lastGear40=-1;
     for(const d of leaves){d.broken=false;d.hold=d.ajar44=0;d.velocity=d.pivot.rotation.z=d.pivot.rotation.x=0}
     for(const b of rails){b.down=null;b.up=null;b.raise25=null}
     for(const f of actors.values())retire43(f);
     actors.clear();board.cut52=null;board.prop41=null;board.search42=null;incident=shake=shot34=null;
     if(fight){retire43(fight.h,fight.k);fight=null}
   }
   previewEdge=null;
   for(const d of leaves){
     if(s?.breaches?.[d.edge])d.broken=true;
     if(s?.movement?.piece==='killer'&&state?.barricades?.includes(d.edge)&&!s.barricades.includes(d.edge)){
       const r=s.movement.route;
       if(r.some((v,i)=>i>0&&[v,r[i-1]].sort().join('|')===d.edge))d.broken=true;
     }
   }
   if(on&&s?.status==='playing'&&state?.status==='playing'&&state.matchId===s.matchId&&!still()){
     if(s.radio?.progress!=null&&state.radio?.progress!=null&&s.radio.progress>state.radio.progress)lastGear40=performance.now();
     const path=s.movement?.route,at=performance.now()/1000;
     const fresh=s.log?.filter(e=>!state.log.some(v=>v.id===e.id))||[];
     const fight52=s.pendingAttack?.currentTargetId;
     const room=s.players.find(p=>p.id===fight52)?.position||fresh.find(e=>e.room)?.room;
     const site=room&&MANOR.rooms.find(r=>r.id===room);
     const wall=s.barricades.find(id=>!state.barricades.includes(id))||state.barricades.find(id=>!s.barricades.includes(id));
     const door=wall&&MANOR.doorMarks[wall];
     if(path?.length||!['film','director'].includes(board.camera51))board.cut52=null;
     else if(door||site&&fresh.length){
       const speed=document.getElementById('scene-speed').value;
       board.cut52={start:performance.now(),ms:({fast:950,normal:2050,film:3150})[speed]||0,
         x:door?door[0]:site.x*413,y:door?door[1]:site.y*320,zoom:door?85:fight52?94:119};
     }
     if(path?.length===2&&MANOR.passageExits[path[0]]?.includes(path[1])){
       gates35.forEach((gate,i)=>{
         const room=MANOR.rooms.find(r=>r.id===path[i]);
         gate.root.position.set(room.x*413+9,-room.y*320+4,0);gate.at=at+i*.19;
       });
     }
     for(const p of s.players){
       const f=actors.get(p.id),old=state.players.find(v=>v.id===p.id)?.inventory;
       const item=f&&old&&p.inventory?.find(v=>!old.some(c=>v.uid===c.uid));
       if(item){
         f.found35=at;f.paper.material=mat(item.kind==='map'?ivory:item.action==='defense'?steel:oak);
         f.ribbon.material=mat(item.kind==='map'?ink:brass);
       }
     }
   }else{
     for(const gate of gates35)gate.at=-10;
     for(const print of prints35)print.until=0;
   }
   state=s;active=!!(s&&on);if(active)scars24();
   if(!active){cancelAnimationFrame(raf);raf=0;renderer.clear()}
   board.classList.toggle('volume',active);start();
 };
}
