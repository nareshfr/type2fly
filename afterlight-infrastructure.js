'use strict';

// Additional city layers, emitted after the main lots to keep their seed stream
// and landmark placement unchanged. Distances are local to a 480 m slab.
function buildAfterlightInfrastructure({ path, section, mass, block, box, lit, mast, range, pick, beat, effect, display }) {
  const base=-460, ink=0x101628, basalt=0x222c3a, clad=0x41536a, nickel=0x6a7483;
  const warm=0xffbd86, pearl=0xb8dcee;
  const trim=(...args)=>block('fitting',...args);
  const edge=(side,d,r)=>{
    const bound=path.envelope(d-r,d+r);
    return side<0 ? bound.left : bound.right;
  };

  // A service terrace along one bank. The cable trays sit in the space
  // between the outer braces and the inset, shuttered maintenance bays.
  function quay(side,d,level,count,setback=36) {
    const pitch=26, length=pitch*count;
    const inner=edge(side,d,length/2+6)+side*setback;
    const at=u=>inner+u*side;
    const y=path.sample(d).y+level;
    effect('canopy',at(19),y+26,d-length/2,side*length);
    mass('box',at(53),base,y-5,d,76,length,basalt);
    mass('box',at(58),y-6,y+34,d,66,length,ink);
    box(at(46),y-3,d,91,6,length,clad);
    box(at(47),y+35,d,65,4,length,basalt);
    box(at(2),y-8,d,3,9,length,ink);
    const utility=section!==0 && (section===3 || beat==='service' || beat==='meridian');
    if(utility){
      for(let i=0;i<2;i++){
        const p=d+(i-.5)*29;
        mass('stack',at(42),y+37,y+57,p,22,22,clad);
        mass('drum',at(42),y+56,y+59,p,17,17,ink);
        effect('steam',at(42),y+59,p,24);
      }
      box(at(30),y+39,d,6,5,length,clad);
    }
    for(let i=0;i<=count;i++) {
      const p=d-length/2+i*pitch;
      block('box',at(18),y+14,p,5,45,4,clad,0,side*(utility ? .18 : -.29));
      block('box',at(11),y-21,p,5,39,5,basalt,0,-side*.32);
      trim(at(1),y+1,p,.53,2,.55,nickel);
      if(i===count) break;
      const bay=p+pitch/2;
      box(at(25),y+13,bay,3,24,19,basalt);
      if(utility) {
        for(let j=-2;j<=2;j++){
          box(at(23),y+13,bay+j*3.6,2,19,2.8,j%2?ink:clad);
          if(i%3!==1) lit(at(21.8),y+17,bay+j*3.6,.55,2.1,1.6,pearl);
        }
      } else for(let j=0;j<6;j++) trim(at(23),y+3+j*3.5,bay,1.5,1.45,18,clad,0,.25*side);
      trim(at(1),y+1.8,bay,.34,.34,pitch,nickel);
      for(let j=1;j<5;j++) trim(at(1),y+.88,p+j*pitch/5,.2,1.8,.2,clad);
      if(i%3!==1) lit(at(19),y+26,bay,1,.65,10,side>0?warm:pearl);
      if(i%2===0) lit(at(.7),y+.5,p,1,.7,2,warm);
      for(let j=0;j<2;j++) {
        const u=at(17+j*5);
        mass('drum',u,base,y-6,p+5,3,3,clad);
        trim(u,y-48,p+5,4,2.4,4,nickel);
      }
    }
    for(const u of [4,9]) block('pipe',at(u),y-6,d,length,2.3,2.3,clad,Math.PI/2);
  }

  // Flared, circular exchange with interrupted glass belts and a crown of
  // weather vanes. Different well diameters give it a stepped profile.
  function exchange(side,d,radius,rise) {
    const x=edge(side,d,radius+5)+side*(radius+range(39,62));
    const roof=path.sample(d).y+rise;
    mass('relay',x,base,roof,d,2*radius,2*radius,clad);
    const tiers=beat && section===9 ? 1 : pick([2,3,4]);
    if(section===3){
      // Suspended antenna gantry and its paired stabilisers.
      for(const k of [-1,1]){
        const u=x+k*radius*.72;
        mass('taper',u,roof-5,roof+83,d,16,33,clad);
        trim(u,roof+44,d-16,3,64,3,ink);
        lit(u,roof+83,d,2,1,2,0xe65d3a);
        block('box',x+k*radius*.52,roof+26,d,5,68,12,basalt,0,-k*.57);
      }
      box(x,roof+68,d,1.6*radius,8,22,basalt);
      for(let i=-8;i<=8;i++) trim(x+i*7,roof+64,d-11,1,9,2,nickel);
    }
    if(beat && section===9) {
      // A wraparound eclipse rises above the plant, facing the incoming bend.
      mass('drum',x,roof-82,roof-23,d,radius*1.94,radius*1.94,ink);
      mass('drum',x,roof-88,roof-82,d,2*radius,2*radius,nickel);
      display('umbra',x,roof-52,d,radius*2,56,.56);
    }
    for(let i=0;i<tiers;i++) {
      const y=roof-24*i, r=radius*(1-.072*i);
      mass('drum',x,y-16,y-3,d,1.94*r,1.94*r,ink);
      mass('drum',x,y-3,y,d,2*r,2*r,nickel);
      mass('drum',x,y-23,y-16,d,2*r,2*r,basalt);
      for(let j=0;j<26;j++) {
        const a=j*Math.PI/18, u=x-side*Math.sin(a)*r*.966, p=d-Math.cos(a)*r*.966;
        trim(u,y-9,p,1.4,14,2.7,clad,-side*a);
        if(range(0,1)<.36) {
          const b=a+.08;
          lit(x-side*Math.sin(b)*r*.971,y-8,d-Math.cos(b)*r*.971,r*.09,1.35,1,range(0,1)<.76?warm:pearl,-side*b);
        }
      }
    }
    const crown=section===3 ? 17 : range(19,51);
    mass('taper',x,roof,roof+crown,d,radius,1.12*radius,basalt);
    mast(x,roof+crown,d,range(32,84));
    for(let i=-3;i<=3;i++){
      const h=range(7,31);
      mass('box',x+i*radius*.2,roof,roof+h,d+radius*.55,4,9,clad);
    }
  }

  // Two asymmetric blades with a deep slot, carried loads, a high walkway,
  // external risers and lights tucked behind a bank of sloping baffles.
  function loom(side,d,rise) {
    const x=edge(side,d,68)+side*113;
    const top=path.sample(d).y+rise, sill=top-211;
    mass('shaft',x,base,sill+30,d,138,122,basalt);
    for(const k of [-1,1]){
      const u=x+side*k*43, h=top+(k>0?range(37,113):0);
      mass('fin',u,base,h,d,48,109,clad,k*side<0?Math.PI:0);
      mass('taper',u+side*k*12,h-9,h+15,d,18,48,ink);
      mast(u+side*k*12,h+15,d,range(21,62));
      for(let j=-1;j<=1;j++){
        const v=u+5*j;
        mass('drum',v,base,sill+61,d-55,3,3,j?basalt:nickel);
        for(let i=0;i<6;i++) trim(v,sill+50-i*42,d-54,4,2,7,clad);
      }
    }
    for(const y of [sill+51,top-39]) {
      box(x,y,d,116,23,53,ink);
      box(x,y+12,d,121,3,59,clad);
      box(x,y-13,d,121,6,60,basalt);
      for(let i=-8;i<=8;i++){
        trim(x+6*i,y,d-27,1.6,24,4,nickel,0,-.22);
        if(i%5) lit(x+6*i+2,y-3,d-27,3,2,1,pearl);
      }
    }
    for(const k of [-1,1]) for(const j of [0,1,2]){
      const y=top-106;
      trim(x+k*(17+j*4),y,d+25,1,130,1,nickel);
    }
  }

  // Cross-channel transfer line. A clear opening below the underslung
  // utility pipes is reserved over the entire width of the route envelope.
  function transfer(d,over) {
    const bounds=path.envelope(d-33,d+33);
    const x=(bounds.left+bounds.right)/2;
    const y=over?bounds.high+58:bounds.low-82;
    const span=bounds.right-bounds.left+173;
    for(const k of [-1,1]){
      const u=x+k*span*.5;
      mass('taper',u,base,y+17,d,36,52,clad);
      mass('flare',u,y-45,y+6,d,76,61,basalt);
      box(u,y+11,d,69,11,55,ink);
      box(u,y+18,d,78,4,59,clad);
      for(let j=-3;j<=3;j++) lit(u+j*7,y+10,d-28,3.4,1,1,pearl);
      block('pipe',x,y-6,d+k*9,span,4,4,clad);
      box(x,y+3,d+k*13,span,7,4,basalt);
    }
    box(x,y,d,span,5,27,clad);
    for(let u=-span/2;u<span/2;u+=13){
      trim(x+u,y-6,d,1.1,6,26,basalt);
      trim(x+u,y-8,d,1.5,2,32,clad);
      if(Math.abs(u)<span*.3) lit(x+u,y-9,d-14,2,.5,1,warm);
    }
  }

  // Offset skyline groups fill the distant gaps above the cloud shelf.
  // Low roofs in the middle keep the air lane open across bends.
  for(const side of [-1,1]){
    for(let j=0;j<3;j++){
      const d=80+160*j, bank=edge(side,d,77);
      const x=bank+side*range(315,826), h=range(112,436);
      for(let i=-1;i<=1;i++){
        const u=x+side*i*range(33,73), p=d+i*46;
        const top=h-Math.abs(i)*range(37,164);
        const width=range(32,67);
        mass(i?'taper':'fin',u,base,top,p,width,46,basalt,side<0?Math.PI:0);
        mass('box',u+(i?0:side*width*.23),top,top+range(9,37),p,13,21,clad);
        if(!i) mast(u+side*width*.23,top+12,p,range(49,103));
      }
    }
  }
  const side=pick([-1,1]);
  if(section===0){
    quay(-1,101,-27,5,55);
    quay(1,94,-30,4,90);
  } else if(section===1){
    exchange(-1,315,63,32);
    quay(1,94,-63,6);
  } else if(section===2){
    transfer(348,false);
    loom(1,372,213);
  } else if(section===3){
    quay(-1,112,-46,7,52);
    exchange(1,298,89,69);
  } else if(beat==='basin'){
    if(section===5) loom(1,165,257);
    if(section===9) exchange(-1,149,83,92);
  } else if(beat==='service'){
    transfer(112,section!==6);
    quay(side,337,-18,7);
  } else if(beat==='terraces'){
    loom(side,173,range(139,280));
    quay(-side,310,-39,8);
  } else if(beat==='halcyon'||beat==='nacre'||beat==='lacuna'){
    if(beat==='nacre') {
      // Staggered turbine bank, kept low for the shell projection opposite.
      const x=edge(1,233,195)+82;
      for(let i=0;i<4;i++){
        const p=93+91*i, y=path.sample(p).y-65+15*i;
        mass('shaft',x,base,y,p,87,83,basalt);
        mass('stack',x,y,y+62,p,65,65,clad);
        mass('drum',x,y+60,y+65,p,48,48,ink);
        effect('steam',x,y+65,p,44);
        for(let j=-4;j<=4;j++){
          const a=j*.37;
          trim(x-28*Math.sin(a),y+8,p-28*Math.cos(a),2,20,2,nickel);
          if(j%2) lit(x-34*Math.sin(a),y+11,p-34*Math.cos(a),1,1.4,1,warm);
        }
        if(i) block('pipe',x-32,y-24,p-45,95,7,7,clad,Math.PI/2);
      }
    }
    else loom(1,355,range(186,368));
  } else if(beat==='chorus'||beat==='meridian'){
    if(beat==='chorus') exchange(-1,306,76,87);
    else quay(-1,234,-24,8);
  } else if(!beat){
    const layout=pick(['exchange','loom','line','empty']);
    if(layout==='exchange') exchange(side,range(102,336),range(58,84),range(42,167));
    if(layout==='loom') loom(-side,range(146,369),range(140,310));
    if(layout==='line') transfer(range(74,397),false);
  }
}
