'use strict';
// Deliberately independent of the server. Decisions take a single seat's visible state.
const {neighbors,rooms,doors}=require('./public/manor');
const pick = arr=>arr[Math.floor(Math.random()*arr.length)];
const edge=(a,b)=>[a,b].sort().join('|');
function path(start,goal,blocked=[]) {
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
function decide(v,level=2) {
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
    const best=pool.sort((a,b)=>b.defense-a.defense)[0];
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
    const nearest=sounds.sort((a,b)=>path(at,a).length-path(at,b).length)[0];
    const goal=level>1 && nearest || (level===3 && v.round%3!==0?'s1':pick(['k2','s4','z4','k1','s1']));
    const step=path(at,goal)[1] || pick(neighbors[at]);
    const play=(c,to)=>({type:'play-card',cardId:c.uid,roomId:to,paymentIds:v.hand.filter(k=>k!==c).slice(0,c.cost).map(k=>k.uid)});
    if(v.wildRepeatAvailable) return {type:'wild-repeat',roomId:step};
    if(!v.killerActions || v.powerPlayed) {
      const hide=v.hand.find(c=>['vanish','stalk','fatal','threat'].includes(c.kind) && c.cost<v.hand.length);
      if(level>1 && hide && !v.hadCollision) return play(hide,path(at,goal)[2] || step);
      return {type:'end-turn'};
    }
    if(level>1 && v.killerActions===2) {
      const usable=v.hand.filter(c=>c.cost<v.hand.length);
      const saw=usable.find(c=>c.kind==='roar');
      if(saw && (at===goal || step===goal)) return play(saw,goal);
      const pursuit=usable.find(c=>c.kind==='pursuit');
      if(pursuit && goal!==at) return play(pursuit,step);
      const scream=usable.find(c=>c.kind==='scream');
      if(scream && level===3) return play(scream);
    }
    const search=level===1 ? Math.random()<.42 : at===goal || v.killerActions===1 && (level===2 || !nearest);
    return search?{type:'search'}:{type:'move',roomId:step};
  }
  if(!mine || v.maniacBarricades) return;
  if(v.phase==='equipment-target') return {type:'choose-equipment-target',targetId:team.slice().sort((a,b)=>a.inventory.length-b.inventory.length)[0].id};
  const worth=c=>({key:100,toolbox:9,sword:8,amulet:7,map:6,herb:6,bandage:6,ammo:5,revolver:5,axe:4,shortSword:4,fertilizer:4,sedative:3}[c.kind]||1);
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
  if(v.phase==='escape') return open.length?{type:'escape',roomId:pick(open)}:{type:'skip-escape'};
  if(v.phase!=='survivors') return;
  const has=k=>p.inventory.find(c=>c.kind===k);
  const use=k=>({type:'use-item',itemId:has(k).uid});
  if(p.fear && has('sedative')) return use('sedative');
  if(p.acted) return {type:'finish-free'};
  if(p.hp===1 && has('herb')) return use('herb');
  if(p.hp===1 && has('bandage') && p.character==='marco') return use('bandage');
  const safe=v.killerPosition!==at, ready=v.keysFound>=v.keysRequired;
  if(!ready && safe && at==='s1' && !v.radio.complete && !v.radio.repairedThisRound)
    return has('toolbox')?use('toolbox'):{type:'repair'};
  if(p.fear>=2 && safe && level>1 && !ready) return {type:'clear-fear'};
  const plan=level>1&&!v.reward&&v.routes?.find(r=>r.id==='rescue');
  const waypoint=plan&&p===team.at(-1)&&team.length>1&&!ready?plan.locations[plan.progress]:null;
  const search=rooms.find(r=>r.id===at).search && v.searchCardsLeft && safe;
  if((!waypoint||waypoint===at) && search && !ready && !v.radio.complete && (v.crossroads || !has('toolbox') && p!==team[0])) return {type:'search'};
  const runner=p===team[0] || has('toolbox') || v.crossroads || !v.searchCardsLeft;
  const goal=waypoint||(ready?'k1':v.radio.complete?['z2','s4','k2'][team.indexOf(p)]:runner?'s1':team.indexOf(p)===1?'k2':'z4');
  if(at===goal && safe && ready && p.character==='william') return {type:'move',roomId:at};
  if(at===goal && safe && p.fear) return {type:'clear-fear'};
  if(at===goal && search) return {type:'search'};
  const route=path(at,goal,v.barricades);
  if(!route.length) {
    const to=path(at,goal)[1];
    if(to && !open.includes(to)) return {type:'unbarricade',roomId:to};
  }
  if(!open.length) return {type:'unbarricade',roomId:neighbors[at][0]};
  let to=route[Math.min(route.length-1,p.character==='william'?3:2)];
  if(level===1 && Math.random()<.45 || !to || to===at || level===3 && to===v.killerPosition)
    to=pick(open.filter(id=>id!==v.killerPosition))||open[0];
  return {type:'move',roomId:to};
}
module.exports={decide};
