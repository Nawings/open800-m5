'use strict';
(() => {
const $=id=>document.getElementById(id);
const {lon,lat,sx,sy,bounds,ways,nodes}=window.district;
const map=$('map'),ctx=map.getContext('2d'),base=document.createElement('canvas'),paper=base.getContext('2d');
const samples=window.samples.map(([ms,n,e,view,signal,used,cno,hdop,pps],i)=>{
  const fix=n!==null && e!==null;
  return {ms,t:i+1,lat:fix?n/1e7:null,lon:fix?e/1e7:null,
    x:fix?(e/1e7-lon)*sx:null,y:fix?(n/1e7-lat)*sy:null,
    fix,view,signal,used,cno,hdop,pps,kind:fix?'weak':'missing'};
});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const median=arr=>[...arr].sort((a,b)=>a-b)[Math.floor(arr.length/2)];
const exp=window.experiment;
const still=samples.slice(...(exp?.still||[179,270])),center={x:median(still.map(r=>r.x)),y:median(still.map(r=>r.y))};
const fmt=(n,d=1)=>n.toFixed(d).replace('.',',');
const mmss=n=>(exp?.weak?String(Math.floor(n/3600)).padStart(2,'0')+':':'')+String(Math.floor(n/60)%60).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
function sequences(items,match){
  const found=[];let seq;
  for(const r of items){
    if(!match(r)){seq=null;continue}
    if(!seq){seq=[];found.push(seq)}
    seq.push(r);
  }
  return found;
}
for(const [i,r] of samples.entries()){
  const prev=samples[i-1];
  r.step=r.fix&&prev?.fix&&r.ms-prev.ms<1500?dist(r,prev):null;
  r.offset=r.fix?dist(r,center):null;
}
const stable=sequences(samples,r=>r.fix&&r.pps&&r.used>=10&&r.hdop!=null&&r.hdop<=2&&r.cno>=35&&r.step!=null&&r.step<=3)
  .sort((a,b)=>b.length-a.length)[0];
stable?.forEach(r=>r.kind='stable');
if(exp){
  if(!exp.weak)for(const r of samples)if(r.step>5&&r.cno!=null&&r.cno<30)r.kind='outlier';
}else for(const seq of sequences(samples,r=>r.fix)){
  if(seq.length>=3&&seq.slice(1).every(r=>r.step>15))seq.forEach(r=>r.kind='outlier');
}
const color={stable:'#00786e',weak:'#b26311',outlier:'#c03048',missing:'#cfdae0'};
const state={stable:'Устойчивый участок',weak:'Нестабильная позиция',outlier:'Вероятный выброс',missing:'Нет координат'};
const modes=exp?.modes||{
 yard:{lo:1,hi:364,at:278,title:'Крупный план двора.',text:'Первые 114 секунд координат не было. Шесть далёких выбросов видны в режиме «Весь тест». Выберите «Движение», чтобы рассмотреть отдельные точки.',action:'Рассмотреть движение',target:'move'},
 move:{lo:270,hi:284,at:278,title:'14 секунд, 15 точек.',text:'Позиция сдвинулась на 9,8 м по прямой. Сумма отрезков — 13,3 м, в неё входит и дрожание координат. Одна отметка — одна секунда, а не физический шаг.',action:'Посмотреть разброс',target:'spread'},
 spread:{lo:180,hi:270,at:225,title:'Разброс за полторы минуты.',text:'Крест в центре — медиана 91 позиции. Самая дальняя из них в 2,6 м. Это разброс показаний, а не доказанная точность относительно земли.',action:'Показать весь тест',target:'all'},
 all:{lo:1,hi:364,at:349,title:'Все шесть отрезков.',text:'Переходы без позиции не соединены. Последние шесть точек удалились на 208–344 м от центра разброса. Красные кресты не следует считать пройденным маршрутом.',action:'Приблизить двор',target:'yard'}
};
let mode='yard',cfg=modes.yard,rows=samples,selected=samples[cfg.at-1],w=0,h=0,dpr=1,cx=0,cy=0,scale=1,minScale=.1;
let running=false,timer=null,drag=null,hover=null;
const maxScale=240, X=x=>w/2+(x-cx)*scale, Y=y=>h/2-(y-cy)*scale;
const inView=(r,pad=0)=>r.fix&&X(r.x)>=pad&&X(r.x)<=w-pad&&Y(r.y)>=pad&&Y(r.y)<=h-pad;
const feature=([type,title,p])=>{
  const xs=p.map(a=>a[0]),ys=p.map(a=>a[1]);
  return {type,title,p,left:Math.min(...xs),right:Math.max(...xs),top:Math.max(...ys),bottom:Math.min(...ys)};
};
const shapes=ways.map(feature);
const roads={main:11,street:7,drive:4,aisle:3,path:1.55,stairs:1.8};
const fills={yard:'#e7e8e2',parking:'#dce3e6',wood:'#c9dfce',green:'#d7e8d0',building:'#ced8df'};
function line(c,x1,y1,x2,y2,stroke,width=1,dash=[]){
 c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=stroke;c.lineWidth=width;c.setLineDash(dash);c.stroke();c.setLineDash([]);
}
function circle(c,x,y,rad,fill,stroke,width=1){
 c.beginPath();c.arc(x,y,rad,0,Math.PI*2);
 if(fill){c.fillStyle=fill;c.fill()}
 if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
}
function box(c,x,y,width,height,r,fill){
 c.beginPath();c.roundRect(x,y,width,height,r);c.fillStyle=fill;c.fill();
}
function text(c,s,x,y,ink,size=12,bold=600,align='center',halo=null){
 c.font=bold+' '+size+'px "Segoe UI",sans-serif';c.textAlign=align;c.textBaseline='middle';
 if(halo){c.lineWidth=3.5;c.strokeStyle=halo;c.strokeText(s,x,y)}
 c.fillStyle=ink;c.fillText(s,x,y);
}
function tile(s){
 paper.beginPath();
 for(const [x,y] of s.p)paper.lineTo(X(x),Y(y));
}
function drawLayer(){
 const c=paper;
 c.fillStyle='#e3ecec';c.fillRect(0,0,w,h);
 c.save();c.lineJoin='round';c.lineCap='round';
 c.beginPath();c.rect(X(bounds[0]),Y(bounds[3]),(bounds[2]-bounds[0])*scale,(bounds[3]-bounds[1])*scale);c.clip();
 c.fillStyle='#f2f1e9';c.fillRect(0,0,w,h);
 const visible=shapes.filter(s=>X(s.right)>=-5&&X(s.left)<=w+5&&Y(s.top)<=h+5&&Y(s.bottom)>=-5);
 for(const type of ['yard','green','wood','parking']){
   for(const s of visible)if(s.type===type){tile(s);c.fillStyle=fills[type];c.fill()}
 }
 for(const s of visible)if(s.type==='rail'){
   tile(s);c.lineWidth=3;c.strokeStyle='#a5afb3';c.stroke();c.setLineDash([6,5]);c.strokeStyle='#ebece9';c.lineWidth=1.6;c.stroke();c.setLineDash([]);
 }
 for(const edge of [true,false]){
   for(const s of visible)if(s.type in roads){
     tile(s);
     const small=['stairs','path'].includes(s.type);
     c.strokeStyle=edge?'#d1d2c8':s.type==='main'?'#ffedc5':small?'#fffaf1':'#fff';
     c.lineWidth=Math.max(small?1.1:2.2,roads[s.type]*scale)+(edge?1.8:0);c.stroke();
     if(!edge&&small){c.strokeStyle='#b9b6a8';c.lineWidth=1;c.setLineDash([2,4]);c.stroke();c.setLineDash([])}
   }
 }
 for(const type of ['building','part','fence','wall']){
   for(const s of visible)if(s.type===type){
     tile(s);
     if(type==='building'){
       c.closePath();c.fillStyle=fills.building;
       if(scale>1){c.shadowColor='#22405829';c.shadowOffsetY=2*dpr;c.shadowOffsetX=1*dpr}
       c.fill();c.shadowColor='transparent';c.shadowOffsetY=c.shadowOffsetX=0;
       c.strokeStyle='#a8b7c0';c.lineWidth=1.1;
     }else{
       c.strokeStyle=type==='part'?'#b3c2ca':'#8c9798';c.lineWidth=type==='wall'?1.7:1;
       if(type==='fence')c.setLineDash([3,3]);
     }
     c.stroke();c.setLineDash([]);
   }
 }
 if(scale>=1.15){
   for(const [type,x,y] of nodes){
     const u=X(x),v=Y(y);if(u<-4||u>w+4||v<-4||v>h+4)continue;
     if(type==='entry'){circle(c,u,v,3,'#526e7c','#fff',1.25)}
     if(type==='gate'){box(c,u-4,v-3,8,6,1,'#667b83');line(c,u-2,v,u+2,v,'#fff')}
     if(type==='bus'){box(c,u-7,v-7,14,14,3,'#66859b');text(c,'А',u,v,'white',10,700)}
     if(type==='crossing'&&scale>2){for(let j=-2;j<=2;j++)line(c,u-3,v+j*2,u+3,v+j*2,'#9babb0',1)}
     if(type==='lights')circle(c,u,v,2.1,'#697579','#fff');
     if(type==='tower'&&scale>2){c.strokeStyle='#748585';c.lineWidth=1;c.strokeRect(u-3,v-3,6,6)}
   }
 }
 // Street labels follow real OSM segments. Drop collisions rather than displacing a street.
 const used=[[0,0,49,73],[w-64,0,w,154],[0,h-51,155,h],[w-160,h-23,w,h]];
 function label(name,u,v,angle,size,street){
   c.font='600 '+size+'px "Segoe UI",sans-serif';
   const len=c.measureText(name).width+8,dx=(Math.abs(Math.cos(angle))*len+Math.abs(Math.sin(angle))*size)/2,
     dy=(Math.abs(Math.sin(angle))*len+Math.abs(Math.cos(angle))*size)/2+2;
   if(u-dx<5||v-dy<6||u+dx>w-5||v+dy>h-5||used.some(([a,b,d,e])=>u+dx>a&&u-dx<d&&v+dy>b&&v-dy<e))return false;
   used.push([u-dx,v-dy,u+dx,v+dy]);c.save();c.translate(u,v);c.rotate(angle);
   text(c,name,0,0,street?'#536776':'#405667',size,street?650:600,'center',street?'#ffffffed':'#e5edf1e8');
   c.restore();return true;
 }
 const candidates=[];
 for(const s of visible){
   if(!(s.type in roads)||!s.title)continue;
   for(let j=1;j<s.p.length;j++){
     const [a,b]=s.p[j-1],[x,y]=s.p[j],dx=X(x)-X(a),dy=Y(y)-Y(b),span=Math.hypot(dx,dy);
     if(span<9)continue;
     let angle=Math.atan2(dy,dx);if(angle>Math.PI/2)angle-=Math.PI;if(angle< -Math.PI/2)angle+=Math.PI;
     for(const f of [.5,.23,.77,.1,.9]){
       const u=X(a)+dx*f,v=Y(b)+dy*f;
       candidates.push({name:s.title,u,v,angle,score:Math.min(165,span)*.65-Math.hypot(u-w/2,v-h/2)});
     }
   }
 }
 const names=new Set();
 for(const z of candidates.sort((a,b)=>b.score-a.score)){
   if(!names.has(z.name)&&label(z.name,z.u,z.v,z.angle,scale>1.55?14:12,true))names.add(z.name);
 }
 for(const s of visible)if(s.type==='building'&&s.title&&Math.max(s.right-s.left,s.top-s.bottom)*scale>16){
   label(s.title,X((s.left+s.right)/2),Y((s.top+s.bottom)/2),0,scale>2.6?14:11,false);
 }
 c.restore();
 const outside=X(bounds[0])>0||Y(bounds[3])>0||X(bounds[2])<w||Y(bounds[1])<h;
 if(outside){
   const mx=clamp(X((bounds[0]+bounds[2])/2),0,w);
   if(X(bounds[0])>75||X(bounds[2])<w-75){
     const start=X(bounds[0])>75?0:Math.max(0,X(bounds[2])),end=start===0?X(bounds[0]):w;
     if(end-start>106)text(c,'Вне карты',(start+end)/2,h/2,'#657c85',12,500);
   }else if(Y(bounds[3])>45||Y(bounds[1])<h-45)text(c,'Вне карты',mx,Y(bounds[3])>45?22:h-26,'#657c85',12,500);
 }
 drawGrid();drawScale();
}
function drawGrid(){
 if(scale<4)return;
 const step=scale>=115?.5:scale>=19?1:scale>=8?5:10, pitch=step*scale;
 const c=paper,u=X(center.x),v=Y(center.y);
 c.save();
 const start=(x)=>((x%pitch)+pitch)%pitch;
 for(let x=start(u);x<w;x+=pitch)line(c,x,0,x,h,'#42677523');
 for(let y=start(v);y<h;y+=pitch)line(c,0,y,w,y,'#42677523');
 line(c,0,v,w,v,'#355d695e',1,[4,4]);line(c,u,0,u,h,'#355d695e',1,[4,4]);
 if(mode==='spread'){
   const radius=Math.max(...still.map(s=>s.offset))*scale;
   c.setLineDash([6,5]);circle(c,u,v,radius,'#00887509','#00675f80',1.25);c.setLineDash([]);
 }
 const title='Сетка '+fmt(step,step<1?1:0)+' м';
 box(c,57,13,82,24,5,'#fffffff2');text(c,title,98,25,'#284651',12,600);
 c.restore();
}
function drawScale(){
 const c=paper;
 const dist=[.1,.2,.5,1,2,5,10,20,25,50,100,200,500].filter(d=>d*scale<Math.min(116,w*.28)).at(-1)||.1;
 const length=dist*scale,left=12,yy=h-14;
 box(c,left-3,yy-23,length+18,31,5,'#ffffffea');
 line(c,left+5,yy,left+5+length,yy,'#183541',2);
 for(const x of [left+5,left+5+length])line(c,x,yy-5,x,yy+1,'#183541',2);
 text(c,dist<1?Math.round(dist*100)+' см':dist+' м',left+5+length/2,yy-13,'#183541',12);
}
function marker(c,r,rad){
 const u=X(r.x),v=Y(r.y),col=color[r.kind];
 if(r.kind==='outlier'){
   for(const [ink,width] of [['white',4.5],[col,2.4]])for(const s of [-1,1])line(c,u-5,v-s*5,u+5,v+s*5,ink,width);
 }else if(r.kind==='weak'){
   c.save();c.translate(u,v);c.rotate(Math.PI/4);c.fillStyle=col;c.strokeStyle='#fff';c.lineWidth=.9;
   c.fillRect(-rad,-rad,rad*2,rad*2);c.strokeRect(-rad,-rad,rad*2,rad*2);c.restore();
 }else circle(c,u,v,rad,col,rad>2.7?'white':null,1);
}
function tag(r,str,side){
 const c=ctx,u=X(r.x),v=Y(r.y);
 c.font='600 12px "Segoe UI",sans-serif';
 const len=Math.ceil(c.measureText(str).width)+19;
 const left=clamp(side==='right'?u+16:u-len-16,6,w-len-6);
 let top=v-38;
 if(top<7||(left+len>w-64&&top<155))top=v+16;
 if(top>h-31||top<0||left+len>w-64&&top<155) return;
 line(c,u,v,clamp(u,left+3,left+len-3),top+12,'#233d4d',1.3);
 box(c,left,top,len,25,6,'#173846');
 text(c,str,left+len/2,top+12.5,'#fff',12);
}
function draw(){
 const c=ctx;
 c.drawImage(base,0,0,w,h);c.lineJoin='round';c.lineCap='round';
 const rad=mode==='move'?clamp(.19*scale,3.8,5.6):mode==='spread'?clamp(.036*scale,2.8,4.2):clamp(scale*.67,1.9,4.5);
 // Adjacent epochs only; a gap must not become an imaginary journey.
 for(const type of ['weak','stable']){
  for(const under of [true,false]){
   c.beginPath();let drawing=false;
   for(let i=1;i<rows.length;i++){
     const a=rows[i-1],b=rows[i];
     if(b.step==null||a.kind!==type||b.kind!==type){drawing=false;continue}
     if(!drawing)c.moveTo(X(a.x),Y(a.y));
     c.lineTo(X(b.x),Y(b.y));drawing=true;
   }
   c.strokeStyle=under?'#ffffffef':color[type];c.lineWidth=(under?2:0)+(type==='weak'?2.1:mode==='spread'?1.65:3.3);
   c.setLineDash(type==='weak'?[4,4]:[]);c.stroke();c.setLineDash([]);
  }
 }
 for(const kind of ['weak','outlier','stable']){
   for(const r of rows)if(r.kind===kind&&inView(r,-8))marker(c,r,rad);
 }
 if(mode==='spread'){
   const u=X(center.x),v=Y(center.y);
   for(const [ink,sw] of [['#fff',5],['#1b3646',2.4]]){
     line(c,u-7,v,u+7,v,ink,sw);line(c,u,v-7,u,v+7,ink,sw);
   }
 }
 if(mode==='move'){
   for(let i=1;i<rows.length;i++){
     const a=rows[i-1],b=rows[i];
     if(!b.step||b.step*scale<28)continue;
     const u=(X(a.x)+X(b.x))/2,v=(Y(a.y)+Y(b.y))/2;
     c.save();c.translate(u,v);c.rotate(Math.atan2(a.y-b.y,b.x-a.x));
     c.beginPath();c.moveTo(-3,-4);c.lineTo(3,0);c.lineTo(-3,4);c.lineWidth=2;c.strokeStyle='#00665c';c.stroke();c.restore();
   }
 }
 const r=selected;
 if(inView(r,-6)){
   const x=X(r.x),y=Y(r.y),col=color[r.kind];
   circle(c,x,y,15,col+'2a',null);
   circle(c,x,y,8,col,'#fff',3);circle(c,x,y,10,null,'#183949',1.4);
   const desc=r.kind==='outlier'&&r.step!==null?' · '+fmt(r.step)+' м':'';
   tag(r,mmss(r.t)+desc,x<w*.45?'right':'left');
 }
 if(mode==='move'&&scale>10){
   for(const q of [rows[0],rows.at(-1)]){
     if(!inView(q,15)||(r.fix&&dist(q,r)*scale<60))continue;
     // Keep the walk end points visible even on narrow screens.
     const x=X(q.x),y=Y(q.y);
     text(c,mmss(q.t),clamp(x,22,w-22),q===rows[0]?y+18:y-16,'#17464b',12,650,'center','#ffffff');
   }
 }
 if(hover&&hover!==r&&inView(hover)){
   circle(c,X(hover.x),Y(hover.y),7,'#ffffffaa',color[hover.kind],2);
 }
 $('locate').hidden=!selected.fix||inView(selected,4);
 $('minus').disabled=scale<=minScale+.001;$('plus').disabled=scale>=maxScale-.01;
 map.dataset.mode=mode;map.dataset.metres=(w/scale).toFixed(2);
 map.dataset.visible=rows.filter(q=>inView(q)).length;
 const range=mmss(cfg.lo)+' – '+mmss(cfg.hi)+' · в кадре '+map.dataset.visible+' из '+rows.filter(r=>r.fix).length;
 if($('range').textContent!==range)$('range').textContent=range;
}
function reframe(){
 if(!w||!h)return;
 const points=rows.filter(r=>r.fix);
 const xs=points.map(r=>r.x),ys=points.map(r=>r.y);
 let x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 if(mode==='yard'&&exp&&!exp.weak){
   x0=center.x-18;x1=center.x+18;y0=center.y-14;y1=center.y+14;
 }else if(mode==='yard'&&!exp){
   x0=center.x-134;x1=center.x+135;y0=center.y-104;y1=center.y+64;
 }
 cx=(x0+x1)/2;cy=(y0+y1)/2;
 const padX=mode==='all'?Math.min(78,w*.14):Math.min(40,w*.09);
 let padY=mode==='yard'?15:mode==='all'?54:58;
 if(mode==='spread'){
   const radius=Math.max(...still.map(r=>r.offset));
   cx=center.x;cy=center.y;
   scale=Math.min(w-2*padX,h-68)/(2*radius);
 }else{
   scale=Math.min((w-2*padX)/(x1-x0),(h-2*padY)/(y1-y0));
 }
 if((mode==='all'||exp?.weak)&&X(x1)>w-63&&Y(y1)<150){
   const shift=X(x1)-(w-66);
   cx+=shift/scale;
 }
 minScale=Math.min(w/(bounds[2]-bounds[0]),h/(bounds[3]-bounds[1]))*.91;
 scale=clamp(scale,minScale,maxScale);refresh();
}
function refresh(){
 cx=clamp(cx,bounds[0],bounds[2]);cy=clamp(cy,bounds[1],bounds[3]);
 hover=null;drawLayer();draw();
}
function resize(){
 const nw=map.clientWidth,nh=map.clientHeight,nd=Math.min(3,window.devicePixelRatio||1);
 if(nw<1||nh<1)return;
 if(nw!==w||nh!==h||nd!==dpr){
   w=nw;h=nh;dpr=nd;
   for(const c of [ctx,paper]){
     c.canvas.width=Math.round(w*dpr);c.canvas.height=Math.round(h*dpr);
     c.setTransform(dpr,0,0,dpr,0,0);
   }
   reframe();
 }
 paintTimeline();
}
function zoomAt(factor,u=w/2,v=h/2){
 const before=scale;
 scale=clamp(scale*factor,minScale,maxScale);
 cx+=(u-w/2)*(1/before-1/scale);cy-=(v-h/2)*(1/before-1/scale);
 refresh();
}
function zoomButton(factor){
 if(factor>1&&inView(selected)){
   cx=selected.x;cy=selected.y;
 }
 zoomAt(factor);
}
$('plus').onclick=()=>zoomButton(1.65);
$('minus').onclick=()=>zoomAt(1/1.65);
$('fit').onclick=reframe;
$('locate').onclick=()=>{if(selected.fix){cx=selected.x;cy=selected.y;refresh()}};
map.addEventListener('wheel',e=>{
 e.preventDefault();zoomAt(e.deltaY<0?1.2:1/1.2,e.offsetX,e.offsetY);
},{passive:false});
map.onkeydown=e=>{
 switch(e.key){
   case '+':case '=':zoomButton(1.65);break;
   case '-':zoomButton(1/1.65);break;
   case 'Home':reframe();break;
   case 'ArrowLeft':case 'ArrowRight':case 'ArrowUp':case 'ArrowDown':
      cx+=((e.key==='ArrowRight')-(e.key==='ArrowLeft'))*48/scale;
      cy+=((e.key==='ArrowUp')-(e.key==='ArrowDown'))*48/scale;
      refresh();break;
   default:return;
 }
 e.preventDefault();
};
function nearest(u,v,limit){
 let match=null;
 for(const r of rows){
   if(!r.fix)continue;
   const d=Math.hypot(X(r.x)-u,Y(r.y)-v);
   if(d<limit){match=r;limit=d}
 }
 return match;
}
const fingers=new Map();
function canvasPoint(e){const rect=map.getBoundingClientRect();return {x:e.clientX-rect.left,y:e.clientY-rect.top}}
function pinch(){
 const [a,b]=[...fingers.values()];
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,len:Math.max(1,dist(a,b))};
}
map.onpointerdown=e=>{
 if(e.button!==0)return;
 pause();
 const p=canvasPoint(e);
 map.setPointerCapture(e.pointerId);fingers.set(e.pointerId,p);
 drag=fingers.size===1?{...p,cx,cy,moved:false}:null;
};
map.onpointermove=e=>{
 const p=canvasPoint(e);
 if(!fingers.has(e.pointerId)){
   if(e.pointerType==='mouse'&&!running){
     const n=nearest(p.x,p.y,11);map.style.cursor=n?'pointer':'grab';
     if(n!==hover){hover=n;draw()}
   }
   return;
 }
 const old=fingers.size===2?pinch():null;fingers.set(e.pointerId,p);
 if(old){
   const cur=pinch();cx-=(cur.x-old.x)/scale;cy+=(cur.y-old.y)/scale;
   zoomAt(cur.len/old.len,cur.x,cur.y);return;
 }
 if(!drag||dist(drag,p)<4&&!drag.moved)return;
 drag.moved=true;cx=drag.cx-(p.x-drag.x)/scale;cy=drag.cy+(p.y-drag.y)/scale;refresh();
};
map.onpointerup=e=>{
 const p=canvasPoint(e);
 if(drag&&!drag.moved){
   const n=nearest(p.x,p.y,e.pointerType==='mouse'?15:27);
   if(n)seek(n.t);
 }
 fingers.delete(e.pointerId);drag=null;
};
map.onpointercancel=map.onlostpointercapture=e=>{if(fingers.delete(e.pointerId))drag=null};
map.onpointerleave=()=>{if(hover){hover=null;draw()}};
function paintTimeline(){
 const rail=$('rail'),c=rail.getContext('2d');
 const width=rail.width=Math.round(rail.clientWidth*dpr),height=rail.height=Math.round(rail.clientHeight*dpr);
 if(!width)return;
 const step=width/Math.max(1,rows.length-1);
 for(const [i,r] of rows.entries()){
   c.fillStyle=color[r.kind];c.fillRect(Math.floor((i-.5)*step),0,Math.ceil(step)+1,height);
 }
 const n=width/dpr>600?6:width/dpr>340?4:3;
 paintHistory();
 $('ticks').replaceChildren(...Array.from({length:n+1},(_,i)=>{
   const label=document.createElement('span');
   label.textContent=mmss(Math.round(cfg.lo+i*(cfg.hi-cfg.lo)/n));return label;
 }));
}
function paintHistory(){
 const field=$('metric').value,c=$('history').getContext('2d'),cw=c.canvas.clientWidth,ch=c.canvas.clientHeight;
 if(cw<1)return;
 c.canvas.width=Math.round(cw*dpr);c.canvas.height=Math.round(ch*dpr);c.setTransform(dpr,0,0,dpr,0,0);
 const step=cw/(rows.length-1),top=Math.max(.01,...rows.map(r=>r[field]??0));
 const ceiling=field==='used'?12:field==='cno'?60:top>2?Math.ceil(top/10)*10:Math.ceil(top*10)/10;
 const sy=y=>ch-2-y/ceiling*(ch-7);
 for(let i=0;i<3;i++)line(c,0,sy(ceiling*i/2),cw,sy(ceiling*i/2),'#dbe6e7');
 const span=Math.max(1,step*.78);
 rows.forEach((s,i)=>{
   if(s[field]==null)return;
   c.fillStyle=s===selected?'#142e3d':color[s.kind];
   c.fillRect(i*step-span/2,sy(s[field]),span,Math.max(1,ch-2-sy(s[field])));
 });
 const x=clamp((selected.t-cfg.lo)*step,1,cw-1),y=selected[field];
 line(c,x,0,x,ch,'#153343',1.5);
 if(y!=null)circle(c,x,sy(y),4,'#183443','#fff',1.3);
 $('reading').textContent=y==null?'—':fmt(y,field==='step'?2:0);
}
$('metric').onchange=paintHistory;
function seekHistory(e){
 const rect=$('history').getBoundingClientRect();
 pause();seek(cfg.lo+(e.clientX-rect.left)/rect.width*(cfg.hi-cfg.lo));
}
$('history').onpointerdown=e=>{$('history').setPointerCapture(e.pointerId);seekHistory(e)};
$('history').onpointermove=e=>{if($('history').hasPointerCapture(e.pointerId))seekHistory(e)};
function seek(time){
 const t=clamp(Math.round(time),cfg.lo,cfg.hi);
 const r=selected=samples[t-1];hover=null;
 $('scrub').value=t;
 $('scrub').setAttribute('aria-valuetext',mmss(t)+' · '+state[r.kind]);
 $('clock').textContent=mmss(t)+' / '+mmss(cfg.hi);
 $('seconds').textContent=mmss(t);
 $('prev').disabled=t===cfg.lo;$('next').disabled=t===cfg.hi;
 $('state').textContent=state[r.kind];$('state').className=r.kind;
 $('delta').textContent=r.step==null?'—':fmt(r.step,2)+' м';
 $('distance').textContent=r.fix?fmt(r.offset,2)+' м':'—';
 $('used').textContent=r.used??'—';
 $('heard').textContent=(r.signal??'—')+' / '+(r.view??'—');
 $('cno').textContent=r.cno==null?'—':r.cno+' дБ-Гц';
 $('hdop').textContent=r.hdop==null?'—':fmt(r.hdop);
 $('pps').textContent=r.pps?'1 Гц':'Не подтверждены';
 $('coords').textContent=r.fix?r.lat.toFixed(7)+'° · '+r.lon.toFixed(7)+'°':'Координат нет';
 if(w&&h){draw();paintHistory()}
}
function pause(){
 clearTimeout(timer);running=false;
 $('play').querySelector('path').setAttribute('d','M3 1L15 8L3 15Z');
 $('play').setAttribute('aria-label','Воспроизвести');$('play').title='Воспроизвести';
}
function tick(){
 if(!running)return;
 if(selected.t>=cfg.hi){pause();return}
 timer=setTimeout(()=>{
   const t=selected.t+1;
   if(mode==='yard'&&!exp?.weak&&t>=(exp?418:344)&&!inView(samples[t-1],8)&&samples[t-1].fix){
     mode='all';cfg=modes.all;setLabels();reframe();
   }
   seek(t);tick();
 },1000/Number($('speed').value));
}
$('play').onclick=()=>{
 if(running){pause();return}
 if(selected.t===cfg.hi)seek(cfg.lo);
 hover=null;running=true;
 $('play').querySelector('path').setAttribute('d','M3 1H7V15H3ZM10 1H14V15H10Z');
 $('play').setAttribute('aria-label','Пауза');$('play').title='Пауза';draw();tick();
};
$('speed').onchange=()=>{clearTimeout(timer);if(running)tick()};
$('prev').onclick=()=>{pause();seek(selected.t-1)};
$('next').onclick=()=>{pause();seek(selected.t+1)};
$('scrub').oninput=e=>{pause();seek(+e.target.value)};
function setLabels(){
 for(const button of document.querySelectorAll('button[data-mode]'))button.setAttribute('aria-pressed',String(button.dataset.mode===mode));
 $('capTitle').textContent=cfg.title;$('cap').textContent=cfg.text;$('action').textContent=cfg.action;
}
function setMode(next,time=modes[next].at){
 pause();mode=next;cfg=modes[mode];rows=samples.slice(cfg.lo-1,cfg.hi);
 $('scrub').min=cfg.lo;$('scrub').max=cfg.hi;
 $('speed').value=mode==='yard'||mode==='all'?'4':'1';
 $('metric').value=mode==='move'||mode==='spread'?'step':'cno';
 setLabels();resize();seek(time);reframe();paintTimeline();
}
$('action').onclick=()=>setMode(cfg.target);
for(const button of document.querySelectorAll('button[data-mode]'))button.onclick=()=>setMode(button.dataset.mode);
for(const button of document.querySelectorAll('[data-event]'))button.onclick=()=>{
 const t=+button.dataset.event;
 setMode((exp?.events||{115:'yard',225:'spread',278:'move',349:'all'})[t],t);
 document.querySelector('.viewer').scrollIntoView({block:'start'});
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
resize();setMode('yard');
const observer=new ResizeObserver(resize);observer.observe(map);observer.observe($('rail'));
})();
