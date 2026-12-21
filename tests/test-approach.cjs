const assert=require("node:assert/strict");
const Approach=require("node:vm").runInNewContext(require("node:fs").readFileSync(__dirname+"/../approach.js","utf8")+"\nApproach");
function run(wpm,target,press,disturb=null){
  const s={...Approach.init(),elapsed:0,lastGood:0,wrong:false};
  const dt=1/60,keys=[];
  let next=0;
  for(let frame=0;frame<85*60&&!s.outcome;frame++){
    s.elapsed+=dt;
    const pace=typeof wpm==="number"?wpm:wpm(s.elapsed);
    if(s.elapsed>=next&&pace>0){
      keys.push(s.elapsed);
      next+=12/pace;
      s.lastGood=s.elapsed;
    }
    while(keys[0]<=s.elapsed-4)keys.shift();
    if(s.stage==="cue"){
      s.command="flare";
      if(s.altitude<=press)Approach.engage(s);
    }
    if(disturb)disturb(s);
    Approach.step(s,dt,12*keys.length/Math.min(4,Math.max(s.elapsed,1))/target);
  }
  console.log(wpm.toString(),target,press,s.outcome.title,Math.round(s.along),Math.round(100*s.alignedTime/s.glideTime),s.touch?Math.round(s.touch.sink*60):"no contact");
  return s;
}
for(const target of [25,40,55]){
  assert.equal(run(target,target,22).outcome.title,'Smooth landing');
}
for(const wpm of [0,15,20,23,28,32,36,44,48,52,62,72,90])run(wpm,40,22);
for(const height of [37,35,30,12,8,7,6,5,4,0])run(40,40,height);
assert.equal(run(40,40,0).outcome.title,'Missed flare');
assert.equal(run(40,40,3).outcome.title,'Hard touchdown');
assert.equal(run(0,40,22).outcome.title,'Short of the runway');
assert.equal(run(95,40,34).outcome.title,'Too far down the runway');
const recovery=run(t=>t<7?25:40,40,22);
assert.ok(recovery.outcome.success);
assert.ok(Math.abs(recovery.touch.along-510)<40);
assert.equal(run(20,40,22).outcome.title,'Short of the runway');
assert.equal(run(62,40,22).outcome.title,'Too far down the runway');
assert.equal(run(40,40,22,s=>{s.wrong=s.elapsed>17}).outcome.title,'Off center');
assert.equal(run(40,40,22,s=>{s.wrong=s.elapsed>9&&s.elapsed<12}).outcome.title,'Smooth landing');
