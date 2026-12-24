'use strict';

// Each entry sets a composition for one streamed section. Building footprints,
// rooflines and service details vary within that composition using the section seed.
const holographicRoute = [
  null, null, null, null,
  'halcyon', 'basin', 'service', 'chorus',
  'terraces', 'basin', 'nacre', 'service',
  'terraces', 'meridian', 'basin', 'service',
  'lacuna', 'border'
];

function holographicClimate(distance) {
  // Distance, district strength, and hue bias. Negative tilts toward cyan.
  const keyframes = [
    [0, 1, 0], [790, 1, 0], [1450, .65, -.32],
    [2010, .95, -.67], [2680, .72, -.58], [3140, .71, .33],
    [3580, .94, .59], [4160, .61, .08], [4930, .98, .68],
    [5580, .68, .21], [6370, .95, -.46], [7060, .66, -.65],
    [7780, .63, -.42], [8250, .37, -.22], [9020, 0, 0]
  ];
  const next = keyframes.findIndex(frame => distance < frame[0]);
  if (next < 0) return { strength: 0, hue: 0 };
  const [start, strength, hue] = keyframes[next-1];
  const [end, targetStrength, targetHue] = keyframes[next];
  const t = (distance-start)/(end-start);
  const blend = t*t*(3-2*t);
  return {
    strength: strength+(targetStrength-strength)*blend,
    hue: hue+(targetHue-hue)*blend
  };
}

function buildHolographicExpansion({ section, path, mass, box, lit, display, tower, crossing, mast, range, pick }) {
  const beat = holographicRoute[section];
  const base = -460;
  const steel = 0x202737, glass = 0x171e32, concrete = 0x344050, trim = 0x556179;
  const white = 0xb7c4dc, amber = 0xeabd91;
  const bounds = path.envelope(0,AfterlightWorld.length);
  const edge = side => side<0 ? bounds.left : bounds.right;
  const side = ({ halcyon: -1, chorus: 1, nacre: -1, meridian: 1, lacuna: -1 })[beat] ?? pick([-1,1]);
  const across = path.sample(240);
  const mood = beat==='basin' || beat==='border' ? 'open' : beat==='service' ? 'close' : 'mixed';

  function ledges(bank, d, setback, levels) {
    const x = edge(bank)+bank*setback;
    const y = path.sample(d).y - range(112,155);
    const span = range(93,137), depth = range(99,145);
    mass('flare',x,base,y-5,d,span,depth,concrete);
    for (let level=0;level<levels;level++) {
      const w = span*(1-.14*level);
      const top = y+level*range(19,28);
      const center = x+bank*level*9;
      mass('taper',center,top-23,top,d,w,depth-13*level,steel);
      box(center,top-1,d,w,2,depth-13*level,trim);
      if (level%2===0) for (let i=-2;i<=2;i++) {
        lit(center+i*w*.14,top-7,d-(depth-13*level)*.49,3.2,.65,1,white);
      }
    }
  }

  function darkBank(bank) {
    const x = edge(bank)+bank*range(125,166);
    const roof = across.y+range(185,340);
    const kind = pick(['blade','gate','terrace','crown']);
    tower(bank,x,roof,222,range(115,147),range(151,184),kind);
    for (const d of [141,295]) {
      const pier = x-bank*43;
      mass('taper',pier,base,across.y+47,d,38,34,glass);
      box(pier,across.y+39,d,45,4,39,trim);
      lit(pier-bank*20,across.y+34,d,1,1,4,amber);
    }
  }

  function spires(bank) {
    for (let i=0;i<5;i++) {
      const d = 65+i*85+range(-16,16);
      const x = edge(bank)+bank*range(382,590);
      const height = across.y+range(28,218);
      const w = range(37,63);
      mass(pick(['shaft','taper','fin']),x,base,height,d,w,range(46,72),concrete);
      mass('taper',x+bank*7,height,height+range(9,36),d,w*.42,29,steel);
      if (i%2===0) {
        mast(x,height+32,d,range(22,36));
        for(let j=0;j<3;j++) lit(x+w*.18,height-27*j-28,d-24,2.1,1.6,1,white);
      }
    }
  }

  if (mood==='open') {
    for(const bank of [-1,1]) {
      spires(bank);
      ledges(bank,150,range(161,237),2);
      if(bank===side) ledges(bank,350,range(181,248),3);
    }
    if(beat==='border') crossing(240,-.26,'viaduct',false);
    else if(section===9 || section===14) crossing(242,range(-.25,.25),'stayed',false);
    return;
  }

  spires(-side);
  if (beat==='service' || beat==='terraces') {
    darkBank(side);
    if(mood==='close') {
      ledges(-side,112,range(149,203),3);
      const profile = pick(['spire','blade','gate']);
      tower(-side,edge(-side)-side*range(191,224),across.y+range(165,326),340,136,146,profile);
      if(section===6) crossing(223,-.25,'gallery',true);
      else {
        // Broken sightline along a longitudinal transfer gallery. Its
        // hanging fins sit on the far bank of this narrower passage.
        const x=edge(side)+side*101;
        const roof=across.y+range(68,96);
        box(x,roof,231,65,15,328,steel);
        for(let i=0;i<7;i++){
          const d=89+46*i;
          mass('fin',x,base,roof-6,d,53,25,concrete,side<0?Math.PI:0);
          lit(x-side*33,roof-7,d,1,1,10,i%3===0?amber:white);
        }
      }
    } else {
      ledges(-side,124,range(155,204),4);
      ledges(-side,341,range(161,227),3);
      if(section===8) crossing(276,.25,'enclosed',false);
      else crossing(234,-.28,'conduit',false);
    }
    return;
  }

  // Landmarks have a low foreground bank and a silhouette specific to the display.
  ledges(-side,105,range(138,204),2);
  ledges(-side,339,range(121,195),3);
  const d = range(268,292);
  const y = path.sample(d).y;

  if (beat==='halcyon' || beat==='lacuna') {
    const wide = beat==='halcyon';
    const width = wide ? 242 : 138;
    const height = wide ? 117 : 53;
    const x = edge(side)+side*(width*.5+range(53,76));
    const center = y+(wide ? 78 : 6);
    // The luminous frieze is recessed into a cantilevered exchange.
    // The podium must end behind the screen even at its widest floor.
    mass('shaft',x,base,center-30,d+74,width*.78,138,glass);
    mass('flare',x,center-74,center-56,d+46,width+17,83,steel);
    box(x,center,d+6,width+12,height+10,19,steel);
    box(x,center+height*.5+7,d,width+26,4,30,trim);
    for (const option of [-1,1]) {
      const post = x+option*(width*.5+3);
      box(post,center,d-4,4,height+12,15,trim);
      lit(post,center-height*.5-5,d-12,3,.6,1,white);
    }
    display(beat,x,center,d-4,width,height,0);
    tower(side,x+side*(width*.5+50),y+range(230,390),d+25,124,143,wide?'gate':'blade');
    crossing(152,side*.19,'viaduct',false);
    return;
  }

  const width = beat==='nacre' ? 172 : beat==='chorus' ? 213 : 244;
  const height = beat==='nacre' ? 258 : beat==='chorus' ? 235 : 193;
  const x = edge(side)+side*(width*.53+range(42,57));
  const center = y+range(31,49);
  const platform = center-height*.51;
  if (beat==='meridian') {
    // A cable-supported shaft carries a ring of emitters above the basin.
    mass('shaft',x,base,platform-17,d,88,92,steel);
    mass('flare',x,platform-78,platform-14,d,width*.94,139,concrete);
    mass('drum',x,platform-12,platform,d,width*.96,158,steel);
    for(let i=0;i<14;i++) {
      const angle=i*Math.PI/7;
      const u=x+Math.sin(angle)*width*.405, p=d+Math.cos(angle)*67;
      box(u,platform+2,p,6,4,5,trim);
      lit(u,platform+4,p,2,.6,2,white);
    }
    crossing(173,.23,'viaduct',false);
    const pier=edge(side)+side*354;
    for(const offset of [-69,69]){
      mass('pyramid',pier+offset,base,center+157,d+36,106,108,glass);
      mass('taper',pier+offset,center+115,center+205,d+36,22,33,trim);
    }
    box(pier,center+121,d+36,163,11,42,steel);
  } else {
    mass('shaft',x,base,platform-14,d,width*.76,116,glass);
    mass('flare',x,platform-57,platform-4,d,width*1.06,131,concrete);
    box(x,platform-2,d,width*1.08,4,136,steel);
    for(let i=-4;i<=4;i++) {
      const u=x+i*width*.098;
      box(u,platform+1.2,d-55,5,2.4,9,trim);
      if(i%3===0) lit(u,platform+2.7,d-55,2,.6,3,white);
    }
    const back = x+side*(width*.55+47);
    if(beat==='chorus') {
      for(let i=0;i<4;i++) {
        mass('fin',back+i*side*36,base,center+95+i*42,d+i*17,57,74,concrete,side<0?Math.PI:0);
      }
    } else {
      tower(side,back,center+222,d+45,137,149,'spire');
      crossing(198,-.24,'viaduct',false);
    }
  }
  display(beat,x,center,d,width,height,beat==='nacre' ? -side*.35 : 0);
}
