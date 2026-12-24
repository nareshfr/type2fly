'use strict';

// All profiles fit the same unit bounds used by the route clearance tests.
// Sweep a chamfered plan through a series of setbacks. Return walls at
// the recessed bays give the flutes real parallax at grazing angles.
function afterlightShapes(T) {
  function loft(levels, fluted = false, round = false) {
    const side = fluted ? [
      [-.39, .5], [-.32, .5], [-.29, .465], [-.26, .425], [-.14, .425],
      [-.14, .48], [.14, .48], [.14, .425], [.26, .425], [.29, .465],
      [.32, .5], [.39, .5]
    ] : [[-.39, .5], [.39, .5]];
    const plan = [];
    for (let i = 0; i < 4; i++) {
      for (let [x, z] of side) {
        for (let j = 0; j < i; j++) [x, z] = [z, -x];
        plan.push([x, z]);
      }
    }
    if (round) {
      plan.length = 0;
      for (let i = 0; i < 20; i++) {
        const a = i*Math.PI/10;
        plan.push([.5*Math.sin(a), .5*Math.cos(a)]);
      }
    }
    const positions = [];
    const rings = levels.map(([y, w, depth = w, shift = 0]) =>
      plan.map(([x, z]) => [x * w + shift, y - .5, z * depth]));
    for (let i = 0; i < plan.length; i++) {
      const j = (i + 1) % plan.length;
      for (let k = 1; k < rings.length; k++) {
        const a = rings[k - 1], b = rings[k];
        positions.push(...a[i], ...a[j], ...b[j], ...a[i], ...b[j], ...b[i]);
      }
      const bottom = rings[0], top = rings.at(-1);
      positions.push(levels.at(-1)[3] || 0, .5, 0, ...top[i], ...top[j], 0, -.5, 0, ...bottom[j], ...bottom[i]);
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geometry.computeVertexNormals();
    return geometry;
  }
  const cube = new T.BoxGeometry(1, 1, 1);
  return {
    box: cube, light: cube, fitting: cube,
    relay: loft([[0,.86],[.5,.66],[.69,.46],[.78,.46],[.84,.69],[.98,.82],[1,.9]],false,true),
    sand: new T.PlaneGeometry(1,1,96,18).rotateX(-Math.PI/2),
    taper: loft([[0, 1], [1, .72]]),
    pyramid: loft([[0, 1], [1, .38]]),
    flare: loft([[0, .46], [1, 1]]),
    citadel: loft([[0, 1], [.41, .98], [.78, .62], [.8, .51], [1, .46]], true),
    shaft: loft([[0, 1], [.72, .94], [.75, .8], [1, .8]], true),
    fin: loft([[0, 1], [.48, 1], [.93, .47, .74, .23], [1, .47, .74, .23]]),
    stack: loft([[0,.74],[.16,1],[.38,.81],[.59,.70],[.78,.66],[1,.7]], false, true),
    drum: new T.CylinderGeometry(.5, .5, 1, 24),
    pipe: new T.CylinderGeometry(.5, .5, 1, 12).rotateZ(Math.PI / 2),
    ring: new T.RingGeometry(.487, .5, 96).rotateX(-Math.PI / 2)
  };
}

// A single repeatable texture supplies both aggregate and formwork stains.
// Use the same grain after pool recycling and at every level of detail.
function afterlightGrain(T) {
  const size = 256, pixels = new Uint8Array(size * size * 4);
  let bits = 859;
  for (let i = 0; i < pixels.length; i++) {
    bits = (Math.imul(bits, 1664525) + 1013904223) >>> 0;
    pixels[i] = bits >>> 24;
  }
  const map = new T.DataTexture(pixels, size, size, T.RGBAFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = 1008; // Three.js LinearMipmapLinearFilter in the bundled subset
  map.generateMipmaps = map.needsUpdate = true;
  return map;
}

function afterlightMaterials(T, weather) {
  const { uniforms, atmosphere, bindShadow } = weather;
  const varyings = `
    varying vec3 world, panel, surface;
    flat varying vec3 extent, tint, axis;
  `;
  const vertexShader = varyings + `
    void main() {
      mat3 transform = mat3(instanceMatrix);
      extent = vec3(length(transform[0]),length(transform[1]),length(transform[2]));
      surface = normalize(transform * (normal / (extent * extent)));
      axis = abs(normalize(normal/extent));
      panel = position * extent;
      world = (modelMatrix * instanceMatrix * vec4(position,1.)).xyz;
      tint = pow(instanceColor, vec3(.45));
      gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
    }`;
  // Metre-scale joints, a shadow line and
  // inset glazing with irregular occupied floors. Integrate small panes
  // over the pixel footprint to keep the skyline quiet in motion.
  const stone = `
    float hash(vec2 p) {
      vec3 a = fract(p.xyx * vec3(.1031,.103,.0973));
      a += dot(a,a.yzx + 33.33);
      return fract((a.x + a.y)*a.z);
    }
    uniform sampler2D roseMap, tideMap, nacreMap;
    uniform float signArt[3];
    // Intersect reflected sightlines with the luminous surface of each rig.
    // The wet slab breaks up the image more along the direction of travel.
    vec3 reflectedArt(vec3 ray, vec2 ripple) {
      vec3 color=vec3(0.);
      for(int i=0;i<signCount;i++){
        vec3 axis=signAxes[i];
        if(axis.z==0.) continue;
        vec3 right=vec3(axis.x,0.,axis.y);
        vec3 normal=vec3(-axis.y,0.,axis.x);
        vec3 delta=world-signLocations[i];
        float t=dot(delta,normal)/max(.001,-dot(ray,normal));
        if(t<0. || t>740.) continue;
        vec3 hit=delta+ray*t;
        bool nacre=signArt[i]==1.;
        float imageWidth=abs(axis.z);
        vec2 uv=vec2(dot(hit,right),hit.y/1.5)/imageWidth+.5+ripple*vec2(.03,.126);
        if(any(greaterThan(abs(uv-.5),vec2(.5)))) continue;
        if(nacre) color+=textureLod(nacreMap,uv,3.).rgb*.72;
        else color+=axis.z>0. ? textureLod(roseMap,uv,3.).rgb : textureLod(tideMap,uv,3.).rgb;
      }
      return color;
    }
    vec3 facade(vec3 eye) {
      vec3 n = normalize(surface);
      bool roof = axis.y > .68;
      vec2 uv = roof ? panel.xz : vec2(axis.x>axis.z ? panel.z : panel.x, panel.y);
      float width = axis.x>axis.z ? extent.z : extent.x;
      vec2 pixel = fwidth(uv);
      float detail = 1.-smoothstep(.1,1.5,max(pixel.x,pixel.y));
      float key = floor(extent.y) + floor(extent.x)*1.71 + floor(extent.z)*.37;
      // Material families share the batch. Precast, cladding and bare
      // oxidised steel use separate panel pitches, stains and wetness.
      float cladding=step(.59,hash(vec2(key,3.)));
      float steel=float(min(extent.x,extent.z)<12. || extent.y<14.);
      float metal=max(steel,max(.6*float(roof),cladding*.57));
      float aggregate=texture2D(grain,uv*vec2(.013,.009)).a-.5;
      float grit = texture2D(grain,uv*vec2(.043,.034)).r-.5;
      float stain = texture2D(grain,uv*vec2(.009,.00046)).g-.5;
      float mottling = texture2D(grain,uv*vec2(.00068,.00043)).b-.5;
      // Streaks travel down walls. On roofs the same water breaks up the
      // reflection and produces smaller, brighter patches at grazing angles.
      vec2 flow=roof ? vec2(clock*.013,clock*.009) : vec2(0.,clock*.003);
      vec2 water=texture2D(grain,uv*(roof?vec2(.004):vec2(.014,.001))+flow).gb-.5;
      float amber=amberAt(world);
      float wet=clamp(.35+.55*metal+stain*.7+water.y*.46,0.,1.)*(1.-amber);
      float visibility=visibleSky(world+n*1.35);
      float skyLight=max(0.,dot(n,vec3(-.215,.977,0.)));
      float foot=smoothstep(0.,min(12.,extent.y*.25),extent.y*.5+panel.y);
      float bounce=.25+.14*n.y+.11*max(0.,dot(n,vec3(-.71,.45,.53)));
      float light=(bounce+(.21+.47*skyLight)*visibility)*(.46+.54*foot);
      vec3 ripple=normalize(n+vec3(water.x,grit,water.y)*(.085+.092*metal));
      float roughness=mix(.91,.28,metal*wet);
      float edge=pow(max(0.,1.-abs(dot(ripple,eye))),3.);
      vec3 reflection=reflect(-eye,ripple);
      float sheen=pow(max(0.,dot(reflection,normalize(vec3(.22,.24,-1.)))),mix(27.,5.,roughness));
      vec3 worn=mix(vec3(.83,.92,.96),vec3(1.21,1.04,.88),step(.57,hash(vec2(key,8.))));
      float rust=smoothstep(.04,.38,mottling+stain*.32)*metal;
      vec3 albedo=tint*worn*(1.+.48*aggregate);
      albedo=mix(albedo,vec3(.32,.201,.129),rust*.45);
      vec3 pigment=albedo*light*(1.-.21*wet);
      pigment+=vec3(.166,.219,.236)*wet*(.34+.66*visibility)*
        (edge*(.45+.4*metal)+sheen*(.29+.55*metal));
      vec2 courses = mix(vec2(6.4,4.),vec2(3.2,8.8),cladding) * (1.+mod(floor(key),3.));
      vec2 grid = uv/courses;
      vec2 dist = abs(fract(grid+.5)-.5)*courses;
      vec2 joint = 1.-smoothstep(vec2(.018),vec2(.06)+pixel*.52,dist);
      float wear = grit*(.52-.31*metal) + stain*(.34+.29*metal) + mottling*.41 + .105*(hash(floor(grid))-.5)*detail;
      pigment *= 1. + wear*(1.-.45*metal) - max(joint.x,joint.y)*.32*detail;
      // Local contact darkening at structural joints and under overhangs.
      float edgeSeal=max(joint.x,joint.y)*detail;
      float underside=max(0.,-n.y);
      pigment*=1.-chaseView*(.17*edgeSeal+.19*underside+.13*(1.-foot));
      // Stained formwork and folded steel catch light on opposite lips.
      vec2 panelCoord=fract(grid+.5);
      float lip=(panelCoord.x<.5?1.:-1.)*exp(-dist.x*3.);
      float runnel=exp(-dist.y*.83)*(.32+stain);
      float seams=detail*(lip*.41-runnel*.68);
      pigment*=1.+seams+.34*mottling+.27*stain;
      float cavity=1.;
      vec3 emission = vec3(0.);
      if (!roof && width>16. && extent.y>25.) {
        float pitch = 9.6 + 3.2*mod(floor(key),3.);
        vec2 bay = uv/vec2(pitch,4.)+.5;
        vec2 id = floor(bay);
        float pattern = hash(vec2(id.x,key));
        float wing = hash(floor(id/vec2(1.,6.))+key);
        float room = hash(id+floor(uv.x/1.6)*.39+key);
        float u = abs(fract(bay.x)-.5);
        float span = mix(.12,.36,step(.64,pattern));
        float aa = min(.24,.01+pixel.x/pitch*.5);
        float recess = 1.-smoothstep(span-aa,span+aa,u);
        float bevel = 1.-smoothstep(.0,aa+.018,abs(u-span-.04));
        float service = step(.73,hash(vec2(key,2.)));
        float duct = 1.-smoothstep(.09,.09+pixel.y*.14,abs(fract(uv.y/1.4)-.5));
        float activeBay = step(.27,pattern);
        if (service > .5) {
          activeBay *= step(.45,pattern);
          pigment *= 1.-.43*recess*duct*detail;
        }
        cavity=1.-activeBay*recess*(.41+.28*detail);
        pigment *= cavity+activeBay*.47*bevel*detail;
        // Unitised glazing is broken by wide floor slabs, deep mechanical
        // slots and a few long strips of lit offices. Filter the mullions
        // as they recede to the scale of a pixel.
        float belt=mod(uv.y+floor(key)*4.,56.);
        float ledge=1.-smoothstep(.4,1.4+pixel.y,abs(belt-7.));
        float slot=smoothstep(1.,2.,belt)*(1.-smoothstep(6.,7.,belt));
        float mullion=smoothstep(.09,.16,abs(fract(uv.x*.5)-.5));
        float band=step(.25,hash(vec2(key,7.)))*step(60.,extent.y);
        pigment*=1.+band*(.52*ledge-.62*slot*(.53+.47*mullion));
        float row=hash(vec2(floor(uv.x/31.),floor((uv.y+floor(key)*4.)/56.))+key);
        float office=slot*band*step(.79,row)*(.33+.67*mullion);
        vec3 officeLight=mix(vec3(.81,.44,.22),vec3(.22,.49,.78),step(.92,row));
        vec2 aaPane = clamp(.48*pixel/vec2(1.6,4.),.012,.44);
        vec2 pane = 1.-smoothstep(vec2(.38,.28)-aaPane,vec2(.38,.28)+aaPane,
          abs(fract(uv/vec2(1.6,4.)+.5)-.5));
        float glazing = pane.x*pane.y*recess*activeBay;
        pigment *= 1.-glazing*.42*detail;
        float habitable = step(48.,min(extent.x,extent.z))*step(86.,extent.y);
        float lit = step(.746+.134*service,wing)*step(.39,room)*habitable;
        emission = mix(vec3(1.,.62,.29),vec3(.6,.81,.92),step(.978,wing)) *
          lit*glazing*(.36+.64*room)*(1.-smoothstep(1.5,5.8,pixel.y));
        emission+=officeLight*office*(.41+.38*room)*(.51+.49*detail);
        // Intermittent banks of floodlights at service floors. Keep
        // these aligned to a storey and fixed in local object space.
        float level = mod(uv.y + key*4.,112.);
        float bank = hash(vec2(floor(bay.x),floor((uv.y+key*4.)/112.))+key*.3);
        float dx = u*pitch;
        float spot = (1.-smoothstep(0.,3.+level*.17,dx))*exp(-level*.056);
        float core = 1.-smoothstep(.2,.95+pixel.y*.5,length(vec2(dx,level-1.)));
        emission += vec3(1.,.59,.26)*habitable*step(.865,bank)*
          (spot*(.53+wear*.4) + core*.89);
      }
      if (pools[0].y > -1000.) for (int i=0; i<3; i++) {
        vec3 ray = pools[i]-world;
        float r2 = dot(ray,ray);
        float fade=1.-smoothstep(265.,345.,cameraPosition.z-pools[i].z);
        float fall=110./(r2+54.)*(1.-smoothstep(800.,3700.,r2));
        float diffuse=max(0.,dot(n,normalize(ray)));
        float energy=fall*(.13+.93*diffuse);
        // Mirror each fixture in the plane of the apron. Broaden the wet
        // reflection along the view axis instead of painting a round spot.
        if(n.y>.95 && r2<12000.) {
          vec2 dir=normalize(eye.xz);
          float along=dot(ray.xz,-dir);
          float across=dot(ray.xz,vec2(-dir.y,dir.x))+water.x*2.3;
          float delta=ray.y-along*eye.y;
          float streak=exp(-abs(across)*.51-abs(delta)*.27);
          energy=energy*.18+streak*wet*1.72*smoothstep(-4.,1.,along);
        } else if (ray.y<0.) {
          float height=-ray.y;
          energy+=.94*exp(-height*.061-length(ray.xz)/(.12*height+3.8));
        }
        emission+=vec3(1.,.55,.196)*fade*energy*(1.+wear+water.x*.38);
      }
      if(pools[0].y>-1000. && n.y>.95 && abs(world.y-apron.y)<.5) {
        // Project the small lamps around the ring onto the puddles.
        vec2 position=world.xz-apron.xz;
        vec2 dir=normalize(eye.xz);
        float shimmer=0.;
        for(int i=0;i<16;i++) {
          float a=float(i)*.39269908;
          vec2 v=27.*vec2(cos(a),sin(a))-position;
          float ahead=-dot(dir,v);
          float across=dot(vec2(dir.y,-dir.x),v)+.85*water.x;
          float line=exp(-abs(across)*1.21-abs(.88-ahead*eye.y)*.54);
          shimmer+=line*smoothstep(-1.,1.,ahead);
        }
        emission+=vec3(.96,.57,.22)*shimmer*wet*(.85+water.y*.42)*
          (1.-smoothstep(255.,335.,cameraPosition.z-apron.z));
      }
      if(beamPower>0.){
        vec3 toSurface=world-beam, dir=beamDirection();
        float t=clamp(dot(toSurface,dir),0.,330.);
        float x=length(toSurface-dir*t)/(2.6+t*.103);
        emission+=vec3(.33,.46,.54)*beamPower*exp(-2.*x*x-t*.004)*max(0.,dot(n,-dir));
      }
      vec3 spill=signLight(world,n,reflection,wet);
      if(district>0.) {
        pigment*=mix(vec3(1.),vec3(.51,.67,.99),district);
        emission=mix(emission,emission.bgr*.72+emission*.14,district*.32);
        spill*=cavity*max(.12,1.+district*(stain*.73+water.y*.29+wear*.56+seams));
        spill+=bayLight(world,wet)*(.74+.67*water.x+.3*grit);
        // Cool mirrored horizon on wet cladding. The light narrows into
        // vertical glints on coarser aggregate and fades on dusty planes.
        float reflectedSky=exp(-abs(reflection.y-.08)*5.);
        pigment+=vec3(.065,.105,.18)*reflectedSky*edge*wet*visibility*cavity;
        if(n.y>.97 && world.y<cameraPosition.y && signCount>0) {
          vec3 mirror=reflectedArt(reflect(-eye,n),water);
          spill+=mirror*district*(.36+.50*wet)*(.84+grit*.48+water.y*.38);
        }
      }
      vec3 cityColor=pigment*(.57+.43*smoothstep(-234.,115.,world.y))+emission+spill*(.71+albedo);
      if(amber<=0.) return cityColor;
      float sun=max(0.,dot(n,amberSun));
      float occlusion=.51+.49*visibility;
      float mineral=clamp(dot(albedo,vec3(.58,.30,.12)),.07,.66);
      vec3 sandstone=vec3(.77,.414,.212)*(.19+1.18*mineral+wear*.56);
      // Pale painted road markings and exposed asphalt retain different values
      // beneath the same layer of wind-blown pigment.
      if(roof && extent.y<1. && extent.z>4.) {
        sandstone=mix(sandstone,vec3(.81,.61,.36),smoothstep(.50,.73,tint.r)*.78);
      }
      sandstone*=.39+.26*occlusion+.59*sun+.37*max(0.,n.y);
      sandstone*=1.-.40*max(joint.x,joint.y)*detail;
      float stratum=texture2D(grain,vec2(uv.x*.0019,uv.y*.028)).g;
      sandstone*=.85+.27*stratum;
      float deposits=exp(-abs(world.y+142.+44.*mottling)*.025);
      sandstone=mix(sandstone,vec3(.49,.241,.105),deposits*.41);
      return mix(cityColor,sandstone,amber);
    }`;
  function material(emissive) {
    const glow = `
      vec3 fixture() {
        if(tint.g<.44) return vec3(1.42,.16,.04)*beacon(world);
        return tint*1.47;
      }`;
    const mat = new T.ShaderMaterial({
      uniforms, vertexShader,
      fragmentShader: atmosphere + varyings + (emissive ? glow : stone) + `
        void main() {
          vec3 sight=world-cameraPosition;
          float d=length(sight);
          vec3 ray=sight/d;
          vec3 color=${emissive ? 'fixture()' : 'facade(-ray)'};
          ${emissive ? 'color*=1.-amberAt(world);' : ''}
          color=aerial(color,ray,d)+(shaft(ray,d)+installationMist(ray,d))*(1.-dust);
          gl_FragColor=vec4(graded(color,gl_FragCoord.xy/viewport.xy),1.);
        }`
    });
    mat.onBeforeRender = bindShadow;
    return mat;
  }
  const sand = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      uniform float origin,dustFront;
      varying vec3 ground;
      void main(){
        ground=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
        vec2 xy=vec2(ground.x,ground.z-origin);
        // Integer harmonics close over the same 64-slab origin wrap as fog.
        float cycle=xy.y*(6.28318530718/30720.);
        float broad=sin(cycle*8.+xy.x*.0067+1.61*sin(cycle*6.));
        float dunes=sin(cycle*47.-xy.x*.012+1.4*broad);
        float ripples=sin(cycle*115.+xy.x*.032+1.3*dunes);
        float rise=smoothstep(360.,1250.,dustFront-ground.z);
        ground.y=-460.+rise*(303.+38.*broad+21.*dunes+7.*ripples);
        gl_Position=projectionMatrix*viewMatrix*vec4(ground,1.);
      }`,
    fragmentShader: atmosphere + `
      varying vec3 ground;
      void main(){
        vec3 pos=stable(ground);
        vec3 normal=normalize(cross(dFdx(ground),dFdy(ground)));
        float sun=max(.0,dot(normal,amberSun));
        vec2 coords=vec2(pos.x+180.*sin(pos.z*(6.28318530718/30720.)),pos.z);
        float seams=texture2D(grain,coords*vec2(.0012,1./3840.)).r;
        float grit=texture2D(grain,coords*vec2(.013,1./480.)).g;
        float ripple=sin(coords.y*(1536.*6.28318530718/30720.)-coords.x*.16+9.*seams);
        float contour=.95+.06*ripple*(1.-smoothstep(.23,.89,fwidth(coords.x)*.16));
        float drift=texture2D(grain,coords/7680.+vec2(-clock*.0018,.018)).r;
        vec3 color=mix(vec3(.31,.128,.056),vec3(.66,.342,.157),sun*.68+seams*.23);
        color*=contour*(.84+.27*grit+.17*drift);
        vec3 delta=ground-cameraPosition;
        float d=length(delta);
        color=aerial(color,delta/d,d);
        gl_FragColor=vec4(graded(color,gl_FragCoord.xy/viewport.xy),1.);
      }`
  });
  return { concrete: material(false), lights: material(true), sand };
}
