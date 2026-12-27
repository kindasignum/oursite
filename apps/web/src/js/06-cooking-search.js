var ER=null,CK=[],cid=0,openId=null,actx=null;
function unesc(t){var d=document.createElement('textarea');d.innerHTML=t;return d.value}
function defS(r){if(isBuy(r))return'Купите: '+nm(r).join(', ')+'.\nГотовить не нужно: достаточно красиво подать.';return'Подготовьте продукты: '+nm(r).join(', ')+'.\nГотовьте способом «'+r.x.toLowerCase()+'», ориентировочно '+r.m+' мин.\nНемного остудите и подавайте.'}
function ddAll(){ddI.refresh();ddX.refresh();ddD.refresh()}
function resetForm(){ER=null;nyBack=0;$('aNy').checked=false;$('aSrc').value='';$('aT').value=$('aS').value='';$('aM').value=30;aG.length=0;aImgs=[];aPic='';$('aPicP').hidden=true;$('aPicX').hidden=true;aRows=[{k:'',q:''}];aXv='Плита';aDv=1;aIv='apple';$('aMsg').textContent='';$('aHead').textContent='Новый рецепт';$('aBack').hidden=true;$('aSave').textContent='Сохранить рецепт';ddAll()}
function fillForm(r){resetForm();ER=r;$('aNy').checked=!!r.ny;$('aSrc').value=r.src||'';$('aT').value=unesc(r.t);$('aM').value=r.m;r.g.forEach(function(x){aG.push(x)});aImgs=(r.im||[]).slice();aPic=r.pic||'';if(aPic){$('aPicP').src=aPic;$('aPicP').hidden=false;$('aPicX').hidden=false}
 aRows=r.n.map(function(x){return{k:x.k,q:unesc(x.q)}});aXv=r.x;aDv=r.d;aIv=r.i;$('aS').value=r.s||defS(r);$('aHead').textContent='Редактирование рецепта';$('aBack').hidden=false;$('aSave').textContent='Сохранить изменения';ddAll()}
$('aSave').onclick=function(){var t=$('aT').value.trim(),seen={},n=[],bad=0;
 aRows.forEach(function(r){var q=r.q.trim();if(!r.k||!q){bad=1;return}if(seen[r.k]){bad=2;return}seen[r.k]=1;n.push({k:r.k,q:esc(q)})});
 if(!t||!n.length||bad){$('aMsg').textContent=!t?'Укажите название.':bad===2?'Один продукт указан дважды.':'У каждого ингредиента нужны продукт и количество.';return}
 var sv=$('aSrc').value.trim(),src=/^https?:\/\//i.test(sv)?sv:'';var o={t:esc(t),i:aIv,g:aG.slice(),x:aXv,n:n,m:has(aG,'Купить и подать')?0:(+$('aM').value||30),d:aDv,s:$('aS').value,im:aImgs.slice(),pic:aPic,src:src,ny:$('aNy').checked?1:0};
 if(ER){var r=ER;Object.assign(r,o);resetForm();closeAdd();openR(r)}else{o.a=me.name;o.f=0;o.uid='r'+rid();R.push(o);var back=nyBack;if(o.ny){NY.mul[o.uid]=1;nySave()}resetForm();closeAdd();st.fav=false;show(back?'ny':'cat')}};
$('aVid').onclick=function(){var e=$('aS'),a=e.selectionStart,b=e.selectionEnd,t=e.value.slice(a,b)||'https://';e.value=e.value.slice(0,a)+'[video]'+t+'[/video]'+e.value.slice(b);e.focus();e.selectionStart=a+7;e.selectionEnd=a+7+t.length;prev()};
$('aStp').onclick=function(){var e=$('aS'),a=e.selectionStart,b=e.selectionEnd,mx=0,re=/\[step=(\d+)/g,m;while(m=re.exec(e.value))mx=Math.max(mx,+m[1]);var g='[step='+(mx+1)+']';e.value=e.value.slice(0,a)+g+e.value.slice(a,b)+'[/step]'+e.value.slice(b);e.focus();e.selectionStart=a+g.length;e.selectionEnd=b+g.length;prev()};
function stepsOf(r){var src=(r.s||'').trim()?r.s:defS(r),a=[],re=/\[step=(\d+)(?:,(\d+))?\]([\s\S]*?)\[\/step\]/g,m;while(m=re.exec(src))a.push({n:+m[1],t:+m[2]||0,c:m[3].trim()});
 if(a.length)return a.sort(function(x,y){return x.n-y.n});
 return src.split('\n').map(function(x){return x.trim()}).filter(Boolean).map(function(c,i){return{n:i+1,t:0,c:c}})}
function beep(){try{actx=actx||new(window.AudioContext||window.webkitAudioContext)();[0,.25,.5].forEach(function(d,k){var o=actx.createOscillator(),g=actx.createGain(),T=actx.currentTime+d;o.frequency.value=k===2?1175:880;o.connect(g);g.connect(actx.destination);g.gain.setValueAtTime(.2,T);g.gain.exponentialRampToValueAtTime(.001,T+.2);o.start(T);o.stop(T+.22)})}catch(e){}}
function sid(id){return CK.filter(function(s){return s.id===id})[0]}
function startCook(r){var s=CK.filter(function(x){return x.r===r})[0];if(!s){s={id:++cid,r:r,st:stepsOf(r),i:0,dn:[],tm:{},al:0};CK.push(s)}s.al=0;openId=s.id;renderCook();renderDock()}
function mmss(ms){ms=Math.max(0,Math.ceil(ms/1000));return Math.floor(ms/60)+':'+('0'+ms%60).slice(-2)}
setInterval(function(){CK.forEach(function(s){Object.keys(s.tm).forEach(function(i){var m=s.tm[i];if(!m.fired&&m.end<=Date.now()){m.fired=1;s.al=+i+1;beep();renderDock();if(s.id===openId)renderCook()}})});upd()},500);
function ic(p,f){return'<svg class="ic" viewBox="0 0 24 24" width="16" height="16" fill="'+(f?'currentColor':'none')+'" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>'}
var PEN='<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>',HEART='<path d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 00-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 000-7.8z"/>',TRASH='<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/>',MIN='<path d="M5 12h14"/>',XI='<path d="M6 6l12 12M18 6L6 18"/>',nameEd=0;
var RQ=[];try{RQ=JSON.parse(localStorage.getItem('rq')||'[]')}catch(e){}
function rqSave(v){v=v.trim();if(v.length<2)return;RQ=RQ.filter(function(x){return x!==v});RQ.unshift(v);RQ=RQ.slice(0,5);try{localStorage.setItem('rq',JSON.stringify(RQ))}catch(e){}}
function rqShow(){var l=$('rq'),q=$('q').value.trim().toLowerCase(),a=RQ.filter(function(x){return!q||(x.toLowerCase().indexOf(q)>-1&&x.toLowerCase()!==q)});if(!a.length){l.hidden=true;return}
 l.innerHTML='<div class="hint" style="padding:2px 8px">Недавние запросы</div>'+a.map(function(x,i){return'<div class="rqi" data-i="'+RQ.indexOf(x)+'">'+esc(x)+'</div>'}).join('')+'<div class="rqc">Очистить</div>';l.hidden=false}
$('q').onfocus=rqShow;$('q').onblur=function(){rqSave($('q').value);$('rq').hidden=true};
$('q').onkeydown=function(e){if(e.key==='Enter'){rqSave($('q').value);$('rq').hidden=true}};
$('rq').onmousedown=function(e){e.preventDefault();var t=e.target;if(t.classList.contains('rqc')){RQ=[];try{localStorage.setItem('rq','[]')}catch(x){}$('rq').hidden=true}else if(t.dataset.i!==undefined){var v=RQ[+t.dataset.i];$('q').value=v;st.q=v;rqSave(v);$('rq').hidden=true;draw()}};
var STOP='<rect x="6" y="6" width="12" height="12" rx="1"/>';
function ask(t,p,ok,cb){$('cfT').textContent=t;$('cfP').textContent=p;$('cfOk').textContent=ok;$('cf').hidden=false;$('cfOk').onclick=function(){$('cf').hidden=true;cb()};$('cfNo').onclick=function(){$('cf').hidden=true}}
function act(s){return Object.keys(s.tm).some(function(i){return!s.tm[i].fired})}
function endCook(s){CK.splice(CK.indexOf(s),1);if(openId===s.id)openId=null;renderCook();renderDock()}
function tmr(s,i,stop){return'<div class="tmr" data-k="'+s.id+'-'+i+'"><div class="pbar"><i></i></div><span></span>'+(stop?'<button type="button" class="btn sm b-r" data-stop="'+i+'" title="Остановить таймер" aria-label="Остановить таймер">'+ic(STOP)+'</button>':'')+'</div>'}
function upd(){CK.forEach(function(s){Object.keys(s.tm).forEach(function(i){var m=s.tm[i],left=m.end-Date.now(),p=Math.min(100,100*(1-left/m.tot));document.querySelectorAll('[data-k="'+s.id+'-'+i+'"]').forEach(function(e){e.querySelector('i').style.width=p+'%';e.querySelector('span').textContent=m.stop?'Остановлен':left>0?mmss(left):'Готово'})})})}
function renderCook(dir){var m=$('ck'),s=sid(openId);if(!s){m.hidden=true;m.innerHTML='';return}
 if(s.v==null)s.v=s.i;
 var n=s.st.length,sp=s.st[s.v],dn=s.i+(s.fin?1:0),ac=act(s),last=s.v===n-1,tm=s.tm[s.v];
 m.innerHTML='<div class="px pad ckc'+(dir?' a-'+dir:'')+'"><div class="row ckh"><b>'+s.r.t+'</b><span class="hint">Шаг '+(s.v+1)+' из '+n+'</span><span style="flex:1"></span><button type="button" class="btn sm" id="ckM" title="Свернуть" aria-label="Свернуть">'+ic(MIN)+'</button><button type="button" class="btn sm b-r" id="ckE" title="Закончить досрочно" aria-label="Закончить досрочно">'+ic(XI)+'</button></div><div class="pbar"><i style="width:'+100*dn/n+'%"></i></div>'+(s.fin?'<p><b>Все шаги пройдены. Приятного аппетита!</b></p>':'')+
 (s.v!==s.i?'<p class="hint">Просмотр. Текущий шаг — '+(s.i+1)+'. <button type="button" class="btn sm" id="ckC">К текущему</button></p>':'')+'<div class="bb ckb">'+bb(sp.c,s.r.im)+'</div>'+(sp.t?(tm?tmr(s,s.v,!tm.fired):(s.v===s.i&&!s.fin?'<button type="button" class="btn b-g" id="ckT">Запустить таймер · '+sp.t+' мин</button>':'')):'')+
 '<div class="row" style="justify-content:space-between;margin-top:12px"><button type="button" class="btn" id="ckP"'+((ac?s.v===0:(s.v===0&&!s.fin))?' disabled':'')+'>← Назад</button><button type="button" class="btn b-g" id="ckN"'+((ac?last:!!s.fin)?' disabled':'')+'>'+(!ac&&last?'Готово':'Вперёд →')+'</button></div></div>';
 m.hidden=false;
 $('ckP').onclick=function(){if(ac)s.v--;else if(s.fin){s.fin=0}else{s.v--;s.i=s.v}renderCook('b');renderDock()};
 $('ckN').onclick=function(){if(ac)s.v++;else if(last)s.fin=1;else{s.v++;s.i=s.v}renderCook('f');renderDock()};
 if($('ckC'))$('ckC').onclick=function(){s.v=s.i;renderCook()};
 $('ckM').onclick=function(){openId=null;renderCook();renderDock()};
 $('ckE').onclick=function(){if(s.fin)finishCook(s);else ask('Закончить готовку?','Прогресс и запущенные таймеры будут потеряны. Вернуть их не получится.','Закончить',function(){endCook(s)})};
 if($('ckT'))$('ckT').onclick=function(){try{actx=actx||new(window.AudioContext||window.webkitAudioContext)();actx.resume()}catch(e){}s.tm[s.v]={end:Date.now()+sp.t*60000,tot:sp.t*60000,fired:0};renderCook();renderDock()};
 m.querySelectorAll('[data-stop]').forEach(function(b){b.onclick=function(){ask('Остановить таймер?','Отсчёт сбросится, при следующем запуске он начнётся с самого начала.','Остановить',function(){delete s.tm[b.dataset.stop];renderCook();renderDock()})}});
 upd()}
function renderDock(){var d=$('dock'),h='';CK.forEach(function(s){if(s.id===openId)return;var n=s.st.length,dn=s.i+(s.fin?1:0),k=Object.keys(s.tm).filter(function(i){return!s.tm[i].fired})[0];
 h+='<div class="dk px'+(s.al?' al':'')+'" data-id="'+s.id+'"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><b>'+s.r.t+'</b><span class="hint">'+dn+'/'+n+'</span></div><div class="row" style="flex-wrap:nowrap;gap:8px"><div class="pbar" style="flex:1;margin:0"><i style="width:'+100*dn/n+'%"></i></div><button type="button" class="btn sm b-r dkx" data-x="'+s.id+'" title="Закончить готовку" aria-label="Закончить готовку">'+ic(XI)+'</button></div>'+(s.al?'<div class="hint">⏰ Таймер шага '+s.al+' завершён</div>':'')+(k!==undefined?'<div class="hint">Таймер шага '+(+k+1)+'</div>'+tmr(s,k):'')+'</div>'});
 d.innerHTML=h;d.querySelectorAll('.dk').forEach(function(e){e.onclick=function(){var s=sid(+e.dataset.id);s.al=0;openId=s.id;renderCook();renderDock()}});
 d.querySelectorAll('.dkx').forEach(function(b){b.onclick=function(e){e.stopPropagation();var s=sid(+b.dataset.x);ask('Закончить готовку?','«'+unesc(s.r.t)+'»: прогресс и запущенные таймеры будут потеряны. Вернуть их не получится.','Закончить',function(){endCook(s)})}});upd()}
