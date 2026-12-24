const test=require('node:test'),assert=require('node:assert/strict');
const {forecast38,frames38}=require('../public/brief');
const briefing=require('../briefing');
function group(){
 const a={id:'a',role:'survivor',hp:2,inventory:[{uid:'card',name:'Фонарь'}],position:'k1'},b={id:'b',role:'survivor',hp:1,inventory:[],position:'k2'};
 const players=[a,b],users=players.concat([{id:'k',role:'monster'},{id:'s',role:'spectator'}]);
 const g={round:1,status:'playing',matchId:'m',phase:'survivors',users:new Map(users.map(p=>[p.id,{...p,connected:true}])),players:new Map(players.map(p=>[p.id,p])),barricades:new Map()};
 const messages=[];
 function send(player,data){
   let cb,result;
   const socket={data:{},on:(name,fn)=>cb=fn};
   briefing(socket,{locate:()=>({game:g,player}),io:{to:id=>({emit:(type,value)=>messages.push([id,structuredClone(value)])})},fail:ack=>ack({ok:false}),roomIds:new Set(['k1','k2']),neighbors:{k1:['k2'],k2:['k1']}});
   cb({match:'m',round:1,...data},r=>result=r.ok);return result;
 }
 return {g,a,b,users,send,messages,rows:[{id:'a',type:'move',path:['k1','k2']},{id:'b',type:'give',path:['k2'],item:'card',to:'a'}]};
}
test('round drafts validate, sanitize and stay private',()=>{
 const {g,a,b,users,send,messages,rows}=group();
 const plan={rows:[{...rows[0],extra:'private'}]};
 assert.equal(send(a,plan),true);assert.deepEqual(messages.map(x=>x[0]),['a','b']);
 const p=messages[0][1];assert.equal(p.rows[0].extra,undefined);
 assert.equal(send(a,{reply:p.id,vote:'yes'}),false);assert.equal(send(b,{reply:p.id,vote:'yes'}),true);
 assert.equal(messages.at(-1)[1].votes.b.yes,true);
 for(const u of users.slice(2))assert.equal(send(u,plan),false);
 g.crossroads=true;assert.equal(send(a,plan),false);g.crossroads=false;
 g.round=2;assert.equal(send(a,plan),false);g.round=1;
 g.barricades.set('k1|k2',true);assert.equal(send(a,plan),false);
 assert.equal(send(a,{rows:[rows[1]]}),false);
 assert.equal(a.position,'k1');assert.equal(a.inventory.length,1);
});
test('order changes meeting feasibility and blocked routes never count as moves',()=>{
 const {a,b,rows}=group(),s={players:[a,b],barricades:[]};
 const check=r=>forecast38(s,r,()=>({}));
 b.inventory=a.inventory;
 assert.match(check(rows)[1],/одной комнате/);
 assert.match(check([...rows].reverse())[0],/Встретьтесь/);
 s.barricades.push('k1|k2');assert.match(check(rows)[0],/закрыта/);
});
test('noise, fear, repair and searches account for current public conditions',()=>{
 const {a,b}=group(),s={players:[a,b],barricades:[],radio:{},searchCardsLeft:2};
 const run=(type,path=['k1'])=>forecast38(s,[{id:a.id,type,path}],()=>({search:true,radio:true}))[0];
 assert.match(run('search'),/Возможен/);a.character='anna';assert.match(run('search'),/Без шума/);
 assert.match(run('clear-fear'),/Нет страха/);assert.match(run('repair'),/Шум/);
 assert.match(run('move',['k1','k2','k3','k4']),/Шум/);s.flare=true;assert.match(run('move',['k1','k2','k3','k4']),/Без шума/);
});
test('private movement preserves last known position until revealed in final replay',()=>{
 const r=frames38({actors:[{id:'killer',start:'z5'}],routes:[{id:'killer',route:['z5','z4'],hidden:true}],events:[{step:1},{step:1,snapshot:{hidden:false,readyExit:['a']}}]});
 assert.equal(r[0].last,'z5');assert.equal(r[0].positions.killer,'z4');assert.equal(r[1].last,'z4');assert.deepEqual(r[1].ready,['a']);
});