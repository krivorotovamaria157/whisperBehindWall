// Short procedural effects. All sources, including ambience, share one mute bus.
window.WhisperSound = (() => {
  'use strict';
  let enabled = localStorage.getItem('whisper-sound') !== 'off';
  let context, master, noise;
  const surfaces34=new Map();
  // Share the two diffuse stereo tails across all voices on the effects bus.
  const spaces52=new Map();
  function reflections52(amp,room,walls,steps,level){
    if(!context.createConvolver||!context.createBuffer||!level||level<.04||document.body.matches('.economy'))return;
    const hall=['k1','k2','s2','z4'].includes(room),span=hall?.86:.39;
    if(!spaces52.has(span)){
      const node=context.createConvolver();
      const impulse=context.createBuffer(2,Math.floor(context.sampleRate*span),context.sampleRate);
      for(let channel=0;channel<2;channel++){
        const data=impulse.getChannelData(channel);
        let sample=0;
        for(let i=Math.floor((.032+channel*.007)*context.sampleRate);i<data.length;i++){
          sample=sample*.66+(.5-Math.random())*.34;
          data[i]=sample*Math.pow(1-i/data.length,3);
        }
      }
      node.buffer=impulse;node.connect(effectsLevel);spaces52.set(span,node);
    }
    const send=context.createGain();
    const absorption={k1:.99,k2:.88,k3:.67,k4:.46,k5:.53,s1:.48,s2:1.04,s3:.75,s4:.51,s5:.59,z4:.81};
    send.gain.value=level*(absorption[room]??.63)/(1+walls*.62+steps*.12);
    amp.connect(send).connect(spaces52.get(span));
  }
  const voices = new Set();

  let musicEnabled = localStorage.getItem('whisper-music') !== 'off';
  // Keep the existing mix at 70%, leaving room to increase it.
  const defaultVolume = 70;
  const savedVolume = Number(localStorage.getItem('whisper-music-volume') ?? defaultVolume);
  let volume = Number.isFinite(savedVolume) ? Math.min(100, Math.max(0, savedVolume)) : defaultVolume;
  let musicLevel, effectsLevel, tensionBus, color41, trim41, phase41='menu';
  function mix41(key){
    phase41=key;
    if(!color41)return;
    const [cut,gain]=({menu:[18000,1],roam:[8800,.94],unknown:[3100,1.02],danger:[6700,1.07],duel:[5300,.74],key:[12600,1.05],escape:[16600,1.1],death:[1350,.72],leave:[6500,.85]})[key]||[14500,.89];
    color41.frequency.setTargetAtTime(cut,context.currentTime,.7);
    trim41.gain.setTargetAtTime(gain,context.currentTime,.45);
  }
  let dynamics36,focusLevel=1;
  function focus36(level){
    focusLevel=level;
    if(dynamics36)dynamics36.gain.setTargetAtTime(level,context.currentTime,level<.55?.09:.72);
  }
  function combatMix(active){
    if(tensionBus&&context)tensionBus.gain.setTargetAtTime(active?.31:1,context.currentTime,active?.09:.74);
  }
  const savedEffects = Number(localStorage.getItem('whisper-effects-volume') ?? 100);
  let effectsVolume = Number.isFinite(savedEffects) ? Math.min(100, Math.max(0, savedEffects)) : 100;
  function setEffectsVolume(value) {
    if (!Number.isFinite(value)) return;
    effectsVolume = Math.min(100, Math.max(0, value));
    if (effectsLevel) effectsLevel.gain.setTargetAtTime(effectsVolume / 100, context.currentTime, .015);
    localStorage.setItem('whisper-effects-volume', String(effectsVolume));
  }
  function setVolume(value) {
    if (!Number.isFinite(value)) return;
    volume = Math.min(100, Math.max(0, value));
    if (musicLevel) musicLevel.gain.setTargetAtTime(volume / defaultVolume, context.currentTime, .02);
    localStorage.setItem('whisper-music-volume', String(volume));
  }

  let inGame = false, music, duck, timer, nextBar, bar, recoverAt = 0;

  // Eight slow bars in D minor, with a lowered second and a suspended ending.
  // [bass, inner voice, distant bells]. No percussion or sharp attacks.
  const menuScore = [
    [38, 57, 74, 69], [38, 58, 65], [34, 53, 70, 69], [31, 50],
    [38, 55, 67, 65], [39, 58, 63], [33, 52, 64, 62], [33, 55]
  ];
  const gameScore = [
    [38, 45], [38, 53, 63], [34, 50], [36, 55],
    [38, 45, 62], [31, 46], [33, 52], [33, 50, 58]
  ];

  // A slow upper line keeps the harmony audible on speakers with little bass.
  const menuChoir = [65, 64, 62, 58, 60, 63, 61, 62];
  const gameChoir = [62, 63, 62, 60, 57, 58, 61, 57];

  function note(bus, at, midi, level, attack, length, cents = 0) {
    const source = context.createOscillator();
    source.frequency.value = 440 * 2 ** ((midi - 69 + cents / 100) / 12);
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0, at);
    envelope.gain.linearRampToValueAtTime(level, at + attack);
    if (attack > 1) envelope.gain.linearRampToValueAtTime(level * .7, at + length * .56);
    envelope.gain.exponentialRampToValueAtTime(.00001, at + length);
    source.connect(envelope).connect(bus);
    source.start(at);
    source.stop(at + length);
  }

  let pulse=false;
  let hunter, hunting, tension=0, layer, nextBeat=0;
  function setTension(value) {
    if(tension===value)return;
    tension=value;nextBeat=0;
    if(layer){
      const previous=layer;
      previous.gain.setTargetAtTime(0,context.currentTime,.12);
      setTimeout(()=>previous.disconnect(),1000);layer=null;
    }
    if(music)scoreBeat();
  }
  let mood='',motifAt=0,phraseIndex=0;
  function setMood(next){
    if(mood===next)return;
    mood=next;motifAt=0;phraseIndex=0;
  }
  function motif(){
    if(!music||!inGame||!mood||!document.body.classList.contains('score'))return;
    const now=context.currentTime;
    if(now<motifAt)return;
    const [pace,notes,attack]={
      explore:[3.8,[57,52,53,48],.04],search:[1.25,[65,64,59,57],.016],
      chase:[.57,[38,39,45,38],.18],fear:[1.15,[37,36,37,35],.09],
      key:[.85,[45,52,53,57],.04],exit:[1.38,[50,57,62,65],.27]
    }[mood];
    const pitch=notes[phraseIndex++%notes.length];
    note(music,now+.03,pitch,.009,attack,Math.min(2.4,pace*1.6));
    if(mood==='fear')note(music,now+.23,pitch-1,.008,.036,.25);
    if(mood==='chase'||mood==='exit')note(music,now+.14,pitch+7,.006,.22,1.3);
    motifAt=now+pace;
  }
  function scoreBeat(){
    if(!inGame||!tension||!music||!document.body.classList.contains('score'))return;
    if(!layer){layer=context.createGain();layer.connect(music);}
    const now=context.currentTime;
    if(nextBeat>now+.6)return;
    const at=Math.max(now+.025,nextBeat);
    const root=hunter==='ghost'?38:hunter==='maniac'?34:31;
    const span=[0,2.4,1.52,1.15][tension];
    note(layer,at,root,.016,.045,.58);
    note(layer,at+.24,root-1,.008,.055,.49);
    if(pulse){
      note(layer,at+.06,40,.017,.013,.21);
      note(layer,at+.28,36,.012,.009,.19);
    }
    if(tension>1)note(layer,at+.53,root+19,.005,.15,.86);
    if(tension===3)note(layer,at+.8,root+13,.008,.05,.59);
    nextBeat=at+span;
  }
  function setHunter(id, active) { hunter = id; hunting = active; }
  let theme47='',voice47,next47=0,step47=0;
  function story47(s){
    const theme=s?.status==='ended'?(s.winner==='survivors'?'day':'night'):
      s?.status!=='playing'||s.paused?'':s.pendingAttack?'duel':s.radio?.complete?'rescue':
      s.players?.some(p=>p.hp===1)?'injury':s.keysFound>=3?'keys':'';
    if(theme===theme47)return;
    theme47=theme;next47=step47=0;
    if(voice47){
      voice47.gain.setTargetAtTime(0,context.currentTime,.19);
      const old=voice47;setTimeout(()=>old.disconnect(),1300);voice47=null;
    }
  }
  function counterpoint47(){
    if(!theme47||!music||!document.body.classList.contains('score'))return;
    const [pace,notes]={
      day:[.92,[50,57,65,64,69,62]],night:[1.15,[45,44,37,33,32]],
      rescue:[.81,[50,57,62,69,65,64]],duel:[.43,[38,45,39,38,50,45]],
      injury:[1.72,[50,49,45,44]],keys:[1.28,[57,62,68,64,60]]
    }[theme47];
    if(['day','night'].includes(theme47)&&step47>=notes.length)return;
    const now=context.currentTime;
    if(next47>now+.42)return;
    if(!voice47){voice47=context.createGain();voice47.connect(music)}
    const at=Math.max(now+.05,next47),pitch=notes[step47++%notes.length];
    note(voice47,at,pitch,.009,pace*.27,pace*2.1);
    note(voice47,at+.08,pitch+12,.002,.04,pace*1.23,7);
    next47=at+pace;
  }
  function scheduleMusic() {
    counterpoint47();
    motif();
    // Use the audio clock for timing. Never catch up missed bars after sleep.
    const now = context.currentTime;
    scoreBeat();
    if (nextBar > now + 1) return;
    const at = Math.max(now + .04, nextBar);
    const score = inGame ? gameScore : menuScore;
    const [bass, inner, ...bells] = score[bar];
    const span = inGame ? 11 : 9;
    // Background motifs depend only on public identity and phase.
    if (inGame && hunter) {
      const gain = hunting ? .004 : .002;
      if (hunter === 'ghost') {
        note(music,at+1,inner+19,gain,2,7,-13);
        note(music,at+1,inner+19,gain,2,7,16);
      } else if (hunter === 'maniac') {
        for (const cents of [-19,19]) note(music,at,bass+7,gain*1.6,1,9,cents);
      } else for (const offset of [1,2.1,5,6.1]) note(music,at+offset,bass,gain*3,.04,1.3);
    }
    note(music, at, bass, .014, 4, span * 2);
    note(music, at, bass + 12, .007, 5, span * 2, -6);
    note(music, at + .7, inner, .008, 4, span * 1.8);
    note(music, at + .9, inner, .005, 5, span * 1.7, 7);
    // Stagger the voices so the swell fills the spaces between the bells.
    const pitch = (inGame ? gameChoir : menuChoir)[bar];
    note(music, at + 1.2, pitch, .006, 3.8, span * 1.35, -3);
    note(music, at + 2, pitch, .0035, 4.5, span * 1.28, 4);
    note(music, at + 2.4, pitch + 12, .0014, 3.5, span, -2);
    bells.forEach((pitch, i) => {
      const when = at + 2.8 + i * 2.4;
      note(music, when, pitch, .004, .35, 6);
      note(music, when, pitch + 12, .0009, .45, 4, 9);
      note(music, when + .65, pitch, .0015, .6, 7, -8);
    });
    nextBar = at + span;
    bar = (bar + 1) % score.length;
  }

  let foley50,pulse50,loop50,bus50,mode50='menu';
  function scene50(mode){
    mode50=mode;
    if(!context||!duck||!pulse50)return;
    const gain=({duel:.23,alone:.185,danger:.125,escape:.205,roam:.038})[mode]||0;
    const active=gain&&enabled&&musicEnabled&&!document.hidden&&localStorage.getItem('score50')!=='off';
    if(!active){
      if(loop50){
        const src=loop50,g=bus50;
        g.gain.cancelScheduledValues(context.currentTime);g.gain.setTargetAtTime(0,context.currentTime,.075);
        src.stop(context.currentTime+.38);src.onended=()=>{src.disconnect();g.disconnect()};loop50=null;
      }
      return;
    }
    if(!loop50){
      loop50=context.createBufferSource();loop50.buffer=pulse50;loop50.loop=true;
      bus50=context.createGain();bus50.gain.value=0;loop50.connect(bus50).connect(duck);loop50.start();
    }
    bus50.gain.setTargetAtTime(gain,context.currentTime,.62);
    loop50.playbackRate.setTargetAtTime(mode==='duel'?1.09:mode==='alone'?.92:1,context.currentTime,.65);
  }
  window.addEventListener('mix50',()=>scene50(mode50));
  const slices50={saw:[0,2.88],door:[2.88,1.07],blade:[3.95,2.2],reload:[6.15,1.42],steps:[7.57,1.79],breath:[9.36,.95],wood0:[10.31,1.24],wood1:[11.55,1.17],wood2:[12.72,.67],wood3:[13.39,.62],wood4:[14.01,.66],wood5:[14.67,.75]};
  // Alternate attacks and tails from the existing recordings, independently per effect.
  const variations53=new Map();
  function detail50(effect,at,out){
    if(!foley50||localStorage.getItem('foley50')==='off')return;
    const take=((variations53.get(effect)??-1)+1)%3;
    variations53.set(effect,take);
    const wood=()=> 'wood'+(2+(take+(effect==='axe'?1:0))%4);
    const play=(name,volume,delay=0,rate=1)=>{
      const [from,length]=slices50[name],src=context.createBufferSource(),g=context.createGain();
      src.buffer=foley50;src.playbackRate.value=rate*(.93+Math.random()*.14);
      g.gain.value=volume;src.connect(g).connect(out);voices.add(src);
      src.onended=()=>{voices.delete(src);src.disconnect();g.disconnect()};
      const skip=Math.min(length*.08,({saw:.13,steps:.055,breath:.037}[name]||0)*take);
      const duration=length-skip;
      const when=at+delay,end=when+duration/src.playbackRate.value;
      g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(volume,when+.005);
      g.gain.setValueAtTime(volume,end-Math.min(.11,duration*.15));g.gain.linearRampToValueAtTime(0,end);
      src.start(when,from+skip,duration);
    };
    switch(effect){
      case 'roar':play('saw',.39,0,[.93,1.04,.98][take]);if(take===1)play('blade',.075,.18,.72);break;
      case 'axe':play(wood(),.36,.17,.82);break;
      case 'break':play(wood(),.22,.13,.74);break;
      case 'build':play(wood(),.19);play(wood(),.2,.37,1.15);break;
      case 'search':play(Math.random()<.5?'wood0':'wood1',.24);break;
      case 'steel':play('blade',.28,0,[.91,1.07,1][take]);if(take===2)play('reload',.09,.12,1.15);break;
      case 'reload45':play('reload',.36);break;
      case 'gunshot':play('reload',.16,.45);break;
      case 'hinge48':play('door',.12,0,.81);break;
      case 'secret-step':play('wood0',.18);play('door',.23,.66);break;
      case 'panic48':case 'wound':play('breath',.18,0,[1.09,.94,1][take]);break;
      case 'hunter':play('steps',.2,0,.8);break;
      case 'floor-z1':case 'floor-z2':case 'floor-z4':case 'floor-z5':play('steps',.11);break;
    }
  }
  function updateMusic() {
    scene50(mode50);
    if (!context) return;
    clearInterval(timer);
    layer=null;nextBeat=0;
    if (music) {
      const old = music;
      old.gain.setTargetAtTime(0, context.currentTime, .35);
      setTimeout(() => old.disconnect(), 2500);
      voice47?.disconnect();voice47=null;music = null;
    }
    if (!enabled || !musicEnabled || document.hidden) return;
    music = context.createGain();
    music.gain.value = inGame ? 1.22 : 1.45;
    music.connect(duck);
    nextBar = bar = 0;
    scheduleMusic();
    timer = setInterval(scheduleMusic, 500);
  }

  let breeze,airFilter,place='';
  function setPlace(id){
    place=id||'';
    const freq={k1:385,k2:475,k3:285,k4:260,k5:224,s1:680,s2:490,s3:625,s4:298,s5:790,z1:890,z2:448,z3:390,z4:1020,z5:740};
    if(breeze)breeze.gain.setTargetAtTime(inGame&&enabled&&!document.hidden?airSlider.valueAsNumber*(place.startsWith('z')?.00145:.0009):0,context.currentTime,.72);
    if(airFilter)airFilter.frequency.setTargetAtTime(freq[place]||340,context.currentTime,.48);
  }
  const airSlider = document.querySelector('#mix-air');
  airSlider.value = localStorage.getItem('whisper-air') ?? 32;
  function refreshAir() {
    document.querySelector('#air-value').textContent = airSlider.value + '%';
    if (!context) return;
    if (!breeze) {
      const wind = context.createBufferSource(), filter = context.createBiquadFilter();
      const sway = context.createOscillator(), depth = context.createGain();
      airFilter=filter;
      wind.buffer = noise; wind.loop = true;
      filter.type = 'lowpass'; filter.frequency.value = 340;
      setPlace(place);
      sway.frequency.value = .095; depth.gain.value = 145;
      sway.connect(depth).connect(filter.frequency);
      breeze = context.createGain(); breeze.gain.value = 0;
      wind.connect(filter).connect(breeze).connect(master);
      wind.start(); sway.start();
    }
    breeze.gain.setTargetAtTime(inGame && enabled && !document.hidden ? airSlider.valueAsNumber * (place.startsWith('z')?.00145:.0009) : 0, context.currentTime, .35);
  }
  airSlider.oninput = () => { localStorage.setItem('whisper-air', airSlider.value); refreshAir(); };
  document.addEventListener('visibilitychange',refreshAir);
  refreshAir();
  function setGame(active) {
    if (active === inGame) return;
    inGame = active; if(!active)setTension(0); refreshAir();
    updateMusic();
  }

  function setMusic(value) {
    musicEnabled = value;
    localStorage.setItem('whisper-music', value ? 'on' : 'off');
    updateMusic();
  }
  document.addEventListener('visibilitychange', updateMusic);

  function unlock() {
    if (!enabled) return;
    if (!context) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      try {
        context = new Context();
      } catch {
        return;
      }
      master = context.createGain();
      for(const name of ['foley','pulse']){
        fetch('/assets/'+name+'50.wav').then(r=>r.arrayBuffer()).then(b=>context.decodeAudioData(b)).then(b=>{
          if(name==='foley')foley50=b;
          else{pulse50=b;scene50(mode50)}
        }).catch(()=>{});
      }
      effectsLevel = context.createGain();
      for(const type of ['wood','stone','grass']){
        fetch('/assets/step34-'+type+'.wav').then(r=>r.arrayBuffer()).then(b=>context.decodeAudioData(b))
          .then(b=>surfaces34.set(type,b)).catch(()=>{});
      }
      for(const type of ['key','drawer','swap','blade']){
        fetch('/assets/'+type+'35.wav').then(r=>r.arrayBuffer()).then(b=>context.decodeAudioData(b))
          .then(b=>surfaces34.set(type,b)).catch(()=>{});
      }
      effectsLevel.gain.value = effectsVolume / 100;
      effectsLevel.connect(master);
      const limiter = context.createDynamicsCompressor();
      limiter.threshold.value = -15;
      limiter.ratio.value = 6;
      master.connect(limiter).connect(context.destination);
      noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      duck = context.createGain();
      musicLevel = context.createGain();
      musicLevel.gain.value = volume / defaultVolume;
      dynamics36=context.createGain();dynamics36.gain.value=focusLevel;
      tensionBus=context.createGain();color41=context.createBiquadFilter();color41.type="lowpass";color41.Q.value=-4;trim41=context.createGain();mix41(phase41);duck.connect(tensionBus).connect(color41).connect(trim41).connect(dynamics36).connect(musicLevel).connect(bed58=context.createGain()).connect(master); refreshAir();
      updateMusic();
    }
    if (context.state !== 'running') context.resume().catch(() => {});
  }

  function setEnabled(value) {
    enabled = value; refreshAir();
    localStorage.setItem('whisper-sound', enabled ? 'on' : 'off');
    if (context) updateMusic();
    if (enabled) unlock();
    if (!master) return;
    master.gain.setTargetAtTime(enabled ? 1 : 0, context.currentTime, .008);
    if (!enabled) {
      for (const source of voices) source.stop(context.currentTime + .03);
      voices.clear();
    } else play('ready');
  }

  function play(effect, delay = 0, pan = 0, stride = 0, spatial=null) {
    if (!enabled || !effectsVolume || !context || context.state !== 'running') return;
    const start = context.currentTime + delay;
    const phone=spatial&&context.createPanner&&document.getElementById('ears55')?.checked;
    let output=phone?context.createPanner():pan&&context.createStereoPanner?context.createStereoPanner():effectsLevel;
    if(phone){
      const map=document.getElementById('manor-map');
      const room=id=>window.MANOR.rooms.find(r=>r.id===id);
      const from=room(spatial.room),to=room(spatial.ear);
      const dx=(from?.x??.5)-(to?.x??.5),dy=((from?.y??.5)-(to?.y??.5))*320/413;
      output.panningModel='HRTF';output.rolloffFactor=0;
      const node=output,until=start+2.9;
      let previous;
      function orient(){
        const yaw=map?.orbit39?.soundYaw57??map?.orbit39?.yaw??0;
        if(yaw!==previous){
          const [x,z]=window.direction55(dx,dy,yaw);
          node.positionX.setTargetAtTime(x,context.currentTime,.028);
          node.positionZ.setTargetAtTime(x||z?z:-1,context.currentTime,.028);previous=yaw;
        }
        if(context.state==='running'&&context.currentTime<until&&map?.orbit39)requestAnimationFrame(orient);
      }
      orient();node.connect(effectsLevel);
    }else if (output !== effectsLevel) {
      output.pan.value = Math.max(-.85, Math.min(.85, pan));
      output.connect(effectsLevel);
    }

    if(spatial){
      const {steps,walls,room}=spatial;
      const filter=context.createBiquadFilter(),amp=context.createGain();
      filter.type='lowpass';filter.frequency.value=Math.max(850,16500/(1+steps*.48+walls*3));
      amp.gain.value=1/(1+steps*.115+walls*.26);
      // A doorway damps high frequencies even on an unobstructed route.
      if(steps>0){
        const door=context.createBiquadFilter();door.type='highshelf';
        door.frequency.value=1700;door.gain.value=-Math.min(12,steps*1.35+walls*2);
        filter.connect(door);door.connect(amp);
      }else filter.connect(amp);
      amp.connect(output);
      // Early reflections depend on the material of the disclosed room.
      const [lag,level,cut]=({
        k1:[.085,.08,5700],k2:[.092,.1,7100],k3:[.049,.06,4600],k4:[.024,.03,3000],k5:[.03,.024,2100],
        s1:[.039,.044,3600],s2:[.072,.075,5200],s3:[.036,.11,8200],s4:[.019,.051,2500],s5:[.05,.057,5400],
        z1:[.105,.019,3200],z2:[.136,.045,2600],z3:[.033,.08,4900],z4:[.067,.084,6800],z5:[.16,.025,2300]
      })[room]||[.05,.05,4000];
      const tap=context.createDelay(.25),color=context.createBiquadFilter(),amount=context.createGain();
      color.frequency.value=cut;tap.delayTime.value=lag;amount.gain.value=level/(1+walls);
      amp.connect(tap).connect(color).connect(amount).connect(output);
      if(!room.startsWith('z')||room==='z4')reflections52(amp,room,walls,steps,level);
      if(!room.startsWith('z')){
        const delayLine=context.createDelay(.3),echo=context.createGain();
        delayLine.delayTime.value=['k1','k2','s2'].includes(room)?.108:.053;
        const large=['k1','k2','s2'].includes(room);
        const weapon=['axe','gunshot','steel','roar','blade','combat'].includes(effect);
        if(large&&weapon){
          const tail=context.createDelay(.4),late=context.createGain();
          tail.delayTime.value=.218;late.gain.value=.066/(1+walls);
          amp.connect(tail).connect(late).connect(output);
        }
        echo.gain.value=large&&weapon?.16:room==='k5'?.035:.105; amp.connect(delayLine).connect(echo).connect(output);
      }
      output=filter;
    }
    if (music && !effect.startsWith('room-')&&effect!=='hinge45'&&!effect.startsWith('floor-')) {
      const now = context.currentTime;
      recoverAt = Math.max(recoverAt, start + (['victory', 'defeat'].includes(effect) ? 2.6 : .85));
      duck.gain.cancelScheduledValues(now);
      duck.gain.setTargetAtTime(['roar','combat','gunshot','wound'].includes(effect)?.105:.29, now, .045);
      duck.gain.setTargetAtTime(1, recoverAt, .85);
    }

    detail50(effect,start,output);
    // Pitch sweeps and filtered air share the same attack and decay envelope.
    function voice(type, from, to, duration, volume, offset = 0, attack = .005) {
      const at = start + offset;
      const gain = context.createGain();
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(volume, at + attack);
      gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
      gain.connect(output);
      const air = type === 'noise';
      const source = air ? context.createBufferSource() : context.createOscillator();
      const filter = context.createBiquadFilter();
      if (air) {
        source.buffer = noise;
        filter.type = 'bandpass';
        filter.Q.value = .85;
      } else {
        source.type = type;
        filter.type = 'lowpass';
        filter.frequency.value = Math.max(900, from * 4);
      }
      const pitch = air ? filter.frequency : source.frequency;
      pitch.setValueAtTime(from, at);
      pitch.exponentialRampToValueAtTime(to, at + duration);
      source.connect(filter).connect(gain);
      voices.add(source);
      source.onended = () => voices.delete(source);
      if (air) source.start(at, Math.random() * Math.max(0, noise.duration - duration));
      else source.start(at);
      source.stop(at + duration);
    }

    function hit(at, frequency, volume = .17) {
      voice('sine', frequency, 38, .32, volume, at);
      voice('noise', 1250, 130, .2, volume, at);
    }
    function rings(notes, step = .1, length = .5, level = .065) {
      notes.forEach((note, i) => voice('sine', note, note * .993, length, level, step * i));
    }
    function rustle(count, interval, frequency = 2900) {
      for (let i = 0; i < count; i++) {
        voice('noise', frequency * (.8 + Math.random() * .4), 450, .13, .095, i * interval, .018);
      }
    }
    function footsteps(heavy) {
      for (const at of [0, heavy ? .39 : .29 + stride * .012]) {
        const heel = (heavy ? 83 : 126 + stride * 9) + Math.random() * 12;
        voice('noise', 430, 205, .32, heavy ? .32 : .19, at, .009);
        voice('sine', heel, heel * .72, .29, heavy ? .13 : .067, at, .011);
        voice('noise', 2050, 900, .26, .07, at + .07, .034);
      }
    }
    // Short transients and damped resonances share the existing spatial bus.
    const pitch49=.96+.08*Math.random();
    function strike49(at,hz,level){
      voice('noise',2800,320,.078,level,at,.002);
      for(const [ratio,gain] of [[1,.7],[1.61,.3],[3.3,.14]]){
        const f=hz*ratio*pitch49;
        voice('sine',f*1.14,f,.21,level*gain,at,.003);
      }
    }
    function metal49(at,hz,level){
      for(const ratio of [1,1.43,2.38]){
        const f=hz*pitch49*ratio;
        voice('sine',f,f*.995,.31,level/ratio,at,.002);
      }
    }
    if(effect==='exchange')voice('noise',870,2350,.21,.095,.08,.063);
    if(effect==='key')metal49(.22,1280,.021);
    if(effect==='search')strike49(.38,162,.072);
    if(effect==='steel')metal49(.09,1125,.039);
    const layers={
      hinge45:[['drawer',.57,.22,0],['wood',.77,.25,.19]],
      bag45:[['swap',.78,.42,0],['key',.82,.12,.15]],
      reload45:[['blade',1.45,.29,0],['key',1.38,.36,.11],['swap',1.2,.23,.23]],
      jaw45:[['blade',.74,.47,0],['key',1.6,.33,.06]],
      shards45:[['key',1.8,.26,0],['key',1.35,.17,.1],['key',2,.13,.15]]
    }[effect];
    if(layers){
      for(const [name,rate,level,offset] of layers){
        const clip=surfaces34.get(name);if(!clip)continue;
        const src=context.createBufferSource(),amp=context.createGain();
        src.buffer=clip;src.playbackRate.value=rate*(.96+Math.random()*.08);
        amp.gain.value=level;src.connect(amp).connect(output);
        src.onended=()=>{src.disconnect();amp.disconnect()};
        src.start(start+offset);
      }
      return;
    }
    const clip=surfaces34.get(({key:'key',search:'drawer',exchange:'swap',steel:'blade',scrape35:'blade'})[effect]);
    if(clip){
      const source=context.createBufferSource();
      source.buffer=clip;source.playbackRate.value=pitch49;source.connect(output);source.start(start);source.onended=()=>source.disconnect();
      return;
    }
    if(effect.startsWith('floor-')){
      const id=effect.slice(6);
      const material=window.floor56(id);
      const sample=surfaces34.get(material);
      // Heel, fabric and toe roll share the same wall filter and pan as the visible step.
      if(localStorage.getItem('evening34-foley')!=='0'){
        const heavy=stride===5,dt=heavy?.23:.15;
        voice('noise',1480,450,.16,heavy?.036:.023,.04,.05);
        if(material==='wood'){
          voice('sine',heavy?153:185,87,.18,.034,0,.003);
          voice('triangle',377,248,.09,.011,dt,.014);
        }else if(material==='grass'){
          for(let j=0;j<4;j++)voice('noise',3600-j*330,910,.055,.022,j*.039,.011);
        }else{
          strike49(.012,heavy?122:204,.024);
          voice('noise',2950,1430,.059,.03,dt,.004);
        }
      }
      if(sample&&localStorage.getItem('evening34-foley')!=='0'){
        const source=context.createBufferSource();
        source.buffer=sample;
        const wood=surfaces34.get('drawer');
        if(wood&&sample===surfaces34.get('wood')&&['s1','k5','k3','s5','z3'].includes(id)){
          const creak=context.createBufferSource(),trim=context.createGain();
          creak.buffer=wood;creak.playbackRate.value=[.73,.88,.81][Math.abs(stride)%3]||.78;trim.gain.value=.079;
          creak.connect(trim).connect(output);creak.start(start+.07,.04*(Math.abs(stride)%3||0));creak.onended=()=>{creak.disconnect();trim.disconnect()};
        }
        const surface42={k1:1.04,k2:.97,k3:.93,k4:.99,k5:.92,s1:.86,s2:1.09,s3:1.02,s4:.96,s5:.89,z1:1,z2:.91,z3:.94,z4:1.06,z5:1.1};
        source.playbackRate.value=(surface42[id]||1)*(stride===5?.9:.965+Math.max(0,stride%5)*.021);
        const surface=context.createBiquadFilter();
        surface.type='peaking';surface.Q.value=.82;
        const stone=sample===surfaces34.get('stone'),grass=sample===surfaces34.get('grass');
        surface.frequency.value=stone?2300:grass?3200:340;
        surface.gain.value=stone?2.1:grass?-3.2:1.9;
        source.connect(surface).connect(output);source.start(start);
        source.onended=()=>{source.disconnect();surface.disconnect()};
        return;
      }
      if(id[0]==='z'&&id!=='z3'){
        voice('noise',2450,420,.27,.078,0,.03);
        voice('noise',1050,320,.24,.046,.16,.05);
      }else if(['s3','s2','k1','k2'].includes(id)){
        voice('triangle',348,163,.115,.051);
        voice('noise',1820,240,.12,.068);
        voice('sine',200,125,.18,.018,.12);
      }else{
        voice('triangle',182,97,.21,.038);
        voice('noise',550,1210,.38,.064,.03,.098);
      }
      return;
    }
    if(effect.startsWith('room-')){
      const tones={k1:[122,183],k2:[470,704],k3:[84,101],k4:[250,247],k5:[158,236],
        s1:[72,145],s2:[608,910],s3:[502,756],s4:[121,107],s5:[350,348],
        z1:[280,610],z2:[144,215],z3:[102,89],z4:[810,1215],z5:[405,411]};
      const id=effect.slice(5),[a,b]=tones[id]||[];
      const level=airSlider.valueAsNumber*.00052;
      if(!level||!a)return;
      if(id==='k1')for(let i=0;i<6;i++)voice('noise',i%2?1750:1130,440,.062,level*1.6,i*.97);
      if(id==='s1')for(let i=0;i<4;i++)voice('noise',2600,900,.29,level,.31*i,.05);
      if(id==='z4')for(let i=0;i<15;i++)voice('sine',950+i*56,620,.12,level*.22,i*.17+Math.random()*.1);
      if(id==='z3')rings([721,526,730],.17,.49,level*.34);
      if(id==='z2')for(const t of [0,.62]){
        voice('sawtooth',618,335,.31,level*.23,t,.045);
        voice('noise',1680,740,.37,level*.92,t,.035);
      }
      if(id==='z5')for(let i=0;i<18;i++)voice('noise',3900+i*52,1040,.051,level*.42,i*.125+Math.random()*.09);
      if(id==='z5')voice('noise',1650,490,1.9,level*1.3,.2,.77);
      if(id==='k3')voice('triangle',185,355,.64,level*.64,.1,.24);
      if(['s3','z4','s2','k2'].includes(id)){
        rings([a,b,a*.99],.38,1.3,level);
        voice('noise',2200,140,.13,level,.3);
      }else if(['k3','s4','z3','k5'].includes(id)){
        voice('triangle',a,b,1.45,level,0,.4);
        voice('noise',a*6,b,.95,level*2,.1,.23);
      }else{
        voice('noise',a,b,3.8,level*2,0,1.1);
        voice('sine',a,a*.98,3.4,level,0,.9);
        voice('sine',b,b*1.01,2.7,level*.7,.6,.75);
      }
      return;
    }
    if (effect === 'dice') {
      for (let i=0;i<3;i++) voice('noise',1850,810,.09,.08,i*.094);
    }
    if (effect === 'hunt' || effect === 'hunter') {
      if (hunter === 'ghost') voice('noise',1600,430,1.6,.045,.02,.23);
      if (hunter === 'butcher') for (const t of [0,.16,.37]) voice('sine',1250,970,.21,.027,t);
      if (hunter === 'maniac') voice('triangle',64,95,.9,.072,0,.15);
    }
    if(spatial&&['move','hunter','pursuit'].includes(effect)){
      if(['k3','k5','s4'].includes(spatial.room))voice('triangle',390,93,.36,.04,.16);
      if(['s3','z4','s5'].includes(spatial.room))rings([1820,2100],.065,.16,.022);
    }
    if(localStorage.getItem('evening34-foley')!=='0'){
      if(effect==='search'){
        voice('triangle',203,128,.25,.023,.02,.055);
        strike49(.36,251,.031);voice('noise',3250,720,.31,.043,.47,.067);
      }
      if(effect==='repair'){metal49(.12,1320,.016);metal49(.31,964,.019);strike49(.64,175,.029)}
      if(effect==='breath')voice('noise',671,350,.43,.018,.32,.1);
    }
    switch (effect) {
      case 'breath': voice('noise',800,1600,.75,.028,0,.34); voice('noise',1400,530,1.3,.035,.92,.28); break;
      case 'heartbeat': hit(0,83,.047); hit(.23,71,.038); break;
      case 'gunshot':
        for(const [at,v] of [[.45,.042],[.58,.023],[.66,.012]])metal49(at,1610,v);
        voice('noise',3700,280,.33,.32); hit(0,125,.22); hit(.18,74,.07); break;
      case 'steel': rings([1450,2110,3070],.024,.56,.05); hit(.02,285,.11); break;
      case 'roar': {
        // Uneven motor pulses accelerate, hold at high RPM and coast down.
        strike49(0,164,.085);
        voice('noise',2700,370,.155,.14,.015,.022);
        metal49(.135,830,.027);
        const revs = [58, 68, 61, 90, 142, 175, 185, 171, 190, 186, 152, 108, 65];
        for (const ratio of [1, 2.013]) {
          const motor = context.createOscillator();
          const filter = context.createBiquadFilter();
          const gain = context.createGain();
          motor.type = 'sawtooth';
          filter.frequency.value = 1500;
          filter.Q.value = 2;
          revs.forEach((hz, i) => {
            motor.frequency.linearRampToValueAtTime(hz * ratio*pitch49, start + i * .105);
            gain.gain.linearRampToValueAtTime(i && i < revs.length - 1 ? .035 + hz * .00034 : 0, start + i * .105);
          });
          motor.connect(filter).connect(gain).connect(output);
          voices.add(motor);
          motor.onended = () => {voices.delete(motor);motor.disconnect();filter.disconnect();gain.disconnect()};
          motor.start(start);
          motor.stop(start + 1.28);
        }
        voice('noise', 500, 3000, 1.28, .12, 0, .52);
        break;
      }
      case 'axe':
        strike49(.226,119,.19);metal49(.24,724,.03);
        voice('noise', 430, 2500, .3, .18, 0, .22);
        break;
      case 'break':
        strike49(.32,192,.085);strike49(.57,154,.06);metal49(.61,1190,.021);
        // Plank impact, split, then scattered chips with short resonances.
        voice('noise', 510, 155, .58, .48, 0, .009);
        voice('sine', 105, 68, .47, .16);
        voice('noise', 3800, 1450, .32, .24, .025, .003);
        for (const at of [.043, .065, .082, .128, .15, .235, .29, .385, .51, .68]) {
          const hz = 290 + Math.random() * 490;
          const level = .15 * Math.exp(-3.2 * at);
          voice('triangle', hz, hz * .975, .135, level * .41, at, .002);
          voice('noise', hz * 4, hz * 2, .14, level * 1.65, at, .003);
        }
        break;
      case 'build':
        for (const at of [0, .19, .39]) {
          strike49(at,178+at*138,.147);metal49(at+.01,940+at*860,.032);
        }
        break;
      case 'move': footsteps(false); voice('noise', 970, 360, .18, .045, .17); break;
      case 'hunter': case 'pursuit': footsteps(true); break;
      case 'wild': hit(0, 115); hit(.15, 135); hit(.3, 150); break;
      case 'search': rustle(4, .085, 1700); hit(.32, 235, .09); break;
      case 'hunt': voice('noise', 190, 1100, .7, .22, 0, .25); hit(.4, 97); break;
      case 'secret-step':
        voice('noise', 380, 125, 1.08, .36, 0, .32);
        voice('noise', 1250, 380, .85, .11, .09, .27);
        voice('triangle', 122, 102, .83, .052, .07, .2);
        voice('noise', 485, 225, .3, .32, .63);
        voice('sine', 95, 69, .42, .11, .64);
        break;
      case 'repair':
        for(const at of [0,.054,.102,.144,.18,.36,.41,.45])strike49(at,438+at*230,.052);
        metal49(.51,916,.042);hit(.51,211,.087); break;
      case 'radio': voice('noise', 2400, 700, .9, .18); rings([740, 988, 740, 988], .17); break;
      case 'countdown': rings([740, 988]); break;
      case 'key': rings([1750, 2480, 2080, 3120], .046, .4, .055); break;
      case 'camera': rustle(2, .085, 5200); hit(.08, 460, .11); rings([1350], .1, .2); break;
      case 'whiskey': hit(0, 280); rings([1690, 2400, 3100, 1890, 2620], .055, .4); rustle(5, .05, 6200); break;
      case 'flare': voice('noise', 5200, 240, .55, .31); hit(.01, 200, .27); break;
      case 'trap': hit(0, 360); rings([1440, 870], .04, .27); break;
      case 'heal': rustle(2, .075); voice('noise',3800,800,.38,.11,.14,.072);strike49(.55,312,.045); break;
      case 'calm': voice('noise', 1150, 270, .85, .12, 0, .19); rings([440, 330], .2, .8); break;
      case 'adrenaline': hit(0, 135); hit(.12, 110); hit(.38, 135); hit(.5, 110); break;
      case 'exchange': rustle(2, .07); rings([460, 615], .07, .22); break;
      case 'deal': rustle(3, .11); break;
      case 'discard': voice('noise', 3600, 490, .21, .14, 0, .035); break;
      case 'plan': case 'skill': rings([293, 440, 587], .085); break;
      case 'sense': case 'methodical': case 'fearTrail':
        rings([740, 732, 370], .105, .68); break;
      case 'vanish': case 'fleeting': case 'stalk': case 'threat':
        voice('noise', 2300, 170, .95, .2, 0, .22);
        voice('sine', 380, 65, .86, .08, 0, .17); break;
      case 'warning': case 'scream': case 'soul':
        voice('triangle', 325, 1170, .77, .078, 0, .26);
        voice('triangle', 349, 1140, .8, .064, 0, .26);
        voice('noise', 940, 3300, .83, .14, 0, .23); break;
      case 'fatal': case 'reveal': case 'encounter':
        voice('sawtooth', 93, 37, .82, .095);
        voice('noise', 160, 2800, .5, .2, 0, .13); hit(.13, 135); break;
      case 'panic48': {
        const gain=Math.min(1,Math.max(0,stride));
        if(!gain)return;
        hit(0,86,.034*gain);hit(.19,62,.025*gain);
        if(gain>.28){voice('noise',570,1290,.46,.017*gain,.03,.24);voice('noise',1320,411,.72,.021*gain,.52,.2)}
        break;
      }
      case 'chains48': rings([785,1110,793,1492],.109,.45,.019);hit(.38,105,.043);break;
      case 'nerves48': voice('noise',2900,780,.09,.047);voice('triangle',181,53,.28,.036,.13);break;
      case 'frost48': voice('noise',2200,510,1.9,.029,0,.54);voice('noise',540,2100,1.1,.017,.54,.27);break;
      case 'hinge48': voice('triangle',149,317,.38,.012);voice('noise',437,165,.53,.024);break;
      case 'tap-die': hit(0,199,.031);voice('triangle',920+Math.random()*580,320,.055,.077);voice('noise',1350,400,.035,.038);break;
      case 'dice':
        for (const at of [0, .045, .082, .119]) voice('triangle', 700 + Math.random() * 600, 310, .05, .13, at);
        break;
      case 'fear': hit(0, 87, .12); hit(.18, 83, .1); break;
      case 'defend': rings([1120, 1680, 2230], .018, .65); hit(0, 230); break;
      case 'wound': hit(0, 155, .27); voice('noise', 1600, 150, .48, .22, .04); break;
      case 'death': voice('triangle', 172, 37, 1.4, .17); hit(.28, 95); break;
      case 'noise': voice('noise', 680, 200, .4, .15); rings([390, 385], .08, .3, .04); break;
      case 'level': rings([110, 147, 156, 220], .135, .85, .1); break;
      case 'round': rings([196,294,392],.16,1.3,.04); break;
      case 'monster': {
        // Phase cue is deliberately non-directional. Never infer a hidden move.
        if(hunter==='ghost'){
          for(const pitch of [196,294,311])voice('sine',pitch,pitch*.98,2.2,.022,0,.4);
          voice('noise',2400,670,1.8,.044,.18,.38);
        }else if(hunter==='maniac'){
          rings([1480,2200,2073],.09,.62,.037);
          voice('noise',800,4800,.82,.055,.12,.24);
          for(const t of [.45,.66,.92])voice('triangle',181,115,.21,.036,t,.036);
        }else{
          hit(0,92,.14);hit(.37,71,.1);
          voice('noise',610,210,1.12,.052,.25,.25);
          voice('sawtooth',39,64,.78,.024,.1,.17);
        }
        break;
      }
      case 'start': rings([146, 220, 277, 293], .16, 1.2); break;
      case 'escape': rings([392, 494, 784], .14, .72); break;
      case 'victory': rings([294, 370, 440, 587, 740, 880], .16, 1.35, .08); break;
      case 'defeat': rings([220, 207, 165, 110, 55], .24, 1.5, .1); break;
      case 'ready': rings([523, 784], .08, .25, .045); break;
      case 'error': rings([187, 153], .085, .2); break;
      case 'select': rings([560], .1, .125, .04); break;
    }
  }
  function proximity(value){
    if(musicLevel&&context)musicLevel.gain.setTargetAtTime(volume/defaultVolume*(1-value*.09),context.currentTime,.38);
  }
  // A separate speech path keeps dialogue volume independent of the effects slider.
  const takes58=new WeakMap(),talking58=new Set();
  let bed58;
  function playSpeech(el){
    unlock();
    if(context&&bed58&&context.createMediaElementSource){
      if(!takes58.has(el)){
        const level=context.createGain(),low=context.createBiquadFilter(),presence=context.createBiquadFilter();
        low.type='highpass';low.frequency.value=77;low.Q.value=.7;
        presence.type='peaking';presence.frequency.value=2700;presence.Q.value=.82;presence.gain.value=2;
        const comp=context.createDynamicsCompressor();
        comp.threshold.value=-17;comp.ratio.value=2.5;comp.knee.value=9;comp.attack.value=.009;comp.release.value=.14;
        const source=context.createMediaElementSource(el);
        source.connect(low).connect(presence).connect(level).connect(comp).connect(master);
        takes58.set(el,level);
        const refresh=()=>{
          if(!el.paused&&!el.ended&&el.volume>0&&!el.muted&&!el.error&&el.readyState>=2)talking58.add(el);
          else talking58.delete(el);
          const on=talking58.size>0;
          bed58.gain.setTargetAtTime(on?.42:1,context.currentTime,on?.045:.28);
        };
        for(const key of ['playing','pause','error','ended','volumechange','emptied'])el.addEventListener(key,refresh);
      }
      const key=el.src.split('/').pop().split('.')[0];
      takes58.get(el).gain.value=window.levels58?.[key]??1;
    }
    el.play().catch(()=>{});
  }
  return { playSpeech,scene50,story47,mix41,focus36,proximity,combatMix,setPlace,setPulse(value){pulse=!!value},setMood, setTension, setHunter, unlock, play, setEnabled, setMusic, setGame, setVolume, setEffectsVolume, get effectsVolume() { return effectsVolume; }, get volume() { return volume; }, get musicEnabled() { return musicEnabled; }, get enabled() { return enabled; } };
})();
