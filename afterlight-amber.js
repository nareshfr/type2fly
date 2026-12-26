'use strict';

const AmberExpanse = {
  firstSection: 25,
  preview: 11520,
  dustStart: 11640,
  dustEnd: 13200
};

function buildAmberExpanse({ section, path, block, mass, box, tower, range, pick }) {
  const length = AfterlightWorld.length;
  const floor = -460;
  const stone = 0x785038, mortar = 0x634331, rust = 0x49332b, trim = 0xa87553;
  const bounds = path.envelope(0,length);
  const edge = side => side < 0 ? bounds.left : bounds.right;
  block('sand',0,-269,240,4200,382,length,0xb17c4e);

  function road(a,b,x=0) {
    const center = (a+b)/2;
    const span = b-a;
    const top = -66;
    // Keep the supporting slab below the wearing course. Coplanar top
    // faces fought for depth when the floating origin shifted at a join.
    box(x,top-6.15,center,54,11.7,span,rust);
    box(x,top-.45,center,51,.9,span,mortar);
    for(const side of [-1,1]) {
      box(x+side*26,top+1.2,center,1.4,2.4,span,stone);
      box(x+side*23,top+.04,center,.52,.08,span,0xd3a671);
    }
    for(let d=a+19;d<b-10;d+=27) box(x,top+.055,d,.83,.11,9.5,0xd3a671);
    for(let d=a+43;d<b-34;d+=111) {
      mass('taper',x,floor,top-10,d,28,34,mortar);
      mass('flare',x,top-47,top-10,d,55,37,stone);
      box(x,top-15,d,47,4,41,rust);
    }
  }

  function brokenSpans(d, y) {
    for(const side of [-1,1]) {
      const end = edge(side)+side*range(109,146);
      // The last deck has dropped away from the pier, leaving the steel exposed.
      box(end-side*32,y-20,d,83,9,34,mortar,0,side*.57);
      for(const z of [-13,0,13])box(end-side*32,y-26,d+z,82,7,4,rust,0,side*.57);
      const x = end+side*139;
      box(x,y,d,278,10,36,stone);
      for(const r of [-17,17]) box(x,y+5,d+r,278,2.5,1.4,trim);
      for(const u of [45,176]) {
        const pier = end+side*u;
        mass('taper',pier,floor,y-12,d,39,32,mortar);
        mass('flare',pier,y-38,y-6,d,62,38,stone);
      }
      for(let i=0;i<7;i++) {
        const length = range(3,13);
        box(end-side*length*.25,y-1,d+(i-3)*4.7,length,2,.48,rust,range(-.12,.12),side*.25);
      }
      // The surviving edge girders and impact fan follow the direction
      // of the failed deck. Their footings disappear into the dune.
      for (const offset of [-11, 10]) {
        const reach = offset < 0 ? 42 : 34;
        box(end-side*(reach*.5-4),y-8,d+offset,reach,5.5,4,rust,0,side*.24);
      }
      for (let i=0;i<3;i++) {
        const fragmentX = end+side*(42+i*31);
        const fragmentD = d-32+i*21;
        const height = 39 + i*6;
        const top = -119+i*8;
        mass('box',fragmentX,floor,top-18,fragmentD,21,13,mortar);
        block('breach',fragmentX,top-10,fragmentD,27+i*5,height,14+i*2,
          stone,side*.18,side*(.74+i*.14));
      }
    }
  }

  function buttressedRuin(side,d,setback,top,width,depth) {
    const x = edge(side)+side*setback;
    const yaw = side>0 ? 0 : Math.PI;
    const shoulder = top*.54;
    mass('fin',x,floor,top,d,width,depth,stone,yaw);
    mass('taper',x+side*width*.26,floor,top-25,d+9,width*.44,depth*.8,mortar);
    mass('box',x+side*width*.15,top-10,top+7,d,width*.32,depth*.52,rust);
    for(let i=-2;i<=2;i++) {
      const p = d+i*depth*.16;
      mass('fin',x-side*width*.35,floor,shoulder+i*7,p,width*.40,depth*.09,trim,yaw);
      box(x+side*width*.2,top-22,p,width*.20,2,depth*.085,stone);
    }
    for(let i=0;i<3;i++) {
      box(x+side*(.12+.11*i)*width,shoulder+10+i*22,d-depth*.31,.055*width,27,2,rust);
    }
  }

  // The old civic archive had a central shear wall, a rack of open
  // galleries on the route side and a solid service core behind them.
  function archive(side, setback, levels) {
    const x=u=>edge(side)+side*(setback+u);
    const base=-106, pitch=21, top=base+levels*pitch;
    const loss=pick([2,3,4]), split=levels-loss;
    mass('box',x(67),floor,top-29,250,52,158,mortar);
    mass('breach',x(67),top-30,top+53,250,53,159,stone);
    mass('taper',x(12),floor,base,250,205,195,mortar);
    for(const a of [-1,1]){
      const d=250+a*79;
      mass('box',x(35),base-9,top-23,d,25,22,rust);
      for(let j=0;j<4;j++){
        const h=top-(j===0?0:loss*9)+j*6;
        mass('breach',x(28+j*18),base-10,h+49,d+a*14,12,16,stone);
      }
    }
    // Each cantilever fails back to the next column line. Remnants of
    // the ribs continue through the fracture, beyond the last full deck.
    for(let i=0;i<levels;i++){
      const y=base+i*pitch;
      const bays=i<split?3:i===split?2:1;
      const run=bays*36+range(-3,7), u=43-run/2;
      const d=250+Math.max(0,i-split)*9;
      const depth=159-2*(d-250);
      box(x(u),y,d,run,4.4,depth,stone);
      box(x(u),y-3.6,d,run-3,3,depth-6,rust);
      for(let j=0;j<5;j++){
        const p=188+j*31;
        if(i<split-1 || j>=2 && i<split){
          box(x(-59),y+11,p,6,22,7,mortar);
        }
        if(i>=split && p>=d-depth/2){
          box(x(42-run),y-1,p,range(12,29),1.7,2,rust,0,side*range(.06,.36));
        }
      }
    }
    for(const d of [193,252,306]){
      mass('box',x(-17),base-16,top-pitch*loss,d,10,13,mortar);
      mass('breach',x(-17),top-pitch*loss-9,top+range(-21,38),d,11,13,stone);
    }
    const hinge=base+pitch*(split-1);
    // A detached bank of floor beams folds down from the last intact
    // slab. Split the deck into bays along its real expansion joints.
    for(let i=0;i<4;i++){
      const d=183+i*23, a=.78+.14*i, run=range(59,91);
      const u=-56-.5*run*Math.cos(a), y=hinge-.5*run*Math.sin(a);
      box(x(u),y,d,run,6,22,stone,0,side*a);
      box(x(u+4),y-3,d,run+7,6,5,rust,0,side*a);
      for(let k=-1;k<=1;k++){
        box(x(u-.5*run*Math.cos(a)),y-.5*run*Math.sin(a),d+k*7,range(12,23),.96,1,rust,0,side*(a+.24));
      }
    }
    // Remnant sun screens flank the exposed cross section.
    for(let j=0;j<6;j++){
      const d=263+12*j;
      const h=hinge-(j<2?56:11)+range(-8,11);
      mass('box',x(-69),base-12,h,d,11,6,trim);
      mass('breach',x(-69),h-1,h+22,d,11,6,stone);
    }
    for(let i=0;i<split;i++){
      const y=base+i*pitch;
      box(x(-11),y-1,169,103,2,5,rust);
      for(let j=0;j<3;j++)box(x(-52+32*j),y-4,171,5,7,10,mortar);
    }
    // A fallen facade leans against the broken bay, aligned with its ribs.
    for(let i=0;i<4;i++){
      mass('box',x(-89),floor,-107,162+i*38,38,36,mortar);
      block('breach',x(-98+i*3),-93,162+i*38,23,range(115,189),32,mortar,0,side*.39);
    }
  }

  function rampart(side) {
    const x=edge(side)+side*166;
    for(let i=0;i<6;i++){
      const d=59+i*72, gap=Math.abs(i-2);
      const height=gap===0?-94:gap===1?range(-17,46):range(94,141);
      mass('box',x,floor,height-44,d,72,71,stone);
      mass('breach',x,height-46,height+8,d,73,71,mortar);
      mass('fin',x-side*41,floor,height-36,d+23,74,17,mortar,side>0?0:Math.PI);
      if(gap>1)box(x-side*38,height-37,d,6,7,69,rust);
      else {
        mass('box',x-side*65,floor,-119,d,67,60,mortar);
        block('breach',x-side*66,-108,d,52,126,56,stone,0,side*.81);
      }
    }
  }

  // Fallen pieces follow the broken edge and disappear into the drift.
  // Keep the route's random stream independent of secondary stonework.
  function talus(x,d,side,base){
    for(let j=0;j<9;j++){
      const size=8+23*(.5+.5*Math.cos(j*3.91));
      const dx=j*7+11*Math.sin(j*7.75);
      const depth=d+j*9+13*Math.sin(j*2);
      const sill=base-size*.18-j*2.3;
      mass('taper',x-side*dx,floor,sill,depth,size*.86,size*.69,mortar);
      block('breach',x-side*dx,sill,depth,size,1.24*size,.87*size,mortar,
        j*.83,-side*(.51+.65*Math.sin(j*3.2)));
    }
  }

  function effigy(side, fallen) {
    const scale=fallen ? range(.83,.95) : range(.91,1.03);
    const x=edge(side)+side*(fallen?308:248);
    const lean=side*(fallen?1.15:.16);
    // The jaw disappears into the drift. Outlying stelae mark the
    // remains of the processional stairs that once led to the plinth.
    block('mask',x,fallen?-55:-9,240,257*scale,343*scale,252*scale,
      0xbb9069,-side*range(.63,.86),lean);
    mass('taper',x,floor,-113,240,317,292,mortar);
    for(let i=0;i<4;i++){
      box(x-side*145,-120-i*7,240,49+i*27,15,193+i*15,stone);
      const h=range(9,56), u=x+side*(132+i*23), d=210+i*45;
      mass('box',u,floor,h,d,22,38,mortar);
      mass('breach',u,h-2,h+39,d,22,38,mortar);
    }
    talus(x-side*133,119,side,-124);
    mass('box',x-side*106,floor,-138,99,85,50,mortar);
    block('breach',x-side*106,-123,99,83,102,46,stone,0,-side*.65);
  }

  // A split solar calendar, voussoirs locked between two buried abutments.
  // Missing stones form a single breach at the crown.
  function calendar(side) {
    const x=edge(side)+side*255, radius=range(137,173);
    mass('pyramid',x,floor,-97,240,398,194,mortar);
    const step=Math.PI/22;
    const gap=pick([7,10,13]);
    for(let i=-3;i<=25;i++){
      if(i>=gap && i<gap+5)continue;
      const a=i*step, c=Math.cos(a), s=Math.sin(a);
      for(const [r,w,d,color] of [[radius,43,67,stone],[radius-27,13,42,rust]]){
        box(x+r*c,-38+r*s,240,w,(r+w*.5)*step, d,color,0,a);
      }
      box(x+radius*c,-38+radius*s,203,35,3.2,9,trim,0,a);
    }
    talus(x-side*radius,178,side,-93);
    for(const k of [-1,1]){
      mass('box',x+k*radius,floor,-55,240,68,112,mortar);
      mass('breach',x+k*radius,-57,13,240,68,112,mortar);
    }
  }

  if(section<=26) {
    // Last occupied-looking blocks sit behind low windbreaks and unlit decks.
    if(section===25) {
      tower(-1,edge(-1)-195,193,129,154,174,'blade');
      tower(1,edge(1)+262,287,223,165,185,'spire');
      road(165,length);
    } else {
      buttressedRuin(-1,228,128,182,139,175);
      road(0,length);
    }
    for(const side of [-1,1]) {
      const x = edge(side)+side*range(98,137);
      for(let i=0;i<4;i++) {
        const d = 55+i*114;
        mass('taper',x,floor,-93+i*5,d,36,90,mortar);
        box(x,-90+i*5,d,31,6,86,stone);
      }
    }
    return;
  }
  if(section===27) {
    road(0,length);
    buttressedRuin(-1,284,119,287,145,188);
    buttressedRuin(1,333,119,335,152,201);
    brokenSpans(345,-128);
    return;
  }
  if(section===28) {
    road(0,159);
    for(let i=0;i<6;i++) {
      const depth = (i%3+1)*6;
      box((i-2.5)*8,-72-i*.7,158+depth*.35,7,4,depth,mortar,0,-.05);
    }
    rampart(-1);
    archive(1,191,14);
    return;
  }
  if(section===30) {
    const side = -1;
    const x = edge(side)+side*185;
    const d = 281;
    // Monumental compression towers support a slab above the buried concourse.
    for(const offset of [-71,71]) {
      mass('pyramid',x+offset,floor,137,d,90,152,mortar);
      mass('taper',x+offset,82,224,d,63,87,stone);
    }
    mass('flare',x,115,177,d,265,143,stone);
    box(x,184,d,263,14,145,rust);
    for(let i=-7;i<=7;i++) {
      const u=x+i*15;
      mass('taper',u,186,222+Math.abs(i)*3,d,9,91,trim);
      box(u,171,d-65,4,22,13,mortar);
    }
    mass('pyramid',x,199,261,d,193,112,stone);
    brokenSpans(121,-141);
    return;
  }

  if(section===31){
    // Only the last few bays of the processional road clear the sand.
    for(let i=0;i<6;i++){
      const d=86+i*51;
      box(64-i*15,-136+5*i,d,86,13,53,mortar,.285,-.08);
      mass('box',64-i*15,floor,-136+5*i,d,41,31,rust);
    }
    return;
  }
  if(section===32) {
    effigy(1,false);
    return;
  }

  if(section===34) {
    const x = edge(1)+235, d = 242;
    // The windbreak is made from three staggered, hollow frames.
    for(let i=0;i<3;i++) {
      const p = d+(i-1)*86, u = x+i*47, roof = 199+i*43;
      for(const offset of [-54,54]) {
        if(i===0 && offset<0)block('breach',u-74,-84,p,54,323,57,mortar,0,.19);
        else mass('taper',u+offset,floor,roof,p,58,56,i===0?rust:stone);
      }
      if(i===0){
        mass('box',u-81,floor,-117,p,86,74,mortar);
        box(u+24,roof-19,p,111,25,63,stone,0,.29);
        block('breach',u-87,-88,p,68,155,56,stone,0,-.72);
        continue;
      }
      mass('flare',u,roof-32,roof-1,p,164,63,mortar);
      box(u,roof+7,p,166,16,61,stone);
      box(u,roof+16,p,133,3,51,trim);
      for(let j=-2;j<=2;j++) box(u+j*26,roof-18,p-31,3,30,8,rust);
    }
    return;
  }

  // One monument per long stretch, with a quiet approach on either
  // side. Alternate a shattered dial and a tilted or buried effigy.
  if(section>=35) {
    const span=Math.floor((section-35)/12);
    const beat=(section-35)%12;
    const encounter=3+((span*7+2)%6);
    if(beat===encounter) {
      const bank=pick([-1,1]);
      if(span%2===0)calendar(bank);
      else effigy(bank,span%4===1);
      return;
    }
    if(Math.abs(beat-encounter)===1)return;
    const family=pick(['wall','open','archive','open','spans','core']);
    const bank=pick([-1,1]);
    if(family==='wall')rampart(bank);
    if(family==='archive')archive(bank,range(194,240),pick([10,13,16]));
    if(family==='spans')brokenSpans(range(98,374),range(-116,-76));
    if(family!=='core'){
      if(family!=='open' || path.sample(240).openness<.53){
        mass('pyramid',edge(-bank)-bank*range(558,784),floor,range(86,312),250,335,274,mortar);
      }
      return;
    }
  }
  // Long unbuilt intervals frame ruins on a single bank. Section-local
  // seeds vary the setbacks, the silhouette families and the scale.
  const side = pick([-1,1]);
  const openBasin = section===29 || section===33 || (section>35 && path.sample(240).openness>.49);
  for(let i=0;i<(openBasin?2:4);i++) {
    const d = 61+i*110+range(-7,7);
    const x = edge(side)+side*range(233,507);
    const width = range(60,142);
    const kind=pick(['pyramid','taper','shaft']), top=range(-67,198);
    const depth=range(51,101), color=pick([stone,mortar,rust]);
    mass(kind,x,floor,top,d,width,depth,color);
    if(kind!=='pyramid'){
      const scale=kind==='shaft'?.8:.72;
      mass('breach',x,top-3,top+38,d,width*scale,depth*scale,color);
      for(let j=-1;j<=1;j++){
        const u=x+j*width*.24;
        box(u,top-46,d-depth*.36,6,67,depth*.12,rust);
      }
    }
    if(i%2===0) mass('box',x-side*33,floor,-109,d,112,94,stone);
  }
  if(openBasin) {
    // Leave the crown of the effigy against open sky on the approach.
    if(section!==33)mass('pyramid',edge(-side)-side*430,floor,range(176,311),255,367,349,mortar);
  } else {
    buttressedRuin(-side,236,range(144,221),range(146,318),range(113,158),range(145,201));
    if(section%3===1) brokenSpans(254,range(-156,-104));
    if(section%7===4) road(85,351,side*89);
  }
}
