'use strict';

// Register a district alongside its gameplay generator and climate. Each
// entry supplies a representative route position and an optional mapping
// from streamed section IDs to its existing compositions.
const afterlightDistricts = {
  holographic: {
    label: 'Holographic District',
    holographic: true,
    distance: 0,
    section(id) {
      const first = 4, count = holographicRoute.length - first - 1;
      return id >= 0 && id < first ? id : first + ((id - first) % count + count) % count;
    },
    climate(distance) {
      const length = AfterlightWorld.length;
      const id = Math.floor(distance / length);
      const section = this.section(id);
      const offset = distance % length;
      const climate = holographicClimate(section * length + offset);
      if (this.section(id + 1) === section + 1) return climate;
      const start = holographicClimate(this.section(id + 1) * length);
      const t = offset / length;
      const blend = t * t * (3 - 2 * t);
      return {
        strength: climate.strength + (start.strength - climate.strength) * blend,
        hue: climate.hue + (start.hue - climate.hue) * blend
      };
    }
  },
  midnight: {
    label: 'Midnight District',
    distance: 9420,
    section: id => id < 19 ? 19 + ((id % 7 + 7) % 7) : id,
    climate: () => ({ strength: 0, hue: 0 })
  },
  amber: {
    label: 'Amber Wasteland',
    amber: true,
    distance: 13300,
    section: id => Math.max(AmberExpanse.firstSection, id),
    climate: () => ({ strength: 0, hue: 0, dust: true })
  }
};

function afterlightPreview(params) {
  const panel = document.querySelector('#district-preview');
  const select = panel.querySelector('select');
  const lock = panel.querySelector('#district-lock');
  const key = params.get('preview-district') ?? params.get('district');
  for (const [id, district] of Object.entries(afterlightDistricts)) {
    select.add(new Option(district.label, id));
  }
  if (Object.hasOwn(afterlightDistricts, key)) select.value = key;

  lock.checked = params.get('lock-district') === '1';
  function open(district, seed = params.get('seed')) {
    const next = new URL(location.href);
    next.searchParams.delete('mode');
    next.searchParams.delete('district');
    next.searchParams.delete('preview-district');
    next.searchParams.delete('lock-district');
    if (district) {
      next.searchParams.set('preview-district', district);
      if (lock.checked) next.searchParams.set('lock-district', '1');
    }
    if (seed !== null) next.searchParams.set('seed', seed);
    // A new document owns the renderer, texture callbacks, animation
    // loop and pool. The old document cannot render into the new scene.
    location.replace(next);
  }

  select.addEventListener('change', () => open(select.value));
  panel.querySelector('#district-jump').onclick = () => open(select.value);
  lock.onchange = () => open(select.value);
  panel.querySelector('#district-auto').onclick = () => {
    lock.checked = false;
    open(select.value);
  };
  panel.querySelector('#district-seed').onclick = () => {
    const seed = Number(params.get('seed') ?? 658);
    const fresh = (seed + 1 + Math.floor(Math.random() * 0xffffffff)) >>> 0;
    open(select.value, String(fresh));
  };
  const ambient = panel.querySelector('#district-ambient');
  ambient.hidden = params.get('mode') !== 'play';
  ambient.onclick = () => open(Object.hasOwn(afterlightDistricts, key) ? key : null);

  function toggleInterface() {
    document.body.classList.toggle('afterlight-clean');
  }
  panel.querySelector('#district-hide').onclick = toggleInterface;
  window.addEventListener('keydown', event => {
    if (event.key !== 'F8' || event.repeat) return;
    event.preventDefault();
    toggleInterface();
  });
  panel.querySelector('output').textContent = lock.checked ? 'District locked' : 'Automatic route';
  panel.hidden = false;
}
