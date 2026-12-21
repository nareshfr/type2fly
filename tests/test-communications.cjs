const vm=require('node:vm'),fs=require('node:fs'),a=require('node:assert/strict');
const src=['assets/radio','communications'].map(f=>fs.readFileSync(__dirname+'/../'+f+'.js','utf8')).join('\n');
const {FlightCues:c,radioSamples:bank,createFlightAudio}=vm.runInNewContext(src+';({FlightCues,radioSamples,createFlightAudio})',{atob});
for(const [k,data] of Object.entries(bank)){
 const clip=Buffer.from(data,'base64');
 a.ok(clip.length>6000&&clip.some(v=>v>220),k);
}
const voices=[],tones=[],thunders=[];
const play={say(lines,rank){for(const k of lines){a.ok(bank[k],k);voices.push([k,rank])}},tone(t){tones.push(t)},thunder(t){thunders.push(t)}};
let s={stage:'glide',elapsed:0,altitude:350,goal:350,verticalSpeed:-13,weather:'Clear'};
c.init(s);
const tick=(time,feet,p=play)=>{const prev={altitude:s.altitude};s.altitude=feet;s.goal=350-13*time;s.elapsed=time;c.tick(s,prev,p,()=>.4)};
tick(0,350);tick(4,298);tick(4.2,301);tick(4.5,299);tick(5.5,281);tick(6,265);
a.deepEqual(voices,[['final',1],['300',5],['readFinal',1]]);
s.verticalSpeed=-30;tick(7,250);tick(8,222);tick(9,201);
a.equal(voices.filter(([k])=>k==='sink').length,1);
tick(10,180,null);tick(11,175);
a.ok(!voices.some(([k])=>k==='200'));
for(const word of ['max thrust','level wings','relight 2','trim up','anti ice']){
 s.quick={word,sink:35};c.check(s,play);
 a.deepEqual(voices.at(-1),[word,4]);a.equal(tones.at(-1),'warning');
}
s={stage:'cruise',elapsed:0,altitude:1200,events:[{stage:'cruise',sky:'storm',at:7}],weather:'Squall'};
c.init(s);tick(0,1200);a.deepEqual(voices.at(-1),['storm',1]);
tick(1.7,1200);tick(1.76,1200);
a.ok(s.flash>.65&&s.flash<1);
const {at,side}=s.strike;
const due=s.thunder[0].at;
a.ok(due-at>1.5&&due-at<4.18);
s.weather='Clear';tick(due-.01,1200);a.equal(thunders.length,0);
tick(due+.01,1200);a.equal(thunders.length,1);a.equal(thunders[0].side,side);a.equal(s.flash,0);
s.weather='Squall';tick(6,1200,null);tick(8,1200,null);tick(13,1200,null);
tick(13.1,1200);a.equal(thunders.length,1);
c.init(s);a.equal(s.thunder.length,0);a.equal(s.strike,null);a.equal(s.heard.size,0);
const started=[];
const param=()=>({setTargetAtTime(){},cancelScheduledValues(){},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
const node=()=>({connect(n){return n},playbackRate:{},gain:param(),frequency:param(),pan:{},Q:{},start(t){this.when=t;started.push(this)},stop(t){this.stopTime=t??0}});
const ctx={currentTime:1,sampleRate:44100,createGain:node,createOscillator:node,createBiquadFilter:node,createStereoPanner:node,
 createBufferSource:node,createBuffer(ch,n,hz){return {duration:n/hz,getChannelData:()=>new Float32Array(n)}}};
const mix=createFlightAudio(ctx,node(),node());
mix.say(['takeoff','readTakeoff'],1);
a.equal(started.length,2);a.ok(started[1].when>started[0].when+started[0].buffer.duration/1.06);
mix.say(['relight 2'],4);a.equal(started[0].stopTime,0);a.equal(started[1].stopTime,0);
mix.say(['final'],1);a.equal(started.length,3);
mix.say(['50'],5);a.equal(started[2].stopTime,0);
mix.thunder(thunders[0]);a.equal(started.length,10);
mix.tone('warning');a.equal(started.length,19);
mix.impact();a.equal(started.length,25);
mix.stop();a.ok(started.every(n=>n.stopTime===0));
console.log(Object.keys(bank).length,'offline clips, one-shot heights, warnings, thunder timing, priority, mute and reset passed');
