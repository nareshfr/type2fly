'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = ['afterlight-world', 'afterlight-city'].map(name =>
  fs.readFileSync(__dirname + '/../' + name + '.js', 'utf8')).join('\n');
const [World, build, capacity] = vm.runInThisContext(source + '\n;[AfterlightWorld,buildAfterlightCity,cityCapacity]');
// Exercise the real shared meshes. The clearance proof below relies on
// every vertex, including overhangs and sloping faces, fitting a unit box.
const shapes = vm.runInNewContext(
  fs.readFileSync(__dirname + '/../assets/three.js', 'utf8') + '\n' +
  fs.readFileSync(__dirname + '/../afterlight-architecture.js', 'utf8') +
  '\nafterlightShapes(THREE)', { console });
assert.deepEqual(Object.keys(shapes).sort(), Object.keys(capacity).sort());
for (const [name, geometry] of Object.entries(shapes)) {
  const { position, normal } = geometry.attributes;
  assert.ok(position.count > 0 && position.count === normal.count, name);
  assert.ok(position.array.every(v => Math.abs(v) <= .500001), name + ' exceeds unit bounds');
  for (let i = 0; i < normal.count; i++) {
    const n = Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i));
    assert.ok(Math.abs(n - 1) < 1e-5, name + ' invalid normal');
  }
}
const L = World.length;
const allocate = () => ({ position: {} });
const close = (a, b, tolerance = 1e-9) => assert.ok(Math.abs(a - b) < tolerance, a + ' vs ' + b);
const cos = a => Math.abs(Math.cos(a)), sin = a => Math.abs(Math.sin(a));
const maxima = Object.fromEntries(Object.keys(capacity).map(k => [k, 0]));
let checked = 0;
function inspect(group, path, random, id) {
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
    assert.ok(type === 'beam' || (type === 'steam' && size > 0));
    effects.push([type, x, y, d, size]);
  }, (name, x, y, d, w, h, yaw) => {
    assert.ok(['aureline', 'verdant', 'concourse', 'orrery'].includes(name));
    const radius = name === 'orrery' ? w/2 : w/2*sin(yaw);
    assert.ok(d-radius>=0 && d+radius<=L);
    const { left, right, low, high } = path.envelope(d-radius-.01, d+radius+.01);
    const w2 = w/2*cos(yaw);
    assert.ok(x+w2<left-30 || x-w2>right+30 || y+h/2<low-30 || y-h/2>high+30);
    displays.push([name, x, y, d, w, h, yaw]);
  });
  assert.ok(displays.length <= 1);
  const authored = { 1: 'aureline', 2: 'concourse', 4: 'verdant', 6: 'orrery' };
  if (authored[id]) assert.equal(displays[0]?.[0], authored[id]);
  assert.equal(effects.filter(e => e[0] === 'steam').length, counts.stack);
  assert.ok(effects.filter(e => e[0] === 'beam').length <= 1);
  if (id === 2) assert.ok(effects.some(e => e[0] === 'beam'), 'transit hall searchlight');
  for (const kind in counts) {
    assert.ok(counts[kind] <= capacity[kind], kind + ' overflow ' + counts[kind]);
    maxima[kind] = Math.max(maxima[kind], counts[kind]);
  }
  assert.ok(lamps.length <= 3);
  assert.equal(lamps.length, 3 * counts.ring, 'each station has a complete lighting rig');
  if (id === 0) assert.equal(counts.ring, 1, 'missing opening station');
  group.blocks = blocks;
  group.lamps = lamps;
  group.effects = effects;
  group.displays = displays;
}

function snapshot(world) {
  return JSON.stringify(world.slots.map(({ id, data }) => [id, data]));
}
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
