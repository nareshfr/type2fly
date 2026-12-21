/* Arcade flight model. Height in feet, offsets and distances in meters.
   Runway 18 starts at z=-10000. Positive along means past the threshold. */
const Approach = (() => {
  const runway = { threshold:10000, length:3600, elevation:12, zone:900, width:60, taxi:30 };
  const knot=1852/3600, finalSpeed=145*knot, finalDistance=finalSpeed*24;
  const slope=Math.tan(Math.PI/60)/.3048;
  const glideHeight=d=>Math.max(0,42-d*slope);
  const sinkRate=finalSpeed*slope;
  const limit=(x,a,b)=>Math.max(a,Math.min(b,x));
  function init() {
    return {stage:'glide',altitude:glideHeight(-finalDistance),verticalSpeed:-sinkRate,goal:glideHeight(-finalDistance),along:-finalDistance,
      offset:0,drift:0,alignedTime:0,glideTime:0,speed:145,command:'',
      commandError:false,flareHeight:null,touch:null,outcome:null,rollTime:0};
  }
  function mistake(s) {
    // An uncorrected error carries the aircraft further to the right.
    s.drift=Math.min(6,s.drift+2.6);
  }
  function engage(s) {
    if(s.stage!=='cue'||s.command!=='flare'||s.commandError||s.altitude>36)return false;
    s.flareHeight=s.altitude;
    s.stage='roundout';
    return true;
  }
  function finish(s,title,tip,success=false){
    s.outcome={title,tip,success,impact:!!s.touch&&(s.along<0||s.touch.sink>6.5)};
  }
  function contact(s){
    s.altitude=0;
    const sink=-s.verticalSpeed;
    s.touch={sink,offset:s.offset,along:s.along};
    if(s.along<0)return finish(s,'Short of the runway','You reached runway height before the threshold. Pick up the pace when the glide indicator reads low.');
    if(Math.abs(s.offset)>6)return finish(s,'Off center','Correct errors promptly and build a clean streak to bring the aircraft back to the centerline.');
    if(s.flareHeight===null)return finish(s,'Missed flare','Type FLARE when the cockpit prompt appears. Press Enter in the green zone before the wheels touch down.');
    if(sink>6.5)return finish(s,'Hard touchdown','The nose came up too late. Press Enter near 22 ft to slow the descent before contact.');
    s.stage='rollout';
    s.verticalSpeed=0;
  }
  function step(s,dt,ratio) {
    if(s.stage==='rollout'){
      s.rollTime+=dt;
      s.speed=145*Math.max(0,1-s.rollTime/30);
      s.along+=dt*s.speed*knot;
      if(s.rollTime>=30){
        const steady=s.alignedTime/s.glideTime>=.6;
        const smooth=steady&&s.touch.sink<4.3&&Math.abs(s.touch.offset)<2&&Math.abs(s.touch.along-400)<225;
        finish(s,smooth?'Smooth landing':'Landed safely',smooth?
          'You settled on the centerline and slowed to a stop.':
          !steady?'You reached the runway safely. Stay closer to your target pace for a steadier approach.':
          Math.abs(s.touch.offset)>=2?'You landed inside the corridor. Correct the last few errors sooner for a straighter finish.':
          'You stopped safely. Aim for 22 ft at the flare for a softer, more precise touchdown.',true);
      }
      return;
    }
    s.along+=dt*finalSpeed;
    s.goal=glideHeight(s.along);
    const idle=s.elapsed-s.lastGood;
    const steering=s.stage==='cue'?s.commandError:s.wrong;
    const pull=idle<1.5&&(s.stage==='glide'||(s.stage==='roundout'&&s.lastGood>s.cueTime));
    s.drift+=((steering?3.6:0)-s.drift)*(1-Math.exp(-1.5*dt));
    s.offset=limit(s.offset+dt*(s.drift-(pull&&!steering?s.offset*.66:0)),0,17);
    let desired=-10, response=1.48;
    if(s.stage==='glide'){
      s.glideTime+=dt;
      const error=s.altitude-s.goal;
      if(Math.abs(error)<=10&&s.offset<=2)s.alignedTime+=dt;
      // A small dead zone absorbs uneven spacing between letters.
      const diff=s.elapsed<2?0:ratio-1;
      const bias=Math.sign(diff)*Math.max(0,Math.abs(diff)-.12);
      desired=-sinkRate+limit((limit(bias*(bias<0?244:190),-125,110)-error)*.42,-14,13);
      if(idle>1.65)desired=-33;
    }else if(s.stage==='roundout'){
      desired=-3.2;
      response=.87;
    }
    s.verticalSpeed+=(desired-s.verticalSpeed)*(1-Math.exp(-dt*response));
    s.altitude+=dt*s.verticalSpeed;
    if(s.stage==='glide'&&s.altitude<=60){
      s.stage='cue';
      s.cueTime=s.elapsed;
      // Hold the final descent rate while input moves to the cockpit.
      s.verticalSpeed=-10;
    }
    if(s.along>runway.zone)return finish(s,'Too far down the runway','You flew beyond the touchdown zone. Ease your typing pace when high and aim to flare at 22 ft.');
    if(s.altitude<=0)contact(s);
  }
  return {runway,knot,finalDistance,sinkRate,glideHeight,init,mistake,engage,step};
})();
