// A deterministic, seekable impact. All particle motion comes from the replay clock.
function createImpact(T,scene,noise){
  const root=new T.Group();
  root.visible=false;
  scene.add(root);
  const quad=new T.PlaneGeometry(1,1);
  const flash=new T.PointLight(0xff862b,0,132,1.3);
  root.add(flash);
  flash.position.y=16;
  let seed=1478;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const puffs=Array.from({length:52},(_,i)=>{
    const a=i*2.4,r=rand(),smoke=i>=27;
    const material=new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      uniforms:{noiseMap:{value:noise},age:{value:0},offset:{value:rand()},mist:{value:0},smoke:{value:+smoke}},
      vertexShader:`varying vec2 st;
        void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform sampler2D noiseMap;
        uniform float age,offset,mist,smoke;
        varying vec2 st;
        void main(){
          vec2 q=st-.5,p=st*.44+vec2(offset,-age*.14);
          vec3 n=texture2D(noiseMap,p).rgb;
          p+=.076*n.gb;
          float f=texture2D(noiseMap,p).r+.21*texture2D(noiseMap,p*2.9).g+.09*n.b;
          float cloud=1.-smoothstep(.21,.45,length(q)-.36*(f-.65));
          float heat=clamp(1.43-age*1.32-length(q)*1.5+(f-.61)*1.43,0.,1.);
          vec3 ash=mix(vec3(.045,.042,.048),vec3(.36,.34,.33),smoothstep(.32,1.,f+q.y*.33));
          ash=mix(ash,vec3(.46,.67,.78)+.29*f,mist);
          vec3 fire=mix(ash,vec3(.99,.19,.012),smoothstep(.08,.43,heat));
          fire=mix(fire,vec3(1.,.74,.07),smoothstep(.38,.83,heat));
          fire=mix(fire,vec3(1.,.99,.83),smoothstep(.77,1.,heat));
          float opacity=cloud*smoothstep(0.,.09,age)*(1.-smoothstep(.52,1.,age));
          gl_FragColor=vec4(mix(fire,ash,smoke),opacity*(.96-.21*smoke));
        }`
    });
    const item=new T.Mesh(quad,material);
    root.add(item);
    return {item,smoke,delay:i===0?0:rand()*(smoke?.63:.29),life:smoke?3+rand():1.1+rand()*1.3,
      radius:9+rand()*15,dx:Math.cos(a)*r*36,dz:Math.sin(a)*r*27,dy:(smoke?18:6)+rand()*32};
  });
  const count=168;
  const sparks=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:0xffba46}),count);
  sparks.frustumCulled=false;
  const dummy=new T.Object3D(),up=new T.Vector3(0,1,0),vel=new T.Vector3();
  const shards=Array.from({length:count},()=>{
    const a=rand()*6.28,speed=rand()*55+8;
    return [speed*Math.cos(a),rand()*39+2,speed*Math.sin(a)-12,.04+rand()*.21,rand()*.2];
  });
  root.add(sparks);
  const shock=new T.Mesh(new T.RingGeometry(.96,1,96),new T.MeshBasicMaterial({color:0xffd6a3,transparent:true,opacity:.28,depthWrite:false,side:T.DoubleSide}));
  shock.rotation.x=-Math.PI/2;shock.position.y=.5;root.add(shock);
  return (t,camera,x,y,z,water)=>{
    root.visible=t>=0;
    if(!root.visible)return;
    root.position.set(x,y,z);
    flash.intensity=6800*Math.exp(-t*3);
    shock.scale.setScalar(6+90*t);
    shock.material.opacity=.32*Math.max(0,1-t*1.6);
    for(const {item,smoke,delay,life,radius,dx,dy,dz} of puffs){
      const age=(t-delay)/life;
      item.visible=age>=0&&age<1;
      if(!item.visible)continue;
      const f=1-Math.exp(-age*6);
      const spray=water&&smoke&&dy<35;
      item.material.uniforms.mist.value=Number(spray);
      item.material.uniforms.age.value=age;
      item.scale.setScalar(radius*(.33+f*1.55+age*.64));
      item.position.set(dx*f+age*8,3+dy*(spray?Math.sin(age*3.14):age)+f*6,dz*f-13*f);
      item.quaternion.copy(camera.quaternion);
    }
    shards.forEach(([vx,vy,vz,w,delay],i)=>{
      const a=t-delay,h=4+vy*a-9.81*a*a;
      dummy.position.set(vx*a,h,vz*a);
      vel.set(vx,vy-19.62*a,vz).normalize();
      dummy.quaternion.setFromUnitVectors(up,vel);
      if(a<0||h<0)dummy.scale.setScalar(0);
      else dummy.scale.set(w,w*14/(1+2*a),w);
      dummy.updateMatrix();sparks.setMatrixAt(i,dummy.matrix);
    });
    sparks.instanceMatrix.needsUpdate=true;
  };
}
