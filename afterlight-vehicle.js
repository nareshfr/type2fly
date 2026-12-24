'use strict';

function createAfterlightVehicle(T, weather) {
  const craft = new T.Group();
  function finish(color, metal, glow=0) {
    return new T.ShaderMaterial({
      uniforms:{...weather.uniforms, paint:{value:new T.Color(color)}, metal:{value:metal}, glow:{value:glow}},
      vertexShader:`
        varying vec3 point, surface;
        void main(){
          point=(modelMatrix*vec4(position,1.)).xyz;
          surface=mat3(modelMatrix)*normal;
          gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
        }`,
      fragmentShader:weather.atmosphere+`
        uniform vec3 paint;
        uniform float metal,glow;
        varying vec3 point,surface;
        void main(){
          vec3 n=normalize(surface), view=normalize(cameraPosition-point);
          vec3 reflection=reflect(-view,n);
          float edge=pow(1.-abs(dot(n,view)),4.);
          float grainValue=texture2D(grain,stable(point).xz*.016).b;
          vec3 sky=skyColor(reflection);
          vec3 color=paint*(.22+.45*max(n.y,0.))*(.87+.26*grainValue);
          color+=(.13+metal*.31+edge*.31)*sky;
          color+=signLight(point,n,reflection,.65)*(.8+metal*.4);
          color=mix(color,vec3(.55,.29,.12)*(.55+.45*n.y),dust*.47);
          gl_FragColor=vec4(graded(color+paint*glow,gl_FragCoord.xy/viewport.xy),1.);
        }`
    });
  }
  const alloy=finish(0x384752,.83), dark=finish(0x131921,.4), canopy=finish(0x142239,.95);
  const steel=finish(0x626b74,.68), ruby=finish(0xff4936,.15,2.7), ice=finish(0x86e2ff,.2,2.3);
  // Sheared octagonal sections form the original hull, canopy and nacelles.
  function shell(sections, material, x=0) {
    const rings=sections.map(([z,w,y,h])=>[
      [-.74,-1],[.74,-1],[1,-.46],[1,.31],[.68,1],[-.68,1],[-1,.31],[-1,-.46]
    ].map(([u,v])=>[x+u*w,y+v*h,z]));
    const positions=[];
    for(let row=1;row<rings.length;row++) for(let j=0;j<8;j++){
      const k=(j+1)%8, a=rings[row-1], b=rings[row];
      positions.push(...a[j],...a[k],...b[j],...a[k],...b[k],...b[j]);
    }
    for(let j=1;j<7;j++){
      positions.push(...rings[0][0],...rings[0][j+1],...rings[0][j]);
      const rear=rings.at(-1);
      positions.push(...rear[0],...rear[j],...rear[j+1]);
    }
    const shape=new T.BufferGeometry();
    shape.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    shape.computeVertexNormals();
    material.side=T.DoubleSide;
    craft.add(new T.Mesh(shape,material));
  }
  function fitting(w,h,d,x,y,z,material) {
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material);
    mesh.position.set(x,y,z);
    craft.add(mesh);
  }
  shell([[-3.4,1.05,-.12,.24],[-2.4,1.72,0,.38],[.65,1.77,0,.5],[2.8,1.42,-.08,.43],[3.1,1.2,-.15,.3]],alloy);
  shell([[-1.8,.84,.32,.15],[-.66,.97,.65,.43],[1.02,1,.66,.42],[2.34,.88,.36,.17]],canopy);
  shell([[-2.76,.88,-.46,.09],[-.56,1.42,-.55,.16],[2.68,1.24,-.49,.14]],dark);
  const plumes=[];
  const exhaust = new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{clock:weather.uniforms.clock,thrust:{value:.25}},
    vertexShader:`varying vec2 q; void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      uniform float clock,thrust;
      varying vec2 q;
      void main(){
        float w=mix(.06,.37,1.-q.y);
        float core=exp(-pow((q.x-.5)/w,2.)*2.5)*smoothstep(0.,.78,q.y);
        float wave=.9+.1*cos(clock*25.+q.y*31.+q.x*4.);
        gl_FragColor=vec4(.33,.76,1.,core*wave*thrust*.44);
      }`
  });
  for(const side of [-1,1]){
    const x=side*1.53;
    shell([[-1.82,.22,-.2,.15],[-.8,.62,-.21,.35],[1.84,.61,-.23,.42],[2.78,.38,-.3,.26]],steel,x);
    fitting(.94,.38,.12,side*.91,-.13,3.02,dark);
    fitting(.89,.085,.09,side*.91,-.061,3.10,ruby);
    fitting(.69,.19,.25,x,-.54,2.45,dark);
    fitting(.60,.065,.30,x,-.63,2.45,ice);
    const plume=new T.Mesh(new T.PlaneGeometry(.88,1.65),exhaust);
    plume.position.set(x,-1.47,2.47);
    craft.add(plume);
    plumes.push(plume);
    for(let i=0;i<5;i++) fitting(.09,.12,.07,x+(i-2)*.11,-.32,2.79,dark);
    fitting(.45,.06,.09,side*.51,-.37,3.04,steel);
    fitting(.085,.23,2.43,side*1.15,.18,.18,dark);
    for(let i=0;i<6;i++) fitting(.34,.018,.12,x,.14,.52+i*.21,dark);
  }
  craft.setThrust=speed=>{
    exhaust.uniforms.thrust.value=Math.min(.95,.24+speed/87);
    for(const plume of plumes){
      plume.scale.y=.6+Math.min(.52,speed/110);
      plume.position.y=-.62-.825*plume.scale.y;
    }
  };
  return craft;
}
