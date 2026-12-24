'use strict';
const $ = id => document.getElementById(id);
const entry = $('entry');
const modal = $('modal');
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const reducedPreference=matchMedia('(prefers-reduced-motion: reduce)');
let reduced=reducedPreference.matches;
let target=40;
let phase='ready', activeDialog='', state, visualTime=0, lastTime=performance.now();
let displayScene;
let sound=false, audio, engine, engineBus, volume, comms;
const audible=()=>sound&&audio&&!modal.open&&!document.hidden?comms:null;
const tapes=[$('speed'),$('alt')];
const paces=[...document.querySelectorAll('[data-pace]')];
const bars=Array.from({length:10},()=> $('segments').appendChild(document.createElement('i')));
let mode='full',landing=false,transcript='';
const modes=[...document.querySelectorAll('[data-mode]')];
const legs=[...$('legs').children];
function selectFlight(value){
  mode=value;
  newFlight();
}
modes.forEach(button=>button.onclick=()=>{
  if(phase==='ready')selectFlight(button.dataset.mode);
});
function refreshStage(){
  const s=state;
  landing=Route.inFinal(s);
  const index=({takeoff:0,rotate:0,climb:1,cruise:2,descent:3})[s.stage]??4;
  legs.forEach((item,i)=>item.className=i<index?'passed':i===index?'current':'');
  $('alt').firstElementChild.textContent=landing||index===0?'HEIGHT':'ALTITUDE';
  $('locationName').textContent=index<2?'North Bay':'Cape Meridian';
  $('band').innerHTML='Safe altitude <strong>900–1,500 FT</strong>';
  document.body.classList.toggle('landing',landing||!!s.route);
  document.body.classList.toggle('full',!!s.route);
  // Keep the current word (and any pending correction) across radio handoffs.
  if(s.route&&Transmissions.has(s.stage)&&s.progress){
    const stop=transcript.indexOf(' ',s.progress)+1;
    transcript=transcript.slice(0,stop)+Transmissions.build(s.stage);
  }
}
// Radio typing stops during a checklist item. The aircraft and deadline keep moving.
// Draw incidents without replacement. Keep one clear recovery window before descent.
let night=false;
const weatherTypes={
  clear:['Clear',0,0,0],cloud:['Overcast',.66,0,.13],
  rain:['Rain',.81,.68,.28],storm:['Squall',1,1,.7],
  mist:['Mist',.54,0,.06],wind:['Gusts',.39,0,.56]
};
function planFlight(mode,random=Math.random){
  const between=(a,b)=>a+(b-a)*random();
  const pick=pool=>pool[Math.floor(random()*pool.length)];
  const draw=pool=>pool.splice(Math.floor(random()*pool.length),1)[0];
  const incidents=[
    ['level wings','Severe turbulence','Wings level','storm',35,.21],
    ['max thrust','Downdraft','Climb restored','rain',52,.07],
    ['anti ice','Wing icing','Ice cleared','cloud',31,.12],
    ['relight 2','Engine 2 out','Engine restored','wind',38,-.16],
    ['trim up','Pitch upset','Trim restored','storm',45,-.08]
  ];
  const tasks=[
    ['belts on','Cabin safety','Belts on','cloud'],
    ['check in','Contact Meridian','Tower contacted','clear'],
    ['radar on','Scan ahead','Radar online','mist'],
    ['lights on','Low visibility','Lights on','rain'],
    ['set trim','Trim check','Trim set','wind']
  ];
  const events=[];
  const add=(stage,at,[word,reason,done,sky,sink=0,bank=0])=>events.push({stage,at,word,reason,done,sky,sink,bank});
  if(mode==='full')add('climb',between(4,7),['gear up','Positive climb','Gear retracting']);
  if(mode!=='landing'){
    const front=draw(incidents),second=draw(incidents);
    // Independent ordering in each half can produce back-to-back emergencies.
    const pair=event=>random()<.5?[event,draw(tasks)]:[draw(tasks),event];
    const lineup=[...pair(front),...pair(second)];
    // Cruise practice always includes a squall. The full route keeps variable weather.
    if(mode==='cruise'&&!lineup.some(item=>item[3]==='storm'))front[3]='storm';
    if(!lineup.some(item=>['rain','storm'].includes(item[3])))front[3]='rain';
    lineup.forEach((item,i)=>add('cruise',[6,19,32,45][i]+between(0,3),item));
  }
  if(mode==='full'){
    add('descent',between(3,5),['flaps 1','Approach configuration','Flaps 1 selected']);
    add('descent',between(16,18),['gear down','Prepare to land','Gear extending']);
  }
  const arrival=pick(['clear','mist','rain','cloud']);
  const start=mode==='landing'?arrival:pick(['clear','clear','cloud','wind']);
  const [label,cover,rain,rough]=weatherTypes[start];
  return {events,arrival,start,cover,rain,rough,weather:label,night,assists:0,recovered:0,
    hazards:0,bankBias:0,recoveryUntil:0,nightLights:false,gust:false};
}
function updateWeather(s,dt){
  let sky=s.start;
  if(s.stage==='cruise'){
    const time=s.cruiseTime??s.elapsed;
    for(const event of s.events){
      if(event.stage!=='cruise'||time<event.at-4.5)continue;
      sky=time<event.at+7.5?event.sky:'clear';
    }
  }else if(landing||s.stage==='descent')sky=s.arrival;
  // A front lingers while its emergency is active, even for slower targets.
  if(s.quick?.sink)sky=s.quick.sky;
  const [label,cover,rain,rough]=weatherTypes[sky];
  s.weather=label;
  const blend=1-Math.exp(-dt*.65);
  s.cover+=(cover-s.cover)*blend;
  s.rain+=(rain-s.rain)*blend;
  s.rough+=(rough-s.rough)*blend;
  s.bankBias+=((s.quick?.bank||0)-s.bankBias)*(1-Math.exp(-dt*1.85));
  s.gust=s.stage==='cruise'&&s.rough>.38&&s.elapsed>=s.recoveryUntil;
}
$('nightBtn').onclick=()=>{
  night=!night;
  state.night=night;
  $('nightBtn').setAttribute('aria-pressed',String(night));
  $('nightBtn').title=night?'Switch to day':'Switch to night';
  $('lightIcon').setAttribute('href',night?'#sunIcon':'#moonIcon');
  focusGame();
};
function checklistStep(s,dt){
  if(s.gear!==s.gearTarget){
    const dir=Math.sign(s.gearTarget-s.gear);
    s.gear=clamp(s.gear+dir*dt/4.5,0,1);
    if(s.gear===s.gearTarget){
      if(s.gear)audible()?.say(['gearLocked'],2);
      else beep(325,.1);
    }
  }
  if(s.quick){
    if(s.elapsed>=s.quick.deadline)finishCheck(false);
    return;
  }
  const time=s.stage==='climb'?s.climbTime:s.stage==='descent'?s.descentTime:s.cruiseTime??s.elapsed;
  for(const event of s.events){
    const {stage,at,word,sink}=event;
    if(s.stage!==stage||time<at||s.checks.has(word))continue;
    const seconds=Math.ceil((sink?3.1:2.2)+word.length*14/target);
    s.quick={...event,seconds,deadline:s.elapsed+seconds};
    if(sink){
      s.hazards++;
      s.stability=Math.max(0,s.stability-15);
      s.jolt=.95;
    }
    s.checks.add(word);
    s.cueTime=s.elapsed;
    s.command='';s.commandError=false;
    FlightCues.check(s,audible());
    showText();instruments();
    break;
  }
}
function finishCheck(ok){
  const s=state,q=s.quick;
  if(q.sink){
    if(!ok){
      s.outcome={success:false,title:'Recovery missed',impact:true,tip:q.reason+'. Type '+q.word.toUpperCase()+' and press Enter before the red timer expires. Backspace clears a mistake.'};
      return;
    }
    s.recovered++;
    s.recoveryUntil=s.elapsed+4;
    s.jolt*=.12;
    s.verticalSpeed=Math.max(4,s.verticalSpeed);
  }else if(!ok)s.assists++;
  if(q.word==='lights on')s.nightLights=true;
  if(q.word==='gear up')s.gearTarget=0;
  if(q.word==='gear down')s.gearTarget=1;
  if(q.word==='flaps 1')s.flaps=true;
  if(ok){
    s.completed++;
    s.stability=Math.min(100,s.stability+8);
    if(q.word==='check in')audible()?.say(['check'],1);
    else beep(825,.12);
  }else{
    s.stability=Math.max(0,s.stability-20);
    s.jolt=Math.max(s.jolt,.58);
    s.streak=0;
    audible()?.tone('caution');
    audible()?.say(['takeover'],2,.33);
  }
  s.feedback={label:ok?q.done:'Copilot · '+q.word,ok,until:s.elapsed+2.1};
  s.quick=null;s.command='';s.commandError=false;s.lastGood=s.elapsed;
  showText();instruments();
}
function commandActive(){return !!state.quick||state.stage==='rotate'||state.stage==='cue';}
function commandWord(){return state.quick?.word??(state.stage==='rotate'?'rotate':'flare');}

function cockpit(){
  const s=state;
  const cue=commandActive(),rotate=s.stage==='rotate',roll=s.stage==='rollout';
  $('cockpit').hidden=!cue;
  $('lines').hidden=cue||roll;
  $('rollout').hidden=!roll;
  $('panel').classList.toggle('prompt',cue);
  $('cockpit').classList.toggle('quick',!!s.quick);
  $('panel').classList.toggle('urgent',!!s.quick?.sink);
  $('channel').textContent=s.quick?.sink?'Alert':s.quick?'Crew':rotate?'Lift off':cue?'Flare':roll?'RWY 18':'ATC';
  if(roll){
    entry.setAttribute('aria-label','Touchdown. Automatic braking active.');
  }
  if(!cue)return;
  const word=commandWord().toUpperCase(),len=s.command.length;
  const ready=!s.commandError&&(s.quick|| (rotate?s.speed>=150:s.altitude<=36));
  $('cockpit').classList.toggle('rotate',rotate);
  const scale=document.querySelector('.cueScale').children;
  scale[0].textContent=rotate?'140 kt':'60 ft';
  scale[1].textContent=rotate?'Target 157 kt':'Target 22 ft';
  scale[2].textContent=rotate?'170 kt':'0 ft';
  $('command').innerHTML=Array.from(word,(c,i)=>'<b class="'+(i<len?'done':i===len?'cursor'+(s.commandError?' error':''):'')+'">'+(c===' '?'␣':c)+'</b>').join('')+
    '<kbd class="'+(len===word.length&&ready?'go':'')+'">Enter ↵</kbd>';
  entry.setAttribute('aria-label','Type '+word+(s.quick?', then press Enter before time runs out.':', then press Enter in the green zone.'));
  updateCue();
}
function updateCue(){
  const s=state;
  if(s.quick){
    const q=s.quick,left=Math.max(0,q.deadline-s.elapsed);
    $('needle').style.left=100*(1-left/q.seconds)+'%';
    $('height').textContent=left.toFixed(1)+' s';
    $('cueAction').textContent=s.commandError?'⌫  Correct typo':s.command===q.word?'Press Enter':q.reason;
    $('cueAction').style.color=s.commandError||left<1.5||q.sink?'var(--red)':'var(--green)';
    return;
  }
  if(s.stage==='rotate'){
    $('needle').style.left=clamp((s.speed-140)/30*100,0,100)+'%';
    $('height').textContent=Math.floor(s.speed)+' KT';
    $('cueAction').textContent=s.commandError?'Backspace to correct':s.command.length<6?'Type ROTATE':s.speed<150?'Wait for green':'Press Enter now';
    $('cueAction').style.color=s.commandError?'var(--red)':s.speed<150?'var(--gold)':'var(--green)';
    return;
  }
  $('needle').style.left=(100-s.altitude*100/60)+'%';
  $('height').textContent=Math.ceil(s.altitude)+' FT';
  $('cueAction').textContent=s.commandError?'Backspace to correct':s.command.length<5?'Type FLARE':s.altitude>36?'Wait for green':s.altitude<7?'Late · Press Enter':'Press Enter now';
  $('cueAction').style.color=s.commandError||s.altitude<7?'var(--red)':s.altitude>36?'var(--gold)':'var(--green)';
}
function cockpitKey(char){
  const s=state;
  const word=commandWord();
  if(s.commandError||s.command.length===word.length)return;
  if(char.toLowerCase()===word[s.command.length]){
    s.command+=char.toLowerCase();
    s.stability=Math.min(100,s.stability+2);
  }else{
    if(s.elapsed-s.cueTime<(s.quick?.78:.48)&&!s.command)return;
    s.commandError=true;
    disturb();
  }
  cockpit();
  instruments();
}
function disturb(){
  state.mistakes++;
  state.streak=0;
  state.lastError=state.elapsed;
  state.stability=Math.max(0,state.stability-16);
  state.jolt=Math.min(1.6,state.jolt+.87);
  if(landing)Approach.mistake(state);
  beep(189,.22);
}
function focusGame(){
  if (phase!=='end'&&!modal.open) entry.focus({preventScroll:true});
}
function newFlight() {
  film=null;
  recorder=flightRecorder();
  document.body.classList.toggle('ending',false);
  $('review').hidden=true;
  cameraPanel(false);
  comms?.stop();
  phase='ready';
  state={elapsed:0,altitude:1200,verticalSpeed:0,stability:100,jolt:0,progress:0,
    radioTime:0,mistakes:0,wrong:false,history:[],wpm:0,safeTime:0,streak:0,lastGood:0,lastError:-10};
  if(mode==='full')Object.assign(state,Route.init());
  else if(mode==='landing')Object.assign(state,Approach.init());
  else state.stage='cruise';
  Object.assign(state,{checks:new Set(),completed:0,gear:mode==='cruise'?0:1,gearTarget:mode==='cruise'?0:1,
    command:'',commandError:false,flaps:mode==='landing'});
  Object.assign(state,planFlight(mode));
  FlightCues.init(state);
  recorder.sample(state);
  state.power=mode==='full'?0:mode==='landing'?.36:.53;
  transcript=Transmissions.build(state.stage);
  refreshStage();
  $('modes').hidden=false;
  document.querySelector('.clock').hidden=true;
  modes.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
  paces.forEach(b=>b.disabled=false);
  lastTime=performance.now();
  entry.value='';
  showText();
  instruments();
  focusGame();
  engineSound();
}
// Keep the active word near the flight path. Only a completed space moves the line.
let previousWord=0;
function showText(){
  cockpit();
  if(commandActive()||state.stage==='rollout')return;
  const pos=state.progress;
  if(pos+125>transcript.length)transcript+=Transmissions.build(state.stage);
  const source=transcript;
  const start=pos?source.lastIndexOf(' ',pos-1)+1:0;
  const end=source.indexOf(' ',pos);
  const line=$('stream');
  $('past').textContent=source.slice(Math.max(0,start-68),start);
  $('typed').textContent=source.slice(start,pos);
  $('caret').className=state.wrong?'cursor error':'cursor';
  $('caret').textContent=source[pos]===' '?'␣':source[pos];
  $('tail').textContent=source.slice(pos+1,end);
  $('ahead').textContent=source.slice(Math.max(end,pos+1),pos+125);
  $('startTip').hidden=phase!=='ready';
  if(start!==previousWord||pos===0){
    line.getAnimations().forEach(animation=>animation.cancel());
    if(start>previousWord&&!reduced){
      const distance=start-previousWord;
      line.animate([{transform:'translateX('+distance+'ch)'},{transform:'translateX(0)'}],
        {duration:175,easing:'cubic-bezier(.22,.7,.24,1)'});
    }
    previousWord=start;
  }
  entry.setAttribute('aria-label','Transcribe '+source.slice(start,start+54).trim()+
    (state.wrong?'. Press Backspace to correct.':''));
}
function engineSound(){
  if(!sound&&!audio)return;
  if(!audio) {
    audio=new AudioContext();
    volume=audio.createGain();
    volume.gain.value=0;
    volume.connect(audio.destination);
    const background=audio.createGain();
    background.connect(volume);
    engineBus=audio.createGain();
    engineBus.connect(background);
    engine=createJetAudio(audio,engineBus);
    comms=createFlightAudio(audio,volume,background);
  }
  const replay=phase==='end'&&film.playing&&film.position<film.hit&&!modal.open&&!document.hidden;
  engineBus.gain.setTargetAtTime(phase!=='end'||replay?1:0,audio.currentTime,.03);
  if(!sound||phase==='end'||modal.open||document.hidden)comms.stop();
  if(sound&&audio.state==='suspended')audio.resume();
  updateSound();
  volume.gain.setTargetAtTime(sound&&(phase!=='end'||replay)&&!modal.open&&!document.hidden?.83:0,audio.currentTime,.085);
}
function updateSound(s=state){
  if(engine&&sound)engine(s.power,s.speed??240,s.reverse,s.altitude<=0,s.gear,s.flaps,s.rain,s.rough,s.quick?.word);
}
function updatePower(s,dt){
  const pace=clamp(s.wpm/target-1,-1,.45);
  s.reverse=s.stage==='rollout'&&s.rollTime>.85&&s.speed>55;
  if(s.stage==='takeoff'){
    s.power=clamp(s.throttle*.93,0,1);
    return;
  }
  const demand={rotate:.98,climb:.87+.24*pace,cruise:.53+.23*pace+s.verticalSpeed*.002,
    descent:.24+.17*pace,glide:.36+.22*pace,cue:.32,roundout:0,rollout:s.reverse?.68:0};
  if(s.quick?.word==='relight 2')demand.cruise=.31;
  if(s.elapsed<s.recoveryUntil)demand.cruise=.94;
  s.power+=(clamp(demand[s.stage],0,1)-s.power)*(1-Math.exp(-dt/1.35));
}
function beep(hz,seconds=.12){
  if(!sound||!audio)return;
  const osc=audio.createOscillator(), gain=audio.createGain(), now=audio.currentTime;
  osc.frequency.value=hz;
  gain.gain.setValueAtTime(.055,now);
  gain.gain.exponentialRampToValueAtTime(.0001,now+seconds);
  osc.connect(gain).connect(phase==='end'?audio.destination:volume);
  osc.start(now);osc.stop(now+seconds);
}
function typeCharacter(char){
  if(phase!=='ready'&&phase!=='flight')return;
  if(commandActive())return cockpitKey(char);
  if(state.wrong||state.stage==='rollout')return;
  const expected=transcript[state.progress%transcript.length].toLowerCase();
  if(char.toLowerCase()!==expected){
    if(phase==='ready'){
      state.firstHint=performance.now()+1300;
      setHint('Begin with '+transcript[0], 'var(--gold)');
      return;
    }
    state.wrong=true;
    disturb();
  }else{
    if(phase==='ready'){
      phase='flight';
      $('modes').hidden=true;
      document.querySelector('.clock').hidden=false;
      lastTime=performance.now();
      paces.forEach(b=>b.disabled=true);
      engineSound();
    }
    state.progress++;
    state.streak++;
    state.lastGood=state.elapsed;
    state.history.push(state.radioTime);
    if(state.streak>=3) state.stability=Math.min(100,state.stability+2);
  }
  showText();
  instruments();
}
function backspace(){
  if(commandActive()){
    if(state.commandError)state.commandError=false;
    else state.command=state.command.slice(0,-1);
    cockpit();
    return;
  }
  if(state.wrong){state.wrong=false;showText();instruments();}
}
entry.addEventListener('beforeinput',event=>{
  if(event.inputType==='deleteContentBackward'){event.preventDefault();backspace();}
  if(['insertFromPaste','insertFromDrop','insertReplacementText'].includes(event.inputType))event.preventDefault();
});
entry.addEventListener('input',event=>{
  if(event.isComposing)return;
  if(event.inputType==='insertText'&&event.data?.length===1) typeCharacter(event.data);
  entry.value='';
});
entry.addEventListener('compositionend',event=>{
  if(event.data?.length===1)typeCharacter(event.data);
  entry.value='';
});
window.addEventListener('keydown',event=>{
  if(event.metaKey||event.ctrlKey||event.altKey||event.isComposing)return;
  if(phase==='end'){
    if(event.key==='Escape'){
      event.preventDefault();
      if(event.repeat)return;
      if(modal.open)viewEnding();
      else if(!$('lens').hidden)cameraPanel(false);
      else openReport();
    }else if(event.key==='Enter' || event.key===' '){
      if(event.repeat||modal.open&&performance.now()-state.reportAt<650)event.preventDefault();
    }
    return;
  }
  if(event.key==='Escape'){
    if(!$('lens').hidden){event.preventDefault();cameraPanel(false);focusGame();return;}
    event.preventDefault();
    if(modal.open){if(phase!=='end')dismiss();}
    else showDialog('pause');
    return;
  }
  if(modal.open)return;
  if(event.key==='Enter'&&commandActive()&&!['BUTTON','A'].includes(event.target.tagName)){
    event.preventDefault();
    if(state.quick){
      if(!event.repeat&&!state.commandError&&state.command===state.quick.word)finishCheck(true);
      return;
    }
    if(!event.repeat&&(state.stage==='rotate'?Route.rotate(state):Approach.engage(state))){
      refreshStage();
      beep(820,.18);
      showText();
      instruments();
    }
    return;
  }
  if(event.key==='Backspace'){event.preventDefault();backspace();return;}
  if(event.repeat&&event.key.length===1){event.preventDefault();return;}
  if(event.key.length===1){
    if(event.target.tagName==='BUTTON'&&event.key===' ')return;
    event.preventDefault();
    cameraPanel(false);
    if(event.target!==entry)focusGame();
    typeCharacter(event.key);
  }
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)autoPause();if(audio)engineSound();});
window.addEventListener('blur',autoPause);
function autoPause(){
  if(phase==='flight')showDialog('pause');
  if(phase==='end'&&film.playing){
    film.playing=false;
    engineSound();
    playbackUI();
  }
}
$('sky').addEventListener('click',event=>{if(phase!=='end'&&!event.target.closest('button,a,#lens'))focusGame();});
paces.forEach(button=>button.addEventListener('click',()=>{
  if(phase!=='ready')return;
  target=Number(button.dataset.pace);
  paces.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  focusGame();
}));
$('soundBtn').onclick=()=>{
  sound=!sound;
  const name=sound?'Sound on':'Sound off';
  $('soundBtn').setAttribute('aria-label',name);
  $('soundBtn').title=name;
  $('soundBtn').setAttribute('aria-pressed',String(sound));
  $('audioIcon').setAttribute('href',sound?'#sound':'#silent');
  engineSound();
  if(sound&&phase!=='end'){
    if(phase==='ready')FlightCues.opening(state,audible());
    else if(state.quick)FlightCues.check(state,audible());
    else if(phase==='flight'&&state.stage==='glide'&&state.altitude>320)audible()?.say([state.arrival==='rain'?'wet':'final'],1);
    else beep(620);
  }
  focusGame();
};
$('pauseBtn').onclick=()=>showDialog('pause');
$('helpBtn').onclick=()=>showDialog('help');
function accuracy(){
  return state.progress?Math.round(100*state.progress/(state.progress+state.mistakes)):100;
}
function inBand(){return state.altitude>=900&&state.altitude<=1500;}
let recorder,film,zoom=1,zoomTarget=1,endTime=0;
function cameraPanel(open){
  $('lens').hidden=!open;
  $('cameraBtn').setAttribute('aria-expanded',String(open));
}
$('cameraBtn').onclick=()=>cameraPanel($('lens').hidden);
$('zoom').oninput=()=>{
  zoomTarget=Number($('zoom').value)/100;
  $('magnification').textContent=zoomTarget.toFixed(2)+'×';
};
$('resetZoom').onclick=()=>{$('zoom').value=100;$('zoom').oninput();};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#cameraBtn,#lens'))cameraPanel(false);});
function playbackUI(){
  const f=film;
  $('playIconUse').setAttribute('href',f.playing?'#pause':'#playIcon');
  $('playback').setAttribute('aria-label',f.playing?'Pause replay':'Play replay');
  let label='Final moments';
  if(f.touchdown!==null)label=f.position<f.touchdown?'Final approach':f.position<f.touchdown+2?'Touchdown':'Rollout';
  if(f.crash&&f.position>=f.hit&&!reduced)label='Slow motion';
  $('sceneLabel').textContent=f.position>=f.length?'Final frame':label;
  $('position').textContent=f.position.toFixed(1)+' / '+f.length.toFixed(1)+' s';
  $('seek').value=f.position;
}
function viewEnding(play=false){
  if(modal.open)modal.close();
  film.initial=false;
  film.playing=play;
  film.position=play?0:film.length;
  lastTime=performance.now();
  $('review').hidden=false;
  playbackUI();
  engineSound();
  $('playback').focus();
}
function openReport(){
  film.initial=false;
  film.playing=false;
  $('review').hidden=true;
  cameraPanel(false);
  showDialog('end');
}
$('closeReport').onclick=()=>viewEnding();
$('watch').onclick=()=>viewEnding(true);
$('reportBtn').onclick=openReport;
$('retryBtn').onclick=newFlight;
$('playback').onclick=()=>{
  film.initial=false;
  film.playing=!film.playing;
  if(film.position>=film.length)film.position=0;
  lastTime=performance.now();
  engineSound();
  playbackUI();
};
$('seek').oninput=()=>{
  film.playing=film.initial=false;
  film.position=Number($('seek').value);
  engineSound();playbackUI();
};
function impactSound(){
  if(!audible())return;
  engineBus.gain.setTargetAtTime(0,audio.currentTime,.024);
  volume.gain.cancelScheduledValues(audio.currentTime);
  volume.gain.setValueAtTime(.74,audio.currentTime);
  comms.impact();
}
function finishFlight(){
  phase='end';
  entry.blur();
  cameraPanel(false);
  endTime=visualTime;
  film=recorder.finish(state,reduced);
  document.body.classList.toggle('ending',true);
  $('review').hidden=false;
  $('seek').max=String(film.length);
  engineSound();
  playbackUI();
  if(film.crash&&(film.hit===film.lead||reduced))impactSound();
  if(reduced){
    film.position=film.crash?Math.max(film.hit,film.length-1.2):film.length;
    if(!film.crash)openReport();
  }
}
function renderEnding(dt){
  const f=film;
  if(f.playing){
    const previous=f.position;
    f.position=Math.min(f.length,f.position+Math.min(dt,.1));
    if(f.crash&&previous<f.hit&&f.position>=f.hit)impactSound();
    if(f.position>=f.length){
      f.playing=false;
      if(f.initial)openReport();
      else engineSound();
    }
    playbackUI();
  }
  const t=f.position;
  const clock=endTime+Math.min(t-f.lead,f.hit-f.lead)+Math.max(0,t-f.hit)*(f.crash?.35:1);
  const view=f.at(t);
  if(f.playing&&t<f.hit&&sound&&performance.now()-lastPanel>90){
    updateSound(view);
    lastPanel=performance.now();
  }
  displayScene(view,clock,reduced,zoom);
}
function showDialog(kind) {
  if(modal.open)return;
  cameraPanel(false);
  activeDialog=kind;
  const s=state,end=kind==='end',help=kind==='help',ground=s.altitude<=0;
  const won=s.outcome?s.outcome.success:!ground&&inBand();
  const proceed=end&&mode==='cruise'&&won;
  modal.classList.toggle('report',end);
  modal.classList.toggle('won',!!won);
  $('closeReport').hidden=$('watch').hidden=!end;
  $('kicker').textContent=(end?'Flight report':help?'Flight briefing':'Cape Meridian')+' · '+(s.route?'North Bay to Cape Meridian':landing?'Runway 18':'Type2Fly');
  $('title').textContent=end?(s.outcome?s.outcome.title:ground?'Altitude lost':won?'Cruise complete':'Below safe altitude'):help?'How to fly':'Flight paused';
  if(end){
    s.reportAt=performance.now();
    $('kicker').textContent='Flight report  ·  '+(won?'Complete':film.crash?'Impact':'Incomplete');
    $('details').innerHTML=reportMarkup(s,won,film,mode,landing,accuracy(),s.night);
    if(!film.reported&&!film.crash)beep(won?880:160,.32);
    film.reported=true;
  }else{
    const instructions=s.route?
      '<p><strong>Takeoff.</strong> Type the clearance to accelerate the A380. Allow for slower power changes. At 140 kt, type <strong>ROTATE</strong>. Press Enter in green between 150 and 170 kt.</p><p><strong>Climb and cruise.</strong> Resume typing to reach 900 ft before the first headland. Keep 900–1,500 ft for a minute. Use Backspace to fix errors.</p><p><strong>Descent.</strong> Match your pace to the descending marker. Type faster when low and ease off when high.</p><p><strong>Landing.</strong> At 60 ft type <strong>FLARE</strong>. Press Enter near 22 ft. Keep typing until touchdown. Braking is automatic.</p>':
      landing?
      '<p>Type the radio message at your target WPM. Match the descending height marker. <strong>Low?</strong> Speed up. <strong>High?</strong> Ease off. Use Backspace to fix mistakes, then type cleanly to recenter.</p><p>At <strong>60 ft</strong>, the radio pauses. Type <strong>FLARE</strong> and press <strong>Enter</strong> in the green zone, ideally at 22 ft. This raises the nose and softens touchdown.</p><p>Resume at the highlighted letter. Stay centered until the wheels touch. Braking is automatic.</p>':
      '<p>Type the radio message for <strong>60 seconds</strong>. Match your target to hold altitude. Finish between <strong>900 and 1,500 ft</strong>.</p><p>A typo rocks the wings. Press Backspace and type the correct letter. A clean streak restores stability.</p>';
    $('details').innerHTML=(help?instructions+(mode!=='landing'?'<p><strong>Crew checks.</strong> Type the highlighted command including spaces and press Enter before time runs out. Miss it and the copilot steps in at a cost of 20 stability points. Resume the radio where you stopped.</p><p><strong>Red alerts.</strong> Type the recovery command and press Enter. A missed alert ends the flight. Use Backspace to correct a typo. These are arcade controls.</p>':'')+'<p>Capitals are optional. Type a space for ␣. Press Esc to pause.</p><p><strong>Audio.</strong> The speaker enables tower calls, cockpit warnings and spoken landing heights. Keep typing the on-screen message. Reduced motion disables lightning and crash effects.</p>':
      '<p>'+(phase==='ready'?'Start typing to begin.':'Your flight and typing position are saved.')+'</p>')+
      '<label><input id="motion" type="checkbox" '+(reduced?'checked':'')+'> Reduce motion and disable flashes</label>';
    $('motion').onchange=e=>reduced=e.target.checked;
  }
  $('primary').textContent=proceed?'Start approach':end?(s.route?'Fly again':landing?'Retry landing':'Retry cruise'):phase==='flight'?'Resume flight':'Ready to fly';
  $('secondary').hidden=(end&&!proceed)||phase==='ready';
  $('secondary').lastChild.textContent=proceed?'Retry cruise':'Restart';
  modal.showModal();
  $('primary').focus();
  comms?.stop();
  if(volume) volume.gain.setTargetAtTime(0,audio.currentTime,.04);
}
function dismiss(restart=false){
  modal.close();
  entry.blur();
  lastTime=performance.now();
  if(!restart&&activeDialog==='end'&&mode==='cruise'&&!state.outcome&&inBand())selectFlight('landing');
  else if(restart||activeDialog==='end')newFlight();
  else {focusGame();engineSound();}
}
$('primary').onclick=()=>dismiss();
$('secondary').onclick=()=>dismiss(true);
modal.addEventListener('cancel',event=>event.preventDefault());

function step(dt){
  const s=state;
  if(mode==='cruise')dt=Math.min(dt,60-s.elapsed);
  s.elapsed+=dt;
  if(!commandActive()&&s.stage!=='rollout')s.radioTime+=dt;
  // Keep eight seconds of history through transitions between pace windows.
  const windowSeconds=s.stage==='cruise'?8:4;
  while(s.history.length&&s.history[0]<=s.radioTime-8)s.history.shift();
  const count=s.history.filter(time=>time>s.radioTime-windowSeconds).length;
  s.wpm=12*count/Math.min(windowSeconds,Math.max(s.radioTime,1));
  s.jolt*=Math.exp(-dt*2.1);
  // Maintain the trimmed path while the pilot handles a short command.
  updateWeather(s,dt);
  if(s.quick)s.lastGood=s.elapsed;
  const before=s.stage,prevAltitude=s.altitude;
  if(s.route)Route.step(s,dt,s.quick?1:s.wpm/target);
  else if(landing)Approach.step(s,dt,s.wpm/target);
  else Route.cruise(s,dt,s.quick?1:s.wpm/target);
  if(!s.outcome)checklistStep(s,dt);
  updatePower(s,dt);
  FlightCues.tick(s,{altitude:prevAltitude},audible());
  if(before!==s.stage){
    refreshStage();
    if(s.stage==='cue')audible()?.tone('chime');
    showText();
    instruments();
  }
  if(s.outcome||(mode==='cruise'&&s.elapsed>=60)){
    finishFlight();
  }else recorder.sample(s);
}
function setHint(text,color){
  if($('hint').lastElementChild.textContent!==text)$('hint').lastElementChild.textContent=text;
  $('hint').style.color=color;
  $('hint').hidden=['Steady on course','Hold your pace','Start typing to fly','Braking automatically'].includes(text);
}
function drawTape(el,val,interval,altitude){
  const canvas=el.querySelector('canvas');
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(canvas.width!==w*2||canvas.height!==h*2){canvas.width=w*2;canvas.height=h*2;}
  const ctx=canvas.getContext('2d');
  ctx.setTransform(2,0,0,2,0,0);
  ctx.clearRect(0,0,w,h);
  ctx.fillStyle='white';ctx.font='500 12px Plex, monospace';
  ctx.textAlign=altitude?'left':'right';
  ctx.shadowColor='#082338';ctx.shadowBlur=5;
  const gap=h/16;
  const x=altitude?5:95;
  for(let k=-9;k<=9;k++){
    const n=Math.floor(val/interval)+k;
    if(n<0)continue;
    const y=h/2+(val/interval-n)*gap;
    const major=n%5===0;
    ctx.globalAlpha=clamp((h/2-Math.abs(y-h/2))/(h*.2),0,1)*.96;
    const mark=n*interval;
    const onPath=['descent','glide'].includes(state.stage)?Math.abs(mark-state.goal)<=interval*2:mark>=900&&mark<=1500;
    const takeoff=['takeoff','rotate'].includes(state.stage);
    ctx.fillStyle=(altitude?onPath:takeoff&&mark>=150&&mark<=170)?'#93ffcb':'white';
    ctx.fillRect(x,y,(altitude?1:-1)*(major?18:8),major?2:1.5);
    ctx.fillStyle='white';
    if(major&&Math.abs(y-h/2)>26)ctx.fillText(String(n*interval),x+(altitude?25:-25),y+4);
  }
  if(altitude&&['descent','glide'].includes(state.stage)){
    const level=clamp(h/2+(val-state.goal)/interval*gap,7,h-7);
    ctx.globalAlpha=1;
    ctx.fillStyle='white';
    ctx.strokeStyle='#0d6755';
    ctx.lineWidth=2;
    ctx.beginPath();
    ctx.moveTo(15,level);ctx.lineTo(8,level-6);ctx.lineTo(1,level);ctx.lineTo(8,level+6);
    ctx.closePath();ctx.fill();ctx.stroke();
  }
  el.querySelector('b').textContent=Math.round(val).toLocaleString('en-US');
}
function landingHUD(s,bad){
  const cue=commandActive(),rotate=s.stage==='rotate',roll=s.stage==='rollout',flared=s.stage==='roundout';
  const delta=s.altitude-s.goal;
  const off=Math.abs(delta)>10;
  const left=Math.max(0,-s.along);
  $('time').textContent=roll?'Rollout · '+Math.max(0,Math.ceil(Approach.runway.length-s.along))+' m':cue?'Flare':flared?'Touchdown zone':'RWY 18  ·  '+Math.ceil(left)+' m';
  $('band').firstChild.textContent=roll?'Runway ':cue?'Flare target ':flared?'Descent ':'Glide target ';
  $('band').lastElementChild.textContent=roll?'18':cue?'22 FT':flared?Math.round(-60*s.verticalSpeed)+' FT/MIN':Math.round(s.goal)+' FT';
  let label='On glide path',hint='Hold your pace',color='var(--green)';
  if(roll){label=s.reverse?'Reverse thrust':s.rollTime<1?'Touchdown':'Braking';hint='Braking automatically';}
  else if(cue){
    updateCue();
    label='Flare · '+Math.ceil(s.altitude)+' ft';
    color=s.altitude>36?'var(--gold)':s.altitude<7?'var(--red)':color;
    hint=s.commandError?'⌫  Backspace to correct':'Press Enter in green';
  }else if(s.wrong){label='Turbulence';color='var(--red)';hint='⌫  Backspace to correct';}
  else if(s.offset>2){label='Drifting right';color='var(--gold)';hint='Type cleanly to recenter';}
  else if(flared){label='Nose up';hint='Resume the radio message';}
  else if(off){label=delta>0?'High · Slow down':'Low · Speed up';hint=delta>0?'Ease your pace':'Pick up the pace';color='var(--gold)';}
  else if(bad){label='Turbulence';hint='Keep a clean streak';color='var(--gold)';}
  else if(s.altitude<105){hint='At 60 ft type FLARE + Enter';}
  else if(s.elapsed>2&&s.wpm>target*1.15){hint='Ease your pace';color='var(--gold)';}
  else if(s.elapsed>2&&s.wpm<target*.85){hint='Pick up the pace';color='var(--gold)';}
  $('flightState').lastElementChild.textContent=label;
  $('flightState').style.setProperty('--status',color);
  if(phase==='ready')setHint(s.firstHint>performance.now()?'Begin with '+transcript[0]:'Match pace · FLARE at 60 ft','var(--gold)');
  else setHint(hint,s.wrong&&!cue?'var(--red)':color);
  drawTape(tapes[0],s.speed,2,false);
  drawTape(tapes[1],s.altitude,5,true);
}
function routeHUD(s,bad){
  const left=Math.ceil(Route.remaining(s));
  const late=s.stage==='rotate'&&(s.speed>164||left<35);
  const slow=s.elapsed>2&&s.wpm<target*.84;
  let title,label,hint,color='var(--green)',name,value;
  switch(s.stage){
    case 'takeoff':
      title='Takeoff · '+left+' m';
      name='Rotation cue';value='140 KT';
      label=phase==='ready'?'A380 · RWY 18':'Takeoff roll';
      hint=phase==='ready'?'Type to accelerate':slow?'Pick up the pace':'At 140 kt type ROTATE';
      if(slow||phase==='ready')color='var(--gold)';
      break;
    case 'rotate':
      updateCue();
      title='Rotate · '+left+' m';
      name='Lift off';value='150–170 KT';
      label='Rotate';
      hint=s.commandError?'⌫  Backspace to correct':'Press Enter in green';
      if(late||s.commandError)color='var(--red)';
      break;
    case 'climb':
      title='Climb · '+Math.max(0,Math.round(Route.cruiseStart-s.travel))+' m';
      name='Target';value='1,200 FT';
      label=s.climbTime<3?'Airborne':s.verticalSpeed<0?'Losing height':'Climb';
      hint=slow?'Pick up the pace':'Reach 900 ft before cruise';
      if(slow)color='var(--gold)';
      break;
    case 'cruise':
      title='Cruise · '+Math.ceil(60-s.cruiseTime)+' s';
      name='Safe altitude';value='900–1,500 FT';
      label=s.gust?'Coastal gust':s.altitude<900?'Low altitude':s.verticalSpeed< -5?'Descending':s.verticalSpeed>5?'Climbing':'Level flight';
      hint=s.gust?'Keep typing':s.verticalSpeed< -5?'Pick up the pace':s.cruiseTime>54?'Descent ahead':'Hold your pace';
      if(s.gust||s.verticalSpeed< -5)color='var(--gold)';
      if(s.altitude<900)color='var(--red)';
      break;
    case 'descent':
      title='Descent · '+Math.ceil(Approach.runway.threshold-s.travel)+' m';
      name='Glide target';value=Math.round(s.goal).toLocaleString('en-US')+' FT';
      label='Descending';hint='Match your target pace';
      if(Math.abs(s.altitude-s.goal)>45){
        const high=s.altitude>s.goal;
        label=high?'High':'Low';hint=high?'Ease your pace':'Pick up the pace';color='var(--gold)';
      }
      break;
  }
  if(s.stage!=='rotate'&&bad){
    label=s.stage==='takeoff'?'Power loss':'Turbulence';
    hint=s.wrong?'⌫  Backspace to correct':'Keep a clean streak';
    color='var(--red)';
  }
  if(phase==='ready'&&s.firstHint>performance.now())hint='Begin with '+transcript[0];
  $('time').textContent=title;
  $('band').firstChild.textContent=name+' ';
  $('band').lastElementChild.textContent=value;
  $('flightState').lastElementChild.textContent=label;
  $('flightState').style.setProperty('--status',color);
  setHint(hint,color);
  drawTape(tapes[0],s.speed,2,false);
  drawTape(tapes[1],s.altitude,s.altitude<120?5:20,true);
}
function instruments(){
  const s=state;
  const left=Math.ceil(60-s.elapsed);
  $('time').textContent=left===60?'01:00':'00:'+String(left).padStart(2,'0');
  $('weather').textContent=s.weather;
  $('weather').classList.toggle('rough',s.gust||s.rain>.5);
  $('thrust').textContent=(s.reverse?'REV ':'THR ')+Math.round(s.power*100)+'%';
  $('wpm').textContent=Math.round(s.wpm);
  $('accuracy').textContent=accuracy()+'%';
  $('stability').textContent=s.stability+'%';
  bars.forEach((bar,i)=>bar.style.background=i*10<s.stability?(s.stability>=70?'var(--green)':'var(--gold)'):'#314655');
  const bad=s.wrong||s.elapsed-s.lastError<1.15;
  $('hint').firstElementChild.style.display=phase==='ready'?'block':'none';
  if(s.quick)updateCue();
  const message=s.feedback?.until>s.elapsed&&!bad?s.feedback:null;
  if(s.quick||message){
    const status=s.quick?.sink?s.quick.reason:s.quick?'Crew check':message.label;
    const color=s.quick?.sink?'var(--red)':s.quick||!message.ok?'var(--gold)':'var(--green)';
    $('flightState').lastElementChild.textContent=status;
    $('flightState').style.setProperty('--status',color);
    setHint(s.quick?.sink?'Recover · Type + Enter':s.quick?'Type the command + Enter':'Resume radio',color);
    if(s.route){
      $('time').textContent=s.stage+' · '+s.completed+' / '+s.events.length;
      if(s.stage==='descent')$('band').lastElementChild.textContent=Math.round(s.goal).toLocaleString('en-US')+' FT';
    }
    drawTape(tapes[0],s.speed??240,2,false);
    drawTape(tapes[1],s.altitude,20,true);
    return;
  }
  if(landing)return landingHUD(s,bad);
  if(s.route)return routeHUD(s,bad);
  let label='Level flight',color='var(--green)';
  if(bad){label='Turbulence';color='var(--red)';}
  else if(s.gust){label='Turbulence';color='var(--gold)';}
  else if(s.verticalSpeed < -6){label=s.altitude<900?'Low altitude':'Descending';color=s.altitude<900?'var(--red)':'var(--gold)';}
  else if(s.verticalSpeed > 5)label=s.altitude>=1200?'Climbing':'Recovering';
  else if(!inBand()){label='Below safe band';color='var(--red)';}
  $('flightState').lastElementChild.textContent=label;
  $('flightState').style.setProperty('--status',color);
  if(phase==='ready')setHint(state.firstHint>performance.now()?'Begin with '+transcript[0]:'Start typing to fly','var(--gold)');
  else if(s.wrong)setHint('⌫  Backspace to correct','var(--red)');
  else if(s.verticalSpeed < -6)setHint('Pick up the pace','var(--gold)');
  else if(s.verticalSpeed > 5)setHint(s.altitude>=1200?'Strong pace':'Climbing back','var(--green)');
  else if(s.stability<100)setHint('Keep a clean streak','var(--gold)');
  else setHint('Steady on course','var(--green)');
  drawTape(tapes[0],240+clamp(s.verticalSpeed*.13,-15,12),2,false);
  drawTape(tapes[1],s.altitude,20,true);
}
let lastPanel=0;
function animate(now){
  const dt=Math.max(0,(now-lastTime)/1000);
  lastTime=now;
  if(!modal.open&&document.visibilityState!=='hidden'){
    zoom+=(zoomTarget-zoom)*(reduced?1:1-Math.exp(-dt*12));
    if(phase==='flight'){
      let remaining=dt;
      while(remaining>0&&phase==='flight'){
        const slice=Math.min(remaining,1/60);
        step(slice);
        remaining-=slice;
      }
    }
    if(phase==='end'){
      renderEnding(dt);
      requestAnimationFrame(animate);
      return;
    }
    visualTime+=Math.min(dt,.1);
    if(now-lastPanel>90){
      instruments();
      if(phase==='flight')updateSound();
      lastPanel=now;
    }
    displayScene(state,visualTime,reduced,zoom);
  }
  requestAnimationFrame(animate);
}
newFlight();
displayScene=createScene($('world'));
requestAnimationFrame(animate);
