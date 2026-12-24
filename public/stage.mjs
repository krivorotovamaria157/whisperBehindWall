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
   for(const side of [-1,1]){
     box(frame,oak,side*7.3,0,4,1.3,3.8,8.5);
     box(frame,brass,side*7.3,0,8.2,1.9,4.1,.55);
   }
   for(const z of [1.4,5.5])box(pivot,brass,1,-.62,z,2.4,.28,.6);
   leaves.push({x,y,pivot});
 }
 const rails=[];
 for(const [edge,[x,y,a]] of Object.entries(MANOR.doorMarks)){
   const barrier=group(scene,x,-y,0);barrier.rotation.z=-a*Math.PI/180;
   barrier.visible=false;
   for(let i=0;i<3;i++){
     const plank=group(barrier,0,0,3*i+2);
     box(plank,i===1?oak:0xbc8143,0,0,0,17,1.3,2.2);
     for(const side of [-1,1])box(plank,steel,side*6.8,-.72,.1,.61,.21,.65);
   }
   const debris=group(scene,x,-y,0);debris.rotation.z=-a*Math.PI/180;
   const splinter=box(debris,oak,0,0,.4,9,1.6,.72);
   splinter.rotation.z=.24;
   rails.push({edge,barrier,down:null,splinter});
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
   rain.visible=dust.visible=!!t&&weather.checked;
   if(!rain.visible)return;
   const drops=rain.geometry.attributes.position,flecks=dust.geometry.attributes.position;
   for(let i=0;i<100;i++){
     const [x,y]=windows[i%windows.length],z=2+(i*7.13+t*(16+storm*12+i%7))%14;
     const u=x+9*Math.sin(i*17)+z*.06;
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
 const props=new T.InstancedMesh(cube,new T.MeshStandardMaterial({roughness:.86,map:timber}),furniture.length);
 furniture.forEach(([x,y,z,w,d,h,c],i)=>{props.setMatrixAt(i,new T.Matrix4().makeScale(w,d,h).setPosition(x,y,z));props.setColorAt(i,new T.Color(c))});
 props.castShadow=props.receiveShadow=true;scene.add(props);
 const faded=new T.MeshStandardMaterial({color:0xc39c6c,transparent:true,opacity:.18,depthWrite:false});
 const suits={sofia:0x287a77,anna:0xb84c32,marco:0x895337,johnson:0xb99957,william:0x3c5573,maniac:0x343238,butcher:0x80362c,ghost:0x7f9bbb};
 const actors=new Map();
 const mistMat=new T.MeshBasicMaterial({map:halo,color:0x69edff,transparent:true,opacity:.36,depthWrite:false,blending:T.AdditiveBlending});
 const veil=new T.MeshStandardMaterial({color:0x94bbd2,transparent:true,opacity:.7,roughness:.85});
 const exhaustMat=new T.MeshBasicMaterial({color:0xb6b8b2,transparent:true,opacity:.32,depthWrite:false});
 function joint(parent,x,y,z){
   const bone=new T.Bone();bone.position.set(x,y,z);parent.add(bone);return bone;
 }
 function figure(id,weapon){
   const root=group(scene),body=joint(root,0,0,8),coat=suits[id]||oak;
   const phantom=id==='ghost',killer=phantom||id==='maniac'||id==='butcher';
   const face=killer?0xd4c6ab:0xe6a16c;
   const limbs=[];
   if(phantom){
     part(body,cone,veil,0,0,-1,5,4,11);
     for(let i=0;i<5;i++)part(body,cone,coat,i*2-4,1,-6,.8,1,4+i%3);
   }
   for(const sign of [-1,1]){
     const thigh=joint(root,sign*1.35,0,8),calf=joint(thigh,0,0,-3.6);
     if(!phantom){
       ball(thigh,0x433330,0,0,-1.7,1.16,1.16,2.4);
       ball(calf,ink,0,0,-1.7,1,1,2.1);box(calf,ink,0,-.55,-3.6,2.1,3,1.55);
     }
     const arm=joint(body,sign*3.1,0,5),elbow=joint(arm,0,0,-3.1);
     ball(arm,coat,0,0,-1.4,1.25,1.25,2.1);
     ball(elbow,coat,0,0,-1.15,1,1,1.8);ball(elbow,face,0,0,-2.8,.93,.92,.89);
     limbs.push({thigh,calf,arm,elbow,sign});
   }
   ball(body,coat,0,0,3,3.25,2.2,4.4);part(body,cone,ink,0,0,.7,3.4,2.3,.8);
   const head=joint(body,0,-.2,8.4);
   ball(head,face,0,0,0,2.35,2.17,2.62);
   const hair=({anna:0xe19740,sofia:0x4d2723,johnson:0xa79981,ghost:0x273650})[id]||ink;
   ball(head,hair,0,.43,1.1,2.53,2.22,1.95);
   if(['sofia','anna','ghost'].includes(id))ball(head,hair,0,1.56,-.56,2.42,1.4,3);
   for(const s of [-1,1])ball(head,killer?0xa00000:ink,s*.93,-2,.15,.4,.29,.35);
   if(id==='sofia'){part(head,cone,0x91241f,0,0,2.6,3,3,2);part(head,cone,0xaa2f1e,0,-.4,1.9,4,4,.32)}
   if(id==='marco'||id==='johnson'){box(body,oak,0,2.25,3,4,2,5);box(body,brass,0,3.28,3,1,.4,4)}
   if(id==='butcher'){box(body,0xd3ac84,0,-2,2,4.5,.4,7);box(body,0x83271e,.83,-2.26,1,1,.2,3)}

   // Facial details, costume seams and carried equipment.
   ball(head,face,0,-2.16,-.25,.36,.38,.54);
   box(head,killer?ink:0x9f4b39,0,-2,-1.03,1.3,.22,.21);
   for(const side of [-1,1]){
     box(head,hair,side,-2,.75,1.23,.25,.23).rotation.y=side*(killer?-.53:-.15);
     ball(head,face,side*2.28,0,-.25,.39,.45,.72);
     box(body,id==='anna'?ivory:oak,side*1.6,-1.84,4,.55,.42,4.2).rotation.y=side*.16;
   }
   if(id==='william'){
     for(const side of [-1,1])box(head,0x406073,side,-2.28,.13,1.55,.14,1.1);
     box(head,brass,0,-2.31,.2,.6,.21,.17);
     box(body,0xa5202f,0,-2.2,4,.8,.58,4.3);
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
     for(let i=0;i<6;i++)box(hand,ink,0,-3.6-i,1,1.15,.42,.55);
   }else if(id==='maniac'||['sword','shortSword','axe'].includes(weapon)){
     box(hand,steel,0,-3,0,.85,7,.6);box(hand,weapon==='axe'?steel:brass,0,weapon==='axe'?-5:-1,0,3,.65,1);
   }else if(weapon==='revolver'){box(hand,ink,0,-1.5,.5,1,4,1.4);box(hand,oak,0,0,-.6,1,1,2)}
   else if(weapon==='lantern'){box(hand,brass,0,0,-1,2,2,3);ball(hand,0xffed96,0,-1,-1,.86,.86,1)}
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
     head.scale.set(.82,.83,.88);
     for(const {thigh,calf,elbow,sign} of limbs){
       ball(calf,0x423739,0,0,0,1.08,1.08,1.14);
       box(calf,oak,0,-1.23,-3.18,1.92,1.7,.58);
       part(elbow,cone,coat,0,0,-2.14,1.06,1.09,.77);
       ball(elbow,face,-sign*.68,-.46,-2.63,.43,.48,.64);
     }
   }
   const detail=group(head);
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
   const dressing=group(body);
   if(!killer){
     for(const side of [-1,1])box(body,oak,side*1.94,-1.62,3,.52,.45,5.1).rotation.y=side*.16;
     box(body,brass,0,-2.16,.85,1.3,.55,1);
     box(dressing,ivory,0,-2.24,3.8,5,.36,1.6).rotation.y=-.44;
     box(dressing,0xb0201e,.35,-2.5,4,1.15,.22,1.2);
   }
   return {detail,plume,dressing,tool,parcel,id,root,body,head,limbs,weapon,x:0,y:0,yaw:0,phantom,hand};
 }

 let slow=0;
 let active=false,state,last=0,raf,prevAngle,size='',visible=true;
 const observer=new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)start()});
 observer.observe(board);
 const boardNode=document.querySelector('#game');
 const motionPref=matchMedia('(prefers-reduced-motion:reduce)');
 const still=()=>document.body.matches('.economy,.still-manor')||motionPref.matches;
 function tick(time){
   raf=0;if(!active||!visible||document.hidden||boardNode.classList.contains('hidden'))return;
   start();
   if(time-last<(still()?62:32))return;
   const interval=time-last;
   if(!still()&&interval<350&&document.querySelector('#auto21')?.checked){
     slow=interval>55?Math.min(24,slow+2):Math.max(0,slow-1);
     if(slow>=24&&!board.classList.contains('lite21')){
       board.classList.add('lite21');board.dispatchEvent(new Event('quality21'));slow=0;
     }
   }else slow=0;
   const lite=board.classList.contains('lite21');
   last=time;
   const bounds=board.getBoundingClientRect();if(!bounds.width)return;
   const dim=board.clientWidth+'x'+board.clientHeight+':'+lite;
   if(dim!==size){
     renderer.shadowMap.enabled=!lite;
     renderer.setPixelRatio(Math.min(lite?1:2,Math.max(1.25,devicePixelRatio),2304/board.clientWidth));renderer.setSize(board.clientWidth,board.clientHeight,false);size=dim;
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

   const storm=Math.min(1,state.round/9),flash=now&&now%18>17.35?Math.max(0,Math.sin(now*31))**6:0;
   // A scenic silhouette follows a fixed clock, independent of hidden movement.
   atmosphere(lite?0:now,storm);
   if(lite)rain.visible=dust.visible=false;
   for(const [i,l] of chandeliers.entries()){
     const sway=weather.checked&&!still()?Math.sin(now*1.38+i)*(.075+.07*storm):0;
     l.pivot.rotation.y=sway;l.pivot.rotation.x=sway*.4;
     l.spill.position.x=l.x-24*sway;l.spill.material.opacity=.32+.04*Math.sin(now*8+i);
     l.pivot.visible=!lite;
   }
   const pass=now%35;
   shadow.visible=pass>31&&pass<34;
   shadow.position.x=131+(pass-31)*5;
   sun.intensity=2.3-storm*.48+flash*2.5;
   sun.color.setHex(flash>.28?0xb7dcff:0xffdfac);
   fabric.forEach((v,i)=>v.rotation.x=.12+Math.sin(now*1.62+i)*(.07+storm*.09));
   lamps.forEach(({m,bulb},i)=>{
     const lit=i===0||state.round<i*3+1;
     m.opacity=lit?.46+.07*Math.sin(now*9+i)+.05*Math.cos(now*17-i):.025;
     bulb.material.color.setHex(lit?0xffdc87:0x544238);
   });
   light.visible=false;aura.intensity=0;sparks.visible=false;
   bulbs.forEach((v,i)=>v.material.color.setHex(state.radio.progress>i?0x84ffb3:0x503929));
   for(const [key,f] of actors)if(!tokens.has(key)){
     const dead=state.players.find(v=>v.id===key&&v.hp===0&&!v.escaped);
     if(dead&&!still()){
       f.fall??=now;
       const t=Math.min(1,(now-f.fall)*1.8);
       f.root.rotation.x=t*t*1.52;f.root.position.z=t*2;
       if(t<1)continue;
     }
     scene.remove(f.root);actors.delete(key);
   }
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
     if(walking&&Math.hypot(dx,dy)>.1&&Math.hypot(dx,dy)<30){
       const angle=Math.atan2(dx,dy)-f.yaw;
       f.yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*.52;
     }
     if(!moving){
       const cue=isHunter&&state.noises?.at(-1);
       const r=cue&&MANOR.rooms.find(n=>n.id===cue.roomId);
       const target=r?Math.atan2(r.x*413-x,r.y*320-y):0;
       f.yaw+=Math.atan2(Math.sin(target-f.yaw),Math.cos(target-f.yaw))*.18;
     }
     f.x=x;f.y=y;spots.push({x,y});
     f.detail.visible=!lite;
     f.root.visible=b.width>0;f.root.scale.setScalar(scale);f.root.rotation.z=f.yaw;

     const jitter=Math.sin(now*6+id.length)*.07;
     f.plume.visible=weather.checked&&!still();
     f.dressing.visible=!isHunter&&p.hp===1;
     const striking=isHunter&&board.dataset.strike===id&&!still();
     const pose=node.dataset.pose,phase=Math.sin(now*10);
     if(pose==='duel'){
       const rival=state.players.find(v=>v.role!==p.role&&v.position===p.position);
       const other=rival&&actors.get(isHunter?rival.id:'killer');
       if(other)f.yaw=Math.atan2(other.x-x,other.y-y);
     }
     const beat=now*(p.hp===1?8:({butcher:7,maniac:9,anna:14,sofia:11,marco:10,johnson:9,william:13}[id]||12)),work=node.querySelector('.working-pose,.strike,.guard,.cheer,.hurt')||node.matches('.working');
     f.root.position.set(x,-y,f.phantom?2+1.3*Math.sin(now*3):walking?.6*Math.abs(Math.sin(beat)):0);
     f.body.rotation.x=(p.hp===1?.36:id==='maniac'?.28:.05)+(walking?.15:Math.sin(now*2)*.033);
     const idle={sofia:1.9,anna:2.1,johnson:1.1,william:1.6,marco:1.35,maniac:.76,butcher:1,ghost:.82}[id]||1;
     f.head.rotation.z=Math.sin(now*idle+id.length)*.23+(p.fear||0)*.35*Math.sin(now*4);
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
       const stride=id==='william'?1.26:id==='johnson'?.83:1;
       const cycle=walking?stride*sign*Math.sin(beat):0;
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
           sparks.setMatrixAt(j,new T.Matrix4().makeRotationZ(a).scale(new T.Vector3(2-t,.36,.33)).setPosition(x+Math.cos(a)*t*16,-y-5+Math.sin(a)*t*13,9+t*16-t*t*24));
         }
         sparks.instanceMatrix.needsUpdate=true;
       }
     }
     f.tool.visible=pose==='repair';
     f.parcel.visible=pose==='give'||pose==='search'&&phase>.2;
     if(pose&&!still()){
       const right=f.limbs[1],left=f.limbs[0];
       if(pose==='search'){
         f.body.rotation.x+=.62;right.arm.rotation.x=-1.52+phase*.47;left.arm.rotation.x=-1.15;
         right.arm.rotation.y=phase*.6;
       }else if(pose==='repair'){
         right.arm.rotation.x=-1.18+phase*.44;left.arm.rotation.x=-1.18-phase*.44;f.body.rotation.x+=.25;
       }else if(pose==='give'){right.arm.rotation.x=-1.48;right.elbow.rotation.x=-.14;left.arm.rotation.x=-1.22}
       else if(pose==='duel'){right.arm.rotation.x=-1.54+phase*.65;left.arm.rotation.x=-1;f.root.rotation.z=f.yaw}
     }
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
     if(p.inventory?.some(c=>c.kind==='lantern')&&(!light.visible||key===state.youId)){
       light.visible=true;light.position.set(x,-y,15);light.target.position.set(x+32*Math.sin(.28*Math.sin(now*.55)+f.yaw),-y-32*Math.cos(.28*Math.sin(now*.55)+f.yaw),0);
     }
   }
   for(const b of rails){
     const up=state.barricades.includes(b.edge);
     if(!up&&b.up)b.down=now;
     b.up=up;b.splinter.visible=!up&&b.down!=null&&now-b.down>.4;
     const dt=now-(b.down??-10);
     b.barrier.visible=up||(!still()&&dt>=0&&dt<.88);
     if(!b.barrier.visible)continue;
     b.barrier.children.forEach((plank,i)=>{
       const t=up?0:Math.max(0,dt-i*.06),sign=i===1?-1:1;
       plank.position.set(t*sign*7,t*(i-1)*15,Math.max(.75,2+i*3+12*t-46*t*t));
       plank.rotation.set(sign*t*6,(i-1)*.21*(1-t),sign*t*3);
     });
   }
   for(const w of walls){
     const block=spots.some(p=>{
       const u=Math.max(0,Math.min(1,((p.x-w.x)*(w.bx-w.x)+(p.y+4-w.y)*(w.by-w.y))/(w.len*w.len)));
       return Math.hypot(w.x+u*(w.bx-w.x)-p.x,w.y+u*(w.by-w.y)-p.y-4)<11;
     });
     w.mesh.material=block?faded:mat(0x70472e);w.cap.material=block?faded:mat(0xbf9055);
   }
   const gate=board.querySelector('.moving-piece[data-gate]')?.dataset.gate;
   for(const l of chandeliers)if(l.pivot.visible&&spots.some(p=>Math.hypot(p.x-l.x,p.y-l.y)<16))l.pivot.visible=false;
   for(const d of leaves){
     const open=spots.some(p=>Math.hypot(d.x-p.x,d.y-p.y)<13)||gate===d.x+','+d.y;
     d.pivot.rotation.z+=((open?1.5:0)-d.pivot.rotation.z)*(still()?1:open?.46:.14);
   }
   renderer.render(scene,camera);
 }
 function start(){if(active&&!raf&&!document.hidden)raf=requestAnimationFrame(tick)}
 document.addEventListener('visibilitychange',start);
 board.prepend(canvas);
 return (s,on)=>{
   if(state?.matchId!==s?.matchId){
     for(const b of rails){b.down=null;b.up=false}
     for(const f of actors.values())scene.remove(f.root);
     actors.clear();
   }
   state=s;active=!!(s&&on);
   if(!active){cancelAnimationFrame(raf);raf=0;renderer.clear()}
   board.classList.toggle('volume',active);start();
 };
}
