/* Локальный просмотр без сборки и внешних запросов. */
(() => {
'use strict';
const $=id=>document.getElementById(id),all=key=>Array.from(document.querySelectorAll(key));
const param=new URLSearchParams(location.search),standalone=location.protocol==='file:',goBack=standalone?'../index.html':'../';
const mobile=()=>window.matchMedia('(max-width:860px)').matches,reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const validViews=['all','top','joint','rear','side','inside','scale','stops','base','antenna','watch'];
let view=validViews.includes(param.get('view'))?param.get('view'):'all',short=param.get('rig')==='b',dual=!['a','b'].includes(param.get('rig'));
let wind=(param.has('wind')?param.get('wind')==='1':dual)||view==='inside',pitch=0,locked=false;
const rigKey=()=>dual?'c':short?'b':'a';
let playing=!reduce&&param.get('play')!=='0',angle=param.has('angle')?Math.max(-3,Math.min(3,Number(param.get('angle'))||0)):1.8;
let phase=Math.asin(angle/3),elapsed=.02,lastTime=0,lastPaint=-1e6,explode=false,exploded=0,labels=param.get('labels')!=='0',offline=false;
let T,renderer,camera,controls,scene,sun,rig,W,H,move=null,dirty=true,rows=[],scale=1,visible=true;
const canvas=$('model'),panel=$('canvas'),pi=Math.PI,rad=pi/180,V=(...a)=>new T.Vector3(...a);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function signed(x,n){
 const value=Math.abs(x)<.5*Math.pow(.1,n)?0:x;
 return (value<0?'−':value>0?'+':'')+Math.abs(value).toFixed(n).replace('.',',')
}
function motionAt(t){
 const phi=3*rad*Math.sin(t),beta=dual&&wind?2*rad*Math.cos(t):0,d=wind?194:17,L=short?500:1000;
 const h=L*Math.cos(beta)-d*Math.sin(beta),z=L*Math.sin(beta)+d*Math.cos(beta);
 const ad=3*rad*(pi/2)*Math.cos(t),bd=dual&&wind?-2*rad*(pi/2)*Math.sin(t):0;
 const x=h*Math.sin(phi),vx=h*Math.cos(phi)*ad-z*Math.sin(phi)*bd,vz=h*bd;
 return {x,z:z-d,a:phi/rad,b:beta/rad,vx,vz}
}
function setMode(){
 const two=dual&&wind;
 document.querySelector('[data-wind="0"]').textContent=dual?'GPS + часы':'GPS';
 document.body.classList.toggle('dual',two);
 document.body.classList.toggle('gimbal',dual);
 document.body.classList.toggle('compare',dual&&!wind);
 $('variant').textContent=dual?'Кардан · две оси':short?'Петля · одна ось':'Ось М6 · одна ось';
 $('span').textContent=(short?'500':'1 000')+' мм · другие варианты';
 $('second-title').textContent=two?'Дифферент':'Смещение';
 $('speed-title').textContent=two?'Скорость в плане':'Скорость по X';
 $('unit').textContent=two?'':' мм';
 $('tilt').min=two?'0':'-3';$('tilt').max=two?'4':'3';$('tilt').step='0.01';
 $('tilt').setAttribute('aria-label',two?'Время в цикле двухосной качки, секунды':'Угол крена в градусах');
 const times=two?[0,2,4]:[-3,0,3];all('[data-angle]').forEach((el,i)=>{
  el.dataset.angle=times[i];el.textContent=two?times[i]+' с':['−3°','0°','+3°'][i]
 });
 $('neutral').setAttribute('aria-pressed',String(locked));
 $('comparison').hidden=view!=='watch';
 $('comparison').href=(standalone?'./index.html':'./')+'?rig=c&wind='+(dual&&!wind?'1':'0')+'&view=watch';
 $('comparison').textContent=dual&&!wind?'Часы на основании →':'Сравнить часы с GPS →';
 $('pair-label').textContent=dual&&!wind?'Часы рядом с GPS · вторая ось зафиксирована':'';
 $('pair-label').hidden=!dual||wind;
 if(two){
  const path=[];for(let i=0;i<=120;i++){
   const q=motionAt(i*2*pi/120);path.push((i?'L':'M')+(68+q.x*.99).toFixed(2)+' '+(44+q.z*.99).toFixed(2))
  }
  $('orbit-curve').setAttribute('d',path.join('')+'Z')
 }
}
function telemetry(){
 const two=dual&&wind,s=locked?{x:0,z:0,a:0,b:0,vx:0,vz:0}:motionAt(phase);
 angle=s.a;pitch=s.b;
 const metres=(two?Math.hypot(s.vx,s.vz):s.vx)/1000;
 $('angle').textContent=signed(angle,1)+'°';$('offset').textContent=two?signed(s.b,1)+'°':signed(s.x,1);
 $('speed').textContent=two?(metres*3600/1852).toFixed(3).replace('.',','):signed(metres*3600/1852,3);
 $('speed').title=signed(metres,4)+' м/с · '+(two?'модуль скорости в плоскости XZ':'скорость по X');
 const t=phase===2*pi?1:((phase%(2*pi))+2*pi)%(2*pi)/(2*pi),xpos=2+252*t;
 const time=(4*t).toFixed(2).replace('.',',')+' с';
 $('tilt').value=two?4*t:angle;$('tilt').setAttribute('aria-valuetext',locked?'Нейтраль, вне цикла':two?time:signed(angle,2)+'°');
 if(two){
  $('dx').textContent='X  '+signed(s.x,1)+' мм';$('dz').textContent='Z  '+signed(s.z,1)+' мм';
  $('time').textContent=locked?'Вне цикла':time;
  $('orbit-dot').setAttribute('cx',68+s.x*.99);$('orbit-dot').setAttribute('cy',44+s.z*.99)
 }else{
  $('point').setAttribute('cx',xpos);$('point').setAttribute('cy',36-28*s.x/((short?500:1000)*Math.sin(3*rad)));$('phase').setAttribute('d','M'+xpos+' 3V69')
 }
}
function setPlaying(v){
 if(v&&dual){locked=false;explode=false;$('neutral').setAttribute('aria-pressed','false');state()}
 playing=v;lastTime=0;$('play').setAttribute('aria-pressed',String(v));$('play').querySelector('span').textContent=v?'Пауза':'Пуск';
 $('play-icon').setAttribute('d',v?'M2 1H6V15H2ZM10 1H14V15H10Z':'M3 1L15 8L3 15Z');dirty=true
}
function manual(n){
 setPlaying(false);locked=false;
 if(dual&&wind)phase=n*pi/2;
 else{const a=Math.asin(n/3);phase=Math.cos(phase)<-1e-6?pi-a:a}
 if(dual&&explode){explode=false;preset('joint')}
 $('neutral').setAttribute('aria-pressed','false');telemetry();dirty=true
}
function neutral(){
 setPlaying(false);locked=true;explode=false;phase=0;$('neutral').setAttribute('aria-pressed','true');state();dirty=true
}
function state(){
 setMode();
 const query='?rig='+rigKey()+'&wind='+(wind?'1':'0');
 const url=query+'&view='+view;
 try{history.replaceState(null,'',location.pathname+url)}catch(_){}
 document.body.classList.toggle('wind',wind);
 $('wiring').href=goBack+query+'#wiring';$('description').href=goBack+query+'#model';
 $('fallback').querySelector('a').href=goBack+query+'#model';
 if(standalone)document.querySelector('.brand').href='../../index.html';
 for(const [key,value] of [['rig',rigKey()],['wind',wind?'1':'0'],['view',view==='inside'||view==='antenna'?'top':view]]){
  for(const button of all('[data-'+key+']'))button.setAttribute('aria-pressed',String(button.dataset[key]===value))
 }
 const action=wind&&view!=='joint'?view==='inside'?'Закрыть капсулу':'Внутри капсулы':
    explode?'Собрать шарнир':dual?'Разнести болты':short?'Вынуть штифт':'Разнести ось';
 $('cut').hidden=view==='watch'||!wind&&['top','scale','antenna'].includes(view)||offline&&(!wind||view==='joint');
 $('comparison').hidden=view!=='watch';
 $('cut').querySelector('span').textContent=action;$('cut').title=action;$('cut').setAttribute('aria-label',action);
 $('cut').setAttribute('aria-pressed',String(explode||view==='inside'));
 $('labels').setAttribute('aria-pressed',String(labels));
 $('leaders').style.display=$('captions').style.display=labels?'block':'none';
 const L=short?'500':'1 000',dx=short?'26,2':'52,3';
 const texts={
  all:wind?['GPS и ветер','Одна капсула на консоли. Чашки измеряют скорость воздуха, флюгер — откуда дует. Нажмите «Внутри капсулы», чтобы увидеть датчики.']:
    ['Стенд целиком','Рейка качается вокруг неподвижной оси. Антенна на расстоянии '+L+' мм проходит от −'+dx+' до +'+dx+' мм. Нажмите на подпись, чтобы приблизить узел.'],
  joint:short?['Карточная петля','Одна створка лежит на полке, другая закреплена сбоку колодки. Ручка вынесена вперёд. BNO085 и S3 движутся вместе с рейкой.']:
    ['Горизонтальная ось М6','Две синие опоры неподвижны. Между ними втулка и рейка с BNO085 и S3. Два кабеля USB изгибаются в свободных петлях.'],
  top:wind?['Ветроузел на консоли','Флюгер вращается на верхней оси, три чашки — на нижней. Это условная имитация ветра. Вынос оси капсулы 168 мм нужно проверить на макете.']:
    ['Антенна керамикой вверх','C3 получает данные AN181 и GY-50 по коротким проводам. Вдоль рейки проходят UART к S3, общая земля и отдельный USB.'],
  inside:['Внутри Ø82 мм','AN181 перенесён в крышку. AS5600 считывает угол флюгера, MT6701 — поворот чашек. Оба подключены к той же шине I²C, что и GY-50.'],
  antenna:['Пять проводов AN181','Провода припаяны к G, V, T, R и P. Штатный белый разъём не используется. Раскладка жгута условна; точные выводы — на схеме.'],
  scale:['Контроль хода','Планка закреплена за рейкой. Указатель проходит рядом, не касаясь шкалы. Крайние метки соответствуют ±3°: ±'+dx+' мм.'],
  stops:['Ограничители ±5°','На высоте 250 мм рабочий ход центра рейки — ±13,1 мм. Мягкие кромки упоров — в 32 мм от осевой линии. Угол проверяют на макете.'],
  base:['Опора и зажимы','Основание держат две струбцины. Косынки связывают вертикальный щит с подошвой, не попадая в плоскость качки.'],
  watch:['Часы · контроль нуля','Часы Garmin необязательны. Здесь они неподвижны. Чтобы сравнить часы и GPS в движении, снимите ветроузел и закрепите часы рядом с антенной.'],
  rear:['Обратная сторона','Планка шкалы опирается на отдельную стойку. Щит, косынки и обе опоры не двигаются вместе с рейкой.'],
  side:['Вид вдоль плоскости качки',wind?'Ось капсулы смещена на 168 мм вперёд. Центр антенны остаётся на высоте '+L+' мм над шарниром.':'Антенна лежит на полочке, шкала находится за рейкой. Из этого ракурса хорошо видно, что щит и подошва неподвижны.']
 };
 if(dual){
  texts.all=wind?['Одна ручка · две оси','Качайте низ рейки вправо-влево и вперёд-назад. Оранжевая рамка отвечает за крен, зелёный держатель — за дифферент. Поворот вокруг вертикали и изгиб не моделируются.']:
   ['Часы рядом с GPS','Для сравнения снимаем ветроузел и фиксируем вторую ось. Качаем рейку рукой. Попадать в темп не нужно: четыре секунды — пример для расчёта.'];
  texts.joint=explode?['Четыре одинаковых болта','Два болта М6 соединяют синюю вилку с оранжевой рамкой. Два других под прямым углом держат зелёную колодку. Шайбы и самоконтрящиеся гайки показаны раздельно.']:
   ['Простой кардан','Две одинаковые опоры, одна рамка и один держатель рейки. Четыре коротких М6 не пересекаются. Встроенные упоры ограничивают ход примерно до ±5°.'];
  texts.side=['Вперёд и назад',wind?'Наклон вокруг поперечной оси виден сбоку. Петли USB идут мимо болтов. Указана горизонтальная скорость антенны, а не только её составляющая по X.':'Поперечная ось зафиксирована. Часы и антенна находятся рядом на общем плече.'];
  texts.rear=['Задняя опора','Две одинаковые опоры закреплены на доске. Короткие передний и задний болты образуют ось крена. Между ними свободно проходит рейка.'];
  texts.base=['Неподвижная подошва','Обе опоры закреплены на одной доске. Струбцины удерживают доску на столе. Для ручки оставлено место под шарниром.'];
  if(!wind)texts.top=texts.watch=['Часы и GPS · одна ось','Сравниваем скорость на верхушке. Ветроузел снят, вторая ось зафиксирована. Двигаем рукой, не нужно попадать в темп. Циферблат и керамика смотрят вверх.']
 }
 const t=texts[view]||texts.all;$('detail-title').textContent=t[0];$('detail').textContent=t[1];
 if(offline){
  const k=view==='joint'?'joint':view==='top'||view==='inside'||view==='antenna'?'top':'all';
  $('fallback').querySelector('img').src=view==='watch'?(dual&&!wind?'./preview-c-watch.webp':'./preview-watch.webp'):view==='inside'?'./preview-inside.webp':'./preview-'+rigKey()+(wind&&(k!=='joint'||dual)?'-wind':'')+'-'+k+'.webp'
 }
 telemetry()
}
function setup(){
 T=THREE;
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance',preserveDrawingBuffer:false});
 renderer.outputEncoding=T.sRGBEncoding;renderer.setClearColor(0,0);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;
 scene=new T.Scene();camera=new T.PerspectiveCamera(29,1,1,12500);
 controls=new T.OrbitControls(camera,canvas);controls.enableDamping=false;controls.minDistance=24;controls.maxDistance=6500;
 controls.minPolarAngle=.045;controls.maxPolarAngle=pi-.045;controls.zoomSpeed=1.15;controls.rotateSpeed=.82;controls.screenSpacePanning=true;
 controls.addEventListener('change',()=>{dirty=true});controls.addEventListener('start',()=>{move=null});
 scene.add(new T.HemisphereLight(0xe4f6ff,0xd4c0ac,.69));
 sun=new T.DirectionalLight(0xfff0d7,1.08);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 sun.shadow.camera.near=8;sun.shadow.camera.far=3500;sun.shadow.normalBias=.22;sun.shadow.bias=-.00015;sun.shadow.radius=2;
 scene.add(sun,sun.target);
 const soft=new T.DirectionalLight(0xc5eaff,.48);soft.position.set(1,.17,.6);scene.add(soft);
 const rim=new T.DirectionalLight(0xc2e4ff,.74);rim.position.set(.2,.8,-1);scene.add(rim);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
 build();new ResizeObserver(()=>resize()).observe(panel);
}
function fallback(){
 offline=true;playing=false;document.body.classList.add('offline');$('fallback').hidden=false;
 if(!['top','joint','all','inside','antenna','watch'].includes(view))view='all';
 setPlaying(false);state()
}
function build(){
 if(offline){state();return}
 if(rig){scene.remove(rig.world);rig.dispose()}
 if(dual&&['scale','stops'].includes(view))view='joint';
 rig=Stand.create(short,wind,dual);scene.add(rig.world);exploded=0;explode=false;locked=false;telemetry();
 if(!wind&&view==='inside')view='top';if(wind&&view==='antenna')view='top';
 rig.update(angle,elapsed,0,pitch,locked);if(wind)rig.glass(view==='inside');
 resize(true);makeLabels();state();dirty=true
}
function resize(force=false){
 if(offline)return;
 const w=panel.clientWidth,h=panel.clientHeight;
 if(!w||!h||(!force&&w===W&&h===H))return;
 W=w;H=h;renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,mobile()?1.85:1.55));
 renderer.setSize(W,H,false);
 camera.aspect=W/H;camera.setViewOffset(W,H,0,mobile()?-4:-14,W,H);camera.updateProjectionMatrix();$('leaders').setAttribute('viewBox','0 0 '+W+' '+H);
 frame(false);if(!force)makeLabels()
}
function frame(smooth=true){
 if(offline)return;
 if(rig.trace)rig.trace.visible=wind&&['all','top','side','rear'].includes(view);
 const {L}=rig,dx=L*Math.sin(3*rad),bounds=[],compact=mobile(),padding=compact?54:83,foot=compact?51:51;
 let target=V(0,(L-295+(wind?110:0))/2,0),dir=V(.51,.21,1),normal=true;
 const bound=(x,y,z)=>bounds.push(V(x,y,z));
 const envelope=(x1,x2,y1,y2,z1,z2)=>{for(const x of [x1,x2])for(const y of [y1,y2])for(const z of [z1,z2])bound(x,y,z)};
 const sx=angle*rad,around=(centerX,centerY,centerZ,rx,ry,rz)=>{
  target=V(centerX,centerY,centerZ);envelope(centerX-rx,centerX+rx,centerY-ry,centerY+ry,centerZ-rz,centerZ+rz)
 };
 if(view==='joint'&&dual){
  normal=false;dir=explode?V(.79,.81,1):V(.85,.57,1);
  around(0,-19,0,explode?125:90,145,explode?123:82)
 }else if(view==='joint'){
  normal=false;dir=explode?V(1,.33,.82):V(short?-.57:.48,.34,1);
  around(short?-7:0,1,explode?42:16,short?102:97,143,explode?80:47)
 }else if(view==='stops'){normal=false;dir=V(.37,.29,1);around(0,250,-2,83,56,35)}
 else if(view==='base'){normal=false;dir=V(.64,.62,1);around(0,-137,10,285,182,155)}
 else if(view==='watch'&&dual&&!wind){normal=false;dir=V(.58,2.1,1);around(0,L-8,50,82,28,63)}
 else if(view==='watch'){normal=false;dir=V(.66,1.59,1);around(158,-189,-24,52,15,91)}
 else if(view==='scale'){
  normal=false;dir=V(wind?.22:.18,.14,1);around(0,L-1,-14,86,43,23)
 }else if(view==='top'&&!wind){
  normal=false;dir=V(.45,.53,1);
  if(dual){dir=V(.85,1.35,1);around(0,L-41,42,87,68,61)}
  else around(0,L-43,5,Math.max(53,dx+32),71,26)
 }else if(view==='top'){
  normal=false;dir=V(-.65,.57,1);target=V(-85,L-14,151);
  envelope(-329-dx,-252+dx,L-81,L+140,dual?117:153,dual?326:291);envelope(-87-dx,96+dx,L-144,L+42,dual?42:77,dual?295:260);
  envelope(-76,76,L-99,L+13,-33,0)
 }else if(view==='inside'){
  normal=false;dir=V(.54,.28,1);
  around(0,L-40,168,45+dx,75,dual?67:43)
 }else if(view==='antenna'){
  normal=false;dir=V(.86,-.52,1);
  around(0,L,wind?194:17,25+dx,22,18)
 }else{
  if(dual)dir.set(.74,.26,1);
  if(view==='rear')dir.set(-.56,.23,-1);else if(view==='side')dir.set(1,.20,.035);
  envelope(-286,286,-257,-210,-161,161);envelope(-207,207,-326,-165,105,182);
  envelope(-76,76,L-13,L+17,-57,8);envelope(-dx-26,dx+26,L-79,L+2,-12,34);
  if(wind){
   envelope(-329-dx,-251+dx,L-66,L+134,149,298);envelope(-90-dx,103+dx,L-146,L+57,78,259)
  }
 }
 dir.normalize();
 const right=V().crossVectors(V(0,1,0),dir).normalize(),up=V().crossVectors(dir,right).normalize();
 const tan=Math.tan(camera.fov*rad/2);
 const fy=tan*Math.max(.47,(H-padding-foot)/H),fx=tan*camera.aspect*(1-(compact?20:52)/W);
 function fit(){
  let d=30;
  for(const b of bounds){
   const q=b.clone().sub(target),z=q.dot(dir);
   d=Math.max(d,z+Math.abs(q.dot(right))/fx,z+Math.abs(q.dot(up))/fy)
  }return d
 }
 let distance=fit();
 for(let i=0;i<3;i++){
  const projected=bounds.map(b=>{const v=b.clone().sub(target),s=distance/(distance-v.dot(dir));return [s*v.dot(right),s*v.dot(up)]});
  const mid=j=>(Math.max(...projected.map(p=>p[j]))+Math.min(...projected.map(p=>p[j])))/2;
  target.addScaledVector(right,mid(0)).addScaledVector(up,mid(1));distance=fit()
 }
 const position=target.clone().addScaledVector(dir,distance*1.012);scale=distance;
 const range=normal?Math.max(675,L*.88):view==='base'?465:view==='top'&&wind?331:view==='joint'?223:view==='antenna'?92:169;
 const center=target.clone();sun.target.position.copy(center);sun.position.copy(center).add(V(-980,1360,915));
 Object.assign(sun.shadow.camera,{left:-range,right:range,top:range,bottom:-range,near:600,far:3300});
 sun.shadow.camera.updateProjectionMatrix();renderer.shadowMap.needsUpdate=true;
 if(smooth&&!reduce&&camera.position.length()>0){
  move={from:camera.position.clone().sub(controls.target),to:position.clone().sub(target),a:controls.target.clone(),b:target,start:performance.now()}
 }else{
  move=null;controls.target.copy(target);camera.position.copy(position);controls.update()
 }
 dirty=true
}
function preset(k,keepExplode=false){
 if(!keepExplode)explode=false;
 view=k;if(!wind&&view==='inside')view='top';
 if(!offline){if(wind)rig.glass(view==='inside'||view==='antenna');frame();makeLabels()}
 state();dirty=true
}
function zoom(f){
 if(offline)return;move=null;
 const diff=camera.position.clone().sub(controls.target);diff.setLength(clamp(diff.length()*f,controls.minDistance,controls.maxDistance));
 camera.position.copy(controls.target).add(diff);controls.update();dirty=true
}

function label(parent,x,y,z,side,title,detail,go,offset=0,priority=1){
 const svg=tag=>document.createElementNS('http://www.w3.org/2000/svg',tag);
 const anchor=V(x,y,z),path=svg('path'),dot=svg('circle'),button=document.createElement('button');
 const tint=parent===rig.fixed?'#96c4ff':'#76ead1';
 path.setAttribute('stroke',tint);dot.setAttribute('fill',tint);dot.setAttribute('r',mobile()?3:3.7);
 button.type='button';button.className='caption '+(side<0?'left':'right');button.style.setProperty('--tint',tint);
 button.textContent=title;button.title=title+' — '+detail;
 const sub=document.createElement('small');sub.textContent=detail;button.append(sub);
 button.addEventListener('click',()=>preset(go));
 $('leaders').append(path,dot);$('captions').append(button);
 rows.push({parent,anchor,path,dot,button,side,offset,priority})
}
function makeLabels(){
 if(offline)return;
 rows=[];$('captions').replaceChildren();$('leaders').replaceChildren();
 const {fixed:f,arm:m,L,upper:p,gyro:g,c3,gps,imu,s3,vane,cups,as,mt}=rig;
 const dx=short?'26,2':'52,3';
 const main=['rear','side','all'].includes(view),rear=view==='rear',small=mobile();
 if(main){
  if(wind){
   label(vane,-295,111,0,-1,'Флюгер','Направление · AS5600','top',-17);
   label(cups,0,-32,0,-1,'Анемометр','Три чашки · MT6701','top',27);
   label(gps,0,0,2,1,'AN181','GPS в крышке','inside',-16);
   if(!small)label(p,35,38,10,1,'Капсула Ø82','C3 и GY-50','inside',38)
  }else{
   if(dual)label(rig.watch,0,15.59,0,-1,'Часы','Сравнение с GPS','watch',-4);
   else label(f,-67,L,-19,-1,'Шкала','±'+dx+' мм','scale',-1);
   label(gps,0,0,2,1,'AN181','Керамика вверх','top',-9);
   label(c3,0,0,2,1,'C3 + GY-50','Верхний узел','top',24)
  }
  if(rear&&!dual)label(f,0,L*.61,-62,-1,'Стойка шкалы','Не качается','scale',3);
  else if(!small||!short)label(m,0,L*.58,8,1,'Рейка 20 × 10','Плечо '+(short?'500':'1 000')+' мм','side',0,2);
  if(!dual)label(f,-40,250,10,-1,'Упоры ±5°','На высоте 250 мм','stops',-5);
  else label(m,0,240,7,-1,'UART + USB','Жгут на рейке','joint',-6);
  if(!rear)label(s3,0,0,2,1,small?'S3 + BNO085':'S3 N16R8 + BNO085','Вращаются с рейкой','joint',-20);
  if(dual)label(rig.outer,0,0,55,-1,'Кардан',wind?'Крен и дифферент':'Одна ось свободна','joint',-9);
  else label(f,0,0,short?22:35,-1,short?'Петля':'Ось М6',short?'Штифт вдоль Z':'Две опоры и втулка','joint',-9);
  if(!small)label(m,0,-102,short?54:10,1,'Ручка','Ниже оси','joint',2,2);
  if(!small||!short)label(f,-192,-179,119,-1,'Струбцины','Фиксация к столу','base',16,2)
 }else if(view==='joint'&&dual){
  label(s3,0,0,2,1,'ESP32-S3','Движется с рейкой','joint',-10);
  label(imu,0,0,2,-1,'BNO085','На подвижной колодке','joint',-32);
  label(rig.outer,-52,8,56,-1,'Рамка','Крен · ось Z','joint',-12);
  label(m,16,10,12,1,'Держатель',wind?'Дифферент · ось X':'Вторая ось закреплена','joint',-18);
  label(f,0,0,explode?116:76,-1,explode?'4 болта М6':'Болт М6','Короткие цапфы','joint',13);
  label(f,21,-90,66,1,'Две опоры','Крепятся к доске','base',23);
  label(m,0,-105,4,-1,'Ручка','Низ цельной рейки','all',24)
 }else if(view==='joint'){
  label(s3,0,0,2,1,'ESP32-S3','N16R8 · USB–UART','joint',-12);
  label(imu,0,0,2,-1,'BNO085','Инерциальный датчик · SPI','joint',-18);
  label(f,0,0,short?22:34,1,short?'Штифт':'Болт М6',short?'Горизонтальная ось':'Шайба и гайка','joint',-8);
  label(f,-45,0,22,-1,short?'Полка':'Опоры','Неподвижно','joint',19);
  label(m,0,-106,short?54:11,-1,'Ручка','Качать вручную','all',0);
  label(f,156,-82,94,1,'Петля USB','Без натяжения','base',9)
 }else if((view==='top'&&!wind)||view==='scale'||view==='antenna'){
  if(dual&&view!=='antenna')label(rig.watch,0,15.59,0,-1,'Часы','Сравнить с GPS','watch',-18);
  else if(view!=='antenna')label(f,-59,L,-20,-1,'±'+dx+' мм','Неподвижная шкала','scale',-10);
  if(view!=='scale'||!wind)label(gps,0,0,2.4,1,'AN181','Пять проводов · G V T R P','antenna',-16);
  if(view!=='antenna'&&!wind){
   label(g,0,0,2,-1,'GY-50','Гироскоп · I²C','top',6);label(c3,0,0,2,1,'ESP32-C3','Данные GPS и гироскопа','top',6);
   if(view==='top')label(m,0,L-104,9,-1,'Жгут','UART, GND и USB','all',-15)
  }
  if(view==='antenna'){
   label(gps,9,0,-1.4,1,'Колодка','Остаётся свободной','top',35);
   label(gps,5.1,6.2,0,-1,'G · V · T · R · P','Точки пайки','top',-25)
  }
 }else if(view==='top'&&wind){
  label(vane,-325,198.5,0,-1,'Перо','Флюгер · AS5600','top',-45);
  label(vane,93,111,0,1,'Стрела','Откуда ветер','top',-64);
  label(p,-11.3,53,-112,-1,'Консоль','Вынос 168 мм','side',54);
  label(gps,0,0,2,-1,'AN181','В крышке','inside',-111);
  if(!small)label(p,35,38,18,1,'Ø82 мм','Показать платы','inside',33);
  label(cups,0,-33,0,-1,'Три чашки','Скорость · MT6701','inside',83)
 }else if(view==='inside'){
  label(gps,0,0,2,1,'AN181','Керамика вверх','antenna',-20);
  label(as,0,0,2,-1,'AS5600','Угол флюгера','inside',-18);
  label(g,0,0,2,-1,'GY-50','Гироскоп','inside',3);
  label(c3,0,0,2,1,'ESP32-C3','Одна плата на топе','inside',-9);
  label(mt,0,0,0,1,'MT6701','Обороты чашек','inside',32);
  label(cups,0,-32,0,-1,'Ступица','Три чашки','top',12)
 }else if(view==='stops'){
  label(f,-32,250,5,-1,'−5°','Мягкая кромка','all',-11);label(f,32,250,5,1,'+5°','Мягкая кромка','all',16);
  label(m,0,285,5,1,'20 × 10 мм','Жгут по лицу','all',-18)
 }else if(view==='watch'&&dual&&!wind){
  label(gps,0,0,2.4,1,'AN181','Керамикой вверх','antenna',-30);
  label(rig.watch,0,15.59,0,-1,'Часы','Рядом с GPS','watch',16);
  label(rig.watch,0,5,30,1,'Ремешок','Обхватывает полку','watch',50)
 }else if(view==='watch'){
  label(f,172,-180,-24,1,'Часы · контроль нуля','На неподвижной подошве','base',-39)
 }else if(view==='base'){
  if(!dual||wind)label(f,158,-180,-24,1,'Часы','Контроль нуля','watch',-50);
  label(f,-192,-180,118,-1,'Струбцина','У края стола','all',-38);
  if(dual)label(f,24,-95,66,1,'Опора','Всего две одинаковых','joint',-23);
  else label(f,82,-93,17,1,'Косынка','Связывает щит и подошву','all',-25);
  label(f,135,-196,79,1,'Подошва','Фанера','all',31)
 }
}
function drawLabels(){
 if(!labels)return;
 const compact=mobile(),lower=H-(compact?51:45),upper=compact?56:74,gap=compact?5:9;
 const mid=W/2,reach=clamp(W*(compact?.275:.236),compact?87:139,285);
 const p=V();
 for(const r of rows){
  p.copy(r.anchor).applyMatrix4(r.parent.matrixWorld).project(camera);
  r.x=(p.x+1)*W/2;r.y=(1-p.y)*H/2;
  const show=p.z<1&&p.z>-1&&r.x>2&&r.x<W-2&&r.y>upper-12&&r.y<lower+15;
  r.show=show;r.button.hidden=!show;r.path.style.display=r.dot.style.display=show?'':'none';
  if(!show)continue;
  if(!r.w){r.w=r.button.offsetWidth;r.h=r.button.offsetHeight}
  r.top=clamp(r.y+r.offset*(compact?.65:1)-r.h/2,upper,lower-r.h)
 }
 for(const s of [-1,1]){
  const list=rows.filter(r=>r.show&&r.side===s).sort((a,b)=>a.top-b.top);
  let y=upper;
  for(const r of list){r.top=Math.max(y,r.top);y=r.top+r.h+gap}
  y=lower;for(const r of list.slice().reverse()){r.top=Math.min(y-r.h,r.top);y=r.top-gap}
  for(const r of list){
   let edge=s<0?Math.min(mid-reach,r.x-(compact?18:39)):Math.max(mid+reach,r.x+(compact?18:39));
   const inset=compact?7:21;
   const safe=compact&&s>0&&r.top<167?48:(!compact&&s>0&&Math.abs(r.top-H/2)<82?72:inset);
   edge=s<0?Math.max(inset+r.w,edge):Math.min(W-safe-r.w,edge);
   // В ракурсе ветроузла оставляем перо, чашки, консоль и крышку открытыми.
   if(view==='top'&&wind&&r.button.firstChild.textContent==='AN181'){
    edge=clamp(r.x-(compact?20:62),inset+r.w,W-inset);
   }
   const left=s<0?edge-r.w:edge,cy=r.top+r.h/2,ax=edge-s*7;
   if(r.top<upper-1||r.top>lower||s*(edge-r.x)<-1&&Math.abs(cy-r.y)<r.h*.72){
    r.button.hidden=true;r.path.style.display=r.dot.style.display='none';continue
   }
   const elbow=ax-s*Math.min(26,Math.max(3,Math.abs(ax-r.x)*.35));
   r.button.style.transform='translate('+Math.round(left)+'px,'+Math.round(r.top)+'px)';
   r.path.setAttribute('d','M'+r.x.toFixed(1)+' '+r.y.toFixed(1)+'L'+elbow.toFixed(1)+' '+cy.toFixed(1)+'H'+ax.toFixed(1));
   r.dot.setAttribute('cx',r.x);r.dot.setAttribute('cy',r.y)
  }
 }
}
function animate(now){
 if(offline)return;
 requestAnimationFrame(animate);
 if(!visible){lastTime=0;return}
 // В покое кадры не перерисовываются. При воспроизведении фаза зависит от времени, а не от частоты кадров.
 if(!dirty&&!playing&&!move&&Math.abs(exploded-Number(explode))<.001)return;
 if(now-lastPaint<1000/45&&!move)return;
 const dt=lastTime?(now-lastTime)/1000:0;lastTime=now;lastPaint=now;
 if(playing){
  elapsed+=dt;phase=(phase+dt*pi/2)%(2*pi);angle=3*Math.sin(phase);telemetry()
 }
 if(move){
  const u=clamp((now-move.start)/430,0,1),t=u*u*(3-2*u);
  const a=new T.Spherical().setFromVector3(move.from),b=new T.Spherical().setFromVector3(move.to);
  let az=b.theta-a.theta;if(az>pi)az-=2*pi;if(az<-pi)az+=2*pi;
  controls.target.copy(move.a).lerp(move.b,t);
  camera.position.setFromSphericalCoords(a.radius+(b.radius-a.radius)*t,a.phi+(b.phi-a.phi)*t,a.theta+az*t).add(controls.target);
  controls.update();if(u===1)move=null
 }
 const aim=Number(explode);
 if(Math.abs(exploded-aim)>.001)exploded=reduce?aim:exploded+Math.sign(aim-exploded)*Math.min(Math.abs(aim-exploded),Math.max(.035,dt*2.7));
 rig.update(angle,elapsed,exploded,pitch,locked);
 if(!lastTime||dirty||!playing||now-(animate.shadowTime||0)>110){renderer.shadowMap.needsUpdate=true;animate.shadowTime=now}
 renderer.render(scene,camera);drawLabels();dirty=false;
 document.documentElement.dataset.ready='true'
}
for(const button of all('[data-rig]'))button.addEventListener('click',()=>{
 const next=button.dataset.rig;$('variants').open=false;if(next===rigKey())return;
 short=next==='b';dual=next==='c';locked=false;build()
});
document.addEventListener('pointerdown',e=>{if(!$('variants').contains(e.target))$('variants').open=false});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('variants').open=false});
$('neutral').addEventListener('click',neutral);
$('comparison').addEventListener('click',e=>{
 e.preventDefault();wind=dual&&!wind;dual=true;short=false;view='watch';locked=false;build()
});
for(const button of all('[data-wind]'))button.addEventListener('click',()=>{
 const next=button.dataset.wind==='1';if(next===wind)return;wind=next;
 if(view==='inside'||view==='antenna')view='top';build()
});
for(const button of all('[data-view]'))button.addEventListener('click',()=>preset(button.dataset.view));
for(const button of all('[data-angle]'))button.addEventListener('click',()=>manual(Number(button.dataset.angle)));
$('play').addEventListener('click',()=>setPlaying(!playing));$('tilt').addEventListener('input',e=>manual(Number(e.target.value)));
$('home').addEventListener('click',()=>preset('all'));$('plus').addEventListener('click',()=>zoom(.76));$('minus').addEventListener('click',()=>zoom(1/.76));
$('labels').addEventListener('click',()=>{labels=!labels;state();dirty=true});
$('cut').addEventListener('click',()=>{
 if(wind&&view!=='joint')preset(view==='inside'?'top':'inside');
 else {const open=!explode;if(dual&&open)neutral();explode=open;preset('joint',true)}
});
if(!document.documentElement.requestFullscreen)$('full').hidden=true;
else $('full').addEventListener('click',async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch(_){$('full').hidden=true}
});
canvas.addEventListener('keydown',e=>{
 if(e.key==='Home')preset('all');else if(e.key==='+')zoom(.8);else if(e.key==='-')zoom(1.25);
 else if(e.key===' '){e.preventDefault();setPlaying(!playing)}
});
document.addEventListener('visibilitychange',()=>{visible=!document.hidden;lastTime=0;dirty=true});
try{setup();setPlaying(playing);requestAnimationFrame(animate)}
catch(error){console.warn('3D: статичный режим.',error);fallback()}
})();
