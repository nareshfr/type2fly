'use strict';

// Heights are metres relative to the canal. One installation per group
// of three or four sections, with a longer gap after the barrage.
const Whiteout = {
  first:96, preview:46160,
  site(section,seed){
    const i=section-this.first;
    if(i<0)return '';
    const cycle=Math.floor(i/14), k=i%14;
    const r=AfterlightWorld.randomStream(seed^9301,cycle);
    const plan=cycle===0 ? [1,4,8,11] : [1+Math.floor(r()*2),4+Math.floor(r()*2),8,11+Math.floor(r()*2)];
    const j=plan.indexOf(k);
    if(j<0)return '';
    const order=cycle===0?0:Math.floor(r()*4);
    return ['station','span','barrage','collector'][(j+order)%4];
  },
  build(section,seed,path,block){
    const site=this.site(section,seed);
    if(!site)return;
    const r=AfterlightWorld.randomStream(seed^219,section);
    const s=section===this.first+1?1:r()<.5?-1:1;
    const envelope=path.envelope(0,480);
    const rock=0x687580, ash=0x475561, pale=0x939da1, steel=0x303945, dark=0x131e29;
    const box=(...args)=>block('box',...args);
    const fit=(...args)=>block('fitting',...args);
    const lamp=(x,y,d,w,h)=>block('light',x,y,d,w,h,1.2,0xffba7b);
    const pier=(kind,x,top,d,w,l,c,yaw=0)=>block(kind,x,(top-255)/2,d,w,top+255,l,c,yaw);
    function rail(x,y,d,w){
      for(let j=0;j<2;j++)fit(x,y+1.1+j*1.4,d,w,.28,.33,steel);
      for(let j=-w/2;j<=w/2;j+=7)fit(x+j,y+1.3,d,.34,2.7,.34,steel);
    }
    function array(x,y,d,h){
      block('taper',x,y+h*.5,d,5,h,5,steel);
      for(let i=1;i<=3;i++){
        const span=31-i*5;
        fit(x,y+h-i*9,d,span,1.5,2,ash);
        for(const k of [-1,1])fit(x+k*span*.41,y+h-i*9-2,d,1,5,1,steel);
      }
      fit(x,y+h+6,d,.68,14,.68,steel);
      lamp(x,y+h+14,d,1.3,1.3);
    }
    function gallery(x,y,d,w,h){
      box(x,y,d,w,h,55,rock);
      box(x,y+h*.5,d,w+6,3,61,pale);
      box(x,y+1,d-28,w-6,6,3,dark);
      for(let j=5;j<w-5;j+=6){
        const u=x+j-w*.5;
        fit(u,y+1,d-30,.7,7,1,ash);
        if(r()<.46)lamp(u+2.8,y+1,d-30,4.6,3.8);
      }
      rail(x,y+h*.5+1.5,d-29,w-5);
      for(let j=0;j<3;j++)block('drum',x+j*9-9,y+h*.5+4,d,7,7,7,steel);
    }
    function ice(x,y,d,w,h){
      // The spillway freezes from the sides in. Keep a broken fringe
      // in front of the dense central flow and a fan of ice at its foot.
      const frost=AfterlightWorld.randomStream(seed^Math.floor(x*13),section);
      const long=h>70;
      const drop=long?Math.max(42,y+115):h;
      const columns=long?17:9;
      for(let i=0;i<columns;i++){
        const t=(i+.5)/columns-.5;
        const u=x+t*w;
        const bulge=Math.cos(t*3.14);
        const length=drop*(.12+.7*bulge+.36*frost());
        const thick=3+bulge*w*.19*frost();
        const width=w/columns*(1.4+frost());
        const z=d-thick*.35;
        block('frozen',u,y-length*.5,z,width,length,thick+4,0x8bbbd0,0,(frost()-.5)*.044);
        const tip=length*(.19+.64*frost());
        block('frozen',u,y-tip*.5,z-thick*.46,width*.48,tip,thick*.63,0xbddce9);
        if(long){
          const base=drop*(.37+.57*frost())*(.38+.62*bulge);
          block('frozen',u+t*13,y-drop+base*.5-5,z-4-frost()*5,width*2.5,base,thick*2.7,0x739eb8,0,Math.PI+t*.28);
        }
      }
      if(long){
        for(let i=0;i<6;i++){
          const u=x+(frost()-.5)*w*.54;
          const width=6+frost()*10;
          block('taper',u,y-drop*.5,d+3,width,drop,11,0x73a5c0);
        }
      }
    }
    const edge=k=>k>0?envelope.right:-envelope.left;
    const foot=k=>Math.max(132,edge(k)+79);
    if(site==='span'){
      const deck=envelope.high+63+r()*48;
      box(0,deck,220,3080,12,32,ash);
      box(0,deck+7,220,3080,3,38,pale);
      for(const k of [-1,1]){
        const x=k*foot(k);
        for(const offset of [0,155,345,585,855,1120]){
          const at=x+k*offset;
          pier('taper',at,deck,220,43,43,rock);
          block('flare',at,deck-33,220,97,58,46,ash);
          for(const j of [-1,1])box(at+j*23,deck-23,197,64,4,4,rock,0,j*.59);
        }
        rail(k*162,deck+8,203,324);
        lamp(x,deck-6,203,8,2);
        ice(x,deck-4,197,31,44);
        block('pipe',k*360,deck-6,201,720,5,5,steel);
        for(let i=1;i<=18;i++){
          fit(k*i*21,deck-2,199,1.6,14,4,steel);
          if(i%4===0)lamp(k*i*21,deck+4,198,2,1);
        }
        if(section%3!==1){
          const h=deck+57;
          box(x,h-25,220,14,68,31,rock);
          box(x,h+5,220,21,7,36,ash);
          for(let i=0;i<4;i++){
            const width=36+i*43;
            const height=54;
            fit(x+k*width/2,deck+height/2,205,Math.hypot(width,height),1,1,
                steel,0,-k*Math.atan2(height,width));
          }
        }
      }
      return [0,220,foot(1),foot(-1)];
    }
    if(site==='barrage'){
      const top=envelope.low-42;
      pier('box',0,top,253,2600,94,ash);
      box(0,top,250,2600,6,109,pale);
      rail(0,top+3,199,604);
      for(let i=-13;i<=13;i++){
        pier('taper',i*52,top,195,25,73,rock);
        box(i*52,top-12,182,27,12,22,steel);
        if(i%3===0)lamp(i*52,top-10,170,12,2);
        box(i*52,top-23,159,15,37,7,ash);
        if(Math.abs(i)<10){
          // Spillway inspection walk, recessed panels and drain slots.
          box(i*52,top-16,149,31,3.6,18,steel);
          box(i*52,top-14,148,32,1.4,19,pale);
          fit(i*52,top-29,154,5,18,4,dark);
          fit(i*52-5,top-29,154,1.3,24,5,steel);
          if(i%4===0)lamp(i*52+7,top-17,139,2,1);
        }
        if(i<13){
          box(i*52+26,top-35,204,31,44,8,dark);
          for(let j=0;j<4;j++)fit(i*52+26,top-21-j*9,199,31,2,5,steel);
        }
      }
      for(const k of [-1,1]){
        const x=k*(foot(k)+35), h=top+152+r()*104;
        pier('fin',x,h,241,98,137,rock,k<0?Math.PI:0);
        pier('taper',x+k*16,h+19,273,66,91,ash);
        for(const j of [-1,1])box(x+j*20,(h+top)/2,170,9,h-top,16,steel);
        box(x,h-5,226,108,31,136,pale);
        gallery(x,h-10,183,87,18);
        box(x+k*214,h-43,261,406,15,36,ash);
        box(x+k*214,h-35,261,406,2,37,pale);
        for(const run of [206,397]){
          const anchor=x+k*run;
          pier('taper',anchor,h-40,261,53,47,ash);
          block('flare',anchor,h-60,261,82,38,48,rock);
          box(anchor,h-38,261,45,22,48,rock);
          lamp(anchor,h-37,236,13,2);
        }
        for(let i=1;i<=5;i++){
          box(x,h-48-i*16,174,34,2.3,12,steel);
          fit(x,h-47-i*16,167,24,.8,2,pale);
        }
        array(x,h+20,263,53);
        for(let j=0;j<3;j++){
          const u=x+k*(45+j*11);
          block('drum',u,(h+top-51)/2,247,8,h-top-51,8,steel);
          box(u,h-57,246,11,5,26,rock);
        }
        for(const j of [-1,1]){
          const u=x+j*32;
          box(u,top+10,167,12,30,54,ash);
          box(u,top+26,167,15,3,58,pale);
          for(let row=0;row<6;row++)fit(u,top+row*3,139,10,1,2,dark);
          box(u,h-34,162,13,5,24,steel);
          block('drum',u,h-35-(h-top-64)/2,159,4,h-top-64,4,ash);
        }
        box(x,top+6,164,53,14,28,steel);
        for(let j=-4;j<=4;j++)fit(x+j*6,top+6,147,2,13,6,ash);
        box(x,top+14,159,58,3,25,pale);
        box(x,top-8,172,71,18,58,rock);
        box(x,top-6,142,49,10,5,dark);
        ice(x,top-6,139,47,115);
        for(let side of [-1,1]){
          block('fin',x+side*39,top-18,166,29,152,53,rock,side<0?Math.PI:0);
          box(x+side*37,top+19,141,12,26,8,steel);
          lamp(x+side*37,top+22,136,2.1,12);
        }
      }
      return [1,165,foot(1)+35,foot(-1)+35];
    }
    const x=s*(foot(s)+33), y=path.sample(248).y-(site==='station'?36:13);
    // Long backfilled galleries enter the hillside behind the exposed bays.
    pier('box',x+s*475,y-2,271,1013,153,ash);
    box(x+s*452,y,270,992,6,161,pale);
    gallery(x+s*22,y+17,232,114,29);
    gallery(x+s*145,y+42,273,139,58);
    box(x+s*145,y+6,273,127,20,53,steel);
    for(let j=0;j<6;j++){
      const u=x+s*(89+j*23);
      box(u,y+36,247,3,68,6,ash);
      box(u,y+11,238,4,20,21,rock);
    }
    // Intake hood and pipes carry the two roof levels back into the cliff.
    for(let j=0;j<3;j++){
      block('pipe',x+s*164,y+5+j*5,188,211,3.6,3.6,steel);
      box(x+s*(221+j*16),y+12,216,7,24,68,ash);
    }
    for(let j=0;j<4;j++){
      const at=x+s*(j*28-20);
      box(at,y+12,201,3.8,30,7,ash);
      fit(at,y+10,197,1,24,2,dark);
    }
    for(let i=0;i<5;i++){
      const at=x+s*(i*25-22);
      pier('taper',at,y,204,14,32,rock);
      fit(at,y-13,185,4,27,5,steel);
    }
    for(let i=0;i<3;i++){
      box(x+s*(78+i*21),y+15,205,16,36,37,dark);
      for(let j=0;j<8;j++)fit(x+s*(78+i*21),y+j*3,186,16,1.3,3,rock);
    }
    // A discharge duct crosses the apron and freezes on the face.
    box(x+s*47,y-4,189,51,12,24,ash);
    box(x+s*47,y-4,176,42,7,5,dark);
    ice(x+s*47,y-4,174,42,85);
    for(let i=0;i<4;i++){
      const at=x+s*(90+i*38);
      box(at,y-42,191,30,80,18,rock);
      box(at,y-14,179,21,14,8,dark);
      for(let j=0;j<4;j++)fit(at,y-9-j*3,174,20,1.4,3,steel);
      fit(at,y-22,173,24,1.6,7,pale);
    }
    box(x+s*147,y-28,174,151,4,18,steel);
    rail(x+s*147,y-26,165,151);
    array(x+s*83,y+40,263,69);
    array(x+s*184,y+73,268,103);
    if(site==='collector'){
      const h=y+188+r()*115;
      pier('taper',x+s*37,h,320,125,81,ash);
      pier('shaft',x,h+24,318,68,64,rock);
      for(let j=0;j<5;j++)box(x+s*j*13,h-63,272,8,158,21,j===0?pale:ash);
      box(x+s*17,h-12,295,135,55,109,rock);
      lamp(x,h-15,239,3,32);
      box(x+s*94,y+101,287,143,16,45,steel);
      block('taper',x+s*148,y+60,288,31,108,38,ash);
      array(x+s*148,y+114,288,67);
      for(let j=0;j<4;j++){
        box(x+s*19,h-55-j*14,269,91,5,26,rock);
        fit(x+s*19,h-53-j*14,256,93,1,3,pale);
      }
    }else{
      gallery(x-s*15,y-23,144,77,23);
      for(const j of [-1,1])pier('box',x-s*15+j*29,y-29,145,12,36,steel);
      for(let i=0;i<5;i++)block('drum',x+s*43,y+35+i*4,234,32-i*i,5,32-i*i,ash);
      for(const k of [-1,1]){
        box(x-s*15+k*28,y-49,143,38,4,6,ash,0,k*.89);
        box(x-s*15+k*31,y-23,113,5,25,8,ash);
        block('drum',x-s*15+k*31,y-59,116,3,49,3,steel);
      }
      rail(x-s*15,y-10,115,70);
      for(let i=0;i<3;i++){
        box(x+s*(16+i*7),y+10,199,3,18,8,steel);
        lamp(x+s*(16+i*7),y+10,194,1,12);
      }
      box(x-s*17,y-10,183,30,6,56,pale);
      for(let j=0;j<12;j++)fit(x-s*17,y-11+j,165+j*2,23,1.35,2.2,rock);
    }
    return [2,210,x,y];
  }
};
