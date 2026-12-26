'use strict';

// One mipmapped atlas of branch sprays and ferns, cut out in the opaque pass. Generate on first
// use, so a run in another district doesn't pay for the foliage texture.
function reclaimedLeaves(T) {
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=256;
  const ctx=canvas.getContext('2d');
  const random=AfterlightWorld.randomStream(835,31);
  function sprig(x,y,a,len,depth){
    const u=x+Math.sin(a)*len,v=y+Math.cos(a)*len;
    ctx.strokeStyle='#454545';
    ctx.lineWidth=.9+depth*.7;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
    if(depth){
      for(let i=-1;i<=1;i++)sprig(u,v,a+i*.67+random()*.68-.34,len*(.57+random()*.29),depth-1);
    }else{
      const tone=80+random()*96;
      for(let i=0;i<13;i++){
        const angle=random()*6.283, radius=Math.sqrt(random())*24;
        const px=u+Math.sin(angle)*radius, py=v+Math.cos(angle)*radius*.73;
        const grey=Math.floor(tone+random()*63);
        ctx.fillStyle='rgb('+[grey,grey,grey]+')';
        ctx.beginPath();
        ctx.ellipse(px,py,1.03+random()*1.57,2.27+random()*3.18,angle,0,Math.PI*2);
        ctx.fill();
      }
    }
  }
  for(let i=-2;i<=2;i++)sprig(128,0,i*.47,53,3);
  // Sickle-shaped fern pinnae. Keep transparent gaps even at the tips.
  ctx.translate(384,2);
  for(let j=-2;j<=2;j++){
    ctx.save();
    ctx.rotate(j*.24);
    const len=237-Math.abs(j)*24;
    ctx.fillStyle='#666';
    ctx.fillRect(-1,0,2,len);
    for(let i=1;i<23;i++)for(const side of [-1,1]){
      const y=len*i/24, w=(18+random()*22)*Math.sin(i/23*Math.PI)**.55;
      const c=Math.round(75+i*4+random()*64);
      ctx.fillStyle='rgb('+[c,c,c]+')';
      ctx.beginPath();
      ctx.moveTo(0,y);
      ctx.quadraticCurveTo(side*w*.58,y+3,side*w,y+21);
      ctx.quadraticCurveTo(side*w*.43,y+10,0,y+8);
      ctx.fill();
    }
    ctx.restore();
  }
  const map=new T.DataTexture(new Uint8Array(ctx.getImageData(0,0,512,256).data.buffer),512,256,T.RGBAFormat);
  map.magFilter=T.LinearFilter;
  map.minFilter=1008; // LinearMipmapLinearFilter
  map.generateMipmaps=map.needsUpdate=true;
  return map;
}

function reclaimedGrowth(T){
  function mesh(seed,build){
    const points=[],growth=[],uv=[];
    const random=AfterlightWorld.randomStream(seed,79);
    function triangle(a,b,c,tone,coords){
      points.push(...a,...b,...c);
      growth.push(tone,tone,tone);
      uv.push(...coords);
    }
    // Rings normal to the limb, including shallow roots and lateral forks.
    function limb(path,sides=4){
      let prev;
      path.forEach(([x,y,z,r],i)=>{
        const a=path[Math.max(0,i-1)], b=path[Math.min(i+1,path.length-1)];
        const dir=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
        const right=new T.Vector3(0,0,1).cross(dir).normalize();
        const up=dir.cross(right);
        const ring=Array.from({length:sides},(_,j)=>{
          const angle=j*Math.PI*2/sides;
          const p=new T.Vector3(x,y,z).addScaledVector(right,r*Math.sin(angle)).addScaledVector(up,r*Math.cos(angle));
          return [p.x,Math.max(-.5,p.y),p.z];
        });
        if(prev)for(let j=0;j<sides;j++){
          const k=(j+1)%sides;
          triangle(prev[j],ring[j],ring[k],0,[0,0,0,0,0,0]);
          triangle(prev[j],ring[k],prev[k],0,[0,0,0,0,0,0]);
        }
        prev=ring;
      });
    }
    function spray([x,y,z],a,w,h,lean,tone,fern=false){
      const dx=Math.sin(a),dz=Math.cos(a);
      const p=(s,t)=>[x+dz*w*s+dx*t*lean,y+h*t,z-dx*w*s+dz*t*lean];
      const a0=p(-.5,0),b=p(.5,0),c=p(.5,1),d=p(-.5,1);
      const u=fern?.502:.002,v=u+.496;
      triangle(a0,b,c,tone,[u,0,v,0,v,1]);
      triangle(a0,c,d,tone,[u,0,v,1,u,1]);
    }
    build(random,limb,spray);
    // Fit all variants into the same conservative unit clearance envelope.
    const scale=.5/points.reduce((m,v,i)=>i%3===1?m:Math.max(m,Math.abs(v)),.5);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points.map((p,i)=>i%3===1?p:p*scale),3));
    g.setAttribute('growth',new T.Float32BufferAttribute(growth,1));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.computeVertexNormals();
    return g;
  }
  function tree(seed,lean,dead=false){
    return mesh(seed,(random,limb,spray)=>{
      const trunk=[[0,-.5,0,.054],[-.012,-.41,.008,.033],[lean*.47,-.21,-.012,.024],
        [lean,-.045,.012,.018],[lean*.74,.125,0,.011],[lean+.064,.34,.035,.003]];
      limb(trunk,7);
      for(let i=0;i<6;i++){
        const a=i*2.4,r=.12+random()*.11;
        limb([trunk[1], [.068*Math.sin(a),-.481,.068*Math.cos(a),.016],
          [r*Math.sin(a+.22),-.496,r*Math.cos(a+.22),.003]]);
      }
      for(let i=0;i<10;i++){
        const a=i*2.4+random()*.45, r=(.20+random()*.11)*(1-i*.055);
        const start=trunk[2+Math.floor(i/4)];
        const end=[lean+r*Math.sin(a),-.07+i*.032+random()*.117,r*Math.cos(a),.006];
        const elbow=[start[0]+r*.58*Math.sin(a+.35),end[1]-.11,r*.54*Math.cos(a+.35),.012];
        limb([start,elbow,end],5);
        for(let j=-1;j<=1;j++){
          const angle=a+j*.96;
          const tip=[end[0]+.079*Math.sin(angle),Math.min(.355,end[1]+random()*.038),end[2]+.079*Math.cos(angle),.002];
          limb([j===-1?elbow:end,tip],3);
          if(dead && random()<.94)continue;
          for(let k=0;k<4;k++){
            spray(tip,angle+k*1.61,.18+random()*.14,.064+random()*.071,.04+random()*.086,.64+random()*.39);
          }
        }
      }
    });
  }
  // Two mature silhouettes. Fluted buttresses meet a crooked bole, then
  // each fork splits into lighter sun-seeking branches. Leaf sprays attach
  // at different heights rather than closing over a single crown plane.
  function veteran(seed,banyan){
    return mesh(seed,(rand,limb,spray)=>{
      const lean=banyan?-.056:.09;
      const trunk=[[0,-.5,0,.085],[.011,-.43,.019,.061],
        [lean*.26,-.32,.013,.052],[lean,-.18,-.014,.043],
        [lean*.63,-.048,-.034,.029],[lean*.76,.072,.014,.018]];
      limb(trunk,11);
      for(let i=0;i<11;i++){
        const a=i*2.4,r=.18+rand()*.18;
        const spur=(t,y,w,j)=>[Math.sin(a+j)*t,y,Math.cos(a+j)*t,w];
        limb([[lean,-.18,-.014,.026],spur(.038,-.31,.029,.34),spur(.057,-.411,.032,.19),
          spur(.116,-.473,.025,0),spur(r*.71,-.49,.013,-.16),spur(r,-.497,.003,.05)],6);
      }
      function fork(base,a,len,r,depth,rise){
        const curl=(rand()-.5)*1.16;
        const point=(angle,t,h,w)=>[base[0]+Math.sin(angle)*t*len,base[1]+h*rise,
          base[2]+Math.cos(angle)*t*len,w];
        const mid=point(a,.56,.39,r*.72),tip=point(a+curl*.48,1,1,r*.41);
        limb([[...base.slice(0,3),r],mid,tip],depth+4);
        if(banyan && depth===2 && rand()<.58){
          const [x,y,z]=tip;
          for(let k=0;k<4;k++){
            const end=k===0?-.5:y-rand()*.29;
            const dx=rand()*.036;
            limb([tip,[x+dx,(y+end)*.5,z-.014,.0038],[x+dx*.62,end,z-.019,.0018]],4);
          }
        }
        if(depth){
          for(const j of [-1,1])fork(tip,a+curl+j*(.43+rand()*.57),len*(.43+.31*rand()),r*.51,depth-1,.018+.081*rand());
          fork(mid,a+1.36,len*.48,r*.42,0,rise*.55);
        }else{
          const light=.53+rand()*.43+tip[1]*.47;
          for(let k=0;k<6;k++){
            const angle=a+k*2.4;
            spray(tip,angle,.073+rand()*.149,Math.min(.492-tip[1],.047+rand()*.12),
              .044+rand()*.085,light*(.72+rand()*.45));
          }
        }
      }
      for(let i=0;i<12;i++){
        const base=trunk[2+Math.floor(i/3)];
        fork(base,i*2.4+rand()*.59,(banyan?.244:.182)*(1-i*.048),.03-i*.0014,2,
          .072+rand()*.154+(i<6?.059:0));
      }
    });
  }
  // Local -X faces the water. The roots run from the tree base across
  // the coping at y=.25, then cling to the outside face.
  const wallRoot=mesh(185,(rand,limb,spray)=>{
    for(let i=0;i<9;i++){
      const z=(i-4)*.077+rand()*.092-.04;
      const girth=.52+rand()*.62;
      const path=[[.40,.242,.02,.054*girth]];
      for(let j=1;j<=7;j++){
        const t=j/7;
        path.push([.4-.786*t,.249+.012*Math.sin(i+j*2),
          z*t+.05*Math.sin(i*4+j*1.2),(.049-.024*t)*girth]);
      }
      path.push([-.449,.266,z,.022*girth],[-.469,.23,z+.023,.021*girth]);
      const n=4+Math.floor(rand()*6);
      for(let j=0;j<n;j++){
        const p=[-.461+.015*Math.sin(i+j),.19-j*.079,z+.063*Math.cos(i+j*.87),.02*girth*(1-j/n)];
        path.push(p);
        if(j%2===0 && j<8){
          limb([p,[-.466,p[1]-.07,p[2]+.041,.005],[-.458,p[1]-.14,p[2]+.052,.001]],3);
          spray(p,-1.57,.23,-.09,.064,.83);
        }
      }
      limb(path,5);
    }
  });
  const vine=mesh(439,(random,limb,spray)=>{
    for(let i=0;i<10;i++){
      const x=(random()-.5)*.75, steps=2+Math.floor(random()*13),path=[];
      for(let j=0;j<=steps;j++){
        const p=[x+.034*Math.sin(i+j*.62)+j*.004*Math.cos(i),.49-j*.062,
          .024+.14*Math.cos(i+j*.57),.007-j*.00034];
        path.push(p);
        if(j<steps){
          for(let k=0;k<2;k++)spray(p,i+j*2.32+k*1.4,(.121+random()*.134)*(1-j*.043),-.085-random()*.052,.137,.69+random()*.47,j%3===1);
          if(j%4===1){
            const q=[p[0]+.066*Math.sin(i+j),p[1]-.079,p[2]+.068,.002];
            limb([p,q],3);
            spray(q,i+j,.12,-.072,.088,.88);
          }
        }
      }
      limb(path,3);
    }
  });
  // Low plants need no trunk mesh. Also used for distant crowns.
  const scrub=mesh(47,(random,limb,spray)=>{
    for(let i=0;i<25;i++){
      const a=i*2.4;
      const fern=i%3!==0;
      const root=.18*random();
      spray([root*Math.sin(a),-.5,root*Math.cos(a)],a,fern?.29:.44,
        .31+random()*.67,random()*.31+.107,.67+random()*.48,fern);
    }
  });
  return {elder:veteran(57,false), banyan:veteran(815,true), wallRoot, tree:tree(88,.024), sapling:tree(175,-.103), snag:tree(11,.082,true), vine, scrub};
}

function reclaimedFoliage(T,weather,varyings,vertexShader){
  const leaves={value:null};
  const material=new T.ShaderMaterial({
    uniforms:{...weather.uniforms,leaves},side:T.DoubleSide,
    vertexShader:'attribute float growth; varying float plant; varying vec2 leaflet; uniform float clock,origin;\n'+
      vertexShader.replace('void main() {','void main() { plant=growth; leaflet=uv;')
        .replace('tint =',`world.x+=uv.y*.087*sin(clock*1.17+world.x*.19+(world.z-origin)*.09817477);
          tint =`),
    fragmentShader:weather.atmosphere+varyings+`
      varying float plant;
      varying vec2 leaflet;
      uniform sampler2D leaves;
      void main(){
        vec3 sight=world-cameraPosition;
        float d=length(sight);
        vec4 mask=texture2D(leaves,leaflet);
        if(plant>0. && mask.a<mix(.38,.173,smoothstep(40.,430.,d)))discard;
        float sun=abs(dot(normalize(surface),normalize(vec3(-.46,.8,.38))));
        float fleck=texture2D(grain,panel.xy*.044+panel.z*.035).r;
        float shade=visibleSky(world+vec3(0.,1.5,0.));
        vec3 bark=texture2D(grain,vec2(panel.x+panel.z,panel.y)*vec2(.029,.003)).rgb;
        float opening=sunPatch(world)*shade;
        float crown=smoothstep(-.24,.39,panel.y/extent.y);
        float outside=smoothstep(.08,.34,length(panel.xz/extent.xz));
        float local=mix(.49,1.19,crown)*mix(.74,1.09,outside);
        float age=.5+.5*sin(extent.x*1.21+extent.z*.69);
        vec3 leafTone=mix(vec3(.77,.96,1.18),vec3(1.11,1.04,.84),age);
        vec3 wood=vec3(.231,.201,.148)*(.29+.63*sun+.38*fleck)
          *(.36+.76*bark.r+.41*bark.g)*(.69+.38*local+opening*.68);
        wood+=vec3(.041,.078,.013)*smoothstep(.49,.85,bark.b*.58+fleck*.42);
        vec3 green=tint*leafTone*plant*(.43+.99*mask.r+.13*fleck)*(.51+.54*leaflet.y+.23*sun)*local;
        green+=vec3(.29,.236,.084)*mask.r*opening*(.41+.76*leaflet.y);
        green+=vec3(.083,.115,.044)*mask.r*shade*sun*local;
        green=splitGrade(green,reclaimedLeaves,0.,reclaimed*(1.-winter));
        vec3 color=mix(wood,green,step(.25,plant))*(.52+.55*shade);
        gl_FragColor=vec4(graded(aerial(color,sight/d,d),gl_FragCoord.xy/viewport.xy),1.);
      }`
  });
  // The cached depth pass uses still leaves. No rectangular card shadows or second shadow map.
  material.depth=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{leaves},
    vertexShader:`
      attribute float growth;
      varying vec2 leaflet;
      varying float plant;
      void main(){
        leaflet=uv;
        plant=growth;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D leaves;
      varying vec2 leaflet;
      varying float plant;
      void main(){
        if(plant>0. && texture2D(leaves,leaflet).a<.17)discard;
        gl_FragColor=vec4(1.);
      }`
  });
  material.ensureLeaves=()=>{if(!leaves.value)leaves.value=reclaimedLeaves(T);};
  material.onBeforeRender=weather.bindShadow;
  return material;
}
