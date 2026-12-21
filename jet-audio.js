// Exterior perspective, inspired by a Trent 900. All levels and spool rates are game tuning.
function createJetAudio(ctx,output){
  const bus=ctx.createDynamicsCompressor();
  bus.threshold.value=-15;
  bus.ratio.value=4;
  bus.knee.value=9;
  bus.connect(output);
  function level(source,dest=bus){
    const gain=ctx.createGain();
    gain.gain.value=0;
    source.connect(gain).connect(dest);
    return gain.gain;
  }
  const buffer=ctx.createBuffer(2,ctx.sampleRate*6,ctx.sampleRate);
  for(let i=0;i<2;i++){
    const samples=buffer.getChannelData(i);
    for(let j=0;j<samples.length;j++)samples[j]=2*Math.random()-1;
  }
  function layer(type,q,rate){
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
    source.buffer=buffer;
    source.loop=true;
    source.playbackRate.value=rate;
    filter.type=type;
    filter.Q.value=q;
    source.connect(filter);
    source.start(0,Math.random()*5);
    return {freq:filter.frequency,gain:level(filter)};
  }
  const exhaust=layer('lowpass',1,.79),bypass=layer('bandpass',.82,.97);
  const hiss=layer('bandpass',1.1,1),wind=layer('lowpass',0,.86);
  const wheels=layer('bandpass',1.3,.91),reverse=layer('bandpass',.55,.72);
  const core=layer('bandpass',1.4,.63),gearWind=layer('bandpass',1.24,1.17);
  const hydraulic=layer('bandpass',4,.81),fanWash=layer('bandpass',4.5,.88);
  function voice(pan,harmonics){
    const osc=ctx.createOscillator();
    osc.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(harmonics.length),new Float32Array(harmonics)));
    const gain=level(osc,pan);
    osc.start();
    return {freq:osc.frequency,gain};
  }
  const engines=[-.76,-.29,.29,.76].map((pan,i)=>{
    const stereo=ctx.createStereoPanner();
    stereo.pan.value=pan;
    stereo.connect(bus);
    const shaft=voice(stereo,[0,.51,.74,.4,.14,.2,.046,.03]);
    const blade=voice(stereo,[0,1,.27,.077,.012]);
    const turbine=voice(stereo,[0,1,.13]);
    // Irregular harmonics of shaft rotation become audible at high fan speed.
    const harmonics=Array.from({length:36},(_,k)=>k<4||k===24?0:
      (.18+.82*Math.sin(k*7.47+i*2.01)**2)*Math.exp(-Math.abs(k-12)/10));
    const buzz=voice(stereo,harmonics);
    return {shaft,blade,turbine,buzz,ratio:[.995,1.002,.998,1.006][i],inner:i===1||i===2};
  });
  const showers=layer('bandpass',.55,.95),gust=layer('lowpass',1.2,.95);
  let previousGear=1;
  return (power,knots,reversing,ground,gear=0,flaps=false,rain=0,rough=0,alert)=>{
    const t=ctx.currentTime,speed=Math.min(knots/240,1);
    const smooth=(param,value,lag=.15)=>param.setTargetAtTime(value,t,lag);
    function tune(layer,freq,gain,lag){
      smooth(layer.freq,freq,lag);
      smooth(layer.gain,gain,lag);
    }
    tune(showers,3800,rain*.119);
    tune(gust,148+52*Math.sin(t*2),rough*(.43+.18*Math.cos(t*3.1)));
    const load=power**1.35;
    const n1=.24+.74*power**.66;
    const rpm=46*n1;
    tune(exhaust,85+168*power,.27+.94*load);
    tune(core,82+68*power,.088+.29*load);
    tune(bypass,235+610*power,.034+.245*load);
    tune(fanWash,24*rpm,.028+.12*power);
    tune(hiss,1860+2560*power,.009+.038*load);
    tune(wind,530+1000*speed,.155*speed**1.7);
    tune(wheels,62+114*speed,ground?.76*speed:0);
    tune(gearWind,240+410*speed,speed*(.128*gear+(flaps?.066:0)));
    tune(hydraulic,510+150*gear,gear!==previousGear&&gear>0&&gear<1?.11:0);
    previousGear=gear;
    tune(reverse,355+370*power,reversing?.73*power:0,.27);
    for(const e of engines){
      const ratio=e.ratio+.0008*Math.sin(.72*t+e.ratio*470);
      const hz=46*ratio*(alert==='relight 2'&&e.ratio===1.002?.13:reversing&&!e.inner?.24:n1);
      const lag=e.inner?.26:.33;
      tune(e.shaft,hz,.008+.023*power,lag);
      tune(e.blade,24*hz,.0033+.007*Math.sin(n1*2.74),lag);
      tune(e.turbine,ratio*(1150+800*Math.sqrt(power)),.0009+.0015*power,.19);
      tune(e.buzz,hz,.034*Math.max(0,(n1-.72)/.28)**1.36,lag);
    }
  };
}
