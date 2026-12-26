// Physics affects the presentation only. The server has already rolled 0, 1 or 2.
import {World,Body,Box,Vec3} from '/vendor/cannon.js';
const axes=[[0,0,1],[0,0,-1],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0]].map(v=>new Vec3(...v));
const rotations=['','rotateY(180deg)','rotateY(90deg)','rotateY(-90deg)','rotateX(-90deg)','rotateX(90deg)'];
function simulate(n,push){
  const world=new World({gravity:new Vec3(0,0,-22)});
  world.defaultContactMaterial.restitution=.38;
  world.defaultContactMaterial.friction=.58;
  world.solver.iterations=12;
  function box(size,pos,mass=0){
    const b=new Body({mass,shape:new Box(new Vec3(...size)),position:new Vec3(...pos)});
    world.addBody(b);return b;
  }
  const width=n*.78+.6;
  box([width+2,5,.25],[0,0,-.25]);
  for(const sign of [-1,1]){
    box([.2,5,6],[sign*(width+.2),0,3]);
    box([width+2,.2,6],[0,sign*1.35,3]);
  }
  const dice=Array.from({length:n},(_,i)=>{
    const b=box([.48,.48,.48],[(i-(n-1)/2)*1.48,i%2?.56:-.56,2+i*.55],1);
    b.angularVelocity.set(6+i*1.1+push.y,-8+Math.random()*5+push.x,3+push.x);
    b.velocity.set((n-1-2*i)*.77+push.x,(i%2?-1.5:1.5)+push.y,1.2+Math.hypot(push.x,push.y)*.3);
    const impacts=[];
    b.addEventListener('collide',e=>{
      if(Math.abs(e.contact.getImpactVelocityAlongNormal())>1.3&&world.time-(impacts.at(-1)??-1)>.09)impacts.push(world.time);
    });
    b.angularDamping=.38;
    return {b,frames:[],impacts};
  });
  for(let i=0;i<330;i++){
    world.step(1/120);
    if(i%3===0)for(const d of dice)d.frames.push([d.b.position.clone(),d.b.quaternion.clone()]);
  }
  return dice;
}
window.throwDice=(slot,values,ms,hit)=>{
  if(!slot||!values.length||document.body.matches('.economy,.still-manor')||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const tray=document.createElement('span');
  tray.className='dice-tray';tray.setAttribute('aria-hidden','true');
  slot.prepend(tray);
  const px=Math.max(14,Math.min(28,(slot.clientWidth-48)/(values.length*1.6+1.5)));
  tray.style.setProperty('--edge',px+'px');
  let dice=simulate(values.length,{x:0,y:0});
  const cubes=dice.map(({b},i)=>{
    // Assign the server face to the upper side after the simulated throw.
    const facing=axes.map(a=>b.quaternion.vmult(a).z);
    const top=facing.indexOf(Math.max(...facing));
    const cube=document.createElement('span');cube.className='physical-die';cube.dataset.result=values[i];
    rotations.forEach((angle,j)=>{
      const side=document.createElement('span');
      side.style.transform=angle+' translateZ('+px*.5+'px)';
      side.textContent=(values[i]+j-top+6)%3;
      cube.append(side);
    });
    tray.append(cube);return cube;
  });
  const clock=slot.closest('#scene')?.clock44||((n)=>n);
  const begin=clock(performance.now()),wait=ms*.25;
  let start=begin+wait,duration=ms*.42,grab,launched=false;
  slot.classList.add('await-throw');
  slot.onpointerdown=e=>{
    if(launched)return;
    grab=[e.clientX,e.clientY];slot.setPointerCapture(e.pointerId);
  };
  slot.onpointerup=e=>{
    if(!grab||launched||clock(performance.now())>=start)return;
    const clamp=n=>Math.min(4,Math.max(-4,n/20));
    dice=simulate(values.length,{x:clamp(e.clientX-grab[0]),y:clamp(e.clientY-grab[1])});
    dice.forEach(({b},i)=>{
      const facing=axes.map(a=>b.quaternion.vmult(a).z);
      const top=facing.indexOf(Math.max(...facing));
      [...cubes[i].children].forEach((face,j)=>face.textContent=(values[i]+j-top+6)%3);
    });
    start=clock(performance.now());duration=ms*.65-(start-begin);slot.dataset.swipe='yes';
  };
  slot.onpointercancel=()=>grab=null;
  slot.classList.add('rolling');
  function tick(now){
    now=clock(now);
    if(!slot.isConnected||slot.closest('[hidden]'))return;
    // Ease the last tumbles without changing the result or scene clock.
    const u=Math.max(0,Math.min(1,(now-start)/duration));
    const t=u*(1.55-.55*u);
    if(!launched&&t>0){slot.classList.remove('await-throw');launched=true;slot.onpointerup=slot.onpointerdown=null}
    dice.forEach(({frames,impacts},i)=>{
      if(impacts.length&&impacts[0]<=t*2.75){hit?.(i);impacts.shift()}
      const pos=t*(frames.length-1),j=Math.floor(pos),[a,r]=frames[j],[b,s]=frames[Math.min(j+1,frames.length-1)];
      const p=a.clone(),q=r.clone();
      a.lerp(b,pos-j,p);r.slerp(s,pos-j,q);
      cubes[i].style.boxShadow='0 '+Math.max(1,p.z*2)+'px '+Math.min(9,p.z*2)+'px #16090799';
      const [axis,angle]=q.clone().toAxisAngle();
      cubes[i].style.transform='translate3d('+p.x*px+'px,'+p.y*px+'px,'+(p.z-.5)*px+'px) rotate3d('+axis.x+','+axis.y+','+axis.z+','+angle+'rad)';
    });
    if(t<1)requestAnimationFrame(tick);
    else setTimeout(()=>{slot.classList.remove('rolling');tray.remove();},ms*.11);
  }
  tick(begin);
};
