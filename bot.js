'use strict';
// Deliberately independent of the server. Decisions take a single seat's visible state.
const {neighbors,rooms,doors}=require('./public/manor');
const pick = arr=>arr[Math.floor(Math.random()*arr.length)];
const edge=(a,b)=>[a,b].sort().join('|');
// Paths are read-only, cached by the public set of closed doors.
const paths37=new Map();
function path(start,goal,blocked=[]) {
  const key=start+'>'+goal+':'+blocked.join(',');
  let steps=paths37.get(key);
  if(!steps){
    steps=walk37(start,goal,blocked);
    if(paths37.size>=4096)paths37.clear();
    paths37.set(key,steps);
  }
  return steps;
}
function walk37(start,goal,blocked) {
  const q=[[start]], seen=new Set([start]);
  for(const trail of q) {
    const at=trail.at(-1);
    if(at===goal) return trail;
    for(const to of neighbors[at] || []) if(!seen.has(to) && !blocked.includes(edge(at,to))) {
      seen.add(to);q.push([...trail,to]);
    }
  }
  return [];
}
function decide(v,level=2,memory={}) {
  const mine=v.players.find(p=>p.id===v.youId);
  const hunter=mine?.role==='monster';
  const team=v.players.filter(p=>p.role==='survivor' && p.hp && !p.escaped);
  const own=p=>v.controlledIds.includes(p?.id);
  if(v.phase==='skills') {
    const draft=v.drafts[0];
    if(!draft) return;
    return {type:'skill',heroId:draft.id,skill:(level===1?pick(draft.cards):draft.cards.find(c=>['guard','mechanic','lucky'].includes(c.id))||draft.cards[0]).id};
  }
  if(v.awaitingAmulet) return v.pendingAmulet?.controllerId===v.controllerId?{type:'resolve-amulet',use:true}:null;
  if(v.pendingAttack && !hunter) {
    const target=team.find(p=>p.id===v.pendingAttack.currentTargetId);
    if(!own(target)) return;
    const pool=target.inventory.filter(c=>c.defense && (c.kind!=='ammo'||target.inventory.some(i=>i.kind==='revolver')));
    const {skill,shelter,trapBonus}=v.defenseStats;
    const need=v.killerStrength-skill-shelter-trapBonus;
    const best=level===3&&pool.some(c=>c.defense>=need)?pool.filter(c=>c.defense>=need).sort((a,b)=>Number(!!b.persistent)-Number(!!a.persistent)||a.defense-b.defense)[0]:pool.sort((a,b)=>b.defense-a.defense)[0];
    return {type:'resolve-attack', defenseItemId:skill+shelter+trapBonus>=v.killerStrength?undefined:(level===1?pick(pool):best)?.uid};
  }
  if(v.phase==='plans') return v.planOwner?{type:'plan',plan:v.routes.filter(r=>r.ready).sort((a,b)=>b.progress-a.progress||Number(b.id==='rescue')-Number(a.id==='rescue'))[0]?.id||'skip'}:null;
  if(hunter) {
    if(v.pendingHandDiscard) return {type:'choose-hand-discard',cardId:[...v.hand].sort((a,b)=>b.cost-a.cost)[0].uid};
    if(v.maniacBarricades) {
      const wall=doors.find(([a,b])=>!v.barricades.includes(edge(a,b)));
      const old=v.barricadeDetails.find(w=>w.owner==='monster');
      if(wall) return {type:'level-barricade',fromId:wall[0],roomId:wall[1],relocateEdges:old?[old.edge]:[]};
    }
    if(v.phase!=='monster') return;
    if(v.pendingRevealTarget) return {type:'choose-reveal-target',targetId:pick(v.pendingRevealTarget).id};
    const at=v.killerPosition, sounds=v.noises.map(n=>n.roomId);
    const priority=id=>{
      const distance=path(at,id).length-1;
      if(level<3)return distance;
      const recentMiss=memory.checked===id&&memory.checkedRound===v.round&&!v.hadCollision;
      const cluster=mine.character==='ghost'?neighbors[id].filter(r=>sounds.includes(r)).length:0;
      const ambush=mine.character==='maniac'&&['s1','k1','z5'].includes(id);
      const density=sounds.filter(x=>x===id).length;
      const approach=mine.character==='butcher'&&distance<=1&&v.hand.some(c=>c.kind==='roar'&&c.cost<v.hand.length);
      return distance-Math.min(1.1,(density-1)*.52)-(approach?.65:0)+(recentMiss?7:0)-cluster*.55-(ambush?.75:0)-(id===at?1:0);
    };
    if(level===3){
      // A missed search rules out that location for this turn only.
      memory.swept=(memory.swept||[]).filter(c=>c.round>=v.round-1);
      if(memory.checkedRound===v.round&&!v.hadCollision&&!memory.swept.some(c=>c.id===memory.checked&&c.round===v.round))
        memory.swept.push({id:memory.checked,round:v.round});
      for(let j=sounds.length-1;j>=0;j--)if(memory.swept.some(c=>c.round===v.round&&c.id===sounds[j]))sounds.splice(j,1);
    }
    const nearest=sounds.sort((a,b)=>priority(a)-priority(b))[0];
    // Only public clues that the hunter actually saw, with a short decay.
    memory.clues=(memory.clues||[]).filter(c=>v.round-c.round<4);
    for(const id of sounds)if(!memory.clues.some(c=>c.id===id&&c.round===v.round))memory.clues.push({id,round:v.round});
    if(v.hadCollision)memory.lastFight={at,round:v.round};
    const style=mine.character;
    const intercept=v.keysFound>=4?['k1','z5']:['s1','k2','z4','s4'];
    const repeats=memory.clues.filter(c=>sounds.includes(c.id)&&c.round<v.round&&v.round-c.round<=2);
    if(repeats.length)memory.ambush={id:repeats.at(-1).id,until:v.round+2};
    // Project the last two turns of audible clues one step toward plausible objectives.
    const likely=new Map();
    if(level===3)for(const clue of memory.clues){
      const age=v.round-clue.round;
      if(age<1||age>2)continue;
      for(const end of intercept){
        const route=path(clue.id,end,v.barricades);
        const id=route[Math.min(age,route.length-1)];
        if(!id)continue;
        const chance=style==='ghost'?1.1:style==='maniac'&&end==='k1'?2.4:.85;
        likely.set(id,(likely.get(id)||0)+chance/age);
      }
    }
    const predicted=rooms.map(r=>{
      const score=memory.clues.reduce((n,c)=>n+(c.id===r.id?3:neighbors[c.id].includes(r.id)?1:0)/(1+v.round-c.round),0);
      const nearFight=memory.lastFight&&v.round-memory.lastFight.round<3&&neighbors[memory.lastFight.at].includes(r.id);
      const sweep=level===3&&memory.swept.find(c=>c.id===r.id);
      const exits=v.keysFound>=4?['k1','z5']:['s1'];
      const junction=level===3&&memory.clues.some(c=>c.round===v.round-1&&exits.some(end=>path(c.id,end)[1]===r.id));
      const weight=(junction?1.65:0)-(sweep?sweep.round===v.round?9:1.75:0)+(nearFight?2:0)+(r.id==='s1'&&!v.radio.complete?2:0)+(v.keysFound>=4&&r.id==='k1'?5:0);
      return {id:r.id,score:score+weight+(likely.get(r.id)||0)+(memory.ambush?.until>=v.round&&neighbors[memory.ambush.id].includes(r.id)&&intercept.includes(r.id)?5:0)+
        (style==='ghost'?neighbors[r.id].filter(i=>sounds.includes(i)).length*1.6:
         style==='maniac'&&intercept.includes(r.id)?2.4:style==='butcher'&&sounds.includes(r.id)?3:0)+Math.random()*.6-path(at,r.id).length*.18};
    }).sort((a,b)=>b.score-a.score)[0].id;
    // Sweep adjacent rooms after a fruitless search and rotate watches.
    const empty=memory.checked===at&&memory.checkedRound>=v.round-1&&!v.hadCollision;
    const patrol=!(level===3&&memory.ambush?.until>=v.round)&&!nearest&&(empty||v.round%4===0);
    const goal=level>1&&style==='maniac'&&v.keysFound>=4&&!empty?'k1':patrol?pick(neighbors[at]):level>1&&nearest||(level===3?predicted:pick(['k2','s4','z4','k1','s1']));
    const step=path(at,goal)[1] || pick(neighbors[at]);
    const reserve=k=>(level===3&&(style==='ghost'&&k.kind==='vanish'||style==='maniac'&&k.kind==='block'&&v.keysFound>=3||style==='butcher'&&k.kind==='roar'&&sounds.includes(at))?2:0)+(level===3&&k.type==='planning'&&k.cost+2<=v.hand.length?1.25:0)+Number(['roar','pursuit','stalk'].includes(k.kind))+(level===3&&nearest&&['pursuit','roar'].includes(k.kind)?2:0);
    const play=(c,to)=>({type:'play-card',cardId:c.uid,roomId:to,paymentIds:v.hand.filter(k=>k!==c).sort((a,b)=>reserve(a)-reserve(b)).slice(0,c.cost).map(k=>k.uid)});
    if(v.wildRepeatAvailable) return {type:'wild-repeat',roomId:step};
    if(!v.killerActions || v.powerPlayed) {
      if(level>1&&style==='maniac'&&!v.hadCollision&&v.barricadeSupply.monster){
        const block=v.hand.find(c=>c.kind==='block');
        const exit=neighbors[at].find(id=>intercept.includes(id)&&doors.some(d=>d.includes(at)&&d.includes(id))&&!v.barricades.includes(edge(at,id)));
        if(block&&exit)return play(block,exit);
      }
      const hide=v.hand.find(c=>['vanish','stalk','fatal','threat'].includes(c.kind) && c.cost<v.hand.length);
      if(level>1 && hide && !v.hadCollision) return play(hide,path(at,style==='ghost'?predicted:goal)[2] || (style==='ghost'&&predicted===at?at:step));
      return {type:'end-turn'};
    }
    if(level>1&&at===goal&&nearest&&!empty&&v.killerActions===1){
      memory.checked=at;memory.checkedRound=v.round;return {type:'search'};
    }
    if(level>1 && v.killerActions===2) {
      const usable=v.hand.filter(c=>c.cost<v.hand.length);
      if(style==='butcher'&&level===3&&v.barricades.includes(edge(at,step))){
        const charge=usable.find(c=>c.kind==='pursuit');
        if(charge)return play(charge,step);
      }
      const saw=usable.find(c=>c.kind==='roar');
      if(saw && (at===goal || step===goal)) return play(saw,goal);
      const pursuit=usable.find(c=>c.kind==='pursuit');
      if(pursuit && goal!==at) return play(pursuit,step);
      const scream=usable.find(c=>c.kind==='scream');
      if(scream && level===3) return play(scream);
    }
    const search=level===1 ? Math.random()<.42 : at===goal || v.killerActions===1 && (level===2 || !nearest);
    if(search&&(!empty||nearest===at&&memory.checkedRound!==v.round)){memory.checked=at;memory.checkedRound=v.round;return {type:'search'};}
    return {type:'move',roomId:step};
  }
  if(!mine || v.maniacBarricades) return;
  if(v.phase==='equipment-target'){
    const need=h=>level<3?-h.inventory.length:
      (h.inventory.length<h.maxSlots?5:0)+(h.hp===1?2:0)+
      (h.inventory.some(c=>c.kind==='revolver')&&!h.inventory.some(c=>c.kind==='ammo')?1:0)-h.inventory.length;
    return {type:'choose-equipment-target',targetId:team.slice().sort((a,b)=>need(b)-need(a))[0].id};
  }
  const recipient24=v.phase==='equipment'?team.find(p=>p.id===v.equipmentTargetId):mine;
  const gear24=recipient24?.inventory||[];
  const combo=c=>{
    if(level<3)return 0;
    const pair={ammo:'revolver',revolver:'ammo'}[c.kind];
    if(pair&&gear24.some(i=>i.kind===pair))return 9;
    if(c.kind==='map'&&!v.crossroads&&!team.some(q=>q.inventory.some(i=>i.kind==='map'&&i.uid!==c.uid)))return 9;
    if(pair&&!v.crossroads&&team.some(q=>q!==recipient24&&q.position===recipient24.position&&q.inventory.some(i=>i.kind===pair)))return 4;
    if(c.kind==='toolbox')return v.radio.complete?-8:recipient24?.character==='johnson'?4:0;
    if(c.kind==='herb'&&recipient24?.hp===1)return 7;
    if(c.kind==='map'&&v.keysFound>=4&&!gear24.some(i=>i.kind==='map'&&i!==c))return 7;
    return 0;
  };
  const worth=c=>combo(c)+({key:100,toolbox:9,sword:8,amulet:7,map:level>1&&v.keysFound>=3?10:6,herb:6,bandage:6,ammo:5,revolver:5,axe:4,shortSword:4,fertilizer:4,sedative:3}[c.kind]||1);
  if(v.phase==='equipment' || v.pendingSearch) {
    const recipient=v.phase==='equipment'?team.find(p=>p.id===v.equipmentTargetId):mine;
    if(!own(recipient)) return;
    const cards=v.pendingSearch?[v.pendingSearch]:v.supplyChoices;
    const chosen=level===1?pick(cards):[...cards].sort((a,b)=>worth(b)-worth(a))[0];
    if(!chosen) return;
    const bag=recipient.inventory, worst=[...bag].sort((a,b)=>worth(a)-worth(b))[0];
    const keep=chosen.kind==='key'||bag.length<recipient.maxSlots||worth(worst)<worth(chosen);
    const drop=bag.length>=recipient.maxSlots?bag.indexOf(worst):undefined;
    return v.pendingSearch?{type:'resolve-search',keep,drop}:{type:'choose-supply',choice:keep?cards.indexOf(chosen):-1,drop};
  }
  const eligible=team.filter(p=>own(p) && (v.phase==='escape'?p.escapeAvailable:!p.freeDone));
  const p=eligible.find(h=>h.id===v.youId)||eligible[0];
  if(!p) return;
  if(p!==mine) return {type:'select-hero',heroId:p.id};
  const at=p.position, open=neighbors[at].filter(id=>!v.barricades.includes(edge(at,id)));
  if(v.phase==='escape'){
    if(!open.length)return {type:'skip-escape'};
    const score=id=>neighbors[id].filter(to=>to!==at&&!v.barricades.includes(edge(id,to))).length+
      (v.keysFound>=v.keysRequired&&id==='k1'?8:id==='s1'&&!v.radio.complete?2:0);
    return {type:'escape',roomId:level===3?[...open].sort((a,b)=>score(b)-score(a))[0]:pick(open)};
  }
  if(v.phase!=='survivors') return;
  const has=k=>p.inventory.find(c=>c.kind===k);
  const use=k=>({type:'use-item',itemId:has(k).uid});
  if(p.fear && has('sedative')) return use('sedative');
  if(level>1&&!v.crossroads){
    const peers=team.filter(h=>h!==p&&h.position===at);
    const ownsKind=(h,k)=>h.inventory.some(c=>c.kind===k);
    const wounded=peers.find(h=>h.hp===1);
    if(!p.acted&&p.character==='marco'&&has('bandage')&&wounded)return {...use('bandage'),targetId:wounded.id};
    if(level===3&&p.hp===2){
      const spare=p.inventory.filter(c=>c.defense&&c.kind!=='ammo').sort((a,b)=>a.defense-b.defense);
      const exposed=peers.find(h=>h.hp===1&&h.inventory.length<h.maxSlots&&!h.inventory.some(c=>c.defense));
      if(spare.length>1&&exposed)return {type:'exchange',itemId:spare[0].uid,targetId:exposed.id};
    }
    for(const c of p.inventory){
      const target=peers.find(h=>h.inventory.length<h.maxSlots&&!ownsKind(h,c.kind)&&(
        c.kind==='lantern'&&h.character==='sofia'||
        c.kind==='sedative'&&h.fear>0||
        c.kind==='toolbox'&&h.character==='johnson'||
        c.kind==='ammo'&&ownsKind(h,'revolver')&&!has('revolver')||
        c.kind==='revolver'&&ownsKind(h,'ammo')&&!has('ammo')||
        c.kind==='herb'&&h.hp===1&&p.hp===2||
        c.kind==='bandage'&&h.character==='marco'));
      if(target)return {type:'exchange',itemId:c.uid,targetId:target.id};
    }
  }
  if(p.acted) return {type:'finish-free'};
  if(p.hp===1 && has('herb')) return use('herb');
  if(p.hp===1 && has('bandage') && p.character==='marco') return use('bandage');
  const safe=v.killerPosition!==at, ready=v.keysFound>=v.keysRequired;
  if(!ready && safe && at==='s1' && !v.radio.complete && !v.radio.repairedThisRound)
    return has('toolbox')?use('toolbox'):{type:'repair'};
  if(p.fear>=2 && safe && level>1 && !ready) return {type:'clear-fear'};
  const plan=level>1&&!v.reward&&v.routes?.find(r=>r.id==='rescue');
  const mapHeld=team.some(h=>h.inventory.some(c=>c.kind==='map'));
  // Compare slowest arrival first, including next round and a free lantern passage.
  const arrival=(h,id)=>{
    const turns=pos=>Math.ceil(((path(pos,id,v.barricades).length||41)-1)/(h.character==='william'?3:2));
    const gate=require('./public/manor').passageExits[h.position]?.[0];
    const lamp=h.inventory.some(c=>c.kind==='lantern');
    const via=gate&&(lamp||h.character==='sofia')?turns(gate)+(lamp&&h.character==='sofia'?0:1):Infinity;
    return Math.min(turns(h.position),via);
  };
  const distanceTo=id=>level===3&&ready?Math.max(...team.map(h=>arrival(h,id)))*10+team.reduce((n,h)=>n+arrival(h,id),0)+(id===v.killerPosition?7:0):team.reduce((d,h)=>d+(path(h.position,id,v.barricades).length||20),0);
  const garden=v.crossroads?has('map')&&(path(at,'z5',v.barricades).length||20)<(path(at,'k1',v.barricades).length||20):
    mapHeld&&distanceTo('z5')<distanceTo('k1');
  const exit=level>1&&garden?'z5':'k1';
  const assignment=v.tasks?.[p.id]?.path.at(-1);
  const patient=level===3&&!ready&&!v.crossroads&&p.character==='marco'&&has('bandage')&&team.find(h=>h!==p&&h.hp===1&&h.position!==at&&[2,3].includes(path(at,h.position,v.barricades).length));
  if(level===3&&ready&&at===exit&&safe&&p.character!=='william'&&!p.fear){
    const wall=neighbors[at].find(id=>v.barricades.includes(edge(at,id)));
    if(wall)return {type:'unbarricade',roomId:wall};
  }
  const engineer=level===3&&!v.crossroads?[...team].sort((a,b)=>{
    const score=h=>(path(h.position,'s1',v.barricades).length||30)-(h.inventory.some(i=>i.kind==='toolbox')?5:0)-(h.skill?.startsWith('Механик')?1.5:0)-(h.character==='johnson'?.7:0)+(h.hp===1?1:0);
    return score(a)-score(b);
  })[0]:team[0];
  const urgent=level===3&&!v.crossroads&&!ready&&!v.radio.complete;
  const exposed=urgent&&p.hp===1&&p.character!=='anna'&&!v.flare&&v.killerPosition&&neighbors[at].includes(v.killerPosition);
  const closeRepair=urgent&&v.radio.progress>=3&&arrival(engineer,'s1')<=1;
  const closeKeys=urgent&&!closeRepair&&v.keysFound===4&&v.searchCardsLeft&&v.radio.progress<3;
  const focus39=!ready&&!v.radio.complete&&(closeRepair&&p===engineer?'radio':closeKeys&&!exposed?'keys':v.priority39);
  const keys39=focus39==='keys'&&v.searchCardsLeft;
  const waypoint=assignment||patient?.position||(plan&&p===team.at(-1)&&team.length>1&&!ready?plan.locations[plan.progress]:null);
  const search=rooms.find(r=>r.id===at).search && v.searchCardsLeft && safe&&!exposed;
  if(keys39&&search)return {type:'search'};
  if(!focus39 && (!waypoint||waypoint===at) && search && !ready && !v.radio.complete && (v.crossroads || !has('toolbox') && p!==engineer)) return {type:'search'};
  const runner=p===engineer || has('toolbox') || v.crossroads || !v.searchCardsLeft;
  const safeSearch=level===3&&!v.crossroads&&!runner&&!ready&&!v.radio.complete&&rooms.filter(r=>r.search&&r.id!==v.killerPosition&&(!exposed||r.id!==at))
    .map(r=>({id:r.id,score:(path(at,r.id,v.barricades).length||40)+(v.killerPosition&&neighbors[r.id].includes(v.killerPosition)&&p.character!=='anna'?(p.hp===1?4:1):0)+
      team.filter(h=>h!==p&&(h.position===r.id||v.tasks?.[h.id]?.path.at(-1)===r.id)).length*3}))
    .sort((a,b)=>a.score-b.score)[0]?.id;
  const lastGear=level===3&&ready&&p===engineer&&!v.radio.complete&&v.radio.progress===4&&
    at!==exit&&arrival(p,'s1')===0&&team.some(h=>arrival(h,exit)>1)&&safe&&!v.radio.repairedThisRound;
  if(lastGear&&at==='s1')return {type:'repair'};
  const goal=(keys39?(safeSearch||['k2','z4','s4'][team.indexOf(p)]):focus39?'s1':null)||(ready&&level===3?exit:null)||waypoint||safeSearch||(ready?exit:v.radio.complete?['z2','s4','k2'][team.indexOf(p)]:runner?'s1':team.indexOf(p)===1?'k2':'z4');
  if(at===goal && safe && ready && p.character==='william') return {type:'move',roomId:at};
  if(at===goal && safe && p.fear) return {type:'clear-fear'};
  if(at===goal && search) return {type:'search'};
  if(level>1&&goal!==at&&(p.character==='sofia'||has('lantern'))){
    const portal=require('./public/manor').passageExits[at]?.[0];
    const via=portal&&path(portal,goal,v.barricades);
    const walk=path(at,goal,v.barricades);
    if(via?.length&&(!walk.length||via.length+1<walk.length))return {type:'secret-step',roomId:portal};
  }
  const avoid=level===3&&v.killerPosition&&v.killerPosition!==goal&&at!==v.killerPosition?
    neighbors[v.killerPosition].map(n=>edge(n,v.killerPosition)):[];
  let route=path(at,goal,[...v.barricades,...avoid]);
  if(!route.length&&avoid.length)route=path(at,goal,v.barricades);
  if(!route.length) {
    const to=path(at,goal)[1];
    if(to && !open.includes(to)) return {type:'unbarricade',roomId:to};
  }
  if(!open.length) return {type:'unbarricade',roomId:neighbors[at][0]};
  let to=route[Math.min(route.length-1,p.character==='william'?3:2)];
  if(level===3&&p.character==='william'&&route.length===4&&!v.flare&&!ready&&!patient&&goal!=='s1')to=route[2];
  if(level===1 && Math.random()<.45 || !to || to===at || level===3 && to===v.killerPosition)
    to=pick(open.filter(id=>id!==v.killerPosition))||open[0];
  return {type:'move',roomId:to};
}
module.exports={decide};
