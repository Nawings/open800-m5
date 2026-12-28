// Open800 · removable screen assemblies, trial A. All coordinates in mm, seen from the front.
// The nominal Good Display drawing is rotated CCW: the glass driver edge is on the right.
const O8Screens = (() => {
  const panel = {x:4.4, y:3.6, w:111.2, h:170.2, z:18.6, t:1.25};
  const image = {x:panel.x+3.49, y:panel.y+3.50, w:97.92, h:163.2};
  const margin = 0.64;
  const mask = [image.x-margin,image.y-margin,image.x+image.w+margin,image.y+image.h+margin];
  const pc=[4,4.7,108.2,167.9]; // x, y, width, height; mask uses opposite corners
  const weact={x:3,y:3,w:92,h:89.7,z:17.14,t:2.84,image:{x:6.25,y:20,w:84.8,h:63.6},
    mask:[5.6,19.4,91.7,84.25],pc:[4,17,89,76]};
  // Flex envelope, NOT a bend specification. 24 mm includes the 6 mm stiffener.
  const flex = {length:24, stiff:6, width:12.5, neck:16, r:2.2, lead:.30, pocket:118.5, bottom:76, top:99,
    x:panel.x+panel.w,y:panel.y+panel.h-79.9-12.5/2,z:panel.z+panel.t/2};
  const fx = flex.x+flex.lead, fz = flex.z-2*flex.r;
  const tip = fx - (flex.length-flex.lead-Math.PI*flex.r);
  const adapter = {x:tip+3-41,y:flex.y-11,w:41,h:22,z:fz-1-1.6,t:1.6};
  const big = {x:10,y:15,w:100,h:50,z:9.2,t:1.6};
  const small = {x:7,y:4,w:84,h:25,z:8.1,t:1.6};
  const bolt={flat:44,z:5,h:5,large:[60,103],small:[49,56]};
  const power={right:150,left:70,wpm:8,volts:5,threshold:475};
  const cable=[['B_5V','S_5V'],['GND','GND'],['BSCK','SSCK'],['BMOSI','SMOSI'],['BCS','SCS'],['BDC','SDC'],
    ['BSDA','SSDA'],['BSCL','SSCL'],['PRES_BC','PRES_SC'],['INT_BC','INT_SC']];
  function budget(side,local,aux,vin){
    const cob=power[side]*power.wpm/power.volts;
    const sum=cob+local+aux;
    return {cob,sum,margin:power.threshold-sum,mW:(vin-3.3)*local};
  }
  // Shared case sections. XY from lower left, Z towards the viewer. Keep the two
  // corner tangencies at the roof: the separate cross-member carries the keys.
  function sidewall(T,W,H,left){
    const r=3.5,a=left+r,b=W-6,t=H-6,s=new T.Shape();
    s.moveTo(6,H);s.absarc(6,t,6,Math.PI/2,Math.PI,false);
    s.lineTo(0,6);s.absarc(6,6,6,Math.PI,Math.PI*1.5,false);
    s.lineTo(b,0);s.absarc(b,6,6,-Math.PI/2,0,false);
    s.lineTo(W,t);s.absarc(b,t,6,0,Math.PI/2,false);s.lineTo(b,H-2.5);
    s.absarc(b,t,r,Math.PI/2,0,true);
    if(W===120){
      s.lineTo(W-2.5,flex.top);s.lineTo(flex.pocket,flex.top);
      s.lineTo(flex.pocket,flex.bottom);s.lineTo(W-2.5,flex.bottom);
    }
    // R3.5 intruded into the small carrier's R1.2 lower corners. Keep the
    // outside R6, but relieve just the two internal corners on the WeAct side.
    const lr=W===120?r:2,cy=2.5+lr,cx=W-cy;
    s.lineTo(W-2.5,cy);s.absarc(cx,cy,lr,0,-Math.PI/2,true);
    s.lineTo(left+lr,2.5);s.absarc(left+lr,cy,lr,-Math.PI/2,-Math.PI,true);
    s.lineTo(left,t);s.absarc(a,t,r,Math.PI,Math.PI/2,true);s.lineTo(6,H-2.5);s.closePath();
    return s;
  }
  function opening(T,f,large){
    const points=large?[[4,4.7],[112.2,4.7],[112.2,172.6],[4,172.6],[4,168.4],[1.5,168.4],[1.5,8.7],[4,8.7]]
      :[[4,17],[93,17],[93,93],[94,93],[94,95.7],[18.7,95.7],[18.7,93],[4,93]];
    const path=new T.Path();points.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));path.closePath();f.holes.push(path);
    for(const [x,y,r] of large?[[20,180,2.6],[100,178.15,3.1]]:[[15,98,2.6]]){
      const p=new T.Path();p.absarc(x,y,r,0,Math.PI*2,true);f.holes.push(p);
    }
  }
  function hex(T,cx,cy,clearance=0){
    const p=clearance?new T.Path():new T.Shape(),r=(bolt.flat/2+clearance)/Math.cos(Math.PI/6);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3+Math.PI/6,x=cx+r*Math.cos(a),y=cy+r*Math.sin(a);
      if(i)p.lineTo(x,y);else p.moveTo(x,y);
    }
    p.closePath();
    if(!clearance){const bore=new T.Path();bore.absarc(cx,cy,10.5,0,2*Math.PI,true);p.holes.push(bore);}
    return p;
  }
  function relieveBack(T,shape,cx,cy){
    shape.holes.push(hex(T,cx,cy,.2));
    // Keep-outs only. The lips and press fit of the wedge are a separate print trial.
    for(const x of [20,2*cx-20]){
      const p=new T.Path();p.moveTo(x-6.7,cy-12.2);p.lineTo(x+6.7,cy-12.2);
      p.lineTo(x+6.7,cy+12.2);p.lineTo(x-6.7,cy+12.2);p.closePath();shape.holes.push(p);
    }
  }
  function outline(T,g,p){
    const edges=new T.EdgesGeometry(new T.BoxGeometry(p.w,p.h,p.t));
    const o=new T.LineSegments(edges,new T.LineBasicMaterial({color:0x249bad,transparent:true,opacity:.67}));
    o.name='panel-outline';o.position.set(p.x+p.w/2,p.y+p.h/2,p.z+p.t/2);o.visible=false;g.add(o);return o;
  }
  // 3D helpers are called by both cockpit and boat. Do not load WebGL on the print page.
  function kit(T,g){
    const mats=new Map();
    function mat(c){
      if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.55,metalness:c===0xc3cbd1?.6:0}));
      return mats.get(c);
    }
    function box(name,x,y,z,w,h,d,c,info){
      const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c)); o.name=name;
      o.position.set(x,y,z);o.userData.label=info;g.add(o);return o;
    }
    function ink(line,x,y,z,w,h,info,color='#f7f6ec'){
      const c=document.createElement('canvas');c.width=Math.round(96*w/h);c.height=96;
      const ctx=c.getContext('2d');ctx.font='bold 80px Arial';ctx.fillStyle=color;
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(line,c.width/2,50,c.width-3);
      const m=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false});
      const o=new T.Mesh(new T.PlaneGeometry(w,h),m);o.name='silk';o.position.set(x,y,z);o.userData.label=info;g.add(o);
    }
    function wire(pts,r,c,info,name='wire'){
      const curve=new T.CatmullRomCurve3(pts.map(pt=>new T.Vector3(...pt)));
      const o=new T.Mesh(new T.TubeGeometry(curve,Math.max(28,pts.length*6),r,7,false),mat(c));
      o.userData.label=info;o.name=name;g.add(o);return o;
    }
    const black=0x202327,metal=0xc3cbd1,brass=0xc09542;
    function chip(x,y,z,n,pitch,w,h,th,label,info){
      box(label,x,y,z+th/2,w,h,th,black,info);
      for(const s of [-1,1])for(let i=0;i<Math.floor(n/2)+(s<0?n%2:0);i++){
        const count=Math.floor(n/2)+(s<0?n%2:0);
        box('lead',x+(i-(count-1)/2)*(n===5&&s>0?2:pitch),y+s*(h/2+.34),z+.21,.4,.92,.35,metal,info);
      }
      ink(label,x,y,z+th+.02,w*.87,Math.min(1.7,h*.6),info);
    }
    function ldo(x,y,z){
      const info='ME6211C33M5G-N · один кандидат справа, 5 → 3,3 В. Не заказывать до примерки и проверки тока, падения напряжения и нагрева. Подсветка мимо стабилизатора.';
      chip(x,y,z,5,.95,2.9,1.6,1.1,'C33',info);
      for(const s of [-1,1]){
        box('capacitor',x+s*3.1,y,z+.45,1.3,2,.9,0xc3a277,'Вход и выход: по 1 мкФ около ME6211, проверить фактическую ёмкость');
        for(const k of [-1,1])box('end',x+s*3.1,y+.84*k,z+.46,1.34,.32,.94,metal,info);
      }
    }
    return {box,ink,wire,chip,ldo,metal,black,brass};
  }
  function ribbon(T,g){
    const {box,brass}=kit(T,g);
    const info='FPC 24 · выходит справа при взгляде на экран. Длина 24 мм с усилителем 6 мм. Линия и радиус только для примерки. Не гнуть по картинке.';
    const path=[[flex.x,flex.z]];
    for(let i=0;i<=36;i++){
      const a=i*Math.PI/36;path.push([fx+flex.r*Math.sin(a),flex.z-flex.r*(1-Math.cos(a))]);
    }
    path.push([tip+flex.stiff,fz],[tip,fz]);
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[u,v]=path[i],end=i===path.length-1;
      const o=box(end?'stiffener':'FPC75',(x+u)/2,flex.y,(z+v)/2,Math.hypot(u-x,v-z)+.006,
        end?flex.width:flex.neck,end?.30:.12,end?0x326795:0xd5993e,info);
      o.rotation.y=-Math.atan2(v-z,u-x);
    }
    // Visible conductor pitch only, not a contact-side or pin-order instruction.
    for(let i=0;i<24;i++){
      const y=flex.y+(i-11.5)*.5;
      box('FPC pitch',tip+4.55,y,fz+.153,2.77,.27,.012,brass,info+' Сторона контактов на образце не подтверждена.');
    }
  }
  // The jacket stops inside the bore. Conductors fan out separately above the
  // head, not through the FR4. Paths and colours are illustrative, not a pinout.
  function loom(T,g,large){
    const {box,wire,brass}=kit(T,g);
    const [cx,cy]=large?bolt.large:bolt.small,b=large?big:small;
    const row=large?59:26.66,first=large?48.57:24.87,z=b.z+b.t;
    const info='Укладка для проверки места, не схема пайки. Жгут 10 жил: 9 PRES, 10 INT. Измерить длину, гибкость и высоту пайки.';
    for(let i=0;i<cable.length;i++){
      const x=first+i*2.54,d=i-4.5;
      if(large)box('JB7 pad',x,row,z+.04,1.7,2.6,.08,brass,info);
      wire([[cx+d*.4,cy+(i%2-.5)*1.1,8.35],[cx+d*.68,cy-2,10.96],
        [cx+d*.89,cy-7,11.31],[large?cx-1+d*1.43:cx-6+d*1.92,cy-16,11.33],
        [x,row+4,11.3],[x,row,z+.11]],.28,[0xde4939,0x1b2025,0xc09744,0xd18d35,0x5987c3,0xdbe2e2,0x4b9791,0x849969,0xb05d8a,0x76569a][i],info,'loom');
    }
  }
  function right(T,g){
    const {box,ink,chip,ldo,wire,black,metal,brass}=kit(T,g);
    const a=adapter,x=a.x,y=a.y,z=a.z+a.t,blue=0x154987;
    const info='DESPI-C02 · имеющийся адаптер 41 × 22 мм. Гнездо смотрит вправо, угловые штыри — влево. Высота, посадка и сторона контактов требуют проверки.';
    box('DESPI-C02',x+20.5,y+11,z-.8,41,22,1.6,blue,info);
    // Based on the supplied adapter photographs. Positions of SMD components are indicative.
    box('ZIF base',x+38.5,y+11,z+.32,5,17,.59,0xf6f1dc,info);
    for(const s of [-1,1])box('ZIF side',x+38.5,y+11+7.61*s,z+1,5,1.3,2,metal,info);
    box('ZIF top',x+38.5,y+11,z+1.68,5,16.9,.97,0xe5e2dc,info);
    box('ZIF latch',x+36.2,y+11,z+2,1.24,15,.8,black,info);
    box('RESE',x+18,y+19,z+1,7.1,3.8,2,0xf6f2da,'RESE · сохранить положение проверенного стенда; не переключать под питанием');
    box('RESE tab',x+16.8,y+19,z+2.55,2.7,2.6,1.1,0xccc6a6,info);
    ink('Good Display',x+18,y+10,z+.03,14,2.45,info);ink('DESPI-C02',x+20,y+3,z+.03,13,2.15,info);
    ['BUSY','RES','D/C','CS','SCL','SDI','GND','3.3V'].forEach((pin,i)=>{
      const py=y+11+(3.5-i)*2.54,p='DESPI-C02 · '+pin+' · подключать по надписям на реальной плате, не по положению в модели';
      box('header',x+.6,py,z+1.28,2.54,2.51,2.54,black,p);
      box('pin',x-3,py,z+1.28,10,.63,.63,metal,p);
      box('pin end',x+1.94,py,z+.03,.61,.61,3.4,metal,p);
      ink(pin,x+5.33,py,z+.04,4.7,1.46,p);
    });
    for(const row of [4,8,12,16])box('pad',x+30,y+row,z+.05,1.4,1.4,.09,brass,info);
    box('driver coil',x+27,y+4.4,a.z-1.04,4.3,4.3,2.08,black,'Условный габарит элементов с обратной стороны. Измерить на образце.');
    for(let j=0;j<7;j++)box('SMD',x+11+j*2.7,y+15,a.z-.47,1.28,2,.94,0xceb08d,info);
    const b=big,h=b.z+b.t,desc='Примерка А · плата управления 100 × 50 мм ниже болта. Это граница размещения, не разведённая плата. Драйвер экрана остаётся на DESPI-C02.';
    box('control75',b.x+b.w/2,b.y+b.h/2,b.z+b.t/2,b.w,b.h,b.t,0x106350,desc);
    chip(37,44,h,24,1.27,15.4,7.5,2.6,'PCA9555D','PCA9555D · 0x20, кнопки, RGB, RES и BUSY. Назначения для стенда.');
    ldo(85,44,h);ink('ME6211 · 3V3',85,39,h+.04,17,2.4,desc);
    ink('M5   /   7.5   •   FIT A',36,24,h+.04,41,4,desc);
    loom(T,g,true);
    const w='Эскиз жгута управления к DESPI-C02. Запас на ответную часть измерить.';
    for(let i=0;i<8;i++){
      const px=20.5+i*2.54,py=y+11+(3.5-i)*2.54;
      box('DESPI pad',px,59,h+.04,1.7,2.6,.08,brass,w);
      wire([[x-8,py,z+1.28],[x-15,py,z+1.28],[px+3,py-2,14.4],[px,70,13.5],[px,59,h+.15]],.32,
        [0xdfa637,0xe2ddd1,0x798dc2,0x8db6de,0xd18e4e,0x4ab781,0x26282a,0xd95249][i],w,'DESPI wire');
    }
  }
  // Owner's rear photo, upright text: the ZIF is low on the viewer's right.
  // Module axes here are from the front; mirror the photo in X, NOT in Y.
  function weactBack(T,g){
    const {box,metal}=kit(T,g);
    const info='WeAct · шлейф стекла HINK-E042A07-A3 сзади. Контур и рисунок проводников оценены по фото; не шаблон для резки.';
    const s=new T.Shape();s.moveTo(-29.3,-26.7);s.lineTo(-16.5,-26.7);s.lineTo(-16.5,-33.1);
    s.quadraticCurveTo(-16.5,-34.2,-14.5,-34.2);s.lineTo(7.7,-34.2);s.lineTo(7.7,-40.6);
    s.lineTo(-27.6,-40.6);s.quadraticCurveTo(-29.3,-40.6,-29.3,-38.9);s.closePath();
    const tail=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.20,bevelEnabled:false,curveSegments:12}),
      new T.MeshStandardMaterial({color:0xb26a26,roughness:.43}));
    tail.position.z=-.20;tail.name='WeAct FPC';tail.userData.label=info;g.add(tail);
    box('WeAct latch',-22.9,-24.95,-2.16,13.8,1.05,.32,0x353942,info);
    for(let i=0;i<24;i++){
      const x=-22.9+(i-11.5)*.5;
      box('flex track',x,-29.3,-.207,.23,5.2,.012,0xe5ac4b,info);
      box('flex contact',x,-23.9,-.17,.23,.61,.32,metal,info);
    }
    // The white mating half and its leads are on the carrier side when opened.
    for(let i=0;i<8;i++){
      const x=.33+(3.5-i)*1.25;
      box('socket contact',x,19.5,-3.04,.5,2.4,.08,metal,'Штатная колодка WeAct · 8 цепей, шаг 1,25 мм. Выход вниз, логика 3,3 В.');
    }
  }
  function weactHarness(T,g){
    const {box,wire,metal}=kit(T,g);
    const note='WeAct · съёмная колодка на 8 проводов по фото, выход вниз. Трасса, высота штекера и длины условны. Проверить SB3/SB4/SB5, логика 3,3 В.';
    const z=weact.z-1.5;
    box('WeAct plug',49.33,65.1,z,12.6,2,2.63,0xe8e5d7,note);
    for(let i=0;i<8;i++){
      const x=49.33+4.375-i*1.25,k=i<2?1-i:7-i,px=(i<2?27.41:32.49)+k*2.54;
      const route=i<2?[[x,64.12,z],[x,62.2,14.1],[42+k,51,12.5],[34+k,39,12.46]]
        :[[x,64.12,z],[x+.25,61,15.1],[59+k,50+(k-2.5)*.7,14.07],[56+k,38-(k-2.5)*.9,13.6]];
      box('WeAct contact',x,65.06,z-1.34,.62,1.33,.1,metal,note);
      wire([...route,[px,30-(k-2.5)*.35,12.57],[px,26.6,12.25],[px,24.12,9.96]],.31,
        [0xd44242,0x20232b,0xe5bd35,0x2b9568,0x4267a4,0xf6f2e7,0xd68c67,0x8a6ca8][i],note,'WeAct wire');
    }
  }
  function left(T,g,mod){
    const {box,ink,brass}=kit(T,g);
    const b=small,z=b.z+b.t,desc='Примерка А · макетка 84 × 25 мм ниже головки М36. Сетка 2,54 мм. Штыри в модели укорочены: штатные проходят сквозь спинку. Проверить на образце.';
    const board=new T.Shape();board.moveTo(b.x,b.y);board.lineTo(b.x+b.w,b.y);board.lineTo(b.x+b.w,b.y+b.h);board.lineTo(b.x,b.y+b.h);board.closePath();
    const count=32*9, pads=new T.InstancedMesh(new T.RingGeometry(.47,.89,10),new T.MeshStandardMaterial({color:brass}),count);
    pads.name='perf pads';pads.userData.label=desc;
    for(let i=0;i<count;i++){
      const x=49+(i%32-15.5)*2.54,y=16.5+(Math.floor(i/32)-4)*2.54;
      pads.setMatrixAt(i,new T.Matrix4().makeTranslation(x,y,z+.024));
      const hole=new T.Path();hole.absarc(x,y,.49,0,Math.PI*2,true);board.holes.push(hole);
    }
    const base=new T.Mesh(new T.ExtrudeGeometry(board,{depth:b.t,curveSegments:5,bevelEnabled:false}),new T.MeshStandardMaterial({color:0x916a3c}));
    base.name='control42';base.userData.label=desc;base.position.z=b.z;g.add(base,pads);
    mod.name='PCA42';mod.rotation.z=Math.PI/2;mod.position.set(66.78,16.5,z+2.5);
    // Trial only: shorten the solder tails in the model, not the physical module.
    mod.traverse(o=>{const q=o.geometry?.parameters;
      if(q?.depth===10.64&&q.width===.61){
        const top=o.position.z+q.depth/2, low=7.45-mod.position.z;
        o.scale.z=(top-low)/q.depth;o.position.z=(low+top)/2;
        o.userData.label+=' · эскиз: концы после пайки выступают вниз на 0,65 мм. Штатные длинные штыри упираются в спинку.';
      }
    });g.add(mod);
    const note='Резерв места под местные 3,3 В для логики: 17 × 11 мм — не размер товара. Сверить SB3/SB4/SB5 на WeAct. Модуль не выбран, не заказывать.';
    const reserve=box('mini42',19,14,z+1.85,17,11,1.2,0x185599,note);
    reserve.material.transparent=true;reserve.material.opacity=.62;reserve.material.depthWrite=false;
    ink('3V3 ?',19,14,z+2.48,11,3,note);
    for(let j=0;j<3;j++){
      box('R',35,11.42+j*5.08,z+1.35,6.1,2.3,2.3,0x468fbe,'Резистор RGB · подобрать по току и яркости');
    }
    loom(T,g,false);weactHarness(T,g);
  }
  return {panel,image,mask,pc,weact,flex,tip,adapter,big,small,bolt,cable,power,budget,ribbon,right,left,
    sidewall,opening,hex,relieveBack,outline,weactBack};
})();
if(typeof module!=='undefined')module.exports=O8Screens;
