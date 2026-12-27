function bb(t,im,pv){var h=esc(t);h=h.replace(/\[step=(\d+)(?:,(\d+))?\]([\s\S]*?)\[\/step\]/g,function(m,n,t,c){return pv?'<div class="stp"><b>Шаг '+n+(+t?' · ⏱ '+t+' мин':'')+'</b>\n'+c+'</div>':c});['b','i','u'].forEach(function(x){h=h.replace(new RegExp('\\['+x+'\\]([\\s\\S]*?)\\[/'+x+'\\]','g'),'<'+x+'>$1</'+x+'>')});
 h=h.replace(/\[url=(https?:\/\/[^\]\s]+)\]([\s\S]*?)\[\/url\]/g,'<a href="$1" target="_blank" rel="noopener noreferrer">$2</a>').replace(/\[list(=1)?\]\s*([\s\S]*?)\[\/list\]\n?/g,function(m,n,b){var t=n?'ol':'ul';return'<'+t+'>'+b.split('[*]').slice(1).map(function(x){return'<li>'+x.trim()+'</li>'}).join('')+'</'+t+'>'});
 h=h.replace(/\[video\](https?:\/\/[^\[\s]+)\[\/video\]/g,function(m,u){var y=u.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/),v=u.match(/vimeo\.com\/(\d+)/),src=y?'https://www.youtube-nocookie.com/embed/'+y[1]:v?'https://player.vimeo.com/video/'+v[1]:'';return(src?'<div class="vid"><iframe src="'+src+'" allowfullscreen loading="lazy"></iframe></div>':'')+'<a href="'+u+'" target="_blank" rel="noopener noreferrer">▶ Открыть видео</a>'});
 return h.replace(/\[img=(\d+)\]/g,function(m,n){return im&&im[n]?'<img src="'+im[n]+'" alt="">':''}).replace(/\n/g,'<br>')}
function prev(){$('aP').innerHTML=bb($('aS').value,aImgs,1)||'<span class="hint">Здесь появится текст рецепта.</span>'}
function wrap(t){var e=$('aS'),a=e.selectionStart,b=e.selectionEnd;e.value=e.value.slice(0,a)+'['+t+']'+e.value.slice(a,b)+'[/'+t+']'+e.value.slice(b);e.focus();e.selectionStart=a+3;e.selectionEnd=b+3;prev()}
document.querySelectorAll('.tb [data-t]').forEach(function(b){b.onclick=function(){wrap(b.dataset.t)}});
$('aS').oninput=prev;
$('aImgB').onclick=function(){$('aImgF').click()};
$('aImgF').onchange=function(e){var f=e.target.files[0];if(!f)return;var rd=new FileReader();rd.onload=function(){var im=new Image();im.onload=function(){var k=Math.min(1,800/im.width),c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);
 aImgs.push(c.toDataURL(/png|webp|gif|svg/.test(f.type)?'image/png':'image/jpeg',.8));var t=$('aS'),p=t.selectionStart;t.value=t.value.slice(0,p)+'\n[img='+(aImgs.length-1)+']\n'+t.value.slice(p);prev()};im.src=rd.result};rd.readAsDataURL(f);e.target.value=''};
var IN={apple:'Яблоко',bread:'Хлеб',carrot:'Морковь',cake:'Торт',cookie:'Печенье',soup:'Суп',chicken:'Курица',salad:'Салат',steak:'Мясо',rice:'Рис',fish:'Рыба',pasta:'Паста',drink:'Напиток',bag:'Покупное'},aIv='apple',aXv='Плита',aDv=1,aImgs=[],aRows=[{k:'',q:''}];
function closeDD(){document.querySelectorAll('.ddl').forEach(function(l){l.hidden=true;l.classList.remove('up')});document.querySelectorAll('.dd-up').forEach(function(e){e.classList.remove('dd-up')})}
function ddLift(h){for(var e=h.parentElement;e;e=e.parentElement)if(e.classList.contains('px'))e.classList.add('dd-up')}
document.addEventListener('click',closeDD);
function mkDD(host,c){host.className='dd';host.innerHTML='<button type="button" class="btn"></button><div class="ddl" hidden>'+(c.search?'<input class="dds" placeholder="Поиск" autocomplete="off" spellcheck="false">':'')+(c.pin?'<div class="ddi pin" data-p="1">+ '+c.pin.l+'</div><hr>':'')+'<div class="ddo"></div></div>';
 var b=host.firstChild,l=b.nextSibling,o=l.querySelector('.ddo'),inp=l.querySelector('.dds'),sh=[];
 function cur(){if(c.off&&c.off())return'<span style="color:var(--tx2)">Используется своё изображение</span>';var it=c.items().filter(function(x){return x.v===c.val()})[0];return it?(it.i?icon(it.i,28):'')+'<span>'+it.l+'</span>':'<span style="color:var(--tx2)">'+(c.ph||'Выбрать')+'</span>'}
 function fill(q){sh=c.items().filter(function(x){return !q||x.l.toLowerCase().indexOf(q)>-1});o.innerHTML=sh.length?sh.map(function(x,n){return'<div class="ddi" data-n="'+n+'">'+(x.i?icon(x.i,28):'')+'<span>'+x.l+'</span></div>'}).join(''):'<div class="hint" style="padding:6px 8px">Ничего не найдено</div>'}
 b.onclick=function(e){e.stopPropagation();var was=l.hidden;closeDD();l.hidden=!was;if(was){ddLift(host);fill('');if(inp){inp.value='';inp.focus()}var r=l.getBoundingClientRect(),t=b.getBoundingClientRect();if(r.bottom>innerHeight-8&&t.top>r.height+8)l.classList.add('up')}};
 if(inp)inp.oninput=function(){fill(inp.value.toLowerCase())};
 l.onclick=function(e){e.stopPropagation();var t=e.target.closest('.ddi');if(!t)return;closeDD();if(t.dataset.p)c.pin.fn(inp?inp.value.trim():'');else{c.set(sh[+t.dataset.n].v);b.innerHTML=cur()}};
 var api={refresh:function(){b.disabled=!!(c.off&&c.off());b.innerHTML=cur()}};api.refresh();return api}
function setIcon(k){aIv=k;ddI.refresh()}
var ddI=mkDD($('aId'),{items:function(){return Object.keys(IN).map(function(k){return{v:k,l:IN[k],i:k}})},val:function(){return aIv},set:function(v){aIv=v},off:function(){return!!aPic}});
var ddX=mkDD($('aXd'),{items:function(){return MT.map(function(x){return{v:x,l:x}})},val:function(){return aXv},set:function(v){aXv=v}});
var ddD=mkDD($('aDd'),{items:function(){return[{v:1,l:'Легко'},{v:2,l:'Средне'},{v:3,l:'Сложно'}]},val:function(){return aDv},set:function(v){aDv=v}});
var nmCb=null;
function askNew(cb,v){nmCb=cb;$('nmI').value=v||'';$('nmE').textContent='';$('nm').hidden=false;$('nmI').focus()}
$('nmNo').onclick=function(){$('nm').hidden=true};
$('nmI').onkeydown=function(e){if(e.key==='Enter')$('nmOk').click()};
$('nmOk').onclick=function(){var k=esc($('nmI').value.trim().toLowerCase());if(!k){$('nmE').textContent='Введите название.';return}
 regProduct(k);$('nm').hidden=true;nmCb(k)};
function renderRows(){var h=$('aR');h.innerHTML='';aRows.forEach(function(r,i){var d=document.createElement('div');d.className='row ing';
 d.innerHTML='<div class="g"></div><input class="q" placeholder="Кол-во: 2 ст. л., на глаз"><button type="button" class="btn b-r rm" aria-label="Убрать">✕</button>';
 var q=d.querySelector('.q');q.value=r.q;q.oninput=function(){r.q=q.value};
 var dd=mkDD(d.firstChild,{items:function(){ingSync();return ING.map(function(k){return{v:k,l:k}})},val:function(){return r.k},set:function(v){r.k=v},search:1,ph:'Выберите продукт',pin:{l:'Новый продукт',fn:function(v){askNew(function(k){r.k=k;dd.refresh()},v)}}});
 d.querySelector('.rm').onclick=function(){aRows.splice(i,1);if(!aRows.length)aRows.push({k:'',q:''});renderRows()};h.appendChild(d)})}
$('aRadd').onclick=function(){aRows.push({k:'',q:''});renderRows()};
function syncKind(){var b=has(aG,'Купить и подать');$('aXd').parentNode.hidden=b;$('aDd').parentNode.hidden=b;$('aM').parentNode.hidden=b;if(b){aXv='Без готовки';aDv=1;ddAll()}$('aIngH').textContent=b?'Что купить':'Ингредиенты'}
function initG(){chips($('aG'),TG,tog(aG),function(t){return has(aG,t)},initG);syncKind()}
function initAdd(){initG();renderRows();prev()}
var cr={im:null,z:1,x:0,y:0,W:320,H:240,k:1.5,done:null},aPic='',drag=null;
function cb(){return Math.max(cr.W/cr.im.width,cr.H/cr.im.height)*cr.z}
function cdraw(){var g=$('cc').getContext('2d');g.clearRect(0,0,cr.W,cr.H);if(!cr.im)return;var b=cb(),w=cr.im.width*b,h=cr.im.height*b;cr.x=Math.min(0,Math.max(cr.W-w,cr.x));cr.y=Math.min(0,Math.max(cr.H-h,cr.y));g.drawImage(cr.im,cr.x,cr.y,w,h)}
function openCrop(f,W,H,k,done){var rd=new FileReader();rd.onload=function(){var im=new Image();im.onload=function(){cr={im:im,z:1,x:0,y:0,W:W,H:H,k:k,done:done,fmt:/png|webp|gif|svg/.test(f.type)?'image/png':'image/jpeg'};$('cc').width=W;$('cc').height=H;var b=cb();cr.x=(W-im.width*b)/2;cr.y=(H-im.height*b)/2;$('cz').value=1;$('cm').hidden=false;cdraw()};im.src=rd.result};rd.readAsDataURL(f)}
$('aPicB').onclick=function(){$('aPicF').click()};
$('aPicF').onchange=function(e){var f=e.target.files[0];if(f)openCrop(f,320,240,1.5,function(u){aPic=u;$('aPicP').src=u;$('aPicP').hidden=false;$('aPicX').hidden=false;ddI.refresh()});e.target.value=''};
$('cz').oninput=function(){var b0=cb();cr.z=+this.value;var b1=cb();cr.x=cr.W/2-((cr.W/2-cr.x)/b0)*b1;cr.y=cr.H/2-((cr.H/2-cr.y)/b0)*b1;cdraw()};
var cc=$('cc');
cc.onpointerdown=function(e){drag={x:e.clientX,y:e.clientY,ox:cr.x,oy:cr.y};cc.setPointerCapture(e.pointerId)};
cc.onpointermove=function(e){if(!drag)return;var k=cr.W/cc.getBoundingClientRect().width;cr.x=drag.ox+(e.clientX-drag.x)*k;cr.y=drag.oy+(e.clientY-drag.y)*k;cdraw()};
cc.onpointerup=function(){drag=null};
$('cNo').onclick=function(){$('cm').hidden=true};
$('cOk').onclick=function(){var o=document.createElement('canvas');o.width=Math.round(cr.W*cr.k);o.height=Math.round(cr.H*cr.k);var b=cb()*cr.k;o.getContext('2d').drawImage(cr.im,cr.x*cr.k,cr.y*cr.k,cr.im.width*b,cr.im.height*b);$('cm').hidden=true;cr.done(o.toDataURL(cr.fmt,.82))};
$('aPicX').onclick=function(){aPic='';$('aPicP').hidden=true;$('aPicX').hidden=true;ddI.refresh()};
var fo={};try{fo=JSON.parse(localStorage.getItem('fo')||'{}')}catch(e){}
document.querySelectorAll('.fg').forEach(function(d){var k=d.dataset.k;if(k in fo)d.open=fo[k];d.ontoggle=function(){fo[k]=d.open;try{localStorage.setItem('fo',JSON.stringify(fo))}catch(e){}}});
function lst(ord){var e=$('aS'),a=e.selectionStart,b=e.selectionEnd,sel=e.value.slice(a,b),ls=sel?sel.split('\n').filter(Boolean):['пункт'],pre=a>0&&e.value[a-1]!=='\n'?'\n':'';
 var t=pre+'[list'+(ord?'=1':'')+']\n'+ls.map(function(x){return'[*]'+x}).join('\n')+'\n[/list]\n';e.value=e.value.slice(0,a)+t+e.value.slice(b);e.focus();e.selectionStart=e.selectionEnd=a+t.length;prev()}
$('aUl').onclick=function(){lst(0)};$('aOl').onclick=function(){lst(1)};
$('aLn').onclick=function(){var e=$('aS'),a=e.selectionStart,b=e.selectionEnd,t=e.value.slice(a,b)||'текст';e.value=e.value.slice(0,a)+'[url=https://]'+t+'[/url]'+e.value.slice(b);e.focus();e.selectionStart=a+5;e.selectionEnd=a+13;prev()};
function avHTML(z){return me.pic?'<img class="av" style="width:'+z+'px;height:'+z+'px" alt="" src="'+me.pic+'">':icon(me.ai,z)}
function setPairAv(){$('pairAv').innerHTML=avHTML(36);$('pairNm').innerHTML=me.name+' и '+(me.partner||'партнёр')}
