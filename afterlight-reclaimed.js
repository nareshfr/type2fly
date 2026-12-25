'use strict';

const ReclaimedDistrict = {
  firstSection: 70,
  frontStart: 32640,
  frontEnd: 33600,
  preview: 33645
};

function buildReclaimedDistrict({ section, path, block, mass, box, range, pick }) {
  const floor = -460;
  const concrete = 0x565e61, rib = 0x677075, recess = 0x30393c, metal = 0x505651;
  const bounds = path.envelope(0, AfterlightWorld.length);
  const level = path.sample(230).y;
  const edge = side => side > 0 ? bounds.right : bounds.left;
  const leaf = () => pick([0x455740, 0x4c603f, 0x3c513e, 0x566747]);

  function tree(x, y, d, height, width) {
    block('tree', x,y+height/2,d,width,height,width*.88,leaf(),range(-.3,.3));
  }

  function terrace(side, x, roof, d, width, depth, count) {
    box(x,roof-5,d,width,10,depth,concrete);
    const lip = x-side*width*.46;
    box(lip,roof+1,d,4,3,depth,rib);
    for (let i=0; i<count; i++) {
      const at = d+depth*((i+.5)/count-.5)+Math.sin(i*2.4+d)*6;
      const trunk=x+side*range(-width*.32,-width*.07);
      const height=range(19,33), crown=range(23,38);
      // Raised beds survive beside the former parapet. The trunk starts
      // slightly inside the bed so the exposed roots meet the surface.
      box(trunk,roof+.52,at,Math.min(19,crown*.61),1.5,13,recess,side*.07);
      tree(trunk,roof+1.16,at,height,crown);
      tree(x+side*range(-width*.23,width*.4),roof-.13,at-7,range(5,11),range(12,22));
      tree(lip+side*3,roof+2.37,at+4,range(2,5),range(5,11));
      const fall = range(14,44);
      const outer=x-side*width*.5;
      const trail=at+range(-8,8);
      block('vine',outer+side*.45,roof-fall/2+2.6,trail,range(9,15),fall,4.2,leaf(),Math.PI/2);
    }
    box(x+side*width*.23,roof+4,d+depth*.2,11,8,11,metal);
    for(let i=0;i<4;i++) box(x+side*width*.23,roof+1.8+i*1.35,d+depth*.2+5.6,8,.45,1.5,recess);
  }

  function megatower(side, d, close, broken) {
    const x = edge(side)+side*close;
    const podium = level-range(18,38);
    mass('citadel',x+side*27,floor,podium-4,d,137,142,concrete);
    terrace(side,x,podium,d,106,137,4);
    const top = level+range(126,211);
    const back = x+side*81;
    mass('shaft',back,floor,top-12,d,89,109,recess);
    const front = back-side*48;
    for (const end of [-1,1]) {
      mass('taper',front,floor,top-9,d+end*45,30,24,rib);
      mass('fin',front-side*12,podium-45,podium+51,d+end*43,50,31,concrete,
        side>0?0:Math.PI);
    }
    // Horizontal floor edges sit behind the exposed columns.
    for (let y=podium+19; y<top-20; y+=19) {
      const missing=broken && y>podium+49 && y<podium+105;
      box(front+side*(missing?23:8),y,d,missing?32:51,3.8,87,missing?metal:concrete);
      if (!missing) for (const z of [-28,0,28]) box(front-side*5,y+9,d+z,3,18,4,metal);
    }
    if(broken)mass('breach',back+side*6,top-31,top+20,d,65,84,concrete);
    terrace(side,back-side*18,top,d,broken?89:116,117,3);
    if (broken) {
      box(front-side*14,podium+27,d+19,34,5,48,concrete,0,side*.61);
      box(front-side*25,podium+17,d+21,28,2.2,3,metal,0,side*.59);
    }
  }

  function exchange(side,d) {
    const x=edge(side)+side*142;
    const roof=level-29;
    mass('pyramid',x+side*65,floor,roof,d,211,158,concrete);
    mass('shaft',x+side*165,floor,roof+151,d-20,113,97,rib);
    terrace(side,x,roof,d,136,146,5);
    terrace(side,x+side*94,roof+49,d+32,101,83,3);
    mass('flare',x+side*105,roof-14,roof+44,d+32,65,73,concrete);
    const bay=x+side*163;
    box(bay,roof+155,d-20,122,9,107,concrete);
    for(const dz of [-32,32]){
      mass('taper',bay+side*48,roof+49,roof+155,d-20+dz,27,20,rib);
    }
    box(bay,roof+99,d-20,127,5,68,metal);
  }

  function crossing(d, connected=false) {
    const y = connected ? bounds.high+96 : level+range(38,75);
    if(connected){
      const start=edge(-1)-85, end=edge(1)+85;
      box((start+end)/2,y,d,end-start,9,29,concrete);
      box((start+end)/2,y+6,d-14,end-start,3,2,rib);
    }
    for (const side of [-1,1]) {
      const tip = edge(side)+side*range(60,84);
      const span = range(162,199);
      const x = tip+side*span/2;
      const pier = tip+side*span*.62;
      mass('taper',pier,floor,y-7,d,37,34,concrete);
      mass('flare',pier,y-65,y-4,d,69,43,rib);
      box(x,y,d,span,9,29,concrete);
      box(x,y+5,d-14.5,span,3.2,3,rib);
      if(!connected){
        box(tip-side*10,y-5,d,26,7,24,concrete,0,side*.49);
      }
      for (let i=0;i<6;i++) {
        const length=range(7,19);
        if(!connected)box(tip-side*length*.43,y-3,d+(i-2.5)*4.4,length,.85,.9,metal,0,side*.36);
        const fall=range(12,39);
        const at=tip+side*(10+i*21+4*Math.sin(i*2.7));
        const edge=d+(i%3===0?-14.2:14.2);
        block('vine',at,y+4.9-fall/2,edge,range(8,15),fall,4.5,leaf());
      }
      tree(x+side*10,y+5,d,range(11,17),range(14,18));
    }
  }

  const beat = (section-ReclaimedDistrict.firstSection)%5;
  const closeBank = beat===0 || beat===3 ? -1 : 1;
  box(0,floor-12,240,4200,24,AfterlightWorld.length,recess);
  if(beat===2 || beat===3)exchange(closeBank,range(144,187));
  else megatower(closeBank,range(125,177),range(94,110),beat===4);
  if(beat!==2) megatower(-closeBank,range(280,329),range(119,178),beat===1);
  if (beat===0 || beat===1 || beat===3) crossing(229,beat===3);
  else {
    const x=edge(-closeBank)-closeBank*129;
    const roof=level-57;
    mass('fin',x,floor,roof,244,96,110,concrete,closeBank>0?Math.PI:0);
    terrace(-closeBank,x,roof,244,100,114,3);
  }

  // Remote service towers recede through the blue-grey valley.
  for(const side of [-1,1]){
    for(let i=0;i<2;i++){
      const x=edge(side)+side*range(312+i*168,418+i*195);
      const d=119+i*203+range(-20,20), top=level+range(100,283);
      const w=range(62,136), depth=range(67,117);
      mass(pick(['shaft','citadel','fin']),x,floor,top,d,w,depth,concrete);
      mass('taper',x+side*12,top-26,top+range(20,56),d,w*.48,depth*.67,rib);
    }
  }
}
