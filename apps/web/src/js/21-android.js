/* Кнопка «Назад» в Android-приложении (Capacitor): закрыть окно → вернуться в каталог → выйти. */
(function(){var C=window.Capacitor;if(!C||!C.isNativePlatform||!C.isNativePlatform())return;var A=C.Plugins&&C.Plugins.App;if(!A)return;
 A.addListener('backButton',function(){
  if($('side').classList.contains('open')){side(false);return}
  var ids=['cf','nm','cm','mp','us','dod'];for(var i=0;i<ids.length;i++){if(!$(ids[i]).hidden){$(ids[i]).hidden=true;return}}
  if(!$('v-add').hidden){closeAdd();return}
  if(openId){openId=null;renderCook();renderDock();return}
  if(view!=='cat'||st.fav){st.fav=false;show('cat');return}
  A.exitApp()})})();
