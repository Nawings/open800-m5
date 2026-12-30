// Open800 · платы стенда из ../../boat/index.html (PCBLIB), размеры в мм.
const PCBLIB=(function(){
const T=THREE;
const std=(c,o)=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:0.5},o||{}));
const tin=std(0xd9dde0,{metalness:0.85,roughness:0.35}),gold=std(0xd4af37,{metalness:0.85,roughness:0.3}),pkg=std(0x17181b,{roughness:0.62}),blk=std(0x101114,{roughness:0.5});
const mesh=(g,m,l)=>{const o=new T.Mesh(g,m);if(l)o.userData.label=l;return o;};
const bx=(x,y,z,w,d,h,m,l)=>{const o=mesh(new T.BoxGeometry(w,d,h),m,l);o.position.set(x,y,z);return o;};
const cy=(x,y,z,r0,r1,h,m,l,s)=>{const o=mesh(new T.CylinderGeometry(r1,r0,h,s||14),m,l);o.rotation.x=Math.PI/2;o.position.set(x,y,z);return o;};
const circ=(p,x,y,r)=>{p.moveTo(x+r,y);p.absarc(x,y,r,0,Math.PI*2,true);return p;};
function hole(s,x,y,d){s.holes.push(circ(new T.Path(),x,y,d/2));}
function slot(s,x0,y0,x1,y1,d){const a=Math.atan2(y1-y0,x1-x0),r=d/2,p=new T.Path();p.absarc(x1,y1,r,a-Math.PI/2,a+Math.PI/2,false);p.absarc(x0,y0,r,a+Math.PI/2,a+Math.PI*1.5,false);p.closePath();s.holes.push(p);}
function rrect(w,h,r){const s=new T.Shape(),x=w/2,y=h/2;s.moveTo(-x+r[3],-y);s.lineTo(x-r[2],-y);s.absarc(x-r[2],-y+r[2],r[2],-Math.PI/2,0,false);s.lineTo(x,y-r[1]);s.absarc(x-r[1],y-r[1],r[1],0,Math.PI/2,false);s.lineTo(-x+r[0],y);s.absarc(-x+r[0],y-r[0],r[0],Math.PI/2,Math.PI,false);s.lineTo(-x,-y+r[3]);s.absarc(-x+r[3],-y+r[3],r[3],Math.PI,Math.PI*1.5,false);return s;}
// холст с координатами платы
function sheet(w,h,res,mask,xf){const c=document.createElement('canvas'),k=res/Math.max(w,h);c.width=Math.ceil(w*k);c.height=Math.ceil(h*k);const g=c.getContext('2d');g.fillStyle=mask;g.fillRect(0,0,c.width,c.height);
  xf(g,k,c.width/2,c.height/2);
  const d={g,c,k,
   rect(x0,y0,x1,y1,col){g.fillStyle=col;g.fillRect(x0,y0,x1-x0,y1-y0);return d;},
   frame(x0,y0,x1,y1,col,lw){g.strokeStyle=col;g.lineWidth=lw||0.16;g.strokeRect(x0,y0,x1-x0,y1-y0);return d;},
   disc(x,y,r,col){g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,7);g.fill();return d;},
   ring(x,y,r,col,lw){g.strokeStyle=col;g.lineWidth=lw||0.16;g.beginPath();g.arc(x,y,r,0,7);g.stroke();return d;},
   line(p,col,lw){g.strokeStyle=col;g.lineWidth=lw||0.2;g.lineJoin='round';g.lineCap='round';g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.stroke();return d;},
   text(s,x,y,size,col,rot,font){g.save();g.translate(x,y);g.rotate((rot||0)*Math.PI/180);g.scale(1,-1);g.fillStyle=col;g.font=(font||'600 ')+size+'px Arial, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(s,0,0);g.restore();return d;}};
  return d;}
const front=(g,k,cx,cy2)=>g.setTransform(k,0,0,-k,cx,cy2);
const backM=(g,k,cx,cy2)=>g.setTransform(-k,0,0,-k,cx,cy2);        // вид снизу, зеркально: x зрителя = −x платы
const backT=(g,k,cx,cy2)=>g.setTransform(0,-k,k,0,cx,cy2);         // вид снизу, повёрнут: (p, q) зрителя → x = q, y = p
function tex(c,w,h){const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.repeat.set(1/w,1/h);t.offset.set(0.5,0.5);t.anisotropy=4;return t;}
function base(o){const g=new T.Group(),t=o.t;
  const edge=mesh(new T.ExtrudeGeometry(o.shape,{depth:t,bevelEnabled:false,curveSegments:20}),[std(o.mask,{roughness:0.45}),std(o.edge||0xb9b48a,{roughness:0.6})],o.label);g.add(edge);
  const cap=new T.ShapeGeometry(o.shape,20);
  const top=mesh(cap,std(0xffffff,{map:tex(o.top.c,o.w,o.h),roughness:o.gloss||0.42,side:T.DoubleSide}),o.label);top.position.z=t+0.006;g.add(top);
  const bot=mesh(cap,std(0xffffff,{map:tex(o.bot.c,o.w,o.h),roughness:o.gloss||0.42,side:T.DoubleSide}),o.label);bot.position.z=-0.006;g.add(bot);
  return g;}
// компоненты: z0 — поверхность платы, up = +1 верх, −1 низ
function smd(g,x,y,z0,up,vert,kind,l){const L=1.6,W=0.8,H=0.5,bodyC={r:0x15161a,c:0xa58a63,cb:0x8d6e52}[kind]||0x15161a,b=std(bodyC,{roughness:0.55});
  const n=new T.Group();n.position.set(x,y,z0);if(vert)n.rotation.z=Math.PI/2;
  n.add(bx(0,0,up*H/2,L*0.68,W,H,b,l));[-1,1].forEach(s=>n.add(bx(s*(L/2-0.15),0,up*H/2,0.32,W,H+0.02,tin,l)));g.add(n);}
function led(g,x,y,z0,up,vert,l){const n=new T.Group();n.position.set(x,y,z0);if(vert)n.rotation.z=Math.PI/2;n.add(bx(0,0,up*0.25,1.2,0.8,0.5,std(0xf1efe2,{roughness:0.3}),l));n.add(bx(0,0,up*0.42,0.8,0.55,0.16,std(0xfff3b0,{roughness:0.15,transparent:true,opacity:0.9}),l));[-1,1].forEach(s=>n.add(bx(s*0.68,0,up*0.2,0.25,0.8,0.4,tin,l)));g.add(n);}
function labelTop(lines,w,h,col){const c=document.createElement('canvas');c.width=256;c.height=Math.round(256*h/w);const g=c.getContext('2d');g.fillStyle='#17181b';g.fillRect(0,0,c.width,c.height);g.fillStyle=col||'#8e9196';g.textAlign='center';g.textBaseline='middle';const fs=c.height/(lines.length+1.3);g.font='600 '+fs+'px Arial, sans-serif';lines.forEach((s,i)=>g.fillText(s,c.width/2,c.height*(i+1)/(lines.length+1)));const t=new T.CanvasTexture(c);t.anisotropy=4;return std(0xffffff,{map:t,roughness:0.6});}
function soic(g,x,y,z0,up,lines,l,dot){const n=new T.Group();n.position.set(x,y,z0);const H=1.75,lift=0.15;
  n.add(bx(0,0,up*(lift+(H-lift)/2),4.9,3.9,H-lift,pkg,l));
  if(lines){const p=mesh(new T.PlaneGeometry(4.7,3.7),labelTop(lines,4.7,3.7),l);p.position.z=up*(H+0.004);if(up<0)p.rotation.x=Math.PI;n.add(p);}
  n.add(cy(dot?dot[0]:-1.9,dot?dot[1]:-1.3,up*(H+0.008),0.26,0.26,0.01,std(0x34363b,{roughness:0.8}),l,12));
  [-1.905,-0.635,0.635,1.905].forEach(px=>[-1,1].forEach(s=>{n.add(bx(px,s*2.33,up*0.75,0.42,0.78,0.2,tin,l));n.add(bx(px,s*2.62,up*0.1,0.42,0.75,0.2,tin,l));n.add(bx(px,s*2.5,up*0.42,0.42,0.2,0.68,tin,l));}));g.add(n);}
function hdr(g,xs,y,z0,dir,len,l){const n=new T.Group();xs.forEach(x=>{n.add(bx(x,y,z0+dir*1.25,2.42,2.42,2.5,blk,l));n.add(bx(x,y,z0+dir*len/2,0.64,0.64,len,gold,l));n.add(cy(x,y,z0-dir*0.28,0.85,0.25,0.56,tin,l,12));});g.add(n);}
const dome=(g,x,y,z0,up,r,l)=>{const m=mesh(new T.SphereGeometry(r,12,8),tin,l);m.scale.z=0.55;m.position.set(x,y,z0);m.scale.z*=up;g.add(m);};

function as5600(){const w=42,h=42,t=1.6,M='#0f6a49',D='#0d4b39',S='#e3ece6',C='#127a56',TIN='#c9cdd0';
  const s=rrect(w,h,[1.6,1.6,1.6,1.6]);
  const corners=[[1,1],[-1,1],[-1,-1],[1,-1]];
  corners.forEach(q=>slot(s,q[0]*15.75,q[1]*15.75,q[0]*17.3,q[1]*17.3,3));
  const ring=[[[-9.05,9],[-6.95,6.85],[-5.75,5.85]],[[8.8,8.95],[6.6,6.9]],[[-9.05,-8.9],[-6.95,-6.7]],[[8.8,-9],[6.65,-7],[5.35,-5.7]]];
  ring.forEach(r=>{hole(s,r[0][0],r[0][1],2.9);if(r.length===3)slot(s,r[1][0],r[1][1],r[2][0],r[2][1],2.9);else hole(s,r[1][0],r[1][1],2.9);});
  [[-2.83,11.17],[-0.29,11.17],[2.25,11.17]].forEach(p=>hole(s,p[0],p[1],0.95));
  const px=[-4.21,-1.67,0.87,3.41],py=-10.93;px.forEach(x=>hole(s,x,py,0.95));
  const f=sheet(w,h,1024,M,front),b=sheet(w,h,1024,M,backM);
  [f,b].forEach((d,i)=>{const sx=i?-1:1;
    corners.forEach(q=>{d.disc(sx*q[0]*15.75,q[1]*15.75,3.4,D);d.disc(sx*q[0]*17.3,q[1]*17.3,3.4,D);});
    ring.forEach(r=>r.forEach(p=>d.disc(sx*p[0],p[1],3.4,D)));});
  // дорожки лицевой стороны
  f.line([[-2.83,11.17],[-2.83,9.8],[-0.9,7.8],[-0.9,3.1]],C,0.3).line([[-0.29,11.17],[-0.29,9.8],[1,8.5],[1,5.2]],C,0.3).line([[2.25,11.17],[2.25,9.6],[3.2,8.6],[3.2,5.2]],C,0.3);
  f.line([[-4.21,-10.93],[-4.21,-8.2],[-2.2,-6.2],[-1,-5.2]],C,0.3).line([[-1.67,-10.93],[-1.67,-8],[0.5,-6],[0.5,-5.2]],C,0.3).line([[0.87,-10.93],[0.87,-8.2],[2,-6.6],[2,-5.2]],C,0.3);
  // рамки разъёмов и подписи
  f.frame(-4.25,9.9,3.75,12.45,S,0.2).line([[-1.65,9.9],[-1.65,12.45]],S,0.2).frame(-5.55,-12.3,4.75,-9.6,S,0.2).line([[-2.95,-12.3],[-2.95,-9.6]],S,0.2);
  [[-2.83,11.17,1],[-0.29,11.17,0],[2.25,11.17,0]].forEach(p=>{if(p[2])f.rect(p[0]-0.85,p[1]-0.85,p[0]+0.85,p[1]+0.85,TIN);else f.disc(p[0],p[1],0.85,TIN);});
  px.forEach((x,i)=>{if(!i)f.rect(x-0.85,py-0.85,x+0.85,py+0.85,TIN);else f.disc(x,py,0.85,TIN);});
  f.text('Aout',-3.1,17.9,1.5,S,-90).text('VCC',-0.5,18.1,1.5,S,-90).text('GND',2,18.1,1.5,S,-90);
  f.text('SDA',-3.9,-18.4,1.5,S,-90).text('SCL',-1.4,-18.4,1.5,S,-90).text('VCC',1.2,-18.4,1.5,S,-90).text('GND',3.7,-18.4,1.5,S,-90);
  f.text('AS5600',-17.6,0.2,2.3,S,-90);
  f.text('C2',0.2,6.3,0.95,S,-90).text('C1',1.65,6.3,0.95,S,-90).text('R1',3.15,6.3,0.95,S,-90).text('LD1',4.4,-1.1,0.95,S,-90).text('R3',-1,-6.5,0.95,S,-90).text('R2',0.5,-6.5,0.95,S,-90).text('R4',2,-6.5,0.95,S,-90);
  f.frame(3.7,0.2,5,2.8,S,0.14);[[0.17,4.33],[1.67,4.33],[3.17,4.33]].forEach(p=>f.frame(p[0]-0.68,p[1]-1.25,p[0]+0.68,p[1]+1.25,S,0.12));[[-1,-4.67],[0.5,-4.67],[2,-4.67]].forEach(p=>f.frame(p[0]-0.68,p[1]-1.25,p[0]+0.68,p[1]+1.25,S,0.12));
  [-1.905,-0.635,0.635,1.905].forEach(x=>[-1,1].forEach(q=>f.rect(x-0.33-0.33,0.17+q*2.75-0.6,x+0.33-0.33,0.17+q*2.75+0.6,TIN)));
  // обратная сторона: координаты зрителя (u = −x)
  [[2.83,11.17,1],[0.29,11.17,0],[-2.25,11.17,0]].forEach(p=>{if(p[2])b.rect(p[0]-0.8,p[1]-0.8,p[0]+0.8,p[1]+0.8,TIN);else b.disc(p[0],p[1],0.8,TIN);});
  px.forEach(x=>b.disc(-x,py,0.8,TIN));
  b.line([[-2.25,11.17],[-2.25,8],[-3.3,6.8],[-3.3,-6],[-3.41,-10.93]],C,0.3).line([[0.29,11.17],[0.29,9.3],[-1.1,7.9],[-1.1,-6],[-0.87,-10.93]],C,0.3).line([[1.67,-10.93],[1.67,-7.7],[-0.2,-5.4]],C,0.3);
  b.text('GND',-2.25,8.6,1.4,S,90).text('VCC',0.29,8.6,1.4,S,90).text('Aout',2.83,8.3,1.4,S,90);
  b.text('GND',-3.41,-7.6,1.4,S,90).text('VCC',-0.87,-7.6,1.4,S,90).text('SCL',1.67,-7.6,1.4,S,90).text('SDA',4.21,-7.6,1.4,S,90);
  b.text('AS5600',-13.4,0.5,2,S,90).text('3.3-5V',-10.9,0.5,2,S,90);
  const g=base({w,h,t,shape:s,mask:0x0f6a49,edge:0xb6ae86,top:f,bot:b,label:'плата AS5600 42 × 42 × 1,6'});
  soic(g,-0.33,0.17,t,1,['AS5600','ams'],'микросхема AS5600: датчик угла, SOIC-8, магнит над ней');
  [[0.17,4.33,'c','конденсатор C2'],[1.67,4.33,'c','конденсатор C1'],[3.17,4.33,'r','резистор R1'],[-1,-4.67,'r','резистор R3'],[0.5,-4.67,'r','резистор R2'],[2,-4.67,'r','резистор R4']].forEach(p=>smd(g,p[0],p[1],t,1,true,p[2],p[3]));
  led(g,4.33,1.5,t,1,true,'светодиод LD1');
  hdr(g,px,py,0,-1,5.5,'4 штыря вниз: SDA, SCL, VCC, GND; укорочены, провода припаяны');
  g.userData.pins={SDA:[px[0],py,-5.5],SCL:[px[1],py,-5.5],VCC:[px[2],py,-5.5],GND:[px[3],py,-5.5]};
  return g;}

function mt6701(){const w=17.22,h=15.08,t=1.51,M='#0f1012',C='#1e2025',TIN='#c7c9cb',S='#e6e7e8';
  const s=rrect(w,h,[3,3,2.2,0.5]);
  hole(s,0.1,6.1,2.3);hole(s,0.1,-6.1,2.3);
  const R=[4.1,2.1,0.1,-1.9,-3.9],Lf=[2.1,0.1,-1.9];R.forEach(y=>hole(s,6.65,y,0.9));Lf.forEach(y=>hole(s,-6.65,y,0.9));
  const f=sheet(w,h,768,M,front),b=sheet(w,h,768,M,backT);
  R.forEach(y=>f.disc(6.65,y,0.68,TIN));Lf.forEach(y=>f.disc(-6.65,y,0.68,TIN));
  f.ring(0.1,6.1,1.3,'#26282c',0.22).ring(0.1,-6.1,1.3,'#26282c',0.22);
  f.disc(-5.45,-5.35,1.42,'#7f7b4f').disc(-5.45,-5.35,0.48,'#d9d6c0');
  f.line([[6.65,2.1],[2.9,2.1]],C,0.2).line([[6.65,0.1],[2.9,0.1]],C,0.2).line([[6.65,-1.9],[2.9,-1.9]],C,0.2).line([[-6.65,0.1],[-2.9,0.1]],C,0.2);
  f.line([[-2.3,4],[-2.3,6],[-0.8,7]],C,0.18).line([[2.6,5],[2.6,3.2]],C,0.18);
  f.disc(3.15,2.7,0.4,'#d4d6d8');
  [-1.905,-0.635,0.635,1.905].forEach(x=>[-1,1].forEach(q=>f.rect(x-0.33,0.15+q*2.75-0.62,x+0.33,0.15+q*2.75+0.62,TIN)));
  // обратная сторона в координатах зрителя (p, q): x = q, y = p
  const pad=(p,q)=>b.rect(p-0.68,q-1.5,p+0.68,q+1.5,TIN);
  R.forEach(y=>pad(y*-1*-1,6.9));[-2.05,0,2.05].forEach(p=>pad(p,-6.7));
  b.disc(-5.35,-5.45,1.42,'#7f7b4f').disc(-5.35,-5.45,0.48,'#d9d6c0');
  [['VCC',-4.1],['Z',-2],['B',0.1],['A',2.1],['GND',4.2]].forEach(a=>b.text(a[0],a[1],4.55,0.95,S,0,'700 '));
  b.text('SCL',-0.3,2.6,0.85,S,90).text('SDA',0.6,2.6,0.85,S,90);
  b.text('VCC',-2.1,-3.3,0.95,S,90).text('OUT',0,-3.3,0.95,S,90).text('GND',2.1,-3.3,0.95,S,90);
  b.text('XinXuanSmart',-3,-1.75,1.05,S,0,'700 ').text('IIC',3.5,-5.6,0.85,S,90);
  b.line([[3.6,-3.6],[4.3,-2.9]],S,0.14);
  b.frame(4.5,2.8,7.3,3.8,S,0.14).frame(2.1,-2,3.8,-0.5,S,0.14).frame(5,-6.1,6.1,-3,S,0.14);
  b.rect(2.5,-1.6,3.4,-0.9,TIN);b.disc(2.9,2.75,0.62,TIN);
  const g=base({w,h,t,shape:s,mask:0x0f1012,edge:0x2a2b2e,top:f,bot:b,label:'плата MT6701 17,22 × 15,08 × 1,51, чёрная, XinXuanSmart',gloss:0.5});
  soic(g,-0.05,0.15,t,1,null,'микросхема MT6701: датчик угла, SOIC-8, магнит под ней, стоит по центру платы',[1.45,1.05]);
  smd(g,3.3,5.9,0,-1,false,'r','резистор на обратной стороне');smd(g,-4.5,5.6,0,-1,true,'r','резистор на обратной стороне');
  R.forEach(y=>dome(g,6.65,y,t,1,0.4));Lf.forEach(y=>dome(g,-6.65,y,t,1,0.4));
  g.userData.pins={VCC:[6.65,-3.9,-0.3],SCL:[6.65,0.1,-0.3],SDA:[6.65,2.1,-0.3],GND:[6.65,4.1,-0.3]};
  return g;}

function gy50(){const w=24,h=23.6,t=1.6,M='#0f4fb0',C='#0a3b8c',TIN='#d3d7da',S='#f3f6fb';
  const s=rrect(w,h,[0.4,0.4,0.4,0.4]);[[1,1],[-1,1],[-1,-1],[1,-1]].forEach(q=>hole(s,q[0]*9,q[1]*9,3.4));
  const Lc=[3.55,1.01,-1.53,-4.07],xl=-9.8,xr=9.8;Lc.forEach(y=>{hole(s,xl,y,1);hole(s,xr,y,1);});
  const f=sheet(w,h,1024,M,front),b=sheet(w,h,1024,M,backM);
  [f,b].forEach(d=>Lc.forEach(y=>{d.disc(xl,y,0.85,TIN);d.disc(xr,y,0.85,TIN);}));
  f.line([[-9.8,3.55],[-7.8,2.4],[-5.2,2.4]],C,0.22).line([[-9.8,1.01],[-2,1.01]],C,0.22).line([[-9.8,-1.53],[-7.6,0.2],[-2,0.2]],C,0.22).line([[-9.8,-4.07],[-7.5,-0.6],[-2,-0.6]],C,0.22);
  f.line([[-0.3,6.6],[1,5.1],[4.2,5.1],[5.5,3]],C,0.22).line([[7.25,6.6],[8.2,4],[9.8,3.55]],C,0.22).line([[1.6,2.2],[1.6,3.4],[4,3.4],[4.8,2.2]],C,0.22);
  f.line([[3,-1.5],[4,-3.6],[3.5,-5.5]],C,0.22).line([[6.9,-1],[8,-0.6],[9.8,1.01]],C,0.22).line([[6.9,-3.4],[8,-3],[9.8,-1.53]],C,0.22).line([[5.3,-3.4],[7.6,-4.2],[9.8,-4.07]],C,0.22);
  [['SDO',3.55],['CS',1.01],['DR',-1.53],['INT',-4.07]].forEach(a=>f.text(a[0],-11.1,a[1],1.1,S,-90,'700 '));
  [['VCC',3.55],['SCL',1.01],['SDA',-1.53],['GND',-4.07]].forEach(a=>f.text(a[0],11.2,a[1],1.05,S,-90,'700 '));
  f.text('L3G4200D°',0,-10.1,2.2,S,0,'700 ');
  [['C2',-0.3,6.2],['C5',7.1,6.2],['R1',-5.6,1.4],['R2',-4,1.4],['R5',5.4,3.3],['R7',7.3,3.3],['R4',5.2,-4.3],['R6',6.9,-4.3],['R3',-1,-7.3],['C9',0.75,-7.3],['C4',2.5,-7.3]].forEach(a=>f.text(a[0],a[1],a[2],0.95,S,0,'700 '));
  f.line([[-3.6,5.4],[-1.8,5.4]],S,0.14).line([[2.5,6.6],[4.2,6.6]],S,0.14);
  const ax=-5.45,ay=-4.6;f.ring(ax,ay,0.75,S,0.16).line([[ax-0.5,ay-0.5],[ax+0.5,ay+0.5]],S,0.12).line([[ax-0.5,ay+0.5],[ax+0.5,ay-0.5]],S,0.12);
  f.line([[ax+0.75,ay],[ax+2.8,ay]],S,0.16).line([[ax+2.3,ay+0.4],[ax+2.8,ay],[ax+2.3,ay-0.4]],S,0.14).text('Y',ax+2.4,ay+1,0.9,S,0);
  f.line([[ax,ay-0.75],[ax,ay-2.6]],S,0.16).line([[ax-0.4,ay-2.1],[ax,ay-2.6],[ax+0.4,ay-2.1]],S,0.14).text('X',ax+1.2,ay-2.4,0.9,S,0).text('Z',ax-0.5,ay+2,0.9,S,0);
  [[-1.9],[0.9]].forEach(()=>{});
  const g=base({w,h,t,shape:s,mask:0x0f4fb0,edge:0xb9b48a,top:f,bot:b,label:'гироскоп GY-50, плата 24 × 23,6: нарисована по картинке продавца'});
  const m=new T.Group();m.position.set(0.3,-0.15,t);
  m.add(bx(0,0,0.55,4,4,1.1,pkg,'L3G4200D: трёхосевой гироскоп, корпус LGA-16 4 × 4 мм'));
  const pl=mesh(new T.PlaneGeometry(3.7,3.7),labelTop(['L3G','4200D'],3.7,3.7),'L3G4200D: трёхосевой гироскоп, корпус LGA-16 4 × 4 мм');pl.position.z=1.104;m.add(pl);
  m.add(cy(1.4,1.4,1.11,0.22,0.22,0.01,std(0x34363b,{roughness:0.8}),'',12));
  [-1.5,-0.5,0.5,1.5].forEach(p=>{m.add(bx(p,2.08,0.06,0.3,0.25,0.12,tin));m.add(bx(p,-2.08,0.06,0.3,0.25,0.12,tin));m.add(bx(2.08,p,0.06,0.25,0.3,0.12,tin));m.add(bx(-2.08,p,0.06,0.25,0.3,0.12,tin));});g.add(m);
  // тантал
  const ta=new T.Group();ta.position.set(-2.75,8.5,t);ta.add(bx(0,0.2,0.95,2.6,3,1.9,std(0xe2a02c,{roughness:0.4}),'танталовый конденсатор, жёлтый корпус'));ta.add(bx(0,1.55,0.96,2.6,0.34,1.92,std(0x8d5a19,{roughness:0.4}),'танталовый конденсатор: полоса плюса'));[-1,1].forEach(q=>ta.add(bx(0,q*1.75,0.3,2,0.6,0.6,tin)));g.add(ta);
  // стабилизатор
  const rg=new T.Group();rg.position.set(3.3,8.8,t);rg.add(bx(0,0,0.55,1.7,3,1.1,pkg,'стабилизатор 3,3 В, корпус SOT-23-5'));[[-1.35,0.95],[-1.35,-0.95],[1.35,0.95],[1.35,0],[1.35,-0.95]].forEach(p=>rg.add(bx(p[0],p[1],0.12,1.2,0.42,0.24,tin)));g.add(rg);
  [[-0.3,8.3,'c','конденсатор C2'],[7.25,8.3,'cb','конденсатор C5'],[-5.6,3.4,'r','резистор R1'],[-4,3.4,'r','резистор R2'],[5.4,1.5,'r','резистор R5'],[7.25,1.5,'r','резистор R7'],[5.2,-2.3,'r','резистор R4'],[6.9,-2.3,'r','резистор R6'],[-1,-5.45,'r','резистор R3'],[0.75,-5.45,'c','конденсатор C9'],[2.5,-5.45,'c','конденсатор C4']].forEach(p=>smd(g,p[0],p[1],t,1,true,p[2],p[3]));
  ['VCC','SCL','SDA','GND'].forEach((n,i)=>{dome(g,xr,Lc[i],t,1,0.5,'контакт '+n+': провод припаять');});
  g.userData.pins={VCC:[xr,Lc[0],2.1],SCL:[xr,Lc[1],2.1],SDA:[xr,Lc[2],2.1],GND:[xr,Lc[3],2.1],SDO:[xl,Lc[0],2.1],CS:[xl,Lc[1],2.1]};
  return g;}

function bno08x(){const w=25.65,h=15.55,t=1.6,M='#57207a',C='#6a2c92',S='#e9e4f0',GOLD='#c8a14a',TIN='#c9cdd0';
  const s=rrect(w,h,[0.5,0.5,0.5,0.5]);const hx=10.35,hy=5.1;[-1,1].forEach(q=>hole(s,q*hx,hy,3.1));
  const names=['VCC','GND','SCL','SDA','ADO','CS','INT','RST','PS1','PS0'],py=-6.5,pxs=names.map((n,i)=>-11.43+i*2.54);pxs.forEach(x=>hole(s,x,py,0.95));
  hole(s,7.41,1.79,0.7);
  const f=sheet(w,h,1024,M,front),b=sheet(w,h,1024,M,backM);
  const hatch=(d,x0,y0,x1,y1)=>{d.g.save();d.g.beginPath();d.g.rect(x0,y0,x1-x0,y1-y0);d.g.clip();for(let k=-40;k<40;k+=0.85)d.line([[k,y0-1],[k+(y1-y0+2),y1+1]],C,0.16);d.g.restore();};
  hatch(f,-12.8,-7.7,12.8,-3.2);hatch(b,-12.8,-1,-4,7.7);
  [f,b].forEach((d,i)=>{const sx=i?-1:1;[-1,1].forEach(q=>{d.disc(sx*q*hx,hy,2.05,GOLD);d.disc(sx*q*hx,hy,1.55,'#2a0f3a');});
    pxs.forEach(x=>d.disc(sx*x,py,0.82,TIN));d.disc(sx*7.41,1.79,0.78,GOLD);d.disc(sx*7.41,1.79,0.36,'#2a0f3a');
    d.disc(-12.2*sx,7.05,0.32,TIN);d.disc(12.2*sx,6.9,0.32,TIN);});
  f.line([[-7.4,0.6],[-7.4,2.2],[-3.6,3.4]],C,0.2).line([[-5.6,0.6],[-5.6,1.8],[-2.9,2.2]],C,0.2).line([[3.6,0.6],[3.6,1.6],[2.7,2.6]],C,0.2).line([[5.5,0.6],[5.5,2],[2.7,3.6]],C,0.2);
  f.text('GY-BNO08X',-0.1,6.72,1.25,S,0,'700 ');f.text('←BOOT',7.6,4.6,0.95,S,90,'700 ');
  names.forEach((n,i)=>f.text(n,pxs[i]+0.15,-3.9,1.05,S,90,'700 '));
  [[-0.11,3.42]].forEach(p=>{for(let k=-2.4;k<=2.4;k+=0.5){f.rect(p[0]+k-0.1,p[1]+1.96,p[0]+k+0.1,p[1]+2.28,TIN);f.rect(p[0]+k-0.1,p[1]-2.28,p[0]+k+0.1,p[1]-1.96,TIN);}for(let k=-1.5;k<=1.5;k+=0.5){f.rect(p[0]-2.92,p[1]+k-0.1,p[0]-2.6,p[1]+k+0.1,TIN);f.rect(p[0]+2.6,p[1]+k-0.1,p[0]+2.92,p[1]+k+0.1,TIN);}});
  f.disc(3.1,1.4,0.42,TIN);
  // обратная сторона: u = −x
  [['VCC_3V3',-1.7],['GND',-3.4],['SCL/SCK/RX',-0.7],['SDA/MISO/TX',-0.1],['ADDR/MOSI',-0.8],['CS',-3.9],['INT',-3.6],['RST',-3.6],['PS1',-3.2],['PS0',-3.2]].forEach((a,i)=>b.text(a[0],-pxs[i],a[1],1.02,S,90,'700 '));
  [[8.89],[11.43]].forEach(a=>{const u=-a[0];b.rect(u-0.75,-0.75,u-0.08,0.75,GOLD);b.rect(u+0.08,-0.75,u+0.75,0.75,GOLD);b.frame(u-1,-1,u+1,1,S,0.1);});
  const ax=-4.3,ay=1.3;b.ring(ax,ay,0.7,S,0.14).line([[ax-0.5,ay-0.5],[ax+0.5,ay+0.5]],S,0.1).line([[ax-0.5,ay+0.5],[ax+0.5,ay-0.5]],S,0.1);
  b.line([[ax+0.7,ay],[ax+2.8,ay]],S,0.14).line([[ax+2.3,ay+0.4],[ax+2.8,ay],[ax+2.3,ay-0.4]],S,0.12).text('X',ax+3.5,ay,0.95,S,0,'700 ');
  b.line([[ax,ay-0.7],[ax,ay-2.8]],S,0.14).line([[ax-0.4,ay-2.3],[ax,ay-2.8],[ax+0.4,ay-2.3]],S,0.12).text('Y',ax+0.9,ay-2.9,0.95,S,0,'700 ').text('Z',ax-1.5,ay+0.2,0.95,S,0,'700 ');
  b.rect(-3.8,3.2,-0.7,5.6,'#1b0b26');
  const g=base({w,h,t,shape:s,mask:0x57207a,edge:0xb9b48a,top:f,bot:b,label:'GY-BNO08X (BNO085), 25,65 × 15,55 × 1,6: крен, дифферент, курс'});
  const ch=new T.Group();ch.position.set(-0.11,3.42,t);ch.add(bx(0,0,0.55,5.2,3.8,1.1,pkg,'BNO085: датчик в корпусе LGA 5,2 × 3,8 мм'));
  ch.add(cy(-2.2,-1.5,1.108,0.2,0.2,0.01,std(0x34363b,{roughness:0.8}),'',10));g.add(ch);
  g.add(bx(-0.11-1.6,-1.31-0.6,t,-0.11+1.6,-1.31+0.6,t+0.9,std(0x3a3a33,{roughness:0.5}),'кварц 32,768 кГц'));
  [-1,1].forEach(q=>g.add(bx(-0.11+q*1.75-0.2,-1.31-0.55,t,-0.11+q*1.75+0.2,-1.31+0.55,t+0.5,tin)));
  [[-10.94,-0.55,'c','конденсатор'],[-9.21,-0.55,'r','резистор'],[-7.4,-0.55,'r','резистор'],[-5.61,-0.55,'r','резистор'],[-3.87,-0.55,'c','конденсатор'],[3.64,-0.55,'c','конденсатор'],[5.51,-0.55,'c','конденсатор'],[7.37,-0.55,'r','резистор'],[9.24,-0.55,'r','резистор'],[11.06,-0.55,'r','резистор'],[-5.29,4.3,'r','резистор'],[5.2,3.98,'c','конденсатор']].forEach(p=>smd(g,p[0],p[1],t,1,true,p[2],p[3]));
  hdr(g,pxs,py,0,-1,5.5,'гребёнка 10 контактов вниз: штыри укорочены, провода припаяны');
  g.userData.pins={};names.forEach((n,i)=>g.userData.pins[n]=[pxs[i],py,-5.5]);
  return g;}
function esp32s3(){const w=57,h=27.9,t=1.7,M='#17171a',S='#e6e7e8',TIN='#c9cdd0';
  const s=rrect(w,h,[0.7,0.7,0.7,0.7]);const px=[];for(let i=0;i<22;i++)px.push(-26.67+i*2.54);
  [-12.7,12.7].forEach(y=>px.forEach(x=>hole(s,x,y,0.95)));
  const f=sheet(w,h,1280,M,front),b=sheet(w,h,1280,M,backM);
  [f,b].forEach(d=>[-12.7,12.7].forEach(y=>px.forEach(x=>d.disc(x,y,0.82,TIN))));
  const J3=['GND','TX','RX','1','2','42','41','40','39','38','37','36','35','0','45','48','47','21','20','19','GND','GND'],J1=['3V3','3V3','RST','4','5','6','7','15','16','17','18','8','3','46','9','10','11','12','13','14','IN-OUT','GND'];
  J3.forEach((n,i)=>f.text(n,px[i],10.7,1.05,S,0,'600 '));J1.forEach((n,i)=>f.text(n,px[i],-10.8,n==='IN-OUT'?0.72:1.05,S,0,'600 '));
  f.text('RST',-4.9,8.7,1.5,S,0,'600 ');f.text('BOOT',0.3,8.7,1.5,S,0,'600 ');
  for(let k=0;k<15;k++){const x=-27.6+k*1.27;f.rect(x-0.42,8.1,x+0.42,9.1,TIN);f.rect(x-0.42,-10.0,x+0.42,-9,TIN);}
  for(let k=0;k<10;k++){const y=6.7-k*1.27;f.rect(-9.8,y-0.42,-8.8,y+0.42,TIN);}
  [[8.6,8.3],[8.6,5.5],[8.6,2.9]].forEach(p=>f.frame(p[0]-1.6,p[1]-0.75,p[0]+1.6,p[1]+0.75,S,0.12));
  f.frame(-6.1,-8.1,-3.6,-2.2,S,0.12).frame(4.1,-8,6.6,-2.2,S,0.12);
  const g=base({w,h,t,shape:s,mask:0x17171a,edge:0x2a2b2e,top:f,bot:b,label:'ESP32-S3 N16R8, плата 57 × 27,9 × 1,7: главный контроллер; по проекту — поправка на качку, расчёт истинного ветра и заходов, экран и NMEA; штыри впаяны в плату связи',gloss:0.5});
  const sil=std(0xb5b3a6,{metalness:0.75,roughness:0.42});
  g.add(bx(-22.4,-0.47,t+0.4,25.6,18,0.8,std(0x151516,{roughness:0.6}),'модуль ESP32-S3-WROOM-1 N16R8'));
  g.add(bx(-19.2,-0.47,t+2.05,18.4,16.2,2.5,sil,'металлическая крышка модуля: под ней процессор и память 16 МБ + 8 МБ'));
  g.add(cy(-11.9,-6.3,t+3.31,0.45,0.45,0.02,std(0x18181a),'',14));
  g.add(cy(-30.6,2.5,t+0.82,0.32,0.32,0.02,std(0xd9d9d9),'',10));g.add(cy(-30.6,-0.5,t+0.82,0.32,0.32,0.02,std(0xd9d9d9),'',10));
  const btn=(x,y,l)=>{g.add(bx(x,y,t+0.8,3.3,4.7,1.6,std(0xcfd2d6,{metalness:0.6,roughness:0.4}),l));g.add(cy(x,y,t+1.75,0.95,0.95,0.3,std(0x18181a),l,18));};
  btn(-4.75,4.86,'кнопка RST');btn(0.47,4.86,'кнопка BOOT');
  g.add(bx(-4.87,-5.14,t+0.75,2.4,5.2,1.5,std(0xb08b5c),'конденсатор'));g.add(bx(5.36,-4.85,t+0.65,2.2,5,1.3,std(0x3a3a3c),'конденсатор'));
  g.add(bx(0.25,-5,t+0.8,6.5,3.6,1.6,pkg,'стабилизатор 3,3 В, SOT-223'));g.add(bx(0.25,-2.25,t+0.1,3.3,1.5,0.2,tin));[-2.25,0.25,2.75].forEach(x=>g.add(bx(x,-7.9,t+0.1,0.9,1.9,0.2,tin)));
  g.add(bx(10.5,-4.86,t+0.8,5,5,1.6,std(0xe9e8df,{roughness:0.35}),'цветной светодиод: сидит на IO38 или IO48'));g.add(cy(10.5,-4.86,t+1.61,1.5,1.5,0.02,std(0xc9c7ba),'',18));
  [[8.6,8.3],[8.6,5.5],[8.6,2.9]].forEach((p,i)=>{g.add(bx(p[0],p[1],t+0.3,2.2,1,0.6,std(0xf0ecdc,{roughness:0.3}),'светодиод питания '+(i+1)));});
  g.add(bx(15.4,7,t+0.5,4.2,4.2,1,pkg,'мост USB — UART'));[-2.4,-5,-7.8].forEach(y=>g.add(bx(15.9,y,t+0.45,3,1.7,0.9,pkg,'защита линий USB')));
  [[6.8,'USB-C левый'],[-5.85,'USB-C правый']].forEach(u=>{g.add(bx(25.4,u[0],t+1.65,8.6,8.8,3.3,std(0xc4c6c8,{metalness:0.85,roughness:0.3}),u[1]+': питание и прошивка'));});
  px.forEach(x=>[-12.7,12.7].forEach(y=>{g.add(bx(x,y,-1.25,2.5,2.5,2.5,std(0xe2b21d,{roughness:0.5}),'жёлтая колодка штырей'));g.add(bx(x,y,-3.55,0.64,0.64,7.1,gold,'штырь: впаян в плату связи, снизу к нему припаян провод'));dome(g,x,y,t,1,0.5,'пайка');}));
  return g;}
function an181(){const w=18.25,h=18,t=0.8,M='#121317',S='#e8e9ea',G='#c8a14a',INK='#1a1a1c';const s=rrect(w,h,[0.5,0.5,0.5,0.5]);
  const backP=(g,k,cx,cy2)=>g.setTransform(0,k,-k,0,cx,cy2);   // как на фото: разъём внизу; (вправо, вверх) → x = −вверх, y = −вправо
  const f=sheet(w,h,256,M,front),b=sheet(w,h,768,M,backP);
  const oval=(x,y)=>{b.g.fillStyle=G;b.g.beginPath();b.g.ellipse(x,y,0.55,0.8,0,0,7);b.g.fill();};
  [['T',-7.9],['R',-6.2],['P',-4.5]].forEach(a=>{b.text(a[0],a[1],-3.7,1.05,S,0,'700 ');oval(a[1],-5.1);});
  [['G',-7.9],['V',-4.5]].forEach(a=>{b.text(a[0],a[1],-6.7,1.05,S,0,'700 ');oval(a[1],-8.2);});
  b.frame(3.9,-4.2,9,-2.9,S,0.1);['G','T','R','V'].forEach((n,i)=>b.text(n,4.5+i*1.3,-3.55,0.95,S,0,'700 '));
  [['Pwr',5.6],['PPS',8.2]].forEach(a=>{b.rect(a[1]-1.2,-8.2,a[1]+1.2,-7,S);b.text(a[0],a[1],-7.6,0.85,M,0,'700 ');});
  const g=base({w,h,t,shape:s,mask:0x121317,edge:0x2a2b2e,top:f,bot:b,label:'GPS QUESCAN AN181 (u-blox M10050), 18 × 18,25 × 6,78 мм: скорость и курс 10 раз в секунду'});
  g.add(bx(-3.1,0,-0.7,11.8,17.7,1.4,std(0xb8bbbe,{metalness:0.75,roughness:0.35}),'металлический экран приёмника под наклейкой'));
  const l=sheet(11.2,16.6,768,'#f1efe6',backP);
  l.text('QUESCAN',-0.2,3.7,1.9,INK,0,'italic 800 ');l.text('AN181',-2.9,0.3,2.1,INK,0,'800 ');l.text('UB-M10050',-3.1,-1.8,1.15,INK,0,'700 ');l.text('GND  TX  RX  VCC',-1.4,-3.6,1.05,INK,0,'700 ');
  const qx=2.3,qy=-2.1,c=0.3;for(let i=0;i<13;i++)for(let j=0;j<13;j++){const fnd=(a,b)=>a>=0&&a<4&&b>=0&&b<4;const inF=fnd(i,j)||fnd(i-9,j)||fnd(i,j-9);const on=inF?(Math.max(Math.abs(((i>8?i-9:i))-1.5),Math.abs(((j>8?j-9:j))-1.5))>1||Math.max(Math.abs(((i>8?i-9:i))-1.5),Math.abs(((j>8?j-9:j))-1.5))<0.8):((i*7+j*5+i*j)%3===0);if(on)l.rect(qx+i*c,qy+j*c,qx+(i+1)*c,qy+(j+1)*c,INK);}
  const lm=mesh(new T.ShapeGeometry(rrect(11.2,16.6,[0.4,0.4,0.4,0.4]),8),std(0xffffff,{map:tex(l.c,11.2,16.6),roughness:0.6,side:T.DoubleSide}),'наклейка модуля');lm.position.set(-3.1,0,-1.406);g.add(lm);
  g.add(bx(-0.125,0,t+1.6,18,18,3.2,std(0x8b5233,{roughness:0.6}),'керамическая антенна 18 × 18 мм: смотрит вверх, на небо'));
  const p=sheet(18,18,512,'#8b5233',front),e=7.85,ch=1.5;p.g.fillStyle='#e9e6dc';p.g.beginPath();[[-e+ch,e],[e,e],[e,-e+ch],[e-ch,-e],[-e,-e],[-e,e-ch]].forEach((q,i)=>i?p.g.lineTo(q[0],q[1]):p.g.moveTo(q[0],q[1]));p.g.closePath();p.g.fill();p.disc(-1.1,-1.1,1.7,'#b4b8bb').disc(-1.1,-1.1,1.0,'#dfe2e4');
  const pm=mesh(new T.ShapeGeometry(rrect(18,18,[0.7,0.7,0.7,0.7]),8),std(0xffffff,{map:tex(p.c,18,18),roughness:0.5,side:T.DoubleSide}),'керамическая антенна 18 × 18 мм: смотрит вверх, на небо');pm.position.set(-0.125,0,t+3.206);g.add(pm);
  dome(g,-1.225,-1.1,t+3.2,1,0.6);
  g.add(bx(6.05,0,-1.39,5.9,6.1,2.78,std(0xece7d6,{roughness:0.55}),'штатный разъём модуля: 4 контакта с шагом 1 мм, GND, TX, RX, VCC'));
  // На стенде вилка не вставлена: пять отдельных проводов припаяны к G, V, T, R, P.
  led(g,6.2,-5.6,0,-1,false,'светодиод питания Pwr');led(g,6.2,-8.2,0,-1,false,'светодиод PPS: мигает, когда GPS поймал спутники');
  g.userData.pins={G:[8.2,7.9,0],V:[8.2,4.5,0],T:[5.1,7.9,0],R:[5.1,6.2,0],P:[5.1,4.5,0]};
  return g;}
function esp32c3(){const w=17.81,h=22.66,t=1.06,M='#101114',S='#e9eaec',GOLD='#c8a14a',INK='#111';const s=rrect(w,h,[0.6,0.6,0.6,0.6]);
  const Y=[0,1,2,3,4,5,6,7].map(i=>9.96-i*2.54);Y.forEach(y=>[-7.62,7.62].forEach(x=>hole(s,x,y,0.9)));[-4.2,4.2].forEach(x=>[10.3,6.2].forEach(y=>hole(s,x,y,0.7)));
  const f=sheet(w,h,1024,M,front),b=sheet(w,h,1024,M,backM);
  const pad=(d,x,y)=>{d.g.fillStyle=GOLD;d.g.beginPath();d.g.ellipse(x,y,1.25,0.85,0,0,7);d.g.fill();};
  Y.forEach(y=>[-1,1].forEach(q=>{pad(f,q*8,y);pad(b,q*8,y);f.disc(q*7.62,y,0.42,'#3a2f18');b.disc(q*7.62,y,0.42,'#3a2f18');}));
  [['5V',5.9,10.2],['G',6.2,7.7],['3.3',5.6,4.8],['PW',-5.4,5],['21',-6.4,-9.9],['0',6.6,-9.9],['8',5,-0.2]].forEach(a=>f.text(a[0],a[1],a[2],1.1,S,0,'700 '));f.text('BOOT',-5.4,2.4,1,S,90,'700 ');f.text('RST.',5.8,2.4,1,S,90,'700 ');
  ['5V','G','3.3','4','3','2','1','0'].forEach((n,i)=>b.text(n,-5.3,Y[i],1.15,S,0,'700 '));['5','6','7','8','9','10','20','21'].forEach((n,i)=>b.text(n,5.3,Y[i],1.15,S,0,'700 '));
  [['TENSTAR',2.3],['ROBOT',-0.2],['ESP32-C3',-2.9],['Super Mini',-5.5]].forEach(a=>{b.rect(-4.75,a[1]-1.15,4.75,a[1]+1.15,S);b.text(a[0],0,a[1],1.45,INK,0,'700 ');});
  [[-4.2,10.3],[4.2,10.3],[-4.2,6.2],[4.2,6.2]].forEach(p=>{b.g.fillStyle=GOLD;b.g.beginPath();b.g.ellipse(p[0],p[1],0.65,1.15,0,0,7);b.g.fill();});
  const g=base({w,h,t,shape:s,mask:0x101114,edge:0x24252a,top:f,bot:b,label:'ESP32-C3 SuperMini, 17,81 × 22,66 × 1,06 мм, с выносом USB 24,1 мм: контроллер на топе мачты'});
  const dark=std(0x17181b,{roughness:0.5}),shell=std(0xbfc2c5,{metalness:0.75,roughness:0.3});
  const us=mesh(new T.ExtrudeGeometry(rrect(8.5,3.2,[1.55,1.55,1.55,1.55]),{depth:7.37,bevelEnabled:false,curveSegments:12}),shell,'разъём USB-C: для прошивки');us.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(1,0,0),new T.Vector3(0,0,1),new T.Vector3(0,-1,0)));us.position.set(0,12.77,t+1.6);g.add(us);g.add(bx(0,12.78,t+1.6,7.7,0.02,2.4,std(0x0c0d10)));g.add(bx(0,12.79,t+1.6,6.2,0.02,0.65,std(0x2a2c30)));
  [[-2.8,3.2,'кнопка BOOT'],[2.7,3.2,'кнопка RST']].forEach(a=>{g.add(bx(a[0],a[1],t+0.5,3.2,2.8,1,std(0x8f9296,{metalness:0.5,roughness:0.4}),a[2]));const p=mesh(new T.CylinderGeometry(0.7,0.7,0.5,14),dark,a[2]);p.rotation.x=Math.PI/2;p.position.set(a[0],a[1],t+1.2);g.add(p);[-1,1].forEach(q=>g.add(bx(a[0],a[1]+q*1.65,t+0.15,1.8,0.5,0.3,tin)));});
  const q=new T.Group();q.position.set(1.4,-2.7,t);q.rotation.z=Math.PI/4;q.add(bx(0,0,0.4,5,5,0.8,dark,'микросхема ESP32-C3'));[-1,1].forEach(a=>{for(let i=0;i<8;i++){q.add(bx(-2.1+i*0.6,a*2.6,0.1,0.25,0.4,0.18,tin));q.add(bx(a*2.6,-2.1+i*0.6,0.1,0.4,0.25,0.18,tin));}});g.add(q);
  g.add(bx(-4.1,-6.1,t+0.4,3.2,2.5,0.8,std(0xc9c0a4,{metalness:0.5,roughness:0.4}),'кварц 40 МГц'));g.add(bx(-4.9,-1.1,t+0.5,1.6,2.9,1,dark,'стабилизатор 3,3 В'));
  g.add(bx(0.1,-9.7,t+0.5,6.8,2.3,1,std(0xc8202a,{roughness:0.5}),'керамическая антенна Wi-Fi'));[-1,1].forEach(a=>g.add(bx(0.1+a*3.5,-9.7,t+0.5,0.6,2.32,1.02,tin)));const al=sheet(4.5,2.2,256,'#c8202a',front);al.text('C3',0,0,1.5,'#f2f2f2',0,'800 ');const am=mesh(new T.PlaneGeometry(4.5,2.2),std(0xffffff,{map:new T.CanvasTexture(al.c),roughness:0.5}),'керамическая антенна Wi-Fi');am.position.set(0.1,-9.7,t+1.006);g.add(am);
  [[-3.5,-3.2,false],[-2.9,-4.3,true],[3.6,-6.8,false],[5.6,-5.4,true],[-5.5,-4.2,true],[-1.4,0.8,false],[1.8,0.9,false],[5.1,5.8,false],[-5.2,8.6,true]].forEach((a,i)=>smd(g,a[0],a[1],t,1,a[2],i%2?'c':'r',i%2?'конденсатор':'резистор'));led(g,5,0.9,t,1,false,'светодиод питания');
  return g;}
return {as5600,mt6701,gy50,bno08x,esp32s3,an181,esp32c3};
})();
