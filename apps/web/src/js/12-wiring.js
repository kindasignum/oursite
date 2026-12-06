/* подключение к существующему приложению */
var _show=show;show=function(v){_show(v);$('v-ny').hidden=v!=='ny';$('v-nut').hidden=v!=='nut';if(v==='ny')renderNY();if(v==='nut')renderNut()};
var _nav=nav;nav=function(){_nav();$('navNY').hidden=!nyVis();$('navNY').className='btn'+(view==='ny'?' on':'');$('navNut').className='btn'+(view==='nut'?' on':'')};
var _openR=openR;openR=function(r){_openR(r);var h=document.createElement('div');h.className='px pad f';$('v-recipe').appendChild(h);nutCard(r,h)};
$('navNut').onclick=function(){show('nut')};$('navNY').onclick=function(){show('ny')};
nav();
