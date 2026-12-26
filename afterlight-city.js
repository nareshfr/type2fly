'use strict';

// Shared by the renderer and the offline clearance / capacity checks.
const cityCapacity = {
  frozen: 144, fitting: 448, relay: 1, box: 800, taper: 128, pyramid: 32, flare: 32, fin: 64,
  citadel: 24, shaft: 40, stack: 12, drum: 144, pipe: 32, light: 320, ring: 2, sand: 1, mask: 1, breach: 48,
  elder: 4, banyan: 4, wallRoot: 8, tree: 64, sapling: 56, snag: 32, vine: 104, scrub: 480, flood: 1, cascade: 4
};

// X points across the route, d increases along it. Yaw turns a span in
// plan and tilt inclines a beam in the span's vertical plane.
function buildAfterlightCity(path, random, block, lamp, section, effect = () => {}, display = () => {}, district = null, expansion = null, desert = null, reclaimed = null) {
  const base = -460, length = AfterlightWorld.length;
  const steel = 0x1d2830, rim = 0x586772, iron = 0x38434a, recess = 0x101921;
  const stone = [0x394852, 0x303b44, 0x48545c, 0x263642, 0x3b4952, 0x504e4a];
  const amber = 0xffbd77, copper = 0xd08b52;
  const range = (a, b) => a + (b - a) * random();
  const pick = list => list[Math.floor(random() * list.length)];
  const box = (...args) => block('box', ...args);
  const lit = (...args) => block('light', ...args);
  const mass = (kind, x, floor, top, d, w, depth, color, yaw = 0) =>
    block(kind, x, (top + floor) / 2, d, w, top - floor, depth, color, yaw);

  function mast(x, roof, d, height) {
    box(x, roof + 3, d, 8, 6, 8, steel);
    block('taper', x, roof + height * .32, d, 3, height * .64, 3, iron);
    box(x, roof + height * .62, d, .72, height * .76, .72, rim);
    lit(x, roof + height, d, 1.1, 1.3, 1.1, 0xe65d3a);
  }

  // Screens sit behind the jambs and slanted louvres. The narrow
  // maintenance walk has a handrail and a pair of door lights.
  function intake(x, y, d, span, side) {
    const at = u => x - side * u;
    box(at(1), y, d, 6, 32, span, recess);
    for (let i = -4; i <= 4; i++) {
      box(at(5), y + 2.8*i, d, 3.8, 1.1, span, iron, 0, side*.35);
    }
    for (const k of [-1, 1]) {
      const p = d+k*span*.5;
      box(at(3), y, p, 11, 36, 3, iron);
      lit(at(9), y-12, p, .5, 1.7, .85, amber);
    }
    box(at(4), y+16, d, 13, 3, span+5, steel);
    box(at(6), y-16, d, 15, 2, span+6, iron);
    box(at(13), y-13.4, d, .25, .26, span+5, rim);
    for (let k = -3; k <= 3; k++) box(at(13), y-14.2, d+k*span/6, .24, 1.6, .24, iron);
  }

  function station(side) {
    const d = 175, y = path.sample(d).y - 20;
    const bounds = path.envelope(98, 252);
    const edge = side > 0 ? bounds.right : bounds.left;
    const x = u => edge + side * (32 + u);
    // A deep vehicle bay between the splayed buttresses, with the
    // landing circle set into a double-skin chamfered steel apron.
    mass('shaft', x(148), base, y+412, d, 158, 212, iron);
    mass('box', x(83), base, y+204, d, 47, 192, steel);
    mass('flare', x(51), y-55, y-8, d, 93, 144, steel);
    mass('box', x(47), y-10, y-.9, d, 91, 150, iron);
    box(x(1.4), y-6, d, 1.2, 2, 146, recess);
    mass('box', x(46), y-1, y, d, 91, 150, steel);
    box(x(63), y+28, d, 15, 56, 89, recess);
    box(x(60), y+63, d, 44, 16, 102, iron);
    box(x(48), y+54, d, 12, 3, 92, steel);
    for (let i = -4; i <= 4; i++) {
      box(x(55), y+17, d+i*8, 1.8, 34, 7.75, steel);
      if (i % 3) lit(x(54), y+48, d+i*8, .42, 1.4, 6, copper);
    }
    for (const sign of [-1, 1]) {
      const p = d + sign*49;
      block('fin', x(60), y-11, p, 45, 305, 22, iron, side < 0 ? Math.PI : 0);
      box(x(35), y+1.3, p, 3, 2.6, 4, steel);
      lit(x(35), y+2.75, p, 2.6, .42, 3.8, amber);
      lamp(x(35), y+5, p);
      for (let i = 0; i < 3; i++) {
        const u = 55 + 5*i;
        block('drum', x(u), y-86, d+sign*66, 3.7, 258, 3.7, i ? iron : rim);
        for (let j = 0; j < 5; j++) box(x(u), y-180+j*45, d+sign*66, 5, 2, 5, steel);
      }
      intake(x(60), y-103, d+sign*24, 38, side);
      box(x(34), y+.3, d+sign*60, 54, .6, .65, rim);
      for (let i = 0; i < 10; i++) {
        const u = 8+i*4;
        box(x(u), y+1, d+sign*65, .27, 2, .27, rim);
      }
      box(x(26), y+2, d+sign*65, 37, .24, .24, rim);
    }
    lamp(x(50), y+4, d);
    block('drum', x(29), y-3, d, 58, 6.4, 58, steel);
    block('ring', x(29), y+.28, d, 51, 1, 51, 0xffd596);
    for (let i = 0; i < 16; i++) {
      const a = Math.PI * 2 * i / 16;
      const u = 29 + Math.cos(a)*27, p = d + Math.sin(a)*27;
      box(x(u), y+.5, p, .95, .7, .95, steel);
      lit(x(u), y+1, p, .84, .38, .84, amber);
    }
    for (let i = -4; i <= 4; i++) {
      const p = d+i*14;
      box(x(2), y-1.8, p, 2.9, 3.9, 1.1, iron);
      lit(x(2), y+.4, p, 1.35, .8, 1.4, amber);
    }
  }

  // The cooling stacks narrow at the throat and open into a lip. A pipe
  // manifold feeds each bank from the rooftop plant along the front edge.
  function works(x, top, d, w, depth) {
    const size = Math.min(depth*.42, w*.37);
    const count = random() < .6 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const u = x + (i-(count-1)/2)*size*1.09, p = d+depth*.12;
      effect('steam', u, top+size, p, size*.8);
      mass('stack', u, top, top+size*.93, p, size, size, iron);
      for (let k = 0; k < 8; k++) {
        const a = k*Math.PI/4;
        const r = size*.407;
        box(u+r*Math.cos(a), top+size*.084, p+r*Math.sin(a), 2, size*.19, 2, steel, a, .34);
      }
      mass('drum', u, top+size*.93, top+size, p, size*.725, size*.725, steel);
      mass('drum', u, top+size, top+size+.6, p, size*.61, size*.61, recess);
    }
    const h = range(38,112);
    for (let i = 0; i < 3; i++) {
      const u = x + w*(.31-.09*i), p = d-depth*.26;
      const cap = top + h*(i ? .78 : 1);
      mass('drum', u, top, cap, p, 5, 5, steel);
      mass('drum', u, cap-4, cap-2, p, 6, 6, rim);
      lit(u, cap, p, 1.2, 1, 1.2, 0xe55839);
      block('pipe', x, top+9, d-depth*.31+i*4, w*.69, 3.4, 3.4, i ? steel : iron);
    }
    box(x-w*.23, top+7, d-depth*.25, w*.19, 14, depth*.22, iron);
  }

  function crown(x, roof, d, w, depth) {
    const h = range(12,45);
    mass('taper', x, roof, roof+h, d, w*.67, depth*.63, steel);
    mass('box', x, roof+h, roof+h+3, d, w*.48, depth*.46, iron);
    if (random() < .74) mast(x-w*.09, roof+h+3, d, range(26,86));
    for (let i = 0; i < 3; i++) {
      const u = x+w*.15;
      box(u, roof+h+6, d+(i-1)*depth*.12, w*.09, 6, depth*.08, rim);
    }
  }

  function tower(side, x, top, d, w, depth, family) {
    const color = pick(stone);
    const at = u => x + side*u*w;
    if (family === 'terrace') {
      const rise = Math.min((top-base)*.145, range(31,65));
      mass('shaft', x, base, top-3*rise, d, w, depth, color);
      for (let i = 0; i < 3; i++) {
        const floor = top-(3-i)*rise, width = w*(.82-i*.2);
        const u = at(i*.085);
        mass('taper', u, floor, floor+rise-5, d, width, depth*(.83-i*.18), color);
        mass('box', u, floor+rise-5, floor+rise, d, width*.7, depth*(.56-i*.12), steel);
        for (let j = -3; j <= 3; j++) {
          if (random()<.64) lit(u-side*width*.36, floor+rise-3, d+depth*.044*j, 1.6, 1.4, depth*.037, copper);
        }
      }
      crown(at(.17), top, d, w*.37, depth*.4);
    } else if (family === 'spire') {
      mass('citadel', x, base, top, d, w, depth, color);
      for (const k of [-1,1]) {
        mass('pyramid', at(.23*k), base, top-range(74,185), d-depth*.27, .2*w, .34*depth, iron);
      }
      crown(x, top, d, w*.45, depth*.45);
    } else if (family === 'blade') {
      // Three staggered, swept fins rise from a common backbone.
      mass('shaft', at(.22), base, top, d, w*.55, depth*.85, steel);
      for (let j = -1; j <= 1; j++) {
        const p = d+j*depth*.33;
        const h = top-(j+1)*range(34,87);
        mass('fin', at(-.09), base, h, p, w*.82, depth*.28, j ? color : iron, side<0 ? Math.PI : 0);
        mass('box', at(.18), h, h+7, p, w*.17, depth*.17, steel);
      }
    } else if (family === 'gate') {
      const split = top-204;
      mass('shaft', x, base, split, d, w, depth, color);
      for (const k of [-1,1]) {
        mass('taper', at(k*.315), split-51, top, d, w*.29, depth*.78, color);
      }
      mass('flare', x, top-68, top-23, d, w, depth*.93, iron);
      mass('box', x, top-23, top-15, d, w*.94, depth*.87, recess);
      mass('taper', x, top-15, top+7, d, w, depth, iron);
      box(x, split+46, d, w*.68, 11, 16, steel);
      mast(at(.26), top+7, d, 45);
    } else {
      const industrial = family === 'works';
      mass('shaft', x, base, industrial ? top : top-51, d, w, depth, color);
      if (industrial) works(x, top, d, w*.91, depth*.9);
      else {
        mass('flare', x, top-71, top-23, d, w*1.18, depth, color);
        mass('box', x, top-23, top-11, d, w*1.14, depth*.95, recess);
        for (let j = -7; j <= 7; j++) {
          const u = x+w*.06*j;
          box(u, top-17, d-depth*.48, 1.8, 15, 6, iron, 0, .26);
          if (j%4) lit(u+3, top-17, d-depth*.477, 3.9, 1.5, .6, copper);
        }
        mass('taper', x, top-11, top+11, d, w*1.2, depth, iron);
        crown(x, top+11, d, w*.71, depth*.68);
      }
      // Service core with external risers, a duct and an inset intake.
      const wall = at(-.435);
      mass('box', wall, base, top-6, d, 16, depth*.43, steel);
      intake(wall-side*8, top-52, d, depth*.34, side);
      for (let i = -1; i <= 1; i++) {
        const u = x+i*6, p = d-depth*.41;
        mass('drum', u, base, industrial ? top-26 : top-42, p, 5, 5, i ? iron : rim);
        for (let j = 1; j <= 4; j++) box(u, top-55*j, p, 6, 2.1, 9, steel);
      }
    }
  }

  // Paired towers have a shared podium and a glazed transfer level.
  function precinct(side, near, d, height) {
    const x = near+side*74;
    const y = height-133;
    mass('taper', x+side*87, base, y-187, d, 320, 179, steel);
    tower(side, x, height, d, 139, 135, 'spire');
    tower(side, x+side*193, height+81, d+24, 137, 116, 'blade');
    if (section === 4) {
      const front = d-66;
      const roofline = height-126;
      box(x, roofline, front+7, 142, 60, 31, steel);
      for (const offset of [-.38,.38]) {
        const u = x+offset*136;
        box(u, roofline-33, front+12, 6, 33, 27, iron);
        lit(u, roofline-30.5, front-8, 3, .75, 1.3, 0xf2b57e);
      }
      display('verdant', x, roofline, front-9, 136, 55, 0);
    }

    const middle = x+side*96;
    box(middle, y, d, 193, 17, 22, recess);
    for (const v of [-9, 9]) box(middle, y+v, d, 193, 5, 29, iron);
    for (let i = -7; i <= 7; i++) {
      box(middle+i*9, y, d-11, 1.8, 16, 4, iron, 0, -.18);
      if (i%3) lit(middle+i*9+4, y+2, d-11, 5, 2, .7, amber);
    }
    box(middle, y-59, d+7, 212, 6, 13, steel);
    block('pipe', middle, y-53, d+7, 212, 6, 6, iron);
  }

  // Local coordinates let the superstructure, piers and maintenance
  // fittings follow one oblique crossing, including the two end stations.
  function crossing(d, yaw, type, over) {
    const x = path.sample(d).x;
    const reach = Math.ceil(378*Math.abs(Math.sin(yaw))+41);
    const bounds = path.envelope(Math.max(0,d-reach), Math.min(length,d+reach));
    const y = over ? bounds.high + (type === 'gallery' ? 108 : section === 0 ? 48 : range(61, 93)) : bounds.low - range(116, 194);
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    function span(kind, u, v, p, w, h, depth, color, tilt = 0) {
      block(kind, x + u * cos - p * sin, y + v, d + u * sin + p * cos,
        w, h, depth, color, yaw, tilt);
    }
    const width = 672;
    for (const sign of [-1, 1]) {
      const pier = sign * range(110, 146);
      const foot = base - y;
      span('box', sign * 330, foot / 2 + 39, 0, 76, 78 - foot, 70, pick(stone));
      span('flare', sign * 330, 28, 0, 92, 34, 82, iron);
      span('box', sign * 330, 45, 0, 96, 9, 82, steel);
      for (const p of [-9, 9]) {
        span('taper', pier, foot / 2, p, 26, -foot, 12, iron);
      }
      span('flare', pier, -24, 0, 61, 36, 31, iron);
      span('box', pier, -9, 0, 62, 4, 32, steel);
      span('box', pier, -48, 0, 25, 3, 27, steel);
      for (const k of [-1, 1]) {
        span('box', pier+k*20, -26, -15, 4, 42, 4, steel, -k*.48);
        span('light', pier+k*21, -9, -16.3, 8, .9, 1, amber);
        span('box', pier+k*8, foot/2-22, -15, 2, -foot-45, 2.2, steel);
      }
      if (type === 'stayed') {
        span('taper', pier, 31, 0, 13, 80, 10, iron);
        span('light', pier, 72, 0, 1.3, 2, 1.3, amber);
        for (const run of [-104, -76, 76, 104]) {
          span('box', pier + run / 2, 33, 0, Math.hypot(run, 60), .83, 1.2, steel, Math.atan(-60 / run));
        }
      }
    }
    for (const p of [-10, 10]) span('box', 0, -4, p, width, 8, 6, steel);
    span('box', 0, 1, 0, width, 3, 34, iron);
    if (type === 'gallery') {
      span('box',0,9,0,width,14,27,recess);
      span('box',0,18,0,width,6,33,steel);
      for (let i=-43;i<=43;i++) {
        span('box',i*7,9,-14,1,15,2,iron);
        if (i%27===1 || i%27===2 || i%27===-9)
          span('light',i*7+3.5,7,-14,5,.82,.6,copper);
      }
      for (const k of [-1,1]) span('box',0,-9,k*13,width,2,2,rim);
    } else if (type === 'enclosed') {
      span('box', 0, 8, 0, width, 12, 24, recess);
      span('box', 0, 17, 0, width, 7, 31, iron);
      for (let u = -280; u <= 280; u += 16) {
        span('box', u, 8, -12, 2, 12, 5, iron, .18);
        if (random() < .31) span('light', u + 7, 9, -12, 9, 1.3, .5, copper);
      }
    } else if (type === 'conduit') {
      for (const p of [-10, 0, 10]) span('pipe', 0, 8, p, width, 9, 9, p === 0 ? steel : iron);
      for (let u = -276; u <= 276; u += 46) {
        span('box', u, 8, -15, 3, 11, 2, steel);
        span('box', u, 14, 0, 3, 2, 32, steel);
      }
    } else {
      for (let u = -275; u <= 275; u += 25) {
        span('box', u, -3, 0, 2, 6, 32, iron);
        span('box', u, 4, -15, 1.4, 3, 1.4, steel);
        span('light', u, 5.7, -15, 1.3, .6, 1.3, amber);
      }
      for (const p of [-16, 16]) span('box', 0, 3, p, width, 1.5, 1.8, rim);
      for (const p of [-7, 7]) {
        span('box', 0, 2.7, p, width, 1, 10.8, steel);
        for (const k of [-2, 2]) span('box', 0, 3.5, p+k, width, .86, .7, rim);
      }
    }
  }

  // The route passes beneath a suspended concourse at selected reveals.
  // Sloped legs sit outside the corridor and carry the upper transfer
  // truss. Paired ties descend through the drum to the lower gallery.
  function interchange() {
    const d = 240, x = path.sample(d).x;
    const roof = path.envelope(146, 334).high + 171;
    const run = 198, h = roof - base;
    for (const sign of [-1, 1]) {
      const pier = x + sign * run;
      for (const direction of [-1, 1]) {
        const p = d + direction * 55;
        block('taper', pier, base + h / 2, p, 63, h + 18, 45, iron, 0, sign * .097);
        box(pier - sign * 31, roof + 44, p, 28, 102, 30, steel);
        mast(pier - sign * 31, roof + 95, p, 31);
        if (sign === 1) box(x, roof, p, 413, 24, 22, iron);
        for (const u of [72, 115]) {
          box(x + sign * u, roof - 38, p, 4, 84, 6, steel);
        }
        box(x + sign * 84, roof + 31, p, 179, 6, 9, steel, 0, sign * .29);
      }
      box(pier - sign * 31, roof + 39, d, 19, 19, 114, iron);
    }
    block('drum', x, roof - 55, d, 296, 28, 165, steel);
    block('drum', x, roof - 39, d, 307, 7, 174, iron);
    block('drum', x, roof - 70, d, 313, 6, 180, rim);
    block('drum', x, roof - 78, d, 253, 11, 145, recess);
    for (let i = -9; i <= 9; i++) {
      const a = i * .144;
      const u = x + Math.sin(a) * 145, p = d - Math.cos(a) * 81;
      box(u, roof - 54, p, 3, 28, 12, iron, a);
      if (i % 4 !== 0) lit(u, roof - 54, p - 4, 1.6, 7, 5, copper, a);
    }
    if (section === 2) {
      box(x, roof-72, d-95, 122, 9, 16, steel);
      display('concourse', x, roof-72, d-103.2, 117, 8, 0);
    }
    effect('beam', x-36, roof-89, d-49);
    for (const p of [-49, 49]) {
      box(x, roof - 80, d + p, 205, 9, 13, steel);
      block('pipe', x, roof - 85, d + p, 201, 4, 4, iron);
      for (let j = -5; j <= 5; j++) {
        box(x+j*18, roof-85, d+p, 2, 7, 14, steel);
        if (j%3) lit(x+j*18, roof-89, d+p, 1.4, 1.3, 6, amber);
      }
    }
    for (let j = -7; j <= 7; j++) {
      box(x+j*13, roof-84, d, 3, 5, 93, iron);
      if (j%2) lit(x+j*13, roof-87, d, .68, 1, 34, copper);
    }
  }

  // A fine-grained lower city and staggered satellite clusters provide
  // parallax through the gaps. Keep the upper silhouette discontinuous.
  function skyline(side) {
    for (let i = 0; i < 6; i++) {
      const d = i*80+40, here = path.sample(d);
      const u = here.x + side*range(28, 158);
      const court = district && (section === 0 || section === 1);
      const openBasin = expansion && ['basin','border'].includes(holographicRoute[section]);
      const y = here.y - range(149, 336) - (court ? 64 : openBasin ? 47 : 0);
      const w = range(53,110);
      mass(pick(['taper','box','shaft']), u, base, y, d, w, 73, pick(stone));
      // Vary the equipment and its offset together within this roof.
      const plant = random(), offset = (plant-.5)*w*.34;
      if (plant<.17) {
        for (const k of [-1,1]) {
          const p = d+k*13;
          mass('drum', u, y, y+16, p, 22, 22, iron);
          mass('drum', u, y+16, y+18, p, 18, 18, recess);
        }
        block('pipe', u, y+6, d, w*.7, 5, 5, steel);
      } else if (plant<.43) {
        const h = 9+plant*38;
        box(u+offset, y+h/2, d, w*.48, h, 32, steel);
        for (let j = -2; j <= 2; j++) {
          box(u+offset+j*4, y+h+3, d-6, 3, 6, 11, iron);
          if (j%2) lit(u+offset+j*4, y+8, d-16, 3, 1.4, 1, amber);
        }
      } else if (plant<.6) {
        mass('pyramid', u, y, y+32, d, w*.65, 49, iron);
        mast(u, y+32, d, 64);
      } else if (plant<.85) {
        const h = 25+plant*51;
        for (let j = -1; j <= 1; j++) {
          const p = d+j*12;
          mass('drum', u+offset, y, y+h+j*8, p, 7, 7, steel);
          lit(u+offset, y+h+j*8, p, 1.4, 1, 1.4, copper);
        }
        box(u, y+6, d, w*.61, 12, 42, iron);
      }
      const mid = here.x+side*range(296,462);
      const roof = here.y+range(-146,138) - (basin || (expansion && section===4 && side===-1) ? 146 : 0);
      const profile = pick(['taper','fin','shaft']), width = range(76,149);
      mass(profile, mid, base, roof, d, width, 78, pick(stone), side < 0 ? Math.PI : 0);
      const center = profile === 'fin' ? mid+side*.23*width : mid;
      const cap = range(7,67), size = Math.min(range(33,58), width*.46);
      mass(plant < .36 ? 'box' : 'taper', center, roof, roof+cap, d, size, 41, iron);
      if (cap>47) mast(center, roof+cap, d, 24+plant*43);
      if (random()<.54) {
        const far = here.x+side*range(586,969), peak = range(194,539);
        mass(pick(['citadel','pyramid','taper']), far, base, peak, d, range(117,230), 79, pick(stone));
        mass('taper', far+side*43, base, peak*.61, d-10, 60, 54, steel);
      }
    }
  }

  if (reclaimed && section >= ReclaimedDistrict.firstSection) {
    reclaimed({ section, path, block, mass, box, range, pick });
    return;
  }

  if (desert && section >= AmberExpanse.firstSection) {
    desert({ section, path, block, mass, box, tower, range, pick });
    return;
  }

  const openness = path.sample(length/2).openness;
  const bank = random() < .5 ? -1 : 1;
  const hall = section === 2 || (section > 6 && openness > .52 && section % 5 === 0 && random()<.52);
  const dock = section === 0 || (section > 5 && !hall && openness<.44 && random()<.28);
  const basin = section > 5 && openness > .65 && !hall;
  const open = section === 1 || section === 3 || section === 4 || (section > 5 && openness>.49);
  for (const side of [-1, 1]) skyline(side);

  const assembly = district && (section === 0 || section === 1) ? district :
    expansion && holographicRoute[section] ? expansion : null;
  function infrastructure() {
    if (section >= 0) buildAfterlightInfrastructure({
      path, section, mass, block, box, lit, mast, range, pick, effect, display,
      beat: expansion && holographicRoute[section]
    });
  }
  if (assembly) {
    assembly({ section, path, mass, box, lit, display, tower, crossing, mast, range, pick });
    infrastructure();
    box(0, base-5, length/2, 4200, 10, length, steel);
    return;
  }

  // The first bend leaves the station, grazes the flank of the transit
  // hall, then opens onto a basin with twin spires on the far shore.
  // Subsequent bends use spline openness to group several low sections.
  const dockSide = section === 0 ? 1 : bank;
  if (dock) station(dockSide);
  const bounds = path.envelope(0,length);
  for (const side of [-1, 1]) {
    const outer = side < 0 ? bounds.left : bounds.right;
    if (hall) {
      tower(side, outer+side*324, range(162,361), 247, 165, 215, side === bank ? 'spire' : 'gate');
      continue;
    }
    if (section === 4 && side < 0) {
      precinct(side, outer+side*93, 168, 263);
      continue;
    }
    // Leave a whole bank below the skyline in the most open reaches.
    // Its rim is still visible beyond the rail line and the lower city.
    if (basin && side !== bank) continue;
    if (open && side === bank && section > 4 && random()<.37) {
      precinct(side, outer+side*range(70,178), range(136,327), range(215,382));
      continue;
    }
    const split = range(211,269);
    const families = ['terrace','gate','blade','spire','crown'];
    for (let i = 0; i < 2; i++) {
      if (i === 0 && dock && side === dockSide) continue;
      if (section === 0 && side < 0 && i === 0) {
        const edge = path.envelope(2,268).left;
        tower(-1, edge-121, 421, 134, 173, 256, 'blade');
        mass('fin', edge-68, base, 354, 219, 67, 87, iron, Math.PI);
        continue;
      }
      const a = i ? (dock ? 273 : split) : 0;
      const b = i ? length : split;
      const d = (a+b)/2, route = path.sample(d), lot = path.envelope(a,b);
      const depth = (b-a)*range(.59,.89), w = range(117,194);
      const ledge = side < 0 ? lot.left : lot.right;
      const landmark = section === 1 && side === 1 && i === 1;
      const low = !landmark && (open || (section === 0 && side > 0) || (i && side !== bank) || random()<.18);
      const gap = section === 0 ? 55 : open ? range(110,249) : range(38,96);
      const x = ledge+side*(gap+w*.62);
      const type = families.splice(Math.floor(random()*families.length),1)[0];
      let family = type;
      if (section === 5 && !i && side < 0) family = 'blade';
      else if (landmark) family = 'spire';
      else if (low) family = pick(['works','terrace']);
      const top = route.y + (landmark ? 236 : low ? range(-139,-58) : range(121,391));
      tower(side, x, top, d, w, depth, family);
      // The first major display belongs to the tower on the far bank.
      // The other one-off landmarks are spaced around the hall and basin.
      const repeat = section > 9 && section % 13 === 4 && !open;
      if (landmark || (repeat && side === bank && i === 0 && !low)) {
        const front = d-depth/2;
        const y = Math.min(top-77, route.y+64), width = Math.min(w*.7,110);
        box(x, y, front+7, width+6, 157, 29, steel);
        for (const offset of [-.42, .42]) {
          box(x+offset*width, y-64, front+12, 6, 55, 34, iron);
        }
        display('aureline', x, y, front-7.7, width, 150, 0);
      }

    }
  }
  if (section === 0) {
    crossing(307, .235, 'viaduct', true);
    crossing(149, .19, 'conduit', false);
  } else if (hall) {
    interchange();
  } else if (basin) {
    if (random()<.67) crossing(240, bank*.53, pick(['enclosed','viaduct']), false);
  } else if (open) {
    if (section === 3 || random()<.68) crossing(226, range(-.29,.29), pick(['stayed','viaduct','enclosed']), false);
  } else {
    if (random()<.66) crossing(range(141,334), range(-.23,.23), pick(['stayed','viaduct','enclosed']), true);
    if (random()<.49) crossing(range(126,350), range(-.2,.2), pick(['conduit','viaduct','enclosed']), false);
  }
  if (section === 6 || (section > 9 && section % 19 === 12 && openness > .45)) {
    // A surveyed installation beyond the flight envelope, with a narrow
    // concrete plinth below it and a separate maintenance landing.
    const d = 235;
    const y = path.sample(d).y;
    const edge = path.envelope(d-74, d+74).right;
    const x = edge+121;
    mass('fin', x, base, y-45, d, 116, 124, 0x4b4842);
    mass('flare', x+12, y-58, y-35, d, 129, 121, steel);
    mass('drum', x+12, y-37, y-27, d, 93, 93, iron);
    mass('drum', x+12, y-27, y-23, d, 26, 26, steel);
    mass('drum', x+12, y-23, y-21, d, 16, 16, recess);
    lit(x+12, y-20.8, d, 6, .65, 6, 0x88acb2);
    for (let i = 0; i < 8; i++) {
      const angle = i*Math.PI/4;
      const u = x+12+Math.cos(angle)*37, p = d+Math.sin(angle)*37;
      box(u, y-25, p, 4, 4, 4, steel);
      lit(u, y-23, p, 2, .8, 2, 0x9ebfc8);
    }
    display('orrery', x+12, y+46, d, 120, 120, 0);
  }

  // The final draws for these silhouettes do not affect the established city
  // sequence. Low lights on their mechanical floors show depth in mist.
  for (const side of [-1, 1]) for (let i=0; i<3; i++) {
    const d = 78+i*156+range(-18,18);
    const x = path.sample(d).x+side*range(730,1150);
    const top = range(143,498);
    const w = range(61,109);
    mass(i===1 ? 'fin' : 'taper', x, base, top, d, w, 100, 0x424950);
    mass('taper', x, top-18, top+range(8,39), d, w*.47, 57, iron);
    if (i!==1) {
      for (const k of [-1,1]) lit(x+k*w*.21, top-88, d-47, 6, 2.3, 1.2, 0xa98a69);
    }
  }
  infrastructure();
  box(0, base-5, length/2, 4200, 10, length, steel);
}
