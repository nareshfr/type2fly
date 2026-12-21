// The spoken clearance and route stay fixed. Vary the accompanying typing copy.
const Transmissions=(()=>{
  const banks={
    takeoff:[
      ['North Bay tower Meridian heavy cleared for takeoff','Meridian heavy runway one eight cleared for takeoff','Runway one eight cleared for takeoff Meridian heavy','Cleared for takeoff runway one eight Meridian heavy','Tower to Meridian heavy cleared for takeoff runway one eight'],
      ['Set takeoff thrust','Bring the power up smoothly','Apply power for departure','Check all four engines','Confirm takeoff power','Watch the thrust gauges','Check engine indications'],
      ['Hold the centerline','Track the white runway markings','Maintain runway heading','Keep the nose straight','Follow the center lights','Stay on the painted line'],
      ['Monitor the airspeed','Watch for the rotation cue','Check the speed trend','Keep the wings level','Scan the departure path','Prepare for rotation','Call out eighty knots']
    ],
    climb:[
      ['Climb to twelve hundred feet','Meridian heavy continue climbing','North Bay departure radar contact','Leaving North Bay climb straight ahead','Positive climb maintain runway heading'],
      ['Follow the coast','Continue toward Cape Meridian','Track the outbound course','Stay over the channel','Pass the harbor mouth','Proceed along the bay'],
      ['Verify climb power','Check the vertical speed','Monitor your progress','Maintain a steady climb','Watch your altitude','Scan the flight instruments'],
      ['Report level at twelve hundred','Stand by for the frequency change','Keep this frequency','Expect radar vectors','Report crossing the shoreline','Contact departure when ready']
    ],
    cruise:[
      ['Meridian heavy radar contact','Maintain twelve hundred feet','Coastal control to Meridian heavy','Radar service continues','Remain on this frequency','Meridian heavy continue on course'],
      ['Proceed along the coast','Track the shoreline','Continue toward the headland','Follow the channel','Hold your present heading','Keep the wings level','Maintain your altitude','Watch for traffic'],
      ['Report the lighthouse in sight','Call passing the breakwater','Report abeam the western cliffs','Advise when you see the harbor','Report crossing the bay','Call over the sound','Confirm the field in sight','Check the next waypoint'],
      ['Monitor the weather radar','Advise of any turbulence','Check the winds ahead','Watch for gusts','Stand by for a weather update','Report any change in visibility','Scan for cloud ahead','Check the latest wind report']
    ],
    descent:[
      ['Cape Meridian approach radar contact','Meridian heavy begin descent','Descend toward Cape Meridian','Approach control expects runway one eight','Leaving cruise altitude descend over the bay'],
      ['Reduce speed','Monitor the glide path','Check the approach speed','Set up for final','Prepare for landing','Track the descent marker'],
      ['Report the runway in sight','Look for the approach lights','Confirm the field in sight','Call crossing the shoreline','Follow the inbound course','Track toward the threshold'],
      ['Stand by for tower','Check the landing gear','Expect runway one eight','Monitor the tower frequency','Verify landing configuration','Watch the vertical speed']
    ],
    glide:[
      ['Cape tower Meridian heavy cleared to land','Cleared to land runway one eight Meridian heavy','Meridian heavy runway one eight cleared to land','Runway one eight cleared to land Meridian heavy','Tower to Meridian heavy cleared to land runway one eight'],
      ['Follow the approach lights','Hold the centerline','Track runway heading','Keep the runway centered','Check your alignment','Aim for the touchdown zone','Follow the glide path'],
      ['Monitor the descent rate','Watch your height','Maintain approach speed','Check the landing lights','Confirm gear down','Keep the wings level','Monitor the wind'],
      ['Prepare to flare','Watch for the flare cue','Look toward the far end','Hold steady over the threshold','Check the height callouts','Ease the nose up on cue']
    ]
  };
  const last={};
  function shuffle(items,rng){
    const deck=items.slice();
    for(let i=deck.length-1;i>0;i--){
      const j=Math.floor(rng()*(i+1));
      [deck[i],deck[j]]=[deck[j],deck[i]];
    }
    return deck;
  }
  function build(stage,rng=Math.random){
    const [open,...groups]=banks[stage];
    const key='type2fly.open.'+stage;
    let prev=last[stage];
    try{prev=localStorage.getItem(key)||prev;}catch{}
    const first=shuffle(open.filter(x=>x!==prev),rng)[0];
    last[stage]=first;
    try{localStorage.setItem(key,first);}catch{}
    const decks=groups.map(g=>shuffle(g,rng));
    const lines=[first];
    while(decks.some(d=>d.length)){
      for(const deck of shuffle(decks,rng))if(deck.length)lines.push(deck.pop());
    }
    return lines.join(' ')+' ';
  }
  return {build,has:stage=>Object.hasOwn(banks,stage)};
})();
