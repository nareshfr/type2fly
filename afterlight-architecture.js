'use strict';

// Shared growth meshes. Instance transforms vary size and placement.
function reclaimedGrowth(T) {
  function mesh(build) {
    const points=[], growth=[], crowns=[];
    function triangle(a,b,c,kind) {
      points.push(...a,...b,...c);
      growth.push(kind,kind,kind);
    }
    function tube(rings, kind) {
      for (let row=1;row<rings.length;row++) {
        const a=rings[row-1], b=rings[row];
        for (let i=0;i<a.length;i++) {
          const j=(i+1)%a.length;
          triangle(a[i],a[j],b[j],kind);
          triangle(a[i],b[j],b[i],kind);
        }
      }
    }
    function crown(center, radii, draw) {
      const first=points.length/3;
      draw();
      crowns.push({first,end:points.length/3,center,radii});
    }
    build(triangle,tube,crown);
    const shape=new T.BufferGeometry();
    shape.setAttribute('position',new T.Float32BufferAttribute(points,3));
    shape.setAttribute('growth',new T.Float32BufferAttribute(growth,1));
    shape.computeVertexNormals();
    const normals=shape.attributes.normal;
    for(const {first,end,center,radii} of crowns) {
      for(let i=first;i<end;i++){
        const normal=center.map((v,axis)=>(points[i*3+axis]-v)/(radii[axis]**2));
        const length=Math.hypot(...normal);
        normals.setXYZ(i,normal[0]/length,normal[1]/length,normal[2]/length);
      }
    }
    return shape;
  }
  const ring=(x,y,z,width,depth,n,phase=0)=>Array.from({length:n},(_,i)=>{
    const a=i*2*Math.PI/n;
    return [x+Math.sin(a+phase)*width,y,z+Math.cos(a+phase)*depth];
  });
  const tree=mesh((triangle,tube,crown)=>{
    tube([ring(0,-.5,0,.06,.057,7),ring(-.022,-.31,0,.038,.039,7),
      ring(.012,-.10,.014,.025,.027,7),ring(.019,.25,.012,.008,.009,7)],0);
    for(let i=0;i<5;i++){
      const a=i*2.4, x=Math.cos(a), z=Math.sin(a);
      tube([ring(x*.124,-.499,z*.116,.009,.01,5),
        ring(x*.063,-.484,z*.057,.015,.017,5),
        ring(0,-.43,0,.026,.027,5)],0);
    }
    for(let i=0;i<7;i++){
      const a=i*2.39996, dx=Math.cos(a), dz=Math.sin(a);
      const y=.084+i*.037+.042*Math.sin(i*1.8), spread=i<5?.263:.164;
      tube([ring(0,-.26+i*.047,0,.024,.023,5),ring(dx*.14,y-.099,dz*.14,.013,.015,5),
        ring(dx*spread,y,dz*spread,.005,.006,5)],0);
      for(let j=0;j<3;j++){
        const offset=(j-1)*.105;
        const x=dx*(spread+.02*Math.sin(j*7+i))+dz*offset;
        const z=dz*(spread+.02*Math.sin(j*7+i))-dx*offset;
        const h=y+.04*Math.sin(i+j*3);
        const w=(j===1?.143:.097)+.018*Math.sin(i*4.1+j*1.7);
        const depth=w*(.77+.12*Math.cos(i+j));
        const thickness=.079+.022*Math.sin(j+i*2.1);
        const rings=[[-.78,.59],[-.34,.96],[.29,.94],[.76,.57]].map(([v,scale],row)=>
          ring(x+.019*v,h+v*thickness,z-.018*v,w*scale,depth*scale,8,.27*i+.17*j)
          .map(([px,py,pz],k)=>{
            const ripple=1+.14*Math.sin(k*7+row*2+i+j*4);
            return [x+(px-x)*ripple,py+.015*Math.sin(k*3.7+i*j),z+(pz-z)*ripple];
          }));
        const tone=.58+.055*((i*3+j)%5);
        crown([x,h,z],[w,thickness,depth],()=>{
          tube(rings,tone);
          for(let k=0;k<8;k++){
            const n=(k+1)%8;
            triangle(rings[3][k],rings[3][n],[x+.016,h+thickness,z-.014],tone+.12);
            triangle(rings[0][n],rings[0][k],[x-.014,h-thickness,z+.01],tone-.12);
          }
        });
      }
    }
  });
  const vine=mesh((triangle,tube)=>{
    const strandLengths=[9,16,6,13,17,10,12,7,14];
    for(let i=0;i<strandLengths.length;i++){
      const base=-.35+i*.084, z=Math.sin(i*3.8)*.16;
      const point=j=>[base+.037*Math.sin(i+j*.57)+.022*Math.sin(j*.23+i*2),
        .5-j*.054,z+.116*Math.sin(j*.31+i)];
      const stems=[];
      for(let j=0;j<=strandLengths[i];j++){
        const [x,y,depth]=point(j);
        const width=.009-j*.00024;
        stems.push(ring(x,y,depth,width,width*.89,4,i));
      }
      tube(stems,.39);
      for(let j=1;j<strandLengths[i];j++){
        const p=point(j);
        for(let k=0;k<(j%3===0?3:2);k++){
          const a=i*5+j*2.09+k*2.4;
          const reach=.037+.029*(.5+.5*Math.sin(i*4+j*7+k));
          const x=Math.cos(a)*reach, z=Math.sin(a)*reach;
          const tip=[p[0]+x,p[1]-.051,p[2]+z];
          const left=[p[0]+x*.56-z*.39,p[1]-.024,p[2]+z*.56+x*.39];
          const right=[p[0]+x*.56+z*.39,p[1]-.031,p[2]+z*.56-x*.39];
          const fold=[p[0]+x*.59,p[1]-.021,p[2]+z*.59];
          const tone=.53+.075*((i+j+k)%5);
          triangle(p,left,fold,tone);
          triangle(left,tip,fold,tone);
          triangle(p,fold,right,tone-.1);
          triangle(right,fold,tip,tone-.1);
        }
      }
    }
  });
  return {tree,vine};
}

// Amber stonework shares the same normalized bounds as the city kit.
// Rings start at the front and wind towards +X. Keep the chiselled planes
// flat shaded so the nose, eyelids and broken crown survive backlighting.
function amberStonework(T) {
  function carve(rows) {
    const vertices=[];
    const face=(a,b,c)=>vertices.push(...a,...b,...c);
    for(let i=0;i<rows[0].length;i++){
      const j=(i+1)%rows[0].length;
      for(let k=1;k<rows.length;k++){
        const a=rows[k-1], b=rows[k];
        face(a[i],a[j],b[i]);
        face(b[i],a[j],b[j]);
      }
      const base=rows[0], cap=rows.at(-1);
      face([0,base[0][1],0],base[j],base[i]);
      face([0,.394,0],cap[i],cap[j]);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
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
      const lid=y===3||y===5 ? 2*Math.abs(x)/w : 0;
      return [x/100,(y+lid-loss*(15+5*Math.sin(i*7)))/100,z/100];
    });
  }));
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
  // Concentrate the existing grid around the flight path.
  const sand=new T.PlaneGeometry(1,1,96,18).rotateX(-Math.PI/2);
  const grid=sand.attributes.position;
  for(let i=0;i<grid.count;i++){
    const x=grid.getX(i);
    grid.setX(i,x*(.42+2.32*x*x));
  }
  const cube = new T.BoxGeometry(1, 1, 1);
  return {
    ...amberStonework(T),
    ...reclaimedGrowth(T),
    box: cube, light: cube, fitting: cube,
    relay: loft([[0,.86],[.5,.66],[.69,.46],[.78,.46],[.84,.69],[.98,.82],[1,.9]],false,true),
    sand,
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
      float bands=texture2D(grain,uv*vec2(.003,.00017)).g;
      float sediment=smoothstep(-.38,.34,mottling+.5*stain);
      vec3 normal=normalize(n+.086*vec3(grit,warp.y,stain));
      float edgeLight=max(0.,dot(normal,normalize(vec3(.83,.48,-.21))));
      float bounce=.19+.28*max(0.,normal.y)+.19*max(0.,normal.x);
      float light=(bounce+.58*edgeLight+.29*max(0.,dot(normal,amberSun)))*(.46+.54*visibility);
      float value=clamp(tint.r,.16,.85);
      vec3 stone=mix(vec3(.275,.147,.096),vec3(.73,.491,.306),value);
      float patina=.81+.23*bands+.23*grit+.26*sediment;
      #ifdef VOTIVE
        // Deeply cut sockets and the underside of the lower lip receive
        // little skylight. Project these recesses in the carving's frame.
        vec2 q=vec2(abs(p.x),p.y);
        float front=smoothstep(.12,.31,p.z);
        float eye=length((q-vec2(.198,.056))*vec2(6.6,18.));
        float seams=exp(-abs(q.y+.25)*142.-q.x*6.);
        float nasal=exp(-abs(q.y+.148)*95.-q.x*12.);
        float joint=abs(q.x-.318-.044*q.y+.003*warp.x);
        float kerf=(1.-smoothstep(.002,.009,joint))*smoothstep(-.31,.04,q.y);
        patina*=1.-front*(.76*exp(-eye*eye)+.71*seams+.67*nasal+.62*kerf);
        // Warm skylight grazes the temple facing the open basin.
        light+=.42*max(0.,dot(normal,normalize(vec3(-.92,.51,.07))));
        float pitting=texture2D(grain,plane*.0065).b;
        patina*=.87+.26*pitting;
        stone=mix(stone,vec3(.88,.645,.439),.43);
      #else
        float joints=min(abs(fract(uv.x/12.+.5)-.5),abs(fract(uv.y/7.+.5)-.5));
        patina*=.76+.24*smoothstep(.002,.018,joints);
        float rim=min(.5-abs(p.y),.5-min(abs(p.x),abs(p.z)));
        patina+=.28*(1.-smoothstep(.002,.02,rim))*sediment;
        if(extent.y<1. && tint.r>.71)stone=vec3(.97,.74,.42);
      #endif
      vec3 color=stone*light*patina*(1.-.61*crack);
      float sand=clamp((normal.y-.56)*1.7+.35*sediment,0.,1.);
      float foot=1.-smoothstep(-163.,-83.,world.y+33.*warp.x);
      color=mix(color,vec3(.61,.307,.124)*(.6+.46*visibility),.47*max(sand,foot));
      return color;
    }
    vec3 reclaimedConcrete(vec3 n, vec3 eye, vec2 uv, float shade, float detail) {
      vec2 patina=texture2D(grain,uv*vec2(.0012,.00049)).rg;
      float streak=texture2D(grain,uv*vec2(.011,.00017)).g;
      float erosion=texture2D(grain,uv*vec2(.009,.006)).r;
      vec2 joint=abs(fract(uv/vec2(11.,7.)+.5)-.5);
      float gap=1.-smoothstep(.008,.046,min(joint.x,joint.y));
      float edge=1.-smoothstep(0.,14.,extent.y*.5-panel.y);
      float moss=smoothstep(.48,.77,patina.x*.59+erosion*.31+streak*.16+
        .21*max(0.,n.y)+.19*edge);
      // Water follows the vertical face below the roof and formwork joints.
      float vertical=1.-smoothstep(.2,.75,n.y);
      float runoff=texture2D(grain,uv*vec2(.017,.00028)).b;
      float wetTrace=smoothstep(.49,.79,runoff*.68+streak*.32)*
        vertical*(.34+.66*exp(-max(0.,extent.y*.5-panel.y)*.043));
      float chipped=smoothstep(.56,.81,erosion*.72+patina.x*.28)*gap;
      moss=max(moss,smoothstep(.44,.72,patina.x*.7+erosion*.3)*gap*(.31+.36*edge));
      vec3 stone=tint*(.42+.32*patina.y+.15*streak+.16*erosion+.085*chipped);
      stone*=1.-.37*wetTrace;
      stone=mix(stone,vec3(.177,.226,.122)*(.7+.6*erosion),moss*.82);
      float sky=.42+.42*max(0.,n.y)+.21*max(0.,dot(n,normalize(vec3(-.7,.58,.31))));
      float gloss=pow(max(0.,1.-abs(dot(n,eye))),4.)*(1.-moss)*max(0.,n.y);
      return stone*sky*(.52+.48*shade)*(1.-.34*gap*detail)+vec3(.115,.147,.159)*gloss;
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
      if(green>=1.)return reclaimedConcrete(n,eye,uv,visibility,detail);
      if(amber>=1.)return ruin(n,uv,visibility,grit,stain,mottling);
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
      if(amber>0.)cityColor=mix(cityColor,ruin(n,uv,visibility,grit,stain,mottling),amber);
      if(green>0.)cityColor=mix(cityColor,reclaimedConcrete(n,eye,uv,visibility,detail),green);
      return cityColor;
    }`;
  function material(emissive, carved=false) {
    const glow = `
      vec3 fixture() {
        if(tint.g<.44) return vec3(1.42,.16,.04)*beacon(world);
        return tint*1.47;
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
        float dunes=sin(cycle*47.-xy.x*.012+1.4*broad);
        float crest=sin(cycle*91.+xy.x*.024+1.3*dunes+.77*sin(cycle*13.));
        float rise=smoothstep(360.,1250.,dustFront-xy.y-origin);
        // One anchor per slab in the unused instance colour. Let drifts die
        // inside the slab, including on the rows bordering the join.
        vec2 delta=vec2(xy.x-instanceColor.x,localZ*480.+instanceColor.y-240.);
        delta.x-=delta.y*.41;
        buildUp=instanceColor.z*exp(-dot(delta*vec2(.006,.008),delta*vec2(.006,.008)))
            *(1.-smoothstep(.26,.45,abs(localZ)));
        float ridge=9.*crest-4.*crest*crest+6.*sin(cycle*15.+xy.x*.013);
        float height=-165.+39.*broad+25.*dunes+ridge+buildUp*63.;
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
        vec2 coords=vec2(pos.x+180.*sin(pos.z*(6.28318530718/30720.)),pos.z);
        float seams=texture2D(grain,coords*vec2(.0012,1./3840.)).r;
        float grit=texture2D(grain,coords*vec2(.013,1./480.)).g;
        float wave=coords.y*(4096.*6.28318530718/30720.)-coords.x*.37+7.*seams;
        float ripple=sin(wave+.62*sin(wave));
        float contour=1.+.056*ripple*(1.-smoothstep(.42,2.5,fwidth(wave)));
        float drift=texture2D(grain,coords/vec2(7680.,1920.)+vec2(-clock*.0018,.018)).r;
        float sun=max(.0,dot(normal,normalize(vec3(.58,.29,-.73))));
        float occlusion=visibleSky(ground+vec3(0.,3.,0.));
        vec3 color=mix(vec3(.248,.102,.05),vec3(.82,.451,.195),sun*.82+seams*.16);
        color*=contour*(.84+.24*grit+.13*drift)*(.66+.34*occlusion);
        float scour=smoothstep(.49,.88,drift+.15*lee);
        color=mix(color,vec3(.76,.397,.172),.24*scour);
        vec3 delta=ground-cameraPosition;
        float d=length(delta);
        color=aerial(color,delta/d,d);
        gl_FragColor=vec4(graded(color,gl_FragCoord.xy/viewport.xy),1.);
      }`
  });
  sand.onBeforeRender=bindShadow;
  const foliage = new T.ShaderMaterial({
    uniforms, side:T.DoubleSide,
    vertexShader: 'attribute float growth; varying float plant;\n'+vertexShader.replace('void main() {','void main() { plant=growth;'),
    fragmentShader: atmosphere + varyings + `
      varying float plant;
      void main(){
        vec3 sight=world-cameraPosition;
        float d=length(sight);
        vec3 n=normalize(surface);
        float sun=max(0.,dot(n,normalize(vec3(-.46,.8,.38))));
        float fleck=texture2D(grain,panel.xz*.055+panel.y*.023).r;
        float shade=texture2D(grain,panel.xz*.016+panel.y*.038).g;
        vec3 wood=vec3(.14,.137,.114);
        vec3 leaves=tint*(.38+.53*plant+.33*fleck+.19*shade);
        vec3 color=mix(wood,leaves,step(.25,plant))*(.55+.45*sun);
        gl_FragColor=vec4(graded(aerial(color,sight/d,d),gl_FragCoord.xy/viewport.xy),1.);
      }`
  });
  return { carving: material(false,true), concrete: material(false), lights: material(true), sand, foliage };
}
