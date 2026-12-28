(function screens(){
  'use strict';
  const M = O8Screens;
  const $ = sel => document.querySelector(sel);
  const number = (n, precision = 2) => Number(n.toFixed(precision)).toLocaleString('ru-RU');
  const dim = ({ w, h }) => `${number(w)} × ${number(h)}`;
  const oldMaskX = 10.4, lost = oldMaskX - M.image.x;
  const boltR = M.bolt.flat / Math.sqrt(3);
  const gap = M.bolt.small[1] - boltR - M.small.y - M.small.h;
  const dark = '#183642', blue = '#2265a0', teal = '#007671', green = '#3b734a';
  const red = '#b94527', amber = '#9b5b13', gray = '#536a79', pale = '#b0c1c8';
  const shell = `stroke="${dark}" stroke-width=".55" fill="white" rx="6"`;
  const glass = `stroke="${blue}" stroke-width=".36" fill="none"`;
  const windowEdge = `stroke="${gray}" stroke-width=".25" stroke-dasharray="3 .7 .5 .7" fill="none"`;
  const maskEdge = `stroke="${dark}" stroke-width=".25" fill="none"`;
  const active = `stroke="${teal}" stroke-width=".36" fill="#eff9f7"`;
  const pcb = `stroke="${green}" stroke-width=".42" stroke-dasharray="2 1" fill="#eaf3e9" fill-opacity=".92"`;
  const old = `stroke="${red}" stroke-width=".33" stroke-dasharray=".65 .9" fill="none"`;
  const outline = `stroke="${gray}" stroke-width=".34" fill="none"`;
  const ribbon = `stroke="${amber}" stroke-width=".34" fill="#fbe8c7"`;
  const rect = (x,y,w,h,attrs) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" ${attrs}/>`;
  const circle = (x,y,r,attrs) => `<circle cx="${x}" cy="${y}" r="${r}" ${attrs}/>`;
  const line = (x,y,u,v,color=gray,width=.25,attrs='') =>
    `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${color}" stroke-width="${width}" ${attrs}/>`;
  const text = (x,y,str,size=3.45,color=dark,weight=400,anchor='start',attrs='') =>
    `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}" ${attrs}>${str}</text>`;
  const center = (x,y,str,size,color,weight) => text(x,y,str,size,color,weight,'middle');
  const lines = (x,y,items,step=5.1,size=3.42,color=dark) =>
    items.map((s,i)=>text(x,y+i*step,s,size,color)).join('');
  const repeat = (n,fn) => Array.from({length:n}, (_,i)=>fn(i)).join('');
  const svg = (viewBox,title,body) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" role="img" aria-label="${title}" font-family="Arial, sans-serif"><title>${title}</title>${body}</svg>`;
  const group = (name,body) => `<g class="${name}">${body}</g>`;
  const moved = (x,y,str) => `<g transform="translate(${x} ${y})">${str}</g>`;

  // The models count up from bottom left. The SVG stays front-facing: invert Y, never X.
  function geometry(large, id) {
    const [W,H] = large ? [120,196] : [98,108];
    const b = large ? M.big : M.small;
    const g = large ? M.panel : M.weact;
    const [pcX,pcY,pcW,pcH] = large ? M.pc : M.weact.pc;
    const im = large ? M.image : M.weact.image;
    const [l,bottom,r,t] = large ? M.mask : M.weact.mask;
    const box = ({x,y,w,h},attr) => rect(x,H-y-h,w,h,attr);
    const label = (x,y,...rest) => center(x,H-y,...rest);
    const [cx,cy] = large ? M.bolt.large : M.bolt.small;
    const hex = repeat(6,i=>{
      const a = i*Math.PI/3 + Math.PI/6;
      return `${cx+boltR*Math.cos(a)},${H-cy-boltR*Math.sin(a)} `;
    });
    let front = box(g,`${glass} data-size="panel" ${large?'':'rx="1.2"'}`) +
      rect(pcX,H-pcY-pcH,pcW,pcH,`${windowEdge} data-size="pc"`) +
      rect(l,H-t,r-l,t-bottom,`${maskEdge} data-size="mask"`) +
      box(im,`${active} data-size="image"`);
    let back = `<polygon points="${hex}" stroke="${gray}" stroke-width=".4" fill="${large?'#f0f3f5':`url(#hatch-${id})`}"/>` +
      circle(cx,H-cy,10.5,`fill="white" stroke="${gray}" stroke-width=".36" data-size="bore"`) +
      label(cx,cy+(large?3.5:1),'M36',3.65,gray,700) + label(cx,cy-(large?1:3.6),'Ø 21',3.18,gray) +
      box(b,`${pcb} data-size="control"`);
    if(large){
      const f=M.flex, a=M.adapter;
      front += rect(im.x,H-im.y-im.h,lost,im.h,`fill="url(#hatch-${id})" data-size="lost"`) +
        line(oldMaskX,H-im.y-im.h,oldMaskX,H-im.y,red,.38,'stroke-dasharray="1 .8"') +
        line(oldMaskX+1,H-152,24,H-152,red,.32) +
        text(26,H-150.8,`Прежде закрыто ${number(lost)} мм`,3.55,red,600) +
        label(60,139,`Поле ${dim(im)}`,3.75,teal,600) +
        circle(20,H-180,2.6,outline) + text(25,H-178.9,'RGB',3.1,gray,600) +
        circle(100,H-178.15,3.1,outline) + text(94,H-177.1,'BH1750',3.1,gray,600,'end');
      back += label(60,45,'Плата управления',4.6,green,700) +
        label(60,37,`${dim(b)} мм`,4.1,green) + label(60,26,'PCA9555D   /   3,3 В',3.7,green) +
        box(a,`${pcb} data-size="adapter"`) +
        repeat(8,i=>line(a.x-8,H-f.y+(i-3.5)*2.54,a.x,H-f.y+(i-3.5)*2.54,green,.4)) +
        label(a.x+18,f.y+1,'DESPI-C02',3.8,green,700) +
        label(a.x+18,f.y-4,dim(a),3.22,green) +
        rect(a.x+a.w-5,H-f.y-8.5,5,17,outline) +
        rect(M.tip+f.stiff,H-f.y-f.neck/2,f.x+f.lead+f.r-M.tip-f.stiff,f.neck,ribbon) +
        rect(M.tip,H-f.y-f.width/2,f.stiff,f.width,`fill="#c9dbeb" stroke="${blue}" stroke-width=".28"`) +
        line(f.pocket,H-f.top,f.pocket,H-f.bottom,amber,.42,'stroke-dasharray="1 .7"') +
        line(95,H-71.5,114,H-71.5,amber,.28) + line(114,H-71.5,114,H-f.y+f.neck/2,amber,.28) +
        text(93,H-70.3,'Шлейф справа',3.42,amber,700,'end');
    }else{
      // PCBLIB.epd42 dimensions; the eight-pin connector is on the far face.
      front += rect(3.15,H-8.95-78.3,91.7,78.3,`fill="none" stroke="${blue}" stroke-width=".2" stroke-dasharray="1 1"`) +
        [5.4,92.6].map(x=>[5.3,90.4].map(y=>circle(x,H-y,1.6,glass)).join('')).join('') +
        repeat(4,i=>repeat(2,j=>circle(49-4.33+i*2.54,H-47.85-43.75+j*2.54,.475,glass))) +
        circle(15,H-98,2.6,outline) + text(20,H-96.9,'RGB',3.1,gray,600);
      back += rect(9,H-82,80,70,old) +
        rect(49.33-8.1,H-69.75-3.65,16.2,7.3,`fill="white" stroke="${amber}" stroke-width=".32"`) +
        repeat(8,i=>line(49.33+(i-3.5)*1.25,H-71.5,49.33+(i-3.5)*1.25,H-68,amber,.45)) +
        line(57.43,H-69.75,72.5,H-69.75,amber,.28) +
        text(74,H-68.6,'8 жил',3.2,amber,700) +
        label(49,16,`Макетка ${dim(b)}`,4,green,700) +
        line(49,H-29,66,H-29,green,.34) +
        line(49,H-cy+boltR,66,H-cy+boltR,gray,.26) +
        line(66,H-29,66,H-33.8,green,.26) +
        text(67,H-32.8,`≈ ${number(gap)} мм`,3.12,green,700);
    }
    const dims = line(0,-5,W,-5,gray,.2) + line(0,-7,0,-2) + line(W,-7,W,-2) +
      rect(W/2-14,-8,28,5.6,'fill="white"') + center(W/2,-3.9,`${W} мм`,3.45,gray,600) +
      line(-5,0,-5,H,gray,.2) + line(-7,0,-2,0) + line(-7,H,-2,H) +
      rect(-8,H/2-12,6,24,'fill="white"') +
      text(-3.9,H/2,`${H} мм`,3.45,gray,600,'middle',`transform="rotate(-90 -3.9 ${H/2})"`);
    const hatch = `<defs><pattern id="hatch-${id}" width="2.6" height="2.6" patternUnits="userSpaceOnUse"><rect width="2.6" height="2.6" fill="#fff3ee"/><path d="M0 2.6 L2.6 0" stroke="${red}" stroke-width=".25"/></pattern></defs>`;
    return hatch + rect(0,0,W,H,`${shell} data-size="case"`) + dims +
      label(W/2,H-7,'▲  ВЕРХ',3.35,dark,700) + group('part-front',front) + group('part-back',back);
  }

  function sheetTop(large){
    return text(10,12,`OPEN 800   /   М5     •     ПРОБА А     /     ${large?'01':'02'} ИЗ 02`,3.5,teal,700) +
      text(10,22,large?'Правый блок   ·   7,5″':'Левый блок   ·   4,2″',7.05,dark,700) +
      text(10,29.3,'Вид спереди. Не зеркалить. Все размеры в миллиметрах.',3.6) +
      center(172,12,'Контроль 50 мм',3.58,dark,700) +
      line(147,19,197,19,dark,.38,'data-size="scale"') +
      repeat(11,i=>line(147+i*5,19-(i%2?.1:1.75),147+i*5,19+1.75,dark,i%2?.22:.34)) +
      center(172,28,'А4   /   100 %   /   1:1',3.8,teal,700) + line(10,34,200,34,dark,.42);
  }
  function sheetKey(large){
    const x=large?144:123;
    const [,,w,h]=large?M.pc:M.weact.pc;
    const [l,b,r,t]=large?M.mask:M.weact.mask;
    const items=[
      [dark,'',large?'Корпус 120 × 196':'Корпус 98 × 108'],
      [blue,'',large?`Стекло ${dim(M.panel)}`:`Плата WeAct ${dim(M.weact)}`],
      [gray,'3 .7 .5 .7',`Вставка ${dim({w,h})}`],
      [dark,'',`Окно ${dim({w:r-l,h:t-b})}`],
      [teal,'',`Поле ${dim(large?M.image:M.weact.image)}`],
      [green,'2 1','Платы за экраном']
    ];
    return text(x,45,'Границы на листе',4.05,dark,700) +
      items.map(([color,dash,label],i)=>line(x,52+i*7.1,x+8,52+i*7.1,color,i===3?.24:.48,dash?`stroke-dasharray="${dash}"`:'') +
        text(x+10.5,53.15+i*7.1,label,3.31)).join('') + line(x,95,199,95,pale);
  }
  function sheetRight(){
    const f=M.flex;
    return text(144,103,'Штриховка слева',3.95,red,700) +
      lines(144,110,[`Старая маска скрывала ${number(lost)} мм.`,'В новом окне вокруг поля','по 0,64 мм. Это расчёт,','а не допуск на резку.']) +
      text(144,136,'Шлейф без сгиба',3.95,dark,700) +
      rect(145,143,f.length-f.stiff,f.width,ribbon) +
      rect(145+f.length-f.stiff,143,f.stiff,f.width,`stroke="${blue}" stroke-width=".32" fill="#dbe8f5"`) +
      line(145,160,169,160,gray,.22,'data-size="fpc-length"') + line(145,158,145,162) + line(169,158,169,162) +
      center(157,165,`${f.length} мм`,3.3,gray,600) +
      lines(173,148,['Усилитель',`${f.stiff} мм`],5,3.25,blue) +
      lines(144,173,['Усилитель входит в длину.','24 контакта, шаг 0,5 мм.','Здесь показана ширина','конца, не всей ленты.']) +
      text(144,199,'Проверка по высоте',3.95,dark,700) +
      lines(144,206,['Измерьте DESPI-C02 сбоку','вместе с разъёмом: между','крайними точками сверху','и снизу. Не разбирайте.']) +
      line(144,234,184,234,gray,.28) + text(187,234,'мм',3.75) +
      line(10,249,200,249,pale) + text(10,257,'Шлейф выходит справа. Не сгибать по рисунку.',4.4,amber,700) +
      lines(10,264,['Совместите углы стекла с синим контуром. Для проверки адаптера используйте отдельный контур на листе 2.',
        'Стекло и поле — по чертежу GDEY075T7. Корпус, окно, расположение плат и путь шлейфа — проба А.',
        'Адаптер и головка М36 показаны в проекции. Проверьте зазор по высоте с учётом штекера и проводов.'],5.6,3.48);
  }
  function sheetLeft(){
    const m=M.small;
    const holes=repeat(32,c=>repeat(9,r=>circle(17+m.w/2+(c-15.5)*2.54,182+m.h/2+(r-4)*2.54,.47,`fill="none" stroke="${green}" stroke-width=".16"`)));
    return text(123,103,'Старая макетка',4,red,700) +
      lines(123,110,['Пунктир 80 × 70 перекрывал головку','М36. Штриховка показывает, где','раньше мешал болт. В пробе А','макетка расположена ниже него.']) +
      text(123,136,'Сверить по образцу',4,dark,700) +
      lines(123,143,['Плата, отверстия, стекло и разъём —','размеры модели, не замер модуля.',`До головки в проекции ≈ ${number(gap)} мм.`]) +
      line(10,163,200,163,pale) +
      text(10,171,'Отдельные контуры для примерки   /   1:1',4.4,dark,700) +
      text(17,178,`Макетка ${dim(m)} · проба А`,3.5,green,700) +
      rect(17,182,m.w,m.h,`fill="white" stroke="${green}" stroke-width=".37" data-size="perf"`) + holes +
      text(128,178,'DESPI-C02 · правый блок',3.5,green,700) +
      rect(134,182,M.adapter.w,M.adapter.h,`fill="white" stroke="${green}" stroke-width=".37" data-size="despi"`) +
      repeat(8,i=>line(126,193+(i-3.5)*2.54,134,193+(i-3.5)*2.54,gray,.4)) +
      rect(170,184.5,5,17,outline) + center(152,194.2,'41 × 22',4.2,green,700) +
      text(178,194,'FPC',3.35,gray,600) +
      lines(17,214,['Сетка 32 × 9 с шагом 2,54 — ориентир.','Сверьте с платой, не сверлите по рисунку.'],5.2,3.4) +
      lines(122,214,['Габарит платы без выступов.','Штыри и гнездо показаны условно.'],5.2,3.4) +
      line(10,227,200,227,pale) +
      text(10,235,'Совмещайте с синим контуром плату WeAct, а не стекло.',4.25,dark,700) +
      lines(10,243,['Два ряда контактов должны быть сверху. Проверьте четыре угловых отверстия и границы изображения.',
        'Сбоку оцените место под разъём, провода и выводы. Не обрезайте штыри для совпадения с 3D-моделью.'],5.6,3.48) +
      text(10,260,'8 контактов на WeAct ≠ 10 жил кабеля блока',4.25,amber,700) +
      lines(10,267,['Сверяйте съёмный жгут по надписям на тыле без питания. У WeAct SDA и SCL относятся к SPI, не к I²C.',
        'WeAct уже показывал данные датчиков от 3V3 ESP32. Оставить 3,3 В. Не подавать 5 В и не менять перемычки.'],5.6,3.48);
  }
  function sheet(large){
    const name=large?'Правый блок 7,5″':'Левый блок 4,2″';
    const footer=line(10,280,200,280,dark,.4) +
      text(10,286,`М5   /   28.12.2026    ·    ${large?'GDEY075T7':'WeAct'}    ·    Только примерка без питания. Не сверлить.`,3.45,dark,700) +
      text(200,286,large?'01 / 02':'02 / 02',3.45,teal,700,'end');
    return svg('0 0 210 297',`${name}, лист А4 1:1`,sheetTop(large)+moved(17,46,geometry(large,large?'75':'42'))+
      sheetKey(large)+(large?sheetRight():sheetLeft())+footer);
  }

  function display(side) {
    const large=side==='right';
    $('#drawing').innerHTML=svg(large?'-10 -10 133 210':'-10 -10 111 122',
      large?'Правый блок, шлейф справа':'Левый блок, макетка ниже болта', geometry(large,'live'));
    for(const button of document.querySelectorAll('[data-side]')){
      const selected=button.dataset.side===side;
      button.setAttribute('aria-pressed',String(selected));
      $('#'+button.dataset.side).hidden=!selected;
    }
  }
  $('#pages').innerHTML=sheet(true)+sheet(false);
  $('#print').disabled=false;
  $('#print').addEventListener('click',()=>window.print());
  $('#lost').textContent=number(lost);
  $('#gap').textContent=number(gap);
  for (const button of document.querySelectorAll('[data-side]')) {
    button.addEventListener('click',()=>display(button.dataset.side));
  }
  for(const button of document.querySelectorAll('button[data-view]')){
    button.addEventListener('click',()=>{
      $('#drawing').dataset.view=button.dataset.view;
      for(const other of document.querySelectorAll('button[data-view]')){
        other.setAttribute('aria-pressed',String(button===other));
      }
    });
  }
  display(['#left','#fit42','#weact'].includes(location.hash)?'left':'right');

  const purposes=[
    'Питание 5 В своей ветви. Не вход DESPI-C02.',
    'Общий провод.',
    'SPI: такт SCK, на WeAct — SCL.',
    'SPI: данные MOSI, на WeAct — SDA.',
    'SPI: выбор экрана CS.',
    'Данные или команда D/C.',
    'I²C: данные местных устройств.',
    'I²C: такт местных устройств.',
    'Присутствие блока: PRES соединяется с GND в блоке.',
    'Событие INT от PCA9555; на основной плате сюда же приходит FAULT от ключа питания.'
  ];
  $('#harness').innerHTML=M.cable.map(([a,b],i)=>`<tr><td>${i+1}</td><td>${a}</td><td>${b}</td><td>${purposes[i]}</td></tr>`).join('');
  const example = {right:[70,15],left:[50,15]};
  function recalc(card,side){
    const inputs=[...card.querySelectorAll('input')];
    const values=inputs.map(item=>{
      const valid=item.validity.valid && item.value.trim()!=='';
      item.setAttribute('aria-invalid',String(!valid));
      return valid ? item.valueAsNumber : NaN;
    });
    const output=card.querySelector('.result');
    if(!values.every(Number.isFinite)){
      output.innerHTML='<span class="alert">Укажите оба тока в мА, не меньше нуля.</span>';
      return;
    }
    const [local,aux]=values;
    const {sum,cob,margin,mW}=M.budget(side,local,aux,M.power.volts);
    const limit=M.power.threshold;
    const width=Math.max(limit,sum);
    const bars=[cob,local,aux].map(n=>`<i style="width:${100*n/width}%"></i>`).join('');
    const distance=margin>0?`До ${limit} мА: ${number(margin)} мА`:
      (margin<0?`Выше ${limit} мА на ${number(-margin)} мА`:`Достигнут порог ${limit} мА`);
    output.innerHTML=`<span>${number(cob)} + ${number(local)} + ${number(aux)} = <strong>${number(sum)} мА</strong></span>
      <div class="meter" aria-hidden="true">${bars}</div>
      <b class="${margin<=0?'alert':''}">${distance}</b>
      <p class="${mW>=600?'alert':''}">Потери на стабилизаторе: ≈ ${number(mW)} мВт.${mW>=600?' Достигнут или превышен абсолютный предел 600 мВт для ME6211C33M5G-N.':''}</p>`;
  }
  function reset(){
    $('#totals').innerHTML='';
    for(const [side,[v1,v2]] of Object.entries(example)){
      const card=document.createElement('article');
      const name=side==='right'?'Справа · QB5':'Слева · QS5';
      card.innerHTML=`<h3>${name}</h3>
        <label>Нагрузка 3,3 В, мА<input type="number" step="any" min="0" required inputmode="decimal" value="${v1}" id="${side}-local"></label>
        <label>Прочее от 5 В, мА<input type="number" step="any" min="0" required inputmode="decimal" value="${v2}" id="${side}-aux"></label>
        <div class="result" aria-live="polite"></div>`;
      card.addEventListener('input',()=>recalc(card,side));
      $('#totals').append(card);
      recalc(card,side);
    }
  }
  reset();
  $('#reset').addEventListener('click',reset);
})();
