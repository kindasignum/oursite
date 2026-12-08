/* ═════════ Уведомления в Android-приложении ═════════
   1) Таймер готовки: свой плагин CookTimer. Пока таймер идёт, в шторке висит уведомление с оставшимся временем
      и линией прогресса; по окончании приходит сигнал, даже если приложение закрыто или телефон «спит».
   2) Пуши от партнёра (Firebase): сервер присылает, когда партнёр добавил продукты, рецепт или блюдо на Новый год.
   В браузере и в демо-режиме этот модуль ничего не делает. */
(function(){var C=window.Capacitor;if(!C||!C.isNativePlatform||!C.isNativePlatform())return;
 function plug(n){var P=C.Plugins&&C.Plugins[n];if(P)return P;try{return C.registerPlugin(n)}catch(e){return null}}
 var PN=plug('PushNotifications'),CT=plug('CookTimer'),PT='',srvOn=null,
  PP={timer:1,shop:1,recipe:1,ny:1};
 try{var sv=JSON.parse(localStorage.getItem('pushPrefs')||'null');if(sv)Object.keys(PP).forEach(function(k){if(k in sv)PP[k]=sv[k]?1:0})}catch(e){}
 function savePP(){try{localStorage.setItem('pushPrefs',JSON.stringify(PP))}catch(e){}}
 function cats(){return['shop','recipe','ny'].filter(function(k){return PP[k]})}
 function pushOn(){return!!(CFG.PUSH&&PN&&!DEMO)}
 function whenReady(fn){if(BE.ready){fn();return}var n=0,t=setInterval(function(){if(BE.ready||++n>60){clearInterval(t);if(BE.ready)fn()}},500)}

 /* ── разрешение на уведомления (Android 13+ спрашивает отдельно) ── */
 function permState(){return PN?PN.checkPermissions().then(function(r){return r.receive}).catch(function(){return'denied'}):Promise.resolve('denied')}
 function askPerm(){return PN?PN.requestPermissions().then(function(r){return r.receive}).catch(function(){return'denied'}):Promise.resolve('denied')}
 function promptOnce(){var done=0;try{done=localStorage.getItem('pushAsked')==='1'}catch(e){}if(done)return;
  permState().then(function(s){if(s==='granted'){afterGrant();return}
   try{localStorage.setItem('pushAsked','1')}catch(e){}
   ask('Включить уведомления?','Мы сообщим, когда закончится таймер готовки, и расскажем, что добавил партнёр: продукты, рецепт или блюдо на Новый год.','Включить',function(){askPerm().then(function(s2){if(s2==='granted')afterGrant()})})})}
 function afterGrant(){if(pushOn()){channels();PN.register().catch(function(){})}}

 /* ── пуши от партнёра ── */
 function channels(){try{PN.createChannel({id:'partner',name:'Партнёр: покупки, рецепты, Новый год',description:'Когда партнёр добавил продукты, рецепт или блюдо на Новый год',importance:4,visibility:1,vibration:true,lights:true,lightColor:'#2F6B47'})}catch(e){}}
 function sendToken(){if(!PT||!BE.tok||DEMO)return;beReq('POST','/push/register',{token:PT,platform:'android',cats:cats()}).then(function(r){srvOn=!!(r&&r.enabled)}).catch(function(){})}
 function route(d){whenReady(function(){beLock(function(){return bePull(false)}).then(function(){
  if(d.type==='shop')show('shop');else if(d.type==='ny')show('ny');
  else if(d.type==='recipe'){show('cat');var r=R.filter(function(x){return x.uid===d.uid})[0];if(r)openR(r)}})})}
 if(PN&&CFG.PUSH){
  PN.addListener('registration',function(t){PT=t.value;sendToken()});
  PN.addListener('registrationError',function(e){console.warn('push:',e&&e.error)});
  /* приложение открыто: система уведомление не показывает, поэтому показываем свою подсказку и сразу обновляем данные */
  PN.addListener('pushNotificationReceived',function(n){toast((n.title?n.title+': ':'')+(n.body||''));beLock(function(){return bePull(false)})});
  PN.addListener('pushNotificationActionPerformed',function(a){route((a.notification&&a.notification.data)||{})})}

 /* ── таймеры готовки: передаём системе то, что идёт в приложении ── */
 var TS={};
 function timers(){if(!CT||!PP.timer||typeof CK==='undefined')return;var now=Date.now(),want={};
  CK.forEach(function(s){Object.keys(s.tm).forEach(function(i){var m=s.tm[i];if(m.fired||m.stop||m.end<=now)return;
   want[s.id+'-'+i]={id:s.id+'-'+i,title:unesc(s.r.t),text:'Шаг '+(+i+1)+' из '+s.st.length,start:m.end-m.tot,end:m.end}})});
  Object.keys(want).forEach(function(k){var w=want[k];if(TS[k]===w.end)return;TS[k]=w.end;promptOnce();CT.start(w).catch(function(e){delete TS[k];console.warn('timer:',e&&e.message)})});
  /* убрали до конца (остановили или закончили готовку): гасим уведомление. После конца ничего не отменяем: сигнал уже у системы */
  Object.keys(TS).forEach(function(k){if(want[k])return;var end=TS[k];delete TS[k];if(end-now>1500)CT.cancel({id:k}).catch(function(){})})}
 setInterval(timers,1000);

 /* ── выход из аккаунта: снимаем устройство и гасим таймеры ── */
 var _lo=beLogout;beLogout=function(){var p=Promise.resolve();
  if(PT&&BE.tok&&!DEMO)p=beReq('POST','/push/unregister',{token:PT}).catch(function(){});
  if(CT)CT.cancelAll().catch(function(){});
  Promise.race([p,new Promise(function(ok){setTimeout(ok,2000)})]).then(_lo)};

 /* ── после входа: каналы, разрешение, регистрация устройства ── */
 var _bs=beStart;beStart=function(){_bs();whenReady(function(){promptOnce();permState().then(function(s){if(s==='granted'&&pushOn()){channels();PN.register().catch(function(){})}})})};
 if(DEMO)setTimeout(promptOnce,3000);

 /* ── настройки в кабинете ── */
 var _ra=renderAcc;renderAcc=function(){_ra();try{panel()}catch(e){console.warn(e)}};
 function panel(){var p=$('v-acc');if(!p||$('pushP'))return;var d=document.createElement('div');d.className='px pad f';d.id='pushP';
  var row=function(k,t){return'<label><input type="checkbox" data-pp="'+k+'"'+(PP[k]?' checked':'')+'><span>'+t+'</span></label>'};
  d.innerHTML='<h3>Уведомления</h3>'+row('timer','Таймер готовки: ход в шторке и сигнал в конце')+
   (DEMO?'':row('shop','Партнёр добавил продукты в список покупок')+row('recipe','Партнёр добавил новый рецепт')+row('ny','Партнёр добавил блюдо на Новый год'))+
   '<p class="hint" id="pushS"></p><button type="button" class="btn sm" id="pushB" hidden>Разрешить уведомления</button>';
  p.appendChild(d);
  d.querySelectorAll('[data-pp]').forEach(function(i){i.onchange=function(){PP[i.dataset.pp]=i.checked?1:0;savePP();
   if(i.dataset.pp==='timer'&&!i.checked&&CT){TS={};CT.cancelAll().catch(function(){})}
   if(i.dataset.pp!=='timer')sendToken()}});
  $('pushB').onclick=function(){askPerm().then(function(s){if(s==='granted')afterGrant();status()})};
  function status(){permState().then(function(s){var m=[];if(s!=='granted')m.push('Уведомления выключены для приложения. Разрешите их, иначе таймер и сообщения не появятся.');
   else if(!DEMO&&!CFG.PUSH)m.push('В этой сборке приложения не подключён Firebase, поэтому сообщения от партнёра не приходят. Таймер работает.');
   else if(!DEMO&&srvOn===false)m.push('Сервер пока не настроен на отправку уведомлений. Таймер работает.');
   $('pushS').textContent=m.join(' ');$('pushB').hidden=s==='granted'})}
  if(!DEMO&&CFG.PUSH&&srvOn===null)beReq('GET','/push/config').then(function(r){srvOn=!!(r&&r.enabled)}).catch(function(){}).then(status);else status()}
})();
