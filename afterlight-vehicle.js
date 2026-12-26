'use strict';

function createAfterlightVehicle(T, weather) {
  const craft = new T.Group();
  const thrust = { value: 0 }, lift = { value: 0 };
  const skin = new T.ShaderMaterial({
    uniforms: { ...weather.uniforms, thrust, lift },
    vertexShader: `
      attribute float finish;
      varying vec3 point, surface, local;
      flat varying float type;
      void main(){
        type=finish;
        local=position;
        point=(modelMatrix*vec4(position,1.)).xyz;
        surface=mat3(modelMatrix)*normal;
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader: weather.atmosphere + `
      uniform float thrust, lift;
      flat varying float type;
      varying vec3 point, surface, local;
      void main(){
        vec3 n=normalize(surface), view=normalize(cameraPosition-point);
        vec3 r=reflect(-view,n);
        float edge=pow(1.-clamp(dot(n,view),0.,1.),3.);
        vec2 p=vec2(abs(local.x),local.y);
        // Rainwater beads and fine brushed striations stay fixed to the panels.
        vec2 uv=local.xy+local.z*vec2(.08,.74);
        vec3 grainSample=texture2D(grain,uv*.19).rgb-.5;
        float brushed=texture2D(grain,uv*vec2(.021,.24)).a-.5;
        float beads=smoothstep(.19,.43,grainSample.g);
        bool glass=type==2.;
        bool shield=type==7.;
        float metal=type==0. ? .64 : type==1. ? .096 : shield ? .39 : .96;
        float roughness=(glass?.085:shield?.59:type==3.?.29:.36)+brushed*.18;
        float streak=texture2D(grain,vec2(uv.x*.32,uv.y*.031-clock*.011)).g;
        float chip=smoothstep(.28,.474,brushed)*smoothstep(.52,.69,streak);
        vec3 bump=grainSample*roughness*.19+vec3(.015,.009,0.)*(streak-.5);
        n=normalize(n+bump);
        r=reflect(-view,n);

        // Dark tower breaks in the reflected sky, two soft horizon bands
        // and local display highlights. No second render of the city.
        vec2 strip=vec2(r.x+.41*r.z,stable(point).z/480.);
        vec2 city=texture2D(grain,strip*vec2(.086,.125)).rg;
        float opening=smoothstep(.12,.55,r.y+city.r*.36);
        vec3 sky=mix(skyColor(r),amberSky(r,0.),dust);
        sky*=.18+.65*opening+.32*city.g;
        float band=exp(-abs(r.y-.19)*15.)+.44*exp(-abs(r.y-.32)*40.);
        sky+=vec3(.34,.44,.54)*band*(.22+.78*city.r);
        vec3 key=mix(vec3(.27,.59,.81),vec3(.97,.42,.65),smoothstep(-.85,.82,r.x));
        key=mix(key,vec3(.95,.66,.31),dust);
        float accent=pow(max(0.,dot(vec3(abs(r.x),r.y,r.z),normalize(vec3(.86,.48,.02)))),6.);
        vec3 spill=signLight(point,n,r,1.);
        for(int i=0;i<signCount;i++){
          vec3 l=signLocations[i]-point;
          float highlight=pow(max(0.,dot(normalize(l),r)),6.);
          spill+=signColors[i]*highlight*signFalloff(l,signRadii[i]*1.55)*1.5;
        }
        float light=.32+.62*max(0.,n.y)+.16*n.x;
        float shade=.61+.39*smoothstep(-1.,.32,p.y);
        float ao=1.-.49*exp(-abs(p.x-1.36)*8.)*(1.-smoothstep(.36,1.,p.y));
        float rear=smoothstep(2.99,3.34,local.z);
        float chamber=length(vec2(max(0.,abs(p.x-1.157)-.525),p.y-.162));
        float recess=rear*(1.-smoothstep(.18,.4,chamber));
        ao*=1.-recess*.78*(1.-smoothstep(3.31,3.56,local.z));
        vec3 paint=shield?vec3(.193,.138,.119):vec3(.093,.142,.166)*(type==1.?.28:type==3.?1.99:1.);
        vec3 fresnel=mix(vec3(.04),paint,metal);
        fresnel+=(1.-fresnel)*edge;
        vec3 color=paint*light+sky*(fresnel+.17*metal);
        if(glass) color=vec3(.014,.031,.055)+sky*(.13+edge*.54);
        color+=key*(accent*.57+edge*.23)*metal;
        color+=spill*(glass?.24:.12+.71*metal)+bayLight(point,0.);
        color*=shade*ao*(1.+.36*brushed+.12*grainSample.r);
        color+=(beads*(.044+.12*edge+.05*opening)+.043*streak*opening)*(1.-dust);
        if(!glass)color+=.175*chip;
        float lens=length(vec2(max(0.,p.x-1.53),p.y+.37));
        color+=rear*vec3(.39,.048,.013)*exp(-abs(chamber-.292)*13.);
        color+=rear*vec3(.65,.038,.012)*exp(-lens*10.);
        color+=vec3(.15,.48,.68)*(recess*thrust*.58+exp(-7.*length(vec2(p.x-1.83,p.y+1.05)))*lift);
        if(type==4.) color=vec3(2.1,.31,.084);
        if(type==5.) color=vec3(.35,.88,1.14)*(.68+lift);
        if(type==6.) color=vec3(1.9,1.04,.72);
        if(type==8.) color=mix(vec3(.065,.132,.152),vec3(.29,.78,.95),thrust*thrust);
        if(type==9.) color=vec3(1.32,.23,.106)*(.78+.2*thrust);
        gl_FragColor=vec4(graded(color,gl_FragCoord.xy/viewport.xy),1.);
      }`
  });
  // Bake all rigid skins, recessed hardware and lenses into one mesh.
  const positions=[], finishes=[];
  const paint=0, rubber=1, glass=2, alloy=3, red=4, ice=5, filament=6;
  function triangle(a,b,c,finish) {
    positions.push(...a,...b,...c);
    finishes.push(finish,finish,finish);
  }
  // Profiles run nose to tail, each with its own sweep and shoulder width.
  function shell(sections, finish, side=0) {
    const rings=sections.map(([z,w,y,h,sweep=0])=>[
      [-.67,-1],[.67,-1],[.89,-.87],[1,-.48],[1,.32],[.94,.61],
      [.79,.92],[.6,1],[-.6,1],[-.79,.92],[-.94,.61],[-1,.32],[-1,-.48],[-.89,-.87]
    ].map(([u,v])=>[side*sweep+u*w,y+v*h,z]));
    for(let j=0;j<rings[0].length;j++){
      const k=(j+1)%rings[0].length;
      for(let row=1;row<rings.length;row++){
        const a=rings[row-1], b=rings[row];
        triangle(a[j],a[k],b[j],finish);
        triangle(a[k],b[k],b[j],finish);
      }
      if(j>0 && k!==0){
        triangle(rings[0][0],rings[0][k],rings[0][j],finish);
        const rear=rings.at(-1);
        triangle(rear[0],rear[j],rear[k],finish);
      }
    }
  }
  function trim(w,h,d,x,y,z,finish) {
    shell([[z-d/2,w/2,y,h/2,x],[z+d/2,w/2,y,h/2,x]],finish,1);
  }
  // Pressure cell, keel and the two-piece canopy. Z increases aft.
  const ceramic=7, core=8, gasket=9;
  shell([[-4.32,1.05,-.18,.14],[-3.55,1.58,-.11,.44],[-2.1,1.78,-.04,.54],
    [.2,1.85,-.05,.62],[2.48,2.11,-.06,.7],[3.17,1.79,-.14,.55]],paint);
  shell([[-3.93,1.12,-.42,.12],[-2.46,1.49,-.55,.32],[1.94,1.83,-.6,.45],
    [3.21,1.47,-.65,.32],[3.49,1.15,-.65,.19]],rubber);
  shell([[-3.22,1.25,.34,.045],[-1.42,1.31,.82,.63],[.37,1.34,.845,.67],
    [1.88,1.43,.56,.21]],glass);
  shell([[-1.56,.94,1.378,.038],[-1.22,1.11,1.436,.063],[.31,1.18,1.479,.094],
    [.68,1.08,1.39,.039]],paint);
  shell([[1.34,1.05,.69,.08],[1.95,1.41,.61,.19],[3.04,1.6,.495,.18],
    [3.43,1.46,.52,.074]],paint);
  // Louvered engine cover, central torque spine and lower diffuser.
  for(let i=0;i<8;i++){
    const z=1.52+i*.177,y=.932-i*.029;
    shell([[z,.79+i*.025,y,.024],[z+.145,.81+i*.025,y-.029,.045]],rubber);
    trim(1.55+i*.05,.014,.025,0,y+.008,z+.148,alloy);
  }
  trim(.19,.09,1.4,0,.826,2.24,paint);
  trim(.58,.48,.42,0,.135,3.24,ceramic);
  for(let i=-3;i<=3;i++) trim(.029,.29,.065,i*.056,.135,3.458,alloy);
  trim(3.35,.254,.23,0,-.376,3.32,rubber);
  trim(2.97,.104,.061,0,-.372,3.45,red);
  trim(2.91,.026,.017,0,-.361,3.485,filament);
  for(let i=0;i<4;i++) trim(1.2-i*.1,.035,.135,0,-.56-i*.078,3.471-i*.018,ceramic);

  // Join successive polygon sections, reversing the winding on the port
  // side. Folding back through the mouth forms a real hollow return wall.
  function band(a,b,side,finish){
    for(let j=0;j<a.length;j++){
      const k=(j+1)%a.length;
      const [u,v]=side>0?[j,k]:[k,j];
      triangle(a[u],a[v],b[u],finish);
      triangle(a[v],b[v],b[u],finish);
    }
  }
  for(const side of [-1,1]){
    const part=(w,h,d,x,y,z,f)=>trim(w,h,d,x*side,y,z,f);
    const plate=(f,...sections)=>shell(sections,f,side);
    // Window frames taper toward the roof. A swept C-pillar blends into
    // the raised nacelle instead of terminating on a horizontal shelf.
    plate(paint,[-3.27,.09,.39,.06,1.22],[-1.42,.092,1.28,.11,1.02],
      [.38,.131,1.349,.125,1.06],[1.88,.28,.76,.116,1.35],[3.37,.25,.538,.075,1.48]);
    plate(paint,[-.55,.072,.88,.483,1.255],[-.44,.076,.88,.489,1.255]);
    plate(paint,[.12,.07,.49,.06,1.45],[.62,.172,.904,.423,1.255],
      [1.87,.231,.624,.26,1.39],[2.46,.22,.575,.118,1.42]);
    plate(alloy,[-3.24,.054,.38,.03,1.35],[-1.1,.065,.5,.048,1.43],
      [.53,.1,.59,.055,1.48],[1.73,.078,.66,.052,1.6]);
    // Segmented flank armour over a continuous recessed sill.
    plate(rubber,[-3.86,.15,-.12,.18,1.25],[-2.38,.34,-.11,.53,1.62],
      [1.58,.44,-.12,.61,1.83],[3.05,.35,-.27,.385,1.72]);
    plate(paint,[-4.01,.165,-.08,.175,1.27],[-3.31,.358,-.035,.409,1.55],
      [-2.48,.395,-.026,.493,1.61],[-2.3,.39,.015,.44,1.607]);
    plate(paint,[-2.265,.386,.015,.436,1.607],[-1.92,.383,-.043,.512,1.652],
      [-.52,.395,.012,.523,1.687],[.17,.34,.246,.332,1.725]);
    // Inset door with a return flange along the sill and an angled
    // trailing edge. The side section runs clockwise as seen from +X.
    const door=(x,k)=>[[-2.22,.275],[-.038,.372],[-.657,-.45],[-1.96,-.45]]
      .map(([z,y])=>[side*x,y*k,-1.2+(z+1.2)*k]);
    band(door(1.91,1.04),door(2.103,1),side,rubber);
    band(door(2.103,1),door(2.119,.954),side,alloy);
    band(door(2.119,.954),door(2.101,.91),side,rubber);
    const face=door(2.101,.91);
    if(side<0)face.reverse();
    triangle(face[0],face[1],face[2],paint);
    triangle(face[0],face[2],face[3],paint);
    part(.058,.063,.323,2.128,.18,-.671,rubber);
    part(.036,.016,.22,2.155,.192,-.671,alloy);
    plate(alloy,[-2.68,.19,-.52,.04,1.72],[-1.66,.216,-.612,.075,1.792],
      [.96,.27,-.606,.101,1.888]);
    plate(paint,[-.61,.23,-.39,.1,1.84],[.33,.41,-.066,.645,1.776],
      [1.64,.542,.033,.687,1.875],[2.96,.428,.034,.535,1.877],[3.3,.286,.09,.367,1.811]);
    plate(ceramic,[.34,.24,-.434,.226,1.93],[1.58,.414,-.452,.438,1.961],
      [2.77,.413,-.489,.409,1.935],[3.24,.231,-.393,.269,1.816]);
    for(let i=0;i<7;i++){
      part(.42,.053,.099,1.865,.719-i*.017,1.62+i*.161,rubber);
      part(.375,.02,.023,1.865,.748-i*.017,1.66+i*.161,alloy);
      part(.066,.351,.102,2.317,-.46,1.83+i*.119,alloy);
    }
    part(.37,.046,.24,1.42,-.056,-3.879,ice);
    part(.07,.042,.39,2.394,.065,1.58,red);
    // Layered octagonal thrust tunnel, ceramic liner and vanes.
    const outline=[[-.91,-.65],[-.69,-1],[.53,-1],[1,-.09],[.79,.67],[.48,1],[-.81,1],[-1,.69]];
    const rim=(z,s)=>outline.map(([x,y])=>[side*(1.157+x*.918*s),.162+y*.387*s,z]);
    const walls=[[2.99,1.233,paint],[3.414,1.132,paint],[3.564,1.035,alloy],
      [3.587,.929,ceramic],[3.565,.843,rubber],[3.53,.792,gasket],[3.26,.702,ceramic]];
    for(let i=1;i<walls.length;i++)band(rim(...walls[i-1]),rim(...walls[i]),side,walls[i][2]);
    part(1.42,.567,.05,1.13,.153,3.211,rubber);
    for(let i=-5;i<=5;i++){
      const x=1.126+i*.102, h=.443-.012*Math.abs(i);
      part(.061,h,.11,x,.161,3.311,ceramic);
      part(.022,h*.78,.033,x,.163,3.379,core);
    }
    part(.994,.051,.059,1.127,.155,3.408,core);
    part(.138,.155,.118,1.127,.155,3.41,ceramic);
    part(.072,.087,.024,1.127,.155,3.48,core);
    for(let i=0;i<3;i++)part(.068,.128,.059,1.559+i*.093,-.341+i*.043,3.427,red);
    for(let i=0;i<5;i++)part(.044,.278,.326,.661+i*.151,-.736,3.385-i*.053,alloy);
    // Lift vectoring collar, independent of axial drive.
    part(.804,.227,.934,1.83,-.835,2.55,rubber);
    part(.697,.142,.84,1.83,-.968,2.55,alloy);
    part(.568,.082,.726,1.83,-1.054,2.55,ice);
  }
  const hull=new T.BufferGeometry();
  hull.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  hull.setAttribute('finish',new T.Float32BufferAttribute(finishes,1));
  hull.computeVertexNormals();
  craft.add(new T.Mesh(hull,skin));

  const quad=new T.PlaneGeometry(1,1);
  const flow={value:0};
  function luminous(fragment, wake=false) {
    return new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:2,side:T.DoubleSide,
      uniforms:{...weather.uniforms,thrust,lift,flow},
      vertexShader:`varying vec2 q;
        void main(){
          q=uv;
          vec4 pos=modelViewMatrix*vec4(position,1.);
          ${wake?`
          // Rotate the cross section about the thrust axis to face the
          // observer, even when inspecting the craft from the flank.
          vec3 axis=modelViewMatrix[1].xyz;
          vec3 across=cross(axis,-modelViewMatrix[3].xyz);
          if(length(across)>.001)
            pos.xyz+=(normalize(across)*length(modelViewMatrix[0].xyz)-modelViewMatrix[0].xyz)*position.x;
          `:''}
          gl_Position=projectionMatrix*pos;
        }`,
      fragmentShader:`uniform vec3 strengths; uniform float clock,thrust,lift,dust,flow;
        uniform sampler2D grain; varying vec2 q;
        void main(){${fragment}}`
    });
  }
  const halo=luminous(`
    vec2 p=abs(q-.5);
    float d=length(vec2(max(0.,p.x-.292)*3.,p.y));
    float glow=.59*exp(-d*20.)+.17*exp(-d*7.)+.09*exp(-p.y*68.-p.x*3.);
    gl_FragColor=vec4(1.,.096,.022,glow*.81*strengths.z);`);
  const lens=new T.Mesh(quad,halo);
  lens.position.set(0,-.37,3.533);
  lens.scale.set(5.13,1.33,1);
  craft.add(lens);
  const plume=(axial)=>luminous(`
    float t=1.-q.y, power=${axial?'thrust':'lift'};
    vec2 st=vec2(q.x,t-flow);
    vec3 cloud=texture2D(grain,st*vec2(.028,.051)).rgb;
    float eddy=texture2D(grain,st*.093+cloud.rg*.018).g;
    float wave=cloud.r+eddy-.97;
    float x=abs(q.x-.5+wave*(.012+.13*t));
    float width=${axial?'.153':'.083'}+t*.092;
    float k=x/width;
    float beam=exp(-k*k*1.75-t*3.7)*(1.+wave*.75);
    float steam=exp(-k*k*.51-t*1.64)*smoothstep(-.38,.61,wave);
    float vein=exp(-k*k*3.-t*2.)*(.56+.44*sin(k*18.+wave*2.+t*4.));
    vec3 glow=vec3(.255,.682,.93)*beam+vec3(.52,.77,.86)*vein*.51;
    glow+=mix(vec3(.56,.69,.82),vec3(.97,.58,.34),dust)*steam*.58;
    float rim=smoothstep(0.,.078,t)*(1.-smoothstep(.38,.99,t));
    gl_FragColor=vec4(glow,power*rim*(1.-smoothstep(.31,.49,x))*.68);`,true);
  const axial=plume(true), down=plume(false);
  const plumes=[];
  for(const side of [-1,1]){
    for(const forward of [true,false]){
      const jet=new T.Mesh(quad,forward?axial:down);
      jet.name=forward?'drive':'lift';
      jet.position.x=side*(forward?1.157:1.83);
      craft.add(jet);
      plumes.push(jet);
    }
  }
  // One fixed buffer of soft, camera-facing curls. Their birth points
  // follow the lift collars and the edges of the two hot streams.
  const curls=new T.BufferGeometry();
  const corners=[];
  const count=weather.quality==='low'?24:64;
  for(let i=0;i<count;i++){
    for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])corners.push(x,y,i);
  }
  curls.setAttribute('position',new T.Float32BufferAttribute(corners,3));
  const vapor=new T.Mesh(curls,new T.ShaderMaterial({
    uniforms:{...weather.uniforms,thrust,lift,flow},transparent:true,depthWrite:false,blending:2,
    vertexShader:`
      uniform float clock,velocity,thrust,lift,flow;
      varying vec2 uvw;
      varying float phase,opacity;
      void main(){
        float id=position.z;
        float side=mod(id,2.)*2.-1.;
        bool aft=mod(id,4.)<2.;
        float power=aft?thrust:lift;
        phase=fract(id*.618034);
        float t=fract(phase+flow*(.86+.35*fract(id*.327)));
        float angle=phase*39.+t*2.;
        vec3 p=aft?vec3(1.157*side,.16,3.58):vec3(1.83*side,-1.09,2.55);
        p.z+=t*(aft?.49+4.72*power:.37+.034*velocity);
        p.y-=t*(aft?.52:1.3+power);
        p.xy+=vec2(cos(angle),sin(angle))*(.19+t*.343);
        vec4 pos=modelViewMatrix*vec4(p,1.);
        uvw=position.xy;
        pos.xy+=uvw*(.18+t*.67);
        gl_Position=projectionMatrix*pos;
        opacity=power*smoothstep(0.,.17,t)*(1.-smoothstep(.21,1.,t));
      }`,
    fragmentShader:`
      uniform sampler2D grain;
      uniform float dust,clock;
      varying vec2 uvw;
      varying float phase,opacity;
      void main(){
        float n=texture2D(grain,uvw*.018+phase+vec2(0.,clock*.033)).r;
        float density=(1.-smoothstep(.02,1.,dot(uvw,uvw)))*n;
        gl_FragColor=vec4(mix(vec3(.55,.76,.92),vec3(.91,.56,.34),dust),density*opacity*.089);
      }`
  }));
  vapor.frustumCulled=false;
  craft.add(vapor);
  // A filtered speed difference estimates acceleration. Keep the outlet
  // fixed while the wake stretches and pitches into the slipstream.
  craft.setThrust=(speed,surge,climb,instability,dt)=>{
    const run=Math.min(1,speed/59.2);
    const correction=instability*Math.sin(weather.uniforms.clock.value*9);
    const damp=1-Math.exp(-dt*5);
    thrust.value+=(Math.min(1,Math.max(.045,.055+.934*run+surge*.94+correction*.08))-thrust.value)*damp;
    lift.value+= (Math.min(1,Math.max(.19,.57-.28*run+.39*climb+instability*.16))-lift.value)*damp;
    flow.value+=dt*(.48+.77*thrust.value);
    for(const jet of plumes){
      const forward=jet.name==='drive';
      const power=(forward?thrust:lift).value*(1+Math.sign(jet.position.x)*correction*.093);
      const length=forward?.48+power*4.65:1.15+power*2.44;
      jet.scale.set(forward?3.6:2.99,length,1);
      jet.rotation.x=forward?-1.465:-.12-.83*run;
      jet.position.y=(forward?.162:-1.07)-length*.5*Math.cos(jet.rotation.x);
      jet.position.z=(forward?3.55:2.59)-length*.5*Math.sin(jet.rotation.x);
    }
  };
  craft.resetThrust=()=>{
    thrust.value=.055;
    lift.value=.57;
    flow.value=0;
    craft.setThrust(0,0,0,0,0);
  };
  craft.resetThrust();
  return craft;
}
