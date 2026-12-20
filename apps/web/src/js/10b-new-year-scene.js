/* ═════════ Новогодняя сцена: падающий снег и горящие гирлянды ═════════
   Снег рисуется на холсте поверх фона раздела «Новый год» (под карточками), гирлянды собираются из SVG под ширину экрана.
   Анимация идёт только пока открыт этот раздел и страница видна; при «уменьшении движения» в системе всё статично. */
var nyScene=(function(){
 var cv,g,fl=[],raf=0,on=0,last=0,W=0,H=0,L=0,gro=null,
  still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches,
  COL=['#ff5a5a','#ffd84d','#5fd68a','#59b8ff','#ff86d8'];
 function mk(init){var r=1+Math.random()*2.6;return{x:Math.random()*W,y:init?Math.random()*H:-8,r:r,v:18+r*14+Math.random()*14,a:Math.random()*6.283,s:.4+Math.random()*.9,o:.45+Math.random()*.5}}
 function size(){var m=document.querySelector('main'),b=m.getBoundingClientRect(),w=Math.round(b.width),h=window.innerHeight,x=Math.round(b.left);
  if(w===W&&h===H&&x===L)return;W=w;H=h;L=x;var d=Math.min(2,window.devicePixelRatio||1);
  cv.width=Math.round(W*d);cv.height=Math.round(H*d);cv.style.left=L+'px';cv.style.width=W+'px';cv.style.height=H+'px';g.setTransform(d,0,0,d,0,0);
  var n=Math.max(30,Math.min(110,Math.round(W*H/16000)));while(fl.length<n)fl.push(mk(true));fl.length=n}
 function paint(dt){g.clearRect(0,0,W,H);g.fillStyle='#fff';
  for(var i=0;i<fl.length;i++){var f=fl[i];
   if(dt){f.y+=f.v*dt;f.a+=f.s*dt;f.x+=Math.sin(f.a)*14*dt;if(f.y>H+6){f=fl[i]=mk(false)}if(f.x<-8)f.x=W+8;else if(f.x>W+8)f.x=-8}
   g.globalAlpha=f.o;g.beginPath();g.arc(f.x,f.y,f.r,0,6.283);g.fill()}
  g.globalAlpha=1}
 function frame(t){if(!on)return;raf=requestAnimationFrame(frame);var dt=Math.min(.05,(t-last)/1000||0);last=t;size();paint(dt)}
 function onVis(){if(!on)return;if(document.hidden){cancelAnimationFrame(raf);raf=0}else if(!raf&&!still){last=performance.now();raf=requestAnimationFrame(frame)}}
 function onRes(){if(on){size();if(still)paint(0)}}
 return{
  start:function(){if(on)return;if(!cv){cv=document.createElement('canvas');cv.id='nySnow';cv.setAttribute('aria-hidden','true');g=cv.getContext('2d');document.body.appendChild(cv)}
   cv.hidden=false;on=1;W=H=L=0;size();document.addEventListener('visibilitychange',onVis);window.addEventListener('resize',onRes);
   if(still)paint(0);else{last=performance.now();raf=requestAnimationFrame(frame)}},
  stop:function(){if(!on)return;on=0;cancelAnimationFrame(raf);raf=0;if(cv)cv.hidden=true;document.removeEventListener('visibilitychange',onVis);window.removeEventListener('resize',onRes)},
  /* гирлянды: провисающие нити с лампочками, каждая мерцает со своей задержкой */
  garland:function(el){if(!el)return;if(gro)gro.disconnect();
   function build(){var w=Math.max(280,el.clientWidth),rows=w<560?1:2,n=Math.max(2,Math.round(w/190)),sw=w/n,sag=20,h=rows*34+44,s='',c=0;
    for(var r=0;r<rows;r++){var y0=8+r*34,off=r%2?sw/2:0;
     for(var i=-1;i<n+1;i++){var x0=i*sw+off,x1=x0+sw,cx=x0+sw/2,cy=y0+sag*2;
      s+='<path d="M'+x0.toFixed(1)+' '+y0+' Q'+cx.toFixed(1)+' '+cy+' '+x1.toFixed(1)+' '+y0+'" fill="none" stroke="#35574a" stroke-width="2"/>';
      var k=Math.max(3,Math.round(sw/42));
      for(var j=0;j<k;j++){var t=(j+.5)/k,u=1-t,bx=u*u*x0+2*u*t*cx+t*t*x1,by=u*u*y0+2*u*t*cy+t*t*y0;if(bx<-10||bx>w+10)continue;
       s+='<g class="bulb" style="--c:'+COL[c%COL.length]+';--d:'+((c*37%23)/10).toFixed(1)+'s" transform="translate('+bx.toFixed(1)+' '+by.toFixed(1)+')"><circle class="gl" cy="11" r="15"/><rect x="-2.6" y="-1" width="5.2" height="6" rx="1.2" fill="#223a31"/><ellipse class="bd" cy="11" rx="4.6" ry="6.8"/><ellipse cx="-1.5" cy="8.6" rx="1.2" ry="2.2" fill="#fff" opacity=".55"/></g>';c++}}}
    el.innerHTML='<svg width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" aria-hidden="true" focusable="false">'+s+'</svg>'}
   build();if(window.ResizeObserver){gro=new ResizeObserver(function(){build()});gro.observe(el)}}}
})();
/* сцена живёт, пока открыт раздел «Новый год» */
(function(){var _s=show;show=function(v){_s(v);if(v==='ny')nyScene.start();else nyScene.stop()}})();
