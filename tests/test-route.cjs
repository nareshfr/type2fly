const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const el=()=>({dataset:{},style:{setProperty(){}},classList:{toggle(){}},children:[],
  setAttribute(){},addEventListener(){},focus(){},blur(){},getAnimations(){return []},animate(){},
  appendChild(x){return x},firstChild:{},lastChild:{},firstElementChild:{style:{}},lastElementChild:{},
  showModal(){this.open=true},close(){this.open=false},getContext(){return new Proxy({},{get:()=>()=>{}})},querySelector(){return el()}});
const elements=new Map();
const get=id=>{if(!elements.has(id))elements.set(id,el());return elements.get(id)};
const events={};
get('.cueScale').children=[el(),el(),el()];
const sandbox=vm.createContext({performance,console,matchMedia:()=>({matches:false}),document:{
 getElementById:get,createElement:el,querySelector:get,body:el(),querySelectorAll:()=>[],addEventListener(){}},
 window:{addEventListener(k,f){events[k]=f}},createScene:()=>()=>{},requestAnimationFrame(){}});
for(const file of ['approach','route','communications','transmissions','finale','impact','flight'])vm.runInContext(fs.readFileSync(__dirname+'/../'+file+'.js','utf8'),sandbox);
const game=vm.runInContext(`({
 start(name,pace){target=pace;selectFlight(name)},
 get film(){return film},get state(){return state},openReport,viewEnding,get phase(){return phase},step,showDialog,dismiss,instruments,
 next(){return commandActive()?commandWord()[state.command.length]:transcript[state.progress%transcript.length]},
})`,sandbox);
const press=key=>events.keydown({key,preventDefault(){},target:{tagName:'INPUT'}});
function run(mode,pace,scenario='normal'){
 game.start(mode,pace);
 const s=game.state,visited=[];
 let next=0,dt=1/60;
 let lastCheck,radio,saved,errors=0,reverseSeen=false;
 for(let frame=0;frame<300/dt&&game.phase!=='end';frame++){
   const stage=s.stage;
   const cue=stage==='rotate'||stage==='cue';
   if(visited.at(-1)!==stage){
     visited.push(stage);
     if(cue){saved=s.progress;next=s.elapsed+.65;}
     if(stage==='cruise'&&mode==='full')assert.ok(s.altitude>=900);
   }
   if(s.quick){
     if(s.quick.sink&&s.elapsed-s.cueTime>1.4){
       assert.ok(s.verticalSpeed<0&&Math.abs(s.bankBias)>.02);
     }
     if(lastCheck!==s.quick){
       lastCheck=s.quick;saved=s.progress;radio=s.radioTime;next=s.elapsed+.6;
     }
     assert.equal(s.radioTime,radio);
     assert.equal(s.progress,saved);
     if((scenario!=='assist'||s.quick.sink)&&!(scenario==='emergency'&&s.quick.sink)&&s.elapsed>=next){
       if(scenario==='correct'&&s.command.length===2){
         press('z');assert.ok(s.commandError);press('Backspace');
       }
       press(game.next()??'Enter');
       next=s.elapsed+12/pace;
     }
   }else if(cue){
     assert.equal(s.progress,saved);
     if(stage==='rotate'&&scenario==='miss'){}
     else if(game.next()&&s.elapsed>=next){
       if(scenario==='correct'&&errors<1&&s.command.length===2){press('x');assert.equal(s.commandError,true);press('Backspace');errors++;}
       press(game.next());next=s.elapsed+12/pace;
     }else if(!game.next()&&(stage==='rotate'?s.speed>=157:s.altitude<=22)){
       press('Enter');assert.equal(s.progress,saved);next=s.elapsed+.28;
     }
   }else if(stage!=='rollout'&&s.elapsed>=next){
     if(!(scenario==='idle'&&s.progress>0||scenario==='noClimb'&&stage==='climb'||scenario==='noCruise'&&stage==='cruise')){
       press(game.next());next+=12/pace;
     }
   }
   const prev=s.travel,alt=s.altitude;
   game.step(dt);
   assert.ok(Number.isFinite(s.power)&&s.power>=0&&s.power<=1,'thrust outside range');
   if(s.reverse){
     assert.equal(s.stage,'rollout');
     assert.ok(s.speed>55);
     if(s.power>.6)reverseSeen=true;
   }
   if(frame%6===0)game.instruments();
   if(s.route){
      assert.ok(s.travel>=prev-1e-6 && s.travel-prev<2.1,'travel '+[stage,s.travel,prev]);
      assert.ok(Math.abs(s.altitude-alt)<2.1,'height '+[stage,alt,s.altitude]);
   }
 }
 if(s.outcome?.success&&mode==='full'){
   assert.equal(s.checks.size,7);assert.equal(s.completed,scenario==='assist'?2:7);
   assert.equal(s.gear,1);assert.ok(s.flaps);
 }
 if(mode==='cruise'&&scenario==='normal')assert.equal(s.completed,4);
 if(scenario==='normal'&&mode!=='landing')assert.equal(s.recovered,2);
 if(scenario==='assist')assert.equal(s.assists,5);
 assert.equal(game.phase,'end');
 if(s.outcome?.success&&mode!=='cruise'){
    const expected=[1000,500,400,300,200,100,50,40,30,20,10,5].filter(h=>mode==='full'||h<=300);
    const called=[...s.heard].filter(k=>k.startsWith('height')).map(k=>Number(k.slice(6)));
    assert.deepEqual(called,expected,'height calls should follow the descent');
    assert.ok(s.heard.has('reverse')&&s.heard.has('exit'));
    assert.ok(reverseSeen&&!s.reverse&&s.power<.01,'reverse thrust must engage and decay');
    assert.ok(s.touch.along>=0&&s.touch.along<=900);
    assert.ok(s.along<3600&&s.along>s.touch.along+1000,'runway stopping distance');
 }
 const f=game.film;
 assert.equal(f.crash,!!s.outcome?.impact);
 if(scenario==='emergency'){
   assert.ok(f.crash&&f.hit>f.lead);
   assert.equal(f.at(f.hit).altitude,0);
   assert.ok(f.at(f.hit+.6).blast>0);
 }
 if(scenario==='idle')assert.equal(f.crash,false);
 if(s.outcome?.success&&mode!=='cruise'){
   assert.ok(f.at(0).altitude>0);
   assert.equal(f.at(f.touchdown+.15).stage,'rollout');
   assert.equal(f.at(f.length).speed,0);
 }
 const progress=s.progress;
 game.openReport();assert.ok(get('modal').open);
 game.viewEnding();assert.ok(!get('modal').open);
 assert.equal(f.position,f.length);
 game.openReport();game.viewEnding(true);
 assert.equal(f.position,0);assert.equal(s.progress,progress);
 game.openReport();
 console.log(mode,pace,scenario,visited.join(' '),s.elapsed.toFixed(1),get('title').textContent);
 game.dismiss(true);
 return s;
}
for(const pace of [25,40,55]){
 const s=run('full',pace);
 assert.ok(s.outcome.success);
 assert.ok(s.safeTime>54&&s.safeTime<=60.02);
 assert.equal(s.speed,0);
}
assert.equal(run('cruise',40,'emergency').outcome.title,'Recovery missed');
assert.equal(run('full',40,'emergency').outcome.title,'Recovery missed');
assert.ok(run('full',40,'assist').outcome.success);
assert.ok(run('full',40,'correct').outcome.success);
assert.equal(run('full',25,'miss').outcome.title,'Missed rotation');
assert.equal(run('full',40,'idle').outcome.success,false);
assert.equal(run('full',40,'noClimb').outcome.success,false);
assert.equal(run('full',40,'noCruise').outcome.success,false);
assert.ok(run('landing',40).outcome.success);
assert.equal(run('cruise',40).elapsed,60);
// Reproducible schedule stress test independent of the renderer.
const samplePlan=vm.runInContext('planFlight',sandbox);
let seed=875903;
const seeded=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const hazards=new Set(),orders=new Set();
for(let j=0;j<1000;j++){
  const plan=samplePlan('full',seeded);
  assert.ok(samplePlan('cruise',seeded).events.some(e=>e.sky==='storm'));
  const events=plan.events.filter(e=>e.stage==='cruise');
  assert.equal(new Set(events.map(e=>e.word)).size,4);
  assert.equal(events.filter(e=>e.sink).length,2);
  assert.ok(events.some(e=>e.sky==='rain'||e.sky==='storm'));
  orders.add(events.map(e=>e.word).join('/'));
  for(const [i,e] of events.entries()){
    if(e.sink)hazards.add(e.word);
    const limit=Math.ceil((e.sink?3.1:2.2)+e.word.length*14/25);
    assert.ok(e.at+limit<(events[i+1]?.at??60),'overlapping commands');
  }
}
assert.equal(hazards.size,5);assert.ok(orders.size>150);
for(const pace of [25,40,55]){
  for(let j=0;j<8;j++)assert.equal(run('cruise',pace).recovered,2);
}
console.log('1000 schedules passed',orders.size,'distinct sequences');

const radio=vm.runInContext('Transmissions',sandbox);
for(const stage of ['takeoff','climb','cruise','descent','glide']){
 const versions=new Set();let previous='';
 for(let i=0;i<100;i++){
  const text=radio.build(stage,seeded);
  const first=text.split(/ (?=[A-Z])/)[0];
  assert.notEqual(first,previous);previous=first;
  assert.ok(/^[A-Za-z ]+ $/.test(text)&&text.length>390);
  versions.add(text);
 }
 assert.equal(versions.size,100);
}
console.log('Replay, report, and 500 generated ATC passages passed');
