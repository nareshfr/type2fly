'use strict';

// A nested lattice follows the route in the same 480 m increments as
// the buildings. All resolutions share the complete transverse edge.
// Only the longitudinal stride changes, with a gradual collapse of odd rows.
function alpineTerrain(T,scene,weather,quality,seed){
  const uniforms=weather.uniforms;
  const foundations=new Float32Array(4*4);
  uniforms.footings={value:foundations};
  uniforms.footingCount={value:0};
  uniforms.alpineOrigin={value:0};
  uniforms.alpineSeed={value:AfterlightWorld.randomStream(seed,681)()};
  const material=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:`
      uniform sampler2D grain;
      uniform float alpineOrigin,alpineSeed,frostFront;
      uniform vec4 footings[4];
      uniform int footingCount;
      varying vec3 world,land;
      varying float ice,shadow,banked;
      // Smooth lattice interpolation. The longest octave repeats every
      // 245760 m. Shear the ridges and bend gullies into the valley.
      vec4 field(vec2 p){
        vec2 a=p*256.;
        vec2 f=fract(a);
        return textureLod(grain,(floor(a)+.5+f*f*(3.-2.*f))/256.,0.);
      }
      float ridge(float a){return 1.-abs(a*2.-1.);}
      float height(vec2 xz,float ahead,out float lake){
        vec2 p=xz/245760.+vec2(alpineSeed,.174);
        vec4 low=field(p);
        vec4 folds=field(p*4.);
        float swing=sin(p.y*6.2831853*48.+alpineSeed*24.+.9*(low.g-.5));
        float basin=smoothstep(-.59,.71,swing+.74*(low.g-.5));
        float width=225.+basin*566.+(low.r-.5)*187.+(folds.g-.5)*112.;
        float shore=max(186.,width-sign(xz.x)*(low.a-.5)*215.);
        float reach=abs(xz.x)-shore;
        float lift=smoothstep(1730.,4560.,ahead);
        float rise=max(0.,reach)+lift*(854.+784.*low.g);
        vec2 v=p+((folds.xy-.5)*65.+(low.yz-.5)*368.)/245760.;
        v.y+=v.x*.47;
        vec4 baseFold=field(v);
        vec4 a=field(v*2.), b=field(v*4.);
        vec4 c=field(v*8.), e=field(v*16.), f=field(v*32.);
        float scar=ridge(baseFold.g)*.57+ridge(a.r)*.255+ridge(b.g)*.103+ridge(c.a)*.048+ridge(e.g)*.024;
        float range=pow(scar,1.74)*(.43+.68*low.r);
        float shoulder=1.-exp(-rise*.00079);
        float massif=shoulder*(105.+1630.*range);
        massif+=smoothstep(0.,225.,rise)*(43.*(ridge(c.g)-.5)+20.*(ridge(e.b)-.5)+11.*(f.a-.5));
        float apron=smoothstep(-99.,172.,reach)*(.23+.77*folds.r);
        float valley=-158.+48.*low.b+24.*folds.a+13.*c.b;
        float tide=smoothstep(.32,.76,basin+.29*(low.b-.5));
        float crevasse=ridge(field(vec2(p.x*64.+p.y*8.,p.y*16.)+e.bg*.003).a);
        float serac=smoothstep(.28,.66,low.r)*smoothstep(.19,.8,folds.b);
        valley+=8.*ridge(e.r)+(7.+18.*serac)*crevasse+5.*f.g;
        valley+=25.*low.g+14.*ridge(c.g);
        lake=tide*(1.-smoothstep(-45.,45.,reach+32.*(e.b-.5)))*(1.-lift);
        float base=mix(valley,-111.,lake);
        float h=base+apron*46.+massif;
        return mix(min(-61.,base),h,max(smoothstep(176.,209.,abs(xz.x)),lift));
      }
      void main(){
        vec3 at=(modelMatrix*vec4(position,1.)).xyz;
        float ahead=cameraPosition.z-at.z;
        float stride=uv.x;
        at.z+=uv.y*stride*smoothstep(stride*108.,stride*146.,ahead);
        ahead=cameraPosition.z-at.z;
        vec2 p=vec2(at.x,at.z-alpineOrigin);
        float h=height(p,ahead,ice);
        float spare;
        float dx=4.+abs(at.x)*.008;
        float dz=6.+smoothstep(800.,3700.,ahead)*13.;
        float hx=height(p+vec2(dx,0.),ahead,spare);
        float hz=height(p+vec2(0.,dz),ahead-dz,spare);
        // Broad terrain occlusion from two samples towards the cloud break.
        float ridge1=height(p+vec2(-154.,47.),ahead-47.,spare)-h;
        float ridge2=height(p+vec2(-477.,146.),ahead-146.,spare)-h;
        shadow=smoothstep(.27,.86,max(ridge1/154.,ridge2/477.));
        land=normalize(vec3((h-hx)/dx,1.,(h-hz)/dz));
        // Meet the flooded district exactly at its water datum.
        float inland=frostFront-at.z;
        at.y=mix(-59.,h,smoothstep(0.,155.,inland));
        ice=max(ice,1.-smoothstep(20.,190.,inland));
        // Wind deposits the deepest banks at the lee of a retaining wall.
        banked=0.;
        for(int i=0;i<footingCount;i++){
          vec4 f=footings[i];
          float dx=abs(at.x)-(at.x>0.?f.z:f.w);
          if(f.x>1.5)dx=max(0.,(f.z-at.x)*sign(f.z)-27.);
          vec2 offset=vec2(dx,at.z-f.y);
          if(f.x==1.)offset.x*=.38;
          vec2 q=offset/vec2(46.,f.x>1.5?96.:47.);
          banked=max(banked,exp(-dot(q,q))*(1.-smoothstep(650.,1200.,ahead)));
        }
        at.y+=banked*min(max(-60.-at.y,0.),29.+12.*land.y);
        world=at;
        gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
      }`,
    fragmentShader:weather.atmosphere+`
      varying vec3 world,land;
      varying float ice,shadow,banked;
      void main(){
        vec3 sight=world-cameraPosition;
        float d=length(sight);
        vec3 ray=sight/d;
        vec3 p=stable(world);
        vec2 uv=vec2(p.x+.47*p.y+.5*p.z,p.z+.71*p.y);
        vec3 a=texture2D(grain,uv/15360.).rgb;
        vec3 b=texture2D(grain,uv/3840.+.004*a.rg).rgb;
        vec3 c=texture2D(grain,uv/960.+.004*b.rg).rgb;
        vec3 grit=texture2D(grain,uv/240.).rgb;
        vec3 n=normalize(land);
        vec3 face=normalize(cross(dFdx(world),dFdy(world)));
        float cavity=clamp(dot(face-n,vec3(.36,.7,-.2)),-.28,.28);
        float crag=smoothstep(.07,.69,1.-n.y);
        vec2 cliff=vec2(p.z+.31*p.x+.23*p.y,p.y+.19*p.x);
        float bands=texture2D(grain,cliff/vec2(3840.,720.)+.004*b.gr).g;
        float flutes=texture2D(grain,cliff/vec2(960.,5120.)+.003*c.rg).r;
        float strata=(bands-.5)*.54+(flutes-.5)*.55+(c.g-.5)*.57+(b.g-.5)*.45;
        float altitude=smoothstep(50.,1450.,p.y);
        float slope=n.y+.075*n.x+.14*altitude+.17*cavity;
        float drift=(a.b-.5)*.27+(b.r-.5)*.21+(c.r-.5)*.17+(grit.g-.5)*.1;
        float couloir=texture2D(grain,cliff/vec2(320.,2710.)+.005*c.bg+.017*b.gb).r;
        float rockfall=.24*strata+.18*(couloir-.5);
        float snow=smoothstep(.619,.827,slope+drift+rockfall);
        vec3 normal=normalize(n+(.105+.30*crag)*(b-.5)+.19*(c-.5)+.09*(grit-.5));
        float sun=max(0.,dot(normal,normalize(vec3(-.79,.63,.28))));
        float shade=smoothstep(.05,.82,a.g*.55+b.b*.21+.19+.17*n.x);
        float cloudCover=texture2D(grain,vec2(p.x+clock*6.,p.z)/30720.,1.15).b;
        float light=.076+.60*sun+.13*normal.y+.13*shade+.26*cavity;
        light*=.74+.41*smoothstep(.28,.64,cloudCover);
        vec3 stone=mix(vec3(.074,.115,.167),vec3(.374,.392,.425),clamp(.16+strata+.34*a.b+.2*couloir,0.,1.));
        vec3 powder=mix(vec3(.226,.315,.404),vec3(.99,.994,1.),light);
        powder*=.94+.08*grit.r+.055*c.b;
        vec3 color=mix(stone*(.52+.76*light),powder,snow);
        // Longitudinal glacier fractures and lateral pressure cracks.
        vec2 seam=p.xz+22.*(a.gb-.5)+7.*(b.gr-.5)+2.5*(c.rb-.5);
        float cut=abs(texture2D(grain,seam/vec2(1350.,7680.)).r-.5);
        float crack=abs(texture2D(grain,seam/15360.).g-.5);
        float fissure=(1.-smoothstep(.001,.054,cut))*smoothstep(.21,.77,b.g);
        float shelf=1.-smoothstep(-88.,-16.,p.y);
        vec2 veinUV=vec2(seam.x+.125*seam.y,seam.y);
        float fault=texture2D(grain,veinUV/vec2(384.,3840.)+.003*c.rg).b;
        float fault2=texture2D(grain,veinUV/vec2(160.,1920.)+.002*grit.rg).g;
        float abrasion=(fault-.5)*.45+(fault2-.5)*.19;
        vec3 glacier=mix(powder*(.84+.14*face.y+.084*strata),vec3(.104,.311,.392),.06+.19*drift+fissure*.58);
        glacier*=.81+.3*max(0.,dot(face,normalize(vec3(-.85,.73,.27))));
        glacier+=vec3(.67,.82,.89)*abrasion*(.27+.45*(1.-n.y)+.39*b.b);
        glacier-=.14*smoothstep(.73,.95,fault)*smoothstep(.43,.82,b.r);
        float rime=smoothstep(.51,.68,.46*a.r+.28*b.r+.18*c.g+.09*grit.b-.13*abrasion);
        float spec=pow(1.-abs(dot(ray,normal)),3.);
        vec3 lake=mix(vec3(.132,.25,.322)+.16*b.b,vec3(.566,.686,.751),spec);
        float frost=texture2D(grain,vec2(p.x+clock*5.,p.z)/vec2(8800.,640.)+.002*b.rb).b;
        lake+=.33*(1.-smoothstep(.001,.014,crack))*b.b+.11*(frost-.5);
        lake*=.77+.27*cloudCover+.19*shade;
        lake=mix(lake,powder,rime*.91);
        color=mix(color,mix(glacier,lake,ice),shelf);
        color=mix(color,powder*(.69+.23*grit.g),smoothstep(.06,.81,banked+drift*.2));
        float shelter=visibleSky(world+vec3(0.,2.,0.));
        color*=mix(vec3(1.),vec3(.58,.69,.81),shadow);
        color*=1.-.39*(1.-shelter)*(1.-smoothstep(240.,510.,d));
        float spindrift=texture2D(grain,vec2(p.x-clock*11.,p.z)/vec2(10240.,1920.)+.002*a.rg).r;
        color+=.13*spindrift*shelf*(.25+squall)*smoothstep(.28,.73,b.g);
        vec3 result=alpineAir(color,ray,d);
        if(winter<1.)result=mix(skyColor(ray),result,smoothstep(0.,.42,winter));
        gl_FragColor=vec4(graded(result,gl_FragCoord.xy/viewport.xy),1.);
      }`
  });
  material.onBeforeRender=weather.bindShadow;
  const cols=quality==='low'?128:quality==='medium'?192:256;
  const rows=quality==='low'?40:80;
  const levels=[rows,rows/2,rows/4,rows/8].map(n=>{
    const geo=new T.PlaneGeometry(2,480,cols,n);
    const {position,uv}=geo.attributes;
    for(let i=0;i<position.count;i++){
      const x=position.getX(i), row=Math.floor(i/(cols+1));
      position.setXYZ(i,x*565+Math.pow(x,5)*5700,0,-480*row/n);
      uv.setXY(i,480/n,row%2);
    }
    return geo;
  });
  const pool=Array.from({length:19},()=>{
    const mesh=new T.Mesh(levels[0],material);
    mesh.frustumCulled=false;
    mesh.visible=false;
    scene.add(mesh);
    return mesh;
  });
  return (world,active)=>{
    const base=world.distance-world.offset;
    uniforms.alpineOrigin.value=base%245760;
    let count=0;
    if(active)for(const {data} of world.slots){
      const f=data.foundation;
      if(!f)continue;
      const z=data.position.z-f[1];
      if(z+world.offset>440 || z+world.offset< -1680)continue;
      foundations.set(f,4*count);
      foundations[4*count+1]=z;
      count++;
    }
    uniforms.footingCount.value=count;
    for(let i=0;i<pool.length;i++){
      const mesh=pool[i];
      const start=i*480;
      mesh.visible=active && base+start>=Whiteout.first*480;
      if(!mesh.visible)continue;
      const d=start-world.offset;
      let level=0;
      while(level<3 && d>=146*480/rows*2**level)level++;
      mesh.geometry=levels[level];
      mesh.position.z=-start;
      mesh.renderOrder=1+i;
    }
  };
}
