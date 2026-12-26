'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(__dirname + '/../afterlight-grading.js', 'utf8');
const grading = vm.runInNewContext(source + '\nAfterlightGrading.create()');
const buffers = Object.values(grading.uniforms).map(uniform => uniform.value);

function sample([district, dust, reclaimed, winter]) {
  grading.update({
    district: {value: district}, dust: {value: dust},
    reclaimed: {value: reclaimed}, winter: {value: winter}
  });
  const [a,b,c] = grading.uniforms.gradeAnchors.value;
  assert.ok(0 <= a && a < b && b < c, 'smoothstep needs ordered anchors');
  const result = buffers.flatMap(buffer => Array.from(buffer));
  assert.ok(result.every(Number.isFinite));
  return result;
}

// Route uniforms in travel order. Reclaimed remains at one through Whiteout.
const route = [[1,0,0,0], [0,0,0,0], [0,1,0,0], [0,0,1,0], [0,0,1,1]];
const endpoints = route.map(sample);
assert.equal(new Set(endpoints.map(value => value.join(','))).size, route.length);
for (let i = 1; i < route.length; i++) {
  for (const t of [.001, .25, .5, .75, .999]) {
    const current = sample(route[i].map((n,j) => (1-t)*route[i-1][j] + t*n));
    current.forEach((n,j) => {
      const expected = (1-t)*endpoints[i-1][j] + t*endpoints[i][j];
      assert.ok(Math.abs(n - expected) < 2e-7, 'profile blend changed at step ' + i);
    });
  }
}
assert.deepEqual(sample(route[0]), endpoints[0]);
Object.values(grading.uniforms).forEach((uniform,i) => assert.equal(uniform.value, buffers[i]));
