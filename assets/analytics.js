// 손안의도구 방문자 통계 (Cloudflare Web Analytics · 쿠키를 쓰지 않는 방식)
// Cloudflare에서 받은 토큰을 아래 따옴표 안에 넣으면 통계가 켜집니다.
(function(){
  var TOKEN='50724541c83044168f096f10e8e2c461';
  if(!TOKEN||TOKEN.indexOf('PASTE')===0) return;
  if(location.hostname!=='sonandogu.com') return;          // 내 컴퓨터에서 열어볼 땐 세지 않음
  if(navigator.webdriver) return;                          // 자동 검사 브라우저(사이트 점검·테스트)는 세지 않음
  // 내 방문 제외: 주소 끝에 ?owner=1 을 붙여 한 번 열면 이 브라우저는 집계하지 않는다. ?owner=0 으로 열면 다시 집계한다.
  try{
    var u=new URL(location.href), o=u.searchParams.get('owner');
    if(o==='1') localStorage.setItem('sonandogu-owner','1'); else if(o==='0') localStorage.removeItem('sonandogu-owner');
    if(o!==null){ u.searchParams.delete('owner'); history.replaceState(null,'',u.pathname+(u.search||'')+u.hash); }
    if(localStorage.getItem('sonandogu-owner')==='1') return;
  }catch(e){}
  var s=document.createElement('script'); s.defer=true;
  s.src='https://static.cloudflareinsights.com/beacon.min.js';
  s.setAttribute('data-cf-beacon',JSON.stringify({token:TOKEN}));
  document.head.appendChild(s);

  // Google Analytics 4 (웹 스트림 '손안의도구 웹'). 위와 같은 조건(실제 주소·사람 방문·내 방문 제외)에서만 켠다.
  // 페이지 조회(page_view)와 GA4 기본 향상된 측정만 쓰고, 광고·리마케팅 신호와 맞춤 이벤트는 쓰지 않는다.
  var GA4='G-5KQKV1HT7S';
  window.dataLayer=window.dataLayer||[];
  window.gtag=window.gtag||function(){ window.dataLayer.push(arguments); };
  window.gtag('js',new Date());
  window.gtag('config',GA4,{allow_google_signals:false,allow_ad_personalization_signals:false});
  var g=document.createElement('script'); g.async=true;
  g.src='https://www.googletagmanager.com/gtag/js?id='+GA4;
  document.head.appendChild(g);
})();
