// Bind-pose coordinates are in the actor's local, Z-up space.
const library=new Map();
export function suit53(T,id,{body,root,limbs,head},coat,face,hair){
 const bones=[body,head,...limbs.flatMap(l=>[l.thigh,l.calf,l.arm,l.elbow])];
 const ghost=id==='ghost',heavy=id==='butcher';
 root.updateMatrixWorld(true);
 if(!library.has(id)){
   const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;
   const ctx=canvas.getContext('2d');
   let seed=97;
   const rand=()=>((seed=seed*16807%2147483647)/2147483647);
   for(const [row,col] of [coat,0x443938,face,hair].entries()){
     const y=row*128;
     ctx.fillStyle='#'+col.toString(16).padStart(6,'0');ctx.fillRect(0,y,512,128);
     ctx.save();ctx.beginPath();ctx.rect(0,y,512,128);ctx.clip();
     for(let i=0;i<4200;i++){
       const x=rand()*512,h=rand()*128+y;
       ctx.fillStyle=rand()<.48?'#140e1033':'#ffedcd28';
       if(row===3)ctx.fillRect(x+Math.sin(h)*2,h,1,rand()*42);
       else ctx.fillRect(x,h,row===2?1:6,1);
     }
     if(row===0){
       const sheen=ctx.createLinearGradient(0,0,512,0);
       for(let i=0;i<=16;i++)sheen.addColorStop(i/16,i%2?'#10090c26':'#ffeecc10');
       ctx.fillStyle=sheen;ctx.fillRect(0,0,512,128);
       if(id==='marco'||id==='johnson'){
         ctx.fillStyle='#160f172b';
         for(let j=0;j<512;j+=22){ctx.fillRect(j,0,5,128);ctx.fillRect(0,j,512,4)}
       }
     }
     if(row<2){
       for(let i=0;i<128;i+=3)for(let x=0;x<512;x+=8){ctx.fillStyle='#0f080a22';ctx.fillRect(x+i%8,y+i,5,1)}
       for(const x of [126,382]){
         ctx.fillStyle='#190c0f66';ctx.fillRect(x,y,6,128);
         ctx.fillStyle='#fff4c388';for(let j=y;j<y+128;j+=6)ctx.fillRect(x+1,j,1,3);
       }
     }
     if(row<2){
       for(let j=0;j<8;j++){
         const crease=ctx.createLinearGradient(0,y+j*16,0,y+j*16+16);
         crease.addColorStop(0,'#00000026');crease.addColorStop(.24,'#ffe9c009');crease.addColorStop(1,'#00000000');
         ctx.fillStyle=crease;ctx.fillRect(0,y+j*16,512,16);
       }
     }
     if(row===2&&!heavy&&!ghost){
       for(const side of [-1,1]){
         const cx=256+side*50;
         const blush=ctx.createRadialGradient(cx,y+63,1,cx,y+63,30);
         blush.addColorStop(0,'#992d2852');blush.addColorStop(1,'#a3312400');
         ctx.fillStyle=blush;ctx.fillRect(cx-32,y+30,64,66);
       }
     }
     if(row===0&&!ghost){
       for(const side of [-1,1]){
         const x=256+side*19;
         for(let j=0;j<28;j++){
           ctx.fillStyle=j%2?'#f0dbba66':'#00000066';ctx.fillRect(x+side*j*.45,y+4*j,2,2);
         }
       }
       for(let j=0;j<5;j++){
         ctx.fillStyle='#160f09';ctx.beginPath();ctx.arc(256,y+26+j*17,3.8,0,Math.PI*2);ctx.fill();
         ctx.fillStyle='#d5bd85';ctx.beginPath();ctx.arc(255,y+25+j*17,2.4,0,Math.PI*2);ctx.fill();
       }
     }
     if(row===2&&!heavy&&!ghost){
       for(let i=0;i<320;i++){
         const x=188+rand()*136;
         if(Math.abs(x-256)<21)continue;
         ctx.fillStyle=id==='anna'?'#84402c50':'#91514023';
         ctx.fillRect(x,y+53+rand()*22,1.4,1.4);
       }
     }
     if(row===0&&heavy){
       ctx.fillStyle='#b79877';ctx.fillRect(169,17,174,111);
       for(let i=0;i<95;i++){
         const x=216+rand()*105,h=30+rand()*77;
         ctx.fillStyle='#63141b9a';ctx.beginPath();ctx.ellipse(x,h,rand()*7,rand()*5,0,0,7);ctx.fill();
         if(i%5===0)ctx.fillRect(x,h,2,rand()*36);
       }
     }
     ctx.restore();
   }
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
   const mat=new T.MeshStandardMaterial({map,roughness:.78,side:T.DoubleSide,transparent:ghost,opacity:ghost?.61:1,depthWrite:!ghost});
   const geo=new T.BufferGeometry(),pos=[],uv=[],idx=[],weights=[],tris=[],far=[];
   function loft(rows,row,a,b,ox,oy,oz){
     const n=24;
     rows.forEach(([z,w,d,blend=0,shift=0],i)=>{
       for(let j=0;j<=n;j++){
         const u=j/n,v=i/(rows.length-1),t=(u-.5)*Math.PI*2,k=pos.length/3;
         const fold=row<2?1+.032*Math.sin(10*t+z)*Math.sin(v*Math.PI):1;
         const skull=oz===16.4&&row===2&&!ghost&&!heavy;
         const cheek=skull?Math.exp(-((z+.43)**2)*2)*.12:0;
         const brow=skull?.15*Math.exp(-((z-.55)**2)*4):0;
         const taper=skull?1-.06*Math.max(0,-z):1;
         pos.push(ox+(w+cheek)*Math.sin(t)*fold*taper,oy+shift-(d+brow)*Math.cos(t)*fold,oz+z);
         uv.push(u,1-(row+.02+.96*(1-v))/4);
         idx.push(a,b,0,0);weights.push(1-blend,blend,0,0);
         if(i&&j)tris.push(k-n-2,k-n-1,k,k-n-2,k,k-1);
         // Every third vertex of the same rings preserves joint weights at a distance.
         if(i&&j&&j%3===0)far.push(k-n-4,k-n-1,k,k-n-4,k,k-3);
       }
     });
   }
   for(const [i,l] of limbs.entries()){
     const j=2+4*i;
     if(!ghost)loft([[-6.8,.85,.89,1],[-5.7,1,1,1],[-4.5,1.08,1.09,1],[-3.7,1,1.13,.56,-.12],[-3.1,1.08,1.16,.14],[-1.4,1.29,1.46],[.6,1.18,1.3]],1,j,j+1,l.sign*1.35,0,8);
     loft([[-5.6,ghost?1.84:.83,.9,1],[-5.2,.96,.96,1],[-4,1.04,1.03,1],[-3.1,1,1.02,.52,.11],[-2.65,1.02,1.1,.19],[-1.5,1.09,1.14],[0,heavy?1.5:1.13,1.21],[1,.52,.58]],0,j+2,j+3,l.sign*3.1,0,13);
   }
   const bulk=heavy?1.19:({anna:.94,sofia:.91,marco:1.1,william:.96,johnson:1.13})[id]||1;
   loft([[heavy?-3:-1.1,2.88,2.23],[.5,2.63,2],[1.35,2.43,1.92],[3.6,2.9,2.16,0,-.14],[5,3.2,1.92],[5.75,2.91,1.62,.04],[6.55,1.24,1.11,.22]],0,0,1,0,0,8);
   loft([[5.6,1,1],[6.45,1.02,1,.26],[7.5,1.18,1.23,.77,-.23]],2,0,1,0,0,8);
   // Loft the skull in the same bind space as the eyes, mouth and mask.
   const skullStart=pos.length;
   const jaw=heavy?1.12:({anna:.89,sofia:.83,william:.92,marco:1.05,johnson:1.08})[id]||.98;
   loft([[-2.45,.48,.58,.91,-.89],[-2,1.32*jaw,1.28,1,-.52],[-1.42,1.89*jaw,1.74,1,-.24],[-.42,2.18,1.94,1],[.5,2.31,1.99,1],[1.56,2.16,2,1],[2.5,1,1,1]],2,0,1,0,-.2,16.4);
   loft([[.6,2.4,2.03,1],[1.35,2.55,2.22,1],[2.35,2,1.88,1],[3,.87,.93,1],[3.11,.01,.01,1]],3,0,1,0,.24,16.4);
   const bind=new T.Matrix4().copy(root.matrixWorld).invert().multiply(head.matrixWorld);
   const v=new T.Vector3();
   for(let i=skullStart;i<pos.length;i+=3){
     v.set(pos[i],pos[i+1]+.2,pos[i+2]-16.4).applyMatrix4(bind).toArray(pos,i);
   }
   for(let i=0;i<pos.length;i+=3)if(idx[i/3*4]===0&&uv[i/3*2+1]>.75)pos[i]*=bulk;
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(idx,4));
   geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
   geo.setIndex(tris);geo.computeVertexNormals();
   const coarse=new T.BufferGeometry();
   for(const [name,attr] of Object.entries(geo.attributes))coarse.setAttribute(name,attr);
   coarse.setIndex(far);
   const fabric=new T.MeshLambertMaterial({map,side:T.DoubleSide,transparent:ghost,opacity:ghost?.61:1,depthWrite:!ghost});
   library.set(id,{geo,mat,coarse,fabric});
 }
 const {geo,mat,coarse,fabric}=library.get(id),skin=new T.SkinnedMesh(geo,mat);
 root.add(skin);skin.bind(new T.Skeleton(bones));skin.frustumCulled=false;
 skin.castShadow=!ghost;skin.receiveShadow=true;
 return reduced=>{skin.geometry=reduced?coarse:geo;skin.material=reduced?fabric:mat};
}
