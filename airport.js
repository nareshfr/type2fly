// All coordinates are metres from the threshold. Positive x faces the terminal.
function buildAirport({T,scene,mesh,box,prop,stone,cone,pine,random,noise,atmosphere,uniforms,rw,threshold,side,stands}){
  const y=rw.elevation,L=rw.length;
  const block=(x,h,d,w,a,b,color,ry=0)=>box(color,x*side,y+h,-threshold-d,w,a,b,0,ry*side);
  const lamps=[];
  const light=(x,h,d,size,color)=>{
    lamps.push([x*side,y+h,-threshold-d,size,color]);
    prop(stone,color,x*side,y+h,-threshold-d,size,size*.7,size);
  };
  const steel=0x465969,white=0xecece5,glass=0x285472,blue=0x0a8cff,amber=0xffbf48;
  // A single continuous surface keeps asphalt, paint and rubber marks coplanar.
  const surface=new T.ShaderMaterial({
    uniforms:{...uniforms,centerZ:{value:-threshold-L/2},run:{value:L},width:{value:rw.width},taxi:{value:rw.taxi},side:{value:side}},
    vertexShader:`varying vec2 pos;
      void main(){pos=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 pos;uniform float centerZ,run,width,taxi,side;
      ${noise}
      ${atmosphere}
      float band(float x,float halfWidth,float aa){return 1.-smoothstep(halfWidth-aa,halfWidth+aa,abs(x));}
      float rect(vec2 p,vec2 h,float aa){return band(p.x,h.x,aa)*band(p.y,h.y,aa);}
      float digit(vec2 p,bool eight,float aa){
        if(!eight)return max(rect(p,vec2(1.1,15.),aa),rect(p-vec2(-1.65,12.8),vec2(1.55,2.2),aa));
        return max(rect(vec2(abs(p.x)-3.6,p.y),vec2(1.05,15.),aa),
          rect(vec2(p.x,min(abs(p.y),abs(abs(p.y)-13.9))),vec2(4.5,1.1),aa));
      }
      float reciprocal(vec2 p,bool six,float aa){
        float bars=rect(vec2(p.x,min(abs(p.y),abs(abs(p.y)-13.9))),vec2(4.5,1.1),aa);
        float stem=rect(vec2(p.x+(six?3.6:-3.6),p.y),vec2(1.05,15.),aa);
        return max(max(bars,stem),six?rect(p-vec2(3.6,-7.),vec2(1.05,7.),aa):0.);
      }
      void main(){
        float x=pos.x*side,z=pos.y+run*.5,r=abs(x),d=min(z,run-z);
        vec2 p=vec2(x,z);
        float aa=clamp(length(fwidth(p))*.44,.015,1.6);
        float grain=(noise(p*5.4)-.5)*.084/(1.+aa*4.);
        float turf=noise(p*.011)*.12+noise(p*.19)*.068+.012*sin(x*.46)/(1.+aa*2.);
        vec3 c=mix(vec3(.29,.395,.204),vec3(.65,.66,.32),turf*3.4);
        float joinD=abs(mod(z-110.+420.,840.)-420.);
        float crossway=max(x<0.?999.:joinD,x-445.);
        float parallelD=abs(x-190.);
        float apron=rect(p-vec2(447.,1800.),vec2(191.,1720.),aa);
        float tx=min(parallelD,crossway);
        if(d>45.&&tx<taxi*.5+8.)c=vec3(.385,.405,.405)+.035*noise(p*.15);
        if(d>45.&&tx<taxi*.5){
          c=vec3(.274,.294,.31)+.07*noise(p*.12);
          float turn=abs(length(vec2(max(0.,51.-x),max(0.,51.-joinD)))-51.);
          float guide=min(parallelD,x>51.?joinD:turn);
          c=mix(c,vec3(1.,.72,.13),band(guide,.22,aa));
          if(abs(x-92.)<2.&&mod(x,1.)<.45)c=vec3(1.,.75,.2);
        }
        if(apron>.5){
          vec2 seam=abs(mod(p+4.,8.)-4.);
          c=vec3(.61,.62,.605)+.05*(noise(floor((p+4.)/8.))-.5)-.07*band(min(seam.x,seam.y),.06,aa);
          if(x<455.&&z<1410.)c=mix(c,vec3(.95,.69,.14),band(mod(z-360.+56.,112.)-56.,.25,aa));
          if(x>475.&&x<610.&&z>220.&&z<1430.)c*=.74;
          if(x>385.&&x<594.&&z>1420.&&z<1630.)c*=.74;
        }
        // Apron shadows share the sun direction of the parked aircraft.
        c*=1.-.25*rect(p-vec2(516.+side*12.,810.),vec2(59.,600.),aa+2.);
        c*=1.-.32*rect(p-vec2(476.+side*22.,2080.),vec2(74.,340.),aa+2.);
        vec2 pole=p-vec2(358.,1540.);
        c*=1.-.30*band(pole.y+.68*side*pole.x,10.,aa+1.)*band(side*pole.x-48.,48.,aa+1.);
        c*=1.-.29*band(length(pole-vec2(91.*side,-62.)),19.,aa+2.);
        if(d>-145.&&r<width*.5+15.){
          float streak=noise(vec2(x*1.1,z*.011))-.5;
          float panel=noise(floor(vec2(x/3.75,z/110.)));
          c=vec3(.242,.257,.278)+.028*streak+.038*panel+.026*noise(p*.12);
          if(r>width*.5)c+=.106;
          if(d<0.){
            float chevron=band(mod(d-r*.61,30.)-13.,1.35,aa);
            if(r<24.)c=mix(c,vec3(.96,.65,.13),chevron);
          }else if(r<width*.5){
            float white=band(r-29.45,.455,aa);
            if(d<2.)white=1.;
            if(d>6.&&d<36.&&r>1.6&&r<28.)white=max(white,band(mod(r-1.6,3.3)-.92,.92,aa));
            if(d>86.)white=max(white,band(x,.46,aa)*band(mod(z,60.)-38.,15.,aa));
            if(z<90.)white=max(white,max(digit(vec2(pos.x+5.,z-62.),false,aa),digit(vec2(pos.x-5.,z-62.),true,aa)));
            if(z>run-90.)white=max(white,max(reciprocal(vec2(5.-pos.x,d-62.),false,aa),reciprocal(vec2(-5.-pos.x,d-62.),true,aa)));
            if(d<940.){

              white=max(white,rect(vec2(r-13.,d-400.),vec2(3.8,28.),aa));
              float marks=band(mod(d+75.,150.)-75.,11.,aa);
              if(d>120.&&abs(d-450.)>24.) {
                float n=d<380.?3.:d<705.?2.:1.;
                if(r>9.&&r<9.+3.*n)white=max(white,marks*band(mod(r,3.)-1.,.95,aa));
              }
            }
            c=mix(c,vec3(.93,.929,.883)+streak*.055,white*.97);
            float contact=smoothstep(80.,445.,d)*(1.-smoothstep(740.,1680.,d));
            float rubber=exp(-pow(abs(r-5.1)/3.,2.))+.34*exp(-r*.19);
            c*=1.-rubber*(.1+.39*contact)*(.55+noise(vec2(x*6.,z*.014))*.57);
          }
        }
        c=shadeCloud(c+grain,vec2(pos.x,centerZ-pos.y));
        float range=length(cameraPosition-vec3(pos.x,0.,-pos.y+centerZ));
        float gap=aircraft.z-centerZ+pos.y;
        float cone=exp(-pow(abs(pos.x-aircraft.x)/(14.+max(0.,gap)*.145),2.));
        float landing=beam*cone*smoothstep(8.,44.,gap)*(1.-smoothstep(66.,196.,gap));
        float apronLights=apron*exp(-abs(x-411.)*.014)*(.64+.36*cos((z-414.)*.0561));
        float edgePool=exp(-abs(r-30.)*.46-abs(mod(z+30.,60.)-30.)*.22);
        vec3 dark=c*vec3(.205,.273,.375)+vec3(.018,.022,.042);
        dark+=landing*c*vec3(1.17,1.12,1.01);
        dark+=apronLights*vec3(.34,.235,.14)+edgePool*vec3(.3,.288,.22);
        c=mix(c*(1.-.35*cover),dark,nightfall);
        if(r<45.){
          float lanes=exp(-abs(r-30.)*.6)+.48*exp(-r*.7);
          c+=rainfall*lanes*vec3(.19,.21,.25)*noise(vec2(x*4.,z*.061));
        }
        gl_FragColor=vec4(mix(c,airColor(),obscured(range)*smoothstep(160.,2400.,range)),1.);
      }`
  });
  const ground=mesh(scene,new T.PlaneGeometry(1500,L+600),surface,0,y,-threshold-L/2);
  ground.rotation.x=-Math.PI/2;
  // Sloping sea wall, perimeter road and boundary trees.
  block(0,-y*.52-.11,L/2,1500,y*1.04,L+600,0x887d69);
  for(const sign of [-1,1]){
    block(sign*682,.01,L/2,8,.03,L+510,0x6c7170);
    for(let i=0;i<410;i++)pine(sign*(695+random()*51),y-.2,-threshold+200-random()*(L+400),6+random()*14);
    for(let i=0;i<330;i++){
      const s=2+random()*5;
      prop(stone,0x817e72,sign*(750+random()*8),0,-threshold+300-random()*(L+600),s,s,s);
    }
    for(let d=0;d<=L;d+=60){
      light(sign*31,.42,d,.38,d>L-600?amber:white);
      block(sign*31,.19,d,.13,.38,.13,steel);
      light(190+sign*16,.34,d,.37,blue);
    }
    for(let d=300;d<L;d+=300){
      block(sign*53,1.2,d,3,2.4,.24,0x1b2022);
      block(sign*52.95,1.4,d-.14,.44,1.2,.05,white);
    }
  }
  for(let d=0;d<L;d+=15)light(0,.04,d,.19,d>L-300?0xff3424:white);
  for(let x=-29;x<30;x+=3){
    light(x,.26,0,.4,0x2aff90);
    light(x,.26,L,.4,0xff4435);
  }
  // Offshore approach light trestles and two crossbars.
  for(let d=30;d<=900;d+=30){
    const w=d===300||d===600?30:6;
    block(0,-y/2,-d,.55,y+.7,.55,0x854d32);
    block(0,.22,-d,w,.36,.46,steel);
    for(let x=-w/2;x<=w/2;x+=1.5)light(x,.62,-d,.39,0xfff7cb);
  }
  for(let i=0;i<4;i++)block(-54-i*8,.72,355,1.9,1.1,.94,i<2?0xff3b26:white);
  // Passenger concourse, sawtooth skylights and double-height curtain wall.
  block(516,10,820,92,20,1200,0xb6bdbb);
  for(let i=0;i<50;i++){
    const d=232+i*24;
    block(465,12,d,12,15,23.9,glass);
    block(459,11,d,1,1,24,white);
    for(let j=0;j<4;j++)block(458.7,11,d-12+j*6,.7,18,.52,0x9aacb4);
    block(505,21,d,118,2.1,24.5,white,.0);
    block(504,22.2,d,74,1.1,7,0x789ca9);
    block(448,12,d-11,1,22,1,steel);
  }
  for(let i=0;i<10;i++){
    const d=360+112*i;
    for(const off of [-12,-1]){
      block(439,7.8,d+off,44,4.1,4.8,0xd4dbdd);
      block(439,8,d+off-2.42,41,2,.18,glass);
      block(419,4.6,d+off,3,9.2,4.9,steel);
    }
    block(409,7.5,d-15,17,3.7,4.7,0xa9b6bd,.38);
    if(i%3!==1){
      const sc=i%3===2?.69:1;
      for(const offset of [0,-6,6]){
        const axle=375+(offset===0?25:-4)*sc;
        block(axle,3.4*sc,d+offset*sc,.9*sc,6.6*sc,.9*sc,steel);
        block(axle,.8*sc,d+offset*sc,2.4*sc,1.6*sc,1.7*sc,0x222734);
      }
    }
    if(i%3!==1)stands.push({x:side*375,z:-threshold-d,heading:-side*Math.PI/2,scale:i%3===2?.69:1});
    for(let j=0;j<4;j++){
      const x=396+random()*35;
      block(x,1.2,d+39+j*4,6,2.4,2.5,j%2?amber:white);
      block(x-2,1.65,d+39+j*4,1.3,1.2,2.55,steel);
    }
    block(414,15,d+54,.64,30,.64,steel);
    block(414,30,d+54,1.2,2.5,6,white);
  }
  // Flared control tower, rooftop aerials and radar dish.
  const tower=(h,rt,rb,a,color)=>prop(new T.CylinderGeometry(rt,rb,a,12),color,side*358,y+h,-threshold-1540,1,1,1);
  tower(36,7,11,72,0xd6d3c7);
  tower(73,16,7,9,steel);
  tower(79,18,16,4,white);
  tower(85,20,16,9,0x214965);
  tower(90,21,21,2,white);
  tower(96,1,1,12,steel);
  block(358,102,1540,2,4,14,white);
  light(358,105,1540,1,0xff3000);
  for(let i=0;i<4;i++){
    const d=1830+175*i;
    block(476,19,d,138,38,150,0xc5c6bd);
    block(406,16,d,3,32,124,steel);
    block(476,39,d,147,3,157,0xe2e6df);
    for(let j=-5;j<=5;j++){
      block(404,16,d+j*11,1.25,32,.74,0x93a6b2);
      block(404,22,d+j*11+4,1.3,3.5,8,0x7094a1);
    }
  }
  const tank=new T.CylinderGeometry(25,25,16,24);
  for(let k=0;k<8;k++)prop(tank,white,side*(340+80*(k%2)),y+8,-threshold-2660-80*Math.floor(k/2),1,1,1);
  // Runway guard signs, windsocks and illuminated taxiway turns.
  for(let i=0;i<5;i++){
    const d=110+i*840;
    for(let s of [-1,1]){
      block(86,1,d+21*s,5,1.85,.55,0xd83d25);
      block(90,1,d+21*s,2.9,1.85,.55,amber);
      for(let x=42;x<190;x+=12)light(x,.28,d+s*16,.27,blue);
    }
  }
  for(let d of [235,2110,3250]){
    block(-92,5,d,.25,10,.25,white);
    for(let j=0;j<6;j++)block(-91.6+j*.76,10-j*.14,d,.79,1.18-.13*j,1.18-.13*j,j%2?white:0xff5920);
  }
  // Camera-facing light halos stay legible on final without enlarging the housings.
  const daylightCount=lamps.length;
  for(let j=0;j<164;j++)for(const h of [7,15])
    lamps.push([side*457.8,y+h,-threshold-230-j*7.25,.61,j%6?0xffc979:0xa4dfff]);
  for(let j=0;j<10;j++)lamps.push([414*side,y+30,-threshold-414-112*j,1.4,0xffe4a0]);
  for(let j=0;j<12;j++)lamps.push([side*(340+j*3),y+85,-threshold-1523,.65,0x8efaff]);
  const glow=new T.ShaderMaterial({
    uniforms:{...uniforms,dayCount:{value:daylightCount}},
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 q;varying vec3 tint;varying float strength;
      uniform float nightfall,dayCount;
      void main(){
        vec4 v=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        float r=instanceMatrix[0][0];
        q=position.xy*2.;
        v.xy+=q*(r*2.1+min(4.,abs(v.z)*.0024))*(1.+nightfall*.66);
        v.z+=r*1.2;
        tint=instanceColor;
        strength=smoothstep(0.,.34,r)*(1.-smoothstep(1200.,3900.,-v.z));
        strength*=float(gl_InstanceID)>=dayCount?nightfall:1.+nightfall*.85;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`varying vec2 q;varying vec3 tint;varying float strength;
      void main(){
        float rr=dot(q,q);
        gl_FragColor=vec4(tint,.88*strength*(exp(-rr*19.)+.24*exp(-rr*4.)));
      }`
  });
  const lights=new T.InstancedMesh(new T.PlaneGeometry(1,1),glow,lamps.length);
  lamps.forEach(([x,h,z,r,color],i)=>{
    lights.setMatrixAt(i,new T.Matrix4().makeScale(r,r,r).setPosition(x,h,z));
    lights.setColorAt(i,new T.Color(color));
  });
  scene.add(lights);
}
