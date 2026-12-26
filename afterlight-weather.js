'use strict';

// World-space fields repeat at whole section boundaries. Keep their phase
// independent of frame rate, pool index and the floating camera origin.
const Midnight = (() => {
  const presets = {
    low:    { ratio: .78, shadow: 576, drops: 4096 },
    medium: { ratio: 1, shadow: 1152, drops: 9216 },
    high:   { ratio: 1.5, shadow: 1536, drops: 16384 }
  };

  function create(T, renderer, scene, viewport, quality, seed) {
    const settings = presets[quality];
    const key = new T.DirectionalLight(0xc3e6ff, 1);
    key.castShadow = true;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    // The light has no longitudinal component. The forward sections cast
    // all the shadows we can see. Reuse this map until the next rebase.
    const shadow = key.shadow;
    key.target.position.set(0, 0, -480);
    key.position.set(-220, 1000, -480);
    shadow.mapSize.set(settings.shadow, settings.shadow);
    shadow.autoUpdate = false;
    Object.assign(shadow.camera, { left: -720, right: 720, top: 720, bottom: -720, near: 1, far: 2000 });
    shadow.camera.updateProjectionMatrix();
    scene.add(key, key.target);

    const lamps = Array.from({ length: 3 }, () => new T.Vector3());
    const beam = new T.Vector3();
    const uniforms = {
      falls: { value: new Float32Array(12*4) }, heights: { value:new Float32Array(12) },
      fallCount:{value:0},
      winter:{value:0}, frostFront:{value:-5000}, squall:{value:0}, highCloud:{value:0},
      reclaimed: { value: 0 }, reclaimFront: { value: -5000 },
      velocity: { value: 0 },
      shipPosition: { value: new T.Vector3() },
      canopies: { value: [new T.Vector3(),new T.Vector3()] },
      spans: { value: new Float32Array(2) },
      chaseView: { value: 0 },
      district: { value: 0 }, districtHue: { value: 0 },
      dust: { value: 0 }, dustFront: { value: -5000 },
      roseMap: { value: null }, tideMap: { value: null }, nacreMap: { value: null },
      signArt: { value: new Float32Array(3) },
      signAxes: { value: Array.from({ length: 3 }, () => new T.Vector3()) },
      signCount: { value: 0 },
      signLocations: { value: Array.from({ length: 3 }, () => new T.Vector3()) },
      signColors: { value: Array.from({ length: 3 }, () => new T.Vector3()) },
      signRadii: { value: new Float32Array(3) },
      strengths: { value: new T.Vector3(1, 1, 1) },
      viewport: { value: viewport }, pools: { value: lamps },
      apron: { value: new T.Vector3() }, grain: { value: afterlightGrain(T) }, clock: { value: 0 }, origin: { value: 0 },
      keyMatrix: { value: shadow.matrix }, keyMap: { value: null },
      beam: { value: beam }, beamPower: { value: 0 }
    };
    // Three creates the depth attachment on the first shadow pass.
    function bindShadow() { uniforms.keyMap.value = shadow.map.depthTexture; }

    const field = `
      uniform sampler2D grain;
      uniform highp sampler2DShadow keyMap;
      uniform mat4 keyMatrix;
      uniform vec3 shipPosition;
      uniform vec3 pools[3], viewport, beam, apron, strengths;
      uniform float clock, origin, beamPower, district, districtHue, dust, dustFront, chaseView;
      uniform float velocity, spans[2];
      uniform float reclaimed, reclaimFront, winter, frostFront, squall, highCloud;
      uniform vec4 falls[12];
      uniform float heights[12];
      uniform int fallCount;
      uniform vec3 canopies[2];
      // Each strip represents a bank of downlights spaced at 26 m.
      // Resolve the nearest lit bay analytically, including unlit gaps.
      vec3 bayLight(vec3 p, float gleam) {
        vec3 glow=vec3(0.);
        for(int i=0;i<2;i++){
          float span=spans[i];
          if(span==0.) continue;
          vec3 delta=canopies[i]-p;
          float bay=floor(delta.z/26.);
          if(bay<0. || bay*26.>=abs(span) || mod(bay,3.)==1.) continue;
          delta.z-=(bay+.5)*26.;
          float h=delta.y;
          float along=abs(delta.z);
          float r=length(vec2(delta.x,max(along-4.,0.)));
          float beam=exp(-r/(2.3+.19*max(h,0.))-.045*abs(h));
          beam*=smoothstep(-4.,1.,h)*(1.-smoothstep(25.,35.,h));
          float stripe=exp(-abs(delta.x)*.26-abs(delta.z)*.31-abs(h-26.)*.8);
          vec3 hue=span>0. ? vec3(1.,.48,.19) : vec3(.36,.74,1.);
          float fade=1.-smoothstep(310.,410.,cameraPosition.z-canopies[i].z);
          glow+=hue*(beam*.96+stripe*gleam)*(1.-smoothstep(8.,13.,along))*fade;
        }
        return glow;
      }
      uniform vec3 signAxes[3];
      uniform int signCount;
      uniform vec3 signLocations[3], signColors[3];
      uniform float signRadii[3];
      float signFalloff(vec3 delta, float radius) {
        float r2=dot(delta,delta)/(radius*radius);
        return (1.-smoothstep(.36,1.,r2))/(1.+8.*r2);
      }
      vec3 signLight(vec3 p, vec3 n, vec3 reflected, float wet, float rough) {
        vec3 result=vec3(0.);
        for(int i=0; i<signCount; i++) {
          vec3 delta=signLocations[i]-p;
          vec3 direction=normalize(delta+vec3(.001));
          float face=.12+.88*max(0.,dot(n,direction));
          float spec=pow(max(0.,dot(reflected,direction)),mix(18.,5.,rough))*wet;
          // Large emitters subtend much of the facade, including below the deck.
          delta.y*=1.-.37*district;
          result+=signColors[i]*signFalloff(delta,signRadii[i])*
            ((.31+.295*district)*face+(.33+.83*district)*spec*(1.13-.32*rough));
        }
        return result;
      }
      vec3 signLight(vec3 p, vec3 n, vec3 reflected, float wet) {
        return signLight(p,n,reflected,wet,.615385);
      }
      float visibleSky(vec3 p) {
        vec3 q=(keyMatrix*vec4(p,1.)).xyz;
        float inside=1.-smoothstep(.42,.5,max(abs(q.x-.5),abs(q.y-.5)));
        // Crossfade before either crop of the rebased depth map can end.
        inside*=1.-smoothstep(445.,596.,cameraPosition.z-p.z);
        return mix(.63,texture(keyMap,q-vec3(0.,0.,.001)),inside);
      }
      vec3 beamDirection() {
        return normalize(vec3(.75*sin(clock*.164),-1.,.62+.3*cos(clock*.091)));
      }
      float beacon(vec3 p) {
        return .18+.82*smoothstep(.79,.99,cos(clock*3.14+p.x*.15));
      }
      vec3 stable(vec3 p) { return vec3(p.x,p.y,p.z-origin); }
      float sunPatch(vec3 p){
        vec3 q=stable(p);
        float bank=sin(q.z*.00327249235+q.x*.004+clock*.037-1.3);
        float sky=textureLod(grain,vec2(q.x+.22*q.y+clock*2.,q.z)/30720.,.45).r;
        return smoothstep(-.47,.9,bank)*smoothstep(.14,.73,sky);
      }
      float reclaimedAt(vec3 p) {
        return smoothstep(0.,${ReclaimedDistrict.frontEnd-ReclaimedDistrict.frontStart}.,reclaimFront-p.z);
      }
      float amberAt(vec3 p) {
        return smoothstep(0.,${AmberExpanse.dustEnd-AmberExpanse.dustStart}.,dustFront-p.z)*(1.-reclaimedAt(p));
      }
      const vec3 amberSun=vec3(.238,.116,-.964);
      float amberAlong(vec3 ray,float d) {
        if(dustFront < -2200.) return 0.;
        vec3 eye=cameraPosition;
        return (amberAt(eye+ray*d*.18)+amberAt(eye+ray*d*.53)+amberAt(eye+ray*d*.86))/3.;
      }
    `;
    const atmosphere = field + `
      // Read two drifting cloud scales along the view ray. All frequencies
      // along Z close over 64 sections so the fog cannot jump at a rebase.
      float cloud(vec3 p) {
        vec2 uv = vec2(p.x-.16*p.y+clock*3.,p.z+1.24*p.y);
        float coarse = textureLod(grain,uv/30720.,.83).r;
        float fine = textureLod(grain,uv/7680.+vec2(0.,clock/960.),.67).g;
        return coarse*.7 + fine*.3;
      }
      vec3 polarSky(vec3 ray){
        vec3 p=stable(cameraPosition)+ray*2360.;
        float density=cloud(p);
        float opening=exp(-3.3*length(ray.xy-vec2(-.31,.21)));
        vec3 grey=mix(vec3(.745,.817,.884),vec3(.397,.529,.665),smoothstep(.01,.52,ray.y));
        vec3 sky=grey+(density-.44)*.44+opening*vec3(.34,.31,.27)+squall*.09;
        return mix(sky,vec3(.441,.584,.735)+opening*vec3(.94,.756,.473)+.29*density,highCloud);
      }
      vec3 alpineAir(vec3 color,vec3 ray,float d){
        vec3 p=stable(cameraPosition)+ray*d;
        float vapor=cloud(p);
        float drift=textureLod(grain,vec2(p.x+clock*8.,p.z+1.7*p.y)/30720.,1.59).g;
        float layer=33.+(drift-.5)*623.+(vapor-.5)*194.;
        float bank=exp(-abs(p.y-layer)*.012);
        float low=1.-smoothstep(-120.,235.,p.y);
        float veil=smoothstep(345.,1140.,d)*bank*(.09+.79*drift);
        float depth=d*(.000226+.000236*low+.000117*vapor+.00145*squall)+veil;
        depth*=.53+.47*smoothstep(120.,750.,d);
        depth*=1.-.32*highCloud;
        depth+=smoothstep(340.,1060.,d)*low*max(0.,.61-drift)*1.36;
        // Low cloud fills hollows below the flight line. A broken
        // second deck crosses the higher faces without hiding the peaks.
        float deck=330.+(drift-.5)*740.+(vapor-.5)*192.;
        float bank2=exp(-abs(p.y-deck)*.010);
        depth+=smoothstep(350.,1450.,d)*bank2*(.21+1.7*drift);
        float inversion=highCloud;
        float wisp=textureLod(grain,vec2(p.x+clock*13.,p.z)/30720.,.21).b;
        float roll=drift*.38+vapor*.31+.31*wisp;
        float floorCloud=1.-smoothstep(-82.,56.,p.y+289.*(.5-roll));
        float billow=textureLod(grain,vec2(p.x-clock*5.,p.z)/3840.+.025*vec2(vapor,drift),.7).g;
        floorCloud*=smoothstep(.19,.61,roll+.12*billow);
        // Integrate an intermediate cloud layer along the sightline so
        // the far wall is obscured even when its surface clears the mist.
        vec3 mid=stable(cameraPosition)+ray*d*.58;
        float humidity=cloud(mid);
        float pathFog=exp(-abs(mid.y-41.-(humidity-.5)*570.)*.009);
        depth+=smoothstep(530.,1930.,d)*pathFog*(.1+.57*humidity)*(1.-highCloud);
        depth+=inversion*floorCloud*3.34*smoothstep(130.,610.,d);
        vec3 sky=polarSky(ray);
        vec3 mist=mix(vec3(.412,.507,.598)+.139*vapor,sky,smoothstep(250.,4300.,d));
        mist+=vec3(.097,.096,.086)*bank+.078*bank2;
        mist=mix(mist,vec3(.798,.824,.871)+.65*(roll-.5)+.14*(humidity-.5)+.094*(billow-.5),inversion*floorCloud);
        float beam=exp(-abs(ray.x-.46*ray.y+.38)*5.6)*highCloud;
        mist+=vec3(.22,.16,.086)*beam*smoothstep(.26,.71,humidity);
        vec3 result=mix(color,mist,1.-exp(-depth*strengths.y));
        return mix(result,sky,smoothstep(6400.,8550.,d));
      }
      // Grade the existing display-like RGB contributions separately, before
      // aerial perspective combines them and Phase 1 rolls off the result.
      struct SplitGrade {
        vec3 lowGain;
        vec3 highGain;
        vec2 range;
        vec2 saturation;
      };
      struct DistrictGrade {
        SplitGrade masonry;
        SplitGrade ground;
        SplitGrade air;
        vec2 fadeDistance;
      };
      // Shadow and light RGB gains, input luma range, then saturation at
      // each end. Keep the warmest highlights in the air above the dunes.
      const DistrictGrade amberGrade=DistrictGrade(
        SplitGrade(vec3(.92,.86,.81),vec3(1.08,1.12,1.15),vec2(.06,.42),vec2(.80,.42)),
        SplitGrade(vec3(.92,.98,.82),vec3(1.15,1.31,1.19),vec2(.10,.58),vec2(.89,.83)),
        SplitGrade(vec3(1.01,.91,.70),vec3(1.,1.11,.93),vec2(.43,1.),vec2(1.22,.82)),
        vec2(210.,1260.)
      );
      vec3 splitGrade(vec3 rgb, SplitGrade grade, float fade, float weight){
        float y=dot(rgb,vec3(.2126,.7152,.0722));
        float t=smoothstep(grade.range.x,grade.range.y,y);
        vec3 gain=mix(grade.lowGain,grade.highGain,t);
        float chroma=mix(grade.saturation.x,grade.saturation.y,t);
        vec3 adjusted=mix(vec3(y),rgb,chroma)*gain;
        return mix(rgb,mix(adjusted,vec3(y),fade),weight);
      }
      vec3 amberSurface(vec3 rgb, SplitGrade grade, float distanceToEye){
        vec2 range=amberGrade.fadeDistance;
        float fade=smoothstep(range.x,range.y,distanceToEye);
        return splitGrade(rgb,grade,fade,dust);
      }
      vec3 amberSky(vec3 direction, float disk) {
        float high=smoothstep(-.06,.52,direction.y);
        vec3 samplePoint=stable(cameraPosition)+direction*1480.;
        float angle=length(direction-amberSun);
        float halo=exp(-angle*4.6);
        float clouds=texture2D(grain,vec2(samplePoint.x*.47-samplePoint.y*.14,
          samplePoint.z+2.1*samplePoint.y)/30720.+vec2(-clock*.00045,0.),1.15).r;
        float shroud=smoothstep(.16,.84,clouds);
        float ember=1.-smoothstep(.013,.029,angle);
        vec3 air=mix(vec3(.772,.463,.241),vec3(.292,.163,.109),high);
        float veil=.93+.16*shroud;
        vec3 sky=air*veil+vec3(.51,.419,.318)*halo +
          vec3(.55,.49,.378)*ember*disk*(.38+.35*clouds);
        return splitGrade(sky,amberGrade.air,0.,dust);
      }

      vec3 skyColor(vec3 direction) {
        float altitude=smoothstep(-.12,.54,direction.y);
        vec3 p=stable(cameraPosition)+direction*1550.;
        float overcast=cloud(p);
        vec3 daylight=mix(vec3(.731,.783,.839),vec3(.533,.603,.681),altitude);
        daylight+=vec3(.24,.25,.25)*(overcast-.43);
        if(reclaimed>0.){
          float gap=sunPatch(cameraPosition+direction*220.);
          float halo=exp(-3.9*length(direction.xy-vec2(-.27,.25)));
          daylight+=vec3(.53,.391,.21)*halo*gap;
        }
        if(winter>0.)daylight=mix(daylight,polarSky(direction),winter);
        if(reclaimed>=1.)return daylight;
        float glow=exp(-3.8*length(direction.xy-vec2(.16,.12)));
        vec3 sky=mix(vec3(.214,.302,.353),vec3(.036,.083,.126),altitude);
        vec3 lilac=mix(vec3(.29,.32,.52),vec3(.017,.045,.124),altitude);
        lilac+=vec3(.25,.122,.225)*glow+vec3(.125,.11,.18)*(overcast-.5);
        // Opposing cool and rose cloud banks. The wavelength divides
        // the 30,720 m floating-origin period exactly.
        float bank=sin(p.z*.00163624617+p.x*.0014+clock*.014);
        float breakLight=smoothstep(-.75,.87,bank+districtHue*.52);
        lilac*=mix(vec3(.42,.88,1.03),vec3(1.06,.71,.95),breakLight);
        lilac+=vec3(.105,.015,.048)*glow*breakLight;
        sky=mix(sky,lilac,district);
        return mix((sky+glow*vec3(.117,.173,.19))*(.913+.163*overcast),daylight,reclaimed);
      }
      // Closest approach between the sightline and the moving light cone.
      // Limit integration to the visible segment ending at the first surface.
      vec3 shaft(vec3 ray, float depth) {
        if(beamPower<=0.) return vec3(0.);
        vec3 axis=beamDirection(), v=beam-cameraPosition;
        float c=dot(ray,axis);
        float t=clamp((c*dot(v,ray)-dot(v,axis))/max(.001,1.-c*c),0.,330.);
        vec3 center=v+axis*t;
        float d=dot(center,ray);
        float r=2.6+t*.103;
        float x=length(center-d*ray)/r;
        float visible=smoothstep(-r,r,depth-d)*smoothstep(0.,30.,d);
        float lobe=exp(-2.4*x*x)+.22*exp(-.36*x*x);
        float light=visible*beamPower*exp(-t*.008)*(1.-smoothstep(245.,330.,t));
        return vec3(.28,.39,.43)*light*lobe;
      }
      vec3 installationMist(vec3 ray, float depth) {
        vec3 result=vec3(0.);
        for(int i=0; i<signCount; i++) {
          vec3 delta=signLocations[i]-cameraPosition;
          float closest=clamp(dot(delta,ray),0.,depth);
          vec3 offset=delta-closest*ray;
          float r=signRadii[i]*.78;
          offset.y*=1.-.32*district;
          float path=signFalloff(offset,r)*smoothstep(3.,r,closest);
          float fogDensity=.55+.45*cloud(stable(cameraPosition)+closest*ray);
          float veil=exp(-4.7*dot(offset,offset)/(r*r))*smoothstep(0.,80.,closest);
          // Narrow shafts below the projector, bounded by the first surface.
          float down=smoothstep(0.,r*.48,-offset.y);
          float shaft=exp(-abs(offset.x)*12./r)*veil*down;
          result+=signColors[i]*(path*.25+district*(.149*veil+.48*shaft))*fogDensity;
        }
        return result;
      }

      // The scene shaders and painted textures already use display-like RGB.
      // Their last step owns the tone curve before the default framebuffer.
      vec3 correctedTone(vec3 color, float cold) {
        const vec3 luma=vec3(.2126,.7152,.0722);
        float lightness=dot(color,luma);
        // Keep warm dust and cool ice. Correct the cast in the midtones and
        // whites while avoiding a channel pedestal in the shadows.
        vec3 balance=mix(vec3(.950,1.008,1.061),vec3(1.051,1.014,.968),cold);
        color*=mix(vec3(1.),balance,smoothstep(.06,.68,lightness));
        float grey=dot(color,luma);
        float neutral=mix(.135,.27,cold)*smoothstep(.06,.45,grey);
        color=mix(color,vec3(grey),neutral);

        // A gentle toe deepens the darker midtones without a black floor.
        float level=dot(color,luma);
        float exposure=mix(1.027,.982,cold); // Display-level gain for the two test climates.
        float toe=smoothstep(.025,.69,level);
        color*=exposure*mix(.86,1.028,toe);
        // Apply one shoulder gain to all channels, preserving their ratios.
        float peak=max(color.r,max(color.g,color.b));
        float knee=.77;
        float bright=max(peak-knee,0.);
        float compressed=min(peak,knee)+bright/(1.+4.65*bright);
        return color*(compressed/max(peak,.00001));
      }

      vec3 graded(vec3 color, vec2 uv) {
        vec2 p=uv-.5;
        float grainValue=texture2D(grain,gl_FragCoord.xy/256.).a-.5;
        color*=1.-(.32+.43*district)*dot(p,p);
        // Blend the two test scenes into the existing route climate.
        // Retain the established city and canal look at zero weight.
        float correction=max(dust,winter);
        float grainOffset=grainValue*.012;
        if(correction>=1.)return correctedTone(max(color,0.),winter)+grainOffset;
        vec3 legacy=color;
        if(reclaimed>0.){
          if(winter>0.)legacy=mix(legacy,vec3(dot(legacy,vec3(.22,.61,.17))),.17*winter);
          vec3 film=legacy*(1.15-.25*exp(-legacy*5.))-vec3(.018,.012,.006);
          legacy=mix(legacy,max(vec3(.025,.039,.041),film),reclaimed);
        }
        vec3 bright=max(legacy-.68,0.);
        legacy=min(legacy,.68)+bright/(1.+bright*2.6);
        if(correction>0.)legacy=mix(legacy,correctedTone(max(color,0.),winter),correction);
        return legacy+grainOffset;
      }
      vec3 aerial(vec3 color, vec3 ray, float d) {
        vec3 frozen;
        if(winter>0.){
          frozen=alpineAir(color,ray,d);
          if(winter>=1.)return frozen;
        }
        vec3 middle=stable(cameraPosition)+ray*(.54*d);
        vec3 endPoint=stable(cameraPosition)+ray*d;
        float clouds=cloud(middle);
        float well=1.-smoothstep(-185.,64.,endPoint.y+100.*(clouds-.5));
        float ceiling=smoothstep(165.,455.,endPoint.y+135.*(clouds-.5));
        float bank=exp(-abs(middle.y+53.+158.*(clouds-.5))*.021);
        float optical=d*(.00091+.00087*well+.00079*bank+.00155*ceiling);
        optical*=strengths.y*(.83+.33*clouds);
        vec3 sky=skyColor(ray);
        vec3 mist=mix(vec3(.14,.198,.223),sky,.49+.44*ceiling-.29*well);
        mist+=vec3(.039,.061,.087)*bank;
        optical*=mix(.75+.29*smoothstep(60.,670.,d)+.14*bank,1.,district);
        vec3 vapor=mix(vec3(.042,.096,.192),sky,.48+.48*ceiling-.26*well);
        vapor+=vec3(.047,.074,.132)*bank;
        // Broken pool of low fog in the open projection court.
        float pool=exp(-abs(endPoint.y+14.+87.*(clouds-.5))*.013);
        vapor+=vec3(.046,.122,.164)*pool;
        // Separate the skyline into a darker vertical layer and a silver
        // cloud shelf behind it. Avoid whitening all near surfaces.
        float shelf=exp(-abs(ray.y-.04+clouds*.06)*6.);
        vapor+=vec3(.115,.116,.175)*shelf*smoothstep(405.,1250.,d);
        vapor*=.61+.39*smoothstep(120.,680.,d);
        vapor+=vec3(.028,.064,.087)*pool*bank;
        mist=mix(mist,vapor,district);
        optical*=1.+district*(-.17+.21*bank+.28*pool);
        float amber=amberAlong(ray,d);
        if(amber>0.) {
          vec3 dustSky=amberSky(ray,0.);
          float low=1.-smoothstep(-175.,90.,middle.y+(clouds-.5)*102.);
          float drift=texture2D(grain,vec2(middle.x-clock*9.+middle.y*.47,
            middle.z+clock*3.75+middle.y*3.)/15360.,.7).g;
          float belt=exp(-abs(endPoint.y+118.+57.*(drift-.5))*.023);
          // Sheared sheets of fine dust travel across the lowest ruins.
          vec2 wind=vec2(endPoint.x-12.*clock,endPoint.z+clock*5.+5.*endPoint.y);
          float gust=texture2D(grain,wind/vec2(24576.,3840.)).r;
          float sheet=exp(-abs(endPoint.y+102.+(drift-.5)*64.)*.034);
          float dustDepth=d*(.00047+.00054*low)*(.59+.74*drift+.17*clouds);
          dustDepth*=.52+.57*smoothstep(90.,875.,d);
          dustDepth+=(belt*.24*(.29+1.08*drift)+sheet*.54*gust)*smoothstep(75.,490.,d);
          vec3 dustColor=dustSky*mix(.88,1.,smoothstep(-240.,126.,middle.y+65.*(drift-.5)));
          dustColor=mix(dustColor,dustSky,smoothstep(590.,1500.,d));
          optical=mix(optical,dustDepth*strengths.y,amber);
          mist=mix(mist,dustColor,amber);
          sky=mix(sky,dustSky,amberAlong(ray,${AfterlightWorld.horizon}.));
        }
        if(reclaimed>0.){
          // A breathing layer of low mist with gaps over the reservoir.
          // All longitudinal frequencies close at the floating origin wrap.
          float drift=textureLod(grain,vec2(endPoint.x+clock*5.,endPoint.z+endPoint.y*2.)/15360.,.8).g;
          float opening=.5+.5*sin(middle.z*.00327249235+clock*.046+middle.x*.003);
          float shelfY=-21.+(drift-.5)*84.+(clouds-.5)*108.;
          float pool=exp(-abs(endPoint.y-shelfY)*.026);
          float low=1.-smoothstep(-68.,48.,endPoint.y);
          float ravine=d*(.00103+.00072*clouds+.00035*low-.00055*opening+.00075*ceiling);
          ravine+=smoothstep(112.,540.,d)*pool*(.32+1.5*drift)*(1.-.84*opening);
          ravine+=low*.63*(1.-opening)*smoothstep(155.,525.,d);
          ravine*=smoothstep(-25.,225.,d);
          vec3 greyMist=mix(vec3(.385,.513,.59),sky,smoothstep(225.,1430.,d));
          greyMist+=pool*.073;
          // Short light integration along the visible segment. Only gaps
          // in the cloud cover and the cached shadow map admit shafts.
          float sun=sunPatch(cameraPosition+ray*min(270.,d));
          if(sun>.04){
            float rays=0.;
            for(int i=0;i<5;i++){
              vec3 at=cameraPosition+ray*min(410.,d)*(.1+float(i)*.2);
              vec2 uv=stable(at).xz+vec2(at.y*.22+clock*1.5,0.);
              float gap=textureLod(grain,uv/vec2(6920.,7680.),.5).b;
              rays+=smoothstep(.51,.84,gap)*visibleSky(at);
            }
            greyMist+=vec3(.153,.122,.075)*rays*(sun-.04);
          }
          optical=mix(optical,ravine*strengths.y,reclaimed);
          mist=mix(mist,greyMist,reclaimed);
        }
        color=mix(color,mist,1.-exp(-optical));
        if(winter>0.)color=mix(color,frozen,winter);
        return mix(color,sky,smoothstep(${AfterlightWorld.horizon-650}.,${AfterlightWorld.horizon}.,d));
      }`;

    const sky = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
      uniforms, depthWrite: false,
      vertexShader: `
        varying vec3 sight;
        void main(){
          // Match the off-axis projection used to clear the HUD in short windows.
          vec2 ndc=position.xy+projectionMatrix[2].xy;
          sight=vec3(ndc.x/projectionMatrix[0][0],ndc.y/projectionMatrix[1][1],-1.)*mat3(viewMatrix);
          gl_Position=vec4(position.xy,1.,1.);
        }`,
      fragmentShader: atmosphere + `
        varying vec3 sight;
        void main(){
          vec3 ray=normalize(sight);
          float amber=amberAlong(ray,${AfterlightWorld.horizon}.);
          vec3 sky=skyColor(ray);
          if(amber>0.) sky=mix(sky,amberSky(ray,1.),amber);
          gl_FragColor=vec4(graded(sky+shaft(ray,${AfterlightWorld.horizon}.)+installationMist(ray,${AfterlightWorld.horizon}.),gl_FragCoord.xy/viewport.xy),1.);
        }`
    }));
    // Fill untouched pixels last to skip sky shading behind the city.
    const background = new T.Group();
    background.renderOrder = 100;
    background.add(sky);
    sky.frustumCulled = false;
    scene.add(background);

    // One draw for the near and far rain volumes. Positions wrap through
    // the moving frustum but the trajectories are anchored in world space.
    const quad = new T.PlaneGeometry(1, 1);
    function particles(count, vertex, fragment, order, additive = false, geometry = null) {
      const mat = new T.ShaderMaterial({
        uniforms, transparent: true, depthWrite: false,
        vertexShader: field + vertex, fragmentShader: field + fragment
      });
      if (additive) mat.blending = 2; // AdditiveBlending in the local Three subset
      mat.onBeforeRender = bindShadow;
      const mesh = geometry ? new T.Mesh(geometry, mat) : new T.InstancedMesh(quad, mat, count);
      mesh.frustumCulled = false;
      mesh.renderOrder = order;
      scene.add(mesh);
      return mesh;
    }

    // Batch the small streaks into one indexed mesh. Each quad stores
    // only a fixed random seed in position and shares the same shader.
    const m = new T.Matrix4();
    let bits = seed;
    function next() {
      bits = (Math.imul(bits, 1664525)+1013904223) >>> 0;
      return bits/4294967296;
    }
    const fieldGeometry = new T.BufferGeometry();
    const seeds = new Float32Array(settings.drops*12);
    const indices = [];
    for (let i=0; i<settings.drops; i++) {
      const x=next(), y=next(), z=next(), v=4*i;
      for (let j=0; j<4; j++) {
        const k=(v+j)*3;
        seeds[k]=x;
        seeds[k+1]=y;
        seeds[k+2]=z;
      }
      indices.push(v,v+1,v+2, v+2,v+1,v+3);
    }
    fieldGeometry.setAttribute('position',new T.Float32BufferAttribute(seeds,3));
    fieldGeometry.setIndex(indices);
    const rain = particles(settings.drops, `
      varying vec2 coord;
      varying vec3 radiance;
      void main() {
        vec3 seed=position;
        bool closeDrop=seed.x<.44;
        seed.x=closeDrop ? seed.x/.44 : (seed.x-.44)/.56;
        vec2 corner=vec2(gl_VertexID & 1,(gl_VertexID >> 1) & 1)-.5;
        vec3 size=closeDrop ? vec3(83.,54.,48.) : vec3(326.,196.,240.);
        float speed=(closeDrop ? 13. : 17.)+seed.z*3.;
        vec3 falls=vec3(speed*.053,-speed,0.)*clock;
        vec3 r=mod(seed*size+falls-stable(cameraPosition)+size*vec3(.5,.5,0.),size)
          -size*vec3(.5,.5,1.);
        float depth=-r.z/size.z;
        float fade=smoothstep(.04,.19,depth)*(1.-smoothstep(.8,1.,depth));
        fade*=1.-smoothstep(.39,.5,max(abs(r.x/size.x),abs(r.y/size.y)));
        vec3 pos=cameraPosition+r;
        vec3 wake=pos-shipPosition;
        float nearHull=chaseView*exp(-dot(wake,wake)*.043);
        pos.x+=clamp(wake.x,-1.,1.)*nearHull*velocity*.019;
        float l=(closeDrop ? 1.23 : 2.14)*(.65+seed.y*.63);
        // The upper end is older than the lower end. Project the
        // exposure along the camera tangent to streak past the shoulders.
        float sweep=velocity*(closeDrop?.024:.012);
        pos+=vec3(-.053,1.,0.)*l*corner.y;
        pos-=vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z)*sweep*corner.y;
        vec4 view=viewMatrix*vec4(pos,1.);
        float width=max(.014,-view.z*2.8/(viewport.y*projectionMatrix[1][1]));
        view.x+=corner.x*width;
        gl_Position=projectionMatrix*view;
        coord=corner*2.;
        vec3 light=vec3(.49,.65,.71)*(.12+.88*visibleSky(pos))+bayLight(pos,0.)*2.;
        if(pools[0].y>-1000.) for(int i=0;i<3;i++) {
          vec3 v=pools[i]-pos;
          light+=vec3(2.6,1.42,.67)*345./(345.+dot(v,v))*(1.-smoothstep(265.,345.,cameraPosition.z-pools[i].z));
        }
        if(beamPower>0.) {
          vec3 p=pos-beam, dir=beamDirection();
          float t=clamp(dot(p,dir),0.,290.);
          light+=vec3(.76,.87,.92)*beamPower*(1.-smoothstep(1.,4.+t*.12,length(p-dir*t)));
        }
        for(int i=0;i<signCount;i++) {
          light+=(2.25+.7*district)*signColors[i]*signFalloff(signLocations[i]-pos,signRadii[i]);
        }
        light+=nearHull*(vec3(.85,.09,.04)+vec3(.21,.62,.92)*velocity*.032);
        radiance=light*fade*strengths.x*(1.-reclaimed)*pow(1.-dust,1.65)*(1.-.42*district)*(closeDrop ? .151 : .103)*(.53+.47*seed.z);
      }`, `
      varying vec2 coord;
      varying vec3 radiance;
      void main(){
        float alpha=(1.-abs(coord.x))*(1.-coord.y*coord.y);
        gl_FragColor=vec4(radiance,alpha);
      }`, 30, true, fieldGeometry);
    // Both weather effects reuse the same indexed seeds.
    const snowfall=particles(settings.drops,`
      varying vec2 flake;
      varying float opacity;
      void main(){
        vec2 corner=vec2(gl_VertexID & 1,(gl_VertexID >> 1) & 1)-.5;
        float seed=position.z;
        bool closeSnow=position.x<.29;
        vec3 start=position;
        start.x=closeSnow?position.x/.29:(position.x-.29)/.71;
        vec3 span=closeSnow?vec3(77.,46.,64.):vec3(370.,186.,384.);
        float swirl=sin(clock*.74+seed*53.);
        vec3 push=vec3((3.3+seed*3.)*clock+swirl*1.7,-clock*(1.+seed*1.9)+.6*swirl,0.);
        vec3 p=mod(start*span+push-stable(cameraPosition)+span*.5,span)-span*.5;
        p.z-=span.z*.5;
        float depth=-p.z/span.z;
        float fade=smoothstep(.05,.21,depth)*(1.-smoothstep(.73,.99,depth));
        fade*=1.-smoothstep(.39,.5,max(abs(p.x/span.x),abs(p.y/span.y)));
        float eddy=sin(clock*.45+depth*2.+.06*p.y);
        p.x+=eddy*(1.+5.*squall)+squall*4.*sin(clock+seed*19.);
        p.y+=.65*squall*sin(.2*p.x+clock*.79);
        vec4 eye=viewMatrix*vec4(cameraPosition+p,1.);
        float size=max(.021+seed*.112,-eye.z*(2.4+3.*seed)/(projectionMatrix[1][1]*viewport.y));
        eye.xy+=size*vec2(corner.x*(1.+squall)+corner.y*.52,corner.y);
        flake=2.*corner;
        opacity=fade*winter*(.14+.65*squall)*(1.-.71*highCloud)*(.43+seed*.57);
        gl_Position=projectionMatrix*eye;
      }`,`
      varying vec2 flake;
      varying float opacity;
      void main(){gl_FragColor=vec4(.953,.978,1.,exp(-2.6*dot(flake,flake))*opacity);}
      `,32,false,fieldGeometry);
    snowfall.visible=false;

    const dustField = particles(settings.drops, `
      varying vec2 coord;
      varying float opacity;
      void main(){
        vec2 corner=vec2(gl_VertexID & 1,(gl_VertexID >> 1) & 1)-.5;
        bool closeGrain=position.x<.34;
        vec3 size=closeGrain ? vec3(108.,55.,64.) : vec3(410.,182.,320.);
        vec3 wind=vec3(10.+position.y*9.,.21+(position.z-.5)*2.,-4.7);
        vec3 r=mod(position*size+clock*wind-stable(cameraPosition)+size*vec3(.5,.5,0.),size)
          -size*vec3(.5,.5,1.);
        float depth=-r.z/size.z;
        float fade=smoothstep(.045,.19,depth)*(1.-smoothstep(.74,1.,depth));
        fade*=1.-smoothstep(.38,.5,max(abs(r.x/size.x),abs(r.y/size.y)));
        float gust=.53+.47*sin(clock*.43+position.z*26.+r.y*.025);
        vec4 view=viewMatrix*vec4(cameraPosition+r,1.);
        float width=max(.028,-view.z*2.9/(viewport.y*projectionMatrix[1][1]));
        view.xy+=corner*vec2(width*(1.7+position.z*2.0),width*.73);
        gl_Position=projectionMatrix*view;
        coord=corner*2.;
        opacity=fade*dust*gust*(closeGrain?.066:.040);
      }`, `
      varying vec2 coord;
      varying float opacity;
      void main(){
        float alpha=exp(-3.5*dot(coord,coord))*opacity;
        gl_FragColor=vec4(.92,.60,.32,alpha);
      }`, 31, false, fieldGeometry);
    dustField.visible = false;

    const steam = particles(5*cityCapacity.stack, `
      varying vec2 coord;
      varying float strength, phase;
      varying vec3 tint;
      void main(){
        vec3 src=instanceMatrix[3].xyz;
        float w=instanceMatrix[0][0];
        vec4 p=viewMatrix*vec4(src,1.);
        coord=uv;
        phase=src.x*.036;
        tint=vec3(.42,.56,.69);
        for(int i=0;i<signCount;i++)
          tint+=signColors[i]*signFalloff(signLocations[i]-src,signRadii[i])*1.22;
        strength=(.62-.13*district)*(1.-amberAt(src))*(1.-smoothstep(420.,1200.,length(p.xyz)));
        p.xy+=vec2(position.x*w*2.9+uv.y*w*(.9+.32*sin(phase+clock*.27)),uv.y*w*3.2);
        gl_Position=projectionMatrix*p;
      }`, `
      varying vec2 coord;
      varying float strength, phase;
      varying vec3 tint;
      void main(){
        vec2 q=vec2(coord.x,coord.y-clock*.061);
        float wave=texture2D(grain,q*.024+phase).r;
        float n=texture2D(grain,q*.069+vec2(phase,clock*.016)).g;
        float t=coord.y;
        float radial=abs(coord.x-.5+.26*t*(wave-.5));
        float density=1.-smoothstep(.018,.125+t*.36,radial);
        density*=smoothstep(0.,.06,t)*(1.-smoothstep(.1,1.,t));
        gl_FragColor=vec4(tint,strength*density*(.17+wave*.55+n*.51));
      }`, 10);

    // Depth-tested halos around actual luminous fittings. No full-screen
    // blur of the skyline, wall panels or sky.
    const glow = particles(5*cityCapacity.light, `
      varying vec2 coord;
      varying vec3 power;
      void main(){
        vec3 src=instanceMatrix[3].xyz;
        vec4 p=viewMatrix*vec4(src,1.);
        float size=instanceMatrix[0][0];
        bool red=instanceMatrix[1][1]<0.;
        bool cold=instanceMatrix[1][1]>1.5;
        float fade=1.-smoothstep(200.,1200.,length(p.xyz));
        power=red ? vec3(1.,.105,.024)*beacon(src) : vec3(1.,.51,.17);
        if(cold) power=vec3(.38,.75,1.);
        // A broader halo in the low clouds around amber industrial lamps.
        float scatter=(red || cold)?0.:(1.-district)*(1.-reclaimed);
        power*=1.+.26*scatter;
        power*=strengths.z*fade*(1.-amberAt(src))*(size>16. ? .82 : .4);
        coord=position.xy*2.;
        p.z+=min(1.6,size*.12);
        p.xy+=position.xy*(size+max(0.,-p.z)*.019)*(1.+.37*scatter);
        gl_Position=projectionMatrix*p;
      }`, `
      varying vec2 coord;
      varying vec3 power;
      void main(){
        float r2=dot(coord,coord);
        float brightness=exp(-5.5*r2)*.4+exp(-38.*r2)*.85;
        gl_FragColor=vec4(power,brightness);
      }`, 20, true);

    let builds = -1;
    function update(world, camera, seconds) {
      if (world.builds !== builds) {
        shadow.needsUpdate = true;
        builds = world.builds;
      }
      let count=0;
      for(const {data} of world.slots){
        if(!data.visible || camera.position.z-data.position.z>1160)continue;
        for(const f of data.falls){
          const z=data.position.z+f.z;
          if(camera.position.z-z>1120 || z-camera.position.z>100)continue;
          const sites=uniforms.falls.value;
          sites[4*count]=f.x;
          sites[4*count+1]=f.y;
          sites[4*count+2]=z;
          sites[4*count+3]=f.w;
          uniforms.heights.value[count++]=f.h;
        }
      }
      uniforms.fallCount.value=count;
      uniforms.origin.value = (world.distance-world.offset)%30720;
      uniforms.clock.value = seconds;
      snowfall.visible=uniforms.winter.value>0;
      dustField.visible = uniforms.dust.value > 0;
      rain.visible = uniforms.strengths.value.x>0 && uniforms.dust.value < 1 && uniforms.reclaimed.value < 1;
      uniforms.beamPower.value = 0;
      glow.count = steam.count = 0;
      let strips=0;
      uniforms.spans.value.fill(0);
      for (const p of lamps) p.set(0,-5000,0);
      for (const { data } of world.slots) {
        const z = data.position.z, start = camera.position.z-z;
        if (!data.visible || start > 1200 || start < -960) continue;
        if (data.lamps.length && start >= -248 && start <= 226) {
          uniforms.apron.value.set(data.apron.x, data.apron.y, z-data.apron.d);
          data.lamps.forEach((p,i) => lamps[i].set(p.x,p.y,z-p.d));
        }
        for (const p of data.effects) {
          if (p.type === 'canopy') {
            if(start+p.d<410 && start+p.d+Math.abs(p.size)>-60 && strips<2){
              uniforms.canopies.value[strips].set(p.x,p.y,z-p.d);
              uniforms.spans.value[strips++]=p.size;
            }
            continue;
          }
          if (p.type === 'beam') {
            const distance = start+p.d;
            const strength = (1-T.MathUtils.smoothstep(distance,330,710))*T.MathUtils.smoothstep(distance,-65,85);
            if (strength > uniforms.beamPower.value) {
              uniforms.beamPower.value = strength;
              beam.set(p.x,p.y,z-p.d);
            }
            continue;
          }
          const mesh = p.type === 'steam' ? steam : glow;
          m.makeScale(p.size,p.type === 'beacon' ? -1 : p.type === 'cold' ? 2 : 1,1).setPosition(p.x,p.y,z-p.d);
          mesh.setMatrixAt(mesh.count++, m);
        }
      }
      glow.instanceMatrix.needsUpdate = steam.instanceMatrix.needsUpdate = true;
    }
    return { uniforms, atmosphere, update, bindShadow, quality, ratio: settings.ratio };
  }
  return { presets, create };
})();
