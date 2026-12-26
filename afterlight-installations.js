'use strict';

// Fixed campaign art and layout. Only the installation transforms recycle.
function afterlightInstallations(T, weather, onReady, holographic) {
  const colors = {
    vesper: [1.19,.265,.65,398],
    pelagia: [.09,.73,.95,362],
    veil: [.74,.23,.68,311],
    halcyon: [.13,.69,.94,386],
    umbra: [.97,.43,.24,318],
    chorus: [.61,.27,.9,393],
    nacre: [1.0,.23,.57,405],
    meridian: [.16,.58,.84,406],
    lacuna: [.13,.35,.61,254],
    aureline: [1.16, .54, .19, 240],
    verdant: [.32, .71, .81, 207],
    orrery: [.40, .83, .91, 186]
  };

  const pendingArt = [];
  function plate(name, width, height, layout) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const tex = new T.DataTexture(new Uint8Array(width*height*4), width, height, T.RGBAFormat);
    tex.flipY = true;
    tex.generateMipmaps = true;
    tex.minFilter = 1008; // LinearMipmapLinearFilter in the bundled Three subset
    tex.magFilter = T.LinearFilter;

    function paint(image) {
      ctx.fillStyle = (projectionPlates[name] || name==='nacre') ? '#000' : '#121e25';
      ctx.fillRect(0, 0, width, height);
      if (image) ctx.drawImage(image, 0, 0, width, height);
      layout(ctx);
      tex.image.data.set(ctx.getImageData(0, 0, width, height).data);
      tex.needsUpdate = true;
    }

    paint();
    if (name) {
      const art = new Image();
      pendingArt.push(new Promise(resolve => {
        art.onload = () => {
          paint(art);
          resolve();
          onReady();
        };
        art.onerror = () => resolve();
        art.src = afterlightCampaigns[name] || projectionPlates[name] || holographicCampaigns[name];
      }));
    }
    return tex;
  }

  function copy(ctx, text, x, y, font, color, tracking = '0px') {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.letterSpacing = tracking;
    ctx.fillText(text, x, y);
  }

  const projections = holographic ? afterlightProjections(T, weather, plate) : {};
  const cream = '#fff0d8';
  const amber = '#e4b78a';
  const silver = '#dce9e9';
  const aureline = plate('aureline', 640, 960, ctx => {
    const fade = ctx.createLinearGradient(0, 650, 0, 925);
    fade.addColorStop(0, 'transparent');
    fade.addColorStop(1, '#130e0c');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 650, 640, 310);
    ctx.strokeStyle = '#dbac7b';
    ctx.strokeRect(25, 27, 590, 906);
    ctx.fillStyle = amber;
    ctx.fillRect(47, 722, 546, 2);
    copy(ctx, 'AURELINE', 47, 776, 'bold 31px system-ui', amber, '8px');
    copy(ctx, 'One more', 44, 837, '58px Georgia', cream);
    copy(ctx, 'sunset.', 44, 891, 'italic 60px Georgia', cream);
    copy(ctx, 'SENSORY ARCHIVE     /     01', 311, 889, '15px monospace', amber, '1px');
  });
  const verdant = plate('verdant', 1024, 416, ctx => {
    copy(ctx, 'VELORAN', 46, 71, 'bold 30px system-ui', silver, '7px');
    ctx.fillStyle = '#8dbac6';
    ctx.fillRect(48, 96, 351, 2);
    copy(ctx, 'A garden', 44, 179, '67px Georgia', silver);
    copy(ctx, 'under glass.', 44, 255, 'italic 65px Georgia', silver);
    copy(ctx, 'SEED BANK  /  RESERVE 09', 48, 341, 'bold 20px monospace', '#aaccd2', '1px');
    ctx.strokeStyle = 'rgba(200,225,230,.66)';
    ctx.strokeRect(22, 21, 980, 374);
  });
  const concourse = plate(null, 1024, 72, ctx => {
    copy(ctx, '◈  M I D N I G H T    /    I N T E R C H A N G E', 30, 47, 'bold 29px system-ui', cream);
    copy(ctx, 'M–02', 880, 47, 'bold 29px monospace', amber);
  });

  const halcyon = holographic && plate('halcyon',1024,512,ctx=>{
    const shade = ctx.createLinearGradient(0,0,580,0);
    shade.addColorStop(0,'#061020ee');
    shade.addColorStop(1,'#06102000');
    ctx.fillStyle=shade;
    ctx.fillRect(0,0,650,512);
    copy(ctx,'H A L C Y O N',53,92,'600 34px system-ui','#c9eeff');
    copy(ctx,'Keep the',49,218,'68px Georgia','#f0f9ff');
    copy(ctx,'weather.',49,289,'italic 71px Georgia','#d6f4ff');
    copy(ctx,'ATMOSPHERIC ARCHIVE',54,407,'600 19px monospace','#add7e9','3px');
    ctx.fillRect(53,433,296,1);
  });
  const umbra = holographic && plate(null,1536,384,ctx=>{
    ctx.fillStyle='#100e1b';
    ctx.fillRect(0,0,1536,384);
    const halo=ctx.createRadialGradient(469,196,122,469,196,452);
    halo.addColorStop(0,'#fff1c5');
    halo.addColorStop(.03,'#ff9466');
    halo.addColorStop(.17,'#d75049');
    halo.addColorStop(.55,'#522137');
    halo.addColorStop(1,'#100e1b');
    ctx.fillStyle=halo;
    ctx.fillRect(0,0,982,384);
    for(let i=0;i<92;i++){
      ctx.beginPath();
      ctx.arc(469,196,130+i*4.1,.01*i,Math.PI*1.04+.03*i);
      ctx.strokeStyle='rgba(255,209,169,.22)';
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(462,192,122,0,Math.PI*2);
    ctx.fillStyle='#110d1b';
    ctx.fill();
    // Lunar survey ticks and an orbit crossing the eclipse silhouette.
    ctx.strokeStyle='rgba(255,207,172,.66)';
    for(let i=0;i<72;i++){
      const a=i*Math.PI/36, r=i%6===0?163:153;
      ctx.beginPath();
      ctx.moveTo(469+148*Math.cos(a),196+148*Math.sin(a));
      ctx.lineTo(469+r*Math.cos(a),196+r*Math.sin(a));
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(466,192,253,46,-.36,0,Math.PI*2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(229,283,8,0,Math.PI*2);
    ctx.fillStyle='#fff1ce';
    ctx.fill();
    copy(ctx,'UMBRA',704,208,'110px Georgia','#ffe7c9','21px');
    copy(ctx,'S L E E P    A R C H I V E',724,269,'26px monospace','#ffaf8b','4px');
  });
  const lacuna = holographic && plate(null,1024,384,ctx=>{
    ctx.fillStyle='#0d182b';
    ctx.fillRect(0,0,1024,384);
    ctx.strokeStyle='#6386a9';
    ctx.lineWidth=3;
    for (let i=0;i<6;i++) {
      ctx.beginPath();
      ctx.moveTo(598+i*36,86);
      ctx.lineTo(770+i*27,188);
      ctx.lineTo(598+i*36,290);
      ctx.stroke();
    }
    copy(ctx,'LACUNA',55,145,'600 64px system-ui','#b0d7ed','12px');
    copy(ctx,'TRANSFER GALLERY',59,215,'32px monospace','#a7b8d3','4px');
    copy(ctx,'MIDNIGHT   /   M–02',59,292,'24px monospace','#7497bb','3px');
    ctx.strokeRect(22,22,980,340);
  });

  function panel(texture, campaign) {
    return new T.ShaderMaterial({
      uniforms: { ...weather.uniforms, art: { value: texture } },
      vertexShader: `
        varying vec2 coord;
        varying vec3 point;
        void main() {
          coord=uv;
          point=(modelMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
        }`,
      fragmentShader: weather.atmosphere + `
        uniform sampler2D art;
        varying vec2 coord;
        varying vec3 point;
        void main() {
          vec3 delta=point-cameraPosition;
          float d=length(delta);
          vec3 eye=delta/d;
          vec2 q=coord;
          float pulse=.94+.06*sin(clock*.46+q.y*3.);
          float scan=1.-smoothstep(.0,.12,abs(q.y-fract(clock*.082)));
          float fine=1.-smoothstep(.18,.48,fwidth(q.y)*216.);
          float lines=.96+.04*cos(q.y*1357.)*fine;
          float fault=step(.94,fract(clock/23.))*step(.66,q.y)*step(q.y,.71);
          vec3 color=texture2D(art,q).rgb;
          color*= ${campaign ? '1.3*pulse*lines*(1.-.28*fault)+.20*scan' : '.95'};
          color=aerial(color,eye,d)+shaft(eye,d)+installationMist(eye,d);
          gl_FragColor=vec4(graded(color,gl_FragCoord.xy/viewport.xy),1.);
        }`
    });
  }

  const curvedBand = new T.CylinderGeometry(.5,.5,1,72,1,true,-1.38,2.76);
  const plateGeometry = new T.PlaneGeometry(1, 1);
  const materials = {
    aureline: panel(aureline, true),
    verdant: panel(verdant, true),
    concourse: panel(concourse, false)
  };

  if (holographic) {
    materials.umbra = panel(umbra,true);
    materials.halcyon = panel(halcyon,true);
    materials.lacuna = panel(lacuna,false);
  }

  const projection = new T.ShaderMaterial({
    uniforms: weather.uniforms,
    transparent: true, depthWrite: false,
    blending: 2, // AdditiveBlending
    vertexShader: `
      varying vec3 local, point;
      void main() {
        local=position;
        point=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader: weather.atmosphere + `
      varying vec3 local, point;
      void main() {
        float d=length(point-cameraPosition);
        float sweep=1.-smoothstep(0.,.065,abs(local.y-.57*sin(clock*.62)));
        float stripe=.68+.32*cos(local.y*330.);
        float meridian=abs(cos(atan(local.z,local.x)*9.));
        float contour=1.-smoothstep(.03,.18,meridian);
        stripe*=.87+.3*contour;
        float alpha=(.091+.17*stripe+.39*sweep)*(1.-smoothstep(410.,1170.,d));
        vec3 hue=mix(vec3(.21,.64,.72),vec3(.62,.95,1.),sweep);
        gl_FragColor=vec4(hue,alpha);
      }`
  });
  const orbit = new T.TorusGeometry(.46, .012, 6, 96);
  const sphere = new T.SphereGeometry(.32, 64, 32);
  const projectionCone = new T.CylinderGeometry(.29, .019, .44, 32, 1, true);
  const projectorLight = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: 2,
    vertexShader: `
      varying vec3 point, radial;
      varying float height;
      void main() {
        point=(modelMatrix*vec4(position,1.)).xyz;
        radial=vec3(position.x,0.,position.z);
        height=uv.y;
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader: `
      varying vec3 point, radial;
      varying float height;
      void main() {
        vec3 sight=cameraPosition-point;
        float softness=abs(dot(normalize(sight),normalize(radial)));
        float endFade=smoothstep(0.,.18,height)*(1.-smoothstep(.42,1.,height));
        float distanceFade=1.-smoothstep(260.,910.,length(sight));
        gl_FragColor=vec4(.24,.62,.7,softness*endFade*distanceFade*.09);
      }`
  });

  function allocate(group) {
    group.panel = new T.Mesh(plateGeometry, materials.concourse);
    group.panel.visible = false;
    group.add(group.panel);
    group.hologram = new T.Group();
    group.hologram.visible = false;
    const core = new T.Mesh(sphere, projection);
    group.hologram.add(core);
    group.projectionCone = new T.Mesh(projectionCone, projectorLight);
    group.projectionCone.visible = false;
    group.projectionCone.renderOrder = 12;
    group.add(group.projectionCone);
    for (let i=0; i<3; i++) {
      const ring = new T.Mesh(orbit, projection);
      ring.rotation.set(.57+i*1.11, .33+i*.84, .2);
      ring.renderOrder = 13;
      group.hologram.add(ring);
    }
    group.add(group.hologram);
    group.displays = [];
  }

  function place(group, name, x, y, d, width, height, yaw) {
    if (projections[name]) {
      const rig = projections[name];
      rig.position.set(x,y,-d);
      rig.rotation.y = yaw;
      rig.scale.set(width,height,width);
      group.add(rig);
    } else if (name === 'orrery') {
      group.hologram.visible = true;
      group.hologram.position.set(x,y,-d);
      group.hologram.scale.setScalar(width);
      group.projectionCone.position.set(x,y-width*.4,-d);
      group.projectionCone.scale.setScalar(width);
      group.projectionCone.visible = true;
    } else {
      const mesh = group.panel;
      mesh.geometry = name==='umbra' ? curvedBand : plateGeometry;
      mesh.material = materials[name];
      mesh.position.set(x,y,-d);
      mesh.scale.set(width,height,name==='umbra'?width:1);
      mesh.rotation.y = yaw;
      mesh.visible = true;
    }
    if (colors[name]) group.displays.push({ x, y, d, name, yaw, width });
  }

  function reset(group) {
    group.panel.visible = group.hologram.visible = group.projectionCone.visible = false;
    for (const { name } of group.displays) {
      if (projections[name]) group.remove(projections[name]);
    }
    group.displays.length = 0;
  }

  function update(world, camera, seconds, enabled) {
    const { signLocations, signColors, signRadii, signCount } = weather.uniforms;
    for (const rig of Object.values(projections)) {
      rig.visible = enabled;
      if (rig.parent && rig.animate) rig.animate(seconds);
    }
    let count = 0;
    for (const { data } of world.slots) {
      data.hologram.rotation.set(.07, seconds*.13, -.18);
      if (!enabled) {
        data.panel.visible = data.hologram.visible = data.projectionCone.visible = false;
        continue;
      }
      for (const source of data.displays) {
        const z = data.position.z-source.d;
        // Retire the opening lights after their falloff clears the camera,
        // before the next Midnight sign needs a slot.
        const [r,g,b,radius] = colors[source.name];
        if (projections[source.name] && z-camera.position.z > radius) continue;
        const distance = camera.position.distanceToSquared(
          signLocations.value[count].set(source.x,source.y,z)
        );
        if (distance >= 1160*1160) continue;
        const strength = (1-T.MathUtils.smoothstep(distance,800*800,1160*1160))*(.93+.07*Math.sin(seconds*.46));
        signColors.value[count].set(r*strength,g*strength,b*strength);
        signRadii.value[count] = radius;
        weather.uniforms.signAxes.value[count].set(Math.cos(source.yaw),-Math.sin(source.yaw),
          source.name === 'vesper' || source.name === 'nacre' ? source.width : source.name === 'pelagia' ? -source.width : 0);
        weather.uniforms.signArt.value[count] = source.name === 'nacre' ? 1 : 0;
        count++;
        if (count === signLocations.value.length) break;
      }
      if (count === signLocations.value.length) break;
    }
    signCount.value = count;
  }

  return { allocate, reset, place, update, ready: Promise.all(pendingArt) };
}
