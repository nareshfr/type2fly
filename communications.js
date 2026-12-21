// Simulation time determines when a cue is due. Web Audio handles the mix.
const FlightCues=(()=>{
  const heights=[1000,500,400,300,200,100,50,40,30,20,10,5];
  function init(s){
    s.heard=new Set();
    s.alertAt=-100;
    s.thunder=[];
    s.strike=null;
    s.nextStrike=null;
    s.flash=0;
  }
  function weather(s,play,random){
    if(s.weather==='Squall'){
      if(s.nextStrike===null)s.nextStrike=s.elapsed+1.35+random()*.7;
      if(s.elapsed>=s.nextStrike){
        const distance=.52+random()*.91;
        const side=(random()<.5?-1:1)*(.39+random()*.22);
        s.strike={at:s.elapsed,side,seed:random()*64};
        s.nextStrike=s.elapsed+5.7+random()*2.6;
        s.thunder.push({at:s.elapsed+distance/.343,side,distance});
      }
    }else s.nextStrike=null;
    if(s.strike){
      const age=s.elapsed-s.strike.at;
      s.flash=Math.min(1,age/.055)*Math.exp(-age*4.7);
      if(age>1.2){s.flash=0;s.strike=null;}
    }
    while(s.thunder.length&&s.thunder[0].at<=s.elapsed){
      const strike=s.thunder.shift();
      play?.thunder(strike);
    }
  }
  function advisory(event){
    if(event?.word==='check in')return 'handoff';
    if(event?.sky==='storm')return 'storm';
    if(event?.sky==='wind')return 'rough';
  }
  // For a short first sector, lead with the advisory so the check can't cut it off.
  function cruiseEntry(s,play){
    const first=s.events.find(e=>e.stage==='cruise');
    const line=advisory(first)||'cruise';
    s.heard.add(line);
    play?.say([line],1);
  }
  function opening(s,play){
    if(!play||s.heard.has('opening')||s.elapsed>1.5)return;
    s.heard.add('opening');
    if(s.stage==='takeoff')play.say(['takeoff','readTakeoff'],1);
    if(s.stage==='cruise')cruiseEntry(s,play);
    if(s.stage==='glide')play.say([s.arrival==='rain'?'wet':'final'],1);
  }
  function check(s,play){
    if(!play)return;
    const q=s.quick;
    if(q.sink){
      play.tone('warning');
      play.say([q.word],4,.36);
    }else{
      play.tone('chime');
      if(q.word!=='check in')play.say([q.word],2,.16);
    }
  }
  function tick(s,prev,play,random=Math.random){
    weather(s,play,random);
    if(s.outcome)return;
    opening(s,play);
    const once=(key,lines,priority=1)=>{
      if(s.heard.has(key))return;
      s.heard.add(key);
      play?.say(lines,priority);
    };
    if(s.stage==='takeoff'&&s.speed>=80)once('speed',['airspeed'],3);
    if(s.stage==='rotate')once('rotation',['rotate'],3);
    if(s.stage==='climb'&&s.climbTime>16)once('departure',['departure','readDeparture']);
    if(s.stage==='cruise'){
      const now=s.route?s.cruiseTime:s.elapsed;
      if(s.route&&!s.heard.has('cruising')){
        s.heard.add('cruising');
        cruiseEntry(s,play);
      }
      if(!s.quick){
        const next=s.events.find(e=>e.stage==='cruise'&&e.at>now);
        if(next&&next.at-now<4.65){
          const line=advisory(next);
          if(line)once(line,[line]);
        }
        if(s.route&&now>=54&&!s.heard.has('handoff'))once('transfer',['handoff']);
        if(s.altitude<900&&s.verticalSpeed<-8&&s.elapsed-s.alertAt>7){
          s.alertAt=s.elapsed;play?.tone('caution');play?.say(['low'],3,.29);
        }
      }
    }
    if(s.stage==='descent')once('descend',['descend']);
    if(s.stage==='glide'&&s.route)once('landing',[s.arrival==='rain'?'wet':'final']);
    if(s.stage==='glide'&&s.altitude<283&&s.altitude>252)once('readback',['readFinal']);
    if(s.stage==='glide'&&s.altitude>115&&s.elapsed-s.alertAt>6){
      const key=s.verticalSpeed<-24?'sink':s.altitude<s.goal-35?'path':null;
      if(key){s.alertAt=s.elapsed;play?.say([key],3);}
    }
    if(['descent','glide','cue','roundout'].includes(s.stage)){
      for(const feet of heights){
        if(prev.altitude>feet&&s.altitude<=feet)once('height'+feet,[String(feet)],5);
      }
    }
    if(s.stage==='rollout'){
      if(s.reverse)once('reverse',['reverse'],2);
      if(s.rollTime>=17)once('exit',['exit','readExit']);
    }
  }
  return {init,tick,check,opening};
})();

function createFlightAudio(ctx,output,background){
  const decoded=new Map(),active=new Set();
  const levels=Float32Array.from({length:256},(_,i)=>Math.sign(i-128)*(256**(Math.abs(i-128)/127)-1)/255);
  function clip(key){
    if(!decoded.has(key)){
      const bytes=atob(radioSamples[key]),b=ctx.createBuffer(1,bytes.length,16000),data=b.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=levels[bytes.charCodeAt(i)];
      decoded.set(key,b);
    }
    return decoded.get(key);
  }
  function track(node){
    active.add(node);
    node.onended=()=>{active.delete(node);node.disconnect();};
    return node;
  }
  let speech=[],until=0,rank=0;
  function duck(end){
    const p=background.gain,now=ctx.currentTime;
    p.cancelScheduledValues(now);
    p.setTargetAtTime(end>now?.37:1,now,.03);
    if(end>now)p.setTargetAtTime(1,end,.21);
  }
  function stop(){
    for(const node of active)node.stop();
    active.clear();speech=[];until=rank=0;duck(0);
  }
  function say(lines,priority,delay=0){
    const now=ctx.currentTime;
    if(now<until&&(rank>priority||rank===1&&priority===1))return;
    for(const node of speech)if(active.has(node))node.stop();
    speech=[];rank=priority;
    let at=now+delay;
    for(const line of lines){
      const src=track(ctx.createBufferSource()),level=ctx.createGain();
      src.buffer=clip(line);
      src.playbackRate.value=priority===1?1.06:priority===5?.96:1;
      level.gain.value=priority===1?.63:.76;
      src.connect(level).connect(output);
      src.start(at);speech.push(src);
      until=at+src.buffer.duration/src.playbackRate.value;
      at=until+.26;
    }
    duck(until);
  }
  // Distinct flight-deck chime, caution and repeated master warning.
  function tone(kind){
    const pattern={
      warning:[[0,920,.126],[.165,920,.126],[.33,920,.126]],
      caution:[[0,590,.19],[.15,405,.23]],
      chime:[[0,740,.27],[.074,1110,.22]]
    }[kind];
    for(const [delay,hz,length] of pattern){
      const at=ctx.currentTime+delay;
      for(const [multiple,amp] of [[1,1],[2,.21],[3,.082]]){
        const osc=track(ctx.createOscillator()),gain=ctx.createGain();
        osc.frequency.value=hz*multiple;
        const peak=(kind==='warning'?.095:.06)*amp;
        gain.gain.setValueAtTime(0,at);
        gain.gain.linearRampToValueAtTime(peak,at+.009);
        gain.gain.exponentialRampToValueAtTime(.0001,at+length);
        osc.connect(gain).connect(output);osc.start(at);osc.stop(at+length+.02);
      }
    }
  }
  // Generate a shared stereo noise bed. Each strike has a directional crack,
  // a bass swell and irregular, progressively darker echoes.
  const noise=ctx.createBuffer(2,ctx.sampleRate*5,ctx.sampleRate);
  for(let c=0;c<2;c++){
    const samples=noise.getChannelData(c);
    for(let i=0;i<samples.length;i++)samples[i]=2*Math.random()-1;
  }
  function thunder({side,distance}){
    const now=ctx.currentTime;
    for(const [delay,duration,cutoff,strength,pan] of [
      [0,.54,2600,.43,side],[.035,1.45,460,1.26,side*.82],
      [.12,3.65,146,2.45,side*.47],[.48,2.12,210,1.14,-side],
      [1.19,2.94,124,1.42,-side*.28],[1.92,2.54,86,1.15,side*.16]
    ]){
      const src=track(ctx.createBufferSource()),filter=ctx.createBiquadFilter();
      const envelope=ctx.createGain(),stereo=ctx.createStereoPanner();
      const t=now+delay,peak=strength/(.86+.52*distance);
      src.buffer=noise;src.playbackRate.value=.7+Math.random()*.18;
      stereo.pan.value=pan;
      filter.type='lowpass';filter.Q.value=1.2;
      filter.frequency.setValueAtTime(cutoff/(.76+.29*distance),t);
      filter.frequency.exponentialRampToValueAtTime(55,t+duration);
      envelope.gain.setValueAtTime(.0001,t);
      envelope.gain.linearRampToValueAtTime(peak,t+.012+delay*.13);
      envelope.gain.exponentialRampToValueAtTime(.001,t+duration);
      src.connect(filter).connect(envelope).connect(stereo).connect(background);
      src.start(t,Math.random());src.stop(t+duration+.01);
    }
  }
  // A sharp crack, falling sub-bass, then a wide, rolling debris tail.
  function impact(){
    const now=ctx.currentTime,sub=track(ctx.createOscillator()),bass=ctx.createGain();
    sub.frequency.setValueAtTime(134,now);
    sub.frequency.exponentialRampToValueAtTime(32,now+.54);
    bass.gain.setValueAtTime(.001,now);
    bass.gain.linearRampToValueAtTime(.35,now+.015);
    bass.gain.exponentialRampToValueAtTime(.0001,now+1.6);
    sub.connect(bass).connect(output);sub.start(now);sub.stop(now+1.62);
    for(const [delay,hz,len,peak,pan] of [[0,6900,.28,.43,0],[.025,1300,1.4,.62,-.2],[.115,490,2.9,.85,.32],[.47,240,3.2,.92,-.48],[.8,2800,1.7,.13,.62]]){
      const src=track(ctx.createBufferSource()),f=ctx.createBiquadFilter(),g=ctx.createGain(),p=ctx.createStereoPanner();
      const t=now+delay;
      src.buffer=noise;src.playbackRate.value=.74;
      f.type='lowpass';f.frequency.setValueAtTime(hz,t);
      f.frequency.exponentialRampToValueAtTime(95,t+len);
      p.pan.value=pan;
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(peak,t+.008);
      g.gain.exponentialRampToValueAtTime(.0001,t+len);
      src.connect(f).connect(g).connect(p).connect(output);
      src.start(t,delay);src.stop(t+len);
    }
  }
  return {say,tone,stop,thunder,impact};
}
