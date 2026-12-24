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
      const end = edge(side)+side*range(75,125);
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
      box(x+side*(.12+.11*i)*width,shoulder+10+i*22,d-depth*.484,.055*width,27,2,rust);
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
    brokenSpans(347,-112);
    buttressedRuin(1,276,183,195,158,206);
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

  if(section===34) {
    const x = edge(1)+235, d = 242;
    // The windbreak is made from three staggered, hollow frames.
    for(let i=0;i<3;i++) {
      const p = d+(i-1)*86, u = x+i*47, roof = 199+i*43;
      for(const offset of [-54,54]) {
        mass('taper',u+offset,floor,roof,p,58,56,i===0?rust:stone);
      }
      mass('flare',u,roof-32,roof-1,p,164,63,mortar);
      box(u,roof+7,p,166,16,61,stone);
      box(u,roof+16,p,133,3,51,trim);
      for(let j=-2;j<=2;j++) box(u+j*26,roof-18,p-31,3,30,8,rust);
    }
    return;
  }

  // Long unbuilt intervals frame ruins on a single bank. Section-local
  // seeds vary the setbacks, the silhouette families and the scale.
  const side = pick([-1,1]);
  const openBasin = section===29 || section===33 || (section>35 && path.sample(240).openness>.49);
  for(let i=0;i<(openBasin?2:4);i++) {
    const d = 61+i*110+range(-7,7);
    const x = edge(side)+side*range(233,507);
    const width = range(60,142);
    mass(pick(['pyramid','taper','shaft']),x,floor,range(-67,198),d,width,range(51,101),pick([stone,mortar,rust]));
    if(i%2===0) mass('box',x-side*33,floor,-109,d,112,94,stone);
  }
  if(openBasin) {
    mass('pyramid',edge(-side)-side*430,floor,range(176,311),255,367,349,mortar);
  } else {
    buttressedRuin(-side,236,range(144,221),range(146,318),range(113,158),range(145,201));
    if(section%3===1) brokenSpans(254,range(-156,-104));
    if(section%7===4) road(85,351,side*89);
  }
}
