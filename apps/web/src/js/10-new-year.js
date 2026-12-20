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

/* ───── Новый год ─────
   Новогоднее блюдо — обычный рецепт с флагом ny. Добавляется той же формой, лежит в общей книге рецептов
   (с праздничной рамкой), открывается и готовится пошагово как любой другой. Здесь только подборка, порции и чек-лист. */
var NY=ls('ny',null),nyBack=0;
if(!NY)NY={id:0,off:'',chk:{},mul:{}};
NY.chk=NY.chk||{};NY.mul=NY.mul||{};NY.gone=NY.gone||{};NY.open=NY.open||{};NY.items=NY.items||[]; /* items: только старые данные, они переносятся в рецепты (nyMigrate) */
function nySave(){lw('ny',NY)}
function season(){var d=new Date();return''+(d.getMonth()>=10?d.getFullYear():d.getFullYear()-1)}
function nyList(){return R.filter(function(r){return r.ny})}
function nyVis(){var d=new Date(),m=d.getMonth(),s=m===11||(m===10&&d.getDate()>=15)||(m===0&&d.getDate()<=15);return NY.off!==season()&&(s||nyList().length>0)}
function nyDays(){var d=new Date(),y=d.getMonth()===0?d.getFullYear():d.getFullYear()+1;return Math.ceil((new Date(y,0,1)-d)/864e5)}
/* Старые блюда («из книги» и «своё») становятся обычными рецептами с флагом ny. Старый список не стирается и проверяется
   при каждой отрисовке: если рецепты не успели синхронизироваться (конфликт), перенос просто повторится. Защита от дублей и
   «воскрешений»: uid перенесённого рецепта детерминированный (ny-<id>), у связанных рецептов ставится метка mig,
   у удалённых вручную блюд запоминается NY.gone. Метка mig также означает «партнёру пуш не отправлять». */
function nyMigrate(){if(!NY||!NY.items||!NY.items.length||typeof ensureUid!=='function')return;ensureUid();NY.gone=NY.gone||{};var ch=0;
 NY.items.forEach(function(it){var uid,r;
  if(it.r){r=rByT(it.r);if(!r||r.mig)return;r.ny=1;r.mig=1;NY.mul[r.uid]=it.mul||1;ch=1}
  else{uid='ny-'+it.id;if(NY.gone[uid]||R.some(function(x){return x.uid===uid}))return;
   R.push({uid:uid,t:it.t,i:'salad',g:['Ужин'],x:'Плита',n:it.n||[],m:30,d:1,s:it.s||'',im:[],pic:'',src:'',a:me.name,f:0,ny:1,mig:1});NY.mul[uid]=it.mul||1;ch=1}});
 if(ch)nySave()}
function nyAddForm(){resetForm();$('aNy').checked=true;nyBack=1;openAdd()}
function renderNY(){nyMigrate();var p=$('v-ny'),L=nyList().sort(function(a,b){return ru(unesc(a.t),unesc(b.t))}),days=nyDays(),rows0=[];
 L.forEach(function(r){var m=NY.mul[r.uid]||1;r.n.forEach(function(x){rows0.push({k:x.k,q:x.q,mul:m})})});
 var A=agg(rows0),
 rows=A.map(function(a,i){var dn=NY.chk[a.k];return[dn,'<div class="li'+(dn?' done':'')+'"><input type="checkbox" data-c="'+i+'"'+(dn?' checked':'')+' style="width:auto;margin:0"><span style="flex:1">'+a.k+' — '+a.q+(PAN.some(function(x){return x.k===a.k})?' <span class="hint">есть дома</span>':'')+'</span></div>']}),
 need=rows.filter(function(r){return!r[0]}),rdy=rows.filter(function(r){return r[0]}),pct=A.length?100*rdy.length/A.length:0;
 p.innerHTML='<div class="nyHero"><div class="nyGl" id="nyGl" aria-hidden="true"></div><div class="nyT"><h1>Новый год</h1><b>'+(days>0?'До праздника: '+days+' дн.':'С Новым годом!')+'</b></div></div>'+
 '<div class="row nyBar"><button type="button" class="btn" id="nyAdd">+ Новогоднее блюдо</button><div id="nyB" style="min-width:220px"></div></div>'+
 '<div class="nyCols"><div class="nyMain">'+(L.length?'<div class="nyG" id="nyGrid"></div>':'<div class="px pad nyEmpty"><b>Праздничное меню пока пустое</b><p class="hint">Добавьте новогоднее блюдо: оно сохранится как обычный рецепт, вы сможете открыть его, посмотреть ингредиенты и готовить пошагово. В книге рецептов оно будет с новогодней рамкой.</p></div>')+'</div>'+
 '<div class="nySide">'+(L.length?'<div class="px pad"><h3>Блюда и порции</h3>'+L.map(function(r,i){var m=NY.mul[r.uid]||1;return'<div class="nyd2"><a class="nyN" data-o="'+i+'" tabindex="0" role="link">'+r.t+'</a><select data-m="'+i+'" aria-label="Порций">'+selOpts([1,2,3,4,6,8].map(function(x){return[x,'×'+x]}),m)+'</select><button type="button" class="btn sm b-r" data-x="'+i+'" title="Убрать из Нового года" aria-label="Убрать из Нового года">'+ic(XI)+'</button></div>'}).join('')+'<p class="hint">«Убрать» не удаляет рецепт: он останется в общей книге без праздничной метки.</p></div>':'')+
 '<div class="px pad"><h3>Чек-лист ингредиентов</h3><div class="pbar"><i style="width:'+pct+'%"></i></div><div class="hint">Подготовлено: '+rdy.length+' из '+A.length+'</div><h3 style="margin-top:12px">Докупить ('+need.length+')</h3>'+(need.length?need.map(function(r){return r[1]}).join(''):'<p class="hint">'+(A.length?'Всё подготовлено.':'Список появится вместе с блюдами.')+'</p>')+'<h3 style="margin-top:12px">Уже готово ('+rdy.length+')</h3>'+(rdy.length?rdy.map(function(r){return r[1]}).join(''):'<p class="hint">Пока ничего.</p>')+
 '<div class="row" style="margin-top:12px"><button type="button" class="btn sm" id="nyHome">Отметить то, что есть дома</button><button type="button" class="btn sm b-g" id="nyShop">Докупить → в покупки</button><button type="button" class="btn sm" id="nyRst">Сбросить отметки</button></div></div></div></div>'+
 '<div class="row nyEnd"><button type="button" class="btn b-r" id="nyEnd">Закончить праздник</button><span class="hint">Раздел временный: скроется до следующего сезона. Рецепты останутся в книге.</span></div>';
 var g=$('nyGrid');if(g){L.forEach(function(r){g.appendChild(mkCard(r,'',renderNY))})}
 mkDD($('nyB'),{items:function(){return R.filter(function(r){return!r.ny}).map(function(r){return{v:r.uid,l:r.t,i:r.i}})},val:function(){return''},set:function(v){var r=R.filter(function(x){return x.uid===v})[0];if(!r)return;r.ny=1;NY.mul[r.uid]=NY.mul[r.uid]||1;nySave();nav();renderNY()},search:1,ph:'+ Из книги рецептов'});
 $('nyAdd').onclick=nyAddForm;
 p.querySelectorAll('[data-m]').forEach(function(s){s.onchange=function(){NY.mul[L[+s.dataset.m].uid]=+s.value;nySave();renderNY()}});
 p.querySelectorAll('[data-o]').forEach(function(b){var go=function(){openR(L[+b.dataset.o])};b.onclick=go;b.onkeydown=function(e){if(e.key==='Enter')go()}});
 p.querySelectorAll('[data-x]').forEach(function(b){b.onclick=function(){var r=L[+b.dataset.x];r.ny=0;delete NY.mul[r.uid];nySave();nav();renderNY()}});
 p.querySelectorAll('[data-c]').forEach(function(c){c.onchange=function(){var k=A[+c.dataset.c].k;if(c.checked)NY.chk[k]=1;else delete NY.chk[k];nySave();renderNY()}});
 $('nyHome').onclick=function(){A.forEach(function(a){if(PAN.some(function(x){return x.k===a.k}))NY.chk[a.k]=1});nySave();renderNY()};
 $('nyRst').onclick=function(){NY.chk={};nySave();renderNY()};
 $('nyShop').onclick=function(){var n=0;A.forEach(function(a){if(!NY.chk[a.k]&&!SHOP.some(function(x){return x.k===a.k&&!x.done})){SHOP.push({k:a.k,q:a.q,done:0,src:'Новый год'});n++}});toast(n?'В список покупок добавлено: '+n:'Нечего добавлять: всё готово или уже в списке')};
 $('nyEnd').onclick=function(){ask('Закончить праздник?','Отметки чек-листа и порции будут сброшены, раздел скроется до следующего сезона. Новогодние рецепты останутся в книге рецептов.','Закончить',function(){NY.chk={};NY.mul={};NY.open={};NY.items=[];NY.gone={};NY.off=season();nySave();show('cat')})};
 if(window.nyScene)nyScene.garland($('nyGl'))}

