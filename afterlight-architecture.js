'use strict';

function amberStonework(T) {
  function carve(rows, smooth=false) {
    const vertices=[], indices=[], shared=new Map();
    // Share the carving's profile rings, but split the fracture planes
    // and the breaks at the crown and base to keep sharp chipped edges.
    function face(a,b,c,join=false){
      for(const v of [a,b,c]){
        if(!smooth)vertices.push(...v);
        else if(join && shared.has(v))indices.push(shared.get(v));
        else {
          const index=vertices.length/3;
          indices.push(index);
          if(join)shared.set(v,index);
          vertices.push(...v);
        }
      }
    }
    for(let i=0;i<rows[0].length;i++){
      const j=(i+1)%rows[0].length;
      for(let k=1;k<rows.length;k++){
        const a=rows[k-1], b=rows[k];
        const join=smooth && k<rows.length-3;
        face(a[i],a[j],b[i],join);
        face(b[i],a[j],b[j],join);
      }
      const base=rows[0], cap=rows.at(-1);
      face([0,base[0][1],0],base[j],base[i]);
      face([0,.394,0],cap[i],cap[j]);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    if(smooth)geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }
  // A votive mask cut from a single column. The cross sections describe
  // jaw, lip break, alar ridge, closed eyes, brow and a sheared temple.
  // Each row gives elevation, width, then depths from midline to temple.
  const profile=[
    [-50,24, 18,18,18,17,16,14,11,5],
    [-43,27, 34,34,33,31,28,23,17,8],
    [-36,31, 38,38,37,34,31,26,20,10],
    [-30,34, 35,35,35,34,32,28,21,11],
    [-27,35, 39,39,38,36,33,29,22,12],
    [-25,36, 36,36,36,35,32,29,22,12],
    [-23,36, 40,40,39,36,33,30,23,13],
    [-18,37, 37,38,36,34,32,30,24,14],
    [-15,38, 39,38,36,34,32,31,25,14],
    [-13,39, 49,46,38,37,33,32,26,15],
    [-10,40, 50,47,39,36,34,33,28,16],
    [ -5,41, 47,44,35,33,34,34,30,16],
    [  0,42, 44,41,33,30,30,32,30,16],
    [  3,42, 42,39,32,29,28,29,29,16],
    [  5,42, 41,38,32,32,33,32,29,16],
    [  8,43, 40,38,32,30,30,30,27,16],
    [ 11,44, 40,39,37,37,38,37,32,17],
    [ 15,44, 39,39,38,38,38,37,31,17],
    [ 27,45, 37,37,37,36,35,33,28,16],
    [ 37,44, 33,33,33,32,32,29,24,13],
    [ 44,40, 24,24,24,24,23,21,17,9],
    [ 50,34, 15,15,15,15,14,13,10,6]
  ];
  const mask=carve(profile.map(([y,w,...depths])=>{
    const half=depths.map((z,i)=>[w*[0,.09,.19,.29,.45,.64,.81,.94][i],z]);
    half.push([w,1],[w*.97,-19],[w*.77,-36],[w*.48,-44],[0,-46]);
    const ring=half.concat(half.slice(1,-1).reverse().map(([x,z])=>[-x,z]));
    return ring.map(([x,z],i)=>{
      const loss=Math.max(0,(y-15)/35)*Math.max(0,(x+7)/41);
      const u=Math.abs(x)/w;
      const arch=Math.sin(Math.PI*Math.min(1,Math.max(0,(u-.11)*1.34)));
      const lid=y>=3 && y<=15 ? 1.24*arch+1.3*u : 0;
      const mouth=y>=-30 && y<=-18 ? 1.8*Math.cos(5*u)*Math.max(0,1-u*1.6) : 0;
      const cheek=y>=-15 && y<3 ? 2.1*arch*Math.sin((y+15)*.1745) : 0;
      return [x/100,(y+lid+mouth-loss*(15+5*Math.sin(i*7)))/100,(z+cheek)/100];
    });
  }),true);
  // Shattered lintels and wall stumps have a battered bevel and an
  // oblique break with a recessed core. Rotate the same stone for rubble.
  const plan=[[-.41,.5],[-.24,.5],[-.17,.48],[.08,.5],[.16,.47],[.31,.5],[.45,.49],
    [.5,.39],[.5,.1],[.48,-.18],[.5,-.39],[.39,-.5],[.14,-.48],[-.1,-.5],
    [-.32,-.48],[-.47,-.45],[-.5,-.23],[-.49,.19],[-.5,.39]];
  const breach=carve([0,1,2].map(k=>plan.map(([x,z],i)=>{
    const y=.31+.21*x+.074*Math.sin(3.7*i);
    const s=k===2?.82+.09*Math.cos(i*5):1;
    return [x*s,k===0?-.5:y+(k===2?.009:-.056),z*s];
  })));
  return {mask,breach};
}

// All profiles fit the same unit bounds used by the route clearance tests.
// Sweep a chamfered plan through a series of setbacks. Return walls at
// the recessed bays give the flutes real parallax at grazing angles.
function afterlightShapes(T, quality='high') {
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
  // Concentrate the existing grid around the flight path.
  const [nx,nz]=quality==='high'?[120,28]:quality==='medium'?[108,24]:[96,18];
  const sand=new T.PlaneGeometry(1,1,nx,nz).rotateX(-Math.PI/2);
  const grid=sand.attributes.position;
  for(let i=0;i<grid.count;i++){
    const x=grid.getX(i);
    grid.setX(i,x*(.42+2.32*x*x));
  }
  const cube = new T.BoxGeometry(1, 1, 1);
  return {
    ...amberStonework(T),
    ...reclaimedGrowth(T), cascade: reclaimedCascade(T),
    box: cube, light: cube, fitting: cube,
    relay: loft([[0,.86],[.5,.66],[.69,.46],[.78,.46],[.84,.69],[.98,.82],[1,.9]],false,true),
    sand, flood: new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    frozen: loft([[0,.05],[.13,.24,.31,.025],[.26,.45,.5,-.02],[.59,.61,.53],
      [.76,.8,.76,-.04],[.89,.72,.89],[1,1]],false,true),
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
    vec3 reflectedArt(vec3 ray, vec2 ripple, float rough) {
      float lod=1.85+3.6*rough;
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
        if(nacre) color+=textureLod(nacreMap,uv,lod).rgb*.72;
        else color+=axis.z>0. ? textureLod(roseMap,uv,lod).rgb : textureLod(tideMap,uv,lod).rgb;
      }
      return color;
    }
    // Cut stone is lit by the bright western sky and a much weaker bounce
    // from the sand. Use object coordinates for fractures across facets.
    vec3 ruin(vec3 n,vec2 uv,float visibility,float grit,float stain,float mottling){
      vec3 p=panel/extent;
      vec2 plane=vec2(panel.x+.48*panel.z,panel.y-.19*panel.z);
      plane+=vec2(.23*world.x+.32*extent.y,.14*world.x+.28*extent.z);
      vec2 warp=texture2D(grain,plane*.00046).rg-.5;
      vec2 strata=plane+warp*5.4+grit*.91;
      float split=abs(fract((strata.x+.32*strata.y+8.*sin(strata.y*.037))/82.)-.5);
      float branch=abs(fract((strata.y-.68*strata.x)/51.)-.5);
      float crack=1.-smoothstep(.001,.008,min(split,branch+split*.056));
      crack*=smoothstep(-.14,.22,warp.x+.31*stain);
      // Wind cuts the bedding planes across the whole ruin. Warp in
      // carving space so the strata continue around the nose and cheeks.
      vec2 bedding=vec2(plane.x,panel.y+.073*panel.x+warp.x*3.8);
      vec3 bed=texture2D(grain,bedding/vec2(4100.,575.)).rgb-.5;
      vec3 pits=texture2D(grain,plane/125.).rgb-.5;
      float bands=bed.r+.5;
      float sediment=smoothstep(-.38,.34,mottling+.5*stain);
      vec3 normal=normalize(n+.122*pits+.078*bed);
      float skyLight=max(0.,dot(normal,normalize(vec3(.67,.71,-.25))));
      float bounce=.29+.18*normal.y+.075*abs(normal.x);
      float light=(bounce+.38*skyLight+.57*max(0.,dot(normal,amberSun)))*(.49+.51*visibility);
      float value=clamp(tint.r,.16,.85);
      vec3 stone=mix(vec3(.198,.157,.153),vec3(.88,.745,.599),value);
      float patina=.81+.25*bands+.25*grit+.19*sediment+.23*bed.b;
      patina*=1.-.28*smoothstep(.16,.47,pits.x-.36*bed.g);
      #ifdef VOTIVE
        // Deeply cut sockets and the underside of the lower lip receive
        // little skylight. Project these recesses in the carving's frame.
        vec2 q=vec2(abs(p.x),p.y);
        float front=smoothstep(.12,.31,p.z);
        float eye=length((q-vec2(.198,.056))*vec2(6.6,18.));
        float lip=q.y+.25-.018*cos(13.*q.x)*max(0.,1.-q.x*3.48);
        float seams=exp(-abs(lip)*136.)*(1.-smoothstep(.079,.193,q.x));
        float eyelid=q.y-.043-.018*sin(12.*q.x);
        float orbit=smoothstep(.056,.12,q.x)*(1.-smoothstep(.23,.329,q.x));
        float cut=orbit*exp(-abs(eyelid+.009)*123.);
        float nasal=exp(-abs(q.y+.148)*95.-q.x*12.);
        float joint=abs(q.x-.318-.044*q.y+.003*warp.x);
        float kerf=(1.-smoothstep(.002,.009,joint))*smoothstep(-.31,.04,q.y);
        patina*=1.-front*(.59*exp(-eye*eye)+.81*seams+.67*nasal+.62*kerf);
        patina*=1.+front*(orbit*.56*exp(-abs(eyelid-.012)*75.)-.72*cut);
        // Warm skylight grazes the temple facing the open basin.
        light+=.42*max(0.,dot(normal,normalize(vec3(-.92,.51,.07))));
        patina*=.99+.21*pits.z;
        stone=mix(stone,vec3(.89,.771,.64),.49);
      #else
        float joints=min(abs(fract(uv.x/12.+.5)-.5),abs(fract(uv.y/7.+.5)-.5));
        patina*=.76+.24*smoothstep(.002,.018,joints);
        float rim=min(.5-abs(p.y),.5-min(abs(p.x),abs(p.z)));
        patina+=.39*(1.-smoothstep(.002,.022,rim+.009*pits.g))*sediment;
        if(extent.y<1. && tint.r>.71)stone=vec3(.97,.74,.42);
      #endif
      vec3 color=stone*light*patina*(1.-.61*crack);
      float sand=clamp((normal.y-.56)*1.7+.35*sediment,0.,1.);
      float foot=1.-smoothstep(-163.,-83.,world.y+33.*warp.x);
      color=mix(color,vec3(.72,.504,.31)*(.49+.48*visibility),.56*max(sand,foot));
      return amberSurface(color,amberStone,length(world-cameraPosition));
    }
    vec3 reclaimedConcrete(vec3 n, vec3 eye, vec2 uv, float shade, float detail) {
      // One metre scale across neighbouring pours. The texture periods on
      // the longitudinal axis divide the 30,720 m world-origin cycle.
      vec3 q=stable(world);
      vec2 p=abs(n.y)>.66?q.xz:vec2(abs(n.x)>abs(n.z)?q.z:q.x,q.y);
      vec3 strata=texture2D(grain,p/15360.).rgb;
      vec3 bloom=texture2D(grain,p/3840.+strata.rg*.005).rgb;
      vec3 wear=texture2D(grain,p/960.+bloom.xy*.003).rgb;
      vec3 grit=texture2D(grain,p/240.).rgb;
      vec3 pores=texture2D(grain,p/60.).rgb;
      float chip=dot(wear+grit-.99,vec3(.31,.23,.26));
      float roof=smoothstep(.65,.95,n.y);
      float drop=max(0.,extent.y*.5-panel.y);
      float rim=exp(-drop*.23);
      float waterline=exp(-abs(world.y+57.+chip*2.)*.29);
      float wash=0.;
      for(int i=0;i<fallCount;i++){
        vec4 site=falls[i];
        vec3 v=world-site.xyz;
        float reach=length(v.xz*vec2(1.,.61));
        wash=max(wash,(1.-smoothstep(site.w*.26,site.w*.82+7.,reach))
           *(1.-smoothstep(0.,7.,v.y-heights[i])));
      }
      vec2 run=texture2D(grain,p/mix(vec2(480.,7680.),vec2(960.),roof)).gb;
      float leak=texture2D(grain,p/mix(vec2(120.,3840.),vec2(240.),roof)).r;
      float stain=run.r*.32+leak*.18+bloom.b*.24+strata.g*.26;
      float wet=smoothstep(.39,.73,stain+.18*rim+.38*waterline+
        wash*.37+.07*(1.-shade)+.08*chip);
      // Damaged construction joints, stress fractures and lime efflorescence.
      vec2 seamUV=uv/vec2(13.2,7.45)+.5;
      seamUV.x+=.43*floor(seamUV.y);
      vec2 line=abs(fract(seamUV)-.5)*vec2(13.2,7.45);
      float seam=(1.-smoothstep(.015,.14,min(line.x,line.y)+chip*.11))*
        smoothstep(.17,.77,bloom.g+.23*chip);
      float fault=abs(bloom.r-.45+wear.b*.12+chip*.09);
      float split=(1.-smoothstep(.002,.017,fault))*smoothstep(.49,.81,strata.b);
      float dirt=smoothstep(.23,.76,bloom.r*.39+wear.g*.22+strata.b*.39+.28*chip);
      float growth=dirt*.32+wet*.28+grit.g*.13+wear.r*.13+strata.g*.16+
        rim*.11+waterline*.19+roof*.13+.11*(seam+split);
      float colony=wet*(.13*chip+.08*(run.g-.5)+.075*(rim+wash));
      float moss=smoothstep(.64,.91,growth+colony-.06*(1.-wet));
      float recess=1.-smoothstep(.22,.32,tint.b);
      float rust=step(tint.b+.023,tint.r)*recess;
      float glass=step(tint.r+.023,tint.b)*recess;
      float rough=clamp(.87+.23*chip-.38*wet-.49*glass+.25*moss,.13,1.);
      float rock=.54+.31*strata.r+.24*bloom.g+.19*wear.r+.15*grit.r+.13*pores.g;
      vec3 base=tint*rock*(1.-.43*wet-.23*dirt-.13*roof);
      base+=vec3(.18,.079,.027)*(rust*bloom.b+smoothstep(.68,.88,stain)*rim);
      base+=vec3(.13,.12,.098)*smoothstep(.63,.91,run.g)*wet*wear.b;
      vec3 lichen=mix(vec3(.056,.096,.061),vec3(.356,.408,.183),.53*wear.b+.47*grit.g);
      base=mix(base,lichen,moss*(1.-glass)*.91);
      vec3 bound=extent*.5-abs(panel);
      float edge=min(max(bound.x,bound.y),min(max(bound.y,bound.z),max(bound.x,bound.z)));
      float bevel=1.-smoothstep(.0,.29,max(0.,edge+chip*.23));
      vec3 normal=normalize(n+detail*((grit+pores-1.)*(.17+.25*moss)+bevel*.46*sign(panel)));
      float facing=max(0.,dot(normal,normalize(vec3(-.59,.73,.41))));
      float shelter=.67+.33*smoothstep(-.9,.37,n.y);
      float ao=(1.-detail*(.30*seam+.53*split+.22*bevel*wet))*shelter;
      float fresnel=pow(1.-min(1.,abs(dot(normal,eye))),4.);
      float sheen=(1.-rough)*(.042+.34*fresnel)*(.36+.84*roof+.38*glass);
      float sun=sunPatch(world)*shade;
      vec3 light=vec3(.405,.468,.521)+max(0.,normal.y)*.19+vec3(.64,.60,.51)*facing;
      light*=.51+.52*shade;
      light+=vec3(.76,.606,.385)*sun*(.23+.88*facing);
      return (base*light+sheen*vec3(.71,.8,.86))*ao;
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
      float green=reclaimedAt(world);
      float frost=smoothstep(-820.,0.,frostFront-world.z);
      if(frost>0.){
        vec2 p=uv+extent.xy*.73;
        vec3 grainy=texture2D(grain,p/215.).rgb;
        float thaw=texture2D(grain,p/vec2(270.,5700.)).r;
        float lip=exp(-abs(extent.y*.5-panel.y)*.33);
        float salt=texture2D(grain,p/1700.).b;
        vec3 chip=texture2D(grain,p/69.).rgb;
        vec3 run=texture2D(grain,p/vec2(103.,3010.)+.002*grainy.rg).rgb;
        float snow=smoothstep(.53,.88,n.y+.49*lip+salt*.29+.19*thaw-.085*n.x+.14*(chip.r-.5));
        vec2 seam=abs(fract(p/vec2(9.,6.))-.5)*vec2(9.,6.);
        float joint=(1.-smoothstep(.01,.128,min(seam.x,seam.y)+.13*(chip.g-.5)))*detail;
        float fracture=(1.-smoothstep(.0,.021,abs(salt+.09*chip.b-.55)))*smoothstep(.48,.75,grainy.r);
        float damp=smoothstep(.43,.81,thaw*.36+run.g*.29+grainy.r*.23+salt*.12+.12*lip);
        float corrosion=smoothstep(.67,.85,run.b*.58+salt*.31+.22*joint+.21*lip);
        float roughness=clamp(.85-.23*damp-.21*metal+.15*chip.b,.17,.97);
        vec3 normal=normalize(n+detail*(.14*(chip-.5)+.07*(grainy-.5)));
        float sun=max(0.,dot(normal,normalize(vec3(-.76,.8,.39))));
        vec3 shade=vec3(.53,.63,.72)+vec3(.62,.557,.47)*sun;
        float weathered=.78+.29*salt+.18*grainy.g-.29*damp-.31*joint-.33*fracture*detail;
        vec3 slab=tint*weathered*shade+.12*lip*thaw;
        slab=mix(slab,vec3(.292,.147,.072),.57*corrosion);
        slab+=.083*(1.-roughness)*pow(1.-min(1.,abs(dot(normal,eye))),3.);
        slab+=.16*smoothstep(.62,.91,run.r)*thaw*lip;
        if(tint.b>tint.r+.14){
          // Dense blue core and chalky mineral streaks under the spillway.
          // Keep ice veins attached to the gate through origin shifts.
          vec2 flowUV=vec2(panel.x+.16*panel.z,panel.y);
          float rill=texture2D(grain,flowUV/vec2(176.,3380.)+.003*grainy.rg).b;
          float rim=pow(1.-min(1.,abs(dot(normal,eye))),2.);
          float vein=smoothstep(.46,.81,.53*rill+.31*run.r+.23*grainy.g);
          slab=mix(vec3(.073,.214,.299),vec3(.62,.817,.869),.27*sun+.36*rill+.22*thaw+.11*chip.r);
          slab+=.24*rim+.31*vein+.12*max(0.,normal.y);
          slab*=.82+.28*run.b;
        }
        slab=mix(slab,vec3(.782,.864,.92)*(.87+.15*grainy.r+.12*sun),snow);
        slab*=(.53+.47*visibility)*(.74+.26*smoothstep(-.86,.18,n.y));
        if(frost>=1.)return slab;
        return mix(reclaimedConcrete(n,eye,uv,visibility,detail),slab,frost);
      }
      if(green>=1.)return reclaimedConcrete(n,eye,uv,visibility,detail);
      if(amber>=1.)return ruin(n,uv,visibility,grit,stain,mottling);
      float skyLight=max(0.,dot(n,vec3(-.215,.977,0.)));
      float foot=smoothstep(0.,min(12.,extent.y*.25),extent.y*.5+panel.y);
      float bounce=.25+.14*n.y+.11*max(0.,dot(n,vec3(-.71,.45,.53)));
      float light=(bounce+(.21+.47*skyLight)*visibility)*(.46+.54*foot);
      // Per-deck rain rings. Use local metres so the pattern never swims
      // when streaming rebases the city. Retire before subpixel aliasing.
      float puddle=0.;
      if(roof && n.y>.97){
        puddle=smoothstep(.24,.72,mottling+wet*.72);
        vec2 cell=uv*.75;
        vec2 id=floor(cell);
        float phase=hash(id+key);
        float age=fract(.97*clock+phase);
        vec2 v=fract(cell)-.5+.35*(vec2(phase,hash(id+4.))-.5);
        float r=length(v);
        float ring=exp(-abs(r-.32*age)*39.)*(1.-age)*smoothstep(.0,.09,age);
        water+=v/max(r,.001)*ring*puddle*.53*min(strengths.x,1.)*(1.-smoothstep(.04,.24,max(pixel.x,pixel.y)));
      }
      vec3 ripple=normalize(n+vec3(water.x,grit,water.y)*(.085+.092*metal));
      float roughness=mix(mix(.91,.28,metal*wet),.145,puddle);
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
          (spot*(.53+wear*.4+.27*(1.-district)) + core*.89);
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
      vec3 spill=signLight(world,n,reflection,wet,roughness);
      // Diffuse slate bounce in the unlit gaps between service lamps.
      pigment+=vec3(.027,.041,.058)*(1.-district)*cavity*(.47+.53*visibility)*(.83+.56*stain);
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
          vec3 mirror=reflectedArt(reflect(-eye,n),water*(.52+.98*roughness),roughness);
          spill+=mirror*district*(.28+.41*wet+.28*puddle)*(.84+grit*.48+water.y*.38);
        }
      }
      vec3 cityColor=pigment*(.57+.43*smoothstep(-234.,115.,world.y))+emission+spill*(.71+albedo);
      if(amber>0.)cityColor=mix(cityColor,ruin(n,uv,visibility,grit,stain,mottling),amber);
      if(green>0.)cityColor=mix(cityColor,reclaimedConcrete(n,eye,uv,visibility,detail),green);
      return cityColor;
    }`;
  function material(emissive, carved=false) {
    const glow = `
      vec3 fixture() {
        if(tint.g<.44) return vec3(1.42,.16,.04)*beacon(world);
        return tint*1.47*mix(vec3(1.),vec3(1.26,.91,.71),winter);
      }`;
    const mat = new T.ShaderMaterial({
      uniforms, vertexShader,
      fragmentShader: (carved ? "#define VOTIVE\n" : "") + atmosphere + varyings + (emissive ? glow : stone) + `
        void main() {
          vec3 sight=world-cameraPosition;
          float d=length(sight);
          vec3 ray=sight/d;
          vec3 color=${emissive ? 'fixture()' : 'facade(-ray)'};
          ${emissive ? 'color*=1.-amberAt(world);' : ''}
          color=aerial(color,ray,d)+(shaft(ray,d)+installationMist(ray,d))*(1.-dust);
          gl_FragColor=vec4(graded(color,gl_FragCoord.xy/viewport.xy),1.);
          #ifdef DISTANT_STATION
            gl_FragColor.a=1.-smoothstep(1310.,1790.,-sight.z);
          #endif
        }`
    });
    mat.onBeforeRender = bindShadow;
    return mat;
  }
  const sand = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      uniform float origin,dustFront,reclaimFront;
      varying vec3 ground;
      varying float lee;
      varying vec3 slope;
      float heightAt(vec2 xy,float localZ,out float buildUp){
        // Integer harmonics close over the same 64-slab origin wrap as fog.
        float cycle=xy.y*(6.28318530718/30720.);
        float broad=sin(cycle*8.+xy.x*.0067+1.61*sin(cycle*6.));
        // Transverse ridges bend around the longer dunes. The offset
        // second harmonic gives each dune a long ramp and a short lee.
        float bend=sin(cycle*17.+.008*xy.x+1.6*broad);
        float phase=xy.x*.013-cycle*41.+1.53*bend+.54*broad;
        float dunes=sin(phase)+.28*sin(2.*phase-.73);
        float crest=sin(xy.x*.022-cycle*74.+1.9*broad+1.38*bend+.62*dunes);
        float rise=smoothstep(360.,1250.,dustFront-xy.y-origin);
        // One anchor per slab in the unused instance colour. Let drifts die
        // inside the slab, including on the rows bordering the join.
        vec2 delta=vec2(xy.x-instanceColor.x,localZ*480.+instanceColor.y-240.);
        float downwind=dot(delta,vec2(.925,-.38));
        vec2 drift=vec2(downwind*mix(.008,.004,smoothstep(-80.,95.,downwind)),
                        dot(delta,vec2(.38,.925))*.008);
        buildUp=instanceColor.z*exp(-dot(drift,drift))
            *(1.-smoothstep(.27,.455,abs(localZ)));
        float ridge=10.*crest+4.3*crest*crest+6.*sin(cycle*15.+xy.x*.013);
        // A scoured hollow on the windward side of the largest mask.
        float hollow=smoothstep(.78,1.,instanceColor.z)*smoothstep(30.,111.,-downwind);
        float height=-171.+36.*broad+28.*dunes+ridge+buildUp*(92.-63.*hollow);
        // Ease the high crests into the clearance ceiling.
        // Dunes descend to the foundation of the drowned infrastructure.
        float descent=smoothstep(580.,960.,reclaimFront-xy.y-origin);
        return mix(-460.,height-14.*log(1.+exp((height+79.)/14.)),rise*(1.-descent));
      }
      void main(){
        ground=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
        vec2 xy=vec2(ground.x,ground.z-origin);
        ground.y=heightAt(xy,position.z,lee);
        float unused;
        float dx=heightAt(xy+vec2(4.,0.),position.z,unused)-heightAt(xy-vec2(4.,0.),position.z,unused);
        float dz=heightAt(xy+vec2(0.,4.),position.z+4./480.,unused)-heightAt(xy-vec2(0.,4.),position.z-4./480.,unused);
        slope=normalize(vec3(-dx,8.,-dz));
        gl_Position=projectionMatrix*viewMatrix*vec4(ground,1.);
      }`,
    fragmentShader: atmosphere + `
      varying vec3 ground;
      varying float lee;
      varying vec3 slope;
      void main(){
        vec3 pos=stable(ground);
        vec3 normal=normalize(slope);
        vec2 coords=pos.xz;
        vec3 seams=texture2D(grain,coords/vec2(4400.,3840.)).rgb;
        vec3 grit=texture2D(grain,coords/vec2(190.,240.)).rgb-.5;
        float wave=coords.x*1.57-coords.y*(3072.*6.28318530718/30720.)+13.*seams.r+3.*seams.g;
        float fade=1.-smoothstep(.47,2.2,fwidth(wave));
        float ripple=sin(wave+.46*sin(wave))*fade*smoothstep(.08,.69,seams.b);
        normal=normalize(normal+.106*ripple*vec3(.92,0.,-.39)+grit*.081);
        float sun=smoothstep(-.16,.64,dot(normal,amberSun));
        float occlusion=visibleSky(ground+vec3(0.,3.,0.));
        vec3 color=mix(vec3(.30,.191,.149),vec3(.965,.738,.469),sun);
        color*= (.937+.112*seams.g+.096*grit.g+.04*ripple)*(.58+.42*occlusion);
        // Thin bright grains loft along sheltered crests. Keep the
        // underlying roughness stationary as the gust moves across it.
        vec2 wind=coords-clock*vec2(12.,-5.);
        vec2 gustUV=vec2(wind.x-.375*wind.y,.41*wind.x+wind.y)/vec2(5760.,3840.)+.008*seams.rg;
        float gust=texture2D(grain,gustUV,.6).r;
        float scour=smoothstep(.5,.87,gust+.12*lee+.13*sun);
        color=mix(color,vec3(.97,.727,.477),.135*scour);
        vec3 delta=ground-cameraPosition;
        float d=length(delta);
        color=amberSurface(color,amberSand,d);
        color=aerial(color,delta/d,d);
        gl_FragColor=vec4(graded(color,gl_FragCoord.xy/viewport.xy),1.);
      }`
  });
  sand.onBeforeRender=bindShadow;
  const flood=new T.ShaderMaterial({
    uniforms,vertexShader,
    fragmentShader: atmosphere+varyings+`
      uniform sampler2D mirrorMap;
      uniform mat4 mirrorMatrix;
      uniform float mirrorStrength;
      void main(){
        vec3 sight=world-cameraPosition;
        float d=length(sight);
        vec3 ray=sight/d;
        vec2 p=stable(world).xz;
        vec2 swell=texture2D(grain,p/vec2(5270.,1920.)+clock*vec2(.0007,-.0017)).rg-.5;
        vec2 wave=texture2D(grain,p/vec2(1450.,480.)+swell*.002+clock*vec2(.003,.004)).rg-.5;
        wave+=.49*(texture2D(grain,p/vec2(540.,120.)-vec2(.004,.009)*clock).bg-.5);
        wave+=.41*swell;
        wave+=.27*(texture2D(grain,p/vec2(130.,60.)-clock*vec2(.01,.023)).ra-.5);
        float foam=0.;
        float whitewater=0.;
        for(int i=0;i<fallCount;i++){
          vec4 site=falls[i];
          if(site.y>-58.)continue;
          vec2 delta=world.xz-site.xz;
          vec2 churn=delta+(.12*swell+.062*wave)*site.w;
          float radius=length(churn*vec2(.62,1.));
          float impact=exp(-radius*3./site.w);
          float ripples=sin(radius*1.94-clock*4.3+6.*wave.x+5.*swell.y);
          float froth=smoothstep(.14,.81,.46+.69*wave.x+.54*swell.y+.26*ripples);
          wave+=normalize(delta+.002)*ripples*sqrt(impact);
          // Reflected sheet. Intersect the reflected view with the drop,
          // with the same moving surface distortion as the surrounding walls.
          float reach=delta.y/max(.01,-ray.z);
          float h=reach*(-ray.y+wave.y*.18);
          float x=delta.x+reach*(ray.x+.043*wave.x);
          whitewater+=step(0.,reach)*step(0.,h)*(1.-smoothstep(.73,1.,h/heights[i]))*
            (1.-smoothstep(.17,.48,abs(x)/site.w));
          foam+=impact*(.55+1.11*froth)+.43*sqrt(impact)*froth;
        }
        float shade=visibleSky(world);
        vec3 n=normalize(vec3(wave.x*.074,1.,wave.y*.145));
        vec3 bounce=reflect(ray,n);
        vec3 sky=skyColor(bounce);
        vec3 reflected=sky;
        if(mirrorStrength>0.){
          vec4 q=mirrorMatrix*vec4(world,1.);
          vec2 uv=q.xy/q.w*.5+.5;
          vec2 offset=(wave+vec2(.31*swell.x,.11))*vec2(.014,.065);
          vec3 walls=texture2D(mirrorMap,uv+offset).rgb;
          float visible=1.-smoothstep(602.,916.,d);
          reflected=mix(sky,walls,visible*mirrorStrength);
        }else reflected*=.44+.56*shade;
        reflected=mix(reflected,vec3(.688,.76,.79),min(.79,whitewater*.69));
        float fresnel=pow(1.-clamp(dot(n,-ray),0.,1.),4.);
        float glint=pow(max(0.,dot(bounce,normalize(vec3(-.25,.37,-1.)))),45.);
        vec3 deep=mix(vec3(.019,.086,.088),vec3(.058,.167,.146),.5+swell.g);
        vec3 water=mix(deep,reflected*vec3(.84,.973,.944),.193+.68*fresnel);
        water=water*(.58+.42*shade)+glint*sunPatch(world)*vec3(.54,.45,.33)*shade;
        water=splitGrade(water,reclaimedWater,0.,reclaimed*(1.-winter));
        water=mix(water,vec3(.76,.844,.82),clamp(foam,0.,.92));
        gl_FragColor=vec4(graded(aerial(water,ray,d),gl_FragCoord.xy/viewport.xy),1.);
      }
`
  });
  flood.onBeforeRender=bindShadow;
  const foliage = reclaimedFoliage(T,weather,varyings,vertexShader);
  return { carving: material(false,true), concrete: material(false), lights: material(true), sand, foliage, flood };
}
