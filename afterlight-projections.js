'use strict';

// One reusable rig for each one-off landmark. The section owns its transform,
// while geometry and artwork survive both rewinds and slot recycling.
function afterlightProjections(T, weather, plate) {
  const uniforms = weather.uniforms;
  const sheet = new T.PlaneGeometry(1,1,36,42);
  const plain = new T.PlaneGeometry(1,1);
  const rigs = {};
  // The layer IDs are shared by the vertex and fragment stages.
  const label=0, portrait=1, jelly=2, veil=3, rays=4, lens=5, ribbon=6;
  const vertexShader = `
    uniform float clock, mode;
    varying vec2 q;
    varying vec3 point;
    void main(){
      q=uv;
      vec3 p=position;
      if(mode==1. || mode==2.) {
        // Bow the light field and model the face of the projector in relief.
        float arc=1.-4.*p.x*p.x;
        p.z+=arc*(.044+.063*exp(-14.*pow(abs(p.y-.18),2.)));
        if(mode==2.) {
          p.y+=.021*sin(clock*.43);
          p.x+=.028*sin(uv.y*6.+clock*.58)*(1.-uv.y);
        }
      }
      if(mode==3.) {
        p.z+=.09*sin(p.x*4.+clock*.23);
      }
      if(mode==6.) {
        p.x+=.14*sin(4.6*p.y+clock*.49);
        p.z+=.09*cos(6.*p.y+clock*.36)+.12*sin(q.x*3.14);
      }
      point=(modelMatrix*vec4(p,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
    }`;
  const fragmentShader = `
    uniform float clock, mode;
    uniform sampler2D art, grain;
    uniform vec3 hue;
    varying vec2 q;
    varying vec3 point;
    void main(){
      float range=length(cameraPosition-point);
      float f=1.-smoothstep(390.,1220.,range);
      float row=q.y*251.;
      float line=1.-smoothstep(.24,.56,fwidth(row));
      float weave=.95+.05*line*cos(6.283*row);
      float scan=exp(-40.*abs(q.y-fract(clock*.066)));
      float pulse=.92+.08*sin(.46*clock);
      vec3 rgb;
      if(mode==3.) {
        float x=q.x-.5;
        float v=q.y+.22*x+.074*sin(clock*.37+x*5.);
        float radius=length(vec2(x*.39,v-.54));
        float band=1.-smoothstep(.24,.246,radius);
        float rim=exp(-78.*abs(radius-.245));
        float fold=.5+.5*cos(6.283*(v+x*.65));
        rgb=hue*(.08+.16*fold+.28*rim)+vec3(.94,.31,.36)*band*.19;
      } else if(mode==6.) {
        // Travelling filaments on the curved light sheets.
        float strand=.33+.67*pow(.5+.5*cos(59.*q.x+4.*sin(9.*q.y+clock*.27)),5.);
        float sweep=exp(-16.*abs(q.y-fract(clock*.064+q.x*.21)));
        float center=exp(-5.*abs(q.x-.5));
        float ends=smoothstep(.03,.24,q.y)*(1.-smoothstep(.7,1.,q.y));
        rgb=hue*center*ends*strand*(.47+.62*sweep);
      } else if(mode==5.) {
        vec2 uv=q-.5;
        float r=length(uv);
        float angle=atan(uv.y,uv.x);
        float segments=smoothstep(-.93,-.67,sin(24.*angle));
        float arc=1.-smoothstep(.004,.009+fwidth(r),abs(r-.37));
        float lens=.27*exp(-6.*r)+.95*exp(-33.*r);
        float beam=pow(.5+.5*sin(angle*3.+clock*.57),4.);
        rgb=hue*(lens+arc*segments*(.28+beam*.42)+.42*exp(-93.*abs(r-.205)));
      } else if(mode==4.) {
        // A fan of fine vertical projector rays rooted in the emitter.
        float x=(q.x-.5)/(.055+1.12*q.y);
        float ray=texture2D(grain,vec2(x*.45,clock*.002)).g;
        float shape=(1.-smoothstep(.08,.54,abs(x)))*(1.-smoothstep(.03,.96,q.y));
        rgb=hue*shape*(.12+.53*pow(ray,3.)+.18*pow(.5+.5*cos(x*62.),10.));
      } else {
        rgb=texture2D(art,q).rgb;
        if(mode>0.) {
          vec3 halo=texture2D(art,q,4.7).rgb;
          rgb=max(vec3(0.),rgb-.012)*.65+.15*halo;
          rgb*=smoothstep(.01,.23,q.y);
        }
      }
      vec2 edge=min(q,1.-q);
      float mask=smoothstep(0.,.018,min(edge.x,edge.y));
      if(mode==3.) mask=smoothstep(0.,.004,edge.x)*smoothstep(0.,.08,edge.y);
      float power=f*mask*pulse*weave*(1.+scan*.13);
      float opacity=mode==1. || mode==2. ? .52*sqrt(max(rgb.r,rgb.b)) : 0.;
      gl_FragColor=vec4(rgb*power,opacity*power);
    }`;
  function campaign(name, color, copy) {
    const rig=rigs[name]=new T.Group();
    const hue=new T.Vector3(...color);
    function layer(mode, art, x,y,z,w,h, angle=0) {
      const material=new T.ShaderMaterial({
        uniforms: { clock:uniforms.clock, grain:uniforms.grain, mode:{value:mode}, hue:{value:hue}, art:{value:art} },
        transparent:true, depthWrite:false, premultipliedAlpha:true, side:T.DoubleSide,
        vertexShader, fragmentShader
      });
      material.forceSinglePass=true;
      const mesh=new T.Mesh((mode>=portrait && mode<=veil || mode===ribbon) ? sheet : plain,material);
      mesh.position.set(x,y,z);
      mesh.rotation.y=angle;
      if (mode===lens) mesh.rotation.x=-Math.PI/2;
      mesh.scale.set(w,h,1);
      mesh.renderOrder=14;
      rig.add(mesh);
    }
    if(name==='veil') {
      for(let i=-1;i<=1;i++) {
        layer(veil,null,i*.303,i*.051,i*.13,.496,.88,-.14);
        layer(rays,null,i*.303,-.247,i*.13,.49,.49,-.14);
      }
      return;
    }
    if(name==='chorus') {
      for(let i=-2;i<=2;i++) {
        layer(ribbon,null,i*.125,-.031*Math.abs(i),-.11*Math.abs(i),.41,.92,.11*i);
      }
      layer(rays,null,0,-.22,0,1,.54);
      layer(lens,null,0,-.496,0,.62,.62);
      return;
    }
    const pink=name!=='pelagia';
    const texture=plate(name,name==='nacre'?680:1024,name==='nacre'?1024:1536,()=>{});
    if(name==='vesper') uniforms.roseMap.value=texture;
    if(name==='pelagia') uniforms.tideMap.value=texture;
    if(name==='nacre') uniforms.nacreMap.value=texture;
    layer(pink ? portrait : jelly,texture,0,0,0,1,1);
    layer(rays,null,0,-.058,.011,1,.88);
    layer(lens,null,0,-.469,0,.72,.72);
    const logo=plate(null,1024,256,ctx=>{
      ctx.fillStyle='#000';
      ctx.fillRect(0,0,1024,256);
      ctx.textAlign='center';
      ctx.fillStyle=pink?'#ffe1f2':'#cffcff';
      ctx.font=pink?'152px Georgia':'500 126px system-ui';
      ctx.letterSpacing='43px';
      ctx.fillText(name.toUpperCase(),532,145);
      ctx.font='500 34px system-ui';
      ctx.letterSpacing='11px';
      ctx.fillText(copy,518,223);
    });
    layer(label,logo,0,-.349,.128,.66,.11);
  }
  campaign('vesper',[1,.28,.59],'PARFUM DE NUIT');
  campaign('pelagia',[.12,.81,1],'THE LIVING ARCHIVE');
  campaign('veil',[.75,.35,.76]);
  campaign('chorus',[.63,.41,1]);
  campaign('nacre',[1,.29,.58],'ACOUSTIC MEMORIES');

  // Meridian uses actual rings so the parallax changes as the camera passes.
  const meridian=rigs.meridian=new T.Group();
  const rings=new T.Group();
  const arcMaterial=new T.ShaderMaterial({
    uniforms:{ clock:uniforms.clock },
    transparent:true, depthWrite:false, blending:2,
    vertexShader:`
      varying vec2 coord;
      varying vec3 worldPoint;
      void main(){
        coord=uv;
        worldPoint=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(worldPoint,1.);
      }`,
    fragmentShader:`
      uniform float clock;
      varying vec2 coord;
      varying vec3 worldPoint;
      void main(){
        float distanceFade=1.-smoothstep(460.,1150.,length(cameraPosition-worldPoint));
        float packet=pow(.5+.5*sin(coord.x*16.-clock*.73),5.);
        float dash=.42+.58*smoothstep(-.5,-.1,cos(coord.x*120.));
        vec3 color=mix(vec3(.25,.64,.81),vec3(.65,.88,1.),packet);
        gl_FragColor=vec4(color,(.41+packet*.38)*dash*distanceFade);
      }`
  });
  const arc=new T.TorusGeometry(.44,.004,6,100,Math.PI*1.82);
  for(let i=0;i<5;i++){
    const ring=new T.Mesh(arc,arcMaterial);
    ring.rotation.set(.24+i*.27,.7+i*.49,i*1.2);
    ring.scale.setScalar(1-.137*i);
    ring.renderOrder=14;
    rings.add(ring);
  }
  meridian.add(rings);
  meridian.animate=seconds=>{ rings.rotation.set(.16,seconds*.105,-.24); };
  return rigs;
}
