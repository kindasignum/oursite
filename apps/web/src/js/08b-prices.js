/* ───── Цены: выбор магазинов и доставок, подбор ближайших по адресу, ручной ввод цен ───── */
var CH=[
{id:'chizhik',n:'Чижик',t:'s',re:'Чижик'},
{id:'pyat',n:'Пятёрочка',t:'s',re:'Пят[её]рочка',u:'https://5ka.ru'},
{id:'magnit',n:'Магнит',t:'s',re:'Магнит',u:'https://magnit.ru'},
{id:'lenta',n:'Лента',t:'s',re:'Лента',u:'https://lenta.com'},
{id:'auchan',n:'Ашан',t:'s',re:'Ашан',u:'https://www.auchan.ru'},
{id:'perek',n:'Перекрёсток',t:'s',re:'Перекр[её]сток',u:'https://www.perekrestok.ru'},
{id:'ozon',n:'Ozon Fresh',t:'d',u:'https://www.ozon.ru'},
{id:'lavka',n:'Яндекс Лавка',t:'d',u:'https://lavka.yandex.ru'},
{id:'samokat',n:'Самокат',t:'d',u:'https://samokat.ru'}];
var SHP=ls('shopP',{});SHP.sel=SHP.sel||[];SHP.near=SHP.near||{};SHP.br=SHP.br||{};SHP.pr=SHP.pr||{};SHP.au=SHP.au||{};SHP.addr=SHP.addr||'';
var PV={list:null,asked:0},PSt='',PBusy=0;
function spSave(){lw('shopP',SHP)}
function rub(x){return x.toLocaleString('ru-RU',{minimumFractionDigits:2,maximumFractionDigits:2})+' ₽'}
function eur(x){return rub(x)}
function chBy(id){return CH.filter(function(c){return c.id===id})[0]}
function brOf(id){var a=SHP.near[id];return a&&a.length?a[Math.min(SHP.br[id]||0,a.length-1)]:null}
function pkey(k,id){var b=brOf(id);return k+'|'+id+(b?'|'+b.id:'')}
function dist(m){return m<1000?m+' м':(m/1000).toFixed(1).replace('.',',')+' км'}
function hav(a,b,c,d){var r=Math.PI/180,x=(c-a)*r,y=(d-b)*r,h=Math.sin(x/2)*Math.sin(x/2)+Math.cos(a*r)*Math.cos(c*r)*Math.sin(y/2)*Math.sin(y/2);return Math.round(12742000*Math.asin(Math.sqrt(h)))}
function geocode(q){return fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=ru&q='+encodeURIComponent(q)).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(a){return a&&a[0]?{lat:+a[0].lat,lon:+a[0].lon,label:a[0].display_name}:null})}
/* магазины сетей рядом с точкой: данные OpenStreetMap через Overpass, радиус 5 км, по 3 ближайших на сеть */
function findNear(g){var re=CH.filter(function(c){return c.re}).map(function(c){return c.re}).join('|'),a='(around:5000,'+g.lat+','+g.lon+')',
 qq='[out:json][timeout:25];(nwr["shop"]["name"~"'+re+'",i]'+a+';nwr["shop"]["brand"~"'+re+'",i]'+a+';);out center tags 500;';
 return fetch('https://overpass-api.de/api/interpreter',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'data='+encodeURIComponent(qq)}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){
  var near={},seen={},n=0;
  (j.elements||[]).forEach(function(e){var la=e.lat!=null?e.lat:(e.center&&e.center.lat),lo=e.lon!=null?e.lon:(e.center&&e.center.lon);if(la==null||lo==null)return;
   var t=e.tags||{},nm=(t.name||'')+'|'+(t.brand||''),c=CH.filter(function(c){return c.re&&new RegExp('(^|\\|)'+c.re+'(?![а-яё])','i').test(nm)})[0];if(!c)return;
   var key=c.id+Math.round(la*2000)+','+Math.round(lo*2000);if(seen[key])return;seen[key]=1;
   var ad=[t['addr:city'],t['addr:street'],t['addr:housenumber']].filter(Boolean).join(', ');
   (near[c.id]=near[c.id]||[]).push({id:e.type+'/'+e.id,name:t.name||c.n,addr:ad||'адрес не указан на карте',d:hav(g.lat,g.lon,la,lo)});n++});
  Object.keys(near).forEach(function(k){near[k].sort(function(a,b){return a.d-b.d});near[k]=near[k].slice(0,3)});
  return{near:near,count:n}})}
function doSearch(){var q=SHP.addr.trim();if(q.length<5){PSt='Введите адрес: город, улица, дом.';renderPrices();return}
 PBusy=1;PSt='Ищу адрес…';renderPrices();
 geocode(q).then(function(g){if(!g){PBusy=0;PSt='Адрес не найден. Уточните город, улицу и номер дома.';renderPrices();return}
  SHP.geo=g;PSt='Ищу магазины рядом…';renderPrices();
  return findNear(g).then(function(r){SHP.near=r.near;SHP.br={};spSave();PBusy=0;PSt=r.count?'Найдено магазинов рядом: '+r.count+' (радиус 5 км).':'В радиусе 5 км магазины выбранных сетей на карте не найдены.';renderPrices()})})
 .catch(function(){PBusy=0;PSt='Не удалось получить данные с карты OpenStreetMap. Проверьте соединение и повторите.';renderPrices()})}
function useGeo(){if(!navigator.geolocation){PSt='Браузер не даёт определить местоположение. Введите адрес.';renderPrices();return}
 PBusy=1;PSt='Определяю местоположение…';renderPrices();
 navigator.geolocation.getCurrentPosition(function(p){SHP.geo={lat:p.coords.latitude,lon:p.coords.longitude,label:'Моё местоположение'};SHP.addr=SHP.addr||'Моё местоположение';PSt='Ищу магазины рядом…';renderPrices();
  findNear(SHP.geo).then(function(r){SHP.near=r.near;SHP.br={};spSave();PBusy=0;PSt=r.count?'Найдено магазинов рядом: '+r.count+' (радиус 5 км).':'В радиусе 5 км магазины выбранных сетей на карте не найдены.';renderPrices()}).catch(function(){PBusy=0;PSt='Не удалось получить данные с карты OpenStreetMap.';renderPrices()})},
  function(){PBusy=0;PSt='Доступ к местоположению не разрешён. Введите адрес вручную.';renderPrices()},{timeout:10000})}
/* сервер сообщает, для каких сетей подключён автоматический подбор цен */
function loadPV(){if(PV.asked||typeof DEMO==='undefined'||DEMO||!BE.tok)return;PV.asked=1;beReq('GET','/prices/providers').then(function(r){PV.list=(r&&r.providers)||{};renderPrices()}).catch(function(){})}
function autoOn(id){return!!(PV.list&&PV.list[id]&&PV.list[id].enabled)}
function autoPrices(){var it=SHOP.filter(function(x){return!x.done});if(!it.length)return;PBusy=1;PSt='Ищу цены…';renderPrices();
 Promise.all(SHP.sel.filter(autoOn).map(function(id){var b=brOf(id),g=SHP.geo;
  return beReq('POST','/prices/lookup',{chain:id,store:b?b.id:'',lat:g?g.lat:null,lon:g?g.lon:null,items:it.map(function(x){return{k:x.k,q:x.q}})}).then(function(r){var n=0;
   if(r&&r.status==='ok')it.forEach(function(x){var v=r.prices&&r.prices[x.k];if(typeof v==='number'&&v>0){var k=pkey(x.k,id);SHP.pr[k]=v;SHP.au[k]=Date.now();n++}});return n}).catch(function(){return 0})}))
 .then(function(a){var n=a.reduce(function(s,v){return s+v},0);spSave();PBusy=0;PSt=n?'Цен найдено автоматически: '+n+'. Остальные впишите вручную.':'Автоматически цены найти не удалось. Впишите их вручную.';renderPrices()})}
function renderPrices(){var c=$('prc');if(!c)return;loadPV();
 var it=SHOP.filter(function(x){return!x.done}),sel=CH.filter(function(x){return has(SHP.sel,x.id)}),
 chip=function(x){return'<button type="button" class="btn'+(has(SHP.sel,x.id)?' on':'')+'" data-ch="'+x.id+'">'+x.n+'</button>'},
 h='<h2>Цены в магазинах</h2><div class="pgrid"><div class="pcol"><h3>Магазины</h3><div class="chips">'+CH.filter(function(x){return x.t==='s'}).map(chip).join('')+'</div><h3>Доставка</h3><div class="chips">'+CH.filter(function(x){return x.t==='d'}).map(chip).join('')+'</div>'+
 '<h3>Ваш адрес</h3><div class="addr"><input id="pAd" type="search" autocomplete="street-address" placeholder="Город, улица, дом" aria-label="Ваш адрес" value="'+esc(SHP.addr)+'"><button type="button" class="btn on" id="pFind"'+(PBusy?' disabled':'')+'>Найти магазины</button></div>'+
 '<button type="button" class="btn sm" id="pGeo" style="margin-top:8px"'+(PBusy?' disabled':'')+'>Определить по местоположению</button><p class="hint" id="pSt" role="status">'+(PSt||(SHP.geo?'Адрес: '+esc(SHP.geo.label.slice(0,90)):'Адрес нужен, чтобы подобрать ближайшие магазины. Он уходит только в OpenStreetMap и хранится в этом браузере.'))+'</p>';
 sel.forEach(function(x){var a=SHP.near[x.id]||[],b=brOf(x.id);
  if(x.t==='d')h+='<div class="br"><b>'+x.n+'</b><span>Доставка: ассортимент и цены зависят от вашего района, магазин рядом не подбирается.</span><span><a href="'+x.u+'" target="_blank" rel="noopener noreferrer">Открыть сайт и посмотреть цены</a></span></div>';
  else h+='<div class="br"><b>'+x.n+'</b>'+(b?'<span>'+esc(b.addr)+' · '+dist(b.d)+'</span>'+(a.length>1?'<select data-br="'+x.id+'" aria-label="Магазин '+x.n+'">'+a.map(function(o,i){return'<option value="'+i+'"'+(i===(SHP.br[x.id]||0)?' selected':'')+'>'+esc(o.addr)+' · '+dist(o.d)+'</option>'}).join('')+'</select>':''):'<span>'+(SHP.geo?'Рядом (5 км) не найден, цены введите вручную.':'Укажите адрес, чтобы найти ближайший магазин.')+'</span>')+(x.u?'<span><a href="'+x.u+'" target="_blank" rel="noopener noreferrer">Открыть сайт и посмотреть цены</a></span>':'')+'</div>'});
 h+='</div><div class="pcol"><h3>Сравнение</h3>';
 if(!sel.length)h+='<p class="hint">Выберите магазины или доставку слева.</p>';
 else if(!it.length)h+='<p class="hint">Добавьте продукты в список покупок, и здесь появится сравнение цен.</p>';
 else{
  var val=function(x,s){var v=SHP.pr[pkey(x.k,s.id)];return typeof v==='number'?v:null},
  tot=sel.map(function(s){var n=0,sum=0;it.forEach(function(x){var v=val(x,s);if(v!=null){n++;sum+=v}});return{s:s,n:n,sum:sum,full:n===it.length}}),
  full=tot.filter(function(t){return t.full}).sort(function(a,b){return a.sum-b.sum}),combo=0,used={},all=true;
  var rows=it.map(function(x){var ps=sel.map(function(s){return val(x,s)}),pr=ps.filter(function(v){return v!=null}),mn=pr.length>1?Math.min.apply(null,pr):null;
   if(pr.length){var m=Math.min.apply(null,pr);combo+=m;used[sel[ps.indexOf(m)].id]=1}else all=false;
   return'<tr><td>'+x.k+' <small>'+esc(x.q)+'</small></td>'+sel.map(function(s,i){var v=ps[i],k=pkey(x.k,s.id);return'<td class="'+(v!=null&&v===mn?'min':'')+'"><input type="text" inputmode="decimal" autocomplete="off" placeholder="—" data-r="'+it.indexOf(x)+'" data-s="'+s.id+'" aria-label="Цена: '+x.k+', '+s.n+'" value="'+(v!=null?String(v).replace('.',','):'')+'"'+(SHP.au[k]?' title="Найдено автоматически"':'')+'></td>'}).join('')+'</tr>'}).join('');
  h+='<div class="srows">'+tot.map(function(t){var b=full.length&&full[0]===t;return'<div class="srow'+(b?' best':'')+'"><b>'+t.s.n+'</b>'+(b?'<span class="ok">Дешевле всего</span>':'')+'<span class="mut">'+(t.full?'':'цены: '+t.n+' из '+it.length)+'</span><b>'+(t.n?rub(t.sum):'—')+'</b></div>'}).join('')+'</div>'+
  '<div style="overflow-x:auto"><table class="pt"><tr><th></th>'+sel.map(function(s){var b=brOf(s.id);return'<th>'+s.n+(b?'<small>'+dist(b.d)+'</small>':'')+'</th>'}).join('')+'</tr>'+rows+'<tr class="tt"><td>Итого</td>'+tot.map(function(t){return'<td>'+(t.n?rub(t.sum)+(t.full?'':'*'):'—')+'</td>'}).join('')+'</tr></table></div>';
  if(full.length)h+='<p><b>Дешевле всего целиком:</b> '+full[0].s.n+', '+rub(full[0].sum)+(full.length>1&&full[full.length-1].sum-full[0].sum>.004?' (на '+rub(full[full.length-1].sum-full[0].sum)+' дешевле, чем в магазине «'+full[full.length-1].s.n+'»)':'')+'.</p>';
  else h+='<p class="hint">Чтобы сравнить, впишите цены на все позиции хотя бы для одного магазина. * — цены указаны не на все позиции.</p>';
  if(all&&Object.keys(used).length>1&&full.length&&full[0].sum-combo>.004)h+='<p><b>Выгоднее по позициям:</b> '+rub(combo)+', магазинов: '+Object.keys(used).length+' (экономия '+rub(full[0].sum-combo)+').</p>';
  h+='<p class="hint">Цену вписывайте за указанное количество (например, за 600 г). '+(sel.some(function(s){return autoOn(s.id)})?'':'Автоматический подбор цен для этих сетей пока не подключён, поэтому цены вводятся вручную.')+'</p>';
  if(sel.some(function(s){return autoOn(s.id)}))h+='<button type="button" class="btn b-g" id="pAuto"'+(PBusy?' disabled':'')+'>Найти цены автоматически</button>'}
 h+='</div></div>';
 c.innerHTML=h;
 c.querySelectorAll('[data-ch]').forEach(function(b){b.onclick=function(){var i=SHP.sel.indexOf(b.dataset.ch);i<0?SHP.sel.push(b.dataset.ch):SHP.sel.splice(i,1);spSave();renderPrices()}});
 $('pAd').oninput=function(){SHP.addr=this.value;spSave()};$('pAd').onkeydown=function(e){if(e.key==='Enter')doSearch()};
 $('pFind').onclick=doSearch;$('pGeo').onclick=useGeo;if($('pAuto'))$('pAuto').onclick=autoPrices;
 c.querySelectorAll('[data-br]').forEach(function(s){s.onchange=function(){SHP.br[s.dataset.br]=+s.value;spSave();renderPrices()}});
 c.querySelectorAll('input[data-r]').forEach(function(i){i.onchange=function(){var k=pkey(it[+i.dataset.r].k,i.dataset.s),v=parseFloat(String(i.value).replace(',','.'));if(isFinite(v)&&v>=0)SHP.pr[k]=v;else delete SHP.pr[k];delete SHP.au[k];spSave();renderPrices()}})}

