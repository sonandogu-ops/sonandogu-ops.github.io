// 손안의도구 댓글 설정 파일 (Firebase 웹 앱 설정)
// 이 값은 공개되어도 괜찮은 값입니다. 보안은 Firestore 보안 규칙이 지켜줍니다.
window.SONANDOGU_FIREBASE = {
  apiKey: "AIzaSyDR7F8e_99sJn6GJn9eTfNS-3rpIgBrPQ0",
  authDomain: "sonandogu-deabf.firebaseapp.com",
  projectId: "sonandogu-deabf",
  storageBucket: "sonandogu-deabf.firebasestorage.app",
  messagingSenderId: "631788232685",
  appId: "1:631788232685:web:00d6d0a4dc8b51bebe11e4"
};

// 휴대폰(아이폰·안드로이드) 홈 화면에 설치한 앱에서는 구글 로그인 팝업이 막히거나 꼬일 수 있어서, 이 사이트 주소로 직접 돌아오는 방식으로 로그인한다.
// 그때 쓰는 로그인 도우미 파일은 /__/auth/ 에 올려 두었다.
(function(c){ try{ var sa=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  var ua=navigator.userAgent, mob=/iPhone|iPad|iPod|Android/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
  if(sa&&mob&&location.hostname==='sonandogu.com'){ c.authDomain='sonandogu.com'; c.__redirect=true; } }catch(e){} })(window.SONANDOGU_FIREBASE);
