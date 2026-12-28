'use strict';
const byId=id=>document.getElementById(id);
const show=(id,list,render)=>{byId(id).innerHTML=list.map(render).join('')};
show('actions',plan.next,([role,name,task],i)=>`<article class="box next"><span>0${i+1}</span><div><div class="code">${role}</div><h3>${name}</h3><p>${task}</p></div></article>`);
show('schedule',plan.items,([when,id,phase,name,role,task,done,kind],i)=>`<details class="row ${kind}" id="w${id}" ${i===0?'open':''}><summary><span class="date"><small>${id}</small> ${when}</span><span><span class="code">${phase}</span>${name}</span></summary><div class="body"><p><b>Кто:</b> ${role}</p><p>${task}</p><p><b>Результат:</b> ${done}</p></div></details>`);
show('gates',plan.gates,([name,state,evidence,needed,url,label],i)=>`<details id="g${i+1}" ${i===0?'open':''}><summary><span class="flag">${state}</span><span>${i+1}. ${name}</span></summary><div class="body"><p>${evidence}</p><p><b>До заказа:</b> ${needed}</p><a href="${url}">${label} →</a></div></details>`);
show('stock',plan.stock,([name,tag,task])=>`<article class="box"><div class="code">${tag}</div><h3>${name}</h3><p>${task}</p></article>`);
show('scope',plan.scope,([name,task])=>`<article class="box"><h3>${name}</h3><p>${task}</p></article>`);
show('risks',plan.risk,([name,task])=>`<details><summary>${name}</summary><div class="body"><p>${task}</p></div></details>`);
show('links',plan.refs,([url,label])=>`<a href="${url}">${label} ↗</a>`);
const rows=[...document.querySelectorAll('.row')],filters=[...document.querySelectorAll('[data-filter]')],expand=byId('expand');
function refresh(){
 const shown=rows.filter(el=>!el.hidden),all=shown.every(el=>el.open);
 byId('count').textContent=shown.length+' из '+rows.length+' этапов';
 expand.textContent=all?'Свернуть всё':'Раскрыть всё';expand.setAttribute('aria-expanded',String(all));
}
function select(name){
 filters.forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.filter===name)));
 rows.forEach((el,i)=>el.hidden=!({all:true,gate:el.classList.contains('gate'),winter:i<4,finish:i>=9})[name]);
 refresh();
}
filters.forEach(x=>x.addEventListener('click',()=>select(x.dataset.filter)));
rows.forEach(x=>x.addEventListener('toggle',refresh));
expand.addEventListener('click',()=>{const v=expand.getAttribute('aria-expanded')!=='true';for(const el of rows)if(!el.hidden)el.open=v;refresh()});
function anchor(){const el=byId(location.hash.slice(1));if(!el)return;if(el.matches('details')){if(el.hidden)select('all');el.open=true}requestAnimationFrame(()=>el.scrollIntoView())}
select('all');anchor();window.addEventListener('hashchange',anchor);
let saved;
window.addEventListener('beforeprint',()=>{if(saved)return;saved=[...document.querySelectorAll('details')].map(el=>[el,el.open,el.hidden]);for(const [el] of saved){el.hidden=false;el.open=true}});
window.addEventListener('afterprint',()=>{for(const [el,open,hidden] of saved||[]){el.open=open;el.hidden=hidden}saved=null;refresh()});
byId('print').addEventListener('click',()=>window.print());
