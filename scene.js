/* Local 3D flight view. One world unit is one metre. */
function createScene(canvas) {
  const T = THREE;
  const renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:false});
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(47, 2, 3, 38000);
  const ocean = new T.Color(0x97c9d9);
  scene.background = ocean;
  scene.fog = new T.FogExp2(0xbcd3db, .00014);
  const daylight = new T.HemisphereLight(0xfff6e9,0x839ec8,1.47);
  const sun = new T.DirectionalLight(0xffe3b8,2.65);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-52,right:52,top:52,bottom:-52,near:1,far:590});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias=-.00012;
  sun.shadow.normalBias=.11;
  sun.shadow.radius=2.4;
  scene.add(daylight,sun,sun.target);
  const sunVector=new T.Vector3(-.98,1,-.68);

  let seed=78032;
  function random() {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  const pick = array=>array[Math.floor(random()*array.length)];
  const clamp = T.MathUtils.clamp;
  const mesh = (parent,geometry,material,x=0,y=0,z=0)=>{
    const item=new T.Mesh(geometry,material);
    item.position.set(x,y,z);
    parent.add(item);
    return item;
  };
  const mat=(color,flatShading=true)=>new T.MeshStandardMaterial({color,flatShading,roughness:.8});
  const cube=new T.BoxGeometry(1,1,1);
  const stone=new T.DodecahedronGeometry(1);
  const cone=new T.ConeGeometry(1,1,7);
  const batches = new Map();
  const dummy=new T.Object3D();
  function prop(geometry,color,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
    if (!batches.has(geometry)) batches.set(geometry,[]);
    dummy.position.set(x,y,z);
    dummy.scale.set(w,h,d);
    dummy.rotation.set(rx,ry,rz);
    dummy.updateMatrix();
    batches.get(geometry).push([dummy.matrix.clone(),new T.Color(color)]);
  }
  function box(...args){prop(cube,...args)}
  function finishScenery(){
    const material=mat(0xffffff);
    for(const [geometry,parts] of batches) {
      const batch=new T.InstancedMesh(geometry,material,parts.length);
      parts.forEach(([matrix,tint],i)=>{
        batch.setMatrixAt(i,matrix);
        batch.setColorAt(i,tint);
      });
      scene.add(batch);
    }
    batches.clear();
  }

  const noise = `
    float hash(vec2 p) {
      vec3 p3=fract(vec3(p.xyx)*.1031);
      p3+=dot(p3,p3.yzx+33.33);
      return fract((p3.x+p3.y)*p3.z);
    }
    float noise(vec2 p) {
      vec2 a=floor(p), b=fract(p);
      b=b*b*(3.-2.*b);
      return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),
                 mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
    }
    float fbm(vec2 p){
      return .53*noise(p)+.27*noise(2.14*p+8.)+.135*noise(p*4.27)+.065*noise(p*8.9);
    }
  `;
  const clock={value:0};
  // One seamless noise field for sky, cloud shadows, terrain and wave detail.
  // Generate once so the cloud layers only need a few texture reads per step.
  const N=512,field=new Uint8Array(N*N*4);
  let weatherSeed=351;
  for(let octave=0;octave<7;octave++){
    const n=4<<octave,mask=n-1;
    const grid=Float32Array.from({length:n*n},()=>((weatherSeed=Math.imul(weatherSeed,16807)>>>0)/4294967296));
    const ease=f=>f*f*(3-2*f);
    for(let y=0;y<N;y++){
      const v=y*n/N,j=Math.floor(v),b=ease(v-j);
      for(let x=0;x<N;x++){
        const u=x*n/N,i=Math.floor(u),a=ease(u-i),k=(x+y*N)*4;
        const h=(1-b)*((1-a)*grid[j*n+i]+a*grid[j*n+((i+1)&mask)])+
          b*((1-a)*grid[((j+1)&mask)*n+i]+a*grid[((j+1)&mask)*n+((i+1)&mask)]);
        field[k]+=Math.floor(h*[94,61,40,26,16,10,7][octave]);
        if(octave===2)field[k+1]=h*255;
        if(octave===4)field[k+2]=h*255;
        field[k+3]=255;
      }
    }
  }
  const weather=new T.DataTexture(field,N,N,T.RGBAFormat);
  weather.wrapS=weather.wrapT=T.RepeatWrapping;
  weather.magFilter=weather.minFilter=T.LinearFilter;
  weather.needsUpdate=true;
  const uniforms={bolt:{value:new T.Vector3()},icing:{value:0},nightfall:{value:0},cover:{value:0},rainfall:{value:0},aircraft:{value:new T.Vector3()},beam:{value:0},t:clock,weather:{value:weather}};
  const atmosphere=`
    uniform sampler2D weather;
    uniform float t,nightfall,cover,rainfall,beam;
    uniform vec3 aircraft,bolt;
    vec3 airColor(){
      return mix(mix(vec3(.745,.835,.88),vec3(.445,.515,.588),cover),vec3(.122,.174,.288),nightfall);
    }
    float obscured(float d){return 1.-exp(-d*(.00012+cover*.00019+rainfall*.00014));}
    const vec3 lightDir=vec3(-.98,1.,-.68);
    vec2 windUV(vec2 p){return (p+vec2(t*9.,-t*3.))/8600.;}
    float cloudCover(vec2 p){
      vec2 uv=windUV(p+lightDir.xz*1230.);
      return smoothstep(.454,.64,texture2D(weather,uv).r*.82+texture2D(weather,uv*2.73).r*.18);
    }
    vec3 shadeCloud(vec3 color,vec2 p){
      return color*vec3(1.+.52*bolt.z,1.+.65*bolt.z,1.+.88*bolt.z)*mix(vec3(1.04,1.02,.99),vec3(.72,.8,.89),cloudCover(p));
    }
  `;
  const sky=mesh(scene,new T.SphereGeometry(32200,48,28),new T.ShaderMaterial({
    side:T.DoubleSide,depthWrite:false,uniforms,
    vertexShader:`varying vec3 direction;
      void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 direction;
      ${atmosphere}
      float boltPath(float y,float seed){
        vec2 p=vec2(seed+.75,y);
        return .079*(texture2D(weather,p*1.57).r-.5)
              +.023*(texture2D(weather,p*6.88).r-.5)
              +.012*(texture2D(weather,p*20.).r-.5)+.18*y;
      }
      vec3 lightning(float theta,float h){
        float x=theta-bolt.x;
        float d=abs(x-boltPath(h,bolt.y));
        float forks=0.;
        for(int i=0;i<3;i++){
          float j=float(i),base=.082+j*.054,run=base-h;
          float f=boltPath(base,bolt.y)+run*(i==1?1.16:-.8)
            +boltPath(h,bolt.y+3.+j)-boltPath(base,bolt.y+3.+j);
          float branch=exp(-abs(x-f)*1300.)*step(0.,run)*(1.-smoothstep(.02,.088,run));
          forks=max(forks,branch);
        }
        float core=(1.-smoothstep(.0004,.0022,d))*1.55+.85*forks+.65*exp(-d*118.);
        float glow=exp(-abs(x)*7.)*(.31+.53*smoothstep(.04,.23,h));
        return bolt.z*(vec3(.96,.975,1.)*core*smoothstep(.003,.04,h)+vec3(.56,.71,1.)*glow);
      }
      float vapor(vec2 uv,float v){
        vec3 base=texture2D(weather,uv).rgb;
        float detail=texture2D(weather,uv*2.73+v*.021).r;
        float curl=texture2D(weather,uv*7.+base.gb*.026-v*.052).r;
        float f=.79*base.r+.135*detail+.075*curl;
        return smoothstep(.493,.605,f-.105*pow(abs(v-.42)*1.86,2.));
      }
      // Two distant cumulus banks, shaded on the side facing the sun.
      float bank(vec2 uv){
        float lobes=texture2D(weather,uv*vec2(1.,.8)).r;
        float edge=texture2D(weather,uv*4.3).r;
        float rim=texture2D(weather,uv*11.4).r;
        return .76*lobes+.17*edge+.07*rim-.095*pow(abs(uv.y-.32)*5.,2.);
      }
      vec3 cumulus(vec3 c,float angle,float h,float layer,float glow){
        vec2 uv=vec2(angle*.48+layer*.37+cameraPosition.z*.000024-t*.00039,
          (h-.102-.045*layer+cameraPosition.y*.000081)*1.48+.32);
        float f=bank(uv);
        float alpha=smoothstep(.476,.519,f)*smoothstep(.165,.26,uv.y);
        float rim=bank(uv+vec2(-.013,.02));
        float lit=clamp(.61+(uv.y-.31)*3.+(f-rim)*3.-(rim-.47)*1.55,0.,1.);
        vec3 cloud=mix(vec3(.58,.675,.791),vec3(1.05,1.026,.965),lit);
        cloud+=vec3(.06,.04,.02)*glow;
        return mix(c,cloud,alpha*(.73+.18*layer));
      }
      void main(){
        vec3 d=normalize(direction);
        float h=max(0.,d.y);
        float glow=max(0.,dot(d,normalize(lightDir)));
        vec3 haze=vec3(.874,.918,.943)+vec3(.146,.071,-.036)*pow(glow,4.);
        vec3 c=mix(haze,vec3(.105,.445,.769),1.-exp(-7.95*h));
        c+=vec3(.18,.12,.056)*pow(glow,7.);
        if(h>.012){
          vec2 high=windUV(cameraPosition.xz+d.xz*1800./(h+.17));
          c=mix(c,vec3(.99,.968,.96),.15*smoothstep(.42,.69,texture2D(weather,high*vec2(.45,.83)).r));
          float angle=atan(d.x,-d.z);
          c=cumulus(c,angle,h,0.,glow);
          c=cumulus(c,angle,h,1.,glow);
          vec4 acc=vec4(0.);
          for(int i=0;i<10;i++){
            float v=(float(i)+.45)*.10;
            float range=(865.+v*485.-cameraPosition.y)/(h+.072);
            vec2 uv=windUV(cameraPosition.xz+range*d.xz*vec2(.83,.58));
            float rho=vapor(uv,v);
            if(rho>.003){
              float sun=vapor(uv+lightDir.xz*.023,v+.22);
              float gleam=clamp(.14+.73*v+.68*(1.-sun)-.15*rho,0.,1.);
              vec3 cloud=mix(vec3(.58,.675,.793),vec3(1.,.992,.952),gleam);
              cloud+=vec3(.18,.13,.07)*pow(glow,7.)*(1.-sun);
              cloud=mix(cloud,haze,smoothstep(2000.,22500.,range)*.78);
              float a=(1.-acc.a)*rho*.79;
              acc+=vec4(cloud*a,a);
              if(acc.a>.985)break;
            }
          }
          c=mix(c,c*(1.-acc.a)+acc.rgb,smoothstep(.087,.217,h));
        }
        // Moonlight, stars and distant storm banks are evaluated in view direction.
        float stormNoise=texture2D(weather,windUV(cameraPosition.xz+d.xz*4200.)+vec2(d.x,h)*.84).r;
        vec3 storm=mix(vec3(.29,.335,.408),vec3(.71,.757,.793),stormNoise);
        storm+=.15*exp(-h*10.)-.18*rainfall;
        float veil=clamp(cover*(.79+.47*stormNoise),0.,1.);
        vec3 day=mix(c,storm,veil);
        float blue=clamp((c.b-c.r)*2.6,0.,1.);
        vec3 dark=mix(vec3(.13,.185,.32),vec3(.01,.026,.104),smoothstep(.0,.22,h));
        dark+=vec3(.086,.082,.095)*(1.-blue)*smoothstep(.01,.19,h);
        float theta=atan(d.x,-d.z);
        vec2 stars=vec2(theta,d.y)*188.;
        vec2 id=floor(stars);
        float seed=fract(sin(dot(id,vec2(41.33,59.24)))*15973.118);
        float star=(1.-smoothstep(.025,.24,length(fract(stars)-.5)))*step(.941,seed);
        dark+=vec3(.86,.92,1.)*star*blue*smoothstep(.025,.16,h);
        vec3 moon=normalize(vec3(.495,.218,-1.));
        float radius=length(d-moon);
        float disk=1.-smoothstep(.017,.0185,radius);
        dark+=vec3(.27,.36,.52)*exp(-radius*13.);
        dark=mix(dark,vec3(.96,.979,1.),disk*(.93+.07*stormNoise));
        dark=mix(dark,vec3(.045,.068,.129)+stormNoise*.089,veil);
        vec3 skyColor=mix(day,dark,nightfall);
        if(bolt.z>.004)skyColor+=lightning(theta,h);
        gl_FragColor=vec4(skyColor,1.);

      }`
  }));
  sky.renderOrder=3;
  const water = mesh(scene,new T.PlaneGeometry(48000,58000),new T.ShaderMaterial({
    uniforms,
    vertexShader:`varying vec3 pos;
      void main(){pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
    fragmentShader:`varying vec3 pos;
      ${atmosphere}
      ${noise}
      void main(){
        vec3 eye=pos-cameraPosition;
        float dist=length(eye);
        vec2 p=pos.xz*.12;
        float patchiness=fbm(p*.012+2.);
        vec3 color=mix(vec3(.015,.157,.29),vec3(.08,.59,.63),patchiness*.94);
        vec2 q=p*vec2(.25,1.23);
        float small=noise(q+vec2(t*.48,t*.67));
        float swell=noise(p*vec2(.065,.45)+vec2(.7,t*.48));
        float ripples=noise(pos.xz*vec2(.68,2.1)+t*.76);
        color+=(swell-.5)*.075+(small-.5)*.09+(ripples-.5)*.042;
        color+=.2*vec3(.89,.96,.98)*smoothstep(.68,.84,ripples)*smoothstep(.49,.69,small);
        float sparkle=smoothstep(.73,.93,small*.67+swell*.33);
        float shine=exp(-pow(abs(eye.x/dist+.42)*5.,2.));
        color+=vec3(.98,.935,.77)*(sparkle*(.25+shine*.85)+shine*(.074+.24*swell*swell));
        color=shadeCloud(color,pos.xz);
        color=mix(color,color*vec3(.49,.59,.71),cover);
        float moonTrail=exp(-pow(abs(eye.x/dist-.435)*8.,2.));
        vec3 sea=vec3(.012,.036,.085)+color*vec3(.11,.18,.26);
        sea+=vec3(.39,.58,.83)*moonTrail*(.075+.9*sparkle+.1*small)*(1.-cover*.92);
        sea+=vec3(.09,.135,.19)*smoothstep(.83,.97,swell);
        color=mix(color,sea,nightfall);
        float glint=exp(-abs(atan(eye.x,-eye.z)-bolt.x)*13.);
        color+=vec3(.44,.63,1.)*bolt.z*glint*(.1+sparkle+small*.23);
        color=mix(color,airColor(),obscured(dist)*smoothstep(130.,3450.,dist));
        gl_FragColor=vec4(color,1.);
      }`
  }),0,0,-400);
  water.rotation.x=-Math.PI/2;

  // Triangulated headlands, tidelines and distant ridges.
  const vertices=[],colors=[];
  function triangle(a,b,c,tint,variation=.11) {
    const col=new T.Color(tint).multiplyScalar(1+(random()-.5)*variation);
    vertices.push(...a,...b,...c);
    for(let i=0;i<3;i++) colors.push(col.r,col.g,col.b);
  }
  function strip(ring,next,color,variation){
    for(let i=0;i<ring.length;i++){
      const j=(i+1)%ring.length;
      triangle(ring[i],ring[j],next[i],color,variation);
      triangle(next[i],ring[j],next[j],color,variation);
    }
  }
  const footprints=[];
  function pine(x,y,z,h) {
    const radius=h*(.2+random()*.12);
    if(y>13)footprints.push([x+h*.43,Math.round(y)+.21,z+h*.29,h*1.43,h*.49]);
    box(0x594733,x,y+h*.2,z,.08*h,.42*h,.08*h);
    const green=pick([0x285c46,0x205343,0x35684c,0x42754b,0x285951]);
    prop(cone,green,x,y+h*.5,z,radius,h*.68,radius,0,random()*3);
    prop(cone,green,x,y+h*.78,z,radius*.75,h*.56,radius*.75,0,random()*3);
  }
  function island(x,z,rx,rz,height,trees=60,flat=false) {
    const n=148;
    const border=Array.from({length:n},(_,i)=>{
      const a=i/n*Math.PI*2;
      const r=1+.056*Math.sin(a*5+z)+random()*.035+.056*Math.sin(a*3+1)+.042*Math.sin(a*11+x);
      return [Math.cos(a)*rx*r,Math.sin(a)*rz*r,random()];
    });
    const ring=(r,h,rough=0)=>border.map(([dx,dz,k])=>[x+dx*r,h+rough*k,z+dz*r]);
    let prev=ring(1.11,-.09);
    function layer(r,h,rough,tint,variation){
      const next=ring(r,h,rough);
      if(r>.82&&r<1.03)for(let i=0;i<n;i++){
        const a=i*2*Math.PI/n;
        const delta=.038*Math.sin(a*6+z)+.023*Math.sin(a*3-x);
        next[i][0]+=rx*delta*Math.cos(a)*(r-.82)*5;
        next[i][2]+=rz*delta*Math.sin(a)*(r-.82)*5;
      }
      strip(prev,next,tint,variation);
      prev=next;
    }
    layer(1.048,.07,0,0x479fa1,.09);
    layer(1.013,.19,.26,0xc5f4dd,.12);
    layer(1,.63,.36,0xefd39c,.12);
    layer(.963,height*.09,.7,0xe8cb96);
    layer(.925,height*.30,height*.28,0x807362,.42);
    layer(.885,height*.61,height*.29,0x776e62,.37);
    layer(.84,height*.85,height*.14,0x939470,.47);
    layer(.815,height,0,0x829454,.27);
    layer(.62,height,.12,0x688751,.26);
    layer(.38,height,0,0x4b7749,.14);
    if(!flat){
      layer(.24,height*1.13,height*.049,0x517348,.10);
      layer(.12,height*1.22,height*.036,0x527246,.10);
    }
    layer(0,height*(flat?1:1.26),0,0x527246,.085);
    for(let i=0;i<trees;i++){
      const a=random()*Math.PI*2,r=.39+random()*.38;
      const px=x+Math.cos(a)*rx*r,pz=z+Math.sin(a)*rz*r;
      if(flat && Math.abs(px-x)<rx*.50 && Math.abs(pz-z)<rz*.48)continue;
      pine(px,height-.13,pz,8+random()*13);
      if(i%2===0)for(let j=0;j<5;j++)
        pine(px+random()*22-11,height-.6,pz+random()*24-12,6+random()*11);
    }
    for(let i=0;i<n;i++){
      const [dx,dz]=border[i],r=.99+random()*.085;
      const size=1.1+random()*3.3;
      prop(stone,pick([0x857c70,0xb59b80,0x697376]),x+dx*r,0,z+dz*r,size,size*(.5+random()),size*.88,random(),random(),random());
    }
  }
  // Continuous ridged height fields replace the repeated cone peaks.
  function terrainNoise(x,z){
    const u=Math.floor(x),v=Math.floor(z);
    const sample=(a,b)=>field[4*((a&511)+512*(b&511))]/255;
    const mix=(a,b,f)=>a+(b-a)*f;
    return mix(mix(sample(u,v),sample(u+1,v),x-u),mix(sample(u,v+1),sample(u+1,v+1),x-u),z-v);
  }
  function range(side,end=false){
    let last;
    for(let i=0;i<=72;i++){
      const row=[];
      for(let j=0;j<=258;j++){
        const along=11000-126*j;
        const margin=(terrainNoise(87+j*1.32,40+side*34)-.5)*2150;
        const across=i*111;
        const x=end?along:side*(2550+margin+across);
        const z=end?-19100+margin-across:along;
        let ridges=0;
        for(let o=1;o<=16;o*=2){
          const f=terrainNoise(151+x*o*.006,z*o*.007+162);
          ridges+=(.46-Math.abs(f-.47))*Math.pow(o,-.88);
        }
        const valley=terrainNoise(58+along*.009,side*92+across*.006);
        const h=(ridges-.49)*(.16+.84*Math.min(1,i/50))*3220+across*.047+(valley-.48)*2100;
        const height=i===0?-12:Math.max(3,h*Math.min(1,i/17));
        row.push([x,height,z]);
        if(i&&j){
          triangle(last[j-1],row[j-1],row[j],0x49634f,.02);
          triangle(row[j],last[j],last[j-1],0x49634f,.02);
        }
      }
      last=row;
    }
  }
  range(-1);range(1);range(1,true);
  for(let i=0;i<14;i++){
    const side=i%2?1:-1,z=7800-i*1460;
    island(side*((z>3850||z<-9400?2070:1630)+random()*540),z,640+random()*480,1150+random()*560,34+random()*100,180);
  }
  island(930,2850,560,900,37,135,true);
  island(-1270,1350,770,930,52,115,true);
  island(1070,-530,610,820,48,115,true);
  island(-1360,-2420,765,1210,58,110,true);
  island(1180,-4580,713,1010,31,170,true);
  island(-810,-6300,520,870,24,85,true);
  island(-1280,-8670,635,1020,35,65,true);
  island(-514,-8060,204,235,16,34,true);
  island(520,-2340,155,240,12,65);
  island(-640,-250,235,325,18,80);
  island(420,1150,117,145,9,45);
  island(-634,3470,273,328,24,105);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  // Slope and elevation choose the rock, meadow, forest and high snow cover.
  const terrain=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,vertexColors:true,
    vertexShader:`varying vec3 loc,base;
      void main(){loc=position;base=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 loc,base;
      ${atmosphere}
      void main(){
        vec3 normal=normalize(cross(dFdx(loc),dFdy(loc)));
        if(normal.y<0.)normal=-normal;
        vec2 p=loc.xz;
        float dist=length(loc-cameraPosition);
        vec3 broad=texture2D(weather,p*.00047).rgb;
        vec2 uv=(p+vec2(.53,1.)*loc.y)*.004;
        vec3 grit=texture2D(weather,uv).rgb;
        float rough=texture2D(weather,uv*3.).r;
        vec3 scrub=texture2D(weather,uv*1.73).rgb;
        float outcrop=1.-smoothstep(.49,.81,normal.y+.23*(grit.r-.5));
        vec3 rock=mix(vec3(.244,.25,.27),vec3(.645,.57,.486),grit.r);
        rock+=.095*(grit.g-.5)+.029*sin(loc.y*.55+grit.r*11.);
        vec3 forest=mix(vec3(.063,.224,.188),vec3(.368,.478,.246),smoothstep(.27,.68,broad.r));
        forest*=.81+.38*grit.g;
        vec3 c=pow(base,vec3(.4545));
        if(loc.y>145.||abs(loc.x)>2450.||loc.z< -16000.){
          c=mix(forest,rock,outcrop);
          float snow=smoothstep(1080.,1390.,loc.y+340.*(grit.r-.5)+480.*(normal.y-.69));
          c=mix(c,vec3(.96,.98,1.),snow);
        }else if(loc.y>1.){
          float patches=smoothstep(.39,.61,.68*broad.r+.25*grit.r+.07*scrub.g);
          c=mix(c,forest*(.61+.42*scrub.b),(.18+.67*patches)*smoothstep(.04,.19,c.g-c.b));
          c=mix(c,rock,.86*outcrop);
        }
        c*=1.+.35*(broad.r-.48)+.21*(grit.r-.5)+.19*(rough-.48);
        float sun=max(0.,dot(normal,normalize(lightDir)));
        c*=vec3(.47,.58,.71)+vec3(.77,.67,.49)*sun;
        c=shadeCloud(c,p);
        float fog=1.-exp(-dist*(.000112+.000027*exp(-loc.y*.003)));
        c*=mix(vec3(1.)-cover*vec3(.4,.32,.23),vec3(.116,.185,.283),nightfall);
        c=mix(c,airColor(),max(fog,obscured(dist)));
        gl_FragColor=vec4(c,1.);
      }`
  });
  mesh(scene,geo,terrain);
  function lighthouse(x,y,z,s=1){
    const tower=new T.Group();
    scene.add(tower);
    tower.position.set(x,y,z);
    tower.scale.setScalar(s);
    function level(r1,r2,h,base,tint){
      return mesh(tower,new T.CylinderGeometry(r2,r1,h,20),mat(tint),0,base+h/2,0);
    }
    const red=0xd03b27,white=0xfff6dc,iron=0x2b3941;
    level(5.7,5.35,1.4,0,0xa59882);
    for(let i=0;i<5;i++) level(4.7-i*.38,4.32-i*.38,5.4,i*5.4+1.4,i%2?red:white);
    level(3.25,4.25,1,28.4,iron);
    level(4.35,4.35,.5,29.4,iron);
    level(2.6,2.6,3.9,29.9,0xffe097).material.emissive.setHex(0xffc460);
    level(3.8,.38,2.6,33.8,red);
    level(.14,.14,2.3,36,iron);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      for(const [radius,h] of [[4.05,1.5],[2.65,4]]){
        mesh(tower,new T.CylinderGeometry(.11,.11,h,5),mat(iron),Math.cos(a)*radius,29.8+h/2,Math.sin(a)*radius);
      }
    }
    mesh(tower,new T.TorusGeometry(4.05,.11,6,32),mat(iron),0,31.3,0).rotation.x=Math.PI/2;
    for(let i=0;i<4;i++) {
      const window=mesh(tower,cube,mat(iron),-1.7+i*.14,5.7+6*i,3.97-.39*i);
      window.scale.set(1.1,1.8,.55);
    }
  }
  const windows=[];
  function cottage(x,y,z,size){
    windows.push([x+3.2*size,y+2.2*size,z+3.6*size,0xffce7a]);
    footprints.push([x+size*3,y+.22,z+size*2,19*size,12*size]);
    box(0xffe8bd,x,y+2*size,z,11*size,4*size,7*size);
    for(let side of [-1,1]){
      box(0xbc5334,x,y+4.7*size,z+side*2*size,12*size,.5*size,4.8*size,side*.42);
      box(0x345168,x+side*3.2*size,y+2.1*size,z+3.51*size,1.7*size,1.7*size,.1);
    }
    box(0x764537,x,y+1.5*size,z+3.52*size,1.7*size,3*size,.1);
    box(0xb88460,x+3*size,y+5*size,z,1.1*size,4*size,1.1*size);
  }
  lighthouse(590,37,2890,1.24);
  lighthouse(705,48,-555,1.45);
  lighthouse(-408,16,-8028,1.17);
  lighthouse(-546,24,-6320,.92);
  // Coastal villages follow the flat part of each headland.
  function village(x,y,z,w,d,cols,rows){
    const h=22, pitch=34;
    for(let i=0;i<cols;i++){
      const px=x+i*pitch-w/2;
      box(0x697276,px-10,y+.32,z,4,.3,d);
      for(let j=0;j<rows;j++){
        const pz=z+j*h-d/2+11;
        if(j%2===0)windows.push([px-10,y+5,pz,0xffb55e]);
        if(i===0&&j%3===0)box(0x717b74,x,y+.27,pz-10,w+16,.29,4);
        if(random()<.17){pine(px,y,pz,8+random()*9);continue;}
        if(j%4===2&&random()<.45){
          const height=10+random()*31;
          for(let l=4;l<height;l+=5)windows.push([px,y+l,pz+7,l%3?0xffda91:0xb5e7ff]);
          footprints.push([px+height*.44,y+.21,pz+height*.33,height+24,22]);
          box(0xefe2c8,px,y+height/2,pz,16,height,13);
          for(let a=4;a<height;a+=4)box(0x527082,px,y+a,pz,16.2,1.45,13.2);
        }else cottage(px,y,pz,.85+random()*.64);
      }
    }
  }
  village(925,37,2820,339,330,10,15);
  village(-1235,52,1350,407,374,12,17);
  village(1050,48,-530,270,308,8,14);
  village(-1310,58,-2450,441,484,13,22);
  village(1150,31,-4560,374,330,11,15);
  village(-800,24,-6310,236,198,7,9);
  village(-1260,35,-8650,340,352,10,16);
  // Harbor entrance, navigation beacons and a timber pier.
  box(0x788486,754,2,-4530,444,6,706);
  box(0x656965,498,1,-4350,205,4,14);
  box(0x656965,401,1,-4515,14,4,330);
  for(let k=0;k<7;k++){
    const z=-4270-k*79;
    box(0xa79372,474,1.9,z,132,1.1,6);
    for(let j=0;j<9;j++)box(0x594733,415+j*14,.5,z,1.7,4,1.7);
    for(let j=0;j<8;j++)box(pick([0x3c526a,0xb14a34,0xd2a75a,0x448883]),560+j*12,7,z,10,4,5);
    for(const side of [-1,1])box(0xcd693d,546,22,z+side*8,4,36,4);
    box(0xe98346,543,40,z,78,4,22);
    box(0xb5ccda,525,35,z,10,6,8);
  }
  const rotors=[];
  for(let i=0;i<9;i++){
    const x=810+i*34,z=-7150-i*160;
    box(0xe4e7df,x,48,z,4.5,96,4.5);
    const hub=new T.Group();
    hub.position.set(x,96,z+3);
    scene.add(hub);
    rotors.push(hub);
    for(let j=0;j<3;j++){
      const angle=j*2*Math.PI/3;
      const blade=mesh(hub,cone,mat(0xf8f5e9),-Math.sin(angle)*24,Math.cos(angle)*24,0);
      blade.rotation.z=angle;
      blade.scale.set(2.75,48,1.7);
    }
  }
  function sailboat(x,z,s){
    prop(stone,0xfff4d8,x,.38*s,z,1.3*s,.94*s,3.7*s);
    box(0x6d5e51,x,4.5*s,z,.12*s,9*s,.12*s);
    const sail=new T.BufferGeometry();
    sail.setAttribute('position',new T.Float32BufferAttribute([0,1,0,0,8.9,0,3,1,1,-.28,1,0,-.28,7,0,-2.5,1.2,-.3],3));
    mesh(scene,sail,new T.MeshBasicMaterial({color:0xfff8e9,side:T.DoubleSide}),x,0,z).scale.setScalar(s);
  }
  for(let i=0;i<42;i++){
    const side=i%2?-1:1;
    sailboat(side*(80+random()*290),3810-random()*12000,1+random()*1.2);
  }
  for(let i=0;i<6;i++){
    const x=(i%2?1:-1)*(170+random()*130),z=2840-i*2060;
    box(0x2e4554,x,4,z,23,11,126);
    box(0xf9f1d6,x,14,z+43,20,13,21);
    box(0x31475a,x,18,z+43,21,2,22);
    for(let j=0;j<8;j++)for(let k=-1;k<=1;k++)
      box(pick([0x2f697e,0xc65844,0xf0b24e,0x729593]),x+k*6,11,z-53+j*11,5.8,6,10.7);
    for(let j=0;j<12;j++)for(const side of [-1,1])
      box(0xb3dfdc,x+side*(9+j*1.1),.18,z+64+j*7,1.4+random()*2,.2,7.8,0,.17*side);
  }
  const rw=Approach.runway,stripY=rw.elevation,stands=[];
  // Cape Meridian airfield. Paint, lights and the simulation share one threshold.
  buildAirport({T,scene,mesh,box,prop,stone,cone,pine,random,noise,atmosphere,uniforms,rw,threshold:rw.threshold,side:-1,stands});
  // North Bay departure. Terminal on the right.
  buildAirport({T,scene,mesh,box,prop,stone,cone,pine,random,noise,atmosphere,uniforms,rw,threshold:Route.origin,side:1,stands});
  finishScenery();
  const contact=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 q;
      void main(){
        q=position.xy*2.;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 q;
      void main(){gl_FragColor=vec4(.038,.089,.13,.46*(1.-smoothstep(.38,1.,dot(q,q))));}`
  }),footprints.length);
  footprints.forEach(([x,y,z,w,h],i)=>{
    dummy.position.set(x,y,z);
    dummy.rotation.set(-Math.PI/2,0,-.607);
    dummy.scale.set(w,h,1);
    dummy.updateMatrix();
    contact.setMatrixAt(i,dummy.matrix);
  });
  scene.add(contact);
  // The supplied IGES assembly uses millimeters. Its four engine cores have
  // reduced triangle counts. Keep the CAD seams when recomputing normals.
  const plane=new T.Group();
  scene.add(plane);
  const data=new DataView(Uint8Array.from(atob(jetMesh),c=>c.charCodeAt(0)).buffer);
  const count=data.getUint32(0,true);
  const verticesJet=new Float32Array(count*3),indices=[];
  for(let i=0;i<verticesJet.length;i++)verticesJet[i]=data.getInt16(4+2*i,true)*.00027;
  for(let i=4+6*count;i<data.byteLength;i+=4)indices.push(data.getUint32(i,true));
  const airframe=new T.BufferGeometry();
  airframe.setAttribute('position',new T.Float32BufferAttribute(verticesJet,3));
  airframe.setIndex(indices);
  airframe.computeVertexNormals();
  const livery=mat(0xffffff,false);
  livery.side=T.DoubleSide;
  livery.roughness=.42;
  livery.onBeforeCompile=shader=>{
    shader.uniforms.nightfall=uniforms.nightfall;
    shader.uniforms.icing=uniforms.icing;
    shader.vertexShader='varying vec3 localPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalPoint=position;');
    shader.fragmentShader='uniform float nightfall,icing; varying vec3 localPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      vec3 p=localPoint;
      float x=abs(p.x);
      vec3 navy=vec3(.009,.047,.126),gold=vec3(1.,.45,.015),ice=vec3(.87,.93,.98);
      vec3 paint=ice;
      if(x>1.0)paint=vec3(.62,.71,.79);
      if(x>7.8)paint=gold;
      if(x>7.42&&x<7.80)paint=navy;
      if(x>2.4&&p.y<-.55)paint=navy;
      if(x>2.4&&p.y<-.65&&p.z>-.25)paint=vec3(.068,.087,.1);
      if(x<1.0&&p.y<-.28)paint=navy;
      if(x<1.0&&abs(p.y+.28)<.05)paint=gold;
      if(x<1.0&&p.z>3.9&&p.y>1.05){
        paint=navy;
        float band=p.y+.68*(p.z-6.);
        if(band>2.2&&band<2.95||p.y>3.56)paint=gold;
        if(band>1.9&&band<2.02)paint=ice;
      }
      if(x>.67&&x<.96&&p.z<4.6&&p.z>-5.8&&min(abs(p.y-.05),abs(p.y-.43))<.045&&fract(p.z*6.)<.55)paint=navy;
      float frost=icing*smoothstep(1.5,5.,x)*step(-.28,p.y);
      paint=mix(paint,vec3(.63,.87,1.),frost);
      totalEmissiveRadiance+=vec3(.11,.3,.52)*frost;
      diffuseColor.rgb=paint;
      totalEmissiveRadiance+=nightfall*paint*vec3(.083,.109,.155);
      if(x>.67&&x<.96&&p.z<4.6&&p.z>-5.8&&min(abs(p.y-.05),abs(p.y-.43))<.045&&fract(p.z*6.)<.55)
        totalEmissiveRadiance+=nightfall*vec3(.93,.67,.28);
    `);
  };
  airframe.computeBoundingBox();
  const {min,max}=airframe.boundingBox;
  const size=new T.Vector3(79.75/(max.x-min.x),24.1/(max.y+1.798),72.73/(max.z-min.z));
  plane.scale.copy(size);
  const wheelHeight=size.y*1.798;
  const jet=mesh(plane,airframe,livery);
  jet.castShadow=jet.receiveShadow=true;
  // The parked fleet reuses a lower-detail version of the player's mesh.
  const apronJet=new T.BufferGeometry();
  const low=Uint8Array.from(atob(parkMesh),c=>c.charCodeAt(0));
  const smallIndex=new Uint16Array(low.buffer);
  apronJet.setAttribute('position',airframe.attributes.position);
  apronJet.setIndex(Array.from(smallIndex));
  const lowPos=airframe.attributes.normal;
  apronJet.setAttribute('normal',lowPos);
  for(const stand of stands){
    const parked=mesh(scene,apronJet,livery,stand.x,stripY+wheelHeight*stand.scale,stand.z);
    parked.rotation.y=stand.heading;
    parked.scale.copy(size).multiplyScalar(stand.scale);
    const under=mesh(scene,apronJet,new T.MeshBasicMaterial({color:0x525862,side:T.DoubleSide}),stand.x+3,stripY+.14,stand.z);
    under.rotation.y=stand.heading;
    under.scale.copy(parked.scale);under.scale.y=.002;
  }
  const gear=new T.Group();
  plane.add(gear);
  const rubber=mat(0x151e2a,false),alloy=mat(0x667783,false);
  const wheel=new T.CylinderGeometry(.158,.158,.105,14);
  const struts=[];
  for(const [x,z,axles] of [[0,-5.55,1],[-1.32,.49,2],[1.32,.49,2],[-.56,1.18,3],[.56,1.18,3]]){
    const hinge=new T.Group();
    gear.add(hinge);
    hinge.position.set(x,-.4,z);
    struts.push(hinge);
    mesh(hinge,new T.CylinderGeometry(.065,.075,1.24,8),alloy,0,-.62,0).castShadow=true;
    for(let i=0;i<axles;i++)for(const sign of [-1,1])
      {
        const tire=mesh(hinge,wheel,rubber,sign*.123,-1.24,(i-(axles-1)/2)*.36);
        tire.rotation.z=Math.PI/2;
        tire.castShadow=true;
      }
  }
  // Soft position lights, anchored to the outer tips of the imported wing mesh.
  const lightsOn={value:0};
  for(const side of [-1,1]){
    const glow=new T.ShaderMaterial({
      uniforms:{tint:{value:new T.Color(side<0?0xff2315:0x22ffa8)},lightsOn},
      transparent:true,depthWrite:false,
      vertexShader:`varying vec2 q;
        void main(){
          q=position.xy*2.;
          vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);
          v.xy+=q*1.73;
          v.z+=.69;
          gl_Position=projectionMatrix*v;
        }`,
      fragmentShader:`varying vec2 q;uniform vec3 tint;uniform float lightsOn;
        void main(){
          float rr=dot(q,q);
          gl_FragColor=vec4(tint+.8*exp(-rr*148.),lightsOn*(1.4*exp(-rr*43.)+.38*exp(-rr*4.5)));
        }`
    });
    mesh(plane,new T.PlaneGeometry(1,1),glow,side*8.624,1.199,3.461);
  }
  const shade=new T.ShadowMaterial({color:0x09172a,opacity:.5,depthWrite:false});
  for(const threshold of [Route.origin,rw.threshold]){
    const ground=mesh(scene,new T.PlaneGeometry(1480,rw.length+592),shade,0,stripY+.042,-threshold-rw.length/2);
    ground.rotation.x=-Math.PI/2;
    ground.receiveShadow=true;
  }
  const oceanShade=new T.ShadowMaterial({color:0x0b2441,opacity:.28,depthWrite:false});
  const seaShadow=mesh(scene,new T.PlaneGeometry(560,560),oceanShade);
  seaShadow.rotation.x=-Math.PI/2;
  seaShadow.receiveShadow=true;
  // One screen-space layer for rain streaks. The typing overlay stays dry.
  const rainSheet=mesh(scene,new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,depthTest:false,
    vertexShader:`varying vec2 tex;
      void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 tex;
      ${atmosphere}
      ${noise}
      float drops(vec2 uv,float speed){
        uv.x+=uv.y*.185;
        uv*=vec2(325.,15.);
        uv.y+=t*speed+hash(vec2(floor(uv.x),1.))*90.;
        float f=hash(floor(uv));
        vec2 d=(fract(uv)-.5)*vec2(5.,2.8);
        return (1.-smoothstep(.12,1.,length(d)))*step(.92-.12*rainfall,f);
      }
      void main(){
        float a=.26*drops(tex,21.)+.14*drops(tex*1.57,32.);
        gl_FragColor=vec4(.83,.91,1.,a*rainfall);
      }`
  }));
  rainSheet.renderOrder=12;rainSheet.frustumCulled=false;
  // Small luminous windows and street lights in the coastal settlements.
  const points=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`varying vec2 q;varying vec3 tint;varying float fade;
      void main(){
        q=position.xy*2.;
        vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        float dist=length(p.xyz);
        p.xy+=q*max(2.8,dist*.0037);
        p.z+=1.;
        tint=instanceColor;
        fade=1.-smoothstep(1100.,5600.,dist);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`varying vec2 q;varying vec3 tint;varying float fade;
      uniform float nightfall;
      void main(){float r=dot(q,q);gl_FragColor=vec4(tint,fade*nightfall*(exp(-r*9.)+.24*exp(-r*3.)));}`
  }),windows.length);
  windows.forEach(([x,y,z,color],i)=>{
    points.setMatrixAt(i,new T.Matrix4().setPosition(x,y,z));
    points.setColorAt(i,new T.Color(color));
  });
  scene.add(points);
  const skyTone=new T.Color(),ambient=new T.Color(),sunlight=new T.Color(),bounce=new T.Color();
  const litSky=new T.Color(0xbcd3db),darkSky=new T.Color(0x223051),stormSky=new T.Color(0x758398);
  const goldLight=new T.Color(0xffe3b8),moonLight=new T.Color(0x9abbff);
  const dayAmbient=new T.Color(0xfff6e9),nightAmbient=new T.Color(0x819ee6);
  const dayBounce=new T.Color(0x839ec8),nightBounce=new T.Color(0x4863a5);
  function resize(){
    const width=canvas.clientWidth,height=canvas.clientHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.55));
    renderer.setSize(width,height,false);
    camera.aspect=width/height;
    camera.fov=clamp(2*Math.atan(.88/camera.aspect)*180/Math.PI,42,79);
    camera.updateProjectionMatrix();
  }
  resize();
  new ResizeObserver(resize).observe(canvas);
  const impact=createImpact(T,scene,weather);
  const lastAttitude=plane.rotation.clone();
  let lastFrame=0;
  return function render(state,visualTime,reduced,zoom=1){
    const full=state.route;
    const delta=Math.max(0,visualTime-lastFrame);
    const n=uniforms.nightfall.value+=(Number(state.night)-uniforms.nightfall.value)*(reduced||state.replay?1:1-Math.exp(-delta*6));
    const cover=uniforms.cover.value=state.cover;
    uniforms.rainfall.value=state.rain;
    lightsOn.value=state.nightLights?1.4:.35+.75*n;
    uniforms.icing.value+=((state.quick?.word==='anti ice'?1:0)-uniforms.icing.value)*(1-Math.exp(-delta*2.2));
    rainSheet.visible=state.rain>.015&&!reduced;
    points.visible=n>.01;
    scene.fog.color.copy(skyTone.copy(litSky).lerp(stormSky,cover).lerp(darkSky,n));
    scene.fog.density=.00014+cover*.00014+state.rain*.000095;
    daylight.color.copy(ambient.copy(dayAmbient).lerp(nightAmbient,n));
    daylight.groundColor.copy(bounce.copy(dayBounce).lerp(nightBounce,n));
    const strike=state.strike;
    const flash=reduced?0:state.flash;
    // Keep both forks in view on narrower screens and clear of the central prompt.
    const halfAngle=Math.atan(camera.aspect*Math.tan(camera.fov*Math.PI/360));
    const span=Math.min(1,halfAngle/.72);
    uniforms.bolt.value.set(strike?strike.side*span+.23:0,strike?.seed||0,flash);
    daylight.intensity=1.47-.84*n-.18*cover+flash*1.55;
    sun.color.copy(sunlight.copy(goldLight).lerp(moonLight,n));
    const landing=Route.inFinal(state);
    const travel=state.replayTravel??(full?state.travel:landing?rw.threshold+state.along:Route.cruiseStart+state.elapsed*Route.cruiseSpeed);
    const offset=landing?state.offset:0;
    const extension=state.gear;
    gear.visible=extension>.03;
    for(const hinge of struts){
      const angle=(1-extension)*1.65;
      if(hinge.position.x===0)hinge.rotation.x=angle;
      else hinge.rotation.z=-Math.sign(hinge.position.x)*angle;
    }
    const air=landing||full?clamp(state.altitude/28,0,1):1;
    const flare=state.stage==='roundout'||state.stage==='rollout';
    // Blend the close runway view into a high follow view without a camera cut.
    const height=state.altitude;
    const blend=full?clamp((height-90)/960,0,1):landing?0:1;
    const high=blend*blend*(3-2*blend);
    const overSea=travel>Route.end+300&&travel<rw.threshold-300;
    const surface=overSea?0:stripY;
    const blast=state.blast??-1;
    const clearance=clamp(Math.min(travel-Route.end-180,rw.threshold-180-travel)/120,0,1);
    const y=stripY+wheelHeight+height*.3048-clearance*stripY*(1-clamp(height/45,0,1));
    uniforms.aircraft.value.set(offset,y,-travel);
    uniforms.beam.value=clamp(1-height/280,0,1);
    sun.target.position.set(offset,y,-travel);
    sun.position.copy(sun.target.position).addScaledVector(sunVector,115);
    // Move the receiving patch under the projected aircraft, away from the airports.
    seaShadow.position.set(offset+.98*y,.16,-travel+.68*y);
    seaShadow.visible=travel>Route.end+300&&travel<rw.threshold-300;
    oceanShade.opacity=.26*(1-clamp(height/1140,0,1));
    shade.opacity=.52-.24*clamp(height/480,0,1);
    sun.shadow.radius=1.8+Math.min(2,height*.009);
    const sampleX=Math.floor((offset-1230*.98+visualTime*9)*N/8600)&511;
    const sampleZ=Math.floor((-travel-1230*.68-visualTime*3)*N/8600)&511;
    const overcast=clamp((field[4*(sampleX+sampleZ*N)]-112)/52,0,1);
    sun.intensity+=((2.78-1.35*overcast)*(1-.78*n)*(1-.76*cover)-sun.intensity)*(1-Math.exp(-Math.max(0,visualTime-lastFrame)*2.5));
    shade.opacity*=sun.intensity/2.78;
    for(const [i,hub] of rotors.entries())hub.rotation.z=i*2.32+(reduced?0:visualTime*.96);
    const bob=reduced?0:.08*Math.sin(visualTime*1.9);
    const shake=reduced?0:(state.jolt+state.rough*.22)*air;
    const unsettled=reduced?0:(100-state.stability)/100;
    const bank=state.bankBias*(reduced?.18:1)+shake*Math.sin(visualTime*6)*.11+unsettled*.065*Math.sin(visualTime*3.4);
    const pitch=flare?.064*clamp(1-state.rollTime*1.6,0,1):
      state.stage==='climb'?state.rotation*clamp(state.verticalSpeed*.0027,-.09,.155):
      state.verticalSpeed*(landing?.002:.00095);
    const sweep=state.sweep||0;
    const distance=Math.max(76,clamp(119*2.02/camera.aspect,108,212)/zoom)*(1+sweep*.22);
    const fov=Math.tan(camera.fov*Math.PI/360);
    const tilt=(.31+.06*high)*fov;
    // Ease from a three-quarter view to the centerline during the roll.
    const reveal=state.stage==='takeoff'?Math.max(0,1-state.speed/100):0;
    const angle=reduced?0:-sweep*.56-.46*reveal*reveal*(3-2*reveal)-.23*high;
    const cameraHeight=distance*(tilt+(.30-.12*high-.015*reveal)*fov);
    camera.position.set(offset*.72+Math.sin(angle)*distance,y+cameraHeight,Math.cos(angle)*distance-travel);
    camera.rotation.set(-tilt,angle,0,'YXZ');
    sky.position.copy(camera.position);
    plane.position.set(offset+shake*.33*Math.sin(visualTime*8),y+air*(bob+pitch*1.4),-travel);
    const yaw=landing?-state.drift*.019*air:high*(-.018+(reduced?0:.022*Math.sin(visualTime*.6)));
    plane.rotation.set(pitch+shake*.014*Math.sin(visualTime*19),yaw,air*(bank+(reduced?0:.018*Math.sin(visualTime*1.45))));
    if(state.dive){
      plane.rotation.x=-.35*state.dive;
      plane.rotation.z=.32*state.dive;
    }
    if(blast>=0){
      plane.position.z-=19*(1-Math.exp(-blast*2.8));
      plane.position.y-=Math.min(1,blast*2)*(overSea?12:3);
      plane.rotation.x=-.11;
      plane.rotation.z=.085;
    }
    plane.visible=blast<.42;
    impact(blast,camera,offset,surface,-travel,overSea);
    const attitude=plane.rotation.clone();
    plane.rotation.copy(lastAttitude);
    const lag=1-Math.exp(-Math.max(0,visualTime-lastFrame)*3.1);
    for(const axis of ['x','y','z'])plane.rotation[axis]+=(attitude[axis]-plane.rotation[axis])*(state.elapsed&&!state.replay?lag:1);
    lastAttitude.copy(plane.rotation);
    lastFrame=visualTime;
    clock.value=reduced?0:visualTime;
    renderer.render(scene,camera);
  };
}
