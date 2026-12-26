'use strict';

// Bake a repeating patch of eroded relief once, when the alpine route
// enters view. Wrap the neighbours as well as the texture at the edges.
function alpineRelief(T) {
  const size=256, count=size*size;
  const h=new Float32Array(count), delta=new Float32Array(count);
  const flux=new Float32Array(count), channels=new Float32Array(count);
  const random=AfterlightWorld.randomStream(717,303);
  const index=(x,y)=>(x&255)+((y&255)<<8);
  const mix=(a,b,t)=>a+(b-a)*t*t*(3-2*t);
  for(let n=4;n<=128;n*=2){
    const grid=Float32Array.from({length:n*n},random);
    const at=(x,y)=>grid[(x%n)+(y%n)*n];
    for(let i=0;i<count;i++){
      const x=(i&255)*n/size,y=(i>>8)*n/size;
      const u=x|0,v=y|0;
      const z=mix(mix(at(u,v),at(u+1,v),x-u),mix(at(u,v+1),at(u+1,v+1),x-u),y-v);
      h[i]+=(.36-Math.abs(z-.5))*Math.pow(4/n,.87);
    }
  }
  // Accumulate runoff down the steepest gradient. Incise the converging
  // channels, deposit sediment below, and relax unstable slopes.
  const downstream=new Int32Array(count);
  for(let pass=0;pass<5;pass++){
    for(let i=0;i<count;i++){
      const x=i&255,y=i>>8;
      let dest=i;
      for(let k=0;k<4;k++){
        const j=index(x+(k===0)-(k===1),y+(k===2)-(k===3));
        if(h[j]<h[dest])dest=j;
      }
      downstream[i]=dest;
    }
    flux.fill(1);
    for(let step=0;step<12;step++){
      delta.fill(1);
      for(let i=0;i<count;i++)if(downstream[i]!==i)delta[downstream[i]]+=flux[i]*.94;
      flux.set(delta);
    }
    delta.fill(0);
    for(let i=0;i<count;i++){
      const j=downstream[i],slope=h[i]-h[j];
      const flow=Math.min(1,Math.log(flux[i])*.25);
      const cut=.18*Math.max(0,slope-.026)+.21*slope*flow;
      delta[i]-=cut;
      delta[j]+=cut*.65;
      channels[i]+=flow*.2;
    }
    for(let i=0;i<count;i++)h[i]+=delta[i];
  }
  const bytes=new Uint8ClampedArray(count*4);
  for(let i=0;i<count;i++){
    const x=i&255,y=i>>8;
    bytes[i*4]=128+1480*(h[index(x-1,y)]-h[index(x+1,y)]);
    bytes[i*4+1]=128+1480*(h[index(x,y-1)]-h[index(x,y+1)]);
    bytes[i*4+2]=65+h[i]*320;
    bytes[i*4+3]=channels[i]*255;
  }
  const map=new T.DataTexture(new Uint8Array(bytes.buffer),size,size,T.RGBAFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;
  map.minFilter=1008;
  map.generateMipmaps=map.needsUpdate=true;
  return map;
}


// Shared by the main surface, snow plumes and reservoir reflection.
const alpineHeightField=`
      uniform sampler2D grain,reliefMap;
      uniform float barrageZ;
      uniform float alpineOrigin,alpineSeed,frostFront;
      // Smooth lattice interpolation. The longest octave repeats every
      // 245760 m. Shear the ridges and bend gullies into the valley.
      vec4 field(vec2 p){
        vec2 a=p*256.;
        vec2 f=fract(a);
        return textureLod(grain,(floor(a)+.5+f*f*(3.-2.*f))/256.,0.);
      }
      float ridge(float a){return 1.-abs(a*2.-1.);}
      float height(vec2 xz,float ahead,out float lake,out float fracture){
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
        // Keep the high skyline. Cut lateral spurs and couloirs into
        // the lower flanks with a different bedding angle in each massif.
        vec2 bedding=xz/1920.+vec2(.18*low.b,.06*folds.g);
        vec4 erosion=textureLod(reliefMap,bedding,0.);
        float trough=smoothstep(-34.,240.,reach);
        float ravine=1.-smoothstep(.0,.25,abs(folds.g-.42+.12*(a.b-.5)));
        float ledge=sin(17.*range+3.*low.b);
        massif+=trough*((erosion.b-.58)*119.+ledge*12.-ravine*(28.+.08*massif))
          *(1.-smoothstep(520.,1240.,massif));
        massif+=smoothstep(120.,750.,massif)*(.5-abs(erosion.g-.5))*42.;
        float apron=smoothstep(-99.,172.,reach)*(.23+.77*folds.r);
        float valley=-142.+38.*low.b+22.*folds.a+4.*c.b;
        float tide=smoothstep(.32,.76,basin+.29*(low.b-.5));
        // The ice tongue has a broad convex back. Stretch fractures
        // along the flow and add cross cuts where the slope breaks.
        vec2 flow=vec2(p.x*27.+p.y*3.,p.y*7.)+.005*b.gr+.002*c.bg+.0012*e.ab;
        float gap=abs(field(flow).a-.48);
        float transverse=abs(field(vec2(flow.x/3.,flow.y*4.)).r-.5);
        // Stress is concentrated at bends and changes of gradient. Leave
        // broad spans of compacted snow between broken ice fields.
        float stress=smoothstep(.35,.76,.61*folds.r+.39*b.b+.28*(low.r-.5));
        float serac=.11+.89*stress*smoothstep(.08,.64,.53*c.b+.47*b.a);
        float shear=1.-smoothstep(.018,.161,gap);
        float crossCut=1.-smoothstep(.012,.104,transverse);
        float cut=max(shear,.91*crossCut*smoothstep(.22,.72,c.r));
        valley+=20.*low.g+11.*ridge(b.g)+3.*e.g+8.*erosion.b;
        fracture=cut*serac;
        valley+=(ridge(c.g)-.5)*7.-(1.7+17.8*serac)*cut;
        valley+=2.*(f.a-.5)+3.5*(ridge(e.b)-.5);
        valley+=stress*(4.1*(ridge(field(flow*2.).g)-.5)+3.3*(ridge(e.b)-.5));
        valley+=smoothstep(-195.,-12.,reach)*(.37+.63*folds.b)*32.;
        lake=tide*(1.-smoothstep(-85.,15.,reach+45.*(e.b-.5)))*(1.-lift);
        float fromDam=abs(xz.y+alpineOrigin-barrageZ);
        float reservoir=(1.-smoothstep(435.,986.,fromDam))*(1.-smoothstep(202.,462.,abs(xz.x)));
        reservoir*=1.-smoothstep(1220.,2050.,abs(barrageZ-cameraPosition.z));
        lake=max(lake,reservoir);
        float base=mix(valley,-111.,lake);
        float h=base+(apron*46.+massif)*(1.-reservoir);
        // Windblown cornices on the lee side of a crest.
        h+=trough*9.*smoothstep(.63,.9,erosion.b)*(1.-reservoir);
        return mix(min(-61.,base),h,max(smoothstep(176.,209.,abs(xz.x)),lift));
      }
`;

// A nested lattice follows the route in the same 480 m increments as
// the buildings. All resolutions share the complete transverse edge.
// Only the longitudinal stride changes, with a gradual collapse of odd rows.
function alpineTerrain(T,scene,weather,quality,seed){
  const uniforms=weather.uniforms;
  const foundations=new Float32Array(4*4);
  uniforms.reliefMap={value:null};
  uniforms.barrageZ={value:10000};
  uniforms.footings={value:foundations};
  uniforms.footingCount={value:0};
  uniforms.alpineOrigin={value:0};
  uniforms.alpineSeed={value:AfterlightWorld.randomStream(seed,681)()};
  const material=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:`
      ${alpineHeightField}
      uniform vec4 footings[4];
      uniform int footingCount;
      varying vec3 world,land;
      varying float ice,shadow,banked;
      varying vec3 wear;
      varying float cleft;
      void main(){
        vec3 at=(modelMatrix*vec4(position,1.)).xyz;
        float ahead=cameraPosition.z-at.z;
        float stride=uv.x;
        at.z+=uv.y*stride*smoothstep(stride*108.,stride*146.,ahead);
        ahead=cameraPosition.z-at.z;
        vec2 p=vec2(at.x,at.z-alpineOrigin);
        float h=height(p,ahead,ice,cleft);
        float spare,unused;
        float dx=4.+abs(at.x)*.008;
        float dz=6.+smoothstep(800.,3700.,ahead)*13.;
        float hx=height(p+vec2(dx,0.),ahead,spare,unused);
        float hz=height(p+vec2(0.,dz),ahead-dz,spare,unused);
        // Fade curvature into the distant rock normal. Probe only where
        // it can affect the visible foreground, independent of strip LOD.
        float reach=max(ahead,abs(p.x)*.82);
        float nearby=1.-smoothstep(${quality==='low'?'640.,1050.':'1050.,1740.'},reach);
        float ridgeShadow=1.-smoothstep(1800.,3460.,reach);
        shadow=0.;
        wear=vec3(0.);
        if(ridgeShadow>0.){
          float ridge1=(height(p+vec2(-154.,47.),ahead-47.,spare,unused)-h)/154.;
          float ridge2=(height(p+vec2(-477.,146.),ahead-146.,spare,unused)-h)/477.;
          shadow=smoothstep(.27,.86,max(ridge1,ridge2))*ridgeShadow;
          wear.y=smoothstep(-.14,.43,ridge1)*ridgeShadow;
        }
        if(nearby>0.){
          float back=height(p-vec2(dx,dz),ahead+dz,spare,unused);
          wear.x=clamp((hx+hz+back-3.*h)/(dx+dz),-1.,1.)*nearby;
        }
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
          if(f.x==1.)offset.x*=.5;
          if(f.x>1.5){
            float behind=(at.x-f.z)*sign(f.z);
            float wall=smoothstep(-38.,70.,behind)*(1.-smoothstep(420.,940.,behind));
            float bench=wall*(1.-smoothstep(66.,216.,abs(offset.y-12.)));
            // Wind piles loose snow against the smaller gallery piers
            // that project ahead of the main retaining wall.
            vec2 toe=vec2(behind+15.,offset.y-65.)/vec2(62.,43.);
            banked=max(banked,exp(-dot(toe,toe))*(1.-smoothstep(650.,1200.,ahead)));
            // Cut a pocket into the rock and bank scree against its toe.
            float blend=1.-smoothstep(880.,1380.,ahead);
            float bank=f.w-22.-.53*abs(offset.y)+24.*field(p/3840.).g;
            at.y=mix(at.y,mix(bank,min(at.y,f.w-5.),.36),bench*blend*smoothstep(178.,220.,abs(at.x)));
          }
          vec2 q=offset/vec2(46.,f.x>1.5?96.:47.);
          banked=max(banked,exp(-dot(q,q))*(1.-smoothstep(650.,1200.,ahead)));
        }
        float drift=field(p/12288.).r;
        at.y+=banked*min(max(-60.-at.y,0.),26.+14.*land.y+16.*drift);
        wear.z=at.y-h;
        world=at;
        gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
      }`,
    fragmentShader:weather.atmosphere+`
      varying vec3 world,land;
      varying float ice,shadow,banked;
      varying vec3 wear;
      varying float cleft;
      uniform sampler2D reliefMap,mirrorMap;
      uniform mat4 mirrorMatrix;
      uniform float mirrorStrength,barrageZ;
      // Blend vertical strata on cliffs and plan projection on shelves.
      vec4 geology(vec3 p,vec3 weights,float scale){
        return texture2D(reliefMap,p.zy*scale)*weights.x+
               texture2D(reliefMap,p.xz*scale)*weights.y+
               texture2D(reliefMap,p.xy*scale)*weights.z;
      }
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
        vec3 face=normalize(cross(dFdx(world),dFdy(world)));
        vec3 n=normalize(mix(land,face,.13+.47*smoothstep(2.,35.,abs(wear.z))));
        vec3 weights=pow(abs(n),vec3(4.));
        weights/=dot(weights,vec3(1.));
        vec3 strataUV=p+vec3(14.*a.g,p.x*.21+16.*a.r,12.*a.b);
        vec4 bed=geology(strataUV,weights,1./480.);
        vec4 chips=geology(p+2.*b,weights,1./60.);
        float crag=smoothstep(.11,.62,1.-n.y);
        vec2 cliff=vec2(p.z+.31*p.x+.23*p.y,p.y+.19*p.x);
        float bands=texture2D(grain,cliff/vec2(3840.,720.)+.004*b.gr).g;
        float flutes=texture2D(grain,cliff/vec2(960.,5120.)+.003*c.rg).r;
        float strata=(bands-.5)*.39+(flutes-.5)*.32+(bed.b-.58)*.84+(b.g-.5)*.28;
        float altitude=smoothstep(50.,1350.,p.y);
        float cavity=wear.x;
        float slope=n.y+.091*n.x+.125*altitude+.131*cavity+.071*wear.y;
        float drift=(a.b-.5)*.20+(b.r-.5)*.145+(c.r-.5)*.1+(grit.g-.5)*.044;
        float couloir=texture2D(grain,cliff/vec2(320.,2710.)+.005*c.bg+.017*b.gb).r;
        float rockfall=.20*strata+.147*(couloir-.5)-.087*bed.a+.06*(chips.b-.55);
        float snow=smoothstep(.56,.882,slope+drift+rockfall-.06*crag*(1.-altitude)+.14*(chips.g-.5));
        float runout=smoothstep(.41,.78,flutes+.35*(couloir-.5)+.46*(bed.b-.6));
        snow=mix(snow,1.,.48*runout*smoothstep(.15,.74,n.y));
        float rough=mix(.63+.22*bed.b,.86+.13*c.r,snow);
        float ripple=texture2D(grain,vec2(uv.x+.25*uv.y,uv.y)/vec2(960.,120.)+.002*b.rb).r;
        vec3 bump=vec3(bed.r-.5,bed.g-.5,grit.g-.5)+.57*(chips.rgb-.5);
        vec3 normal=normalize(n+(.68-.59*snow)*bump+.07*(b-.5)+.052*vec3(0.,0.,ripple-.5));
        vec3 key=normalize(vec3(-.79,.63,.28));
        float sun=max(0.,dot(normal,key));
        float cloudCover=texture2D(grain,vec2(p.x+clock*6.,p.z)/30720.,1.15).b;
        float light=.08+.69*sun+.12*normal.y+.08*bed.b;
        light*=.77+.39*smoothstep(.22,.68,cloudCover);
        float ao=1.-.18*max(cavity,0.)-.14*bed.a-.16*wear.y;
        vec3 stone=mix(vec3(.053,.069,.103),vec3(.346,.333,.313),clamp(.17+strata+.36*a.b+.2*couloir,0.,1.));
        stone*=.54+.49*chips.b+.16*grit.g+.23*bed.r;
        stone+=.082*(c.g-.5)+.084*(chips.r-.5);
        vec3 powder=mix(vec3(.311,.38,.467),vec3(1.076,1.043,1.004),light);
        powder*=.93+.061*grit.r+.064*c.b+.049*(ripple-.5);
        vec3 color=mix(stone*(.46+.68*light),powder,snow);
        color+=vec3(.72,.82,.97)*(1.-rough)*.34*pow(1.-abs(dot(ray,normal)),4.);
        color*=ao;
        // Compressed glacier ice. Use the same advection and thresholds
        // as the displaced seams, then branch into fine secondary cracks.
        vec2 seam=p.xz+16.*(a.gb-.5)+4.*(b.gr-.5)+1.4*(c.rb-.5);
        // A 30,720 m origin shift shears x by 3,840 m. All lateral
        // vein periods must divide that distance.
        vec2 veinUV=vec2(seam.x+.125*seam.y,seam.y);
        float fault=texture2D(grain,veinUV/vec2(3840.,15360.)+.002*c.rg).b;
        float cut=abs(texture2D(grain,veinUV/vec2(1920.,7680.)+.001*c.rb).r-.5);
        float crosscut=abs(texture2D(grain,seam/vec2(15360.,3840.)+.002*b.gb).b-.56);
        float fissure=(1.-smoothstep(.002,.043,min(cut,crosscut)))*smoothstep(.31,.78,b.g);
        float shelf=(1.-smoothstep(-82.,-22.,p.y))*(1.-smoothstep(55.,112.,abs(wear.z)));
        float wall=smoothstep(.02,.47,1.-n.y+.11*cavity+.08*strata);
        float core=clamp(.48-.33*cleft+.13*wall+.24*bed.b+.14*sun-.38*max(cavity,0.),.03,.94);
        float compression=texture2D(grain,vec2(uv.x,uv.y+2.*a.g)/vec2(1536.,192.)).b;
        vec3 blue=mix(vec3(.042,.183,.272),vec3(.524,.713,.79),core);
        blue*=.75+.29*compression+.12*chips.b+.15*sun;
        float exposed=smoothstep(.24,.68,wall*.37+.57*cleft+.28*fault+.18*bed.a+.30*max(0.,cavity)+.21*(c.b-.5));
        vec3 glacier=mix(powder*ao,blue,exposed);
        glacier*=1.-(.102+.33*cleft)*fissure-.18*max(0.,cavity);
        float shear=texture2D(grain,veinUV/vec2(320.,3840.)+.005*b.gb+.002*grit.rg).r;
        glacier+=vec3(.115,.142,.155)*(compression-.5)+.095*(shear-.5);
        glacier*=1.-.148*smoothstep(.61,.9,shear)*smoothstep(.36,.77,c.r);
        // Cracked floes at the dam break up into dark leads. Only the
        // reservoir uses a projected reflection of the structural layer.
        float dam=1.-smoothstep(355.,860.,abs(world.z-barrageZ));
        float crack=abs(texture2D(grain,seam/15360.).g-.5);
        float pressure=min(crack,.71*abs(fault-.5));
        float frost=texture2D(grain,vec2(p.x,p.z)/vec2(8800.,640.)+.003*b.rb).b;
        float rime=smoothstep(.51,.64,.45*a.r+.28*b.r+.18*c.g+.09*grit.b+.12*(frost-.5));
        vec2 waves=texture2D(grain,vec2(p.x-clock*3.,p.z)/vec2(1536.,384.)+.004*a.gb).gb-.5;
        float fresnel=pow(1.-abs(dot(ray,normalize(n+vec3(waves.x,0.,waves.y)*.087))),3.);
        float thaw=.52*a.b+.2*b.g+.22*bed.b+.06*c.g-.13*pressure;
        float lead=smoothstep(.59,.618,thaw+.074*dam+.028*(grit.b-.5))*(1.-rime*.79);
        lead*=1.-smoothstep(.012,.16,banked);
        vec3 reflection=mix(vec3(.166,.243,.31),vec3(.74,.813,.846),smoothstep(.07,.58,-ray.y+.42*(a.r-.5)));
        if(dam*mirrorStrength>0.){
          vec4 q=mirrorMatrix*vec4(world,1.);
          vec2 coord=q.xy/max(.01,q.w)*.5+.5;
          vec3 damColor=texture2D(mirrorMap,coord+waves*vec2(.012,.053)).rgb;
          float fade=1.-smoothstep(900.,1420.,abs(cameraPosition.z-barrageZ));
          reflection=mix(reflection,damColor,dam*fade*mirrorStrength*(1.-smoothstep(510.,890.,d)));
        }
        vec3 water=mix(vec3(.036,.11,.148),reflection,.18+.69*fresnel);
        vec3 lake=mix(vec3(.163,.285,.357)+.12*b.b+.09*(frost-.5),reflection,.15+.46*fresnel);
        lake+=.26*(1.-smoothstep(.0,.014,pressure))*b.b+.07*bed.a;
        lake*=.8+.31*cloudCover;
        lake=mix(lake,powder,rime*.92);
        lake=mix(lake,water,lead)+.13*pow(4.*lead*(1.-lead),2.);
        glacier=splitGrade(glacier,whiteoutIce,0.,exposed*winter);
        color=mix(color,mix(glacier,lake,ice),shelf);
        float driftCover=smoothstep(.06,.81,banked+drift*.2);
        color=mix(color,powder*(.83+.15*grit.g-.29*banked),driftCover);
        float shelter=visibleSky(world+vec3(0.,2.,0.));
        color*=mix(vec3(1.),vec3(.55,.68,.82),shadow);
        color*=1.-.42*(1.-shelter)*(1.-smoothstep(240.,510.,d));
        color+=vec3(.22,.139,.066)*sun*highCloud*smoothstep(90.,675.,p.y)*(1.-shadow);
        float gust=texture2D(grain,vec2(p.x-clock*14.,p.z)/vec2(10240.,1920.)+.003*a.rg).r;
        float plume=smoothstep(.53,.81,gust+.16*(b.r-.5))*(.16+.62*squall);
        color=mix(color,vec3(.84,.88,.91),plume*(.32*shelf+.44*banked+.74*max(0.,-cavity)));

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
  // Layer 1 is visible only to the shared low resolution mirror.
  const reflection=new T.Mesh(new T.PlaneGeometry(4300,3600,96,64).rotateX(-Math.PI/2),material);
  reflection.position.z=-1800;
  reflection.layers.set(1);
  reflection.frustumCulled=false;
  reflection.visible=false;
  scene.add(reflection);
  const plumes=alpineSpindrift(T,scene,uniforms,quality);
  return (world,active)=>{
    const base=world.distance-world.offset;
    uniforms.alpineOrigin.value=base%245760;
    if(active && !uniforms.reliefMap.value)uniforms.reliefMap.value=alpineRelief(T);
    let count=0;
    uniforms.barrageZ.value=10000;
    if(active)for(const {data} of world.slots){
      const f=data.foundation;
      if(!f)continue;
      const z=data.position.z-f[1];
      if(f[0]===1 && Math.abs(z+world.offset)<2180)uniforms.barrageZ.value=z;
      if(z+world.offset>460 || z+world.offset< -1890)continue;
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
    plumes.visible=active;
    reflection.visible=active && quality!=='low' && Math.abs(uniforms.barrageZ.value+world.offset)<1450;
    return reflection.visible;
  };
}

// Wind strips powder from exposed rock. Anchor each wisp to a ridge
// sample in route space, so advancing the pool never re-rolls its phase.
function alpineSpindrift(T,scene,uniforms,quality){
  const perRow=quality==='high'?24:12;
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:alpineHeightField+`
      uniform float clock,squall,winter;
      varying vec2 coord;
      varying float strength,phase;
      void main(){
        float row=floor(float(gl_InstanceID)/${perRow}.);
        float column=mod(float(gl_InstanceID),${perRow}.);
        float z=-row*60.;
        vec4 seed=field(vec2(column/128.,(z-alpineOrigin)/15360.));
        float x=((column+seed.g)/${perRow}.-.5)*3550.;
        z-=60.*seed.b;
        vec2 at=vec2(x,z-alpineOrigin);
        float ahead=cameraPosition.z-z;
        if(ahead<=165. || ahead>=3640. || z>=frostFront){
          gl_Position=vec4(2.,2.,2.,1.);
          return;
        }
        float lake,cut;
        float y=height(at,ahead,lake,cut);
        float lee=y-height(at+vec2(69.,0.),ahead,lake,cut);
        float crest=smoothstep(9.,72.,lee)*smoothstep(40.,350.,y);
        float fade=smoothstep(165.,610.,ahead)*(1.-smoothstep(2760.,3640.,ahead));
        strength=crest*fade*winter*(.24+.49*squall)*smoothstep(0.,185.,frostFront-z);
        phase=seed.a*32.+clock*(.093+.16*seed.b);
        coord=uv;
        float u=uv.x;
        vec3 p=vec3(x+u*(111.+128.*seed.r),y+(uv.y-.5)*(35.+62.*u)+u*(23.+16.*sin(phase)),z);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 coord;
      varying float strength,phase;
      uniform sampler2D grain;
      void main(){
        vec2 pos=coord-vec2(phase*.46,0.);
        vec2 eddy=texture2D(grain,pos*vec2(.022,.008)).rg;
        float fray=texture2D(grain,pos*vec2(.067,.023)+.004*eddy).b;
        float y=coord.y-.5+.18*(eddy.g-.5);
        float plume=exp(-18.*y*y)*smoothstep(0.,.11,coord.x)*(1.-smoothstep(.21,1.,coord.x));
        gl_FragColor=vec4(.89,.92,.96,strength*plume*(.31+.57*eddy.r+.23*fray));
      }`
  });
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),material,perRow*70);
  mesh.visible=false;
  mesh.frustumCulled=false;
  mesh.renderOrder=24;
  scene.add(mesh);
  return mesh;
}
