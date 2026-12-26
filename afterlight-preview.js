'use strict';

// Register a district alongside its gameplay generator and climate. Each
// entry supplies a representative route position and an optional mapping
// from streamed section IDs to its existing compositions.
const afterlightDistricts = {
  whiteout: {
    label: 'Whiteout',
    whiteout: true,
    get distance() { return Whiteout.preview; },
    section: id => Math.max(Whiteout.first,id),
    climate: () => ({ strength: 0, hue: 0 })
  },
  reclaimed: {
    label: 'Reclaimed',
    reclaimed: true,
    get distance() { return ReclaimedDistrict.preview; },
    section: id => Math.max(ReclaimedDistrict.firstSection, id),
    climate: () => ({ strength: 0, hue: 0 })
  },
  holographic: {
    label: 'Holographic',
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
    label: 'Midnight',
    distance: 9420,
    section: id => id < 19 ? 19 + ((id % 7 + 7) % 7) : id,
    climate: () => ({ strength: 0, hue: 0 })
  },
  amber: {
    label: 'Amber',
    amber: true,
    distance: 13300,
    section: id => Math.max(AmberExpanse.firstSection, id),
    climate: () => ({ strength: 0, hue: 0, dust: true })
  }
};

function addAfterlightDistrictLinks() {
  const testing = document.querySelector('#district-testing');
  const choices = testing.querySelector('nav');
  for (const [id, district] of Object.entries(afterlightDistricts)) {
    const link = document.createElement('a');
    link.href = 'afterlight.html?test-district=' + encodeURIComponent(id);
    link.textContent = district.label;
    choices.append(link);
  }
  testing.hidden = false;
}
