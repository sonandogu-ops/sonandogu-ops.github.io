/* 블로그 글 휴대폰 하단 고정 CTA
 * - 화면 폭 760px 이하에서만, 스크롤 40% 이상이고 이 글의 계산기 링크를 아직 누르지 않았을 때 한 줄로 보여요
 * - 닫으면 이 탭에서는 다시 띄우지 않아요 */
(function(){
  var card=document.querySelector('.tcard a'); if(!card) return;
  var href=card.getAttribute('href'), name=card.textContent, KEY='sonandogu-scta-off:'+location.pathname;
  function off(){ try{ return sessionStorage.getItem(KEY)==='1'; }catch(e){ return false; } }
  if(off()) return;
  var clicked=false;
  document.addEventListener('click',function(e){ var a=e.target.closest&&e.target.closest('a'); if(a&&a.getAttribute('href')===href) clicked=true; },true);
  var bar=null;
  function build(){
    bar=document.createElement('div'); bar.className='scta'; bar.setAttribute('role','region'); bar.setAttribute('aria-label','이 글의 계산기');
    var t=document.createElement('span'); t.className='sc-t'; t.textContent='내 숫자로 계산하기';
    var a=document.createElement('a'); a.href=href; a.textContent=name;
    var x=document.createElement('button'); x.type='button'; x.setAttribute('aria-label','닫기'); x.textContent='×';
    x.onclick=function(){ try{ sessionStorage.setItem(KEY,'1'); }catch(e){} bar.classList.remove('on'); setTimeout(function(){ bar.remove(); },300); removeEventListener('scroll',check); };
    bar.append(t,a,x); document.body.appendChild(bar);
  }
  function check(){
    if(off()) return;
    var mobile=matchMedia('(max-width:760px)').matches;
    var max=document.documentElement.scrollHeight-innerHeight, ratio=max>0?scrollY/max:0;
    var show=mobile&&!clicked&&ratio>=0.4;
    if(show&&!bar) build();
    if(bar) bar.classList.toggle('on',show);
  }
  addEventListener('scroll',check,{passive:true}); addEventListener('resize',check);
})();
