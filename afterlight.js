'use strict';

(() => {
  const T = THREE;
  const canvas = document.querySelector('#city');
  const pause = document.querySelector('#preview-pause');
  const params = new URLSearchParams(location.search);
  function setting(name, fallback, min, max) {
    const value = Number(params.get(name));
    return params.get(name) && Number.isFinite(value) ? T.MathUtils.clamp(value, min, max) : fallback;
  }
  const playing = params.get('mode') === 'play';
  const entry = playing ? null : params.get('district');
  const previewKey = params.get('test-district');
  const locked = !playing && Object.hasOwn(afterlightDistricts, previewKey)
    ? afterlightDistricts[previewKey] : null;
  const amberEnabled = locked ? Boolean(locked.amber) : entry !== 'midnight';
  const holographic = locked ? Boolean(locked.holographic) : entry !== 'midnight' && entry !== 'amber';
  const reclaimedEnabled = locked ? Boolean(locked.reclaimed) : entry !== 'midnight';
  const polar=locked ? Boolean(locked.whiteout) : reclaimedEnabled;
  const seed = Math.trunc(setting('seed', 658, 0, 0xffffffff));
  const speed = setting('speed', 24, 1, 120);
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
  } catch {
    document.querySelector('#renderer-error').hidden = false;
    return;
  }

  const scene = new T.Scene();
  const horizon = AfterlightWorld.horizon;
  const camera = new T.PerspectiveCamera(46, 1, 2, horizon + 50);
  const viewport = new T.Vector3();
  const quality = Object.hasOwn(Midnight.presets, params.get('quality')) ? params.get('quality') : 'high';
  const shapes = afterlightShapes(T,quality);
  const weather = Midnight.create(T, renderer, scene, viewport, quality, seed);
  weather.uniforms.chaseView.value=playing?1:0;
  weather.uniforms.strengths.value.set(
    setting('rain', 1, 0, 2), setting('mist', 1, .5, 1.5), setting('glow', 1, 0, 1.5)
  );
  const { concrete, lights, sand, carving, foliage, flood } = afterlightMaterials(T, weather);

  const terrain=polar?alpineTerrain(T,scene,weather,quality,seed):null;
  const cascade=reclaimedCascadeMaterial(T,weather);
  const mirror=reclaimedMirror(T,renderer,scene,weather,quality);
  let mirrorCalls=0, mirrorTriangles=0;
  const displaysEnabled = params.get('displays') !== '0';
  let waitingForPreview = Boolean(locked);
  const installations = afterlightInstallations(T, weather, draw, holographic);

  // Beyond the main valley, reveal distant silhouettes over the mountain
  // surface. Keep the normal opaque pass for nearby walls and other districts.
  const distant = new Map();
  if (polar) for (const mat of [concrete, lights]) {
    const fade = new T.ShaderMaterial({
      uniforms: mat.uniforms, vertexShader: mat.vertexShader, fragmentShader: mat.fragmentShader,
      defines: { DISTANT_STATION: 1 }, transparent: true
    });
    fade.onBeforeRender = mat.onBeforeRender;
    distant.set(mat, fade);
  }

  function allocate() {
    const group = new T.Group();
    group.batches = {};
    for (const [kind, capacity] of Object.entries(cityCapacity)) {
      const material = shapes[kind].attributes.growth ? foliage :
        kind === 'cascade' ? cascade : kind === 'flood' ? flood : kind === 'mask' ? carving :
        kind === 'sand' ? sand : kind === 'light' || kind === 'ring' ? lights : concrete;
      const mesh = new T.InstancedMesh(shapes[kind], material, capacity);
      mesh.userData.solid = material;
      mesh.castShadow = material === carving || (material === concrete && kind !== 'fitting');
      if (material === foliage && quality !== 'low') {
        mesh.castShadow = true;
        mesh.customDepthMaterial = foliage.depth;
      }
      // Only the large structural masses contribute to the canal reflection.
      if (['box','taper','shaft','flare','fin'].includes(kind)) mesh.layers.enable(1);
      group.batches[kind] = mesh;
      mesh.setColorAt(0, tint);
      group.add(mesh);
    }
    group.lamps = [];
    group.effects = [];
    group.falls = [];
    installations.allocate(group);
    scene.add(group);
    return group;
  }
  const matrix = new T.Matrix4(), pitch = new T.Matrix4(), size = new T.Vector3(), tint = new T.Color();
  function rebuild(group, path, random, section) {
    const batches = Object.values(group.batches);
    for (const mesh of batches) mesh.count = 0;
    group.lamps.length = group.effects.length = 0;
    installations.reset(group);
    group.falls.length=0;
    let driftAnchor=false;
    function effect(type, x, y, d, size) {
      group.effects.push({ type, x, y, d, size });
    }
    const place=(kind, x, y, d, w, h, depth, color, yaw = 0, tilt = 0) => {
      const mesh = group.batches[kind];
      if (mesh.count >= mesh.instanceMatrix.count) throw Error('Afterlight instance capacity exceeded');
      matrix.makeRotationY(yaw);
      if (tilt) matrix.multiply(pitch.makeRotationZ(tilt));
      matrix.scale(size.set(w, h, depth)).setPosition(x, y, -d);
      mesh.setMatrixAt(mesh.count, matrix);
      if(kind==='sand')mesh.setColorAt(0,tint.setRGB(0,0,0));
      else mesh.setColorAt(mesh.count,tint.setHex(color));
      // The Amber generator emits terrain first. First major collapse
      // anchors a drift, with priority given to the carved landmark.
      if(kind==='mask' || (kind==='breach' && !driftAnchor)){
        group.batches.sand.setColorAt(0,tint.setRGB(x,d,kind==='mask'?1:.75));
        driftAnchor=true;
      }
      if (kind==='cascade')group.falls.push({x,y:y-h/2,z:-d+depth*.24,w,h});
      if (kind === 'ring') group.apron = { x, y, d };
      if (kind === 'light') {
        const beacon = color === 0xe65d3a || color === 0xe55839;
        const radius = h < .5 && w > 2 ? 26 : Math.min(16, 6+Math.max(h,w,depth)*1.4);
        effect(beacon ? 'beacon' : tint.b > tint.r ? 'cold' : 'halo', x, y, d, radius);
      }
      mesh.count++;
    };
    group.foundation=null;
    if(polar && (locked?.whiteout || section>=Whiteout.first)){
      group.foundation=Whiteout.build(section,seed,path,place);
    }
    else buildAfterlightCity(path, random, place, (x, y, d) => group.lamps.push({ x, y, d }), locked ? locked.section(section) : section, effect,
      (name, ...placement) => installations.place(group, name, ...placement),
      holographic ? buildHolographicDistrict : null,
      holographic ? buildHolographicExpansion : null,
      amberEnabled ? buildAmberExpanse : null,
      reclaimedEnabled ? buildReclaimedDistrict : null);
    group.batches.flood.visible = group.batches.flood.count > 0;
    if (group.batches.flood.visible) foliage.ensureLeaves();
    for (const mesh of batches) {
      if (!mesh.count) continue;
      // A culled batch can be recycled again before it reaches the GPU.
      // Discard any pending range and upload only the populated prefix.
      for (const attribute of [mesh.instanceMatrix,mesh.instanceColor]) {
        attribute.clearUpdateRanges();
        attribute.addUpdateRange(0,mesh.count*attribute.itemSize);
        attribute.needsUpdate = true;
      }
      mesh.computeBoundingSphere();
    }
  }
  const initialDistance = locked?.distance ?? (entry === 'amber' ? AmberExpanse.preview : 0);
  const world = AfterlightWorld.create(seed, allocate, rebuild, initialDistance);
  let elapsed = 0;
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = playing || preference.matches;
  const pilot = playing ? createAfterlightPlay(createAfterlightVehicle(T,weather),()=>{
    elapsed=0;
    cameraLift=bank=followSpeed=drift=priorLift=climb=0;
    pilot.craft.resetThrust();
    world.seek(0);
  }, hold=>{paused=hold;pause.hidden=hold;updatePlayback();},draw) : null;
  if(pilot)scene.add(pilot.craft);
  let cameraLift=0, bank=0, followSpeed=0, drift=0, priorLift=0, climb=0, baseFov=46;
  let frame = 0;
  let previous;
  // The shared ground and high towers give the instance batches very
  // large bounding spheres. Cull whole 480 m slabs in route space first.
  function visibleSections() {
    camera.updateMatrix();
    const m = camera.matrix.elements;
    const halfHeight = Math.tan(camera.fov * Math.PI / 360);
    // Largest +Z component across all four perspective corner rays.
    const rear = -m[10] + halfHeight * (Math.abs(m[2]) * camera.aspect + Math.abs(m[6]));
    for (const { data } of world.slots) {
      const start = camera.position.z - data.position.z;
      const end = start + AfterlightWorld.length;
      data.visible = start < horizon && end > (rear > 0 ? -horizon : 0);
      const fading = Boolean(data.foundation) && start > 810;
      if (data.fading !== fading) {
        data.fading = fading;
        for (const mesh of Object.values(data.batches)) {
          const solid = mesh.userData.solid;
          mesh.material = fading ? distant.get(solid) ?? solid : solid;
        }
      }
      // Handrails, ties and louvres share a small near-detail batch.
      const green = data.batches.flood.visible;
      data.batches.cascade.visible = green && start<1130 && data.batches.cascade.count>0;
      data.batches.elder.visible = data.batches.banyan.visible = green && start < 1450;
      data.batches.wallRoot.visible = data.batches.vine.visible = green && start < (quality === 'low' ? 550 : 950);
      data.batches.tree.visible = data.batches.sapling.visible = data.batches.snag.visible =
        green && start < (quality === 'low' ? 880 : 1370);
      data.batches.scrub.visible = green && start < (quality === 'low' ? 560 : 970);
      data.batches.fitting.visible = start < (quality === 'low' ? 560 : 940);
      // Draw near architecture first so opaque walls can hide distant detail.
      data.renderOrder = 1 + Math.abs(start + AfterlightWorld.length / 2) / AfterlightWorld.length;
    }
  }
  function draw() {
    if (waitingForPreview) return;
    const air=weather.uniforms;
    const front=Whiteout.first*AfterlightWorld.length;
    const cold=locked?.whiteout?1:polar?T.MathUtils.smoothstep(world.distance,front-1440,front):0;
    air.winter.value=cold;
    air.frostFront.value=locked?.whiteout?5000:polar?T.MathUtils.clamp(world.distance-world.offset-front,-5000,5000):-5000;
    air.squall.value=T.MathUtils.smoothstep(Math.sin((world.distance-front)*.0021-1.6)+.23*Math.cos(elapsed*.13),.32,1.2);
    const reservoir=terrain?.(world,cold>0);
    const opening=.5+.5*Math.sin((world.distance-front)*.00089+2.36+.32*Math.sin(world.distance*.00032));
    air.highCloud.value=cold*(1.-air.squall.value)*T.MathUtils.smoothstep(opening,.6,.95);
    const far=cold>0?9100:horizon+50;
    if(camera.far!==far){camera.far=far;camera.updateProjectionMatrix();}
    const here = world.point(0), gaze = world.point(100);
    camera.position.set(here.x, here.y, -world.offset);
    camera.lookAt(gaze.x, gaze.y - 6, -world.offset - 100);
    if(pilot){
      const speed=pilot.speed(), drive=followSpeed/60;
      const lead=15.23+drive*1.43, nose=world.point(lead), ahead=world.point(lead+10);
      const surge=(speed-followSpeed)/60;
      weather.uniforms.velocity.value=speed;
      pilot.craft.position.set(nose.x,nose.y+pilot.lift()-4.03-drive*.86+.105*Math.sin(elapsed*2),-world.offset-lead);
      weather.uniforms.shipPosition.value.copy(pilot.craft.position);
      pilot.craft.rotation.set(Math.atan2(ahead.y-nose.y,10)*.82+.029*Math.sin(elapsed*.83)-surge*.24+climb*.049,
        -Math.atan2(ahead.x-nose.x,10),bank,'YXZ');
      camera.position.y+=cameraLift;
      camera.position.x+=drift;
      camera.lookAt(gaze.x,gaze.y+cameraLift-15.8,-world.offset-100);
      camera.fov=baseFov+4.6*drive;
      camera.updateProjectionMatrix();
    }
    visibleSections();
    const lockedClimate = locked?.climate(world.distance);
    if (holographic || lockedClimate) {
      const climate = lockedClimate ?? holographicClimate(world.distance);
      weather.uniforms.district.value = climate.strength;
      weather.uniforms.districtHue.value = climate.hue;
    }
    const { dustStart, dustEnd } = AmberExpanse;
    weather.uniforms.dust.value = lockedClimate?.dust ? 1 : amberEnabled ? T.MathUtils.smoothstep(world.distance, dustStart, dustEnd) : 0;
    weather.uniforms.dustFront.value = lockedClimate?.dust ? 5000 : amberEnabled
      ? T.MathUtils.clamp(world.distance-world.offset-dustStart,-5000,5000)
      : -5000;

    const { frontStart, frontEnd } = ReclaimedDistrict;
    air.reclaimed.value = locked?.whiteout || locked?.reclaimed ? 1 : reclaimedEnabled
      ? T.MathUtils.smoothstep(world.distance, frontStart, frontEnd) : 0;
    air.reclaimFront.value = locked?.whiteout || locked?.reclaimed ? 5000 : reclaimedEnabled
      ? T.MathUtils.clamp(world.distance-world.offset-frontStart,-5000,5000) : -5000;
    air.dust.value *= 1-air.reclaimed.value;
    weather.update(world, camera, elapsed);
    installations.update(world, camera, elapsed, displaysEnabled);
    const canal=cold<1 && air.reclaimed.value>0 && world.slots.some(({data})=>
      data.visible && data.batches.flood.visible && camera.position.z-data.position.z<920);
    if(canal || (cold===1 && reservoir))mirror(camera,cold===1 ? -111 : -59);
    else air.mirrorStrength.value=0;
    mirrorCalls=air.mirrorStrength.value?renderer.info.render.calls:0;
    mirrorTriangles=air.mirrorStrength.value?renderer.info.render.triangles:0;
    renderer.render(scene, camera);
  }
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, weather.ratio));
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    viewport.set(canvas.width, canvas.height, 1);
    camera.aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    baseFov = setting('fov', camera.aspect < 1 ? 70 : 46, 32, 85);
    // On short landscape windows the fixed-height typing strip would
    // obscure the nacelles. Shift the projection, keeping the same tangent.
    if (playing) {
      const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight);
      const shift = T.MathUtils.clamp(130 - h*.21, 0, h*.2);
      if (shift) camera.setViewOffset(w, h, 0, shift, w, h);
      else if (camera.view?.enabled) camera.clearViewOffset();
    }
    camera.fov=baseFov;
    camera.updateProjectionMatrix();
    draw();
  }
  function tick(now) {
    if (previous !== undefined) {
      const dt = Math.min((now - previous) / 1000, .1);
      elapsed += dt;
      const velocity=pilot ? pilot.update(dt,world.distance) : speed;
      if(!paused)world.advance(dt,velocity);
      if(pilot){
        // Follow only relative offsets so rebasing at a slab boundary is instantaneous.
        followSpeed+=(velocity-followSpeed)*(1-Math.exp(-dt*2.1));
        const rise=pilot.lift();
        const instability=1-pilot.stats().energy/100;
        climb+=((rise-priorLift)/Math.max(.001,dt)*.29-climb)*(1-Math.exp(-dt*4));
        priorLift=rise;
        pilot.craft.setThrust(velocity,(velocity-followSpeed)/60,climb,instability,dt);
        cameraLift+=(rise*.98-cameraLift)*(1-Math.exp(-dt*2.0));
        const curvature=world.point(32).x-2*world.point(16).x+world.point(0).x;
        const target=T.MathUtils.clamp(-curvature*(.16+followSpeed*.006),-.27,.27)+instability*.041*Math.sin(elapsed*3.3);
        drift+=(bank*6.3-drift)*(1-Math.exp(-dt*1.75));
        bank+=(target-bank)*(1-Math.exp(-dt*3.7));
      }
    }
    previous = now;
    draw();
    if(!paused)frame = requestAnimationFrame(tick);
  }
  function updatePlayback() {
    cancelAnimationFrame(frame);
    previous = undefined;
    pause.textContent = paused ? 'Resume' : 'Pause';
    if (!waitingForPreview && !paused && !document.hidden) frame = requestAnimationFrame(tick);
  }

  if (params.has('debug')) {
    window.afterlight = {
      seek(distance, seconds = 0) {
        if (!Number.isFinite(seconds) || seconds < 0) throw RangeError('Invalid weather time');
        if (!Number.isFinite(distance) || distance < 0 || distance > Number.MAX_SAFE_INTEGER) throw RangeError('Invalid preview distance');
        elapsed = seconds;
        world.seek(distance);
        draw();
      },
      stats() {
        const { memory, render, programs } = renderer.info;
        return { pilot: pilot?.stats(), whiteout:weather.uniforms.winter.value, reclaimed: weather.uniforms.reclaimed.value, dust: weather.uniforms.dust.value, district: weather.uniforms.district.value, seed, speed, quality, elapsed, fov: camera.fov, distance: world.distance, sections: world.slots.length,
          visibleSections: world.slots.filter(({data})=>data.visible).length, builds: world.builds, sources: weather.uniforms.signCount.value, ...memory, programs: programs.length, calls: render.calls+mirrorCalls, triangles: render.triangles+mirrorTriangles, mirrorCalls };
      }
    };
  }
  pause.hidden = playing;
  pause.addEventListener('click', () => {
    if(pilot){pilot.toggle();return;}
    paused = !paused;
    updatePlayback();
  });
  preference.addEventListener('change', event => {
    if(pilot)return;
    paused = event.matches;
    updatePlayback();
  });
  document.addEventListener('visibilitychange', updatePlayback);
  window.addEventListener('resize', resize);
  if (playing) addAfterlightDistrictLinks();
  if (locked) {
    document.querySelector('.preview-controls a').href = 'afterlight.html?mode=play';
    window.addEventListener('pagehide', event => {
      if (event.persisted) return;
      cancelAnimationFrame(frame);
      renderer.dispose();
      renderer.forceContextLoss();
    });
    installations.ready.then(() => {
      waitingForPreview = false;
      resize();
      updatePlayback();
    });
  } else {
    resize();
    updatePlayback();
  }
})();
