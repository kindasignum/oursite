/* ═════════ Новый год + КБЖУ (надстройка) ═════════ */
function ls(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}}
function lw(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function n0(v){return Math.round(v)}
function n1(v){return String(Math.round(v*10)/10)}
function rByT(t){return R.filter(function(r){return r.t===t})[0]}
function selOpts(a,v){return a.map(function(x){return'<option value="'+x[0]+'"'+(String(x[0])===String(v)?' selected':'')+'>'+x[1]+'</option>'}).join('')}
function ru(a,b){return a.localeCompare(b,'ru')}
function mq(q,m){q=unesc(q);var p=pq(q);if(!p||m===1)return q;return+(p.n*m).toFixed(2)+(p.u?' '+p.u:'')}
function agg(L){var o={},ks=[];L.forEach(function(x){var a=o[x.k];if(!a){a=o[x.k]={s:{},raw:[]};ks.push(x.k)}var p=pq(unesc(x.q));if(!p){a.raw.push(unesc(x.q));return}
 var u=UF[p.u],key=u?u[0]:p.u,f=u?u[1]:1;a.s[key]=(a.s[key]||0)+p.n*f*x.mul});
 return ks.map(function(k){var a=o[k],t=[];Object.keys(a.s).forEach(function(u){var v=a.s[u];t.push(u==='m'?(v>=1000?+(v/1000).toFixed(2)+' кг':n0(v)+' г'):u==='v'?(v>=1000?+(v/1000).toFixed(2)+' л':n0(v)+' мл'):u==='c'?+v.toFixed(2)+' шт':+v.toFixed(2)+' '+u)});return{k:k,q:t.concat(a.raw).join(' + ')}})}

/* ───── Новый год ───── */
var NY=ls('ny',null),nyFo=0;
if(!NY)NY={id:3,off:'',chk:{'рыба':1},items:[{id:1,r:'Греческий салат',mul:2},{id:2,r:'Запечённая рыба',mul:2},{id:3,t:'Оливье',mul:1,n:[{k:'картофель',q:'1 кг'},{k:'морковь',q:'3 шт'},{k:'яйца',q:'6 шт'},{k:'огурцы',q:'3 шт'}],s:'Сварить овощи и яйца, остудить, нарезать кубиком, заправить.'}]};
NY.open=NY.open||{};
function nySave(){lw('ny',NY)}
function season(){var d=new Date();return''+(d.getMonth()>=10?d.getFullYear():d.getFullYear()-1)}
function nyVis(){var d=new Date(),m=d.getMonth(),s=m===11||(m===10&&d.getDate()>=15)||(m===0&&d.getDate()<=15);return NY.off!==season()&&(s||NY.items.length>0)}
function dishIngs(it){var r=it.r?rByT(it.r):null;return it.r?(r?r.n:[]):it.n}
function parseIng(t){return t.split('\n').map(function(l){l=l.trim();if(!l)return null;var m=l.match(/^(.+?)(?:\s+[-—–]\s+|\s*[:—–,]\s*)(.+)$/)||l.match(/^(.+?)\s+(\d[\d.,]*\s*[^\d\s]*)$/);return m?{k:esc(m[1].trim().toLowerCase()),q:esc(m[2].trim())}:{k:esc(l.toLowerCase()),q:'1'}}).filter(Boolean)}
function renderNY(){var p=$('v-ny');NY.items=NY.items.filter(function(it){return!it.r||rByT(it.r)});
 var L=[];NY.items.forEach(function(it){dishIngs(it).forEach(function(x){L.push({k:x.k,q:x.q,mul:it.mul||1})})});
 var A=agg(L),d=new Date(),y=d.getMonth()===0?d.getFullYear():d.getFullYear()+1,days=Math.ceil((new Date(y,0,1)-d)/864e5),
 rows=A.map(function(a,i){var dn=NY.chk[a.k];return[dn,'<div class="li'+(dn?' done':'')+'"><input type="checkbox" data-c="'+i+'"'+(dn?' checked':'')+' style="width:auto;margin:0"><span style="flex:1">'+a.k+' — '+a.q+(PAN.some(function(x){return x.k===a.k})?' <span class="hint">есть дома</span>':'')+'</span></div>']}),
 need=rows.filter(function(r){return!r[0]}),rdy=rows.filter(function(r){return r[0]}),pct=A.length?100*rdy.length/A.length:0;
 p.innerHTML='<div class="row" style="justify-content:space-between;margin-bottom:12px"><h1 style="margin:0">Новый год</h1><b>'+(days>0?'До праздника: '+days+' дн.':'С Новым годом!')+'</b></div>'+
 '<div class="two2"><div class="ncol"><div class="px pad f"><div class="row"><div id="nyB" style="flex:1;min-width:180px"></div><button type="button" class="btn b-g" id="nyF">'+(nyFo?'Закрыть форму':'+ Своё блюдо')+'</button></div>'+
 (nyFo?'<div style="margin-top:12px"><label>Название<input id="nyT"></label><label>Ингредиенты (по строке: продукт — количество)<textarea id="nyI" rows="4" placeholder="картофель — 1 кг&#10;яйца — 6 шт"></textarea></label><label>Описание или шаги (необязательно)<textarea id="nyS" rows="3"></textarea></label><div class="row"><button type="button" class="btn b-g" id="nyOk">Добавить</button><span class="hint" id="nyE"></span></div></div>':'')+
 '<p class="hint">Блюда из книги берутся как есть. «Своё блюдо» живёт только в этом разделе и в общую книгу не попадает.</p></div>'+
 (NY.items.length?NY.items.map(function(it,i){var m=it.mul||1;return'<div class="px pad nyd"><div class="row" style="flex-wrap:nowrap"><b style="flex:1;min-width:0">'+(it.r||it.t)+(it.r?'':' <span class="tag">только здесь</span>')+'</b><select data-m="'+i+'" aria-label="Порций">'+selOpts([1,2,3,4,6,8].map(function(x){return[x,'×'+x]}),m)+'</select><button type="button" class="btn sm" data-v="'+i+'">'+(it.r?'Рецепт':NY.open[it.id]?'Скрыть':'Описание')+'</button><button type="button" class="btn sm b-r" data-x="'+i+'" aria-label="Убрать">'+ic(XI)+'</button></div><ul class="nyi">'+dishIngs(it).map(function(x){return'<li class="'+(NY.chk[x.k]?'got':'')+'">'+x.k+' — '+mq(x.q,m)+'</li>'}).join('')+'</ul>'+(!it.r&&NY.open[it.id]?'<div class="bb" style="margin-top:8px">'+(bb(it.s||'')||'<span class="hint">Описания нет.</span>')+'</div>':'')+'</div>'}).join(''):'<div class="px pad hint">Добавьте первое блюдо праздничного меню.</div>')+'</div>'+
 '<div class="px pad"><h3>Чек-лист ингредиентов</h3><div class="pbar"><i style="width:'+pct+'%"></i></div><div class="hint">Подготовлено: '+rdy.length+' из '+A.length+'</div><h3 style="margin-top:12px">Докупить ('+need.length+')</h3>'+(need.length?need.map(function(r){return r[1]}).join(''):'<p class="hint">'+(A.length?'Всё подготовлено.':'Список появится вместе с блюдами.')+'</p>')+'<h3 style="margin-top:12px">Уже готово ('+rdy.length+')</h3>'+(rdy.length?rdy.map(function(r){return r[1]}).join(''):'<p class="hint">Пока ничего.</p>')+
 '<div class="row" style="margin-top:12px"><button type="button" class="btn sm" id="nyHome">Отметить то, что есть дома</button><button type="button" class="btn sm b-g" id="nyShop">Докупить → в покупки</button><button type="button" class="btn sm" id="nyRst">Сбросить отметки</button></div></div></div>'+
 '<div class="row" style="margin-top:16px"><button type="button" class="btn b-r" id="nyEnd">Закончить праздник</button><span class="hint">Раздел временный: скроется до следующего сезона.</span></div>';
 mkDD($('nyB'),{items:function(){return R.map(function(r){return{v:r.t,l:r.t,i:r.i}})},val:function(){return''},set:function(v){NY.items.push({id:++NY.id,r:v,mul:1});nySave();renderNY()},search:1,ph:'+ Из книги рецептов'});
 $('nyF').onclick=function(){nyFo=!nyFo;renderNY()};
 if(nyFo)$('nyOk').onclick=function(){var t=$('nyT').value.trim(),n=parseIng($('nyI').value);if(!t||!n.length){$('nyE').textContent=!t?'Укажите название.':'Добавьте хотя бы один ингредиент.';return}NY.items.push({id:++NY.id,t:esc(t),n:n,s:$('nyS').value,mul:1});nyFo=0;nySave();renderNY()};
 p.querySelectorAll('[data-m]').forEach(function(s){s.onchange=function(){NY.items[+s.dataset.m].mul=+s.value;nySave();renderNY()}});
 p.querySelectorAll('[data-v]').forEach(function(b){b.onclick=function(){var it=NY.items[+b.dataset.v];if(it.r)openR(rByT(it.r));else{NY.open[it.id]=!NY.open[it.id];renderNY()}}});
 p.querySelectorAll('[data-x]').forEach(function(b){b.onclick=function(){NY.items.splice(+b.dataset.x,1);nySave();renderNY()}});
 p.querySelectorAll('[data-c]').forEach(function(c){c.onchange=function(){var k=A[+c.dataset.c].k;if(c.checked)NY.chk[k]=1;else delete NY.chk[k];nySave();renderNY()}});
 $('nyHome').onclick=function(){A.forEach(function(a){if(PAN.some(function(x){return x.k===a.k}))NY.chk[a.k]=1});nySave();renderNY()};
 $('nyRst').onclick=function(){NY.chk={};nySave();renderNY()};
 $('nyShop').onclick=function(){var n=0;A.forEach(function(a){if(!NY.chk[a.k]&&!SHOP.some(function(x){return x.k===a.k&&!x.done})){SHOP.push({k:a.k,q:a.q,done:0,src:'Новый год'});n++}});toast(n?'В список покупок добавлено: '+n:'Нечего добавлять: всё готово или уже в списке')};
 $('nyEnd').onclick=function(){ask('Закончить праздник?','Блюда и чек-лист раздела будут удалены, раздел скроется до следующего сезона. Рецепты в общей книге останутся.','Закончить',function(){NY.items=[];NY.chk={};NY.open={};NY.off=season();nySave();show('cat')})}}

