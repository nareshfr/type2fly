'use strict';

function createAfterlightVehicle(T, weather) {
  const craft = new T.Group();
  const thrust = { value: 0 };
  const skin = new T.ShaderMaterial({
    uniforms: { ...weather.uniforms, thrust },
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
      uniform float thrust;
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
        float metal=type==0. ? .74 : type==1. ? .18 : glass ? .95 : 1.;
        r=normalize(r+grainSample*(glass?.025:.105));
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
        float shade=.55+.45*smoothstep(-.44,.1,p.y);
        float ao=1.-.53*exp(-abs(p.x-1.05)*8.)*(1.-smoothstep(.18,.58,p.y));
        vec3 paint=vec3(.122,.158,.199)*(type==1.?.32:type==3.?1.65:1.);
        vec3 color=paint*light+sky*(.33+.5*edge)*metal;
        if(glass){
          float tint=.57+.1*cos(local.y*138.);
          color=vec3(.014,.031,.055)+sky*(.18+edge*.6)*tint;
        }
        color+=key*(accent*.44+edge*.27)*metal;
        color+=spill*(.18+.64*metal)+bayLight(point,0.);
        color*=shade*ao*(1.+.37*brushed+.14*grainSample.r);
        color+=beads*(.034+.11*edge+.05*opening)*(1.-dust);
        float rear=smoothstep(2.5,3.02,local.z);
        float lens=length(vec2(max(0.,abs(p.x-.81)-.53),p.y-.015));
        color+=rear*vec3(.72,.052,.014)*exp(-lens*10.);
        float drive=length(vec2(p.x-1.76,p.y+.58));
        color+=vec3(.19,.54,.82)*exp(-drive*7.)*thrust;
        if(type==4.) color=vec3(2.1,.35,.105);
        if(type==5.) color=vec3(.47,1.41,1.94)*(.86+.45*thrust);
        if(type==6.) color=vec3(1.9,1.04,.72);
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
  shell([[-3.7,.9,-.12,.15],[-2.38,1.55,0,.35],[.85,1.81,0,.46],[2.69,1.69,-.04,.43],[3.08,1.35,-.09,.32]],paint);
  shell([[-2.57,1,-.32,.17],[1.8,1.6,-.41,.27],[3.06,1.32,-.38,.21],[3.17,1.12,-.32,.13]],rubber);
  shell([[-2.3,.88,.23,.09],[-.77,1.06,.51,.45],[.65,1.09,.51,.46],[1.93,1.12,.38,.14]],glass);
  shell([[-.86,.81,.92,.04],[.54,.91,.94,.058],[.81,.85,.91,.036]],paint);
  // Recessed tail cassette with a stepped upper lip and central heat exchanger.
  shell([[1.83,1.29,.21,.24],[2.8,1.58,.23,.13],[3.21,1.39,.19,.066]],paint);
  trim(2.95,.35,.17,0,-.042,3.094,rubber);
  trim(2.78,.037,.09,0,.136,3.195,alloy);
  for(let i=0;i<5;i++) trim(1.38-.08*i,.034,.14,0,-.23-.054*i,3.17,rubber);
  for(let i=-2;i<=2;i++) trim(.023,.105,.04,i*.039,.018,3.21,alloy);
  for(let i=0;i<6;i++) trim(1.61,.036,.11,0,.505-.021*i,1.97+i*.166,rubber);
  for(const side of [-1,1]){
    shell([[-2.18,.12,.29,.13,.99],[-.52,.143,.59,.348,1.01],
      [.75,.155,.596,.33,1.04],[2.23,.21,.297,.138,1.14],[2.84,.12,.27,.082,1.27]],paint,side);
    // Outboard turbines with armoured cowls, ribbed collars and diffuser blades.
    shell([[-2.94,.118,-.14,.072,1.18],[-1.07,.42,-.09,.33,1.54],
      [1.31,.5,-.04,.442,1.78],[2.39,.485,-.055,.418,1.84],[2.91,.367,-.125,.302,1.83]],paint,side);
    shell([[1.77,.415,-.33,.238,1.8],[2.64,.44,-.303,.29,1.81],[3.05,.343,-.283,.19,1.78]],rubber,side);
    shell([[2.85,.38,-.071,.23,1.826],[3.03,.345,-.084,.21,1.8]],alloy,side);
    trim(.604,.31,.058,side*1.8,-.108,3.05,rubber);
    for(let i=-3;i<=3;i++) trim(.03,.193,.087,side*(1.8+i*.076),-.11,3.087,alloy);
    for(let i=0;i<8;i++) trim(.45,.052,.088,side*1.817,.39-i*.012,1.49+i*.14,rubber);
    trim(.045,.056,1.32,side*1.495,.304,2.12,alloy);
    trim(.51,.14,.44,side*1.78,-.482,2.841,alloy);
    trim(.434,.072,.33,side*1.78,-.558,2.89,ice);
    trim(1.29,.17,.09,side*.82,.012,3.17,rubber);
    trim(1.19,.079,.082,side*.82,.012,3.21,red);
    trim(1.14,.024,.032,side*.82,.025,3.251,filament);
    for(let i=0;i<3;i++) trim(.028,.092,.053,side*(1.23+i*.049),.012,3.255,rubber);
    trim(.25,.037,.04,side*1.8,.1,3.066,red);
    for(let i=0;i<5;i++) trim(.065,.24,.21,side*(.76+i*.105),-.397,3.087-i*.03,paint);
  }
  const hull=new T.BufferGeometry();
  hull.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  hull.setAttribute('finish',new T.Float32BufferAttribute(finishes,1));
  hull.computeVertexNormals();
  craft.add(new T.Mesh(hull,skin));

  const quad=new T.PlaneGeometry(1,1);
  function luminous(fragment) {
    return new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:2,
      uniforms:{clock:weather.uniforms.clock,thrust,strengths:weather.uniforms.strengths},
      vertexShader:`varying vec2 q; void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform vec3 strengths; uniform float clock,thrust; varying vec2 q;
        void main(){${fragment}}`
    });
  }
  const halo=luminous(`
    vec2 p=abs(q-.5);
    float d=length(vec2(max(0.,p.x-.244)*2.2,p.y));
    float glow=.63*exp(-d*15.)+.22*exp(-d*6.)+.12*exp(-p.y*68.-p.x*3.);
    gl_FragColor=vec4(1.,.123,.031,glow*.85*strengths.z);`);
  const exhaust=luminous(`
    float t=1.-q.y;
    float x=abs(q.x-.5+.013*t*sin(clock*15.+t*21.));
    float beam=x/(.087+t*.172);
    float fall=exp(-t*3.3);
    float core=exp(-beam*beam*1.6)*fall;
    float flare=exp(-length(vec2(x,t*1.87))*8.);
    vec3 power=vec3(.18,.61,1.)*core+vec3(.75,.94,1.)*flare;
    gl_FragColor=vec4(power,(.49+thrust*.49)*(.97+.03*sin(clock*30.+t*24.))*(1.-t));`);
  const plumes=[];
  for(const side of [-1,1]){
    const lens=new T.Mesh(quad,halo);
    lens.position.set(side*.82,.017,3.293);
    lens.scale.set(2.25,1.15,1);
    craft.add(lens);
    const jet=new T.Mesh(quad,exhaust);
    craft.add(jet);
    jet.position.x=side*1.78;
    plumes.push(jet);
  }
  craft.setThrust=speed=>{
    thrust.value=Math.min(1,speed/59);
    for(const jet of plumes){
      const length=1.02+2.16*thrust.value;
      jet.scale.set(1.63,length,1);
      jet.rotation.x=-.37-.54*thrust.value;
      jet.position.y=-.55-length*.5*Math.cos(jet.rotation.x);
      jet.position.z=3.015-length*.5*Math.sin(jet.rotation.x);
    }
  };
  return craft;
}
