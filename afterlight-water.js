'use strict';

// Two fluted sheets sharing a lip, followed by crossed fans of spray.
// Parameter t is time since leaving the sill, so height falls as t squared.
function reclaimedCascade(T){
  const vertices=[],uv=[],layer=[];
  function strip(nx,ny,kind,point){
    for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
      for(const [i,j] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
        const u=(x+i)/nx,t=(y+j)/ny;
        vertices.push(...point(u,t));
        uv.push(u,t);
        layer.push(kind);
      }
    }
  }
  for(let k=0;k<2;k++)strip(32,24,k,(u,t)=>[
    (u-.5)*(.72+t*.27),
    .5-t*t,
    -.48+t*(.68+k*.1)+Math.sin(u*49+k*3)*(.015+t*.053)
  ]);
  for(let i=0;i<3;i++)strip(1,1,2+i,(u,t)=>[
    u-.5,-.5+t*.36,.10+i*.112+(u-.5)*(.28-i*.28)
  ]);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('sheet',new T.Float32BufferAttribute(layer,1));
  g.computeVertexNormals();
  return g;
}

function reclaimedCascadeMaterial(T,weather){
  const m=new T.ShaderMaterial({
    uniforms:weather.uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
    vertexShader:`
      varying vec3 point,flow;
      varying vec2 scale;
      attribute float sheet;
      uniform float clock;
      void main(){
        flow=vec3(uv,sheet);
        scale=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
        vec3 p=position;
        if(sheet>1.)p.x*=1.86;
        else p.x+=.004*uv.y*sin(uv.x*32.+clock*2.+sheet);
        point=(modelMatrix*instanceMatrix*vec4(p,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader:weather.atmosphere+`
      varying vec3 point,flow;
      varying vec2 scale;
      void main(){
        vec3 sight=point-cameraPosition;
        float d=length(sight),t=flow.y,layer=flow.z;
        vec2 p=flow.xy;
        float alpha,foam;
        if(layer<2.){
          float age=t*sqrt(scale.y*.204)-clock;
          float column=p.x*scale.x+scale.y*.78;
          float bend=texture2D(grain,vec2(column*.017,age*.023)).r-.5;
          float x=column+bend*(.26+t*min(4.2,scale.x*.127))+sin(column*.59+t*4.+layer)*t*.45;
          float bed=texture2D(grain,vec2(x*.012,layer*.3+clock*.00034)).r;
          float ribbon=texture2D(grain,vec2(x*.031,age*.009+layer*.41)).g;
          float lace=texture2D(grain,vec2(x*.088,age*.048)).r;
          float spray=texture2D(grain,vec2(x*.18,age*.13)).g;
          float field=bed*.32+ribbon*.32+lace*.23+spray*.13;
          float gap=texture2D(grain,vec2(x*.0019,clock*.00014)).b;
          field+=.39*(gap-.5)+.12*(bed-.5);
          float edge=1.-smoothstep(.255,.445,abs(p.x-.5)+.27*(.54-field));
          foam=smoothstep(.26,.82,field+.09*t);
          alpha=edge*smoothstep(.26,.72,field+t*.025)*(.94-.39*layer);
          alpha*=1.-smoothstep(.91,1.06,t)*.47;
        }else{
          // Advect eddies upwards and away from the impact.
          p.x-=sign(p.x-.5)*.11*t;
          float puff=texture2D(grain,p*.027+vec2(layer*.22+clock*.002,-clock*.008)).r;
          float billow=texture2D(grain,p*.067-vec2(clock*.004,clock*.017)).g;
          float r=length(vec2((flow.x-.5)*1.87,t*(1.09-.35*puff)));
          alpha=(1.-smoothstep(.07,.91,r+.48*(.5-puff)+.24*(.5-billow)))*(.39+.65*billow);
          foam=.67+.28*puff;
        }
        float sky=visibleSky(point+vec3(0.,2.,1.));
        vec3 color=mix(vec3(.22,.355,.37),vec3(.879,.921,.92),foam)*(.70+.27*sky);
        color+=vec3(.13,.088,.036)*sunPatch(point)*sky;
        gl_FragColor=vec4(graded(aerial(color,sight/d,d),gl_FragCoord.xy/viewport.xy),
          alpha*(1.-smoothstep(740.,1130.,d)));
      }`
  });
  m.onBeforeRender=weather.bindShadow;
  return m;
}

// The local Three subset exposes framebuffer copies but no target constructor.
// Render just structural silhouettes into the lower corner before the main
// clear. A single small shared texture serves every visible canal section.
function reclaimedMirror(T,renderer,scene,weather,quality){
  const eye=new T.PerspectiveCamera();
  const direction=new T.Vector3(),uniforms=weather.uniforms;
  eye.layers.set(1);
  const matrix=new T.Matrix4();
  uniforms.mirrorMatrix={value:matrix};
  uniforms.mirrorMap={value:null};
  uniforms.mirrorStrength={value:0};
  const clear=new T.Color();
  const proxy=new T.ShaderMaterial({
    uniforms:{...uniforms,datum:{value:-59}},
    vertexShader:`
      varying vec3 point,albedo;
      #ifndef USE_INSTANCING
        ${alpineHeightField}
      #endif
      void main(){
        #ifdef USE_INSTANCING
        vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
        point=p.xyz;
        albedo=pow(instanceColor,vec3(.45))*(.53+.31*max(0.,normal.z));
        #else
        vec4 p=modelMatrix*vec4(position,1.);
        float ice,cleft;
        p.y=height(vec2(p.x,p.z-alpineOrigin),cameraPosition.z-p.z,ice,cleft);
        point=p.xyz;
        albedo=mix(vec3(.14,.19,.25),vec3(.62,.68,.74),smoothstep(0.,850.,p.y));
        #endif
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      uniform float datum;
      varying vec3 point,albedo;
      void main(){
        if(point.y < datum)discard;
        float haze=smoothstep(110.,datum< -100.?2900.:860.,length(point-cameraPosition));
        gl_FragColor=vec4(mix(albedo,vec3(.59,.68,.73),haze),1.);
      }`
  });
  return (camera,datum=-59)=>{
    proxy.uniforms.datum.value=datum;
    const strength=quality==='low'?0:uniforms.reclaimed.value;
    uniforms.mirrorStrength.value=strength;
    if(!strength)return;
    const ratio=renderer.getPixelRatio(),target=renderer.domElement;
    const resolution=quality==='high'?448:288;
    const w=Math.max(1,Math.min(target.width,Math.round(resolution*Math.min(1,target.width/target.height))));
    const h=Math.min(target.height,Math.ceil(w*target.height/target.width));
    const map=uniforms.mirrorMap;
    if(!map.value || map.value.image.width!==w || map.value.image.height!==h){
      map.value?.dispose();
      map.value=new T.DataTexture(new Uint8Array(w*h*4),w,h,T.RGBAFormat);
      map.value.minFilter=map.value.magFilter=T.LinearFilter;
      map.value.needsUpdate=true;
    }
    eye.copy(camera);
    eye.layers.set(1);
    eye.far=datum< -100.?3400:920;
    eye.updateProjectionMatrix();
    eye.position.y=2*datum-camera.position.y;
    camera.getWorldDirection(direction);
    direction.y*=-1;
    eye.lookAt(direction.add(eye.position));
    eye.updateMatrixWorld();
    matrix.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse);
    const shadows=renderer.shadowMap.enabled;
    const material=scene.overrideMaterial;
    renderer.getClearColor(clear);
    scene.overrideMaterial=proxy;
    renderer.shadowMap.enabled=false;
    renderer.setViewport(0,0,w/ratio,h/ratio);
    try {
      renderer.setClearColor(0xb0bbc2);
      renderer.render(scene,eye);
      renderer.copyFramebufferToTexture(map.value);
    } finally {
      renderer.setClearColor(clear);
      renderer.setViewport(0,0,target.width/ratio,target.height/ratio);
      renderer.shadowMap.enabled=shadows;
      scene.overrideMaterial=material;
    }
  };
}
