/* Open800 • nominal millimetres, assembly frame of flyuger.scad. */
window.Open800GPS=function(T,lib){
 const V=(...a)=>new T.Vector3(...a), set=(o,label)=>{o.userData.label=label;return o};
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.52});
 function box(g,x,y,z,w,d,h,c,label){const m=set(new T.Mesh(new T.BoxGeometry(w,d,h),mat(c)),label);m.position.set(x,y,z);g.add(m);return m}
 const gps=lib.an181(), plug=[],tab=new T.Group(),loom=new T.Group();
 gps.traverse(m=>{if(/вилка с проводами|^провод (TX|RX|GND|VCC)/.test(m.userData.label||''))plug.push(m)});
 plug.forEach(o=>o.parent.remove(o));
 gps.position.set(26,0,81.8);gps.rotation.z=-Math.PI/2;gps.name='AN181';
 const backing=new T.Group();box(backing,26,3.1,80,12,9,.8,0x939ba6,'Прокладка 0,8 мм под экраном корпуса AN181, не на антенне');
 const name='Плата топа v7 · выступ 9,3 × 8,9 мм · прототип, не в заказ';
 box(tab,-26.35,8.5,59.45,9.3,1.6,8.9,0x10694e,name);
 box(tab,-27.68,6.43,59.61,5.08,2.54,7.62,0x24262a,'T6 · два ряда, шаг 2,54 мм; шестое место без штырька');
 for(const [z,s,c] of [[56.8,'R11 · 220 Ом',0x342f32],[61.6,'C3 · 100 нФ',0xb28f55]]){
   box(tab,-23.15,7.16,z,1.25,1.08,2,c,s);
   for(const side of [-1,1])box(tab,-23.15,7.15,z+side*.92,1.35,1.1,.42,0xcacdd0,s);
 }
 const wires=[
  ['G',1,33.9,-8.2,0x1e222b,'GND топа'],['V',2,30.5,-8.2,0xe64235,'3V3S · 3,3 В'],
  ['T',3,33.9,-5.1,0x12ab8c,'TX GPS → GPIO3'],['R',4,32.2,-5.1,0x3780f6,'RX GPS ← R11 ← GPIO4'],
  ['P',5,30.5,-5.1,0xe0a522,'PPS → GPIO0']];
 for(const [k,n,x,y,c,d] of wires){
   const X=-28.95+(n%2===0?2.54:0),Z=62.15-2.54*Math.floor((n-1)/2);
   const desc='T6.'+n+' · '+k+' · '+d+' · цвет условный';
   box(tab,X,8.6,Z,1.72,2.05,1.72,0xc7a158,desc);
   box(tab,X,2.25,Z,.64,13,.64,0xd1a85b,desc);
   box(tab,X,-1.7,Z,2.44,13.55,2.44,0x202730,desc);
   box(tab,X,-7.75,Z,2.33,1.12,2.5,c,desc);
   box(loom,x,y,81.54,1.25,1.3,.52,0xc6ced4,desc);
   const lane=[0,-16,-13,-16,-13,-16][n],level=Z;
   const pts=[[x,y,81.4],[x,y,71],[x,y,66],[x-1,y-1.6,63.4],[29,lane,level],[18,lane,level],[-17,lane,level],[X+2,lane,Z],[X,lane+1,Z],[X,-8.25,Z]];
   const curve=new T.CatmullRomCurve3(pts.map(a=>V(...a)),false,'centripetal');
   loom.add(set(new T.Mesh(new T.TubeGeometry(curve,84,.7,9,false),mat(c)),desc));
 }
 set(gps,'GPS QUESCAN AN181 · антенна вверх · пять паяных выводов, не штатная вилка');
 tab.name='T6';loom.name='G V T R P';set(tab,name);set(loom,'Жгут AN181 · путь примерный, длину и изгибы проверить до вклейки');
 return {gps,tab,loom,backing};
};
