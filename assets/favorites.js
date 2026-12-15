/* 손안의도구 즐겨찾기(마이 툴박스) + 구글 로그인 + 저장한 날짜 동기화
 * - 로그인 없이도 즐겨찾기는 브라우저(LocalStorage)에 바로 저장된다.
 * - 로그인하면 Firebase Auth(구글) + Firestore users/{uid} 문서에 같은 목록을 저장해 기기 간에 맞춘다.
 * - 메인 화면에서는 카드의 별과 '내 툴박스'를, 각 도구 페이지에서는 제목 옆 별과 헤더 검색·로그인을 붙인다.
 * - Firebase SDK는 로그인 창을 열거나, 이전에 로그인한 적이 있을 때만 불러온다.
 * - 새 도구를 만들면 아래 TOOLS 목록과 NAMES에 주소를 추가해야 별이 동작한다.
 * - 블로그 글에는 하트(좋아요)를 단다. 좋아요는 로그인한 사람만 누를 수 있고, users/{uid}.likes에 저장돼 '마이'에서 모아 본다.
 */
(function(){
'use strict';
var KEY='sonandogu-favs-v1', DKEY='sonandogu-date-saved', HINT='sonandogu-authed', TIPKEY='sonandogu-fav-tip', V='10.12.2';
var BASE='https://www.gstatic.com/firebasejs/'+V+'/';
var RKEY='sonandogu-auth-redirect';
var MAX=30, DMAX=12, LKEY='sonandogu-likes-v1', LMAX=100;
var TOOLS=['/wage/','/salary/','/freelance-tax/','/severance/','/unemployment/','/insurance/','/leave/','/worktime/','/year-end-tax/','/vat/','/loan/','/savings/','/rent-convert/','/date/','/calendar/','/age/','/holiday/','/military/','/dutch/','/percent/','/pyeong/','/bmi/','/gpa/','/charcount/','/receipt/','/party/team/','/party/roulette/','/party/ladder/','/party/manito/','/party/lots/','/random/','/traditional/yut/'];
var NAMES={'/wage/':'알바 급여 계산기','/salary/':'연봉 실수령액 계산기','/freelance-tax/':'3.3%·2.2% 계산기','/severance/':'퇴직금 계산기','/unemployment/':'실업급여 계산기','/insurance/':'4대보험 계산기','/leave/':'연차 계산기','/worktime/':'근무시간 계산기','/year-end-tax/':'연말정산 계산기','/vat/':'부가세 계산기','/loan/':'대출 이자 계산기','/savings/':'적금·예금 이자 계산기','/rent-convert/':'전월세 전환 계산기','/date/':'날짜 계산기','/calendar/':'일정 달력','/age/':'만 나이 계산기','/holiday/':'연휴 계산기','/military/':'전역일 계산기','/dutch/':'더치페이 계산기','/percent/':'퍼센트 계산기','/pyeong/':'평수 계산기','/bmi/':'BMI 계산기','/gpa/':'학점 계산기','/charcount/':'글자수 세기','/receipt/':'간이영수증 작성기','/party/team/':'팀 나누기','/party/roulette/':'룰렛 돌리기','/party/ladder/':'사다리타기','/party/manito/':'마니또 뽑기','/party/lots/':'제비뽑기','/random/':'랜덤 숫자 뽑기','/traditional/yut/':'온라인 윷놀이'};
var CATS=[{"id":"work","n":"급여·근로","c":"#FF4A12","c1":"#FF8A3D","g":"급","t":["/wage/","/salary/","/freelance-tax/","/severance/","/unemployment/","/insurance/","/leave/","/worktime/"]},{"id":"tax","n":"세금·금융","c":"#E08600","c1":"#F7B32B","g":"세","t":["/year-end-tax/","/vat/","/loan/","/savings/","/rent-convert/"]},{"id":"date","n":"날짜·시간","c":"#2F66F0","c1":"#5E9BFF","g":"날","t":["/date/","/calendar/","/age/","/holiday/","/military/"]},{"id":"life","n":"생활 계산","c":"#E5485E","c1":"#FF7A8A","g":"생","t":["/dutch/","/percent/","/pyeong/","/bmi/","/gpa/"]},{"id":"doc","n":"글·문서","c":"#6A4FE8","c1":"#9B8AFB","g":"글","t":["/charcount/","/receipt/"]},{"id":"party","n":"모임·뽑기","c":"#12985B","c1":"#3DCB8C","g":"뽑","t":["/party/team/","/party/roulette/","/party/ladder/","/party/manito/","/party/lots/","/random/"]},{"id":"game","n":"게임·놀이","c":"#0E9494","c1":"#2CC5C5","g":"놀","t":["/traditional/yut/"]}];/*cats*/  /* 분류와 도구 목록 (build_tools.py가 채움) */
var HOLI={"2026-01-01":"신정","2026-02-16":"설날 연휴","2026-02-17":"설날","2026-02-18":"설날 연휴","2026-03-01":"삼일절","2026-03-02":"대체공휴일(삼일절)","2026-05-01":"노동절","2026-05-05":"어린이날","2026-05-24":"부처님오신날","2026-05-25":"대체공휴일(부처님오신날)","2026-06-03":"전국동시지방선거","2026-06-06":"현충일","2026-07-17":"제헌절","2026-08-15":"광복절","2026-08-17":"대체공휴일(광복절)","2026-09-24":"추석 연휴","2026-09-25":"추석","2026-09-26":"추석 연휴","2026-10-03":"개천절","2026-10-05":"대체공휴일(개천절)","2026-10-09":"한글날","2026-12-25":"성탄절","2027-01-01":"신정","2027-02-06":"설날 연휴","2027-02-07":"설날","2027-02-08":"설날 연휴","2027-02-09":"대체공휴일(설날)","2027-03-01":"삼일절","2027-05-01":"노동절","2027-05-03":"대체공휴일(노동절)","2027-05-05":"어린이날","2027-05-13":"부처님오신날","2027-06-06":"현충일","2027-07-17":"제헌절","2027-07-19":"대체공휴일(제헌절)","2027-08-15":"광복절","2027-08-16":"대체공휴일(광복절)","2027-09-14":"추석 연휴","2027-09-15":"추석","2027-09-16":"추석 연휴","2027-10-03":"개천절","2027-10-04":"대체공휴일(개천절)","2027-10-09":"한글날","2027-10-11":"대체공휴일(한글날)","2027-12-25":"성탄절","2027-12-27":"대체공휴일(성탄절)"};/*holi*/  /* 공휴일 (연휴 계산기 데이터, build_tools.py가 채움) */
var ICONS={"/wage/":"₩","/salary/":"연","/freelance-tax/":"3.3","/severance/":"퇴","/unemployment/":"실","/insurance/":"보","/leave/":"휴","/worktime/":"시","/year-end-tax/":"정","/vat/":"부","/loan/":"대","/savings/":"적","/rent-convert/":"전","/date/":"<svg width=\"26\" height=\"26\" viewBox=\"0 0 26 26\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"4\" y=\"5.5\" width=\"18\" height=\"16\" rx=\"3\"/><path d=\"M4 10.5h18M9 3.5v4M17 3.5v4\"/><path d=\"M9.5 15.5l2.2 2.2 4.3-4.4\"/></svg>","/calendar/":"달","/age/":"만","/holiday/":"공","/military/":"군","/dutch/":"<svg width=\"26\" height=\"26\" viewBox=\"0 0 26 26\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.2\" stroke-linecap=\"round\"><circle cx=\"8\" cy=\"8\" r=\"3.2\"/><circle cx=\"18\" cy=\"8\" r=\"3.2\"/><path d=\"M3 21c0-3 2.2-5 5-5s5 2 5 5M13 21c0-3 2.2-5 5-5s5 2 5 5\"/></svg>","/percent/":"%","/pyeong/":"평","/bmi/":"체","/gpa/":"학","/charcount/":"가","/receipt/":"<svg width=\"26\" height=\"26\" viewBox=\"0 0 26 26\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 3h14v20l-3.5-2-3.5 2-3.5-2L6 23z\"/><path d=\"M10 9h6M10 13h6\"/></svg>","/party/team/":"<svg width=\"26\" height=\"26\" viewBox=\"0 0 26 26\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.2\" stroke-linecap=\"round\"><circle cx=\"7\" cy=\"8\" r=\"2.6\"/><circle cx=\"19\" cy=\"8\" r=\"2.6\"/><path d=\"M2.5 19c0-2.6 2-4.4 4.5-4.4s4.5 1.8 4.5 4.4M14.5 19c0-2.6 2-4.4 4.5-4.4s4.5 1.8 4.5 4.4\"/><path d=\"M13 4v18\" stroke-dasharray=\"2 3\"/></svg>","/party/roulette/":"<svg width=\"26\" height=\"26\" viewBox=\"0 0 26 26\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.2\"><circle cx=\"13\" cy=\"14\" r=\"9\"/><path d=\"M13 5v18M4 14h18M6.6 7.6l12.8 12.8M19.4 7.6L6.6 20.4\" stroke-width=\"1.4\"/><path d=\"M10.5 1.8h5L13 5z\" fill=\"#fff\" stroke=\"none\"/></svg>","/party/ladder/":"<svg width=\"26\" height=\"26\" viewBox=\"0 0 26 26\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.2\" stroke-linecap=\"round\"><path d=\"M6 3v20M13 3v20M20 3v20M6 8h7M13 13h7M6 18h7\"/></svg>","/party/manito/":"<svg width=\"26\" height=\"26\" viewBox=\"0 0 26 26\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3.5\" y=\"10\" width=\"19\" height=\"5\" rx=\"1.5\"/><path d=\"M5 15v7.5h16V15M13 10v12.5M13 10c-1.6-4.4-6.6-4.2-6.6-1.6 0 1.8 3 1.7 6.6 1.6zM13 10c1.6-4.4 6.6-4.2 6.6-1.6 0 1.8-3 1.7-6.6 1.6z\"/></svg>","/party/lots/":"<svg width=\"26\" height=\"26\" viewBox=\"0 0 26 26\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.2\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"6\" width=\"10\" height=\"14\" rx=\"2\" transform=\"rotate(-10 8 13)\"/><rect x=\"12\" y=\"5\" width=\"10\" height=\"14\" rx=\"2\" transform=\"rotate(8 17 12)\"/></svg>","/random/":"<svg width=\"26\" height=\"26\" viewBox=\"0 0 26 26\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.2\" stroke-linejoin=\"round\"><rect x=\"4\" y=\"4\" width=\"18\" height=\"18\" rx=\"4\"/><circle cx=\"9.5\" cy=\"9.5\" r=\"1.4\" fill=\"#fff\" stroke=\"none\"/><circle cx=\"16.5\" cy=\"16.5\" r=\"1.4\" fill=\"#fff\" stroke=\"none\"/><circle cx=\"13\" cy=\"13\" r=\"1.4\" fill=\"#fff\" stroke=\"none\"/></svg>","/traditional/yut/":"<svg width=\"26\" height=\"26\" viewBox=\"0 0 28 28\" fill=\"#fff\"><rect x=\"3\" y=\"4\" width=\"4\" height=\"20\" rx=\"2\"/><rect x=\"9.3\" y=\"4\" width=\"4\" height=\"20\" rx=\"2\" opacity=\".75\"/><rect x=\"15.6\" y=\"4\" width=\"4\" height=\"20\" rx=\"2\"/><rect x=\"21.9\" y=\"4\" width=\"4\" height=\"20\" rx=\"2\" opacity=\".75\"/></svg>"};/*icons*/  /* 도구 아이콘 (build_tools.py가 채움) */
var HOT=[["자소서","자소서 줄바꿈"],["n빵","N빵 계산기"],["팀","팀정하기 룰렛"],["제비","제비뽑기"],["마니또","마니또 뽑기"],["전역일","전역일 계산기"],["윷놀이","윷놀이 게임"],["조 이름","조 이름 추천"]];/*hot*/  /* 검색창 아래 많이 찾는 검색어 (build_tools.py가 채움) */
var $=function(id){return document.getElementById(id);};
function el(tag,cls,text){var e=document.createElement(tag); if(cls) e.className=cls; if(text!=null) e.textContent=text; return e;}
function ls(k,v){try{ if(v===undefined) return localStorage.getItem(k); if(v===null) localStorage.removeItem(k); else localStorage.setItem(k,v);}catch(e){} return null;}

var cards=[].slice.call(document.querySelectorAll('.cat a.t'));
var isHome=cards.length>0;
var valid={}; TOOLS.forEach(function(h){valid[h]=1;}); cards.forEach(function(c){valid[c.getAttribute('href')]=1;});
var byHref={}; cards.forEach(function(c){byHref[c.getAttribute('href')]=c;});
var here=(function(){var p=location.pathname.replace(/index\.html$/,''); return /\/$/.test(p)?p:p+'/';})();
/* 최근 쓴 도구 — 도구를 열면 최근 6개를 이 기기에 남긴다 (MY '최근 사용', 홈 맨 위 칩)
 * 형식: [{path:'/salary/', at:시각}, ...] 최근 것이 앞. 예전 한 개짜리 {path,at} 값은 배열로 옮긴다 */
var RK='sd_my_recent', RMAX=6;
function loadRecent(){
  var r=null; try{ r=JSON.parse(ls(RK)||'null'); }catch(e0){}
  if(r&&!Array.isArray(r)&&typeof r==='object') r=[r];
  var seen={}, out=[];
  (Array.isArray(r)?r:[]).forEach(function(x){ if(x&&typeof x.path==='string'&&TOOLS.indexOf(x.path)>=0&&!seen[x.path]){ seen[x.path]=1; out.push({path:x.path,at:(+x.at>0?+x.at:Date.now())}); } });
  return out.slice(0,RMAX);
}
try{
  var rl=loadRecent();
  if(TOOLS.indexOf(here)>=0) rl=[{path:here,at:Date.now()}].concat(rl.filter(function(x){ return x.path!==here; })).slice(0,RMAX);
  var rs=JSON.stringify(rl); if(rl.length&&ls(RK)!==rs) ls(RK,rs);
}catch(e9){}

function clean(a){var seen={},o=[]; (a||[]).forEach(function(h){ if(typeof h==='string'&&valid[h]&&!seen[h]){seen[h]=1; o.push(h);} }); return o.slice(0,MAX);}
function union(a,b){return clean((a||[]).concat(b||[]));}
function same(a,b){return a.length===b.length&&a.every(function(x,i){return x===b[i];});}
function loadLocal(){try{return clean(JSON.parse(ls(KEY)||'[]'));}catch(e){return [];}}

/* 저장한 날짜(날짜 계산기) */
function cleanDates(a){
  var o=[]; (Array.isArray(a)?a:[]).forEach(function(x){
    if(!x||typeof x!=='object') return; if(x.t!=='dday'&&x.t!=='anniv') return;
    if(typeof x.d!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(x.d)) return;
    var it={t:x.t,d:x.d,n:String(x.n==null?'':x.n).slice(0,40)}; if(x.t==='anniv') it.one=!!x.one;
    if(!o.some(function(y){return y.t===it.t&&y.d===it.d;})) o.push(it);
  });
  return o.slice(0,DMAX);
}
function loadDates(){try{return cleanDates(JSON.parse(ls(DKEY)||'[]'));}catch(e){return [];}}
function unionDates(a,b){return cleanDates((a||[]).concat(b||[]));}
function sameDates(a,b){return JSON.stringify(a)===JSON.stringify(b);}

/* 좋아요한 글: [{p:'/blog/slug/', t:'글 제목'}], 최근 누른 것이 앞 */
function cleanLikes(a){
  var o=[],seen={}; (Array.isArray(a)?a:[]).forEach(function(x){
    if(!x||typeof x.p!=='string'||!/^\/blog\/[a-z0-9-]+\/$/.test(x.p)||seen[x.p]) return;
    seen[x.p]=1; o.push({p:x.p,t:String(x.t==null?'':x.t).replace(/\s+/g,' ').trim().slice(0,80)||x.p});
  });
  return o.slice(0,LMAX);
}
function loadLikes(){try{return cleanLikes(JSON.parse(ls(LKEY)||'[]'));}catch(e){return [];}}
var likes=loadLikes(), likesOK=true;
/* 달력 일정: {v:2, ev:[{id,t,k,c,s,e,tm,te,r,l,d}]}
 *  t 제목, k 'e'(일정)|'t'(할 일), c 색 0~5, s·e 시작·끝 날짜, tm·te 시작·끝 시간(없으면 종일),
 *  r 반복 ''|'W'(매주)|'M'(매달)|'Y'(매년)|'L'(매년 음력), l 음력 'MM-DD', d 할 일 완료
 *  예전 형식 {'2026-11-25':'메모','Y:11-25':..,'L:08-15':..,'M:25':..}은 읽을 때 바꾼다 */
var MKEY='sonandogu-memos-v1', memosOK=true, EVMAX=120, EVBYTES=11500;
var ISO_RE=/^\d{4}-\d{2}-\d{2}$/, TM_RE=/^([01]\d|2[0-3]):[0-5]\d$/;
function evId(){ return Date.now().toString(36).slice(-6)+Math.random().toString(36).slice(2,6); }
function evDay(s){ var a=s.split('-').map(Number); return Math.round(Date.UTC(a[0],a[1]-1,a[2])/864e5); }
function evIso(n){ return new Date(n*864e5).toISOString().slice(0,10); }
function cleanEv(x){
  if(!x||typeof x!=='object') return null;
  var t=String(x.t==null?'':x.t).replace(/\s+/g,' ').trim().slice(0,40); if(!t) return null;
  var s=ISO_RE.test(x.s)?x.s:null; if(!s) return null;
  var r=['W','M','Y','L'].indexOf(x.r)>=0?x.r:'';
  var e=ISO_RE.test(x.e)&&x.e>=s&&evDay(x.e)-evDay(s)<=92?x.e:s; if(r) e=s;
  var o={id:typeof x.id==='string'&&/^[a-z0-9]{4,14}$/.test(x.id)?x.id:evId(),t:t,k:x.k==='t'?'t':'e',c:Math.max(0,Math.min(5,x.c|0)),s:s,e:e};
  if(TM_RE.test(x.tm)){ o.tm=x.tm; if(TM_RE.test(x.te)&&(e>s||x.te>=x.tm)) o.te=x.te; }
  if(r){ o.r=r; if(r==='L'){ if(!/^\d{2}-\d{2}$/.test(x.l)) return null; o.l=x.l; } }
  if(o.k==='t'&&x.d) o.d=1;
  var mm=String(x.m==null?'':x.m).replace(/\r/g,'').replace(/[ \t]+/g,' ').replace(/\n{3,}/g,'\n\n').trim().slice(0,200); if(mm) o.m=mm;   /* 일정 메모: MY·달력·서랍이 같이 본다 */
  return o;
}
function legacyToEv(o){
  var out=[], y=new Date().getFullYear();
  Object.keys(o).sort().forEach(function(k){ var v=String(o[k]==null?'':o[k]).trim(); if(!v) return; var m;
    if(ISO_RE.test(k)) out.push({t:v,s:k});
    else if((m=/^Y:(\d{2})-(\d{2})$/.exec(k))) out.push({t:v,s:y+'-'+m[1]+'-'+m[2],r:'Y'});
    else if((m=/^M:(\d{2})$/.exec(k))) out.push({t:v,s:y+'-01-'+m[1],r:'M'});
    else if((m=/^L:(\d{2})-(\d{2})$/.exec(k))) out.push({t:v,s:y+'-01-01',r:'L',l:m[1]+'-'+m[2]});
  });
  return out;
}
/* 3교대 근무표: sh={t:[{c:'D',n:'데이',s:'07:00',e:'15:00',k:0}], m:{'2026-11':'DDE.N...'}} 한 글자 = 하루, '.'은 비어 있음 */
var SH_DEF=[{c:'D',n:'데이',s:'07:00',e:'15:00',k:0},{c:'E',n:'이브닝',s:'15:00',e:'23:00',k:1},{c:'N',n:'나이트',s:'23:00',e:'07:00',k:2},{c:'O',n:'오프',s:'',e:'',k:3}];
function cleanSh(o){
  o=o&&typeof o==='object'?o:{}; var seen={}, t=[];
  (Array.isArray(o.t)&&o.t.length?o.t:SH_DEF).forEach(function(x){ if(!x||t.length>=8) return; var c=String(x.c||'').toUpperCase(); if(!/^[A-Z]$/.test(c)||seen[c]) return; seen[c]=1;
    t.push({c:c,n:String(x.n||c).replace(/\s+/g,' ').trim().slice(0,6)||c,s:TM_RE.test(x.s)?x.s:'',e:TM_RE.test(x.e)?x.e:'',k:Math.max(0,Math.min(7,x.k|0))}); });
  if(!t.length) t=SH_DEF.slice();
  var ok={}; t.forEach(function(x){ ok[x.c]=1; }); var m={}, now=new Date(), lo=(now.getFullYear()-1)*12+now.getMonth(), keys=Object.keys(o.m&&typeof o.m==='object'?o.m:{}).sort().reverse();
  keys.forEach(function(k){ var mm=/^(\d{4})-(\d{2})$/.exec(k); if(!mm) return; var idx=+mm[1]*12+(+mm[2]-1); if(idx<lo||Object.keys(m).length>=26) return; var dim=new Date(+mm[1],+mm[2],0).getDate();
    var v=String(o.m[k]).slice(0,dim).split('').map(function(ch){ return ok[ch]?ch:'.'; }).join(''); if(/[^.]/.test(v)) m[k]=v.replace(/\.+$/,''); });
  return {t:t,m:m};
}
function cleanMemos(o){
  var list= o&&o.v===2&&Array.isArray(o.ev)? o.ev : (o&&typeof o==='object'? legacyToEv(o) : []);
  var seen={}, ev=[];
  list.forEach(function(x){ var c=cleanEv(x); if(c&&!seen[c.id]&&ev.length<EVMAX){ seen[c.id]=1; ev.push(c); } });
  ev.sort(function(a,b){ return a.s<b.s?-1:a.s>b.s?1:0; });
  return {v:2,ev:ev,sh:cleanSh(o&&o.v===2?o.sh:null)};
}
function loadMemos(){ try{ return cleanMemos(JSON.parse(ls(MKEY)||'{}')); }catch(e){ return cleanMemos({}); } }
var memos=loadMemos(), calSubs=[];
(function(){ try{ var raw=JSON.parse(ls(MKEY)||'null'); if(raw&&raw.v!==2) ls(MKEY,JSON.stringify(memos)); }catch(e){} })(); /* 예전 메모 형식은 한 번 바꿔서 저장 */
function setMemos(m){ memos=cleanMemos(m); ls(MKEY,JSON.stringify(memos)); if(typeof drawSidebar==='function'&&sb.isConnected) drawSidebar(); calSubs.forEach(function(f){ try{f();}catch(e){} }); if(user&&pulled) pushCloud(); }
function mergeMemos(a,b){ var m={}; (a.ev||[]).forEach(function(x){ m[x.id]=x; }); (b.ev||[]).forEach(function(x){ m[x.id]=x; }); var sa=a.sh||{}, sb2=b.sh||{}; return {v:2,ev:Object.keys(m).map(function(k){ return m[k]; }),sh:{t:(sb2.t&&sb2.t.length?sb2.t:sa.t),m:Object.assign({},sa.m||{},sb2.m||{})}}; }
/* 어떤 날에 일정이 걸리는지 (반복 포함) */
var LUNF=(function(){ var cs=['dangi','chinese']; for(var i=0;i<cs.length;i++){ try{ var f=new Intl.DateTimeFormat('ko-KR-u-ca-'+cs[i],{month:'numeric',day:'numeric',timeZone:'UTC'}); if(f.resolvedOptions().calendar===cs[i]) return f; }catch(e){} } return null; })();
var lunC={};
function lunar(k){ if(!LUNF) return null; if(lunC[k]) return lunC[k]; var m=null,d=null,leap=false;
  try{ LUNF.formatToParts(new Date(k+'T00:00:00Z')).forEach(function(p){ if(p.type==='month'){ leap=/윤|bis|leap/i.test(p.value); m=parseInt(String(p.value).replace(/[^0-9]/g,''),10); } if(p.type==='day') d=parseInt(p.value,10); }); }catch(e){ return null; }
  if(!m||!d) return null; return (lunC[k]={m:m,d:d,leap:leap}); }
function lunKey(k){ var l=lunar(k); return l&&!l.leap? String(l.m).padStart(2,'0')+'-'+String(l.d).padStart(2,'0') : null; }
function evOn(x,k){
  if(!x.r) return k>=x.s&&k<=x.e;
  if(k<x.s) return false;
  var a=k.split('-'), b=x.s.split('-');
  if(x.r==='W') return (evDay(k)-evDay(x.s))%7===0;
  if(x.r==='Y') return a[1]===b[1]&&(a[2]===b[2]||(b[1]==='02'&&b[2]==='29'&&a[2]==='28'&&new Date(+a[0],2,0).getDate()===28));
  if(x.r==='M'){ var dim=new Date(+a[0],+a[1],0).getDate(), want=+b[2]; return +a[2]===want||(want>dim&&+a[2]===dim); }
  if(x.r==='L') return lunKey(k)===x.l;
  return false;
}
function eventsOn(k){ return memos.ev.filter(function(x){ return evOn(x,k); }).sort(function(p,q){ var pa=p.tm?1:0, qa=q.tm?1:0; if(pa!==qa) return pa-qa; return (p.tm||'')<(q.tm||'')?-1:(p.tm||'')>(q.tm||'')?1:0; }); }
function saveEvent(x){
  var c=cleanEv(x); if(!c) return {ok:false,msg:'제목과 날짜를 확인해 주세요'};
  var list=memos.ev.filter(function(y){ return y.id!==c.id; }); list.push(c);
  if(list.length>EVMAX) return {ok:false,msg:'일정은 '+EVMAX+'개까지 저장할 수 있어요. 지난 일정을 정리해 주세요'};
  var next=Object.assign({},memos,{ev:list}); if(JSON.stringify(next).length>EVBYTES) return {ok:false,msg:'저장 공간이 가득 찼어요. 지난 일정을 정리해 주세요'};
  setMemos(next); return {ok:true,ev:c};
}
function shiftOf(k){ var v=(memos.sh.m[k.slice(0,7)]||'')[+k.slice(8)-1]; if(!v||v==='.') return null; for(var i=0;i<memos.sh.t.length;i++) if(memos.sh.t[i].c===v) return memos.sh.t[i]; return null; }
function setShifts(pairs){ /* pairs: [[날짜, 코드|null], ...] */
  var sh={t:memos.sh.t,m:Object.assign({},memos.sh.m)};
  pairs.forEach(function(p){ var k=p[0], mk=k.slice(0,7), d=+k.slice(8)-1, cur=(sh.m[mk]||'').split(''); while(cur.length<=d) cur.push('.'); cur[d]=p[1]||'.'; sh.m[mk]=cur.join(''); });
  var next=Object.assign({},memos,{sh:sh}); if(JSON.stringify(next).length>EVBYTES){ note('저장 공간이 가득 찼어요. 지난 일정을 정리해 주세요'); return false; } setMemos(next); return true; }
function setShiftTypes(t){ setMemos(Object.assign({},memos,{sh:{t:t,m:memos.sh.m}})); }
function removeEvent(id){ setMemos(Object.assign({},memos,{ev:memos.ev.filter(function(y){ return y.id!==id; })})); }
function toggleTodo(id){ setMemos(Object.assign({},memos,{ev:memos.ev.map(function(y){ if(y.id!==id) return y; var z=Object.assign({},y); if(z.d) delete z.d; else z.d=1; return z; })})); }

ls('sonandogu-recent',null); /* 예전 '최근 쓴 도구' 기록은 더 쓰지 않으므로 지운다 */

var favs=loadLocal();
var subs=[];
var user=null, wasUser=false, pulled=false, touched=false, loginFlag=false, editing=false;
var fb=null, booted=false, bootP=null;
var wt=null;

function persistLocal(){ls(KEY,JSON.stringify(favs));}
function emit(){render(); subs.forEach(function(f){try{f();}catch(e){}});}
function setFavs(next){favs=clean(next); persistLocal(); emit();}
function labelOf(h){var s=byHref[h]&&byHref[h].querySelector('strong'); return s?s.textContent:(h===here&&document.querySelector('h1')?document.querySelector('h1').firstChild.textContent.trim():h);}
function datesChanged(){try{window.dispatchEvent(new CustomEvent('sonandogu-dates-updated'));}catch(e){}}

/* ---------- MY 값(계산 결과·메모·생년월일)도 계정에 ----------
 * sd_my_results·sd_my_memos는 id로 합치고, 생년월일은 한 칸이에요. 합치는 규칙은 즐겨찾기와 같아요:
 * 로그인 직후·이 기기에서 바꾼 뒤·계정에 처음 저장할 때는 합치고, 그 밖에는 계정 값을 따라가요.
 * 예전 계정 문서에 이 칸이 아직 없으면 이 기기 값을 지우지 않고 합쳐요. */
var MYR='sd_my_results', MYM='sd_my_memos', MYB='sonandogu-birth', myOK=true;
function jsonArr(v){ try{ var a=JSON.parse(v||'[]'); return Array.isArray(a)?a:[]; }catch(e){ return []; } }
function byIdUnion(a,b,max){ var seen={}, out=[]; (a||[]).concat(b||[]).forEach(function(x){ if(x&&typeof x==='object'&&typeof x.id==='string'&&!seen[x.id]){ seen[x.id]=1; out.push(x); } }); return out.slice(0,max); }
function cleanRes(a){ return byIdUnion(a,[],30).filter(function(x){ return typeof x.label==='string'&&typeof x.val==='string'; })
  .map(function(x){ var o={id:x.id,label:x.label.slice(0,24),val:x.val.slice(0,60)}; if(+x.at>0) o.at=+x.at; if(typeof x.link==='string'&&x.link.charAt(0)==='/'&&x.link.length<=3000) o.link=x.link; return o; }); }
function cleanMyMemos(a){ return byIdUnion(a,[],30).filter(function(x){ return typeof x.text==='string'; })
  .map(function(x){ return {id:x.id,text:x.text.slice(0,80),pinned:!!x.pinned,isTodo:!!x.isTodo,done:!!(x.isTodo&&x.done)}; }); }
function okBirth(v){ return typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)?v:''; }
function myLocal(){ return {r:cleanRes(jsonArr(ls(MYR))), m:cleanMyMemos(jsonArr(ls(MYM))), b:okBirth(ls(MYB))}; }
function mySet(v){
  var cr=JSON.stringify(v.r), cm=JSON.stringify(v.m), changed=false;
  if((ls(MYR)||'[]')!==cr){ if(v.r.length) ls(MYR,cr); else ls(MYR,null); changed=true; }
  if((ls(MYM)||'[]')!==cm){ if(v.m.length) ls(MYM,cm); else ls(MYM,null); changed=true; }
  if((ls(MYB)||'')!==v.b){ ls(MYB,v.b||null); try{ window.dispatchEvent(new CustomEvent('sonandogu-birth-updated',{detail:{from:'cloud'}})); }catch(e){} changed=true; }
  if(changed){ try{ window.dispatchEvent(new CustomEvent('sonandogu-my-synced')); }catch(e){} }
}
function myDirty(){ if(!pulled) touched=true; if(user) pushCloud(); }
window.addEventListener('sonandogu-my-changed',myDirty);
window.addEventListener('sonandogu-birth-updated',function(e){ if(e.detail&&e.detail.from==='cloud') return; myDirty(); });

/* ---------- 클라우드 ---------- */
function pushCloud(){
  clearTimeout(wt);
  wt=setTimeout(function(){
    if(!user||!pulled||!fb) return;
    var ref=fb.fs.doc(fb.db,'users',user.uid);
    var data={favs:favs.slice(),dates:JSON.stringify(loadDates()),updated:fb.fs.serverTimestamp()};
    if(likesOK) data.likes=JSON.stringify(likes);
    if(memosOK) data.memos=JSON.stringify(memos);
    if(myOK){ var my=myLocal(); data.myResults=JSON.stringify(my.r); data.myMemos=JSON.stringify(my.m); data.birth=my.b; }
    fb.fs.setDoc(ref,data,{merge:true}).catch(function(e){
      /* 보안 규칙이 새 칸(MY 값)을 아직 모르면 그 칸만 빼고 다시 저장한다 */
      if(myOK&&e&&e.code==='permission-denied'){ myOK=false; delete data.myResults; delete data.myMemos; delete data.birth;
        fb.fs.setDoc(ref,data,{merge:true}).then(function(){ note('MY 계산 결과·메모는 아직 이 기기에만 저장돼요.'); }).catch(function(e2){ failSave(e2,data,ref); }); return; }
      failSave(e,data,ref);
    });
  },500);
}
function failSave(e,data,ref){
      /* 보안 규칙이 likes 필드를 아직 모르면 즐겨찾기만이라도 저장한다 */
      if((likesOK||memosOK)&&e&&e.code==='permission-denied'){ var had=('memos' in data)?'달력 메모':'좋아요'; likesOK=false; memosOK=false; delete data.likes; delete data.memos; fb.fs.setDoc(ref,data,{merge:true}).catch(function(){}); note(had+'를 계정에 저장하지 못했어요. 즐겨찾기는 저장됐어요.'); return; }
      note('클라우드 저장이 늦어지고 있어요. 이 기기에는 저장됐어요.');
}
async function pull(u){
  var ref=fb.fs.doc(fb.db,'users',u.uid), cloud=[], cloudD=[], cloudL=[], cloudM=cleanMemos({}), exists=false, cMy={r:null,m:null,b:null};
  try{
    var snap=await fb.fs.getDoc(ref); exists=snap.exists();
    if(exists){
      var d=snap.data()||{}; cloud=clean(Array.isArray(d.favs)?d.favs:[]);
      try{cloudD=cleanDates(JSON.parse(d.dates||'[]'));}catch(e){}
      try{cloudL=cleanLikes(JSON.parse(d.likes||'[]'));}catch(e){}
      try{cloudM=cleanMemos(JSON.parse(d.memos||'{}'));}catch(e){}
      if(typeof d.myResults==='string') cMy.r=cleanRes(jsonArr(d.myResults));
      if(typeof d.myMemos==='string') cMy.m=cleanMyMemos(jsonArr(d.myMemos));
      if(typeof d.birth==='string') cMy.b=okBirth(d.birth);
    }
  }catch(e){ note('즐겨찾기를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.'); return; }
  if(user!==u) return;
  var merge=loginFlag||touched||!exists;
  var next=merge?union(cloud,favs):cloud;
  var localD=loadDates(), nextD=merge?unionDates(cloudD,localD):cloudD;
  pulled=true; loginFlag=false;
  setLikes(cloudL);
  var nm=merge?mergeMemos(cloudM,memos):cloudM; memos=cleanMemos(nm); ls(MKEY,JSON.stringify(memos)); calSubs.forEach(function(f){ try{f();}catch(e){} });
  setFavs(next);
  if(!sameDates(nextD,localD)){ ls(DKEY,JSON.stringify(nextD)); datesChanged(); }
  /* MY 값: 계산 결과는 최근 저장 순으로 30개까지 */
  var lm=myLocal(), nmy={
    r:(merge||cMy.r===null)?byIdUnion(cMy.r||[],lm.r,60).sort(function(a,b){ return (b.at||0)-(a.at||0); }).slice(0,30):cMy.r,
    m:(merge||cMy.m===null)?byIdUnion(cMy.m||[],lm.m,30):cMy.m,
    b:(merge||cMy.b===null)?(lm.b||cMy.b||''):cMy.b };
  mySet(nmy);
  var myDiff=JSON.stringify(nmy.r)!==JSON.stringify(cMy.r)||JSON.stringify(nmy.m)!==JSON.stringify(cMy.m)||nmy.b!==cMy.b;
  if((merge&&(!same(next,cloud)||!sameDates(nextD,cloudD)))||(myOK&&myDiff)) pushCloud();
}
function boot(){
  if(bootP) return bootP;
  var cfg=window.SONANDOGU_FIREBASE||{};
  if(!cfg.apiKey||/^PASTE/.test(cfg.apiKey)) return Promise.reject(new Error('nocfg'));
  bootP=Promise.all([import(BASE+'firebase-app.js'),import(BASE+'firebase-auth.js'),import(BASE+'firebase-firestore.js')]).then(function(m){
    var appM=m[0], authM=m[1], fs=m[2];
    var app=appM.getApps().length?appM.getApp():appM.initializeApp(cfg);
    var auth=authM.getAuth(app), db=fs.getFirestore(app);
    fb={app:app,auth:auth,authM:authM,fs:fs,db:db}; booted=true;
    authM.onAuthStateChanged(auth,onAuth);
  }).catch(function(e){bootP=null; throw e;});
  return bootP;
}
function onAuth(u){
  user=u||null; pulled=false;
  if(user){ wasUser=true; ls(HINT,'1'); drawAcct(); closeModal(); pull(user); }
  else{
    ls(HINT,null); drawAcct(); closePanel();
    if(wasUser){ wasUser=false; touched=false; favs=[]; persistLocal(); ls(DKEY,null); setLikes([]); memos=cleanMemos({}); ls(MKEY,null); mySet({r:[],m:[],b:''}); calSubs.forEach(function(f){ try{f();}catch(e){} }); emit(); datesChanged(); }
  }
}

/* ---------- 로그인 · 로그아웃 · 계정 삭제 ---------- */
var inApp=/KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\/|; wv\)/i.test(navigator.userAgent||'');
function errMsg(e){
  var c=(e&&e.code)||'';
  if(c==='auth/popup-closed-by-user'||c==='auth/cancelled-popup-request') return '';
  if(c==='auth/popup-blocked') return '팝업이 막혔어요. 팝업을 허용한 뒤 다시 눌러 주세요.';
  if(c==='auth/unauthorized-domain') return '이 주소는 아직 로그인 허용 도메인에 등록되지 않았어요. (관리자: Firebase 승인된 도메인 확인)';
  if(c==='auth/operation-not-allowed') return '구글 로그인이 아직 켜져 있지 않아요. (관리자: Firebase 로그인 방법 확인)';
  if(c==='auth/network-request-failed') return '네트워크 연결을 확인해 주세요.';
  if(e&&e.message==='nocfg') return '로그인 설정이 아직 준비되지 않았어요.';
  return '로그인하지 못했어요. 잠시 뒤 다시 시도해 주세요.';
}
async function login(btn,msg){
  msg.className='fmsg'; msg.textContent='';
  if(inApp){ msg.textContent='카카오톡·인스타그램 같은 앱 안의 브라우저에서는 구글 로그인이 막혀요. 크롬이나 사파리에서 열어 주세요.'; return; }
  if(!booted){
    msg.className='fmsg ok'; msg.textContent='로그인 창을 준비하고 있어요. 잠시 뒤 한 번 더 눌러 주세요.';
    boot().then(function(){msg.textContent='준비됐어요. 버튼을 눌러 주세요.';}).catch(function(e){msg.className='fmsg'; msg.textContent=errMsg(e);});
    return;
  }
  btn.disabled=true; loginFlag=true;
  try{
    var p=new fb.authM.GoogleAuthProvider(); p.setCustomParameters({prompt:'select_account'});
    if((window.SONANDOGU_FIREBASE||{}).__redirect){ ls(RKEY,'1'); msg.className='fmsg ok'; msg.textContent='구글 로그인 화면으로 넘어가요…'; await fb.authM.signInWithRedirect(fb.auth,p); return; }
    await fb.authM.signInWithPopup(fb.auth,p);
  }catch(e){ loginFlag=false; var t=errMsg(e); msg.className='fmsg'; msg.textContent=t; }
  btn.disabled=false;
}
function logout(){ if(fb&&fb.auth) fb.authM.signOut(fb.auth).catch(function(){}); }
async function deleteAccount(msg){
  if(!user||!fb) return false;
  var u=fb.auth.currentUser||user;
  try{ await fb.fs.deleteDoc(fb.fs.doc(fb.db,'users',u.uid)); }
  catch(e){
    if(e&&e.code==='permission-denied'){ msg.textContent='삭제 권한이 아직 설정되지 않았어요. (관리자: Firestore 규칙에 삭제 허용 추가)'; return false; }
    msg.textContent='삭제하지 못했어요. 잠시 뒤 다시 시도해 주세요.'; return false;
  }
  try{ await fb.authM.deleteUser(u); }
  catch(e){
    if(e&&e.code==='auth/requires-recent-login'){
      try{
        var p=new fb.authM.GoogleAuthProvider(); p.setCustomParameters({prompt:'select_account'});
        if((window.SONANDOGU_FIREBASE||{}).__redirect){ msg.textContent='앱에서는 본인 확인 창을 열 수 없어요. 사파리나 크롬에서 다시 로그인한 뒤 계정을 지워 주세요.'; return false; }
        await fb.authM.reauthenticateWithPopup(u,p); await fb.authM.deleteUser(u);
      }catch(e2){ msg.textContent=errMsg(e2)||'본인 확인이 끝나지 않아 계정은 그대로 남아 있어요. 다시 시도해 주세요.'; return false; }
    }else{ msg.textContent='계정을 지우지 못했어요. 잠시 뒤 다시 시도해 주세요.'; return false; }
  }
  return true;
}

/* ---------- 공개 숫자판: 도구 별 수·글 하트 수 (counts/{f_경로|l_경로}.n) ---------- */
function ckey(kind,path){ return kind+path.replace(/\//g,'_'); }
function bump(kind,path,d){ if(!user||!fb||!fb.fs.increment) return; try{ fb.fs.setDoc(fb.fs.doc(fb.db,'counts',ckey(kind,path)),{n:fb.fs.increment(d)},{merge:true}).catch(function(){}); }catch(e){} }

/* ---------- 즐겨찾기 토글 ---------- */
function toggle(h){
  var i=favs.indexOf(h), adding=i<0;
  if(adding){ if(favs.length>=MAX) return; favs=favs.concat([h]); } else favs=favs.filter(function(x){return x!==h;});
  if(!pulled) touched=true;
  persistLocal(); emit(); if(user){ pushCloud(); bump('f',h,adding?1:-1); }
  if(adding&&!user&&!ls(TIPKEY)){ ls(TIPKEY,'1'); showTip(); }
}

/* ---------- 별 달기 (메인 카드 / 도구 페이지 제목 옆) ---------- */
var STAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.6l6.1-.8z"/></svg>';
var stars={}, pageStar=null;
function bindStar(s,h){
  var fire=function(e){ e.preventDefault(); e.stopPropagation(); toggle(h); };
  s.addEventListener('click',fire);
  s.addEventListener('keydown',function(e){ if(e.key==='Enter'||e.key===' '||e.key==='Spacebar') fire(e); });
}
cards.forEach(function(c){
  var h=c.getAttribute('href'), s=el('span','fav'); s.setAttribute('role','button'); s.setAttribute('tabindex','0'); s.innerHTML=STAR;
  var go=c.querySelector('.go'); if(go) c.insertBefore(s,go); else c.appendChild(s);
  bindStar(s,h); stars[h]=s;
});
if(!isHome&&valid[here]){
  var h1=document.querySelector('h1');
  if(h1){ pageStar=el('span','fav pg'); pageStar.setAttribute('role','button'); pageStar.setAttribute('tabindex','0'); pageStar.innerHTML=STAR; h1.appendChild(document.createTextNode(' ')); h1.appendChild(pageStar); bindStar(pageStar,here); }
}
function paintStars(){
  cards.forEach(function(c){
    var h=c.getAttribute('href'), s=stars[h], on=favs.indexOf(h)>=0;
    s.setAttribute('aria-pressed',on?'true':'false');
    s.setAttribute('aria-label',labelOf(h)+(on?' 고정 해제':' 첫 화면에 고정'));
    s.setAttribute('title',on?'고정 해제':'첫 화면에 고정');
  });
  if(pageStar){
    var on2=favs.indexOf(here)>=0;
    pageStar.setAttribute('aria-pressed',on2?'true':'false');
    pageStar.setAttribute('aria-label',on2?'내 툴박스에서 빼기':'내 툴박스에 담기');
    pageStar.setAttribute('title',on2?'내 툴박스에서 빼기':'내 툴박스에 담기');
  }
}

/* ---------- 좋아요 (블로그 글) ---------- */
var HEART='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3s-7.6-4.6-9.2-9.4C1.7 7.4 3.9 4.3 7.2 4.3c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.3 0 5.5 3.1 4.4 6.6-1.6 4.8-9.2 9.4-9.2 9.4z"/></svg>';
var hearts=[];
var postTitle=(function(){
  var h=document.querySelector('article.post h1'); if(!h) return '';
  var c=h.cloneNode(true); [].slice.call(c.querySelectorAll('br')).forEach(function(b){b.replaceWith(' ');});
  [].slice.call(c.querySelectorAll('.fav')).forEach(function(x){x.remove();});
  return c.textContent.replace(/\s+/g,' ').trim();
})();
var isPost=/^\/blog\/[a-z0-9-]+\/$/.test(here)&&!!postTitle;
function liked(){return likes.some(function(x){return x.p===here;});}
function setLikes(next){
  likes=cleanLikes(next);
  if(user) ls(LKEY,JSON.stringify(likes)); else ls(LKEY,null);
  paintHearts(); if(!panel.hidden) drawPanel(); if(typeof drawSidebar==='function'&&sb.isConnected) drawSidebar();
}
function toggleLike(){
  if(!user){ openModal('로그인하면 좋아요한 글을 마이에서 언제든 다시 볼 수 있어요!'); return; }
  if(!pulled){ note('계정 정보를 불러오는 중이에요. 잠시 뒤 다시 눌러 주세요.'); return; }
  var on=liked();
  setLikes(on?likes.filter(function(x){return x.p!==here;}):[{p:here,t:postTitle}].concat(likes));
  pushCloud(); bump('l',here,on?-1:1);
  if(!on) note('좋아요했어요. 오른쪽 위 마이에서 모아 볼 수 있어요.');
}
function paintHearts(){
  var on=liked();
  hearts.forEach(function(b){
    b.setAttribute('aria-pressed',on?'true':'false');
    var t=b.querySelector('.lt'); if(t) t.textContent=on?'좋아요함':'좋아요';
  });
}
if(isPost){
  var pub=document.querySelector('article.post .meta.pub');
  if(pub){ var hs=el('button','like sm'); hs.type='button'; hs.innerHTML=HEART; hs.setAttribute('aria-label','이 글 좋아요'); hs.title='좋아요'; pub.appendChild(hs); hearts.push(hs); }
  var art=document.querySelector('article.post'), at=art.querySelector('nav.next')||art.querySelector('[data-comments]');
  var lb=el('div','likebox'), lt=el('p',null,'이 글이 도움이 됐다면 하트를 눌러 주세요. 좋아요한 글은 마이에서 다시 찾아볼 수 있어요.');
  var hb=el('button','like'); hb.type='button'; hb.innerHTML=HEART; hb.appendChild(el('span','lt','좋아요'));
  lb.appendChild(lt); lb.appendChild(hb);
  if(at) art.insertBefore(lb,at); else art.appendChild(lb);
  hearts.push(hb);
  hearts.forEach(function(b){ b.addEventListener('click',toggleLike); });
}

/* ---------- 내 툴박스 (메인) ---------- */
var box=$('rgrid'), sub=$('fsub'), editBtn=$('fedit');
function move(i,d){var j=i+d; if(j<0||j>=favs.length) return; var a=favs.slice(), t=a[i]; a[i]=a[j]; a[j]=t; if(!pulled) touched=true; favs=a; persistLocal(); emit(); if(user) pushCloud();}
function drawChips(){
  if(!box) return; box.textContent='';
  if(!favs.length){ box.appendChild(el('p','fempty','도구 카드의 별을 누르면 여기에 고정돼요.')); return; }
  favs.forEach(function(h,i){
    var c=byHref[h]; if(!c) return; var ic=c.querySelector('.ic');
    var w=el('div','fchip'+(editing?' editing':'')), a=el('a'); a.href=h;
    var i1=el('span','ic'); i1.innerHTML=ic.innerHTML; i1.style.backgroundImage=getComputedStyle(ic).backgroundImage; a.appendChild(i1); a.appendChild(el('span',null,labelOf(h)));
    w.appendChild(a);
    if(editing){
      var L=el('button','fc','‹'), R=el('button','fc','›');
      [L,R].forEach(function(b){b.type='button';});
      L.setAttribute('aria-label',labelOf(h)+' 앞으로'); R.setAttribute('aria-label',labelOf(h)+' 뒤로');
      L.disabled=i===0; R.disabled=i===favs.length-1;
      L.onclick=function(){move(i,-1);}; R.onclick=function(){move(i,1);};
      w.appendChild(L); w.appendChild(R);
    }
    var S=el('button','fc st'); S.type='button'; S.innerHTML=STAR; S.setAttribute('aria-label',labelOf(h)+' 고정 해제'); S.setAttribute('title','고정 해제');
    S.onclick=function(){toggle(h);};
    w.appendChild(S);
    box.appendChild(w);
  });
}
function drawSub(){
  if(!sub) return; sub.textContent='';
  if(user){ sub.textContent='내가 고정한 도구 · 기기가 바뀌어도 그대로예요'; return; }
  sub.appendChild(document.createTextNode('로그인하면 기기가 바뀌어도 내 즐겨찾기가 유지돼요!'));
  var b=el('button','flink','로그인'); b.type='button'; b.onclick=function(){openModal();}; sub.appendChild(b);
}
function render(){
  if(!favs.length) editing=false;
  paintStars(); drawChips(); drawSub();
  if(editBtn){ editBtn.hidden=favs.length<2; editBtn.textContent=editing?'완료':'순서 편집'; editBtn.setAttribute('aria-pressed',editing?'true':'false'); }
}
if(editBtn) editBtn.onclick=function(){editing=!editing; render();};

/* ---------- 헤더: 검색(도구 페이지) · 로그인/마이 버튼 · 마이페이지 패널 ---------- */
if(!isHome&&!$('q')){
  var inn=document.querySelector('.top .in'), brand=inn&&inn.querySelector('.brand');
  if(inn&&brand){
    var lab=el('label','hsrch');
    lab.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';
    var hq=el('input'); hq.type='search'; hq.id='hq'; hq.placeholder='도구·글 검색'; hq.autocomplete='off'; hq.setAttribute('aria-label','도구와 글 검색 (예: 할인, 주휴수당, 사다리)');
    var kb=el('kbd','','/'); kb.setAttribute('aria-hidden','true');
    lab.appendChild(hq); lab.appendChild(kb); brand.parentNode.insertBefore(lab,brand.nextSibling);
    hq.addEventListener('keydown',function(e){ if(e.key==='Enter'){ var v=hq.value.trim(); location.href='/'+(v?'?q='+encodeURIComponent(v):''); } });
    document.addEventListener('keydown',function(e){
      if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||'')&&!(document.activeElement&&document.activeElement.isContentEditable)){ e.preventDefault(); hq.focus(); }
    });
  }
}
var nav=document.querySelector('.top nav'), acct=el('button','acct','로그인'); acct.type='button';
if(nav) nav.appendChild(acct);
var panel=el('div','fpanel'); panel.hidden=true; panel.setAttribute('role','dialog'); panel.setAttribute('aria-label','마이페이지');
document.body.appendChild(panel);
function drawAcct(){
  acct.textContent='';
  if(user){
    var n=(user.displayName||user.email||'나').trim(), av=el('span','av',n.charAt(0).toUpperCase());
    acct.appendChild(av); acct.appendChild(document.createTextNode('마이')); acct.setAttribute('aria-expanded','false');
  }else{ acct.appendChild(document.createTextNode('로그인')); acct.removeAttribute('aria-expanded'); }
}
var delArmed=null;
function drawPanel(){
  panel.textContent='';
  panel.appendChild(el('b',null,user.displayName||'내 계정'));
  if(user.email) panel.appendChild(el('span','em',user.email));
  var sec=function(title,items,empty){
    var w=el('div','fsec'), hd=el('div','fsh'); hd.appendChild(el('strong',null,title)); hd.appendChild(el('span',null,items.length+'개')); w.appendChild(hd);
    if(!items.length){ w.appendChild(el('p','fe',empty)); return w; }
    var ul=el('ul','flist'); items.forEach(function(it){ var li=el('li'), a=el('a',null,it.t); a.href=it.h; li.appendChild(a); ul.appendChild(li); }); w.appendChild(ul); return w;
  };
  panel.appendChild(sec('찜한 도구',favs.map(function(h){return {h:h,t:NAMES[h]||labelOf(h)};}),'도구 이름 옆 별을 누르면 여기 모여요.'));
  panel.appendChild(sec('좋아요한 글',likes.map(function(x){return {h:x.p,t:x.t};}),'블로그 글의 하트를 누르면 여기 모여요.'));
  panel.appendChild(el('p',null,'다른 기기에서 같은 계정으로 로그인하면 그대로 이어져요.'));
  instBtns=instBtns.filter(function(b){ return b.isConnected; }); var ib=installBtn(); panel.appendChild(ib); paintInstall();
  var o=el('button',null,'로그아웃'); o.type='button'; o.onclick=function(){closePanel(); logout();}; panel.appendChild(o);
  var dm=el('p','fdmsg'); dm.setAttribute('aria-live','polite');
  var d=el('button','fdel','계정과 저장된 데이터 삭제'); d.type='button';
  d.onclick=async function(){
    if(!delArmed){ d.textContent='정말 삭제할까요? 한 번 더 누르면 지워져요'; d.classList.add('arm'); delArmed=setTimeout(function(){delArmed=null; d.textContent='계정과 저장된 데이터 삭제'; d.classList.remove('arm');},6000); return; }
    clearTimeout(delArmed); delArmed=null; d.disabled=true; dm.className='fdmsg'; dm.textContent='삭제하고 있어요...';
    var ok=await deleteAccount(dm);
    if(ok){ closePanel(); note('계정과 저장된 데이터를 모두 지웠어요.'); }
    else{ d.disabled=false; d.textContent='계정과 저장된 데이터 삭제'; d.classList.remove('arm'); dm.className='fdmsg err'; }
  };
  panel.appendChild(d); panel.appendChild(dm);
}
function openPanel(){ var tp=document.querySelector('.top'); if(tp) document.documentElement.style.setProperty('--hdr',(Math.round(tp.getBoundingClientRect().bottom)+8)+'px'); drawPanel(); panel.hidden=false; acct.setAttribute('aria-expanded','true');}
function closePanel(){panel.hidden=true; if(delArmed){clearTimeout(delArmed); delArmed=null;} if(user) acct.setAttribute('aria-expanded','false');}
acct.onclick=function(){ if(user){ panel.hidden?openPanel():closePanel(); } else openModal(); };
/* 공지의 사이드바 링크(/#drawer): 서랍을 열고, 로그인 전이면 로그인 창을 띄운다 */
function hashDrawer(){ if(location.hash!=='#drawer') return; try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
  var go=function(){ if(user){ if(panel.hidden) openPanel(); } else openModal('로그인하면 손안의도구 사이드바에서 즐겨찾기·좋아요·달력 메모를 한곳에 볼 수 있어요!'); };
  if(ls(HINT)==='1'&&!user){ boot().then(function(){ setTimeout(go,600); }).catch(go); } else go(); }
addEventListener('hashchange',hashDrawer); setTimeout(hashDrawer,0);
document.addEventListener('click',function(e){ if(!panel.hidden&&!panel.contains(e.target)&&!acct.contains(e.target)) closePanel(); });

/* ---------- 앱으로 설치 (홈 화면에 추가) ---------- */
var deferredInstall=window.__bip||null, instBtns=[];  /* 페이지 머리에서 먼저 받아 둔 설치 신호 */
var UA=navigator.userAgent||'';
var isIOS=/iPhone|iPad|iPod/.test(UA)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
var isAndroid=/Android/i.test(UA);
function isStandalone(){ try{ return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true; }catch(e){ return false; } }
window.addEventListener('beforeinstallprompt',function(e){ e.preventDefault(); deferredInstall=e; window.__bip=e; paintInstall(); });
window.addEventListener('appinstalled',function(){ deferredInstall=null; paintInstall(); closeGuide(); note('홈 화면에 손안의도구를 추가했어요!'); });
var installedHere=false;
/* 크롬·엣지는 이 기기에 이미 설치됐는지 알려줘요 (manifest의 related_applications) */
try{ if(navigator.getInstalledRelatedApps) navigator.getInstalledRelatedApps().then(function(a){ installedHere=!!(a&&a.length); paintInstall(); }).catch(function(){}); }catch(e){}
function paintInstall(){ var hide=isStandalone(); instBtns.forEach(function(b){ b.hidden=hide; var t=b.querySelector('span'); if(t) t.textContent=(installedHere&&!deferredInstall)?'이 기기에는 이미 설치돼 있어요':'홈 화면에 앱으로 설치'; }); }
function installBtn(){
  var b=el('button','finst'); b.type='button';
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M12 8v7M9 12l3 3 3-3"/></svg>';
  b.appendChild(el('span',null,'홈 화면에 앱으로 설치'));
  b.onclick=doInstall; instBtns.push(b); return b;
}
function doInstall(){
  if(!deferredInstall&&window.__bip) deferredInstall=window.__bip;
  if(deferredInstall){ var d=deferredInstall; deferredInstall=null; window.__bip=null; d.prompt(); if(d.userChoice) d.userChoice.then(function(c){ if(c&&c.outcome==='accepted') note('홈 화면에 손안의도구를 추가했어요!'); paintInstall(); }).catch(function(){}); return; }
  if(installedHere){ note('이 기기에는 이미 설치돼 있어요. 바탕화면이나 홈 화면의 손안의도구 아이콘으로 열어 보세요.'); return; }
  openGuide();
}
var guide=el('div','fmodal'); guide.hidden=true;
var gb=el('div','fbox'); gb.setAttribute('role','dialog'); gb.setAttribute('aria-modal','true'); gb.setAttribute('aria-labelledby','fgt');
var gt=el('h2',null,'홈 화면에 손안의도구 추가하기'); gt.id='fgt';
var gl=el('ol','fsteps'), gn=el('p','fsmall','앱처럼 아이콘으로 바로 열리고, 주소창 없이 넓게 보여요. 따로 내려받는 파일은 없어요.');
var gc=el('button','fclose','×'); gc.type='button'; gc.setAttribute('aria-label','닫기'); gc.onclick=function(){closeGuide();};
var gok=el('button','fgoogle','알겠어요'); gok.type='button'; gok.style.marginTop='16px'; gok.onclick=function(){closeGuide();};
gb.appendChild(gc); gb.appendChild(gt); gb.appendChild(gl); gb.appendChild(gn); gb.appendChild(gok); guide.appendChild(gb); document.body.appendChild(guide);
guide.addEventListener('click',function(e){ if(e.target===guide) closeGuide(); });
function steps(a){ gl.textContent=''; a.forEach(function(t){ var li=el('li'); li.innerHTML=t; gl.appendChild(li); }); }
function openGuide(){
  closePanel(); if(!modal.hidden) closeModal();
  if(inApp) steps(['카카오톡·네이버 앱 안의 브라우저에서는 설치가 안 돼요.','화면 오른쪽 아래(또는 위) <b>⋮</b>나 <b>공유</b> 버튼을 누르고 <b>다른 브라우저로 열기</b>를 골라요.','Safari나 Chrome에서 열린 뒤 이 버튼을 다시 눌러 주세요.']);
  else if(isIOS) steps([(/CriOS/.test(UA)?'주소창 오른쪽의 <b>공유 버튼</b>(네모에 위쪽 화살표)을 눌러요. 안 보이면 <b>⋯</b> 메뉴에서 <b>공유</b>를 골라요.':'<b>공유 버튼</b>(네모에 위쪽 화살표)을 눌러요. 화면에 없으면 주소창 옆 <b>⋯</b> 버튼을 누른 뒤 <b>공유</b>를 골라요.'),'맨 위에는 <b>복사</b>, <b>읽기 목록에 추가</b>가 먼저 보여요. 그 목록을 <b>위로 밀어 올리거나 더 보기</b>를 누르면 아래에 <b>홈 화면에 추가</b>가 있어요.','끝까지 내려도 없다면 맨 아래 <b>작업 편집</b>에서 홈 화면에 추가를 켜 주세요.','오른쪽 위 <b>추가</b>를 누르면 홈 화면에 손안의도구 아이콘이 생겨요.']);
  else if(isAndroid) steps(['Chrome 오른쪽 위 <b>⋮</b> 메뉴를 눌러요.','<b>앱 설치</b> 또는 <b>홈 화면에 추가</b>를 눌러요.','<b>설치</b>를 누르면 홈 화면에 아이콘이 생겨요.']);
  else steps(['Chrome·Edge라면 주소창 오른쪽의 <b>설치 아이콘</b>(모니터에 화살표 모양)을 눌러요.','아이콘이 없으면 오른쪽 위 <b>⋮</b> 메뉴 → <b>전송, 저장, 공유</b>(또는 바로 메뉴 안)에서 <b>손안의도구 설치</b>를 골라요.','주소창에 <b>앱에서 열기</b> 아이콘이 보이거나 메뉴에 <b>손안의도구 열기</b>가 있다면 이미 설치돼 있는 거예요. 크롬 주소창에 chrome://apps 를 치면 설치된 앱을 볼 수 있어요.']);
  guide.hidden=false; gok.focus();
}
function closeGuide(){ guide.hidden=true; }
document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&!guide.hidden) closeGuide(); });

/* ---------- 로그인 모달 ---------- */
var modal=el('div','fmodal'); modal.hidden=true;
var mb=el('div','fbox'); mb.setAttribute('role','dialog'); mb.setAttribute('aria-modal','true'); mb.setAttribute('aria-labelledby','fmt');
var mt=el('h2',null,'내 도구 상자, 어디서든 그대로'); mt.id='fmt';
var ml=el('p','fl1','로그인하면 기기가 바뀌어도 내 즐겨찾기가 유지돼요!');
var mg=el('button','fgoogle'); mg.type='button';
mg.innerHTML='<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>';
var mgt=el('span',null,'구글로 1초 로그인'); mg.appendChild(mgt);
var mm=el('p','fmsg'); mm.setAttribute('aria-live','polite');
var ms=el('p','fsmall'); ms.appendChild(document.createTextNode('로그인하지 않아도 즐겨찾기는 이 브라우저에 저장돼요. 로그인 정보는 즐겨찾기, 저장한 날짜, 좋아요한 글을 저장하는 데만 써요. '));
var pa=el('a',null,'개인정보처리방침'); pa.href='/privacy/'; ms.appendChild(pa);
var mc=el('button','fclose','×'); mc.type='button'; mc.setAttribute('aria-label','닫기');
var mdiv=el('div','fdiv'); mdiv.appendChild(el('span',null,'또는'));
var mib=installBtn(); var mis=el('p','fsmall','로그인하지 않아도 앱처럼 설치해서 쓸 수 있어요.');
mb.appendChild(mc); mb.appendChild(mt); mb.appendChild(ml); mb.appendChild(mg); mb.appendChild(mm); mb.appendChild(ms); mb.appendChild(mdiv); mb.appendChild(mib); mb.appendChild(mis); modal.appendChild(mb); document.body.appendChild(modal);
var lastFocus=null;
function openModal(text){
  closePanel(); hideTip(); mm.textContent=''; mm.className='fmsg';
  ml.textContent=text||'로그인하면 기기가 바뀌어도 내 즐겨찾기가 유지돼요!';
  lastFocus=document.activeElement; modal.hidden=false; mg.focus();
  if(!booted&&!inApp) boot().catch(function(){});
}
function closeModal(){ if(modal.hidden) return; modal.hidden=true; if(lastFocus&&lastFocus.focus) try{lastFocus.focus();}catch(e){} }
mc.onclick=closeModal;
modal.addEventListener('click',function(e){ if(e.target===modal) closeModal(); });
mg.onclick=function(){login(mg,mm);};
document.addEventListener('keydown',function(e){ if(e.key==='Escape'){ if(!modal.hidden) closeModal(); else if(!panel.hidden) closePanel(); } });

/* ---------- 안내 토스트 ---------- */
var tip=el('div','ftip'); tip.hidden=true; tip.setAttribute('role','status');
var tt=el('span'), tg=el('button','go2','간편 로그인하기'), tx=el('button','x2','닫기'); tg.type='button'; tx.type='button';
tip.appendChild(tt); tip.appendChild(tg); tip.appendChild(tx); document.body.appendChild(tip);
var tipT=null;
function hideTip(){tip.hidden=true; clearTimeout(tipT);}
function showTip(){ tt.textContent=isHome?'로그인하고 이 도구를 첫 화면에 고정해 보세요!':'로그인하면 이 도구를 첫 화면에 고정해 두고 어느 기기에서든 꺼낼 수 있어요!'; tg.hidden=false; tip.hidden=false; clearTimeout(tipT); tipT=setTimeout(hideTip,9000); }
function note(msg){ tt.textContent=msg; tg.hidden=true; tip.hidden=false; clearTimeout(tipT); tipT=setTimeout(hideTip,5000); }
tg.onclick=function(){openModal(isHome?'로그인하고 이 도구를 첫 화면에 고정해 보세요!':'로그인하면 고정한 도구가 어느 기기에서든 첫 화면에 나와요!');};
tx.onclick=hideTip;

/* ---------- 검색창을 누르면 아래에 '많이 찾는' 검색어 ---------- */
(function(){
  var inp=$('q')||$('hq'); if(!inp||!HOT.length) return;
  var lab=inp.closest('.hsrch')||inp.parentNode; lab.classList.add('has-hot');
  var box=el('div','hotdrop'); box.hidden=true; box.setAttribute('role','listbox'); box.setAttribute('aria-label','많이 찾는 검색어');
  box.appendChild(el('span','hl','많이 찾는'));
  HOT.forEach(function(h){ var b=el('button',null,h[1]); b.type='button'; b.setAttribute('role','option');
    b.addEventListener('mousedown',function(e){ e.preventDefault(); });
    b.addEventListener('click',function(){ box.hidden=true;
      if(inp.id==='q'){ inp.value=h[0]; inp.dispatchEvent(new Event('input',{bubbles:true})); inp.blur(); }
      else location.href='/?q='+encodeURIComponent(h[0]); });
    box.appendChild(b); });
  lab.appendChild(box);
  var edge=function(){ box.classList.toggle('more', box.scrollLeft+box.clientWidth < box.scrollWidth-4); };
  box.addEventListener('scroll',edge,{passive:true});
  box.addEventListener('wheel',function(e){ if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){ box.scrollLeft+=e.deltaY; e.preventDefault(); } },{passive:false});
  var show=function(){ box.hidden=!!inp.value.trim(); if(!box.hidden) edge(); };
  inp.addEventListener('focus',show); inp.addEventListener('input',show);
  inp.addEventListener('blur',function(){ setTimeout(function(){ box.hidden=true; },120); });
  inp.addEventListener('keydown',function(e){ if(e.key==='Escape') box.hidden=true; });
})();

/* ---------- 왼쪽 도구 메뉴 (넓은 화면은 늘 보이고, 좁은 화면은 ☰ 버튼으로 서랍처럼) ---------- */
var SBKEY='sonandogu-sidebar-off';
var sb=el('aside','sbar'); sb.id='sbar'; sb.setAttribute('aria-label','도구 메뉴');
var sbBack=el('div','sbback'); sbBack.hidden=true;
var sbBtn=el('button','sbtn'); sbBtn.type='button'; sbBtn.setAttribute('aria-label','도구 메뉴 열기'); sbBtn.setAttribute('aria-controls','sbar');
sbBtn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
function wide(){ return matchMedia('(min-width:1200px)').matches; }
var sbTab=ls('sonandogu-sb-tab')==='like'?'like':'fav', sbEdit=false;
/* ---------- 서랍 달력: 저장한 D-day(파란 점), 메모(주황 점), 공휴일(빨간 글씨) ---------- */
var calY, calM, calSel=null, calPick=false, calEdit=null, calOpt=false, calUpAll=false, calAnchor=null;
(function(){ var t=new Date(); calY=t.getFullYear(); calM=t.getMonth(); })();
var CPK='sonandogu-cal-prefs';
var calPref=(function(){ try{ var o=JSON.parse(ls(CPK)||'{}'); return {lunar:!!o.lunar,mon:!!o.mon,week:!!o.week}; }catch(e){ return {lunar:false,mon:false,week:false}; } })();
function saveCalPref(){ ls(CPK,JSON.stringify(calPref)); }
function iso(y,m,d){ return y+'-'+String(m+1).padStart(2,'0')+'-'+String(d).padStart(2,'0'); }
function dnum(s){ var a=s.split('-').map(Number); return Math.round(Date.UTC(a[0],a[1]-1,a[2])/864e5); }
function nIso(n){ return new Date(n*864e5).toISOString().slice(0,10); }
function todayIso(){ var t=new Date(); return iso(t.getFullYear(),t.getMonth(),t.getDate()); }
var REPN={'':'안 함',W:'매주',M:'매달',Y:'매년',L:'매년 음력'};
var SHCM2=['#E5A800','#FF7A1A','#4F46E5','#9AA0A6','#12985B','#E5485E','#2F66F0','#8B5CF6'];
var EVC=['#FF5A1F','#2F66F0','#12985B','#8B5CF6','#E5485E','#E08600'];
function calGo(y,m){ calY=y; calM=m; while(calM<0){calM+=12;calY--;} while(calM>11){calM-=12;calY++;} calSel=null; calEdit=null; calPick=false; calAnchor=null; drawSidebar(); }
function calStep(dir){ if(!calPref.week) return calGo(calY,calM+dir); var a=(calAnchor!=null?calAnchor:dnum(calSel||todayIso()))+7*dir, k=nIso(a).split('-').map(Number); calAnchor=a; calSel=null; calEdit=null; calPick=false; calY=k[0]; calM=k[1]-1; drawSidebar(); }
/* 내 나이: 생년월일은 이 기기에만 저장 (계정에 올리지 않음). 계산은 만 나이 계산기와 같은 기준 (2월 29일생은 평년에 3월 1일) */
var AGEK='sonandogu-birth', AGEH='sonandogu-birth-hide', ageEdit=false;
var EYE_ON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>', EYE_OFF='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 8.5C5.2 6.8 8.1 5.5 12 5.5c6.4 0 10 6.5 10 6.5s-1 1.8-3 3.6M14.1 18.2c-.7.2-1.4.3-2.1.3C5.6 18.5 2 12 2 12s.8-1.4 2.3-3"/><path d="M3 3l18 18"/></svg>';
function ageCalc(bs,ts){
  var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(bs||''); if(!m) return null; var by=+m[1], bm=+m[2], bd=+m[3];
  var leap=function(y){ return (y%4===0&&y%100!==0)||y%400===0; };
  var bday=function(y){ return (bm===2&&bd===29&&!leap(y))? dnum(y+'-03-01') : dnum(y+'-'+m[2]+'-'+m[3]); };
  var t=dnum(ts), b=dnum(bs), ty=+ts.slice(0,4); if(isNaN(b)||t<b) return null;
  var man=ty-by; if(t<bday(ty)) man--;
  var nb=bday(ty); if(nb<t) nb=bday(ty+1);
  return {man:man,yn:ty-by,left:nb-t,alive:t-b+1,next:man+1};
}
window.__ageCalc=ageCalc;
/* 생년월일은 MY 화면과 같은 키를 쓴다. 같은 탭에서 바꾸면 서로 알려 준다 */
function birthChanged(){ try{ window.dispatchEvent(new CustomEvent('sonandogu-birth-updated',{detail:{from:'drawer'}})); }catch(e){} }
window.addEventListener('sonandogu-birth-updated',function(e){ if(e.detail&&e.detail.from==='drawer') return; if(sb.isConnected) drawSidebar(); });
function drawAge(){
  var w=el('div','sbage'), bs=ls(AGEK), T=todayIso(), r=ageCalc(bs,T);
  if(!r||ageEdit){
    var f=el('div','agef'); f.appendChild(el('b',null,'내 나이 보기'));
    var row=el('div','ager'), inp=el('input'); inp.type='date'; inp.max=T; inp.min='1900-01-01'; inp.value=bs||''; inp.setAttribute('aria-label','생년월일');
    var sv=el('button','sv','저장'); sv.type='button';
    sv.onclick=function(){ if(!ageCalc(inp.value,T)){ note('생년월일을 다시 골라 주세요'); inp.focus(); return; } ls(AGEK,inp.value); ageEdit=false; drawSidebar(); birthChanged(); note('생년월일을 이 기기에 저장했어요'); };
    row.appendChild(inp); row.appendChild(sv);
    if(r){ var cc=el('button','cc','취소'); cc.type='button'; cc.onclick=function(){ ageEdit=false; drawSidebar(); }; row.appendChild(cc); }
    f.appendChild(row); f.appendChild(el('p','agen','생년월일을 넣으면 만 나이와 생일까지 남은 날이 늘 보여요. 이 기기에만 저장돼요.'));
    w.appendChild(f); return w;
  }
  var hid=ls(AGEH)==='1', eye=el('button','agev'); eye.type='button'; eye.innerHTML=hid?EYE_OFF:EYE_ON; eye.setAttribute('aria-label',hid?'나이 보이기':'나이 숨기기'); eye.setAttribute('aria-pressed',hid); eye.title=hid?'나이 보이기':'나이 숨기기';
  eye.onclick=function(){ ls(AGEH,hid?null:'1'); drawSidebar(); };
  if(hid){ var hrow=el('div','aget agehid'); hrow.appendChild(el('span','ageht','내 나이 숨김')); hrow.appendChild(eye); w.appendChild(hrow); return w; }
  var top=el('div','aget'), big=el('a','agem'); big.href='/age/';
  big.appendChild(el('small',null,'만')); big.appendChild(el('b',null,String(r.man))); big.appendChild(el('small',null,'세')); top.appendChild(big);
  var sub=el('div','ages');
  sub.appendChild(el('span',null,'연 '+r.yn+'세'));
  sub.appendChild(el('span',r.left===0?'bd':null, r.left===0?'오늘 생일이에요 🎂':'생일 D-'+r.left));
  sub.appendChild(el('span',null,r.alive.toLocaleString('ko-KR')+'일째'));
  top.appendChild(sub);
  var ed=el('button','agee','✎'); ed.type='button'; ed.setAttribute('aria-label','생년월일 고치기'); ed.onclick=function(){ ageEdit=true; drawSidebar(); };
  var dl=el('button','aged','×'); dl.type='button'; dl.setAttribute('aria-label','생년월일 지우기'); dl.onclick=function(){ ls(AGEK,null); ls(AGEH,null); ageEdit=false; drawSidebar(); birthChanged(); note('생년월일을 지웠어요'); };
  var bt=el('div','agebt'); bt.appendChild(ed); bt.appendChild(eye); bt.appendChild(dl); top.appendChild(bt); w.appendChild(top);
  return w;
}
function drawCal(){
  var wrap=el('div','sbcal'), saved=loadDates(), T=todayIso(), now=new Date();
  var dset={}; saved.forEach(function(x){ if(x.t==='dday') dset[x.d]=x.n||'D-day'; });
  /* 머리: 이전 · 연월(누르면 고르기) · 다음 · 오늘 */
  var hd=el('div','calhd'), pv=el('button','calnav','‹'), nx=el('button','calnav','›'), ti=el('button','calti',calY+'년 '+(calM+1)+'월'); pv.type=nx.type=ti.type='button';
  pv.setAttribute('aria-label',calPref.week?'이전 주':'이전 달'); nx.setAttribute('aria-label',calPref.week?'다음 주':'다음 달'); ti.setAttribute('aria-expanded',calPick); ti.setAttribute('aria-label',calY+'년 '+(calM+1)+'월, 눌러서 연월 고르기');
  pv.onclick=function(){ calStep(-1); }; nx.onclick=function(){ calStep(1); };
  ti.onclick=function(){ calPick=!calPick; calOpt=false; drawSidebar(); };
  hd.appendChild(pv); hd.appendChild(ti); hd.appendChild(nx);
  if(calY!==now.getFullYear()||calM!==now.getMonth()||(calPref.week&&calAnchor!=null&&Math.abs(calAnchor-dnum(T))>=7)){ var tb=el('button','caltoday','오늘'); tb.type='button'; tb.onclick=function(){ calGo(now.getFullYear(),now.getMonth()); }; hd.appendChild(tb); }
  var ob=el('button','calmore','⋯'); ob.type='button'; ob.setAttribute('aria-label','달력 보기 설정'); ob.setAttribute('aria-expanded',calOpt); ob.onclick=function(){ calOpt=!calOpt; calPick=false; drawSidebar(); }; hd.appendChild(ob);
  wrap.appendChild(hd);
  var st0=shiftOf(T), st1=shiftOf(nIso(dnum(T)+1));
  if(st0||st1){ var shl=el('a','calsh'); shl.href='/calendar/'; var SHCM=['#E5A800','#FF7A1A','#4F46E5','#9AA0A6','#12985B','#E5485E','#2F66F0','#8B5CF6'];
    [['오늘',st0],['내일',st1]].forEach(function(x){ if(!x[1]) return; var sp=el('span'); sp.appendChild(el('small',null,x[0])); var bd=el('b',null,x[1].n); bd.style.background=SHCM[x[1].k]; sp.appendChild(bd); shl.appendChild(sp); }); wrap.appendChild(shl); }
  if(calOpt){ var op=el('div','calopt');
    function tog(label,keyName,cond){ if(!cond) return; var b=el('button',calPref[keyName]?'on':'',label); b.type='button'; b.setAttribute('aria-pressed',calPref[keyName]); b.onclick=function(){ calPref[keyName]=!calPref[keyName]; if(keyName==='week') calAnchor=null; saveCalPref(); drawSidebar(); }; op.appendChild(b); }
    tog('이번 주만 보기','week',true); tog('음력 보기','lunar',!!LUNF); tog('월요일 시작','mon',true);
    var lk=el('a','callink','날짜 계산기에서 D-day 저장 →'); lk.href='/date/'; op.appendChild(lk); wrap.appendChild(op); }
  if(calPick){
    var pk=el('div','calpick'), ph=el('div','calpickh'), py=el('button','calnav','‹'), ny=el('button','calnav','›'); py.type=ny.type='button';
    py.setAttribute('aria-label','이전 해'); ny.setAttribute('aria-label','다음 해');
    py.onclick=function(){ calY--; drawSidebar(); }; ny.onclick=function(){ calY++; drawSidebar(); };
    ph.appendChild(py); ph.appendChild(el('b',null,calY+'년')); ph.appendChild(ny); pk.appendChild(ph);
    var mg=el('div','calpickg'); for(var mi=0;mi<12;mi++){ (function(mi){ var b=el('button',mi===calM?'on':'',(mi+1)+'월'); b.type='button'; b.onclick=function(){ calGo(calY,mi); }; mg.appendChild(b); })(mi); }
    pk.appendChild(mg); wrap.appendChild(pk);
  }
  /* 날짜 칸 */
  var g=el('div','calg'+(calPref.lunar&&LUNF?' lun':'')+(calPref.week?' wk':'')), W=['일','월','화','수','목','금','토'], off=calPref.mon?1:0;
  for(var wi=0;wi<7;wi++){ var w=(wi+off)%7; g.appendChild(el('span','calw'+(w===0?' sun':w===6?' sat':''),W[w])); }
  var first=new Date(calY,calM,1).getDay(), days=new Date(calY,calM+1,0).getDate(), lead=(first-off+7)%7, cells=[];
  if(calPref.week){ var an=calAnchor!=null?calAnchor:dnum(calSel||(calY===now.getFullYear()&&calM===now.getMonth()?T:iso(calY,calM,1))), aw=new Date(an*864e5).getUTCDay(), st=an-((aw-off+7)%7); for(var q=0;q<7;q++) cells.push(nIso(st+q)); }
  else { for(var i=0;i<lead;i++) g.appendChild(el('span','calx')); for(var dd2=1;dd2<=days;dd2++) cells.push(iso(calY,calM,dd2)); }
  cells.forEach(function(k){ (function(){
    var kk=k.split('-').map(Number), d=kk[2], wd=new Date(kk[0],kk[1]-1,kk[2]).getDay(), b=el('button','cald'); b.type='button'; b.appendChild(el('i',null,String(d))); if(kk[1]-1!==calM) b.classList.add('oth');
    if(wd===0||HOLI[k]) b.classList.add('hol'); else if(wd===6) b.classList.add('sat');
    if(k===T) b.classList.add('today'); if(k===calSel) b.classList.add('sel');
    var mk=eventsOn(k), l=calPref.lunar?lunar(k):null;
    if(l) b.appendChild(el('small',null,(l.d===1||d===1)?(l.leap?'윤':'')+l.m+'.'+l.d:String(l.d)));
    var tip=[]; if(HOLI[k]) tip.push(HOLI[k]); if(dset[k]){ b.classList.add('hasd'); tip.push('D-day: '+dset[k]); } if(mk.length){ mk.forEach(function(x){ tip.push((x.tm?x.tm+' ':'')+x.t); }); }
    /* 형광펜: 근무는 날짜 뒤를 근무 색으로, 일정은 아래 색 띠로 (여러 날 일정은 이어서) */
    var sf=shiftOf(k); if(sf){ b.classList.add('hsh'); b.style.setProperty('--sh',SHCM2[sf.k]); var sl=el('em','shl',sf.c); b.appendChild(sl); tip.unshift('근무: '+sf.n); }
    if(mk.length){ var eb=el('span','evbs'); mk.slice(0,2).forEach(function(x){ var bb=el('i'); bb.style.background=EVC[x.c]; var multi=!x.r&&x.e>x.s; if(multi&&k>x.s&&wd!==(calPref.mon?1:0)) bb.classList.add('jl'); if(multi&&k<x.e&&wd!==(calPref.mon?0:6)) bb.classList.add('jr'); if(x.k==='t'&&x.d) bb.classList.add('dn'); eb.appendChild(bb); }); b.appendChild(eb); if(mk.length>2) b.classList.add('evmore'); }
    /* 읽어 주는 이름은 화면에 보이는 글자(날짜·음력·근무)로 시작해요 (label-content-name-mismatch) */
    var vis=[].map.call(b.querySelectorAll(':scope>i,:scope>small,:scope>em.shl'),function(x){ return x.textContent; }).filter(Boolean).join(' ');
    b.setAttribute('aria-label',vis+', '+kk[1]+'월 '+d+'일'+(tip.length?' · '+tip.join(' · '):'')); if(tip.length) b.title=tip.join('\n');
    b.onclick=function(){ calSel=(calSel===k)?null:k; calEdit=null; drawSidebar(); var ta=sb.querySelector('.caled input'); if(ta&&!mk.length) ta.focus(); };
    g.appendChild(b); })(); });
  /* 휴대폰에서 좌우로 밀어 달 넘기기 */
  var sx=null, sy=null;
  g.addEventListener('touchstart',function(e){ var t=e.touches[0]; sx=t.clientX; sy=t.clientY; },{passive:true});
  g.addEventListener('touchend',function(e){ if(sx==null) return; var t=e.changedTouches[0], dx=t.clientX-sx, dy=t.clientY-sy; sx=null; if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5) calStep(dx<0?1:-1); },{passive:true});
  wrap.appendChild(g);
  /* 이번 달 쉬는 날 */
  var hl=Object.keys(HOLI).filter(function(k){ return k.slice(0,7)===iso(calY,calM,1).slice(0,7); }).sort();
  if(hl.length&&!calPref.week){ var hw=el('div','calhol'); hl.forEach(function(k){ var c=el('button',null,(+k.slice(8))+'일 '+HOLI[k].replace(/\(.*\)/,'')); c.type='button'; c.onclick=function(){ calSel=k; calEdit=null; drawSidebar(); }; hw.appendChild(c); }); wrap.appendChild(hw); }
  /* 고른 날: 메모 목록 + 쓰기 */
  if(calSel){
    var ed=el('div','caled'), a=calSel.split('-').map(Number), wdn=W[new Date(a[0],a[1]-1,a[2]).getDay()], ls_=lunar(calSel);
    var top=el('div','caledh'); top.appendChild(el('b',null,a[1]+'월 '+a[2]+'일 ('+wdn+')'));
    if(ls_) top.appendChild(el('em',null,'음력 '+(ls_.leap?'윤':'')+ls_.m+'월 '+ls_.d+'일'));
    var extra=[]; if(HOLI[calSel]) extra.push(HOLI[calSel]); if(dset[calSel]) extra.push('D-day '+dset[calSel]); if(extra.length) top.appendChild(el('span',null,extra.join(' · ')));
    ed.appendChild(top);
    var mk=eventsOn(calSel), big=location.pathname==='/calendar/';
    if(mk.length){ var ml=el('ul','calml'); mk.forEach(function(x){ var li=el('li',x.d?'done':''); var dot=el('i','dot'); dot.style.background=EVC[x.c]; li.appendChild(dot);
      if(x.k==='t'){ var ck=el('button','ck',x.d?'✓':''); ck.type='button'; ck.setAttribute('aria-label',x.d?'완료 취소':'완료'); ck.onclick=function(){ toggleTodo(x.id); }; li.appendChild(ck); }
      if(x.tm) li.appendChild(el('em',null,x.tm));
      var tx=el(big?'span':'a',null,x.t); if(!big){ tx.href='/calendar/?d='+calSel+'&e='+x.id; tx.title='큰 달력에서 고치기'; } else { tx.onclick=function(){ window.dispatchEvent(new CustomEvent('sonandogu-cal-open',{detail:{id:x.id,d:calSel}})); }; } li.appendChild(tx);
      if(x.r) li.appendChild(el('b',null,REPN[x.r]));
      var x1=el('button','x','×'); x1.type='button'; x1.setAttribute('aria-label',x.t+' 지우기'); x1.onclick=function(){ removeEvent(x.id); note('일정을 지웠어요'); }; li.appendChild(x1);
      ml.appendChild(li); }); ed.appendChild(ml); }
    var ta=el('input'); ta.type='text'; ta.maxLength=40; ta.placeholder=mk.length?'일정 하나 더':'일정 (예: 엄마 생신, 월급날)'; ed.appendChild(ta);
    var rep='', rs=el('div','calrep'); rs.appendChild(el('span',null,'반복'));
    ['','Y','L','M'].forEach(function(r){ if(r==='L'&&!lunKey(calSel)) return; var b=el('button',r===rep?'on':'',REPN[r]); b.type='button'; b.setAttribute('aria-pressed',r===rep); b.onclick=function(){ rep=r; rs.querySelectorAll('button').forEach(function(z){ var on=z===b; z.classList.toggle('on',on); z.setAttribute('aria-pressed',on); }); }; rs.appendChild(b); });
    ed.appendChild(rs);
    var bt=el('div','caledb'), sv=el('button','sv','저장'), cl=el('button','cl','닫기'); sv.type=cl.type='button';
    sv.onclick=function(){ var v=ta.value.trim(); if(!v){ ta.focus(); return; } var r=saveEvent({t:v,s:calSel,r:rep,l:rep==='L'?lunKey(calSel):undefined,c:0}); if(!r.ok){ note(r.msg); return; } note(rep?REPN[rep]+' 반복 일정을 남겼어요':'일정을 남겼어요'); };
    cl.onclick=function(){ calSel=null; calEdit=null; drawSidebar(); };
    ta.addEventListener('keydown',function(e){ if(e.key==='Enter'&&!e.isComposing){ e.preventDefault(); sv.click(); } });
    bt.appendChild(sv);
    if(!big){ var bl=el('a','calbig','시간·기간 넣기'); bl.href='/calendar/?d='+calSel+'&new=1'; bt.appendChild(bl); }
    bt.appendChild(cl); ed.appendChild(bt);
    if(!user) ed.appendChild(el('p','calnote','일정은 이 기기에 저장돼요. 로그인하면 다른 기기에서도 이어져요.'));
    wrap.appendChild(ed);
  }
  /* 다가오는 날: D-day, 메모(반복은 다음 날짜로) */
  var T0=dnum(T), up=[];
  saved.forEach(function(x){ if(x.t==='dday'){ var k=dnum(x.d)-T0; if(k>=0) up.push({k:k,n:x.n||'D-day',d:x.d,type:'d'}); } else if(x.t==='anniv'){ var c=T0-dnum(x.d)+(x.one?1:0); if(c>0) up.push({k:-1,n:x.n||'기념일',c:c,type:'a'}); } });
  var seen={}, need=memos.ev.length;
  for(var n=0;n<400&&need>0;n++){ var dk=evIso(T0+n); eventsOn(dk).forEach(function(x){ if(seen[x.id]) return; seen[x.id]=1; need--; if(x.k==='t'&&x.d) return; if(!x.r&&x.s<dk) return; up.push({k:n,n:(x.tm?x.tm+' ':'')+x.t,d:dk,type:'m',r:x.r}); }); }
  up.sort(function(a,b){ return (a.k<0?1e9:a.k)-(b.k<0?1e9:b.k); });
  var ul=el('ul','calup');
  var UPN=calUpAll?8:3;
  up.slice(0,UPN).forEach(function(x){ var li=el('li'); var badge=el('b',x.type==='m'?'m':x.type==='a'?'a':'d', x.type==='a'?(x.c+'일째'):(x.k===0?'오늘':'D-'+x.k));
    li.appendChild(badge); var s2=el('span',null,x.n); li.appendChild(s2); if(x.r) li.appendChild(el('i',null,REPN[x.r]));
    if(x.d){ li.onclick=function(){ var a=x.d.split('-').map(Number); calY=a[0]; calM=a[1]-1; calSel=x.d; calEdit=null; calPick=false; drawSidebar(); }; li.tabIndex=0; li.setAttribute('role','button'); li.onkeydown=function(e){ if(e.key==='Enter') li.onclick(); }; }
    ul.appendChild(li); });
  if(up.length){ wrap.appendChild(ul); if(up.length>3){ var mb=el('button','calupm',calUpAll?'접기':(Math.min(up.length,8)-3)+'개 더 보기'); mb.type='button'; mb.onclick=function(){ calUpAll=!calUpAll; drawSidebar(); }; wrap.appendChild(mb); } }
  else wrap.appendChild(el('p','calnote','날짜를 눌러 메모를 남겨 보세요. 생일처럼 매년 돌아오는 날은 반복으로 저장하면 돼요.'));
  if(location.pathname!=='/calendar/'){ var big=el('a','calopen'); big.href='/calendar/'+(calSel?'?d='+calSel:''); big.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg><span>일정 달력 크게 보기</span><i aria-hidden="true">›</i>'; wrap.appendChild(big); }
  return wrap;
}
/* ---------- 캘린더에 추가: 구글 캘린더 링크 · .ics 파일 ----------
 * ev: {t 제목, s 시작, e 끝, tm·te 시간, r 반복 ''|W|M|Y|L, l 음력 MM-DD, m 메모}
 * 반복은 RRULE(매주·매달·매년)로 넣어요. 음력 반복은 표준 달력이 몰라서, .ics에는 앞으로 10년 날짜를 하나씩 넣고
 * 구글 캘린더 링크는 다가오는 날짜 하나만 넣어요. 시간은 한국 시간(UTC+9)으로 계산해요. */
function c8(k){ return k.replace(/-/g,''); }
function cAdd(k,n){ return evIso(evDay(k)+n); }
function cUtc(k,tm){ var a=k.split('-').map(Number), h=tm.split(':').map(Number), d=new Date(Date.UTC(a[0],a[1]-1,a[2],h[0]-9,h[1])); return d.toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'; }
function cPlus1h(tm){ var h=+tm.slice(0,2)+1; return h>23?null:String(h).padStart(2,'0')+tm.slice(2); }
function cSpan(x,k){ /* k: 이 날짜로 시작 (음력 반복용) */
  var s=k||x.s, e=k?k:(x.e||x.s);
  if(x.tm){ var te=x.te||cPlus1h(x.tm)||'23:59'; return {timed:true,a:cUtc(s,x.tm),b:cUtc(e,te)}; }
  return {timed:false,a:c8(s),b:c8(cAdd(e,1))};
}
function cRule(r){ return r==='W'?'FREQ=WEEKLY':r==='M'?'FREQ=MONTHLY':r==='Y'?'FREQ=YEARLY':''; }
function lunarDates(l,from,n){ /* 음력 MM-DD가 되는 양력 날짜를 from부터 n개 */
  var out=[], d=evDay(from), end=d+366*(n+1);
  for(;d<end&&out.length<n;d++){ var k=evIso(d); if(lunKey(k)===l){ out.push(k); d+=300; } }
  return out;
}
function cNote(x){ var t=x.m||''; if(x.r==='L') t=(t?t+'\n':'')+'매년 음력 '+(+x.l.slice(0,2))+'월 '+(+x.l.slice(3))+'일'; return (t?t+'\n\n':'')+'손안의도구 달력에서 보냄 · https://sonandogu.com/calendar/'; }
function googleCalUrl(x){
  var k=null; if(x.r==='L'){ k=lunarDates(x.l,todayIso(),1)[0]; if(!k) return null; }
  var sp=cSpan(x,k), q=['action=TEMPLATE','text='+encodeURIComponent(x.t),'dates='+sp.a+'/'+sp.b,'details='+encodeURIComponent(cNote(x))];
  if(sp.timed) q.push('ctz=Asia%2FSeoul');
  var rr=cRule(x.r); if(rr) q.push('recur='+encodeURIComponent('RRULE:'+rr));
  return 'https://calendar.google.com/calendar/render?'+q.join('&');
}
function icsEsc(t){ return String(t).replace(/\\/g,'\\\\').replace(/;/g,'\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n'); }
function icsFold(line){ var out=[], b=''; for(var i=0;i<line.length;i++){ var ch=line[i]; if(unescape(encodeURIComponent(b+ch)).length>73){ out.push(b); b=' '+ch; } else b+=ch; } out.push(b); return out.join('\r\n'); }
function icsText(x){
  var now=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z', uid=(x.id||evId())+'@sonandogu.com', L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//sonandogu.com//calendar//KO','CALSCALE:GREGORIAN','METHOD:PUBLISH'];
  var starts=x.r==='L'?lunarDates(x.l,todayIso(),10):[null];
  starts.forEach(function(k,i){
    var sp=cSpan(x,k); L.push('BEGIN:VEVENT','UID:'+(i?i+'-':'')+uid,'DTSTAMP:'+now);
    if(sp.timed){ L.push('DTSTART:'+sp.a,'DTEND:'+sp.b); } else { L.push('DTSTART;VALUE=DATE:'+sp.a,'DTEND;VALUE=DATE:'+sp.b); }
    var rr=cRule(x.r); if(rr) L.push('RRULE:'+rr);
    L.push('SUMMARY:'+icsEsc(x.t),'DESCRIPTION:'+icsEsc(cNote(x)),'END:VEVENT');
  });
  L.push('END:VCALENDAR');
  return L.map(icsFold).join('\r\n')+'\r\n';
}
function downloadIcs(x){
  var blob=new Blob([icsText(x)],{type:'text/calendar;charset=utf-8'}), u=URL.createObjectURL(blob), a=document.createElement('a');
  a.href=u; a.download=(String(x.t).replace(/[\\/:*?"<>|\s]+/g,'_').slice(0,30)||'일정')+'.ics'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(u); },4000);
}
var calMenu=null;
function closeCalMenu(){ if(calMenu){ calMenu.remove(); calMenu=null; document.removeEventListener('click',calOutside,true); } }
function calOutside(e){ if(calMenu&&!calMenu.contains(e.target)) closeCalMenu(); }
function calAdd(x,anchor){
  if(!x||!x.t||!ISO_RE.test(x.s)) return;
  if(calMenu&&calMenu._for===anchor){ closeCalMenu(); return; } closeCalMenu();
  var m=el('div','calmenu'); m.setAttribute('role','menu'); m._for=anchor;
  var g=googleCalUrl(x);
  if(g){ var a=el('a',null,'구글 캘린더에 추가'); a.href=g; a.target='_blank'; a.rel='noopener'; a.setAttribute('role','menuitem'); a.onclick=function(){ setTimeout(closeCalMenu,50); }; m.appendChild(a); }
  var b=el('button',null,'.ics 파일 받기 (아이폰·아웃룩)'); b.type='button'; b.setAttribute('role','menuitem'); b.onclick=function(){ downloadIcs(x); closeCalMenu(); note('.ics 파일을 받았어요. 열면 캘린더에 들어가요.'); }; m.appendChild(b);
  if(x.r) m.appendChild(el('small',null,x.r==='L'?'음력 반복은 .ics에 앞으로 10년 날짜를 넣어요':'반복('+REPN[x.r]+')도 같이 들어가요'));
  document.body.appendChild(m); calMenu=m;
  var r=anchor.getBoundingClientRect(), w=Math.min(260,innerWidth-16), left=Math.max(8,Math.min(r.right-w,innerWidth-w-8));
  m.style.width=w+'px'; m.style.left=(left+scrollX)+'px'; m.style.top=(r.bottom+scrollY+6)+'px';
  setTimeout(function(){ document.addEventListener('click',calOutside,true); },0);
  var f=m.querySelector('a,button'); if(f) f.focus();
}
document.addEventListener('keydown',function(e){ if(e.key==='Escape') closeCalMenu(); });
window.SonCal={calAdd:calAdd,googleUrl:googleCalUrl,ics:icsText,shift:shiftOf,setShifts:setShifts,shiftTypes:function(){ return memos.sh.t.map(function(x){ return Object.assign({},x); }); },setShiftTypes:setShiftTypes,shiftDefault:function(){ return SH_DEF.map(function(x){ return Object.assign({},x); }); },events:function(){ return memos.ev.slice(); },reload:function(){ memos=loadMemos(); if(user&&pulled) pushCloud(); },on:eventsOn,save:saveEvent,remove:removeEvent,toggle:toggleTodo,lunar:lunar,lunKey:lunKey,holi:function(){ return HOLI; },colors:EVC,rep:REPN,sub:function(f){ calSubs.push(f); },dates:function(){ return loadDates(); }};
window.addEventListener('sonandogu-dates-updated',function(){ if(sb.isConnected) drawSidebar(); });
/* 다른 탭에서 바꾼 내용을 이 탭에도 바로 반영 (같은 기기, 같은 브라우저) */
window.addEventListener('storage',function(e){
  if(e.storageArea!==localStorage) return;
  if(e.key===MKEY||e.key===null){ memos=loadMemos(); if(sb.isConnected) drawSidebar(); calSubs.forEach(function(f){ try{f();}catch(x){} }); }
  if(e.key===KEY||e.key===null){ favs=loadLocal(); emit(); }
  if(e.key===DKEY||e.key===null) datesChanged();
  if((e.key===AGEK||e.key===AGEH)&&sb.isConnected) drawSidebar();
  if(e.key===CPK){ try{ var o=JSON.parse(e.newValue||'{}'); calPref={lunar:!!o.lunar,mon:!!o.mon,week:!!o.week}; }catch(x){} if(sb.isConnected) drawSidebar(); }
});

function catOf(h){ for(var i=0;i<CATS.length;i++) if(CATS[i].t.indexOf(h)>=0) return CATS[i]; return null; }
function toolLink(h){
  var c=catOf(h), a=el('a','sbi'); a.href=h; if(h===here) a.setAttribute('aria-current','page');
  a.appendChild(el('span','sbn',NAMES[h]||h)); return a;   /* 도구 이름만 깔끔하게 (아이콘 없이) */
}
function drawSidebar(){
  sb.textContent='';
  /* 머리: 엔도와 '손안의도구' */
  var hd=el('div','sbhd');
  var who=el('div','sbwho'); var im=el('img'); im.src='/assets/endo/wave.webp'; im.alt=''; im.width=34; im.height=34; who.appendChild(im);
  var tt=el('div'); tt.appendChild(el('b',null,'손안의도구')); tt.appendChild(el('span',null,'도구 '+CATS.reduce(function(n,c){return n+c.t.length;},0)+'개')); who.appendChild(tt);
  var close=el('button','sbx'); close.type='button'; close.setAttribute('aria-label','서랍 닫기'); close.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
  close.onclick=function(){ if(wide()){ ls(SBKEY,'1'); document.documentElement.classList.add('sb-off'); } else closeDrawer(); };
  hd.appendChild(who); hd.appendChild(close); sb.appendChild(hd);
  sb.appendChild(drawAge());
  sb.appendChild(drawCal());
  /* 내 것: 즐겨찾기 | 좋아요 탭 */
  var mine=el('div','sbmine'), tabs=el('div','sbtabs'), pane=el('div','sbpane');
  [['fav','★ 즐겨찾기',favs.length],['like','♥ 좋아요',likes.length]].forEach(function(x){
    var b=el('button',null,x[1]+' '); b.type='button'; b.appendChild(el('small',null,String(x[2]))); b.setAttribute('aria-pressed',sbTab===x[0]?'true':'false');
    b.onclick=function(){ sbTab=x[0]; sbEdit=false; ls('sonandogu-sb-tab',x[0]==='like'?'like':null); drawSidebar(); }; tabs.appendChild(b); });
  var list=sbTab==='fav'?favs:likes;
  /* 순서 편집: 항목마다 ↑ ↓ 버튼 */
  var row=function(a,i,n,mv){
    if(!sbEdit) return a;
    var w=el('div','sbrow'); a.classList.add('editing'); w.appendChild(a);
    [['↑',-1,'위로'],['↓',1,'아래로']].forEach(function(x){ var b=el('button','sbmv',x[0]); b.type='button'; b.setAttribute('aria-label',(a.textContent||'')+' '+x[2]); b.disabled=(x[1]<0&&i===0)||(x[1]>0&&i===n-1); b.onclick=function(){ mv(i,x[1]); }; w.appendChild(b); });
    return w;
  };
  if(sbTab==='fav'){
    if(favs.length) favs.forEach(function(h,i){ pane.appendChild(row(toolLink(h),i,favs.length,function(k,d){ move(k,d); })); });
    else pane.appendChild(el('p','sbempty','도구 이름 옆 ☆을 누르면 여기 모여요'));
  }else{
    var L=likes.slice(0,20);
    if(L.length) L.forEach(function(x,i){ var a=el('a','sbi sbpost'); a.href=x.p; if(x.p===here) a.setAttribute('aria-current','page'); a.appendChild(el('span','sbn',x.t));
      pane.appendChild(row(a,i,L.length,function(k,d){ var j=k+d; if(j<0||j>=likes.length) return; var c=likes.slice(), t=c[k]; c[k]=c[j]; c[j]=t; setLikes(c); if(user&&pulled) pushCloud(); })); });
    else pane.appendChild(el('p','sbempty',user?'블로그 글의 ♡를 누르면 여기 모여요':'로그인하고 글의 ♡를 누르면 여기 모여요'));
  }
  mine.appendChild(tabs); mine.appendChild(pane);
  if(list.length>1){ var eb=el('button','sbedit',sbEdit?'완료':'순서 편집'); eb.type='button'; eb.setAttribute('aria-pressed',sbEdit?'true':'false'); eb.onclick=function(){ sbEdit=!sbEdit; drawSidebar(); }; mine.appendChild(eb); }
  sb.appendChild(mine);
  /* 분류 */
  sb.appendChild(el('div','sbt','분류'));
  CATS.forEach(function(c){
    var d=el('details','sbcat'); if(c.t.indexOf(here)>=0) d.open=true;
    var sm=el('summary'); var tile=el('span','sbtile',c.g); tile.style.background='linear-gradient(145deg,'+c.c1+','+c.c+')';
    sm.appendChild(tile); sm.appendChild(el('span','sbcn',c.n)); sm.appendChild(el('small',null,String(c.t.length))); d.appendChild(sm);
    var box=el('div','sbtools'); c.t.forEach(function(h){ box.appendChild(toolLink(h)); }); d.appendChild(box); sb.appendChild(d);
  });
  /* 아래: 블로그 · 모든 도구 */
  var ft=el('div','sbfoot');
  [['/blog/','블로그'],['/tools/','모든 도구']].forEach(function(x){ var a=el('a',null,x[1]+' →'); a.href=x[0]; ft.appendChild(a); });
  sb.appendChild(ft);
}
function openDrawer(){ if(wide()){ ls(SBKEY,null); document.documentElement.classList.remove('sb-off'); return; } sb.classList.add('open'); sbBack.hidden=false; sbBtn.setAttribute('aria-expanded','true'); var f=sb.querySelector('a'); if(f) f.focus(); }
function closeDrawer(){ sb.classList.remove('open'); sbBack.hidden=true; sbBtn.setAttribute('aria-expanded','false'); }
sbBtn.onclick=function(){ sb.classList.contains('open')?closeDrawer():openDrawer(); };
sbBack.onclick=closeDrawer;
document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&sb.classList.contains('open')) closeDrawer(); });
if(CATS.length&&!document.querySelector('.admin-page')){
  var tin=document.querySelector('.top .in'), tb=tin&&tin.querySelector('.brand');
  if(tin&&tb){ tin.insertBefore(sbBtn,tb); document.body.appendChild(sbBack); document.body.appendChild(sb); document.documentElement.classList.add('has-sb'); if(ls(SBKEY)==='1') document.documentElement.classList.add('sb-off'); drawSidebar(); subs.push(drawSidebar); }
}

/* ---------- 홈 인기 도구·인기 글: 별·하트 수로 다시 줄 세우기 ---------- */
function loadCounts(){
  var boxes=['popT','popP'].map(function(id){return document.getElementById(id);}).filter(Boolean); if(!boxes.length) return;
  var cfg=window.SONANDOGU_FIREBASE||{}; if(!cfg.apiKey||/^PASTE/.test(cfg.apiKey)) return;
  Promise.all([import(BASE+'firebase-app.js'),import(BASE+'firebase-firestore-lite.js')]).then(function(m){
    var app=m[0].getApps().filter(function(a){return a.name==='counts';})[0]||m[0].initializeApp(cfg,'counts');
    var db=m[1].getFirestore(app);
    return m[1].getDocs(m[1].collection(db,'counts')).then(function(snap){
      var C={}; snap.forEach(function(d){ var n=(d.data()||{}).n; if(typeof n==='number'&&n>0) C[d.id]=n; });
      boxes.forEach(function(box){ rerank(box,C); });
    });
  }).catch(function(){});
}
function rerank(box,C){
  var kind=box.id==='popT'?'f':'l', ol=box.querySelector('ol'); if(!ol) return;
  /* 후보: 상자에 있던 기본 순서 + 숫자판에 있는 다른 항목 */
  var items=[].slice.call(ol.children).map(function(li,i){ var a=li.querySelector('a'); return {li:li,k:a.dataset.k,i:i}; });
  var have={}; items.forEach(function(x){have[x.k]=1;});
  Object.keys(C).forEach(function(k){
    if(k.charAt(0)!==kind||have[k]) return; var path=k.slice(1).replace(/_/g,'/');
    var name=kind==='f'?NAMES[path]:null; if(kind==='f'&&!name) return;
    var li=el('li'), a=el('a'); a.href=path; a.dataset.k=k; a.appendChild(el('b',null,name||path)); var cn=''; if(kind==='f') CATS.forEach(function(c){ if(c.t.indexOf(path)>=0) cn=c.n; }); a.appendChild(el('span',null,kind==='f'?(cn||'도구'):'블로그 글')); li.appendChild(a);
    if(kind==='l'){ fetch(path).then(function(r){return r.text();}).then(function(t){ var m=t.match(/<h1>([\s\S]*?)<\/h1>/); if(m) a.querySelector('b').textContent=m[1].replace(/<br\s*\/?>/g,' ').replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim(); }).catch(function(){}); }
    items.push({li:li,k:k,i:99});
  });
  items.forEach(function(x){ x.n=C[x.k]||0; var em=x.li.querySelector('.cnt'); if(x.n){ if(!em){ em=el('em','cnt'); x.li.querySelector('a').appendChild(em); } em.textContent=(kind==='f'?'★ ':'♥ ')+x.n; } });
  items.sort(function(a,b){ return (b.n-a.n)||(a.i-b.i); });
  ol.textContent=''; items.slice(0,5).forEach(function(x){ ol.appendChild(x.li); });
}
if(document.getElementById('popT')){ (window.requestIdleCallback||function(f){setTimeout(f,1200);})(loadCounts); }

/* ---------- 바깥에서 쓰는 창구 ---------- */
window.SonInstall={open:doInstall, available:function(){return !!deferredInstall;}};
window.SonFav={
  list:function(){return favs.slice();}, has:function(h){return favs.indexOf(h)>=0;}, onChange:function(f){subs.push(f);}, toggle:toggle,
  syncDates:function(){ if(!pulled) touched=true; if(user) pushCloud(); }
};

drawAcct(); render(); paintInstall();
/* 상단 메뉴에서 지금 있는 곳(블로그/도구) 표시 */
[].slice.call(document.querySelectorAll('.top nav a')).forEach(function(a){
  var h=a.getAttribute('href'); if((h==='/blog/'&&/^\/blog\//.test(here))||(h==='/'&&here==='/')||(h==='/my/'&&here==='/my/')) a.setAttribute('aria-current','page');
});
/* 한글 금액: data-kor가 붙은 금액 칸 아래에 "1억 2,500만 원"처럼 읽기 쉬운 금액을 보여줘요 */
(function(){
  var ins=[].slice.call(document.querySelectorAll('input[data-kor]')); if(!ins.length) return;
  var c3=function(n){ return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,','); };
  function kor(v){ var n=parseInt(String(v).replace(/\D/g,''),10); if(!isFinite(n)||n<10000) return '';
    var jo=Math.floor(n/1e12), eok=Math.floor(n%1e12/1e8), man=Math.floor(n%1e8/1e4), won=n%1e4, out=[];
    if(jo) out.push(c3(jo)+'조'); if(eok) out.push(c3(eok)+'억'); if(man) out.push(c3(man)+'만');
    return out.join(' ')+(won?' '+c3(won)+'원':' 원'); }
  var outs=ins.map(function(el){ var o=document.createElement('div'); o.className='koramt'; o.setAttribute('aria-hidden','true');
    var row=el.parentNode&&el.parentNode.classList&&el.parentNode.classList.contains('row')?el.parentNode:el; row.parentNode.insertBefore(o,row.nextSibling); return o; });
  function upd(){ ins.forEach(function(el,i){ var t=el.isConnected?kor(el.value):''; if(outs[i].textContent!==t) outs[i].textContent=t; }); }
  var q=0; function soon(){ if(q) return; q=1; setTimeout(function(){ q=0; upd(); },0); }
  ['input','change','click','keyup'].forEach(function(t){ document.addEventListener(t,soon,true); });
  addEventListener('pageshow',soon); upd(); setTimeout(upd,300);
})();
if(ls(RKEY)==='1'){ ls(RKEY,null); loginFlag=true;
  boot().then(function(){ return fb.authM.getRedirectResult(fb.auth); }).catch(function(e){ loginFlag=false; var t=errMsg(e); if(t) note(t); });
}else if(ls(HINT)==='1'){ setTimeout(function(){boot().catch(function(){});},700); }
})();
