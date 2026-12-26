'use strict';

const ReclaimedDistrict = {
  firstSection: 70,
  frontStart: 32640,
  frontEnd: 33600,
  preview: 33645
};

function buildReclaimedDistrict({ section, path, block, mass, box, range, pick }) {
  const floor=-118, water=-59, length=AfterlightWorld.length;
  const concrete=0x818685, light=0x9a9d95, dark=0x626965, glass=0x263239, iron=0x483e35;
  const leaf=()=>pick([0x566936,0x566c46,0x485c39,0x415739,0x677440]);
  const bounds=path.envelope(0,length), level=path.sample(240).y;
  const edge=side=>side>0?bounds.right:bounds.left;
  const fit=(...args)=>block('fitting',...args);
  const id=section-ReclaimedDistrict.firstSection;
  // A fixed approach gives way to seeded neighbourhoods. Leave the approach
  // to each regulator clear so its silhouette emerges over the flooded basin.
  const landmark=id%11===3;
  const basin=id%11===2 || (!landmark && id>4 && range(0,1)<.18);
  const side=id===0?1:pick([-1,1]);
  const centre=(bounds.left+bounds.right)/2;
  const gap=bounds.right-bounds.left;

  // A separate stream keeps additions from shifting existing buildings.
  const ecology=AfterlightWorld.randomStream(section,Math.round(level*1387));
  const banks={};
  const crossings=[];
  function fall(x,top,z,width,reach,bottom){
    if(top-bottom<4)return;
    block('cascade',x,(top+bottom)/2,z-reach/2,width,top-bottom,reach,light);
  }
  function outlet(x,y,z,w){
    box(x,y-1.6,z+5,w+6,3,12,dark);
    box(x,y+2,z+7,w,5,1.5,glass);
    for(const k of [-1,1]){
      box(x+k*(w*.5+1),y+1,z+4,2,6,10,concrete);
      fit(x+k*w*.47,y+1,z+4,.7,2,11,iron);
    }
    for(let i=-3;i<=3;i++)fit(x+i*w/8,y+2,z+6,.62,5,1,iron);
    for(const k of [-1,1]){
      block('vine',x+k*(w*.5+1),y-6,z-.7,6,18,3,0x405832);
      block('scrub',x+k*(w*.5+1),y+5,z+3,6,3,7,0x566338);
    }
  }
  function contact(s,x,z){
    let y=water;
    const b=banks[s];
    if((x-b.bank)*s>=0 && Math.abs(z-b.d)<166)y=b.lip+1;
    for(const deck of crossings){
      if(Math.abs(deck.x-x)<deck.w/2 && Math.abs(z-deck.d)<deck.l/2)y=Math.max(y,deck.y);
    }
    return y;
  }
  function overflow(s,rim,y,d,deep){
    const x=rim+s*15;
    const z=d-81;
    if(deep && (id===0 || id%5===2)){
      // A ruined filter house drains through two staggered settling pools.
      const head=y+52;
      box(x+s*8,y+25,d-53,45,50,33,dark);
      box(x+s*8,head-2,d-56,49,6,45,concrete);
      for(const k of [-1,1])box(x+14*k,y+22,d-71,6,50,12,concrete);
      outlet(x,head,z,19);
      fall(x,head,z,23,15,y+5);
      box(x,y+2,z-3,32,6,29,concrete);
      box(x,y+5,z-3,28,.6,26,0x234046);
      for(const k of [-1,1])box(x+k*15,y+6,z-4,2,3,27,dark);
      fall(x,y+5,z-17,29,12,contact(s,x,z-26));
    }else if(!deep && id%3===1){
      outlet(x,y-5,z,14);
      box(x,y-1,d-73,21,4,8,concrete);
      fall(x,y-5,z,17,13,contact(s,x,z-10));
    }
  }
  function reservoir(s){
    const x=edge(s)+s*97, z=237;
    const head=level+81+ecology()*52;
    const mouth=id===2?39:23+ecology()*18;
    mass('taper',x+s*11,floor,head-8,z+43,86,72,dark);
    box(x+s*11,head-7,z+37,96,14,70,concrete);
    box(x+s*11,head+.2,z+36,88,1,66,0x304644);
    box(x+s*11,head+2,z+68,94,4,4,dark);
    for(const k of [-1,1]){
      mass('box',x+k*28,floor,head+4,z+10,10,22,concrete);
      box(x+s*11+k*45,head+2,z+36,4,4,66,dark);
      box(x+k*23,head+1,z+2,5,4,9,dark);
      for(let j=0;j<2;j++){
        const at=x+k*(25+j*5);
        block('vine',at,head-9-j*6,z-2,9,24+j*12,4,0x435835);
        block('scrub',at,head+4,z+5,13,9,15,0x455937);
      }
      block('drum',x+34*k,(head+water)/2,z+7,4,head-water,4,iron);
    }
    box(x+s*69,head-14,z+42,76,8,24,concrete);
    outlet(x,head,z-6,mouth);
    fall(x,head,z-6,mouth*1.21,29,water);
    outlet(x+s*29,head-8,z-6,7);
    fall(x+s*29,head-8,z-6,9,19,water);
  }


  function scrub(x,y,d,w,h){
    block('scrub',x,y+h/2-.15,d,w,h,w*.84,leaf(),range(-2,2));
  }
  let matureStand=false;
  function garden(x,y,d,h,kind='tree'){
    // Some mature stands also colonise broad foundations away from the gardens.
    const old=!matureStand && kind==='tree' && h>25 && d>38 && d<442 && ecology()<.25;
    if(old)matureStand=true;
    const width=h*(kind==='sapling'?.95:1.35);
    // The dark, uneven root plate doubles as a soft contact shadow.
    block('drum',x,y+.09,d,width*.49,.32,width*.4,0x342f25,range(-1,1));
    block(old?'elder':kind,x,y+.11+h/2,d,width,h,width*.88,leaf(),range(-3,3));
    for(let i=0;i<3;i++){
      const a=i*2.1+d, r=width*range(.14,.28);
      scrub(x+Math.sin(a)*r,y,d+Math.cos(a)*r,range(8,15),range(3,7));
    }
  }
  function ivy(x,y,d,drop,w,along=false){
    block('vine',x,y+.45-drop/2,d,w,drop,range(3,6),leaf(),along?Math.PI/2:0);
    scrub(x,y-.4,d,Math.min(w,8),range(1.6,3.9));
  }

  // Only plant the open strip along the parapet. The rest of each roof
  // belongs to the next setback, access core or mechanical room.
  function roof(s,x,y,d,w,l,count){
    box(x,y-3.4,d,w,6.8,l,concrete);
    const rim=x-s*w/2;
    box(rim+s*1.5,y+.66,d,3,1.54,l,dark);
    box(rim+s*1.5,y-6.5,d,3.2,1.6,l,iron);
    for(let i=0;i<count;i++){
      const at=d+(i+.5-count/2)*(l-20)/count+range(-6,6);
      const kind=range(0,1)<.07?'snag':i%3===1?'sapling':'tree';
      garden(rim+s*range(15,22),y,at,range(18,29),kind);
      ivy(rim,y+1.28,at+range(-7,7),range(10,42),range(9,21),true);
    }
    if(count){
      const z=d-l*.5;
      for(let i=0;i<3;i++){
        const at=rim+s*(6+i*10+range(-2,2));
        ivy(at,y,z,range(9,33),range(7,19));
      }
    }
  }

  function plantRoom(x,y,d){
    box(x,y+6,d,18,12,19,iron);
    box(x,y+12,d,19,1.7,20,dark);
    for(let i=0;i<6;i++)fit(x,y+2+i*1.55,d-9.9,15,.9,1.7,glass,0,.02);
    for(const dx of [-6,4])block('drum',x+dx,y+16,d+3,3,9,3,iron);
  }

  // The structural spine is set behind a hollow arcade. Floor plates are
  // supported on two sides. Damaged bays retain their exposed service cage.
  function tower(s,d,offset,type){
    const x=edge(s)+s*offset;
    const residential=type==='terrace', ruined=type==='ruin', works=type==='works';
    const w=Math.min(2*(offset-47),range(98,133)),l=range(109,143);
    const podium=level+range(-39,-17);
    const h=residential?range(90,154):works?range(57,104):range(170,320);
    const crown=podium+h;
    const c=pick([light,concrete,dark]);
    const core=x+s*(w*.5+28);
    const face=d-l*.37;
    const wet=range(0,1)>.32;
    mass('taper',x+s*6,floor,podium-3,d,w+10,l+8,dark);
    for(const k of [-1,1]){
      mass('flare',x-s*(w*.5-17),floor,podium-5,d+k*l*.31,32,23,c);
      box(x-s*(w*.5-3),podium-15,d+k*l*.31,6,24,9,dark);
    }
    roof(s,x,podium,d,w,l,wet?4:2);
    mass('shaft',core,floor,crown-4,d+7,w*.84,l*.79,dark);
    if(residential){
      for(let i=0;i<3;i++){
        const y=podium+h*i/3, top=y+h/3;
        const u=x+s*(28+i*31);
        box(u,(y+top)/2-2,d,71,top-y-3,l*.76,glass);
        for(let j=1;j<=3;j++)box(u,y+j*h/12-4,d,76,2.4,l*.79,c);
        for(let j=-2;j<=2;j++)box(u-s*36,(y+top)/2,d+j*18,6,top-y,4,concrete);
        roof(s,u,top,d,88,l*.84,i===1&&!wet?0:3);
      }
    }else if(works){
      box(core-s*23,crown-20,d,118,39,l*.82,dark);
      for(let i=-1;i<=1;i++){
        const at=d+i*33,u=x+s*9;
        block('drum',u,podium+h*.46,at,31,h*.96,31,concrete);
        for(let j=1;j<=4;j++)block('drum',u,podium+h*j*.18,at,32,2,32,iron);
        block('pipe',u+s*28,crown-11,at,64,6,6,iron);
      }
      roof(s,core,crown,d,113,l*.91,1);
      for(let j=0;j<3;j++){
        const top=crown+range(39,102);
        mass('taper',core+s*26,crown,top,d-34+j*34,16,16,iron);
        box(core+s*26,top,d-34+j*34,14,4,14,concrete);
      }
    }else{
      const front=core-s*46;
      const lift=core+s*36;
      mass('taper',lift,floor,crown+range(15,49),d+19,33,l*.61,c);
      // Recessed glazing, exposed slabs and ribs on the approach face.
      box(core,crown-h*.5,face+13,76,h,11,glass);
      for(const k of [-1,1]){
        mass('box',core+k*39,podium,crown,face,16,26,c);
        mass('fin',front,podium-16,podium+h*.51,d+k*39,47,20,concrete,s<0?Math.PI:0);
        mass('taper',front,podium,crown,d+k*38,22,23,c);
        box(core+k*39,crown-h*.49,face-13,4,h*.97,2,dark);
      }
      const breach=range(.26,.59)*h;
      for(let y=12;y<h-10;y+=13){
        if(ruined && Math.abs(y-breach)<29)continue;
        box(core-s*5,podium+y,d-4,95,2.6,l*.82,c);
        for(const k of [-1,0,1])fit(core+k*14,podium+y+5,face-3,1.4,12,1.8,iron);
      }
      for(const k of [-1,1]){
        box(front-s*3,podium+h*.5,d+k*13,3,h,3,iron);
        box(core+k*19,podium+h*.5,face-4,3,h,3,dark);
      }
      if(ruined){
        const y=podium+breach+9;
        box(front,y,d-23,56,4,43,c,0,s*.53);
        for(let i=0;i<5;i++)fit(front-s*17,y-11,d-38+i*7,33,1,1,iron,0,s*.58);
        ivy(front-s*20,y-8,d-44,32,17);
      }else{
        box(core,crown-27,d,110,28,l*.83,c);
        box(core,podium+h*.42,d,105,14,l*.87,c);
      }
      roof(s,core,crown,d,122,l*.94,wet?3:0);
      plantRoom(lift,crown,d-26);
    }
    if(!residential && !works)plantRoom(x-s*7,podium,d-27);
  }

  // Two concourses meet the rail alignment even where the midspan is gone.
  function railway(d,broken){
    const y=broken?level+range(12,35):bounds.high+range(83,139);
    for(const s of [-1,1]){
      const pier=edge(s)+s*(broken?136:111);
      const at=pier+s*91;
      const tip=broken?edge(s)+s*range(53,65):centre;
      const x=(tip+at)/2, span=Math.abs(at-tip);
      mass('taper',pier,floor,y-5,d,35,34,dark);
      mass('flare',pier,y-42,y-5,d,76,38,concrete);
      for(const k of [-1,1]){
        box(pier+k*15,(y+floor-6)*.5,d,5,y-floor-6,36,dark);
        box(pier+k*28,y-21,d-16,47,3,3,dark,0,k*.68);
      }
      mass('box',at,floor,y+7,d,58,58,dark);
      box(at,y+6,d,78,21,53,glass);
      for(let i=-2;i<=2;i++)box(at+i*16,y+9,d-27,5,22,6,concrete);
      box(at,y+20,d,92,7,61,light);
      garden(at,y+23.5,d,18);
      box(x,y,d,span,10,32,concrete);
      for(const k of [-1,1]){
        box(x,y+6,d+k*15,span,3.4,2.4,light);
        box(x,y-5,d+k*10,span,3.4,4,iron);
        fit(x,y+9,d+k*15,span,.65,.65,iron);
        for(let j=5;j<span;j+=16)fit(tip+s*j,y+8,d+k*15,.6,2,.6,iron);
      }
      if(broken){
        const angle=s*range(.32,.71);
        // Exposed slumped track bed, split into torn longitudinal planks.
        for(let j=-2;j<=2;j++){
          const tilt=angle*(1+.53*Math.sin(j*49+s*8));
          box(tip-s*3,y-2,d+j*6,21,4,5.8,dark,0,tilt);
          fit(tip-s*8,y-4,d+j*6,28,1,1,iron,0,tilt);
        }
        block('breach',tip+s*7,y,d,21,12,31,dark,0,angle);
        for(let j=-3;j<=3;j++){
          const run=range(12,26);
          box(tip-s*run*.28,y-4,d+j*4,run,range(.6,2),1.2,iron,0,angle+range(-.28,.2));
        }
      }
      // Broken maintenance line on the downstream parapet.
      block('pipe',x,y-5,d-16,span,1.42,1.42,iron);
      for(let i=0;i<6;i++){
        const u=tip+s*(7+i*range(10,17));
        ivy(u,y+7.3,d-16,range(13,broken?57:41),range(9,19));
      }
      garden(pier,y+5,d,22,'sapling');
      if(broken && s===side){
        block('wallRoot',tip+s*25,y-9,d-3,27,61,34,0x475d38,Math.PI/2);
        block('elder',tip+s*32,y+32,d,68,54,56,0x445934,s<0?Math.PI:0);
      }
      if(broken){
        garden(tip+s*24,y+5,d,26);
        ivy(tip,y+5,d-9,range(32,57),15,true);
        for(let j=0;j<7;j++)scrub(tip+s*(6+j*9),y+5,d-10,13,range(4,10));
      }
    }
  }

  // An abandoned flood regulator. Segment centres, ribs and the remaining
  // inner rail follow a single arc, anchored inside two massive pump houses.
  function regulator(d){
    const radius=111+gap/2;
    const y=level-16, step=Math.PI/38;
    for(let i=-5;i<=43;i++){
      const a=i*step;
      const segment=(r,w,h,z,depth,color)=>box(centre+r*Math.cos(a),y+r*Math.sin(a),d+z,w,h,depth,color,0,a);
      segment(radius+10,3,(radius+10)*step*1.05,1,11,iron);
      const damage=side<0?i:38-i;
      if(damage>=11&&damage<=14){
        segment(radius-4,2,radius*step*1.1,2,5,iron);
        box(centre+(radius+3)*Math.cos(a),y+(radius+3)*Math.sin(a),d,21,2,3,dark,0,a+(i%2?.67:-.67));
        continue;
      }
      segment(radius,16,radius*step*1.09,0,23,concrete);
      segment(radius-7,5,(radius-7)*step*1.06,-1,26,dark);
      if(i%3===0)segment(radius,26,radius*step*.27,-2,30,light);
      if(i%4===0&&i>0&&i<38)ivy(centre+radius*Math.cos(a),y+radius*Math.sin(a),d-12,range(17,42),15);
    }
    for(const s of [-1,1]){
      const x=centre+s*radius;
      mass('taper',x,floor,y+15,d,99,112,concrete);
      for(let i=0;i<4;i++){
        block('drum',x+s*(29+i*9),y+3,d+23,13,48+i*9,13,iron);
      }
      box(x+s*34,y+11,d+23,66,4,27,dark);
      box(x,y-9,d,85,18,115,glass);
      roof(s,x,y,d-35,92,55,2);
      for(let i=-2;i<=2;i++)box(x+i*16,y-28,d-52,7,55,15,dark);
    }
  }

  // Remains of the public gardens. Fit one bank opposite a tower, close
  // to the local route, with a second lower step falling into the canal.
  function conservatory(s,d,deep){
    const local=path.envelope(d-90,d+90);
    const rim=(s>0?local.right:local.left)+s*(deep?63:39);
    const y=Math.max(water+12,level-(deep?range(33,52):range(16,26)));
    const x=rim+s*61, rear=x+s*59;
    mass('box',x+s*7,floor,y-5,d,119,132,glass);
    for(const rise of [18,37,56]){
      if(y-rise<water)continue;
      box(x,y-rise,d,119,2.5,138,dark);
      for(let i=-2;i<=2;i++)fit(x+i*21,y-rise+4,d-69,2,9,2,iron);
    }
    mass('taper',rear,floor,y+range(38,93),d+26,48,74,concrete);
    for(let i=0;i<4;i++){
      const u=rim+s*(i*24+13);
      box(u,(y+floor)/2,d-66,12,y-floor,12,concrete);
      fit(u,y-31,d-72,5,49,1,iron);
    }
    for(let i=-2;i<=2;i++){
      box(rim+s*7,(y+floor)/2,d+i*28,13,y-floor,9,concrete);
      fit(rim+s*1.1,y-31,d+i*28,2,49,4,dark);
    }
    box(x,y-4,d,122,8,144,dark);
    box(x,y-10,d,118,3,142,iron);
    box(rim+s*2,y+.7,d,4,1.5,144,concrete);
    box(x,y+.65,d-71,122,1.4,2,concrete);
    overflow(s,rim,y,d,deep);
    const oldGrove=deep ? id%4===1 || (id>3 && ecology()<.32) : id===0 || ecology()<.61;
    if(oldGrove){
      const broad=id===0 || ecology()<.41;
      const z=d+(deep?22:-16), centre=rim+s*47;
      // Deep foundations have room for a taller canopy against the spillway.
      const height=(broad?84:91)+ecology()*27+(deep || id===0 ? 24 : 0);
      const hue=broad?0x526337:0x395638;
      block('drum',centre,y+.33,z,33,1.3,29,0x302f20);
      block(broad?'banyan':'elder',centre,y+.78+height/2,z,broad?108:88,height,99,hue,s<0?Math.PI:0);
      block('wallRoot',rim+s*25.7,y-16,z,58,69,45,hue,s<0?Math.PI:0);
      if(!deep)block('wallRoot',centre,y-18,d-44,65,76,40,hue,Math.PI/2);
      for(let i=0;i<9;i++)block('scrub',rim+s*(6+ecology()*37),y+2,z+ecology()*39-19,13,5,12,hue,i);
    }
    // Interrupted guardrail and drain risers on the exposed corners.
    for(let i=-5;i<=5;i++){
      if(i===2 || i===-3)continue;
      fit(rim+s*1.8,y+3,d+i*12,1,4,.8,iron);
      if(i!==5)fit(rim+s*1.8,y+4,d+i*12+6,.6,.6,12,iron);
    }
    for(const k of [0,1]){
      block('drum',rim+s*(28+k*5),(y+water)/2,d-70,3.6,y-water,3.6,iron);
    }
    plantRoom(x+s*12,y,d-35);
    for(let i=0;i<5;i++){
      const z=d-51+i*24;
      const h=i===1?38:range(18,31);
      garden(rim+s*range(29,34),y,z,h,i===3?'sapling':'tree');
      garden(x+s*range(-8,16),y,z+8,range(14,27),'sapling');
      ivy(rim,y+1.45,z,range(15,56),range(13,25),true);
      ivy(rim+s*(10+i*19),y+1.35,d-72,range(12,45),range(11,25));
      for(let j=0;j<4;j++){
        const at=z+j*6;
        scrub(rim+s*range(9,19),y,at,range(10,21),range(3,10));
        scrub(rim+s*4,y+1,at,range(5,11),range(1.3,4));
      }
    }
    if(!deep){
      const at=rim+s*72;
      box(at,y+11,d+45,67,21,42,glass);
      box(at,y+22,d+45,78,4,46,light);
      for(let i=-1;i<=1;i++){
        box(at+i*26,y+10,d+23,6,22,7,dark);
        ivy(at+i*26,y+24,d+22,range(10,27),19);
        garden(at+i*25,y+24,d+43,range(16,25));
      }
    }
  }

  // Silted railway cutting. Interrupted flooded plots obscure the water
  // plane beneath the route in denser sections.
  function spillway(s,d){
    const y=bounds.low-49;
    const reach=gap+range(70,147);
    const x=edge(s)+s*(89-reach*.5);
    crossings.push({x,d,y:y+2,w:reach,l:126});
    box(x,(y+floor)/2,d,reach,y-floor,123,dark);
    box(x,y,d,reach+5,4,126,concrete);
    for(let j=0;j<4;j++){
      const u=x+s*reach*(j/4-.36);
      box(u,y+2,d,4,2.5,126,iron);
      box(u,y-16,d-61,13,31,12,concrete);
      for(let i=0;i<4;i++)scrub(u+range(-8,8),y+1,d+i*24-39,range(17,34),range(7,15));
      for(let j=0;j<7;j++){
        const at=d+Math.sin(j*3.17+u)*37+ecology()*17;
        block('scrub',u+ecology()*27-14,y+2,at,12+ecology()*12,3+ecology()*10,18,0x475b34,j);
      }
      ivy(u,y+2,d-64,range(8,19),14);
    }
  }

  // Continuous water datum with raised flood walls, service roads and
  // cut-throughs. Every piece ends inside this section's streaming bounds.
  block('flood',0,water,240,3800,1,length,0x485f61);
  if(id===0){
    // The last Amber dune descends to -460. Close the full drop so there
    // is never a view under the reservoir while approaching the district.
    mass('box',0,-461,water+1,15,4200,18,dark);
    box(0,water+1,13,4200,2,21,concrete);
    for(let i=-15;i<=15;i++){
      const x=i*59;
      mass('taper',x,-460,water+1,7,21,14,concrete);
      box(x,-146,8,31,91,8,glass);
      for(let j=0;j<3;j++)box(x,-127-j*21,5,34,4,7,iron);
    }
  }
  for(const s of [-1,1]){
    const bank=edge(s)+s*(basin?range(127,167):range(51,77));
    const lip=water+range(4,14);
    const d=range(178,282);
    banks[s]={bank,lip,d};
    // Recessed loading gates and battered metal frames at the high water mark.
    for(const k of [-1,1]){
      const at=d+k*73;
      box(bank,water+2,at,3,13,29,glass);
      box(bank-s,lip,at,5,3,35,concrete);
      for(let i=-2;i<=2;i++)fit(bank-s*2,water+3,at+i*6,1.4,12,1,iron);
    }
    box(bank+s*86,lip-22,d,172,44,334,dark);
    box(bank+s*9,lip,d,19,2,330,concrete);
    for(let i=0;i<7;i++){
      box(bank+s*4,lip-13,d+(i-3)*49,13,29,13,concrete);
      if(i%2===0)garden(bank+s*12,lip+1,d+(i-3)*49,range(13,26),'sapling');
    }
    for(let i=0;i<3;i++){
      const top=Math.min(lip+range(12,51),Math.max(lip+6,level-34));
      const at=d+(i-1)*109,u=bank+s*range(48,95);
      box(u,(top+water)/2,at,68,top-water+2,73,dark);
      box(u,top,at,74,4,80,concrete);
      for(let j=-2;j<=2;j++)box(u+j*12,top-9,at-37,5,22,6,glass);
      scrub(u,top+2,at,36,12);
    }
  }
  if(!basin && !landmark && id%3!==0 && bounds.low>-13){
    const d=range(114,358), y=Math.max(water+6,bounds.low-range(46,61));
    crossings.push({x:centre,d,y:y+3,w:gap+229,l:19});
    box(centre,y,d,gap+229,6,19,concrete);
    for(const k of [-1,1]){
      box(centre,y+3,d+k*9,gap+229,2,1,dark);
      mass('flare',edge(k)+k*44,floor,y-2,d,27,24,dark);
    }
  }
  if(!basin && !landmark && id%4!==1 && bounds.low>-10)spillway(side,range(145,336));
  if(basin && (id%11===2 || id%11===7))reservoir(side);
  if(landmark)regulator(266);
  else if(id%11===0 || (!basin && id>4 && range(0,1)<.24))railway(251,true);
  else if(id%11===1 || (!basin && range(0,1)<.35))railway(245,false);

  const close=basin?range(170,202):range(97,113);
  if(!landmark){
    tower(side,range(103,128),close,id===0?'ruin':pick(['ruin','tower','works','terrace']));
    tower(-side,range(332,361),basin?206:range(96,134),id===0?'tower':pick(['tower','ruin','terrace']));
  }
  if(!basin && !landmark){
    conservatory(-side,id===0?180:range(114,163),false);
    if(id%3!==1)conservatory(side,range(344,376),true);
  }
  // Secondary blocks and raised links along the old city grid.
  for(const s of [-1,1]){
    const u=edge(s)+s*(basin?339:range(226,330));
    const start=range(76,121), end=range(344,399);
    const top=level+range(124,338);
    for(const d of [start,end]){
      const roof=top+range(-68,52);
      const classic=(d===start)===(s===side);
      mass(classic?'shaft':'taper',u,floor,roof,d,117,126,classic?dark:concrete);
      // A split service core, louvred galleries and a deep vertical slot
      // break up the unlit outer walls even from across the basin.
      const front=d-54;
      const z=roof-32;
      box(u,(z+floor)*.5,front,56,z-floor,12,glass);
      for(const k of [-1,1]){
        mass('taper',u+k*39,floor,z+22,front,24,31,light);
        mass('fin',u-s*45,floor,z-31,d+k*34,58,37,classic?concrete:dark,s>0?0:Math.PI);
      }
      if(classic){
        for(let j=0;j<8;j++){
          const row=z-j*26;
          box(u,row,front-7,71,4,8,concrete);
          box(u-s*49,row,d,19,4,96,dark);
        }
      }else{
        for(let j=-1;j<=1;j++)box(u+17*j,(floor+z)/2,front-6,5,z-floor,7,dark);
        box(u,roof-71,d,128,13,133,dark);
      }
      mass('taper',u+s*41,floor,roof+range(24,86),d+13,49,77,dark);
      box(u,roof-9,d,126,23,139,light);
      for(let i=-1;i<=1;i++)box(u+i*22,roof-1,d-47,9,range(28,79),18,dark);
      for(let i=0;i<3;i++)scrub(u+i*23,roof+2,d,33,range(8,21));
    }
    box(u,top-81,(start+end)/2,34,15,end-start,dark);
    box(u,top-73,(start+end)/2,37,3,end-start,concrete);
    if(basin || landmark){
      // Service chases on the reservoir walls.
      const x=u-s*78;
      for(let j=-1;j<=1;j++){
        mass('drum',x,floor,top-88,240+j*25,16,16,iron);
        box(x+s*42,top-91,240+j*25,91,11,16,dark);
      }
      box(x+s*49,(top+floor-95)/2,240,103,top-95-floor,92,concrete);
      for(let i=0;i<5;i++)box(x+s*9,top-121-i*28,240,42,5,102,dark);
    }
    for(let i=0;i<4;i++){
      const x=u+s*range(149,451),d=76+i*112;
      const h=level+range(40,437);
      mass(pick(['shaft','taper','citadel']),x,floor,h,d,range(81,182),117,dark);
      mass('taper',x+s*17,h-12,h+range(19,86),d,48,63,concrete);
    }
  }
}
