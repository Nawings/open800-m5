/* Open800 — демонстрационный стенд. Единица сцены 1 мм, Y вверх, +Z к зрителю.
   Начало координат неподвижно, ось поворота — Z. Не геометрия для изготовления. */
const Stand = (() => {
'use strict';
const T=THREE, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), pi=Math.PI, rad=pi/180;
const cached=new Map(), surfaces=new Map(), boardTemplates=new Map();
const keep=(key,fn)=>{if(!cached.has(key))cached.set(key,fn());return cached.get(key)};
function material(color,extra={}){return new T.MeshStandardMaterial({color,roughness:.55,...extra})}
const mat=(color,rough=.57,metal=0)=>keep([color,rough,metal].join('|'),()=>material(color,{roughness:rough,metalness:metal}));
const steel=mat(0xc8d7e5,.29,.63), bright=mat(0xe5eff3,.25,.5), steelDark=mat(0x485d70,.36,.53), brass=mat(0xe3aa52,.34,.5),
      navy=mat(0x1e3443), rubber=mat(0x1d2b37,.85), inky=mat(0x11202b), blue=mat(0x327ee2,.36,.13), blueDeep=mat(0x174d91,.41,.13),
      mint=mat(0x15c7a6,.36,.12), mintDeep=mat(0x067d71,.49,.12), safety=mat(0xff9a32,.5,.04), ivory=mat(0xfaf5e5,.68),
      red=mat(0xde533c), purple=mat(0xa186f0), sky=mat(0x65b3ff), yellow=mat(0xffcc3d), orange=mat(0xff8a30), black=mat(0x1a2532);
function place(parent,o,x=0,y=0,z=0){parent.add(o);o.position.set(x,y,z);return o}
const group=(parent,...xyz)=>place(parent,new T.Group(),...xyz);
function mesh(parent,geo,m,x,y,z,shade=true){
 const o=place(parent,new T.Mesh(geo,m),x,y,z);o.castShadow=shade;o.receiveShadow=shade;return o
}
function canvas(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
 const tex=new T.CanvasTexture(c);tex.anisotropy=4;tex.encoding=T.sRGBEncoding;return tex
}
function timber(dark,across){
 const id='wood'+dark+across;if(surfaces.has(id))return surfaces.get(id);
 let seed=34161;const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 const tex=canvas(512,1024,(ctx,w,h)=>{
  const d=ctx.createImageData(w,h),a=d.data,grain=Array.from({length:600},()=>random()*10-5);
  for(let i=0;i<h;i++)for(let j=0;j<w;j++){
   const k=(i*w+j)*4,u=j+5*Math.sin(i/148+j/100)+2*Math.sin(i/80+j/56)+3*Math.sin(j/31+i/122);
   const v=1.5*Math.sin(u/3)+2.4*Math.cos(u/11)+2.5*Math.cos(u/16)+grain[Math.floor(u)+30]*.86+random()*5-3-7*Math.pow(Math.sin(u*.215),16);
   a[k]=(dark?115:223)+v;a[k+1]=(dark?85:188)+1.2*v;a[k+2]=(dark?66:139)+1.3*v;a[k+3]=255
  }ctx.putImageData(d,0,0);
  for(let i=0;i<165;i++){
   const x=random()*w,y=random()*h;
   ctx.strokeStyle=random()<.6?'rgba(100,50,12,.13)':'rgba(255,244,197,.21)';ctx.lineWidth=.2+random()*1.25;
   ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+random()*5-2,y+34,x+random()*8-4,y+random()*250+35);ctx.stroke()
  }
 });
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.center.set(.5,.5);if(across)tex.rotation=pi/2;
 const m=material(0xffffff,{map:tex,roughness:.69});surfaces.set(id,m);return m
}
const wood=timber(false,false),ply=timber(false,true),darkwood=timber(true,true);
function roundBox(w,h,d,r){
 const key='box'+[w,h,d,r].join(':');return keep(key,()=>{
  if(!r)return new T.BoxGeometry(w,h,d);
  r=Math.min(w*.49,h*.49,d*.49,r);
  const a=[w/2,h/2,d/2],g=new T.BoxGeometry(2,2,2,5,5,5),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++){
   const q=V().fromBufferAttribute(p,i),side=V().fromBufferAttribute(n,i),arr=q.toArray();
   const center=arr.map((t,j)=>Math.sign(t)*(a[j]-r)),normal=V(...arr.map(t=>Math.sign(t)*Math.max(0,Math.abs(t)-.2))).normalize();
   q.copy(normal).multiplyScalar(r).add(V(...center));p.setXYZ(i,q.x,q.y,q.z);n.setXYZ(i,normal.x,normal.y,normal.z);
   uv.setXY(i,.5+(side.x?-side.x*q.z/d:side.z?side.z*q.x/w:q.x/w),.5+(side.y?-side.y*q.z/d:q.y/h))
  }return g
 })
}
const box=(p,x,y,z,w,h,d,m,r=0)=>mesh(p,roundBox(w,h,d,r),m,x,y,z);
function cyl(p,x,y,z,r,h,m,axis='y',s=32,rt=r){
 const g=keep('cy'+[r,h,s,rt].join(':'),()=>new T.CylinderGeometry(rt,r,h,s));
 const o=mesh(p,g,m,x,y,z);if(axis==='z')o.rotation.x=pi/2;if(axis==='x')o.rotation.z=-pi/2;return o
}
function ring(p,x,y,z,outer,inner,depth,m,axis='z',s=40){
 const g=keep('ring'+[outer,inner,depth,s].join(':'),()=>{
  const shape=new T.Shape(),hole=new T.Path();shape.absarc(0,0,outer,0,2*pi,false);hole.absarc(0,0,inner,0,2*pi,true);shape.holes.push(hole);
  return new T.ExtrudeGeometry(shape,{curveSegments:s/2,depth,bevelEnabled:false}).translate(0,0,-depth/2)
 });const o=mesh(p,g,m,x,y,z);if(axis==='y')o.rotation.x=-pi/2;if(axis==='x')o.rotation.y=pi/2;return o
}
function polygon(p,points,z,d,m,bevel=0){
 const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
 const g=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2});
 return mesh(p,g,m,0,0,z)
}
function tube(p,pts,r,m,steps=0,n=8){
 const path=new T.CatmullRomCurve3(pts.map(q=>V(...q)),false,'centripetal');
 const g=new T.TubeGeometry(path,steps||Math.max(8,pts.length*5),r,n,false);
 const o=mesh(p,g,m,0,0,0,r>=1.2);o.userData.transient=true;return o
}
function rod(p,a,b,r,m,n=16){
 const pa=V(...a),pb=V(...b),dir=pb.clone().sub(pa),mid=pa.add(pb).multiplyScalar(.5);
 const obj=cyl(p,...mid.toArray(),r,dir.length(),m,'y',n);obj.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());return obj
}
function screw(p,x,y,z,r=2.6,axis='z',m=steel){
 const q=group(p,x,y,z);if(axis==='y')q.rotation.x=-pi/2;if(axis==='x')q.rotation.y=pi/2;if(axis==='-x')q.rotation.y=-pi/2;if(axis==='-z')q.rotation.y=pi;
 cyl(q,0,0,.2*r,r*1.12,r*.4,steelDark,'z',20);cyl(q,0,0,.55*r,r,.66*r,m,'z',24,r*.85);
 cyl(q,0,0,.89*r,.48*r,.06*r,inky,'z',6);return q
}
function decal(p,x,y,z,w,h,key,draw){
 const m=keep('label'+key,()=>new T.MeshBasicMaterial({map:canvas(1024,Math.max(48,Math.round(h/w*1024)),draw),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
 return mesh(p,keep('plane'+[w,h].join(':'),()=>new T.PlaneGeometry(w,h)),m,x,y,z,false)
}
function mark(p,x,y,z,w,h,text,color='#e7fcff'){
 return decal(p,x,y,z,w,h,text+color,(c,a,b)=>{c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.font='700 '+Math.round(b*.75)+'px Arial';c.fillText(text,a/2,b/2,a*.95)})
}
function shade(p,x,y,z,w,d,opacity=.48){
 const map=keep('shadow',()=>canvas(256,256,(c,a,b)=>{
  const g=c.createRadialGradient(128,128,12,128,128,128);g.addColorStop(0,'rgba(0,0,0,.86)');g.addColorStop(.51,'rgba(0,0,0,.5)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,a,b)
 }));
 const m=keep('shade'+opacity,()=>new T.MeshBasicMaterial({color:0x111921,map,opacity,transparent:true,depthWrite:false}));
 const q=mesh(p,keep('plane'+[w,d].join(':'),()=>new T.PlaneGeometry(w,d)),m,x,y,z,false);q.rotation.x=-pi/2;return q
}
function board(p,key,x,y,z,rot=0,axis=0){
 if(!boardTemplates.has(key)){
  const q=PCBLIB[key]();q.traverse(o=>{
   if(!o.isMesh)return;
   for(const m of Array.isArray(o.material)?o.material:[o.material]){
    if(m.map)m.map.encoding=T.sRGBEncoding;
    if(m.metalness>.35)m.metalness=.38
   }o.userData.board=true
  });boardTemplates.set(key,q)
 }
 const q=place(p,boardTemplates.get(key).clone(),x,y,z);q.rotation.set(axis,0,rot);q.name=key;return q
}
function desk(p,short,dual){
 // Светлая фанера на более тёмной рабочей плите; губки обеих струбцин захватывают край.
 const Y=-196;
 box(p,0,Y-38,-1,574,38,322,darkwood,6);box(p,0,Y-19.8,-1,574.5,2.2,322.5,mat(0x657785),1);
 box(p,0,Y-18,-1,574,2.7,322,mat(0x40525e),1);
 box(p,0,Y-60,-4,524,8,273,steelDark,3);
 box(p,0,Y-9,11,454,18,262,ply,3);
 for(let i=0;i<5;i++)box(p,0,Y-3.1-i*3.1,142.05,450,.69,.18,mat(0x9d6138));
 shade(p,0,Y+.15,-26,421,173,.61);
 if(!dual){
 box(p,0,Y+246,-39,188,492,18,wood,3);
 for(let i=0;i<5;i++)for(const d of [-1,1])box(p,94*d,Y+247,-32-i*3.2,.15,487,.6,mat(0x9d6f46));
 }
 for(const side of [-1,1]){
  if(!dual){
  const gusset=group(p,side*82,Y,-29.95);gusset.rotation.y=-pi/2;
  polygon(gusset,[[0,0],[149,0],[149,12],[12,202],[0,202]],-7,14,wood,1.3);
  box(p,side*82,Y+5,57,23,10,124,ply,1.8);
  for(const z of [-85,111])screw(p,side*142,Y,z,3.8,'y');
  for(const y of [-163,-97,159,282])screw(p,side*81,y,-48,3.2,'-z');
  }
  // Струбцина: винт снизу, скоба на передней кромке верстака.
  const c=group(p,side*192,Y,0);
  box(c,0,-27,181,20,110,23,blueDeep,5);box(c,0,19,146,20,19,82,blue,4);
  box(c,0,-76,147,21,18,84,blueDeep,4);box(c,0,-29,194,10,104,4,steelDark,1.8);
  cyl(c,0,5,119,15,10,rubber);cyl(c,0,10,119,13,5,steel);
  cyl(c,0,-61,119,12,7,steel);cyl(c,0,-91,119,5,62,steel);
  cyl(c,0,-77,119,11,24,blueDeep);cyl(c,0,-119,119,8,18,steel);
  for(let i=0;i<12;i++)cyl(c,0,-91-i*1.65,119,5.25,.62,steelDark,'y',16);
  cyl(c,0,-119,119,2.7,52,bright,'x');for(const j of [-1,1])cyl(c,25*j,-119,119,4,5,steelDark,'x');
  shade(p,side*192,Y+.1,118,55,47,.42)
 }
 if(dual)return;
 // Метки на неподвижном щите. Два упора встречают только дерево, жгут проходит по лицу.
 for(const d of [-1,1]){
  const x=d*46;
  box(p,x,250,-10,24,29,40,blue,3.2);
  polygon(p,[[d*34,238],[d*32.25,249.5],[d*32.25,250.5],[d*34,262]],-20,29,safety);
  box(p,d*32.125,250,-5,.25,1.05,27,rubber,.09);screw(p,x,250,10,4.2);
  box(p,d*55,250,-24,24,39,12,blueDeep,2);screw(p,d*61,250,-18,3);
  mark(p,x,276,-29.8,37,8,d<0?'−5°':'+5°','#694121')
 }
 const badge=group(p,-.2,200,-29.8);
 box(badge,0,0,0,120,23,2,blueDeep,1);
 mark(badge,0,0,1.1,110,12,short?'B   /   500 mm':'A   /   1000 mm');
 // Неподвижная контрольная точка относительно винта, контрастный крест.
 for(const d of [-1,1]){
  cyl(p,56*d,-64,-29,8,.95,ivory,'z');cyl(p,56*d,-64,-28.43,5.5,.4,navy,'z');
  box(p,56*d,-64,-28,13,1.2,.35,ivory);box(p,56*d,-64,-28,1.2,13,.4,ivory)
 }
}
// Необязательный независимый контроль нуля. Корпус и ремешок лежат на неподвижной подошве.
function watch(parent,top=false){
 const p=top?group(parent,0,-15.59,75):group(parent,158,-196,-24),strap=mat(0x243441,.76),belt=mat(0x384b57,.77);
 p.name='Часы Garmin';
 if(top){
  p.rotation.y=-pi/2;
  box(parent,0,-17.79,65,56,4.4,79,ply,1.3);
  box(parent,0,-12.8,29,30,5.6,7,ply,1.1);
  const wrap=group(p);wrap.rotation.y=-pi/2;
  for(const d of [-1,1]){
   const shape=[[20,9],[29,7.8],[32,4],[32,-4.7],[29,-8],[0,-8],[0,-5.1],[27.7,-5.1],[29,-3.6],[29,3.8],[27.6,5.3],[20,6.1]];
   polygon(wrap,shape.map(([u,v])=>[d*u,v]),-11,22,strap,.36)
  }
  box(p,0,-7.2,0,24,3.1,10,steelDark,1.2)
 }else shade(p,0,.1,0,85,155,.53);
 for(const d of [-1,1]){
  if(!top)box(p,0,2.4,d*49,23,4.7,57,strap,2.1);
  for(const s of [-1,1]){
   if(!top)box(p,s*9,4.65,d*48,1.3,.8,53,belt,.35);
   box(p,s*13.4,8,d*21.3,4.8,8,14,steelDark,1.9);
   screw(p,s*15.7,8,d*25.8,1.6,s>0?'x':'-x')
  }
  cyl(p,0,7.8,d*25.8,1.6,29,steel,'x');
  if(!top)box(p,0,5.2,d*28.5,23,6,9,strap,2.1)
 }
 if(!top){
 for(let i=0;i<8;i++){
  const z=34+i*5.25;box(p,0,4.77,z,4.75,.41,2.25,inky,.2);
  for(const d of [-1,1])box(p,5.8*d,4.73,z,3.8,.4,.67,belt,.19)
 }
 for(const d of [-1,1])box(p,12.7*d,4.35,-72,2.3,2.4,17,steel,1);
 box(p,0,4.35,-79,26,2.4,2.2,steel,1);box(p,0,5.2,-72,2.3,2.5,14,steel,1);
 box(p,0,5.1,-58,26,4,8,steelDark,1.8);
 }
 cyl(p,0,6.6,0,23,12.8,rubber,'y',64);
 cyl(p,0,12.5,0,24,3.4,steelDark,'y',64);ring(p,0,14.2,0,24.3,19.5,3.5,navy,'y',64);
 ring(p,0,15.92,0,23.7,22.7,.3,steel,'y',64);
 cyl(p,0,14.97,0,19.7,1.2,mat(0x101d29,.17,.35),'y',64);
 for(let i=0;i<12;i++){
  const q=group(p);q.rotation.y=i*pi/6;
  box(q,0,16.08,21.1,i%3===0?1.15:.66,.35,i%3===0?2.45:1.55,i===0?safety:steel,.15)
 }
 for(const side of [-1,1])for(const z of side>0?[-9,9]:[-11,0,11]){
  const x=side*Math.sqrt(23*23-z*z);cyl(p,x,8.6,z,3.2,5,steelDark,'x');cyl(p,x+2.55*side,8.6,z,2.78,1,side>0&&z<0?safety:bright,'x')
 }
 // На выключенном стекле только блик, без вымышленных показаний.
 const sheet=decal(p,0,15.59,0,38.5,38.5,'watch-glass',(ctx,w,h)=>{
  const grad=ctx.createLinearGradient(0,0,w,h);grad.addColorStop(0,'rgba(172,211,243,.43)');grad.addColorStop(.51,'rgba(167,217,243,.07)');grad.addColorStop(.52,'rgba(70,98,125,0)');
  ctx.fillStyle=grad;ctx.beginPath();ctx.arc(w/2,h/2,w/2,0,pi*2);ctx.fill()
 });sheet.rotation.x=-pi/2;
 return p
}
function gauge(p,m,L){
 const X=L*Math.sin(3*rad),label=X.toFixed(1).replace('.',',');
 box(p,0,(L+196)/2,-56,30,L-196+20,16,wood,2.4);
 for(const y of [216,272,L-22,L-3])screw(p,0,y,-64,3.4,'-z');
 box(p,0,L-1,-35,26,23,27,blueDeep,2.7);box(p,0,L,-22,152,28,5,blue,2);
 decal(p,0,L,-19.4,149,25,'gauge-'+L,(c,w,h)=>{
   const k=w/149,x=w/2;c.fillStyle='#e7f1ed';c.fillRect(0,0,w,h);
   c.font='bold '+Math.floor(k*6)+'px Arial';c.textAlign='center';c.textBaseline='middle';
   for(let j=-70;j<=70;j+=2){c.fillStyle='#5e7480';c.fillRect(x+k*j-1,h-((j%10===0?8:4)*k),2,8*k)}
   for(let j=-1;j<=1;j++){
    c.fillStyle=j?'#ae3823':'#133d4a';c.fillRect(x+k*X*j-k*.6,h*.46,k*1.2,h*.54);c.fillText(j===0?'0':(j===-1?'−':'+')+label,x+k*X*j,h*.255)
   }
 });
 box(m,0,L-15,-9,5,7,16,mintDeep,1.2);
 polygon(m,[[-4,L-15],[0,L+.2],[4,L-15]],-17.5,2,safety,.2);
 // Тонкие штриховые направляющие отмечают ±3°, а не положение упоров.
 const points=[];for(const sign of [-1,1])for(let i=300;i<L-30;i+=25)for(const y of [i,i+11])points.push(sign*y*Math.tan(3*rad),y,-13);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 const line=new T.LineSegments(geo,keep('limits',()=>new T.LineBasicMaterial({color:0xacf6ed,opacity:.38,transparent:true})));p.add(line)
}

// Две степени свободы. Пока нет производственных размеров: это проверка компоновки.
// Первая пара коротких цапф лежит на оси Z, вторая — на локальной оси X рамки.
// В центре остаётся сплошная деревянная рейка: ни один болт не пересекает её.
function gimbal(r){
 const {fixed,arm,outer}=r,frame=mat(0xf89137,.43,.06),pins=[],locks=[];
 function drilled(parent,xy,z,depth,faces,holes,window){
  const shape=new T.Shape(xy.map(k=>new T.Vector2(...k)));
  for(const [x,y,a] of holes){
   const h=new T.Path();h.absarc(x,y,a+.405,0,2*pi,true);shape.holes.push(h)
  }
  if(window)shape.holes.push(new T.Path(window.map(k=>new T.Vector2(...k))));
  const geo=new T.ExtrudeGeometry(shape,{depth:depth-.8,bevelEnabled:true,bevelSegments:2,bevelSize:.4,bevelThickness:.4,curveSegments:18});
  return mesh(parent,geo,faces,0,0,z+.4)
 }
 const holes=[[0,0,3.24],[16,0,1.8],[-16,0,1.8]];
 const rect=(w,h)=>[[-w+2,-h],[w-2,-h],[w,-h+2],[w,h-2],[w-2,h],[-w+2,h],[-w,h-2],[-w,-h+2]];
 function axle(parent,yaw,face,lock){
  const p=group(parent);p.rotation.y=yaw;
  const bolt=group(p,0,0,face),headWasher=group(p,0,0,face),nut=group(p,0,0,face),innerWasher=group(p,0,0,face);
  cyl(bolt,0,0,-15,3,32,steel,'z');cyl(bolt,0,0,3,5.75,4,bright,'z',6);
  cyl(bolt,0,0,5.04,3.55,.14,steel,'z',32);
  for(let i=0;i<8;i++)cyl(bolt,0,0,-30.7+i*.82,3.03,.22,steelDark,'z',24);
  ring(headWasher,0,0,.5,7.25,3.15,1,steel);
  ring(p,0,0,face-11,7.1,3.16,1.54,ivory);
  ring(innerWasher,0,0,-22.55,7.2,3.16,1.1,steel);
  cyl(nut,0,0,-25.5,5.78,4.7,steel,'z',6);
  ring(nut,0,0,-28.3,4.6,3.02,1.25,navy);
  pins.push({face,bolt,headWasher,nut,innerWasher});
  if(lock){
   const keeper=group(p,16,0,face);
   cyl(keeper,0,0,-11,1.5,26,steel,'z');cyl(keeper,0,0,2.5,3.35,4,safety,'z');
   keeper.userData.pitch=parent===outer;locks.push(keeper)
  }
 }
 for(const s of [-1,1]){
  const yaw=s<0?pi:0,ear=group(fixed),rim=group(outer);
  ear.rotation.y=rim.rotation.y=yaw;
  // Одна и та же опора повёрнута на 180°. Окно открывает ручку и доступ к гайке.
  drilled(ear,[[-38,-188],[38,-188],[26,-26],[26,7],[20,14],[-20,14],[-26,7],[-26,-26]],61,10,blue,holes,
   [[-20,-165],[-12,-35],[-8,-29],[8,-29],[12,-35],[20,-165]]);
  box(ear,0,-190.5,66,95,11,45,blue,3.4);
  for(const side of [-1,1]){
   for(const z of [53,79])screw(ear,side*38,-185,z,3,'y');
   // Встроенные нижние полочки: рамка касается их мягких кромок примерно при ±5°.
   box(ear,side*24,-18.8582,58,8,7.5,19,blue,1.5);
   box(ear,side*24,-14.4782,54,8,1.24,10,rubber,.4);
   const fin=group(ear,side*29,-185,70.8);fin.rotation.y=-pi/2;
   polygon(fin,[[0,0],[15,0],[0,62]],-2.8,5.6,blue,.25)
  }
  shade(fixed,0,-195.85,66*s,152,74,.48);
  drilled(rim,rect(68,11),49,10,frame,holes);
  axle(fixed,yaw,71,s===1);
  // Боковины той же рамки и внутренние гнёзда единого держателя.
  const side=group(outer),jaw=group(arm);side.rotation.y=jaw.rotation.y=s*pi/2;
  drilled(side,rect(59,12),66,10,frame,holes);
  drilled(jaw,rect(28,10),54,10,mint,holes);
  for(const k of [-1,1]){
   box(side,k*19,-16.8352,64,8,6,18,frame,1.4);
   box(side,k*19,-13.1252,59,8,1.42,10,rubber,.42);
   // Пространство между рёбрами остаётся открытым под ключ.
   box(jaw,k*22.3,0,34,8,15,44,mint,2.1)
  }
  axle(outer,s*pi/2,76,s===1)
 }
 // Канал под цельную рейку 20 × 10; два поперечных винта удерживают её в колодке.
 for(const s of [-1,1]){
  box(arm,13*s,0,0,5.9,39,48,mint,2.4);
  box(arm,0,0,9*s,23,39,7.8,mint,1.9);
  screw(arm,0,11*s,13,3.2)
 }
 r.explode=t=>{
  for(const a of pins){
   a.bolt.position.z=a.face+45*t;a.headWasher.position.z=a.face+13*t;
   a.nut.position.z=a.face-13*t;a.innerWasher.position.z=a.face-6*t
  }
  for(const keeper of locks)keeper.visible=(!!r.locked||!r.wind&&keeper.userData.pitch)&&t<.005
 };
 // Едва заметная виртуальная линия — не физическая рейка или препятствие.
 const path=[];
 for(let i=0;i<=120;i++){
  const t=2*pi*i/120,a=3*rad*Math.sin(t),b=r.wind?2*rad*Math.cos(t):0;
  path.push(V(0,1000,r.wind?194:17).applyAxisAngle(V(1,0,0),b).applyAxisAngle(V(0,0,1),-a))
 }
 const geometry=new T.TubeGeometry(new T.CatmullRomCurve3(path.slice(0,-1),true),120,.72,6,true);
 const trace=mesh(fixed,geometry,keep('orbit-line',()=>new T.MeshBasicMaterial({color:0x9bffe9,transparent:true,opacity:.85,depthWrite:false})),0,0,0,false);
 trace.name='Расчётная траектория антенны';r.trace=trace
}
function bearing(fixed,arm,stage){
 const front=group(fixed),hardware=group(fixed),shaft=group(fixed);
 // Две неподвижные щеки на стойках. В середине зазор для рейки.
 for(const d of [-1,1]){
  const p=d>0?front:fixed,z=d>0?24:-23.5;
  const shape=new T.Shape();
  shape.moveTo(-53,-16);shape.lineTo(53,-16);shape.quadraticCurveTo(58,-16,58,-11);
  shape.lineTo(58,11);shape.quadraticCurveTo(58,16,53,16);shape.lineTo(-53,16);
  shape.quadraticCurveTo(-58,16,-58,11);shape.lineTo(-58,-11);shape.quadraticCurveTo(-58,-16,-53,-16);
  const hole=new T.Path();hole.absarc(0,0,11.65,0,2*pi,true);shape.holes.push(hole);
  mesh(p,new T.ExtrudeGeometry(shape,{depth:11.5,bevelEnabled:true,bevelThickness:.25,bevelSize:.25,bevelSegments:2,curveSegments:20}),blue,0,0,z-5.75);
  for(const s of [-1,1]){
   const x=s*46.5;
   if(d<0){
    cyl(fixed,x,0,.25,9.5,35.5,blueDeep,'z');cyl(fixed,x,0,.25,6.6,35.8,steel,'z');
    screw(fixed,x,0,-48,4.2,'-z')
   }else{
    screw(p,x,0,30,4.5);cyl(p,x,0,16.9,8,2.1,steelDark,'z')
   }
  }
  ring(p,0,0,z,16.8,11.4,13.3,blueDeep);ring(p,0,0,z,11.4,3.35,d>0?15.2:14.2,steel);
  if(d>0){
   mark(p,-27,0,30.1,17,7,'M6');mark(p,27,0,30.1,17,7,'↻')
  }
 }
 // Втулка вращается вместе с деревянным рычагом, на оси нет поступательного хода.
 ring(arm,0,0,0,17.1,11.8,24,mint);ring(arm,0,0,0,11.8,7.3,27,mintDeep);
 ring(arm,0,0,0,7.3,3.12,30,brass);
 for(const d of [-1,1]){
  ring(fixed,0,0,15.7*d,9.5,3.2,1.25,bright);
  box(arm,0,d*21,0,25.5,16,16,mint,3);
  box(arm,0,d*27,7.4,26,6.5,3.5,mintDeep,1);
  screw(arm,0,d*27,9.1,2.1)
 }
 cyl(shaft,0,0,-4,3,88,steel,'z');
 cyl(shaft,0,0,-50.4,5.75,4.8,steel,'z',6);
 ring(hardware,0,0,32.4,9,3.1,1.6,bright);
 cyl(hardware,0,0,35.75,5.75,5.4,steel,'z',6);cyl(hardware,0,0,38.39,4.3,.8,steelDark,'z');
 cyl(hardware,0,0,39.2,3,2,bright,'z');
 stage.explode=t=>{front.position.z=43*t;hardware.position.z=76*t;shaft.position.z=104*t}
}
function hinge(fixed,arm,stage){
 box(fixed,-51,-16.5,1.5,94,20,63,ply,1.75);
 const brace=group(fixed,-82,-27,-29);brace.rotation.y=-pi/2;
 polygon(brace,[[0,0],[53,0],[0,-50]],-6.5,13,wood,.5);
 for(const x of [-14,-43]){
  screw(fixed,x,-3.65,-13,3,'y');screw(fixed,x,-3.65,13,3,'y')
 }
 box(fixed,-28,-5,0,48,2.9,39,steel,1);
 // Штифт вдоль Z. При угле 0° створки в плоскостях XZ и YZ.
 box(arm,5,25,0,2.6,44,39,steel,1);
 box(arm,15.9,26.5,0,19,49,32,wood,1.4);
 for(const z of [-12.7,12.7])for(const y of [11,39])screw(arm,3.7,y,z,2.55,'-x');
 for(let i=0;i<5;i++){
  const p=i%2?arm:fixed,z=-16+i*8;
  ring(p,0,0,z,5.1,2.05,7.8,i%2?bright:steelDark);
  if(i%2)box(p,4.7,3.4,z,3.2,5.7,7.8,bright);else box(p,-4,-4.8,z,6,3.3,7.8,steelDark)
 }
 const pin=group(fixed);cyl(pin,0,0,0,2,44,brass,'z');cyl(pin,0,0,22,4.2,2,bright,'z');
 box(arm,5,57,0,40,15,20,ply,2);
 box(arm,10,19,29,34,11,28,wood,1.3);
 box(arm,0,14,47,23,21,10,wood,1.7);
 for(const x of [-6,6])screw(arm,x,19,52,2.7);
 stage.explode=t=>{pin.position.z=t*51}
}
function handle(arm,short){
 const z=short?47:0;
 box(arm,0,short?-55:-70,z,20,short?123:104,10,wood,1.9);
 if(short){
  box(arm,0,-97,z,23,70,15,ply,4);
  for(const y of [-69,-121])screw(arm,0,y,z+7.5,2.8);
  return
 }
 box(arm,0,-93,z,26,79,20,mintDeep,7);
 for(let i=0;i<8;i++)box(arm,0,-63-8*i,z,26.6,4.7,20.8,mint,2.1);
 box(arm,0,-132,z,29,8,23,mint,3.6);
 screw(arm,0,-47,z+5.2,3.4)
}
function lowerBoards(arm,short,stage){
 const p=group(arm,0,0,short?29:7);
 const tray=short?ply:mint;
 // Общая жёсткая накладка. На варианте Б она вынесена вперёд вместе с ручкой.
 box(p,0,86,0,75,46,5,tray,3.2);box(p,0,49,0,37,35,5,tray,3.1);
 if(short){box(p,0,82,-13,18,40,20,wood,1.5);box(p,12,44,-6,9,19,8,wood,1)}
 for(const d of [-1,1]){
  screw(p,33*d,103,2.5,2.2);screw(p,33*d,69,2.5,2.2);
  cyl(p,d*10.35,49.1,6.25,2.7,7.5,ivory,'z',12);
  screw(p,d*10.35,49.1,11.6,2.05);
  box(p,0,86+d*12.7,6,56,3,7,navy,.6);
  box(p,d*30,86,6,3,18,7,short?wood:mintDeep,1)
 }
 const imu=board(p,'bno08x',0,44,10),s3=board(p,'esp32s3',0,86,12);
 stage.imu=imu;stage.s3=s3;stage.tray=p;
 const wires=[red,black,orange,sky,yellow,purple,ivory,red,red,red];
 // S3 J1: 3V3, GND с J3, 18,16,17,15,6,5, PS1/PS0 к 3V3. Визуализация трасс, не монтажная карта.
 const xPins=[-26.67,-26.67,-1.27,-6.35,-3.81,-8.89,-13.97,-16.51,-24.13,-24.13];
 for(let i=0;i<10;i++){
  const x=-11.43+i*2.54,u=xPins[i],side=i===1||i>=8,via=side?(i===1?-31:28+(i-8)*1.5):x;
  const qs=[[x,37.5,5.1],[x,34.3,5.6],[x,32.7,7+i*.37],[via,35.3,9+i*.65],[via,54,10+i*.29]];
  if(side)qs.push([via,62,7],[u,66+i*.5,5.2]);
  qs.push([u,i===1?98.7:73.3,5.2]);tube(p,qs,.44,wires[i])
 }
 // Порт USB–UART S3 у моста. Два отдельных кабеля USB изгибаются к неподвижным клипсам.
 box(p,36.1,92.8,15.4,13.6,10.4,5.3,black,1.9);
 for(let i=0;i<4;i++)cyl(p,43.5+i*1.1,92.8,15.4,2.8-i*.15,.8,rubber,'x',12);
 const z=p.position.z;
 const startA=[46.8,92.8,z+15.4],startB=[-5,130,7.45];
 if(stage.dual){
  stage.tails=[{a:startA,end:[112,-190,83],s:1},{a:startB,end:[-112,-190,83],s:-1}];
  for(const d of [-1,1]){
   tube(stage.fixed,[[d*112,-190,83],[d*141,-193,81],[d*218,-193,74],[d*232,-193,72],[d*243,-202,67],[d*254,-209,65],[d*280,-209,64],[d*293,-209,64],[d*304,-220,64],[d*311,-268,64]],2.2,black);
   box(stage.fixed,d*112,-192,83,8,7.8,12,steelDark,1.3);
   screw(stage.fixed,d*112,-188,86,1.65,'y')
  }
  return
 }
 stage.tails=[{a:startA,end:[105,-85,74],s:1},{a:startB,end:[-105,-85,74],s:-1}];
 for(const d of [-1,1]){
  tube(stage.fixed,[[d*105,-85,74],[d*109,-150,82],[d*125,-187,99],[d*152,-193,77],[d*217,-192,45],[d*232,-192,42],[d*242,-202,41],[d*254,-209,41],[d*280,-209,42],[d*293,-209,43],[d*305,-228,49],[d*311,-271,57]],2.2,black);
  box(stage.fixed,d*105,-85,17,8,9,113,blueDeep,2);box(stage.fixed,d*105,-85,74,8,11,6,steelDark,1.7);
  box(stage.fixed,d*96,-85,-34,23,16,8,blueDeep,1.7);screw(stage.fixed,d*105,-85,77,2);
  box(stage.fixed,d*152,-191.5,77,11,7,7,steelDark,1.2)
 }
}
function harness(arm,L,short,stage,wind){
 const end=L-(wind?43:91),base=short?29:7;
 // Жгут лежит в пределах ширины рейки: два сигнальных проводника и отдельный USB.
 for(let y=145;y<end-8;y+=114){
  if(Math.abs(y-250)<19)continue;
  box(arm,0,y,0,21.7,6.4,12.3,short?mat(0x505c66):mintDeep,1.3);
  box(arm,0,y,8.5,17.9,6.4,6.1,short?rubber:mint,1.5);
  for(const x of [-8,8])screw(arm,x,y,10.85,1.25)
 }
 const conduit=[[ -5,130,7.45],[-5,155,7.45],[-5,end-12,7.45],[-5,end,7.45]];
 // Здесь же точка выхода на консоль; продолжение до C3 строится отдельно.
 for(const j of [0,1]){
  const x=2+j*3,fp=short?30:18;
  tube(arm,[[j?26.67:-19.05,98.7,base+5.1],[j?27:-20,105,fp],[x,119,fp],[x,132,7.1],[x,150,7.1],[x,end-10,7.1],[x,end,7.1]],.93,j?black:yellow)
 }
 tube(arm,conduit,2.12,black);
 stage.bundleEnd=end
}
function gpsBoard(p,x,y,z){
 // Центр керамики AN181 находится в (x,y,z), ось Z платы направлена в небо.
 const g=board(p,'an181',x+.125,y-2.4,z,0,-pi/2);
 box(g,9.033,0,-1.39,.14,4.65,1.82,navy,.06);
 for(let j=0;j<4;j++)box(g,9.12,-1.5+j,-1.4,.15,.23,.55,brass);
 const points=Object.values(g.userData.pins);
 for(const [u,v] of points)cyl(g,u,v,-.13,.53,.28,steel,'z',12);
 return g
}
function connectTop(p,rig,c3,gyro,gps,wind){
 const transform=(q,a)=>p.worldToLocal(q.localToWorld(V(...a))).toArray();
 const toC=(right,n)=>transform(c3,[right?7.62:-7.62,9.96-n*2.54,1.55]);
 // GPIO на плате SuperMini: справа 5V,G,3V3,4,3,2,1,0; слева 21,20,10,9,8,7,6,5.
 const wireColors=[black,red,sky,orange,purple],pins=[1,2,4,3,7];
 for(let j=0;j<5;j++){
  const a=transform(gps,Object.values(gps.userData.pins)[j]),b=toC(true,pins[j]);
  const lane=wind?25+j:26+j;
  const pts=wind?[a,[a[0],a[1]-2,a[2]],[11+j*1.25,a[1]-5,20],[lane,52,15],[lane,44,10],[b[0]+5,b[1],b[2]+2],b]:
    [a,[a[0],a[1]-2.3,a[2]],[14+j*1.5,-7,11],[lane,-17,21],[lane,-44,23],[lane,-57,20],[b[0]+4,b[1],b[2]+2],b];
  tube(p,pts,.49,wireColors[j]);
  if(j===3){
   const q=group(p,...pts[4]);cyl(q,0,0,0,1.09,5.6,mat(0x82bdcc),'y',12);
   for(let i=0;i<4;i++)cyl(q,0,-1.9+i*1.12,0,1.12,.4,[red,red,mat(0x74432a),brass][i],'y',12)
  }
 }
 for(const j of [0,1,2,3]){
  const a=transform(gyro,[9.8,3.55-2.54*j,1.96]),b=[toC(true,2),toC(false,5),toC(false,6),toC(true,1)][j];
  const md=wind?[[a[0]+3,a[1],a[2]+2],[5+j*1.3,a[1],20],[7+j,b[1]-2,20]]:
   [[a[0]+2,a[1],a[2]+3],[15+j*1.35,-44,21],[13+j*1.35,-51,20]];
  tube(p,[a,...md,[b[0],b[1],b[2]+2.5],b],.48,[red,orange,sky,black][j])
 }
 const E=rig.bundleEnd-rig.L+(wind?84:0),origin=wind?-168:0;
 for(const j of [0,1,2]){
  const x=[-5,2,5][j],a=[x,E,(j?7.1:7.45)+origin],b=j===0?transform(c3,[0,20,2.66]):j===1?toC(false,2):toC(true,1);
  const mid=wind?[[x,E+4,-153],[x,45,-132],[x,45,-53],[x,45,-37],[x,39,-24],[b[0],26,-14],[b[0],21,4]]:
     [[x,E-6,9],[x,-99,17],[b[0],-97,21]];
  tube(p,[a,...mid,b],j===0?2.12:.93,[black,yellow,black][j])
 }
 box(c3,0,16.3,2.66,9.9,7.6,4.6,black,1.1)
}
function head(arm,rig,short){
 const p=group(arm,0,rig.L,0),m=short?ply:mint;
 box(p,0,-46,7,40,77,4,m,2.8);
 for(const d of [-1,1]){
  for(const y of [-19,-78])screw(p,d*16,y,9,2.2);
  box(p,d*15,-11,16.5,4,13,21,m,1.4);
  box(p,d*7,-65,11.6,3,20,5,navy,.6)
 }
 box(p,0,-8,17,39,4,32,m,1.8);
 // Прорезь полочки и изоляционные фиксаторы керамической антенны.
 for(const d of [-1,1])box(p,10.4*d,-4,17,2,5.5,18.3,ivory,.74);
 const gps=gpsBoard(p,0,0,17),gyro=board(p,'gy50',0,-32,14),c3=board(p,'esp32c3',0,-65,14,pi);
 for(const u of [-9,9])for(const v of [-9,9]){
  cyl(p,u,-32+v,11.5,2.35,5,ivory,'z',12);screw(p,u,-32+v,15.59,2)
 }
 rig.gps=gps;rig.c3=c3;rig.gyro=gyro;rig.upper=p;
 connectTop(p,rig,c3,gyro,gps,false)
}

function weather(arm,rig,short){
 const p=group(arm,0,rig.L-84,168),holder=short?wood:mint,caseM=material(0x107b72,{roughness:.45,side:T.DoubleSide}),lidM=material(0x29bda4,{roughness:.35,side:T.DoubleSide});
 const hoodM=material(0xf6f6eb,{transparent:true,opacity:.64,depthWrite:false,roughness:.31});
 const shell=group(p);
 box(p,0,35,-106,28,5,14,holder,1.6); // Поперечина консоли
 box(p,0,43,-161,33,49,17,holder,2.8);
 for(const d of [-1,1]){
  box(p,d*11.3,44,-102,6.1,19,120,holder,2.3);
  box(p,d*11.3,44,-49,7.4,28,21,mintDeep,1.8);
  screw(p,d*10,62,-152,2.35);screw(p,d*10,24,-152,2.35);
  for(const z of [-127,-74])box(p,0,50,z,29,4,6,navy,1.6)
 }
 // Диагонали идут к задней части, ниже верхней кромки корпуса и вне диска чашек.
 for(const d of [-1,1])rod(p,[9*d,23,-151],[10*d,36,-59],2.65,steelDark);
 box(p,0,44,-42,33,30,13,mintDeep,3);
 // Корпус Ø82, воротник Ø86. Одна и та же группа датчиков, не второй GPS.
 ring(shell,0,35,0,41,38.3,70,caseM,'y',64);
 ring(shell,0,1.4,0,41,5.55,2.8,caseM,'y',64);
 ring(shell,0,70.8,0,42.4,37.7,2.4,caseM,'y',64);
 ring(shell,0,74,0,43,4.6,4,lidM,'y',64);
 ring(shell,0,72.3,0,43.2,39,1.2,navy,'y',64);
 for(const y of [5,63])ring(shell,0,y,0,41.55,39,1.35,lidM,'y',56);
 for(const d of [-1,1])for(const e of [-1,1])screw(shell,d*26.2,76,e*26.2,2.8,'y');
 // Над открытой керамикой — радиопрозрачный колпак; смещение только вдоль оси Z.
 box(shell,0,82.5,26,25,13,25,hoodM,3.8);
 const gps=gpsBoard(p,0,84,26);
 for(const d of [-1,1])box(p,d*10.6,79.7,26,2,7.5,18.3,ivory,.8);
 const as=board(p,'as5600',0,67,0,pi/4,-pi/2),mt=board(p,'mt6701',0,23,0,0,pi/2);
 const gyro=board(p,'gy50',-14,43,11),c3=board(p,'esp32c3',13.5,43,11,pi);
 for(const d of [-1,1])for(const e of [-1,1]){
  cyl(p,d*23,54.2,e*15,1.65,24.5,brass,'y',12);
  cyl(p,d*23,29.8,e*15,1.9,22.4,ivory,'y',12);
  screw(p,-14+9*d,43+9*e,12.6,1.85);
  cyl(p,-14+9*d,43+9*e,8,2.1,6,ivory,'z',12)
 }
 box(p,0,43,3.5,55,30,3,steelDark,1.1);box(p,0,24.5,0,20,2,21,navy,.6);
 for(const d of [-1,1])box(p,13.5+d*7.6,43,8,3,22,6,navy,.5);
 connectTop(p,rig,c3,gyro,gps,true);
 for(const j of [0,1,2,3]){
  const m=[sky,orange,red,black][j],x=12+j*1.65;
  tube(p,[[x-7,66.1,8],[x-6,61,11],[x,58,15],[x+2,49,16],[19.9,46-j*2.54,12]],.41,m);
  tube(p,[[6.65,24,4-j*2.54],[11,24.6,7-j],[14+j,27,9],[x,32,14],[19.9,46-j*2.54,12]],.41,m)
 }
 // Две независимые оси, микросхемы и магниты обращены друг к другу.
 for(const y of [78.5,99.5,2.3,12]){
  ring(p,0,y,0,5.4,1.55,3.8,steel,'y');ring(p,0,y+.3,0,3.7,1.65,4.2,steelDark,'y')
 }
 ring(p,0,89,0,8.5,5.45,25,mintDeep,'y');ring(p,0,-4,0,9,5.45,13,mintDeep,'y');
 const vane=group(p),cups=group(p);
 cyl(vane,0,94,0,1.5,38,bright);cyl(vane,0,74.3,0,3.6,2.9,brass);cyl(vane,0,73.2,0,2.9,1.8,steelDark);
 cyl(cups,0,-8,0,1.5,49,steel);cyl(cups,0,16.9,0,4.5,3.35,brass);cyl(cups,0,18.45,0,3,1.7,steelDark);
 // Флюгер: круглая стрела с противовесом и перо 60 × 175, наружная кромка в 325 мм от оси.
 ring(vane,0,98.5,0,13,9.25,15,navy,'y');
 cyl(vane,0,111.5,0,13,11,navy,'y',40,10);cyl(vane,0,115,0,10.5,4.9,mint);
 screw(vane,0,111,11,2.4);cyl(vane,23,111,0,4.5,48,mint,'x');
 cyl(vane,52,111,0,10,30,safety,'x');cyl(vane,80,111,0,10,26,safety,'x',32,.8);
 cyl(vane,39,111,0,10.25,4,navy,'x');cyl(vane,-142,111,0,2.25,268,steelDark,'x');
 cyl(vane,-22,111,0,4.5,29,mintDeep,'x');
 box(vane,-295,111,0,60,175,2,ivory,.8);
 for(const y of [23.5,198.5])box(vane,-295,y,0,61,3,3.1,navy,1.3);
 for(const x of [-325,-265])box(vane,x,111,0,3,176,3.1,navy,1.3);
 box(vane,-295,111,0,60,15.7,5.1,mintDeep,1.1);
 for(const y of [103.9,118.1])for(const x of [-314,-276])screw(vane,x,y,2.6,1.8);
 for(const y of [41,177])for(const side of [-1,1])box(vane,-295,y,side*1.15,57,9,.22,safety);
 mark(vane,-295,146,1.23,51,13,'M5','#163f4b');
 // Три полые конические чашки Ø50, все раскрыты по касательной в одну сторону.
 cyl(cups,0,-32,0,12,16,navy,'y',32,10);cyl(cups,0,-40,0,9.7,3.6,mint);
 for(let i=0;i<3;i++){
  const h=group(cups);h.rotation.y=2*pi/3*i;rod(h,[8,-32,0],[46,-32,0],2.2,steelDark);
  cyl(h,16,-32,0,4,12,mintDeep,'x');cyl(h,39,-32,0,4,9,navy,'x');
  const profile=[[0,-16],[2,-16],[25,8],[25,10],[23.25,10],[1.1,-13.1],[0,-13.1]];
  const geo=keep('cup',()=>new T.LatheGeometry(profile.map(q=>new T.Vector2(...q)),44));
  const cup=mesh(h,geo,keep('cup-material',()=>material(0xf7a144,{side:T.DoubleSide,roughness:.43})),60,-32,0);
  cup.rotation.x=pi/2;ring(h,60,-32,10,25.3,23.1,2.1,ivory,'z');
  ring(h,60,-32,8.5,25.3,24.2,2.1,mintDeep,'z')
 }
 rig.upper=p;rig.gps=gps;rig.c3=c3;rig.gyro=gyro;rig.as=as;rig.mt=mt;rig.vane=vane;rig.cups=cups;
 rig.glass=on=>{
  for(const [m,a] of [[caseM,.095],[lidM,.15],[hoodM,.15]]){
   m.transparent=on||m===hoodM;m.opacity=on?a:m===hoodM?.64:1;m.depthWrite=!m.transparent;m.needsUpdate=true
  }
  shell.traverse(o=>{if(o.isMesh){o.castShadow=!on;o.visible=!on||o.material===caseM||o.material===lidM||o.material===hoodM}})
 };
 rig.glass(false)
}
// Петли USB меняют только форму. Оба дальних конца неподвижны, ближние движутся с платами.
function dynamicLead(p,tail){
 const n=40,k=8,geo=new T.BufferGeometry(),array=new Float32Array((n+1)*k*3),indices=[];
 for(let i=0;i<n;i++)for(let j=0;j<k;j++){
  const a=i*k+j,b=i*k+(j+1)%k;indices.push(a,b,a+k,b,b+k,a+k)
 }
 geo.setIndex(indices);geo.setAttribute('position',new T.BufferAttribute(array,3).setUsage(T.DynamicDrawUsage));
 const o=mesh(p,geo,black,0,0,0,false);o.frustumCulled=false;
 const s=tail.s;
 return (angle,pitch=0)=>{
  const a=V(...tail.a).applyAxisAngle(V(1,0,0),pitch).applyAxisAngle(V(0,0,1),angle),b=V(...tail.end);
  const pts=b.y< -150?[a,a.clone().add(s>0?V(20,0,8):V(-12,-16,10)),V(s*92,73,54),V(s*122,24,91),V(s*153,-63,108),V(s*150,-140,96),V(s*129,-180,87),b]:s>0?[a,a.clone().add(V(14,-2,7)),V(83,68,67),V(127,23,79),V(159,-33,90),V(163,-97,95),V(136,-127,86),V(110,-113,75),b]:
    [a,a.clone().add(V(-6,-13,15)),V(-58,97,54),V(-95,73,71),V(-141,18,89),V(-165,-67,96),V(-147,-121,88),V(-112,-113,75),b];
  const curve=new T.CatmullRomCurve3(pts),t=V(),u=V(),v=V(),z=V(0,0,1),pos=V();
  for(let i=0;i<=n;i++){
   curve.getPoint(i/n,pos);curve.getTangent(i/n,t);u.crossVectors(t,z).normalize();v.crossVectors(t,u);
   for(let j=0;j<k;j++){
    const c=2.2*Math.cos(2*pi*j/k),d=2.2*Math.sin(2*pi*j/k);
    geo.attributes.position.setXYZ(i*k+j,pos.x+c*u.x+d*v.x,pos.y+c*u.y+d*v.y,pos.z+c*u.z+d*v.z)
   }
  }
  geo.attributes.position.needsUpdate=true;geo.computeVertexNormals()
 }
}
function create(short,wind,dual=false){
 const world=new T.Group(),fixed=group(world),outer=group(world),arm=group(outer),L=short?500:1000,rig={world,fixed,outer,arm,L,short,wind,dual};
 desk(fixed,short,dual);if(!dual)gauge(fixed,arm,L);
 const start=dual?-127:short?60:14;
 box(arm,0,(L-11+start)/2,0,20,L-11-start,10,wood,1.4);
 if(dual)gimbal(rig);else if(short)hinge(fixed,arm,rig);else bearing(fixed,arm,rig);
 if(!dual)handle(arm,short);
 lowerBoards(arm,short,rig);harness(arm,L,short,rig,wind);
 if(wind)weather(arm,rig,short);else head(arm,rig,short);
 rig.watch=dual&&!wind?watch(rig.upper,true):watch(fixed);
 const flex=rig.tails.map(t=>dynamicLead(fixed,t));
 rig.update=(deg,time,explode,pitch=0,locked=false)=>{
  const a=-deg*rad,b=dual&&wind?pitch*rad:0;rig.locked=locked;
  outer.rotation.z=dual?a:0;arm.rotation.z=dual?0:a;arm.rotation.x=b;
  rig.explode(explode);flex.forEach(fn=>fn(a,b));
  if(wind){rig.cups.rotation.y=time*2.75;rig.vane.rotation.y=.19+.25*Math.sin(time*.67)}
 };
 rig.update(0,0,0);
 // При переключении конфигурации освобождаем одноразовые сетки; платы и крепёж общие.
 const permanent=new Set(cached.values());
 rig.dispose=()=>world.traverse(o=>{
  if(o.userData.board)return;
  if(o.geometry&&!permanent.has(o.geometry))o.geometry.dispose();
  if(o.material&&!permanent.has(o.material)&&!Array.isArray(o.material)&&!Array.from(surfaces.values()).includes(o.material))o.material.dispose()
 });
 return rig
}
return {create}
})();
