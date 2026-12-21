/* One continuous arcade route. Travel increases toward the destination.
   Both runways use the same ground height. The camera follows the aircraft. */
const Route=(()=>{
  const {knot}=Approach;
  const origin=-8000,end=origin+Approach.runway.length,cruiseStart=-2450;
  const cruiseSpeed=240*knot,descentStart=cruiseStart+60*cruiseSpeed;
  const finalStart=Approach.runway.threshold-Approach.finalDistance;
  const bound=(x,min,max)=>Math.max(min,Math.min(max,x));
  const inFinal=s=>['glide','cue','roundout','rollout'].includes(s.stage);
  const remaining=s=>Math.max(0,end-s.travel);
  function init(){
    return {...Approach.init(),stage:'takeoff',travel:origin+105,altitude:0,speed:0,goal:0,
      verticalSpeed:0,rotateSpeed:null,climbTime:0,cruiseTime:0,descentTime:0,
      throttle:0,gust:false,rotation:0,route:true};
  }
  function fail(s,title,tip){s.outcome={success:false,title,tip,impact:s.altitude===0&&['climb','cruise','descent'].includes(s.stage)};}
  function rotate(s){
    if(s.stage!=='rotate'||s.command!=='rotate'||s.commandError||s.speed<150||s.speed>170||!remaining(s))return false;
    s.rotateSpeed=s.speed;
    s.stage='climb';
    s.command='';
    s.lastGood=s.elapsed;
    return true;
  }
  function takeoff(s,dt,ratio){
    const cue=s.stage==='rotate';
    const idle=s.elapsed-s.lastGood;
    // Even at idle the plane rolls, so runway length limits the attempt.
    const power=idle>1.5?0:bound(ratio,0,1.18);
    s.throttle+=(power-s.throttle)*(1-Math.exp(-dt/1.65));
    s.speed+=dt*(cue?5:.85+2.85*s.throttle);
    if(!cue&&idle>12)return fail(s,'Takeoff aborted','Power stayed low for too long. Type continuously to accelerate.');
    if(!cue&&s.speed<140&&remaining(s)<22)
      return fail(s,'Runway ended','Build power earlier with steady typing. The A380 needs room to lift off.');
    s.travel+=s.speed*knot*dt;
    if(!remaining(s)){
      fail(s,'Runway ended',cue?'Complete ROTATE and press Enter before the runway ends.':'Build speed sooner. Type steadily at your target to reach 140 kt before the end of the runway.');
    }else if(cue&&s.speed>170){
      fail(s,'Missed rotation','Type ROTATE when prompted. Press Enter as the marker crosses green between 150 and 170 kt.');
    }else if(!cue&&s.speed>=140){
      s.stage='rotate';
      s.cueTime=s.elapsed;
      s.command='';
    }
  }
  function altitudeStep(s,dt,desired){
    s.verticalSpeed+=(desired-s.verticalSpeed)*(1-Math.exp(-dt*1.12));
    s.altitude=bound(s.altitude+s.verticalSpeed*dt,0,1450);
    if(s.altitude===0)fail(s,'Altitude lost','Keep typing through the climb and cruise. Correct a typo with Backspace, then resume at the highlighted letter.');
  }
  function climb(s,dt,ratio){
    s.climbTime+=dt;
    s.rotation=bound(s.climbTime/2.65,0,1);
    s.speed=Math.min(240,s.speed+dt*3.25);
    s.travel+=dt*knot*s.speed;
    const thrust=s.elapsed-s.lastGood>2?-76:bound(74*ratio-32,-42,54);
    altitudeStep(s,dt,Math.min(s.climbTime<2.5?42:thrust,(1200-s.altitude)*.65));
    if(s.travel>=cruiseStart){
      if(s.altitude<900)return fail(s,'Climb incomplete','Reach 900 ft before the first headland. Return to the radio message immediately after ROTATE and hold your target pace.');
      s.stage='cruise';
    }
  }
  function cruise(s,dt,ratio){
    const idle=s.elapsed-s.lastGood;
    let desired=0;
    if(s.elapsed>3){
      if(idle>2.6)desired=-Math.min(122,36+(idle-2.6)*28);
      else if(ratio<.91)desired=-Math.min(108,(.91-ratio)*133);
      else {
        const recoveryHeight=1200+bound((ratio-1.08)*310,0,220);
        desired=bound((recoveryHeight-s.altitude)*.85,-12,Math.min(105,54+90*(ratio-.91)));
        if(s.altitude>1200&&desired<0)desired=0;
      }
    }
    if(s.route){
      s.cruiseTime=Math.min(60,s.cruiseTime+dt);
      s.travel=cruiseStart+s.cruiseTime*cruiseSpeed;
    }
    if(s.gust){
      desired=bound(desired+s.rough*(17*Math.sin(s.elapsed*2.3)-9),-122,105);
      s.jolt=Math.max(s.jolt,.52*s.rough);
    }
    if(s.quick?.sink){
      desired=-s.quick.sink*(1+.12*Math.sin(s.elapsed*4.2));
      s.jolt=Math.max(s.jolt,.48);
    }else if(s.elapsed<s.recoveryUntil&&idle<2.6&&ratio>.72){
      desired=bound((1200-s.altitude)*1.05,0,92);
    }
    altitudeStep(s,dt,desired);
    if(s.altitude>=900&&s.altitude<=1500)s.safeTime+=dt;
    if(s.route&&s.cruiseTime>=60&&!s.outcome){
      if(s.altitude<900)return fail(s,'Too low for approach','Finish cruise above 900 ft. Increase your typing pace when the aircraft starts descending.');
      s.stage='descent';
      s.top=s.goal=s.altitude;
    }
  }
  function descend(s,dt,ratio){
    const duration=(finalStart-descentStart)/(192.5*knot);
    s.descentTime=Math.min(duration,s.descentTime+dt);
    const t=s.descentTime/duration;
    s.speed=240-95*t;
    s.travel=descentStart+s.descentTime*knot*(240-47.5*t);
    // Cubic descent meets the final glide at the same target height and rate.
    const prev=s.goal;
    s.goal=s.top+(Approach.glideHeight(-Approach.finalDistance)-s.top)*t*t*(3-2*t)+Approach.sinkRate*duration*t*t*(1-t);
    const pace=bound((ratio-1)*160,-100,100);
    const desired=(s.goal-prev)/dt+bound((s.goal-s.altitude+pace)*.43,-55,55);
    altitudeStep(s,dt,s.elapsed-s.lastGood>2?-120:desired);
    if(t===1&&!s.outcome){
      s.stage='glide';
      s.along=s.travel-Approach.runway.threshold;
    }
  }
  function step(s,dt,ratio){
    switch(s.stage){
      case 'takeoff':case 'rotate':takeoff(s,dt,ratio);break;
      case 'climb':climb(s,dt,ratio);break;
      case 'cruise':cruise(s,dt,ratio);break;
      case 'descent':descend(s,dt,ratio);break;
      default:
        Approach.step(s,dt,ratio);
        s.travel=Approach.runway.threshold+s.along;
    }
  }
  return {origin,end,cruiseStart,cruiseSpeed,init,inFinal,remaining,rotate,step,cruise};
})();
