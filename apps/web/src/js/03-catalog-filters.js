var st={q:'',iq:'',tags:[],methods:[],have:[],ready:false,max:999,sort:'n',fav:false,ny:false,cols:2,src:''},SR=[['Все',''],['Наши','our'],['Базовые','base']];
function $(i){return document.getElementById(i)}
function has(a,v){return a.indexOf(v)>-1}
function tog(a){return function(v){var k=a.indexOf(v);k<0?a.push(v):a.splice(k,1)}}
function chips(el,items,fn,isOn,re){el.innerHTML='';items.forEach(function(it){var b=document.createElement('button');b.className='btn'+(isOn(it)?' on':'');b.textContent=Array.isArray(it)?it[0]:it;b.onclick=function(){fn(it);(re||draw)()};el.appendChild(b)})}
function draw(){
 if(typeof nyMigrate==='function')nyMigrate();
 ingSync();
 chips($('tags'),TG,tog(st.tags),function(t){return has(st.tags,t)});
 chips($('methods'),MT,tog(st.methods),function(t){return has(st.methods,t)});
 chips($('times'),TM,function(t){st.max=t[1]},function(t){return st.max===t[1]});
 chips($('srcs'),SR,function(t){st.src=t[1]},function(t){return st.src===t[1]});
 var iq=st.iq.toLowerCase();
 chips($('ings'),ING.filter(function(i){return has(st.have,i)||i.indexOf(iq)>-1}),tog(st.have),function(i){return has(st.have,i)});
 document.querySelectorAll('#cols [data-c]').forEach(function(b){b.className='btn'+(+b.dataset.c===st.cols?' on':'')});
 var q=st.q.toLowerCase(),hv=st.have.length;
 var L=R.map(function(r){var N=nm(r),got=N.filter(function(i){return has(st.have,i)});return{r:r,got:got.length,miss:N.filter(function(i){return !has(st.have,i)})}}).filter(function(o){var r=o.r;
  return(!q||r.t.toLowerCase().indexOf(q)>-1||r.g.join(' ').toLowerCase().indexOf(q)>-1||nm(r).join(' ').indexOf(q)>-1)
  &&st.tags.every(function(t){return has(r.g,t)})&&(!st.methods.length||has(st.methods,r.x))&&r.m<=st.max&&(!st.fav||r.f)&&(!st.ny||r.ny)&&(!st.src||(st.src==='base')===!!r.b)
  &&(!hv||(st.ready?!o.miss.length:o.got>0))});
 L.sort(function(a,b){var k=hv?b.got/b.r.n.length-a.got/a.r.n.length:0;if(k)return k;
  return st.sort==='r'?avg(b.r)-avg(a.r):st.sort==='t'?a.r.m-b.r.m:st.sort==='d'?a.r.d-b.r.d:a.r.t.localeCompare(b.r.t,'ru')});
 $('count').textContent='Найдено рецептов: '+L.length;
 $('catT').textContent=st.fav?'Избранное':st.ny?'Новогодние рецепты':'Рецепты';$('nyBtn').className='btn'+(st.ny?' on':'');$('readyBtn').className='btn'+(st.ready?' on':'');
 var rdy=R.filter(function(r){return nm(r).every(function(i){return has(st.have,i)})}).length,near=R.filter(function(r){var m=nm(r).filter(function(i){return!has(st.have,i)}).length;return m>0&&m<=2}).length;
 $('pstat').innerHTML=hv?'<b class="ok">Можно готовить сразу: '+rdy+'</b> · не хватает 1–2 продуктов: '+near:'Отметьте продукты, и сверху окажутся блюда, которые можно приготовить.';
 renderToday();
 var g=$('grid');g.innerHTML='';g.dataset.cols=st.cols;
 if(!L.length){g.innerHTML='<div class="empty px"><span style="display:block">'+icon('soup',56)+'</span>Ничего не нашлось. Уберите часть продуктов или фильтров.</div>';return}
 L.forEach(function(o){var r=o.r,s=hv?(o.miss.length?'<div class="st">Есть '+o.got+' из '+r.n.length+'. Нет: '+o.miss.join(', ')+'</div>':'<div class="st ok">Можно готовить сейчас</div>'):'';g.appendChild(mkCard(r,s))})}
/* карточка рецепта: s — строка «чего не хватает», re — что перерисовать после «в избранное» */
function mkCard(r,s,re){var c=document.createElement('article');c.className='card'+(r.ny?' ny':'');
  c.innerHTML='<div class="tile'+(r.pic?' pic':'')+'">'+(r.pic?'<img src="'+r.pic+'" alt="">':icon(r.i,56))+rateHTML(r)+'<button class="btn fav'+(r.f?' on':'')+'" aria-label="В избранное">'+(r.f?'♥':'♡')+'</button></div><h2>'+r.t+'</h2><div class="tags">'+(r.ny?'<span class="tag nyTag">Новый год</span>':'')+(isBuy(r)?'':'<span class="tag">'+r.x+'</span>')+r.g.map(function(t){return'<span class="tag">'+t+'</span>'}).join('')+'</div>'+(s||'')+'<div class="meta"><span>'+mins(r)+'</span><span>'+(isBuy(r)?'':bolts(r.d))+'</span><span>'+(r.b?'':r.a)+'</span></div>';
  c.querySelector('.fav').onclick=function(e){e.stopPropagation();r.f=r.f?0:1;(re||draw)()};c.onclick=function(){openR(r)};return c}
function renderToday(){var t=$('today');if(!t||typeof MENU==='undefined'||typeof SHOP==='undefined'||typeof WD==='undefined')return;
 var d=new Date(),k=iso(d),h='<section class="px pad"><h2>Сегодня</h2><p class="hint" style="margin:2px 0 12px">'+WD[d.getDay()]+', '+d.getDate()+' '+MN[d.getMonth()]+'</p>';
 MEALS.forEach(function(m){var es=MENU.filter(function(e){return e.d===k&&e.m===m});
  if(es.length)es.forEach(function(e){h+='<a class="tm" data-e="'+e.id+'"><small>'+m+'</small><b>'+(e.r?e.r.t:e.txt)+'</b></a>'});
  else h+='<div class="tl"><span>'+m+'</span><button type="button" class="btn sm" data-a="'+m+'">+ Добавить</button></div>'});
 var os=SHOP.filter(function(x){return!x.done});
 h+='</section><section class="px pad"><h2>Список покупок</h2>'+(os.length?'<p style="margin:10px 0 0">'+os.slice(0,4).map(function(x){return esc(x.k)+', '+esc(x.q)}).join('<br>')+(os.length>4?'<br><span class="hint">и ещё '+(os.length-4)+'</span>':'')+'</p>':'<p class="hint">Пока пусто.</p>')+'<button type="button" class="btn" id="tShop" style="margin-top:14px;width:100%;justify-content:center">Открыть список</button></section>';
 t.innerHTML=h;
 t.querySelectorAll('[data-a]').forEach(function(b){b.onclick=function(){openMp(k,b.dataset.a)}});
 t.querySelectorAll('[data-e]').forEach(function(a){a.onclick=function(){var e=MENU.filter(function(x){return x.id===+a.dataset.e})[0];if(e&&e.r)openR(e.r)}});
 $('tShop').onclick=function(){show('shop')}}
$('q').oninput=function(e){st.q=e.target.value;draw();rqShow()};
$('iq').oninput=function(e){st.iq=e.target.value;draw()};
$('readyBtn').onclick=function(){st.ready=!st.ready;draw()};
$('nyBtn').onclick=function(){st.ny=!st.ny;draw()};
$('sort').onchange=function(e){st.sort=e.target.value;draw()};
$('clr').onclick=function(){st.ny=false;st.have=[];st.tags=[];st.methods=[];st.ready=false;st.max=999;st.src='';st.iq='';$('iq').value='';draw()};
document.querySelectorAll('#cols [data-c]').forEach(function(b){b.onclick=function(){st.cols=+b.dataset.c;try{localStorage.setItem('cols',st.cols)}catch(e){}draw()}});
try{var cs=+localStorage.getItem('cols');if(cs===2||cs===3)st.cols=cs}catch(e){}
function side(o){$('side').classList.toggle('open',o);$('scrim').classList.toggle('open',o)}
$('burger').onclick=function(){side(true)};$('scrim').onclick=function(){side(false)};
$('theme').onclick=function(){var r=document.documentElement,d=r.dataset.theme?r.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;r.dataset.theme=d?'light':'dark';try{localStorage.setItem('theme',r.dataset.theme)}catch(e){}};
try{var s=localStorage.getItem('theme');if(s)document.documentElement.dataset.theme=s}catch(e){}

