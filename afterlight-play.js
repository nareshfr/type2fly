'use strict';

const afterlightSignals = [
  ['VEIL RELAY','The upper crossing is clear. Bring the drive up gently and hold the centre of the channel.'],
  ['WEATHER ARRAY','Rain is drifting east along the landing decks. Visibility improves above the transit line.'],
  ['PELAGIA ARCHIVE','The jellyfish projection will continue until dawn. No maintenance crew is scheduled.'],
  ['MIDNIGHT EXCHANGE','A maintenance beacon is still drawing power below the western bridge. Keep the channel open.'],
  ['ARCHIVED VOICE','The city used to leave its lights on for the last flight home. The timers never changed.'],
  ['NAVIGATION ARRAY','The next platform is vacant. Follow the outer lights until the towers begin to thin.'],
  ['AMBER WEATHER','Dust is lifting from the old causeway. The last illuminated span marks the way through.'],
  ['UNIDENTIFIED SIGNAL','If the relay goes quiet, keep transmitting. Something farther along is still listening.'],
  ['HALCYON SERVICE','An archived forecast reports clear skies. The recording predates the last power failure.'],
  ['LOWER TRANSIT','The lift shafts have been sealed. Watch for the guide lamps on the surviving span.']
];

function createAfterlightPlay(craft, resetWorld, playback, redraw) {
  const hud=document.querySelector('#pilot-hud');
  const panel=document.querySelector('#pilot-panel');
  const action=document.querySelector('#pilot-action');
  const instructions=document.querySelector('#pilot-instructions');
  const source=document.querySelector('#pilot-source');
  const passage=document.querySelector('#pilot-passage');
  const readout=document.querySelector('#pilot-readout');
  const entry=document.querySelector('#pilot-entry');
  const restart=document.querySelector('#pilot-restart');
  const testing=document.querySelector('#district-testing');
  restart.hidden=true;
  let status='ready', signal=0, cursor=0, correct=0, errors=0, streak=0;
  let time=0, recent=[], mistake=false, lastGood=0, energy=74, speed=0, lift=0, wpm=0;
  let startDistance=0, distance=0;
  const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
  const damp=(value,target,dt,tau)=>value+(target-value)*(1-Math.exp(-dt/tau));
  function text() {
    const [station,message]=afterlightSignals[signal];
    let a=cursor,b=cursor;
    while(a>0 && cursor-a<21)a--;
    while(b<message.length && b-cursor<66)b++;
    source.textContent=station+(mistake?'  /  BACKSPACE TO CORRECT':streak>=32?'  /  FLOW':'');
    const typed=document.createElement('span');
    typed.textContent=message.slice(a,cursor);
    typed.className='pilot-typed';
    const caret=document.createElement('mark');
    caret.textContent=message[cursor]===' '?'␣':message[cursor];
    caret.className=mistake?'pilot-error':'';
    passage.replaceChildren(typed,caret,document.createTextNode(message.slice(cursor+1,b)));
    entry.setAttribute('aria-label','Type transmission. '+message);
  }
  function visibility() {
    hud.hidden=status!=='running';
    testing.hidden=status!=='ready';
    restart.hidden=status!=='paused';
    panel.hidden=status==='running';
    playback(status!=='running');
    if(status==='running')entry.focus({preventScroll:true});
    else action.focus({preventScroll:true});
  }
  function start() {
    if(status!=='paused'){
      resetWorld();
      signal=cursor=correct=errors=streak=time=speed=lift=wpm=distance=0;
      startDistance=0;
      energy=74;
      recent=[];
      mistake=false;
      lastGood=0;
    }
    status='running';
    text();
    visibility();
    redraw();
  }
  action.onclick=start;
  document.querySelector('#pilot-restart').onclick=()=>{ status='ready';start(); };
  function toggle() {
    if(status==='paused'){ start();return; }
    if(status!=='running')return;
    status='paused';
    action.textContent='Resume';
    instructions.textContent='Your run is paused.';
    visibility();
  }
  function type(key) {
    if(key==='Backspace'){mistake=false;text();return;}
    if(mistake)return;
    if(key.toLowerCase()!==afterlightSignals[signal][1][cursor].toLowerCase()){
      errors++;
      streak=0;
      energy=Math.max(0,energy-5.5);
      mistake=true;
    }else{
      cursor++;
      correct++;
      streak++;
      recent.push(time);
      lastGood=time;
      energy=Math.min(100,energy+1.35);
      if(cursor===afterlightSignals[signal][1].length){
        cursor=0;
        signal=(signal+1)%afterlightSignals.length;
      }
    }
    text();
  }
  window.addEventListener('keydown',ev=>{
    if(ev.key==='Escape' && (status==='running'||status==='paused')){
      ev.preventDefault();if(!ev.repeat)toggle();return;
    }
    if(status!=='running'||ev.ctrlKey||ev.metaKey||ev.altKey||ev.isComposing)return;
    if(ev.target.closest('button,a'))return;
    if(ev.key==='Backspace'||ev.key.length===1){
      ev.preventDefault();
      if(!ev.repeat)type(ev.key);
    }
  });
  entry.addEventListener('beforeinput',ev=>{
    ev.preventDefault();
    if(status!=='running')return;
    if(ev.inputType==='deleteContentBackward') type('Backspace');
    if(ev.inputType==='insertText' && ev.data?.length===1)type(ev.data);
  });
  window.addEventListener('blur',()=>{if(status==='running')toggle();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&status==='running')toggle();});
  document.querySelector('#city').onclick=()=>{if(status==='running')entry.focus();};
  function update(dt,position) {
    distance=position-startDistance;
    if(status!=='running')return 0;
    time+=dt;
    while(recent.length&&recent[0]<time-5)recent.shift();
    wpm=12*recent.length/Math.min(5,Math.max(2,time));
    const pace=clamp(wpm/(31+Math.min(15,distance/800)),0,1.65);
    if(time-lastGood>2.7)energy=Math.max(0,energy-dt*(4+Math.min(3,distance/1200)));
    speed=damp(speed,9+pace*28+(streak>=32?4:0),dt,1.05);
    lift=damp(lift,clamp((energy-55)*.115,-7,5),dt,1.25);
    const accuracy=Math.round(100*correct/Math.max(1,correct+errors));
    readout.textContent=Math.round(wpm)+' WPM  ·  '+(correct+errors?accuracy:100)+'% accuracy  ·  '+
      Math.round(speed*3.6)+' km/h  ·  '+Math.round(energy)+'% stability  ·  '+(distance/1000).toFixed(2)+' km';
    if(energy<=0){
      status='ended';
      action.textContent='Restart run';
      instructions.textContent='Drive offline. '+(distance/1000).toFixed(2)+' km · '+accuracy+'% accuracy · '+Math.round(correct*12/time)+' average WPM.';
      visibility();
      return 0;
    }
    return speed;
  }
  text();
  panel.hidden=false;
  return { craft, update, toggle, lift:()=>lift, speed:()=>speed, stats:()=>({status,wpm,energy,speed,lift,correct,errors,distance}) };
}
