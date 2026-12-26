'use strict';

// Logical coordinates are metres along -Z. Only the short offset inside a
// section ever goes into the camera transform, even after a long journey.
const AfterlightWorld = (() => {
  const length = 480;
  const behind = 4;
  const ahead = 5;
  const count = behind + 1 + ahead;
  const horizon = 1800;

  function randomStream(seed, index) {
    let state = seed ^ Math.imul(index, 0x9e3779b1);
    return () => {
      state = (state + 0x6d2b79f5) | 0;
      let n = Math.imul(state ^ state >>> 15, 1 | state);
      n ^= n + Math.imul(n ^ n >>> 7, 61 | n);
      return ((n ^ n >>> 14) >>> 0) / 4294967296;
    };
  }

  // Uniform cubic B-spline. Adjacent sections share three controls, so
  // position, tangent and curvature all agree at the join.
  function curve(seed, index) {
    const knots = [-1, 0, 1, 2].map(offset => {
      const random = randomStream(seed ^ 0x16cfa8eb, index + offset);
      return { x: (random() - .5) * 330, y: random() * 148 - 24, openness: random() };
    });
    function axis(key) {
      const [a, b, c, d] = knots.map(k => k[key]);
      const p = (a + 4 * b + c) / 6;
      const q = (c - a) / 2;
      const r = (a - 2 * b + c) / 2;
      const s = (d - 3 * c + 3 * b - a) / 6;
      return t => p + t * (q + t * (r + t * s));
    }
    const x = axis('x'), y = axis('y'), openness = axis('openness');
    function sample(offset) {
      const t = offset / length;
      return { x: x(t), y: y(t), openness: openness(t) };
    }

    // A B-spline derivative is a weighted average of neighbouring knot
    // differences. Pad the samples by that worst-case slope over half a step.
    function envelope(start, end) {
      const steps = Math.ceil((end - start) / 12);
      const step = (end - start) / steps;
      let left = Infinity, right = -Infinity, low = Infinity, high = -Infinity;
      for (let i = 0; i <= steps; i++) {
        const point = sample(start + i * step);
        left = Math.min(left, point.x);
        right = Math.max(right, point.x);
        low = Math.min(low, point.y);
        high = Math.max(high, point.y);
      }
      const dx = 330 / length * step / 2;
      const dy = 148 / length * step / 2;
      return { left: left - dx, right: right + dx, low: low - dy, high: high + dy };
    }
    return { sample, envelope };
  }

  function create(seed, allocate, rebuild, initialDistance = 0) {
    const slots = Array.from({ length: count }, () => ({ data: allocate() }));
    const at = id => slots[((id % count) + count) % count];
    let current, offset, builds = 0;

    function seek(distance) {
      const id = Math.floor(distance / length);
      offset = distance - id * length;
      if (id === current) return;
      current = id;
      for (let i = id - behind; i <= id + ahead; i++) {
        const slot = at(i);
        if (slot.id !== i) {
          slot.id = i;
          slot.path = curve(seed, i);
          rebuild(slot.data, slot.path, randomStream(seed, i), i);
          builds++;
        }
        slot.data.position.z = (id - i) * length;
      }
    }
    function point(delta) {
      const next = Math.floor((offset + delta) / length);
      return at(current + next).path.sample(offset + delta - next * length);
    }
    function advance(seconds, speed) {
      const here = point(0), next = point(1);
      const slope = Math.hypot(1, next.x - here.x, next.y - here.y);
      const pace = .86 + .28 * here.openness;
      seek(current * length + offset + seconds * speed * pace / slope);
    }
    seek(initialDistance);
    return {
      slots, point, advance, seek,
      get distance() { return current * length + offset; },
      get offset() { return offset; },
      get builds() { return builds; }
    };
  }
  return { length, horizon, curve, create, randomStream };
})();
