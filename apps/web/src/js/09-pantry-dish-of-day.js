var UF={'г':['m',1],'гр':['m',1],'кг':['m',1000],'мл':['v',1],'л':['v',1000],'шт':['c',1],'шт.':['c',1],'':['c',1]};
function pq(t){var m=String(t).replace(',','.').match(/^\s*(\d+(?:\.\d+)?)\s*(.*)$/);return m?{n:+m[1],u:m[2].trim().toLowerCase()}:null}
function deduct(k,qt){var it=PAN.filter(function(x){return x.k===k})[0];if(!it)return'no';var a=pq(it.q),b=pq(qt);if(!a||!b)return'unk';var ua=UF[a.u],ub=UF[b.u];if(!ua||!ub||ua[0]!==ub[0])return'unk';var n=(a.n*ua[1]-b.n*ub[1])/ua[1];if(n<=1e-9)PAN.splice(PAN.indexOf(it),1);else it.q=(Math.round(n*100)/100)+(a.u?' '+a.u:'');return'ok'}
function toast(t){var e=$('toast');e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(function(){e.hidden=true},3500)}
var usS=null;
function finishCook(s){usS=s;$('usL').innerHTML=s.r.n.map(function(x,i){return'<div class="li"><input type="checkbox" data-u="'+i+'" checked style="width:auto;margin:0"><span style="flex:1">'+x.k+(PAN.some(function(p){return p.k===x.k})?'':' <span class="hint">нет дома</span>')+'</span><input class="pq" data-q="'+i+'"></div>'}).join('');$('usL').querySelectorAll('[data-q]').forEach(function(i){i.value=unesc(s.r.n[+i.dataset.q].q)});$('us').hidden=false}
function useDone(apply){var s=usS,ok=0,unk=[];if(apply)s.r.n.forEach(function(x,i){if(!$('usL').querySelector('[data-u="'+i+'"]').checked)return;var r=deduct(x.k,$('usL').querySelector('[data-q="'+i+'"]').value);if(r==='ok')ok++;else if(r==='unk')unk.push(x.k)});s.r.lc=iso(new Date());$('us').hidden=true;endCook(s);toast(apply?'Готовка завершена. Вычтено из «Дома»: '+ok+(unk.length?'. Не удалось пересчитать: '+unk.join(', '):''):'Готовка завершена.')}
$('usOk').onclick=function(){useDone(1)};$('usSk').onclick=function(){useDone(0)};$('usNo').onclick=function(){$('us').hidden=true};
$('aBack').onclick=function(){resetForm();closeAdd()};
$('addBtn').onclick=function(){resetForm();openAdd()};
PAN.push({k:'дрожжи',q:'7 г'});R[0].rt.me=4.5;R[0].lc=iso(addD(T0,-30));R[1].lc=iso(addD(T0,-2));R[2].lc=iso(addD(T0,-20));
var dodOn=true,dodR=null,dodW=[];try{dodOn=localStorage.getItem('dod')!=='0'}catch(e){}
function dsince(r){return r.lc?Math.floor((new Date()-new Date(r.lc))/864e5):null}
function flags(r){var f=[],d=dsince(r);if(d==null||d>=14)f.push('a');if(r.rt&&r.rt.me>=4&&r.rt.p>=4)f.push('b');if(PAN.length&&nm(r).every(function(k){return PAN.some(function(p){return p.k===k})}))f.push('c');return f}
function dodPick(){var by={a:[],b:[],c:[]},r;R.forEach(function(x){flags(x).forEach(function(f){by[f].push(x)})});var ks=Object.keys(by).filter(function(k){return by[k].length});
 if(ks.length){var L=by[ks[Math.floor(Math.random()*ks.length)]];if(L.length>1&&dodR)L=L.filter(function(x){return x!==dodR});r=L[Math.floor(Math.random()*L.length)]}else r=R[Math.floor(Math.random()*R.length)];dodR=r;dodW=flags(r)}
function dodWhy(){var r=dodR,t=[];if(dodW.indexOf('a')>-1){var d=dsince(r);t.push(d==null?'Это блюдо ещё ни разу не готовили — самое время попробовать.':'Это блюдо давно не готовили: последний раз '+d+' дн. назад.')}
 if(dodW.indexOf('b')>-1)t.push('Вы оба оценили его высоко: '+r.rt.me+' и '+r.rt.p+' из 5.');if(dodW.indexOf('c')>-1)t.push('Как раз хватает ингредиентов: всё нужное уже есть дома.');if(!t.length)t.push('Просто случайная идея на сегодня.');return t}
function renderDod(anim){var r=dodR,b=$('dodB');b.className='px pad dodc'+(anim?' pop':'');
 b.innerHTML='<button type="button" class="btn sm dodx" id="dClose" aria-label="Свернуть" title="Свернуть">'+ic(MIN)+'</button><h3 style="color:var(--tx);font-size:18px;margin:0 0 8px">Блюдо дня</h3><div class="tile'+(r.pic?' pic':'')+'" style="margin:0 auto 10px;max-width:240px">'+(r.pic?'<img src="'+r.pic+'" alt="">':icon(r.i,72))+'</div><h2 style="margin:0 0 8px;font-size:20px">'+r.t+'</h2>'+dodWhy().map(function(x){return'<p class="hint" style="margin:4px 0;font-size:14px">'+x+'</p>'}).join('')+'<div class="row" style="justify-content:center;margin-top:12px"><button class="btn b-g" id="dOpen">Открыть рецепт</button><button class="btn" id="dAdd">Добавить в меню</button></div><div class="row" style="justify-content:center;margin-top:8px"><button class="btn sm" id="dAgain">Другая идея</button></div>';
 $('dOpen').onclick=function(){$('dod').hidden=true;openR(r)};$('dAdd').onclick=function(){openMp(iso(new Date()),'Ужин',R.indexOf(r))};$('dAgain').onclick=function(){dodPick();renderDod(0)};$('dClose').onclick=function(){$('dod').hidden=true}}
function sparkle(){var c=$('dodC'),g=c.getContext('2d');c.width=innerWidth;c.height=innerHeight;var c1=getComputedStyle(document.documentElement).getPropertyValue('--ac').trim()||'#6a9f4e',P=[];
 function add(){var x=innerWidth*(.25+Math.random()*.5),y=innerHeight*(.18+Math.random()*.3);for(var i=0;i<34;i++){var a=Math.random()*6.283,s=2+Math.random()*4;P.push({x:x,y:y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:1,c:i%2?c1:'#e0a526'})}}
 add();setTimeout(add,300);setTimeout(add,650);var t0=performance.now();(function f(t){g.clearRect(0,0,c.width,c.height);P.forEach(function(p){p.x+=p.vx;p.y+=p.vy;p.vy+=.08;p.vx*=.985;p.l-=.011;if(p.l>0){g.globalAlpha=p.l;g.fillStyle=p.c;g.beginPath();g.arc(p.x,p.y,2.4,0,6.283);g.fill()}});if(t-t0<2600)requestAnimationFrame(f);else g.clearRect(0,0,c.width,c.height)})(t0)}
function openDod(anim){if(!dodR)dodPick();renderDod(anim);$('dod').hidden=false;if(anim&&!matchMedia('(prefers-reduced-motion:reduce)').matches)sparkle()}
$('dod').onclick=function(e){if(e.target===this)this.hidden=true};
$('dodBtn').onclick=function(){side(false);openDod(0)};
function dodUI(){function b(v,l){return'<button type="button" class="btn sm'+((dodOn?'1':'0')===v?' on':'')+'" data-dd="'+v+'">'+l+'</button>'}return'<div class="hint">Блюдо дня: раз в день предлагает идею из книги рецептов</div><div class="chips" style="margin-top:6px">'+b('1','Включено')+b('0','Выключено')+'</div>'}
$('dodBtn').hidden=!dodOn;
(function(){var t=iso(new Date()),go=function(){setTimeout(function(){if(dodOn)openDod(1)},500)};try{if(dodOn&&localStorage.getItem('dodDate')!==t){localStorage.setItem('dodDate',t);go()}}catch(e){go()}})();
var MF=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
function drawCal(){var c=$('mpCal'),m=mp.cm,y=m.getFullYear(),mo=m.getMonth(),off=(new Date(y,mo,1).getDay()+6)%7,dim=new Date(y,mo+1,0).getDate(),td=iso(new Date()),h='<div class="row" style="justify-content:space-between;flex-wrap:nowrap"><button type="button" class="btn sm" data-cm="-1" aria-label="Предыдущий месяц">‹</button><b>'+MF[mo]+' '+y+'</b><button type="button" class="btn sm" data-cm="1" aria-label="Следующий месяц">›</button></div><div class="cg">'+['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(function(d){return'<i class="cw">'+d+'</i>'}).join('');
 for(var i=0;i<off;i++)h+='<i></i>';for(var d=1;d<=dim;d++){var k=iso(new Date(y,mo,d));h+='<button type="button" class="cd'+(k===mp.d?' on':'')+(k===td?' td':'')+'" data-d="'+k+'">'+d+'</button>'}
 c.innerHTML=h+'</div>';c.querySelectorAll('[data-cm]').forEach(function(b){b.onclick=function(){mp.cm=new Date(y,mo+ +b.dataset.cm,1);drawCal()}});c.querySelectorAll('[data-d]').forEach(function(b){b.onclick=function(){mp.d=b.dataset.d;drawCal()}})}
function openAdd(){$('v-add').hidden=false;initAdd();$('v-add').scrollTop=0}
function closeAdd(){$('v-add').hidden=true}
$('aClose').onclick=function(){resetForm();closeAdd()};
setLogo();
setPairAv();
show('cat');
