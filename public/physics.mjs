// Physics affects the presentation only. The server has already rolled 0, 1 or 2.
import {World,Body,Box,Vec3} from '/vendor/cannon.js';
const axes=[[0,0,1],[0,0,-1],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0]].map(v=>new Vec3(...v));
const rotations=['','rotateY(180deg)','rotateY(90deg)','rotateY(-90deg)','rotateX(-90deg)','rotateX(90deg)'];
function simulate(n){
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
    b.angularVelocity.set(6+i*1.1,-8+Math.random()*5,3);
    b.velocity.set((n-1-2*i)*.77,i%2?-1.5:1.5,1.2);
    b.angularDamping=.38;
    return {b,frames:[]};
  });
  for(let i=0;i<330;i++){
    world.step(1/120);
    if(i%3===0)for(const d of dice)d.frames.push([d.b.position.clone(),d.b.quaternion.clone()]);
  }
  return dice;
}
window.throwDice=(slot,values,ms)=>{
  if(!slot||!values.length||document.body.matches('.economy,.still-manor')||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const tray=document.createElement('span');
  tray.className='dice-tray';tray.setAttribute('aria-hidden','true');
  slot.prepend(tray);
  const px=Math.max(14,Math.min(28,(slot.clientWidth-48)/(values.length*1.6+1.5)));
  tray.style.setProperty('--edge',px+'px');
  const dice=simulate(values.length);
  const cubes=dice.map(({b},i)=>{
    // Assign the server face to the upper side after the simulated throw.
    const facing=axes.map(a=>b.quaternion.vmult(a).z);
    const top=facing.indexOf(Math.max(...facing));
    const cube=document.createElement('span');cube.className='physical-die';
    rotations.forEach((angle,j)=>{
      const side=document.createElement('span');
      side.style.transform=angle+' translateZ('+px*.5+'px)';
      side.textContent=(values[i]+j-top+6)%3;
      cube.append(side);
    });
    tray.append(cube);return cube;
  });
  const start=performance.now(),duration=ms*.62;
  slot.classList.add('rolling');
  function tick(now){
    if(!slot.isConnected||slot.closest('[hidden]'))return;
    const t=Math.max(0,Math.min(1,(now-start)/duration));
    dice.forEach(({frames},i)=>{
      const [p,q]=frames[Math.round(t*(frames.length-1))];
      const [axis,angle]=q.clone().toAxisAngle();
      cubes[i].style.transform='translate3d('+p.x*px+'px,'+p.y*px+'px,'+(p.z-.5)*px+'px) rotate3d('+axis.x+','+axis.y+','+axis.z+','+angle+'rad)';
    });
    if(t<1)requestAnimationFrame(tick);
    else setTimeout(()=>{slot.classList.remove('rolling');tray.remove();},ms*.11);
  }
  tick(start);
};
