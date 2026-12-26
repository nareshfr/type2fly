'use strict';

// One mipmapped branch spray, cut out in the opaque pass. Generate on first
// use, so a run in another district doesn't pay for the foliage texture.
function reclaimedLeaves(T) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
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
      for(let i=0;i<17;i++){
        const angle=random()*6.283, radius=Math.sqrt(random())*24;
        const px=u+Math.sin(angle)*radius, py=v+Math.cos(angle)*radius*.73;
        const grey=Math.floor(tone+random()*63);
        ctx.fillStyle='rgb('+[grey,grey,grey]+')';
        ctx.beginPath();
        ctx.ellipse(px,py,1.25+random()*1.95,2.45+random()*3.6,angle,0,Math.PI*2);
        ctx.fill();
      }
    }
  }
  for(let i=-2;i<=2;i++)sprig(128,0,i*.47,53,3);
  const map=new T.DataTexture(new Uint8Array(ctx.getImageData(0,0,256,256).data.buffer),256,256,T.RGBAFormat);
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
    function spray([x,y,z],a,w,h,lean,tone){
      const dx=Math.sin(a),dz=Math.cos(a);
      const p=(s,t)=>[x+dz*w*s+dx*t*lean,y+h*t,z-dx*w*s+dz*t*lean];
      const a0=p(-.5,0),b=p(.5,0),c=p(.5,1),d=p(-.5,1);
      triangle(a0,b,c,tone,[0,0,1,0,1,1]);
      triangle(a0,c,d,tone,[0,0,1,1,0,1]);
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
        const end=[lean+r*Math.sin(a),.048+i*.024+random()*.052,r*Math.cos(a),.006];
        const elbow=[start[0]+r*.58*Math.sin(a+.35),end[1]-.11,r*.54*Math.cos(a+.35),.012];
        limb([start,elbow,end],5);
        for(let j=-1;j<=1;j++){
          const angle=a+j*.96;
          const tip=[end[0]+.079*Math.sin(angle),end[1]+random()*.047,end[2]+.079*Math.cos(angle),.002];
          limb([j===-1?elbow:end,tip],3);
          if(dead && random()<.94)continue;
          for(let k=0;k<4;k++){
            spray(tip,angle+k*1.61,.18+random()*.14,.064+random()*.087,.04+random()*.086,.64+random()*.39);
          }
        }
      }
    });
  }
  const vine=mesh(439,(random,limb,spray)=>{
    for(let i=0;i<10;i++){
      const x=(random()-.5)*.71, steps=3+Math.floor(random()*12),path=[];
      for(let j=0;j<=steps;j++){
        const p=[x+.034*Math.sin(i+j*.62)+j*.004*Math.cos(i),.49-j*.062,
          .024+.14*Math.cos(i+j*.57),.007-j*.00034];
        path.push(p);
        if(j<steps){
          for(let k=0;k<2;k++)spray(p,i+j*2.32+k*1.4,.08+random()*.09,-.073-random()*.048,.11,.68+random()*.47);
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
      spray([.15*Math.sin(a),-.5,.15*Math.cos(a)],a*1.73,.39+random()*.31,.43+random()*.57,.16,.7+random()*.44);
    }
  });
  return {tree:tree(88,.024), sapling:tree(175,-.103), snag:tree(11,.082,true), vine, scrub};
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
        if(plant>0. && mask.a<mix(.34,.115,smoothstep(40.,420.,d)))discard;
        float sun=abs(dot(normalize(surface),normalize(vec3(-.46,.8,.38))));
        float fleck=texture2D(grain,panel.xy*.044+panel.z*.035).r;
        float shade=visibleSky(world+vec3(0.,1.5,0.));
        vec3 wood=vec3(.146,.131,.105)*(.45+.61*sun+.41*fleck);
        vec3 green=tint*plant*(.43+.99*mask.r+.13*fleck)*(.69+.4*leaflet.y+.17*sun);
        vec3 color=mix(wood,green,step(.25,plant))*(.61+.39*shade);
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
