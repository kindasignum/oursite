var PG='f';
function ag(r){return r.a===me.name?me.g:PG}
function avg(r){var v=[r.rt&&r.rt.me,r.rt&&r.rt.p].filter(Boolean);return v.length?v.reduce(function(a,b){return a+b})/v.length:-1}
function stars(v,c){return'<span class="stars '+(c||'')+'" style="--v:'+v+'" aria-label="'+v+' из 5">★★★★★</span>'}
function avOf(w,z){return'<span class="avw">'+(w==='me'?avHTML(z):icon('carrot',z))+'</span>'}
function rateHTML(r){var a=avg(r);if(a<0)return'';return'<div class="rate" data-i="'+R.indexOf(r)+'">'+(a>=0?stars(a)+'<span>'+a.toFixed(1)+'</span>':'<span class="hint">Нет оценок</span>')+'</div>'}
function hideTip(){$('tip').hidden=true}
function showTip(t){var tp=$('tip');tp.innerHTML=tipHTML(R[+t.dataset.i]);tp.hidden=false;var b=t.getBoundingClientRect();tp.style.left=Math.max(8,Math.min(innerWidth-tp.offsetWidth-8,b.left))+'px';tp.style.top=(b.bottom+tp.offsetHeight+10>innerHeight?b.top-tp.offsetHeight-6:b.bottom+6)+'px'}
$('grid').addEventListener('mouseover',function(e){var t=e.target.closest('.rate');if(t)showTip(t)});
$('grid').addEventListener('mouseout',function(e){if(!(e.relatedTarget&&e.relatedTarget.closest&&e.relatedTarget.closest('.rate')))hideTip()});
$('grid').addEventListener('click',function(e){var t=e.target.closest('.rate');if(t){e.stopPropagation();showTip(t)}},true);
document.addEventListener('click',hideTip);window.addEventListener('scroll',hideTip,true);
function rform(r,k){var m=r.rt&&r.rt.me||0,p=r.rt&&r.rt.p,a=avg(r);return'<div class="rf rf-'+k+(k==='m'?' px pad':'')+'"><h3>Ваша оценка</h3><div class="rin">'+stars(m,'big')+'</div><div class="row" style="justify-content:center"><span class="rv hint"></span>'+(m?'<button type="button" class="btn sm" data-rc>Сбросить</button>':'')+'</div><div class="hint" style="margin-top:6px">'+(me.partner||'Партнёр')+': '+(p?stars(p)+' '+p:'не оценил'+(PG==='f'?'а':''))+'</div>'+(a>=0?'<div class="hint">Средняя оценка: '+a.toFixed(1)+'</div>':'')+'</div>'}
function bindRate(r){var m=r.rt&&r.rt.me||0;
 document.querySelectorAll('#v-recipe .rin').forEach(function(el){var sv=el.firstChild,rv=el.parentNode.querySelector('.rv');
  function lab(v){rv.textContent=v?v+' из 5':'Не оценено'}function pos(e){var b=el.getBoundingClientRect();return Math.min(5,Math.max(.5,Math.ceil((e.clientX-b.left)/b.width*10)/2))}
  lab(m);el.onmousemove=function(e){var v=pos(e);sv.style.setProperty('--v',v);lab(v)};
  el.onmouseleave=function(){sv.style.setProperty('--v',m);lab(m)};
  el.onclick=function(e){r.rt=r.rt||{};r.rt.me=pos(e);openR(r)}});
 document.querySelectorAll('#v-recipe [data-rc]').forEach(function(b){b.onclick=function(){delete r.rt.me;openR(r)}})}
R[0].rt={p:5};R[2].rt={p:3};R[3].rt={p:1.5};R[5].rt={p:4};R[0].fp=1;R[3].fp=1;
var TT={b:'Жирный текст (Ctrl+B)',i:'Курсив (Ctrl+I)',u:'Подчёркнутый текст (Ctrl+U)'};
document.querySelectorAll('.tb [data-t]').forEach(function(b){b.title=TT[b.dataset.t]});
var T2={aUl:'Маркированный список (Ctrl+Shift+8)',aOl:'Нумерованный список (Ctrl+Shift+7)',aLn:'Ссылка (Ctrl+K)',aVid:'Видео с YouTube или Vimeo (Alt+V)',aStp:'Шаг готовки с порядком и таймером (Alt+S)',aImgB:'Картинка из файла (Alt+P)'};
Object.keys(T2).forEach(function(id){$(id).title=T2[id];$(id).setAttribute('aria-label',T2[id])});
document.querySelectorAll('.tb [data-t]').forEach(function(b){b.setAttribute('aria-label',TT[b.dataset.t])});
$('aS').addEventListener('keydown',function(e){var k=e.code,c=e.ctrlKey||e.metaKey,f=null;
 if(c&&!e.altKey&&!e.shiftKey)f={KeyB:function(){wrap('b')},KeyI:function(){wrap('i')},KeyU:function(){wrap('u')},KeyK:function(){$('aLn').click()}}[k];
 else if(c&&e.shiftKey&&!e.altKey)f={Digit8:function(){lst(0)},Digit7:function(){lst(1)}}[k];
 else if(e.altKey&&!c&&!e.shiftKey)f={KeyV:function(){$('aVid').click()},KeyS:function(){$('aStp').click()},KeyP:function(){$('aImgB').click()}}[k];
 if(f){e.preventDefault();f()}});
function bolts(d){if(skin==='mc')return pbolts(d);var h='<span class="bolts" title="'+['','Легко','Средне','Сложно'][d]+'" aria-label="Сложность: '+['','легко','средне','сложно'][d]+'">';for(var i=0;i<3;i++)h+='<svg viewBox="0 0 24 24" width="15" height="15"><path class="bz'+(i<d?'':' off')+'" d="M13 2L4 14h6l-1 8 9-12h-6z"/></svg>';return h+'</span>'}
function tipHTML(r){return'<div class="tg">'+[['me',me.name,me.g],['p',me.partner||'Партнёр',PG]].map(function(x){var v=r.rt&&r.rt[x[0]];return avOf(x[0],22)+'<b>'+x[1]+'</b>'+(v?stars(v)+'<span class="num">'+v+'</span>':'<span class="hint" style="grid-column:span 2">ещё не оценил'+(x[2]==='f'?'а':'')+'</span>')}).join('')+'</div>'}
var site={pic:'',ic:'cake'};try{site.pic=localStorage.getItem('logo')||'';site.ic=localStorage.getItem('logoI')||'cake'}catch(e){}
function logoHTML(z){return site.pic?'<img class="av" style="border-radius:8px;width:'+z+'px;height:'+z+'px" alt="" src="'+site.pic+'">':icon(site.ic,z)}
function setLogo(){$('logoImg').innerHTML=logoHTML(40);$('logoImg2').innerHTML=logoHTML(40)}
function setSite(u){site.pic=u;try{localStorage.setItem('logo',u)}catch(e){}setLogo();renderAcc()}
var skin='std';try{skin=localStorage.getItem('skin')||'std'}catch(e){}
document.documentElement.dataset.skin=skin;
function setSkin(k){skin=k;document.documentElement.dataset.skin=k;try{localStorage.setItem('skin',k)}catch(e){}refreshIcons()}
function isDark(){var t=document.documentElement.dataset.theme;return t?t==='dark':matchMedia('(prefers-color-scheme:dark)').matches}
function setMode(m){document.documentElement.dataset.theme=m;try{localStorage.setItem('theme',m)}catch(e){}}
function themeUI(){var d=isDark();function b(a,v,on,l){return'<button type="button" class="btn sm'+(on?' on':'')+'" data-'+a+'="'+v+'">'+l+'</button>'}
 return'<div class="hint">Оформление</div><div class="chips" style="margin:6px 0 12px">'+b('sk','std',skin==='std','Стандартный')+b('sk','mc',skin==='mc','Minecraft')+'</div><div class="hint">Режим</div><div class="chips" style="margin-top:6px">'+b('md','light',!d,'Дневной')+b('md','dark',d,'Ночной')+'</div><div class="hint" style="margin-top:12px">Фон сайта</div><div class="row" style="margin-top:6px"><button type="button" class="btn sm b-g" id="bgB">Загрузить картинку</button>'+(bgImg?'<button type="button" class="btn sm b-r" id="bgX">Убрать</button>':'')+'</div><input type="file" id="bgF" accept="image/*" hidden>'}
var PXC={};
function h2r(h){return[1,3,5].map(function(i){return parseInt(h.substr(i,2),16)})}
function pxIcon(n,s){if(!PXC[n]){var g=I[n],W=18,cell=function(x,y){x-=1;y-=1;return x<0||y<0||x>15||y>15?null:(g[y>>1][x>>1]!=='.'?g[y>>1][x>>1]:null)},rows=[];
 for(var y=0;y<W;y++){var row=[];for(var x=0;x<W;x++){var c=cell(x,y),col=null;
  if(c){var r=h2r(P[c]),d=0,f=function(a,b){return cell(a,b)};if(!f(x,y-1)||!f(x-1,y))d+=38;if(!f(x,y+1)||!f(x+1,y))d-=44;d+=((x*7+y*13)%5===0?-14:0)+((x*3+y*5)%7===0?10:0);col='rgb('+r.map(function(v){return Math.max(0,Math.min(255,v+d))}).join(',')+')'}
  else if(cell(x,y-1)||cell(x,y+1)||cell(x-1,y)||cell(x+1,y))col='#2a1d12';
  row.push(col)}rows.push(row)}
 var h='';rows.forEach(function(row,y){for(var x=0;x<W;){var c=row[x],e=x;while(e<W&&row[e]===c)e++;if(c)h+='<rect x="'+x+'" y="'+y+'" width="'+(e-x)+'" height="1" fill="'+c+'"/>';x=e}});PXC[n]=h}
 return'<svg viewBox="0 0 18 18" width="'+s+'" height="'+s+'" aria-hidden="true">'+PXC[n]+'</svg>'}
function icon(n,s){return skin==='mc'?pxIcon(n,s):smIcon(n,s)}
function refreshIcons(){document.querySelectorAll('[data-i][data-s]').forEach(function(e){e.innerHTML=icon(e.dataset.i,+e.dataset.s)});setLogo();setPairAv();ddAll();if(view==='cat')draw();if(view==='acc')renderAcc();if(view==='recipe'&&cur)openR(cur);if(openId)renderCook()}
var bgImg='';try{bgImg=localStorage.getItem('bg')||''}catch(e){}
function accentFrom(src,done){var im=new Image();im.onload=function(){var c=document.createElement('canvas');c.width=c.height=48;var g=c.getContext('2d');g.drawImage(im,0,0,48,48);var d=g.getImageData(0,0,48,48).data,H=[],i;for(i=0;i<36;i++)H.push(0);
 for(i=0;i<d.length;i+=4){var r=d[i]/255,gg=d[i+1]/255,b=d[i+2]/255,mx=Math.max(r,gg,b),mn=Math.min(r,gg,b),df=mx-mn,l=(mx+mn)/2;if(df<.08)continue;var w=df,h=mx===r?((gg-b)/df+6)%6:mx===gg?(b-r)/df+2:(r-gg)/df+4;w*=1-Math.abs(2*l-1);if(w<.04)continue;H[Math.floor(h*6)%36]+=w}
 var S=H.map(function(v,k){return H[(k+35)%36]+2*v+H[(k+1)%36]}),a=0;for(i=1;i<36;i++)if(S[i]>S[a])a=i;
 if(S[a]<1.5){done([253,330]);return}
 var bi=-1;for(i=0;i<36;i++){var dist=Math.min((i-a+36)%36,(a-i+36)%36);if(dist>=4&&S[i]>=S[a]*.25&&(bi<0||S[i]>S[bi]))bi=i}
 var h1=a*10+5;done([h1,bi<0?(h1+40)%360:bi*10+5])};im.onerror=function(){done([253,330])};im.src=src}
function applyBg(){$('bgl').style.setProperty('--bgimg',bgImg?'url("'+bgImg+'")':'none');document.documentElement.classList.toggle('hasbg',!!bgImg);var rs=document.documentElement.style;
 if(!bgImg){rs.removeProperty('--h1');rs.removeProperty('--h2');return}
 var src=bgImg;accentFrom(src,function(a){if(bgImg!==src)return;rs.setProperty('--h1',a[0]);rs.setProperty('--h2',a[1])})}
function saveBg(){try{localStorage.setItem('bg',bgImg)}catch(e){}applyBg()}
function setBg(f){var rd=new FileReader();rd.onload=function(){var im=new Image();im.onload=function(){var k=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);bgImg=c.toDataURL('image/jpeg',.8);saveBg();renderAcc()};im.src=rd.result};rd.readAsDataURL(f)}
applyBg();
