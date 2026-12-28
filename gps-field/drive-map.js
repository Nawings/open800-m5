// The same 464 x 400 crop and byte alignment as City.h. No device or phone location.
(() => {
 const panel=document.querySelector('#nnPanel'),ctx=panel.getContext('2d'),text=document.querySelector('#nnText');
 const places=[['Геологов',56.24687,43.98475],['Автозавод',56.246,43.86],['Канавино',56.318,43.94],['Сормово',56.354,43.868],['Нижний Новгород']];
 const atlas=new Image(),city=new Image();let selected=0;
 function render(){
   const [title,lat,lon]=places[selected],whole=lat===undefined,img=whole?city:atlas;
   if(!img.complete||!img.naturalWidth)return;
   let x=0,y=0;
   if(!whole){
     const scale=464*8/7.2;
     x=Math.max(0,Math.min(3712-464,Math.floor(((lon/360+.5)*4096-2544.2257777777777)*scale)-232))&~7;
     y=Math.max(0,Math.min(3200-400,Math.floor(((.5-Math.asinh(Math.tan(lat*Math.PI/180))/(2*Math.PI))*4096-1266.6047568334368)*scale)-200));
   }
   ctx.imageSmoothingEnabled=false;
   ctx.drawImage(img,x,y,464,400,0,0,464,400);
   if(!whole){
     ctx.fillStyle='white';ctx.fillRect(0,382,64,18);ctx.fillStyle='black';ctx.fillRect(8,392,48,3);
     for(const a of [8,55])ctx.fillRect(a,385,2,10);
   }
   text.textContent=title+(whole?' · обзор, шкала 5 км':' · 8×, шкала 500 м');
   panel.setAttribute('aria-label',text.textContent);
 }
 for(const button of document.querySelectorAll('[data-nn]'))button.addEventListener('click',()=>{
  selected=Number(button.dataset.nn);
  for(const btn of document.querySelectorAll('[data-nn]'))btn.setAttribute('aria-pressed',String(btn===button));
  render();
 });
 city.onload=atlas.onload=render;city.onerror=atlas.onerror=()=>{text.textContent='Не удалось загрузить карту.'};
 city.src='nn-city.png';atlas.src='nn-roads.png';
})();