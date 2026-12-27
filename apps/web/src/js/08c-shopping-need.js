/* ───── Закупки: в список попадает только то, чего не хватает дома ─────
   Количества разных рецептов складываются по единицам (г/кг, мл/л, шт, ложки), «по вкусу» не плодится строками:
   если у продукта есть объём, к нему добавляется запас 10 %, иначе остаётся одна пометка. Из нужного вычитается то, что есть в «Дома». */
var QU={'г':['m',1],'гр':['m',1],'грамм':['m',1],'грамма':['m',1],'граммов':['m',1],'кг':['m',1000],'килограмм':['m',1000],
 'мл':['v',1],'л':['v',1000],'литр':['v',1000],'литра':['v',1000],'литров':['v',1000],
 'шт':['c',1],'штук':['c',1],'штуки':['c',1],'штука':['c',1],'':['c',1],
 'чл':['s',1],'чайнаяложка':['s',1],'чайныеложки':['s',1],'чайныхложек':['s',1],'стл':['s',3],'столоваяложка':['s',3],'столовыеложки':['s',3],'столовыхложек':['s',3]};
/* «2 шт», «1/2 ст. л.», «2–3 ст. л.» → { v, fam, lab }; без количества («по вкусу», «есть») → null */
function qp(t){t=String(t==null?'':t).trim();if(!t)return null;var m=t.match(/^(\d+)\s*\/\s*(\d+)\s*(.*)$/),n,u;
 if(m){n=+m[1]/+m[2];u=m[3]}
 else{m=t.match(/^(\d+(?:[.,]\d+)?)(?:\s*[-–]\s*(\d+(?:[.,]\d+)?))?\s*(.*)$/);if(!m)return null;n=parseFloat((m[2]||m[1]).replace(',','.'));u=m[3]}
 u=u.trim();var key=u.toLowerCase().replace(/[\s.]/g,''),f=QU[key];
 return f?{v:n*f[1],fam:f[0],lab:f[0]}:{v:n,fam:'u:'+key,lab:u}}
/* накопитель: складывает строки количества (через « + ») с множителем порций */
function qacc(a,str,mul){a=a||{S:{},raw:[]};String(str==null?'':str).split(/\s\+\s/).forEach(function(p){p=p.trim();if(!p)return;var q=qp(p);
 if(q){var s=a.S[q.fam]||(a.S[q.fam]={v:0,lab:q.lab});s.v+=q.v*(mul||1)}else{var r=p.toLowerCase();if(a.raw.indexOf(r)<0)a.raw.push(r)}});return a}
function qone(fam,v,lab,up){
 if(fam==='m'){v=up?Math.ceil(v-1e-9):Math.round(v);return v>=1000?+(v/1000).toFixed(2)+' кг':v+' г'}
 if(fam==='v'){v=up?Math.ceil(v-1e-9):Math.round(v);return v>=1000?+(v/1000).toFixed(2)+' л':v+' мл'}
 if(fam==='s'){var t=up?Math.ceil(v*2-1e-9)/2:Math.round(v*2)/2;if(t>=3){var st=Math.floor(t/3),rem=t-3*st;return st+' ст. л.'+(rem>0?' + '+rem+' ч. л.':'')}return t+' ч. л.'}
 v=up?Math.round(v):+v.toFixed(2);return v+(fam==='c'?' шт':' '+lab)}
/* taste=true: «по вкусу» растворяется в объёме (+10 %); taste=false: пометки остаются после чисел */
function qout(a,taste){var fams=Object.keys(a.S).filter(function(f){return a.S[f].v>1e-9});
 if(!fams.length)return a.raw.join(' + ');
 var k=taste&&a.raw.length?1.1:1,t=fams.map(function(f){return qone(f,a.S[f].v*k,a.S[f].lab,k>1)});
 return(taste?t:t.concat(a.raw)).join(' + ')}
/* итог по списку строк {k,q,mul} (чек-лист «Нового года») */
function agg(L){var o={},ks=[];L.forEach(function(x){if(!o[x.k]){o[x.k]=null;ks.push(x.k)}o[x.k]=qacc(o[x.k],unesc(x.q),x.mul)});
 return ks.map(function(k){return{k:k,q:qout(o[k],true)}})}
/* что есть дома по продукту: null — нет; unk — количество не указано («есть»), считаем, что хватает */
function pantryOf(k){var f=null,any=false,unk=false;PAN.forEach(function(x){if(x.k!==k)return;any=true;var q=qp(unesc(x.q));if(!q){unk=true;return}f=f||{};f[q.fam]=(f[q.fam]||0)+q.v});return any?{f:f||{},unk:unk}:null}
/* сколько нужно докупить: сумма по источникам минус «Дома», затем запас на «по вкусу». '' — докупать нечего */
function needText(k,strs){var a=null;strs.forEach(function(s){a=qacc(a,s,1)});if(!a)return'';
 var fams=Object.keys(a.S).filter(function(f){return a.S[f].v>1e-9}),h=pantryOf(k);
 if(h){if(h.unk)return'';fams.forEach(function(f){if(h.f[f]!=null)a.S[f].v-=h.f[f];else a.S[f].v=0});
  if(!fams.some(function(f){return a.S[f].v>1e-9}))return''}
 return qout(a,true)}
/* Добавляет в список покупок продукты из rows [{k,q,mul}] от источника src. Повторное добавление из того же источника
   обновляет количество, а не удваивает его. Ручные записи не трогаются: из них вычитать «Дома» не нужно. */
function shopAdd(rows,src){var g={},ks=[],res={added:0,upd:0,skipped:0};
 rows.forEach(function(r){if(!g[r.k]){g[r.k]=null;ks.push(r.k)}g[r.k]=qacc(g[r.k],unesc(r.q),r.mul||1)});
 ks.forEach(function(k){var gross=qout(g[k],false),it=SHOP.filter(function(x){return x.k===k&&!x.done})[0],by={};
  if(it){if(it.by){Object.keys(it.by).forEach(function(s){by[s]=it.by[s]})}else by[it.src||'вручную']=it.q}
  by[src]=gross;
  var man=by['вручную'],auto=Object.keys(by).filter(function(s){return s!=='вручную'}).map(function(s){return by[s]}),
   at=auto.length?needText(k,auto):'',txt;
  if(!auto.length)txt=man;else if(man)txt=qout(qacc(qacc(null,man,1),at,1),false);else txt=at;
  if(!txt){if(it)SHOP.splice(SHOP.indexOf(it),1);res.skipped++;return}
  if(it){it.by=by;it.q=txt;it.src=Object.keys(by).join(', ');res.upd++}
  else{SHOP.push({k:k,q:txt,done:0,src:src,by:by});res.added++}});
 return res}
/* «Купленное — домой»: количества одного продукта складываются, а не множатся записями */
function pantryMerge(k,q){var b=qp(unesc(q)),it=PAN.filter(function(x){return x.k===k})[0],a=it&&qp(unesc(it.q));
 if(it&&a&&b&&a.fam===b.fam){it.q=qout(qacc(qacc(null,unesc(it.q),1),unesc(q),1),false);return}
 if(it&&!a&&!b)return;
 PAN.push({k:k,q:q})}
