// Keep only the last seconds of motion, plus a low-rate trace for the report.
function flightRecorder(){
  const frames=[],trace=[];
  const fields=['elapsed','altitude','travel','along','speed','offset','gear','cover','rain','rough','verticalSpeed','bankBias','jolt','flash','stability','rotation','rollTime','drift','power'];
  let peak=0;
  function sample(s,finish=false){
    if(trace.length===0||s.elapsed-trace.at(-1).time>=.35||finish)trace.push({time:s.elapsed,height:s.altitude});
    peak=Math.max(peak,s.altitude);
    if(frames.length&&!finish&&s.elapsed-frames.at(-1).elapsed<1/30-.00001)return;
    const frame={stage:s.stage,route:s.route,night:s.night,nightLights:s.nightLights,reverse:s.reverse,flaps:s.flaps,strike:s.strike,quick:s.quick&&{word:s.quick.word}};
    for(const k of fields)frame[k]=s[k];
    frames.push(frame);
    while(s.stage!=='rollout'&&frames.length>2&&s.elapsed-frames[1].elapsed>7)frames.shift();
  }
  function finish(s,reduced){
    sample(s,true);
    const last=frames.at(-1),lead=last.elapsed-frames[0].elapsed;
    const crash=!!s.outcome?.impact;
    const drop=crash&&last.altitude>0?Math.min(3.8,1.3+last.altitude/500):0;
    const hit=lead+drop;
    const touchdown=last.stage==='rollout'?lead-last.rollTime:null;
    const length=hit+(crash?4.2:1.65);
    function at(t){
      const time=frames[0].elapsed+t;
      let view={...last,replay:true};
      if(t<lead){
        const hi=frames.findIndex(f=>f.elapsed>time);
        if(hi>0){
          const a=frames[hi-1],b=frames[hi];
          view={...a,replay:true};
          for(const k of fields)if(Number.isFinite(a[k])&&Number.isFinite(b[k]))
            view[k]=a[k]+(b[k]-a[k])*(time-a.elapsed)/(b.elapsed-a.elapsed);
        }
      }else if(!reduced){
        const tail=t-lead;
        view.sweep=1-Math.exp(-tail*.62);
        if(drop){
          const u=t>=hit?1:tail/drop;
          view.altitude=last.altitude*(1-u*u);
          view.dive=u;
          view.replayTravel=(last.route?last.travel:Route.cruiseStart+last.elapsed*Route.cruiseSpeed)+u*drop*Route.cruiseSpeed;
        }
        if(crash&&t>=hit){
          // Rapid initial ignition, then advance the debris at one third speed.
          const sec=t-hit;
          view.blast=.35*sec+.21*(1-Math.exp(-sec*9));
          view.dive=0;
        }
        view.flash=last.flash*Math.exp(-tail*8);
      }
      return view;
    }
    return {at,lead,hit,length,crash,touchdown,position:lead,playing:true,initial:true,trace,peak};
  }
  return {sample,finish};
}

function reportMarkup(s,won,film,mode,landing,accuracy,night){
  const clock=seconds=>String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(Math.floor(seconds%60)).padStart(2,'0');
  const tip=s.outcome?.tip??(won?'You finished inside the safe altitude band. Continue to Runway 18 or fly cruise again.':'Finish the minute between 900 and 1,500 ft to pass.');
  const metrics=[['Radio pace',Math.round(s.progress*12/Math.max(.1,s.radioTime))+' WPM'],['Accuracy',accuracy+'%'],['Flight time',clock(s.elapsed)]];
  const rows=[];
  if(s.route)rows.push(['Rotation',s.rotateSpeed?Math.round(s.rotateSpeed)+' kt':'—']);
  if(s.cruiseTime||mode==='cruise')rows.push(['Time in band',s.safeTime.toFixed(1)+' / 60 s']);
  if(s.checks.size)rows.push(['Crew checks',s.completed+' / '+s.checks.size],['Copilot assists',s.assists]);
  if(s.hazards)rows.push(['Recoveries',s.recovered+' / '+s.hazards]);
  if(landing){
    const drift=s.touch?.offset??s.offset;
    rows.push(['Steady approach',Math.round(100*s.alignedTime/Math.max(.01,s.glideTime))+'%'],
      ['Alignment',drift<.5?'Centered':drift.toFixed(1)+' m right'],
      ['Flare',s.flareHeight===null?'Missed':Math.round(s.flareHeight)+' ft'],
      [(film.crash?'Impact rate':'Touchdown'),s.touch?Math.round(s.touch.sink*60)+' ft/min':'—']);
  }
  const path=film.trace.map(({time,height})=>(time/Math.max(.01,s.elapsed)*500).toFixed(1)+','+(62-56*height/Math.max(10,film.peak)).toFixed(1)).join(' ');
  const where=s.route?'North Bay → Cape Meridian':landing?'Cape Meridian · Runway 18':'Cape Meridian · Cruise';
  return '<div class="manifest">'+where+' <span>A380 · '+(night?'Night':'Day')+'</span></div>'+
    '<dl class="stats">'+metrics.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>'+
    '<div class="profile"><div>Altitude profile <span>Peak '+Math.round(film.peak).toLocaleString('en-US')+' ft</span></div>'+
    '<svg viewBox="0 0 500 68" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="fill" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".34"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>'+
    '<path d="M0 18H500M0 40H500M0 62H500" stroke="#ffffff26" stroke-dasharray="4 5"/>'+
    '<polygon points="0,68 '+path+' 500,68" fill="url(#fill)"/><polyline points="'+path+'" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" fill="none"/></svg></div>'+
    '<dl class="facts">'+rows.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>'+
    '<p class="debrief">'+tip+'</p>';
}
