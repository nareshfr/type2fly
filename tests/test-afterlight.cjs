'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = ['afterlight-world', 'afterlight-infrastructure', 'afterlight-city', 'afterlight-district', 'afterlight-expansion', 'afterlight-amber', 'afterlight-reclaimed', 'afterlight-whiteout'].map(name =>
  fs.readFileSync(__dirname + '/../' + name + '.js', 'utf8')).join('\n');
const [World, build, capacity, district, expansion, climate, route, amber, amberConfig] = vm.runInThisContext(source + '\n;[AfterlightWorld,buildAfterlightCity,cityCapacity,buildHolographicDistrict,buildHolographicExpansion,holographicClimate,holographicRoute,buildAmberExpanse,AmberExpanse]');
// Exercise the real shared meshes. The clearance proof below relies on
// every vertex, including overhangs and sloping faces, fitting a unit box.
const buildShapes = vm.runInNewContext(
  fs.readFileSync(__dirname + '/../assets/three.js', 'utf8') + '\n' +
  fs.readFileSync(__dirname + '/../afterlight-world.js', 'utf8') + '\n' +
  fs.readFileSync(__dirname + '/../afterlight-water.js', 'utf8') + '\n' +
  fs.readFileSync(__dirname + '/../afterlight-grove.js', 'utf8') + '\n' +
  fs.readFileSync(__dirname + '/../afterlight-architecture.js', 'utf8') +
  '\n(quality => afterlightShapes(THREE,quality))', { console });
const shapes = buildShapes('high');
// Reused indices soften the carving. Broken masonry still has flat faces.
const mask=shapes.mask;
assert.ok(mask.index.count>mask.attributes.position.count);
assert.ok(mask.index.array.every(i=>i<mask.attributes.position.count));
assert.equal(shapes.breach.index,null);
// Every detail tier must span a complete section with matching end rows.
let budget=0;
for(const sand of [buildShapes('low').sand,buildShapes('medium').sand,shapes.sand]){
  assert.ok(sand.index.count>budget);
  budget=sand.index.count;
  const {position}=sand.attributes;
  const edge=z=>Array.from({length:position.count},(_,i)=>i)
    .filter(i=>position.getZ(i)===z).map(i=>position.getX(i));
  const front=edge(-.5);
  assert.ok(front.length>1 && front[0]===-.5 && front.at(-1)===.5);
  assert.deepEqual(front,edge(.5));
}
assert.deepEqual(Object.keys(shapes).sort(), Object.keys(capacity).sort());
for (const [name, geometry] of Object.entries(shapes)) {
  const { position, normal } = geometry.attributes;
  assert.ok(position.count > 0 && position.count === normal.count, name);
  assert.ok(position.array.every(v => Math.abs(v) <= .500001), name + ' exceeds unit bounds');
  if (name==='cascade') {
    const { sheet, uv }=geometry.attributes;
    assert.equal(sheet.count, position.count);
    for(let i=0;i<sheet.count;i++){
      if(sheet.getX(i)>=2)continue;
      const t=uv.getY(i);
      assert.ok(Math.abs(position.getY(i)-(.5-t*t))<1e-6);
    }
  }
  if (geometry.attributes.growth) {
    const { uv, growth } = geometry.attributes;
    assert.equal(uv.count, position.count);
    assert.equal(growth.count, position.count);
    assert.ok(uv.array.every(n => n >= 0 && n <= 1));
  }
  for (let i = 0; i < normal.count; i++) {
    const n = Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i));
    assert.ok(Math.abs(n - 1) < 1e-5, name + ' invalid normal');
  }
}
// Chase model is rigid. Input changes existing exhaust transforms, with
// the nozzle ends pinned in local space even at full thrust.
const vehicle = vm.runInNewContext(
  fs.readFileSync(__dirname + '/../assets/three.js', 'utf8') + '\n' +
  fs.readFileSync(__dirname + '/../afterlight-vehicle.js', 'utf8') +
  '\ncreateAfterlightVehicle(THREE,{ uniforms: {clock:{value:0},strengths:{}}, atmosphere:"" })', { console });
const hull = vehicle.children.filter(mesh => !mesh.material.transparent);
assert.equal(hull.length, 1);
const attributes = hull[0].geometry.attributes;
assert.equal(attributes.finish.count, attributes.position.count);
assert.ok(attributes.position.array.every(Number.isFinite));
assert.ok(attributes.normal.array.every(Number.isFinite));
const jets = vehicle.children.filter(mesh => ['drive','lift'].includes(mesh.name));
assert.equal(jets.length, 4);
const resources = vehicle.children.map(mesh => [mesh.geometry,mesh.material]);
const drive=jets.filter(jet=>jet.name==='drive');
const lift=jets.filter(jet=>jet.name==='lift');
assert.equal(lift.length,2);
assert.equal(drive.length,2);
let lastLength=0;
for (const speed of [0, 15, 36, 59.2]) {
  vehicle.setThrust(speed,0,0,0,1);
  for (const jet of jets) {
    const forward=jet.name==='drive';
    if(forward)assert.ok(jet.scale.y>lastLength);
    assert.ok(Math.abs(jet.position.y + jet.scale.y * Math.cos(jet.rotation.x)/2 - (forward?.162:-1.07))<1e-6);
    assert.ok(Math.abs(jet.position.z + jet.scale.y * Math.sin(jet.rotation.x)/2 - (forward?3.55:2.59))<1e-6);
  }
  lastLength=drive[0].scale.y;
}
vehicle.setThrust(32,.15,0,0,1);
const cruise=lift[0].scale.y, powered=drive[0].scale.y;
vehicle.setThrust(32,-.15,1,0,.016);
assert.ok(drive[0].scale.y<powered && drive[0].scale.y>powered*.95);
assert.ok(lift[0].scale.y>cruise);
drive[0].material.uniforms.clock.value=.17;
vehicle.setThrust(32,0,0,.8,.1);
assert.notEqual(lift[0].scale.y,lift[1].scale.y);
vehicle.resetThrust();
assert.equal(lift[0].scale.y,lift[1].scale.y);
assert.equal(drive[0].material.uniforms.flow.value,0);
assert.equal(vehicle.children.length, resources.length);
vehicle.children.forEach((mesh,i)=>{
  assert.equal(mesh.geometry,resources[i][0]);
  assert.equal(mesh.material,resources[i][1]);
});
console.log('Chase mesh and anchored propulsion passed');

const L = World.length;
const allocate = () => ({ position: {} });
const close = (a, b, tolerance = 1e-9) => assert.ok(Math.abs(a - b) < tolerance, a + ' vs ' + b);
const cos = a => Math.abs(Math.cos(a)), sin = a => Math.abs(Math.sin(a));
const maxima = Object.fromEntries(Object.keys(capacity).map(k => [k, 0]));
let checked = 0;
function inspect(group, path, random, id, opening = null, extended = null, desert = null, reclaimed = null) {
  const blocks = [], lamps = [], effects = [], displays = [];
  const counts = Object.fromEntries(Object.keys(capacity).map(k => [k, 0]));
  build(path, random, (kind, x, y, d, width, height, length, color, yaw = 0, tilt = 0) => {
    assert.ok(width > 0 && height > 0 && length > 0);
    // Project the rotated unit cube to world axes in the same order as
    // the renderer. This also covers both ends of inclined cables.
    assert.ok(Object.hasOwn(counts, kind));
    const run = width * cos(tilt) + height * sin(tilt);
    const w = run * cos(yaw) + length * sin(yaw);
    const depth = length * cos(yaw) + run * sin(yaw);
    const h = height * cos(tilt) + width * sin(tilt);
    const start = d - depth / 2, end = d + depth / 2;
    if (!(start >= 0 && end <= L)) assert.fail('geometry crosses section ' + id + ' in ' + kind);
    const { left, right, low, high } = path.envelope(start, end);
    // A conservative axis-aligned bound also encloses every tapered part.
    const clear = x + w / 2 < left - 30 || x - w / 2 > right + 30 ||
                  y + h / 2 < low - 30 || y - h / 2 > high + 30;
    if (!clear) assert.fail('clearance ' + JSON.stringify({ id, kind, x, y, d, w, h, depth, left, right, low, high }));
    counts[kind]++;
    blocks.push([kind, x, y, d, width, height, length, color, yaw, tilt]);
    checked++;
  }, (...lamp) => lamps.push(lamp), id, (type, x, y, d, size) => {
    assert.ok(Number.isFinite(x) && Number.isFinite(y) && d >= 0 && d <= L);
    if (type === 'canopy') assert.ok(Math.abs(size)%26===0 && d+Math.abs(size)<=L);
    else assert.ok(type === 'beam' || (type === 'steam' && size > 0));
    effects.push([type, x, y, d, size]);
  }, (name, x, y, d, w, h, yaw) => {
    if (opening && (id===0 || id===1)) {
      // Enclose the curved sheets, projection fan, logo and animated drift.
      const half = name==='veil' ? .64 : .54;
      const relief = name==='veil' ? .29 : .16;
      // The horizontal lens is a separate .72 w square with the same yaw.
      const lens = name==='veil' ? 0 : .36*(sin(yaw)+cos(yaw));
      const radius = w*Math.max(lens, half*sin(yaw)+relief*cos(yaw));
      const across = w*Math.max(lens,half*cos(yaw)+relief*sin(yaw));
      assert.ok(d-radius>=0 && d+radius<=L, name+' section bounds');
      const { left,right } = path.envelope(d-radius,d+radius);
      assert.ok(x+across<left-30 || x-across>right+30, name+' clearance');
      displays.push([name,x,y,d,w,h,yaw]);
      return;
    }
    if (extended && route[id]) {
      // Enclose the animated ribbon vertices as well as the anchored lenses
      // and curved image. Meridian's outer torus has radius .444 before scale.
      const plane = name==='halcyon' || name==='lacuna';
      const radius = plane ? .002 : name==='umbra' ? w*.5 : w*.57;
      // Umbra wraps a cylinder of radius w/2, including after yaw.
      const across = plane || name==='umbra' ? w/2 : w*.58;
      assert.ok(d-radius>=0 && d+radius<=L, name+' section bounds');
      const { left,right } = path.envelope(d-radius,d+radius);
      assert.ok(x+across<left-30 || x-across>right+30, name+' clearance');
      displays.push([name,x,y,d,w,h,yaw]);
      return;
    }
    assert.ok(['aureline', 'verdant', 'concourse', 'orrery'].includes(name));
    const radius = name === 'orrery' ? w/2 : w/2*sin(yaw);
    assert.ok(d-radius>=0 && d+radius<=L);
    const { left, right, low, high } = path.envelope(d-radius-.01, d+radius+.01);
    const w2 = w/2*cos(yaw);
    assert.ok(x+w2<left-30 || x-w2>right+30 || y+h/2<low-30 || y-h/2>high+30);
    displays.push([name, x, y, d, w, h, yaw]);
  }, opening, extended, desert, reclaimed);
  if (opening && (id===0 || id===1)) {
    assert.deepEqual(displays.map(d => d[0]), id===0 ? ['vesper','pelagia'] : ['veil']);
  } else assert.ok(displays.length <= 1);
  const authored = { 1: 'aureline', 2: 'concourse', 4: 'verdant', 6: 'orrery' };
  if (authored[id] && !(opening && id===1) && !(extended && route[id])) assert.equal(displays[0]?.[0], authored[id]);
  // The backing of a conventional display must stay behind the art.
  for (const [name,x,,d,w] of displays) {
    if (name!=='halcyon' && name!=='lacuna') continue;
    const podium = blocks.find(([kind,u,,,width])=>kind==='shaft' && u===x && width===w*.78);
    assert.ok(podium && podium[3]-podium[6]/2>d, name+' screen intersects podium');
  }
  assert.ok(effects.filter(e=>e[0]==='canopy').length<=(id===0?2:1));
  assert.equal(effects.filter(e => e[0] === 'steam').length, counts.stack);
  assert.ok(effects.filter(e => e[0] === 'beam').length <= 1);
  if (id === 2) assert.ok(effects.some(e => e[0] === 'beam'), 'transit hall searchlight');
  for (const kind in counts) {
    assert.ok(counts[kind] <= capacity[kind], kind + ' overflow ' + counts[kind]);
    maxima[kind] = Math.max(maxima[kind], counts[kind]);
  }
  assert.ok(lamps.length <= 3);
  assert.equal(lamps.length, 3 * counts.ring, 'each station has a complete lighting rig');
  if (!opening && id === 0) assert.equal(counts.ring, 1, 'missing opening station');
  group.blocks = blocks;
  group.lamps = lamps;
  group.effects = effects;
  group.displays = displays;
}

function snapshot(world) {
  return JSON.stringify(world.slots.map(({ id, data }) => [id, data]));
}
function opening(...args) { inspect(...args,district); }
const slice = World.create(658,allocate,opening);
const entry = snapshot(slice);
slice.seek(480000);
slice.seek(0);
assert.equal(snapshot(slice),entry);
for(let i=0;i<200;i++) {
  const seed=(i*334711)>>>0;
  World.create(seed,allocate,(group,curve,random,index)=>{
    if(index===0 || index===1) opening(group,curve,random,index);
  });
}
console.log('Holographic opening and replay passed');

const expanded = (...args) => inspect(...args,district,expansion);
const landmarks = ['halcyon','chorus','umbra','nacre','meridian','lacuna'];
for(let i=0;i<200;i++) {
  const seed=(i*334711)>>>0;
  const installations = [];
  const districtWorld = World.create(seed,allocate,(group,path,random,id)=>{
    expanded(group,path,random,id);
    if(route[id]) installations.push(...group.displays.map(display=>display[0]));
  });
  districtWorld.seek(10*L);
  districtWorld.seek(20*L);
  assert.deepEqual(installations,landmarks);
}
const expandedWorld = World.create(658,allocate,expanded);
expandedWorld.seek(13*L);
const landmarkState = snapshot(expandedWorld);
expandedWorld.seek(480000);
expandedWorld.seek(13*L);
assert.equal(snapshot(expandedWorld),landmarkState);
assert.deepEqual(climate(0),{ strength:1, hue:0 });
assert.deepEqual(climate(9020),{ strength:0, hue:0 });
for(let d=1;d<=9020;d++){
  assert.ok(Math.abs(climate(d).strength-climate(d-1).strength)<.002);
  assert.ok(Math.abs(climate(d).hue-climate(d-1).hue)<.003);
}
console.log('Phase 6.5 landmark clearance, replay and climate passed across 200 seeds');

const desert = (...args) => inspect(...args,district,expansion,amber);
for(let i=0;i<200;i++){
  const seed=(i*334711)>>>0;
  const route=World.create(seed,allocate,desert);
  route.seek(28*L);
  const masks=()=>route.slots.filter(slot=>slot.data.blocks.some(b=>b[0]==='mask'));
  assert.deepEqual(masks().map(slot=>slot.id),[32]);
  assert.ok(route.slots.find(slot=>slot.id===28).data.blocks.some(b=>b[0]==='breach'));
  route.seek(38*L);
  assert.equal(masks().length,0);
  route.seek(48*L);
  assert.deepEqual(masks().map(slot=>slot.id),[53]);
  route.seek(58*L);
  for(const slot of route.slots) {
    assert.ok(slot.id>=amberConfig.firstSection);
    assert.equal(slot.data.blocks.filter(block=>block[0]==='sand').length,1);
    assert.equal(slot.data.displays.length,0);
  }
}
const desertWorld=World.create(658,allocate,desert);
desertWorld.seek(31*L);
const ruins=snapshot(desertWorld);
desertWorld.seek(480000);
desertWorld.seek(31*L);
assert.equal(snapshot(desertWorld),ruins);
console.log('Amber transition, ruins and clearance passed across 200 seeds');
const previewSource = fs.readFileSync(__dirname + '/../afterlight-preview.js', 'utf8');
const [previews, buildReclaimed] = vm.runInNewContext(
  source + '\n' + previewSource + '\n[afterlightDistricts,buildReclaimedDistrict]');

for (const preview of Object.values(previews)) {
  if(preview.whiteout){
    const polar=vm.runInNewContext(source+'\nWhiteout');
    for(let i=0;i<200;i++){
      const seed=(i*334711)>>>0;
      const sites=new Set();
      const generate=(slot,path,random,id)=>{
        const blocks=[],counts={};
        const site=polar.site(id,seed);
        if(site)sites.add(site);
        polar.build(id,seed,path,(kind,x,y,d,w,h,l,color,yaw=0,tilt=0)=>{
          const span=w*cos(tilt)+h*sin(tilt);
          const dx=(span*cos(yaw)+l*sin(yaw))/2;
          const dy=(w*sin(tilt)+h*cos(tilt))/2;
          const dz=(l*cos(yaw)+span*sin(yaw))/2;
          assert.ok(w>0 && h>0 && l>0 && d-dz>=0 && d+dz<=L,site+' bounds '+kind);
          const {left,right,low,high}=path.envelope(d-dz,d+dz);
          assert.ok(x+dx<left-30 || x-dx>right+30 || y+dy<low-30 || y-dy>high+30,
            'Whiteout clearance '+JSON.stringify({site,id,seed,kind,x,y,d,w,h,l}));
          counts[kind]=(counts[kind]||0)+1;
          maxima[kind]=Math.max(maxima[kind],counts[kind]);
          assert.ok(counts[kind]<=capacity[kind],site+' capacity '+kind);
          blocks.push([kind,x,y,d,w,h,l,color,yaw,tilt]);
        });
        assert.equal(Boolean(blocks.length),Boolean(site));
        slot.blocks=blocks;
      };
      const route=World.create(seed,allocate,generate,preview.distance);
      const first=JSON.stringify(route.slots.map(s=>s.data.blocks));
      route.seek(preview.distance+9*L);
      assert.equal(sites.size,4);
      route.seek(960000+i*L);
      route.seek(preview.distance);
      assert.equal(JSON.stringify(route.slots.map(s=>s.data.blocks)),first);
    }
    console.log('Whiteout clearance, capacity and replay passed across 200 seeds');
    continue;
  }
  const buildPreview = (slot, path, random, id) => inspect(
    slot, path, random, preview.section(id),
    preview.holographic ? district : null,
    preview.holographic ? expansion : null,
    preview.amber ? amber : null,
    preview.reclaimed ? buildReclaimed : null
  );
  const locked = World.create(658, allocate, buildPreview, preview.distance);
  assert.equal(locked.distance, preview.distance);
  assert.equal(locked.builds, 10);
  const initial = snapshot(locked);
  const opening=locked.slots.flatMap(slot=>slot.data.blocks);
  for(const kind of ['banyan','elder','wallRoot','cascade']){
    assert.equal(opening.some(block=>block[0]===kind),Boolean(preview.reclaimed),kind);
  }
  for (const distance of [locked.distance, 48000, 480000, 960000]) {
    locked.seek(distance);
    assert.equal(locked.slots.length, 10);
    for (const slot of locked.slots) {
      assert.equal(slot.data.blocks.some(block => block[0] === 'sand'), Boolean(preview.amber));
      const water = slot.data.blocks.filter(block => block[0] === 'flood');
      assert.equal(water.length, preview.reclaimed ? 1 : 0);
      if (preview.reclaimed) {
        const [, , y, d, , , span] = water[0];
        assert.equal(y, -59);
        assert.equal(d - span / 2, 0);
        assert.equal(d + span / 2, L);
        assert.ok(slot.data.blocks.some(block => block[0] === 'scrub'));
        const drops=slot.data.blocks.filter(block=>block[0]==='cascade');
        for(const [,x,centre,z,,height,depth] of drops){
          assert.ok(centre-height/2>=y-1e-6,'drop extends under flooded ground');
          const sill=z+depth/2, lip=centre+height/2;
          assert.ok(slot.data.blocks.some(([kind,u,v,t,w,h,l])=>
            kind==='box' && Math.abs(u-x)<=w/2 && Math.abs(t-sill)<=l/2+1 &&
            Math.abs(v+h/2-lip)<.5),'missing architectural sill');
        }
      }
    }
    assert.equal(locked.slots.some(slot => slot.data.blocks.some(block => block[0]==='tree')),Boolean(preview.reclaimed));
    const air = preview.climate(distance);
    assert.equal(Boolean(air.dust), Boolean(preview.amber));
    assert.equal(air.strength > 0, Boolean(preview.holographic));
  }
  locked.seek(preview.distance);
  assert.equal(snapshot(locked), initial);
}
for(let i=0;i<200;i++){
  const layout=(...args)=>inspect(...args,district,expansion,amber,buildReclaimed);
  const green=World.create((i*334711)>>>0,allocate,layout,33645);
  green.seek(36000);
  // Exercise later arrangements, including changes in basin / bridge cadence.
  green.seek((90+i)*L);
}
console.log('District previews start in place and retain their layouts and climate at long distances');
const world = World.create(658, allocate, inspect);
const original = snapshot(world);
const pool = world.slots.map(slot => slot.data);
assert.notEqual(snapshot(World.create(659, allocate, inspect)), original);
world.seek(L * 10000000 + 123.5);
close(world.offset, 123.5);
world.seek(0);
assert.equal(snapshot(world), original);
const warm = world.builds;
let joins = 0;
for (let frame = 0; frame < 6 * 3600 * 60; frame++) {
  const distance = world.distance, here = world.point(0), gaze = world.point(100);
  world.advance(1 / 60, 24);
  const next = world.point(0), aim = world.point(100);
  const step = world.distance - distance;
  const travel = Math.hypot(next.x - here.x, next.y - here.y, step);
  assert.ok(step > 0 && travel > .34 && travel < .46);
  assert.ok(Math.hypot(aim.x - gaze.x - next.x + here.x, aim.y - gaze.y - next.y + here.y) < .15);
  if (world.builds === warm + joins) continue;
  joins++;
  assert.equal(world.builds, warm + joins);
  const ids = world.slots.map(s => s.id).sort((a, b) => a - b);
  assert.equal(new Set(ids).size, pool.length);
  assert.ok((joins - ids[0]) * L > World.horizon && (ids.at(-1) - joins) * L > World.horizon);
  world.slots.forEach(({ id, data }, i) => {
    assert.equal(data, pool[i]);
    close(data.position.z + world.offset, world.distance - id * L);
  });
  const a = World.curve(658, joins - 1), b = World.curve(658, joins);
  for (const key of ['x', 'y', 'openness']) {
    close(a.sample(L)[key], b.sample(0)[key]);
    close(a.sample(L)[key] - a.sample(L - .01)[key], b.sample(.01)[key] - b.sample(0)[key], 1e-6);
  }
}
assert.ok(joins > 900);
const replay = World.create(658, allocate, inspect);
replay.seek(world.distance);
assert.equal(snapshot(replay), snapshot(world));
const end = world.distance;
world.seek(0);
assert.equal(snapshot(world), original);
console.log({ simulatedHours: 6, seed: 658, distance: end, joins, slots: pool.length, blocksChecked: checked });
// Sample different bends and elevation extremes with the same buildings.
for (let i = 0; i < 200; i++) {
  const sample = World.create((i * 334711) >>> 0, allocate, inspect);
  sample.seek(L * 10);
  sample.seek(L * 20);
}
assert.ok(Object.values(maxima).every(n => n > 0));
console.log({ additionalSeeds: 200, maxima });
