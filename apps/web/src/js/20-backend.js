/* ═════════ Подключение к серверу (apps/api) ═════════
   Данные делятся на «ключи» (recipes, menu, pantry, shop, ny, nutdata — общие у пары; prefs, nut — личные).
   Каждый ключ — JSON с номером версии. Раз в 3 с клиент отправляет изменившиеся ключи,
   раз в 12 с (и при возврате на вкладку) забирает изменения партнёра.
   Конфликт (оба правили одно и то же за секунды): побеждает сервер, пользователь видит уведомление. */
var CFG=window.APP_CONFIG||{},DEMO=CFG.MODE==='demo',API=(CFG.API_BASE_URL||'').replace(/\/+$/,'')+'/api/v1',
 HKEYS=['recipes','menu','pantry','shop','ny','nutdata'],UKEYS=['prefs','nut'],
 BE={tok:'',uid:'',pid:'',ver:{},last:{},pp:null,ready:0,lock:0,lp:''};
try{BE.tok=localStorage.getItem('kt')||''}catch(e){}
function beReq(method,path,body){var h={'Content-Type':'application/json'};if(BE.tok){h.Authorization='Bearer '+BE.tok;h['X-Auth-Token']=BE.tok}
 return fetch(API+path,{method:method,headers:h,body:body==null?undefined:JSON.stringify(body)}).then(function(r){return r.text().then(function(t){var j=null;try{j=t?JSON.parse(t):null}catch(e){}
  if(!r.ok){var er=new Error((j&&j.error)||('Ошибка '+r.status));er.status=r.status;er.data=j;throw er}return j})})}
function rid(){return Math.random().toString(36).slice(2,10)}
function ensureUid(){R.forEach(function(r){if(!r.uid)r.uid='r'+rid()})}

/* что отправляем на сервер */
var SNAP={
 recipes:function(){ensureUid();return R.map(function(r){var o=Object.assign({},r);delete o.f;delete o.rt;delete o.fp;return o})},
 menu:function(){return MENU.map(function(e){return{id:e.id,d:e.d,m:e.m,r:e.r?e.r.uid:null,txt:e.txt,who:e.who==='me'?BE.uid:(BE.pid||'p')}})},
 pantry:function(){return PAN},
 shop:function(){return SHOP},
 ny:function(){return{id:NY.id,off:NY.off,chk:NY.chk,mul:NY.mul,gone:NY.gone,items:NY.items}},
 nutdata:function(){return{ck:NU.ck,sv:NU.sv,nd:NU.nd,pc:NU.pc,cp:CP}},
 prefs:function(){ensureUid();var f={},t={};R.forEach(function(r){if(r.f)f[r.uid]=1;if(r.rt&&r.rt.me)t[r.uid]=r.rt.me});return{fav:f,rt:t}},
 nut:function(){var di={};Object.keys(NU.di).forEach(function(k){if(k.indexOf('0|')===0)di[k]=NU.di[k]});return{pr:NU.pr[0],di:di}}
};
/* как применяем данные с сервера (объекты меняем «на месте», чтобы не терять ссылки) */
var APPLY={
 recipes:function(v){var by={};R.forEach(function(r){by[r.uid]=r});
  var out=v.map(function(s){var r=by[s.uid];if(!r)return s;Object.keys(r).forEach(function(k){if(k!=='f'&&k!=='rt'&&k!=='fp'&&!(k in s))delete r[k]});return Object.assign(r,s)});
  R.length=0;out.forEach(function(r){R.push(r)})},
 menu:function(v){MENU.length=0;v.forEach(function(e){var r=e.r?R.filter(function(x){return x.uid===e.r})[0]:null;if(e.r&&!r&&!e.txt)return;
  MENU.push({id:e.id,d:e.d,m:e.m,r:r||null,txt:e.txt||'',who:e.who===BE.uid?'me':'p'});if(e.id>mid)mid=e.id})},
 pantry:function(v){PAN.length=0;v.forEach(function(x){PAN.push(x)})},
 shop:function(v){SHOP.length=0;v.forEach(function(x){SHOP.push(x)})},
 ny:function(v){NY.id=v.id||0;NY.off=v.off||'';NY.chk=v.chk||{};NY.mul=v.mul||{};NY.gone=v.gone||{};NY.items=v.items||[]},
 nutdata:function(v){NU.ck=v.ck||{};NU.sv=v.sv||{};NU.nd=v.nd||{};NU.pc=v.pc||{};Object.assign(ND,NU.nd);Object.assign(PC,NU.pc);(v.cp||[]).forEach(regProduct)},
 prefs:function(v){R.forEach(function(r){r.f=v.fav&&v.fav[r.uid]?1:0;var t=r.rt||{};if(v.rt&&v.rt[r.uid])t.me=v.rt[r.uid];else delete t.me;r.rt=t})},
 nut:function(v){if(v.pr)NU.pr[0]=v.pr;Object.keys(NU.di).forEach(function(k){if(k.indexOf('0|')===0)delete NU.di[k]});Object.assign(NU.di,v.di||{})}
};
function beSnap(k){return JSON.stringify(SNAP[k]())}
function bePartnerRt(){var ch=0,pr=BE.pp&&BE.pp.rt||{};R.forEach(function(r){var v=pr[r.uid]||0,c=(r.rt&&r.rt.p)||0;if(v!==c){r.rt=r.rt||{};if(v)r.rt.p=v;else delete r.rt.p;ch=1}});return ch}
/* пустая книга для новой пары: только базовые рецепты */
function emptyState(){var base=R.filter(function(r){return r.b});R.length=0;base.forEach(function(r){delete r.f;delete r.rt;delete r.lc;delete r.fp;delete r.ny;delete r.mig;R.push(r)});
 MENU.length=0;PAN.length=0;SHOP.length=0;NY.items=[];NY.chk={};NY.mul={};NY.gone={};NY.open={};NY.id=0;NY.off='';
 CP.length=0;try{localStorage.setItem('cp','[]')}catch(e){}NU.ck={};NU.sv={};NU.di={};NU.pr[0]={s:me.g==='f'?'f':'m',a:30,h:me.g==='f'?165:178,w:me.g==='f'?60:75,act:1.375,pct:0,pp:1.6,ff:1}}

/* забрать данные с сервера. first=true: полная загрузка (после входа) */
function bePull(first){var known=[];if(!first)HKEYS.forEach(function(k){if(BE.ver[k])known.push('h.'+k+':'+BE.ver[k])}),UKEYS.forEach(function(k){if(BE.ver[k])known.push('u.'+k+':'+BE.ver[k])});
 return beReq('GET','/sync'+(known.length?'?known='+known.join(','):'')).then(function(s){
  BE.uid=s.user.id;var pm=(s.household.members||[]).filter(function(m){return m.id!==BE.uid})[0]||null;BE.pid=pm?pm.id:'';
  me.name=esc(s.user.name);me.email=esc(s.user.email);me.g=s.user.gender||'m';me.code=s.household.code;me.partner=pm?esc(pm.name):'';PG=pm?(pm.gender||'f'):'f';
  var pu=(s.partner&&s.partner.u)||{},ch=0;BE.pp=pu.prefs?pu.prefs.value:null;
  if(first){emptyState();BE.ver={};BE.last={}}
  function one(k,scope,e){if(!e||e.value===undefined)return;if(!first&&(e.version<=(BE.ver[k]||0)||beSnap(k)!==BE.last[k]))return;APPLY[k](e.value);BE.ver[k]=e.version;BE.last[k]=beSnap(k);ch=1}
  HKEYS.forEach(function(k){one(k,'h',s.h[k])});UKEYS.forEach(function(k){one(k,'u',s.u[k])});
  if(pu.nut&&pu.nut.value&&pu.nut.value.pr)NU.pr[1]=pu.nut.value.pr;
  if(bePartnerRt())ch=1;
  BE.lp=JSON.stringify([unesc(me.name),me.g]);setPairAv();
  if(ch&&!first)beRender()})}
/* картинки из data:-адресов загружаем на сервер, в данных остаются короткие ссылки */
function beUp(du){return beReq('POST','/media',{dataUrl:du}).then(function(j){return j.url})}
function beExtern(){var jobs=[];R.forEach(function(r){if(/^data:/.test(r.pic||''))jobs.push(beUp(r.pic).then(function(u){r.pic=u}));(r.im||[]).forEach(function(x,i){if(/^data:/.test(x))jobs.push(beUp(x).then(function(u){r.im[i]=u}))})});return Promise.all(jobs)}
/* отправить изменившееся */
function bePush(){return beExtern().then(function(){var chain=Promise.resolve();
 HKEYS.concat(UKEYS).forEach(function(k){chain=chain.then(function(){var s=beSnap(k);if(s===BE.last[k])return;var sc=HKEYS.indexOf(k)>-1?'h':'u';
  return beReq('PUT','/state/'+sc+'/'+k,{value:JSON.parse(s),baseVersion:BE.ver[k]||0}).then(function(j){BE.last[k]=s;BE.ver[k]=j.version}).catch(function(e){
   if(e.status===409&&e.data&&e.data.value){APPLY[k](e.data.value);BE.ver[k]=e.data.version;BE.last[k]=beSnap(k);bePartnerRt();toast('Партнёр только что изменил эти данные: показана свежая версия');beRender()}else throw e})})});
 return chain}).then(function(){var lp=JSON.stringify([unesc(me.name),me.g]);if(lp!==BE.lp)return beReq('PATCH','/me',{name:unesc(me.name),gender:me.g}).then(function(){BE.lp=lp})})}
function beLock(fn){if(BE.lock||!BE.ready)return Promise.resolve();BE.lock=1;return fn().catch(function(e){if(e&&e.status===401)beLogout();else console.warn('sync:',e&&e.message)}).then(function(){BE.lock=0})}
function beRender(){var a=document.activeElement;if(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))return;var f={cat:draw,menu:renderMenu,shop:renderShop,ny:renderNY,nut:renderNut}[view];try{f&&f()}catch(e){}}
function beStart(){if(BE.t1)return;BE.t1=setInterval(function(){beLock(bePush)},3000);BE.t2=setInterval(function(){beLock(function(){return bePull(false)})},12000);
 document.addEventListener('visibilitychange',function(){if(!document.hidden)beLock(function(){return bePush().then(function(){return bePull(false)})})})}
function beLogout(){try{['kt','ny','nut','cp','shopP'].forEach(function(k){localStorage.removeItem(k)})}catch(e){}location.reload()}
function beDod(){try{dodOn=localStorage.getItem('dod')!=='0'}catch(e){dodOn=true}$('dodBtn').hidden=!dodOn;var t=iso(new Date());try{if(dodOn&&localStorage.getItem('dodShown')!==t){localStorage.setItem('dodShown',t);setTimeout(function(){openDod(1)},500)}}catch(e){}}
function beTry(){BE.lock=1;bePull(true).then(function(){BE.ready=1;show('cat');beStart();beDod()}).catch(function(e){
  if(e.status===401){beLogout();return}$('uMsg').textContent=e.status?e.message:'Нет связи с сервером. Пробуем снова…';if(BE.tok)setTimeout(beTry,6000)}).then(function(){BE.lock=0})}

/* экран входа: поле пола и код приглашения, настоящая проверка на сервере */
function beAuthUI(){var u=$('uGo'),w=u.parentNode;
 var g=document.createElement('label');g.id='genL';g.hidden=true;g.innerHTML='Пол<select id="uG"><option value="m">Мужской</option><option value="f">Женский</option></select>';
 var i=document.createElement('label');i.id='invL';i.hidden=true;i.innerHTML='Код приглашения (если партнёр уже создал книгу)<input id="uI" autocomplete="off" placeholder="KITCHEN-XXXXXX">';
 w.insertBefore(g,u);w.insertBefore(i,u);var m=u.nextElementSibling;m.id='uMsg';m.textContent='';
 var _m=mode;mode=function(r){_m(r);g.hidden=!r;i.hidden=!r;$('uMsg').textContent=''};
 u.onclick=function(){var b={email:$('uE').value.trim(),password:$('uP').value};if(reg){b.name=$('uN').value.trim();b.gender=$('uG').value;b.inviteCode=$('uI').value.trim()}
  u.disabled=true;$('uMsg').textContent='';
  beReq('POST',reg?'/auth/register':'/auth/login',b).then(function(j){BE.tok=j.token;try{localStorage.setItem('kt',j.token)}catch(e){}$('uMsg').textContent='Загружаем данные…';beTry()}).catch(function(e){$('uMsg').textContent=e.status?e.message:'Нет связи с сервером'}).then(function(){u.disabled=false})}}
function beInit(){if(DEMO)return;dodOn=false;beAuthUI();show('auth');
 var _ra=renderAcc;renderAcc=function(){_ra();var o=$('out');if(o)o.onclick=beLogout;
  var l=$('link');if(l)l.onclick=function(){var v=$('pc').value.trim();if(!v){$('pm').textContent='Введите код.';return}beReq('POST','/household/join',{code:v}).then(function(){return bePull(true)}).then(function(){renderAcc()}).catch(function(e){$('pm').textContent=e.message})};
  var ul=$('unlink');if(ul)ul.onclick=function(){ask('Отвязать пару?','Вы получите новую пустую книгу. Прежняя останется у партнёра.','Отвязать',function(){beReq('POST','/household/leave').then(function(){return bePull(true)}).then(function(){renderAcc()})})}};
 var _rn=renderNut;renderNut=function(){nu=0;_rn();var b=$('v-nut').querySelector('[data-u="1"]');if(b)b.remove()};
 if(BE.tok){$('uMsg').textContent='Подключаемся…';beTry()}}
if(!window.__BE_TEST__)beInit();
