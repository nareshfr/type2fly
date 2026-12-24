'use strict';

// Two authored lots in the same 480 m slabs as the procedural city.
// Their side setbacks follow the spline envelope even with a different seed.
function buildHolographicDistrict({ section, path, mass, box, lit, display, tower, crossing, mast }) {
  const ink = 0x141a2b, slate = 0x30394e, nickel = 0x65728a, glass = 0x192236;
  const edge = (side, a, b) => {
    const bounds = path.envelope(a,b);
    return side < 0 ? bounds.left : bounds.right;
  };
  const base = -460;
  if (section === 0) {
    // A flooded arrival concourse with a long open sightline above its parapets.
    const approach = path.envelope(15,161);
    const center = path.sample(107).x, floor = approach.low-38;
    box(center,floor-6,88,394,12,146,ink);
    for (const side of [-1,1]) {
      const u = center+side*136;
      mass('taper',u,base,floor-9,90,70,90,slate);
      mass('flare',u,floor-72,floor-8,88,111,142,glass);
      for (let i=0;i<13;i++) {
        const x=center+side*(37+i*12);
        box(x,floor+.12,88,.45,.29,146,nickel);
        if (i%3===0) lit(x,floor+.36,157,1.2,.45,1.4,0xffca99);
      }
      // Flanking galleries frame the view while leaving the projection wells open.
      const front=edge(side,24,197)+side*103;
      mass('shaft',front+side*85,base,564,109,159,163,slate);
      for(let i=0;i<7;i++) {
        const x=front+side*(8+i*3), d=46+i*21;
        mass('fin',x,base,380+i*17,d,37,17,glass,side<0?Math.PI:0);
        box(x-side*18,floor+74,d,3,180,1.8,nickel);
        lit(x-side*20,floor+11,d,1,.8,4,0xfec08e);
      }
      box(front+side*18,floor-5,87,53,10,110,slate);
      box(front-side*9,floor+1,87,1,2,110,nickel);
    }
    // A stepped projector drum and a narrow forest of fins behind each image.
    function terrace(name, side, d, setback, height, yaw, y) {
      const x=edge(side,d-96,d+96)+side*setback;
      const width=height*2/3, deck=y-height*.49;
      mass('shaft',x,base,deck-21,d,width*.98,134,glass);
      mass('flare',x,deck-54,deck-7,d,width*1.16,165,slate);
      mass('drum',x,deck-10,deck,d,width*1.12,161,ink);
      mass('drum',x,deck,deck+2,d,width*.86,108,nickel);
      mass('drum',x,deck+2,deck+2.75,d,width*.66,width*.66,ink);
      mass('drum',x,deck+2.75,deck+3,d,width*.56,width*.56,slate);
      mass('drum',x,deck+3,deck+3.4,d,width*.28,width*.28,glass);
      for(let i=0;i<24;i++) {
        const angle=i*Math.PI/12;
        const u=x+Math.sin(angle)*width*.51, p=d+Math.cos(angle)*73;
        box(u,deck+1,p,5,2,5,slate);
        for (const k of [-1,1]) {
          const a=angle+k*.064;
          box(x+Math.sin(a)*width*.392,deck+2.16,d+Math.cos(a)*50,1.4,.4,7,ink,-a);
        }
        if (i%3===0) lit(u,deck+2.2,p,1,.5,1,0xffd7a9);
        box(u,deck+2.3,p,5,.6,1,nickel,angle);
        if (i%2) {
          mass('drum',u,deck+2,deck+4,p,1.9,1.9,glass);
          mass('drum',u,deck+4,deck+4.5,p,1.3,1.3,nickel);
        }
      }
      const wall=x+side*(width*.5+47);
      mass('shaft',wall+side*79,base,550,d,165,180,ink);
      for(let i=-4;i<=4;i++) {
        const u=wall+side*(i*i*1.15), p=d+i*19;
        mass('fin',u,base,425+24*i,p,43,14,slate,side<0?Math.PI:0);
        box(u-side*17,deck+91,p,2,248,2,nickel);
      }
      display(name,x,y,d,width,height,yaw);
    }
    terrace('vesper',1,380,126,241,-.68,119);
    terrace('pelagia',-1,336,106,190,.32,117);
  } else {
    // High transit line against the far veil, above a much lower empty crossing.
    crossing(158,.29,'gallery',true);
    crossing(321,.29,'viaduct',false);
    const left=edge(-1,15,455), right=edge(1,12,470);
    tower(-1,left-166,519,121,168,170,'blade');
    tower(1,right+225,412,122,211,169,'spire');
    const x=right+139, d=351, y=path.sample(d).y;
    // The third light source folds across three fins in the well of the tower.
    mass('citadel',x+90,base,593,d,138,194,glass);
    mass('shaft',x,base,y-110,d,151,156,ink);
    mass('flare',x,y-138,y-102,d,166,170,slate);
    for (let i=0;i<6;i++) {
      const u=x+93+i*13;
      mass('taper',u,base,435+i*25,d-76,13,45,slate);
      if(i%2) mast(u,435+i*25,d-76,43);
    }
    for (let i=-4;i<=4;i++) {
      const u=x+i*17;
      box(u,y-102,d,5,2,137,glass);
      for (let j=0;j<10;j++) box(u,y-100,d-55+j*12,4,2,2,slate);
      box(u,y-100,d-77,9,4,8,ink);
      box(u,y-97,d-77,5,2,4,nickel);
      lit(u,y-96,d-77,3,.48,1.5,0xffb399);
      if(i%2===0) mass('fin',u,y-180,y-103,d-68,12,24,slate);
    }
    // Receding, split office spires behind the two rail viaducts.
    for (const side of [-1,1]) {
      const edgeX = side<0 ? left : right;
      for(let i=0;i<4;i++) {
        const u=edgeX+side*(71+45*i), p=239-i*13, roof=y+[-37,42,31,122][i];
        mass('shaft',u,base,roof,p,42,65,slate);
        mass('taper',u+side*6,roof,roof+13+i*8,p,18,30,ink);
        for(let j=0;j<=i;j++) {
          const v=roof-12-j*23;
          box(u,v,p-28,34,4,8,glass);
          lit(u-5*side,v,p-32,11,1,2,0xb98c72);
        }
      }
    }
    display('veil',x,y+49,d,146,300,-.49);
    tower(-1,left-219,276,348,185,186,'gate');
    for (let i=0;i<6;i++) {
      const u=left-60-i*17;
      mass('taper',u,base,109+i*27,405,17,56,i%2?glass:slate);
      box(u,79+i*27,377,1.8,57,2,nickel);
    }
  }
}
