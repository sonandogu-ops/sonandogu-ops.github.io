/* 손안의도구 도구 공통 버튼: 결과 링크 복사 · 초기화 · 결과 복사
 * <head>에서 이렇게 불러요(defer 없이):
 *   <script src="/assets/toolbar.js?v=1" data-keys="저장키 ..." data-ids="입력칸id ..." data-anchor="복사버튼id"
 *           data-reset="지울 저장키 ..." data-copyfn="window의 함수 이름" data-place="버튼 줄을 넣을 자리(선택자)"></script>
 * - data-keys/data-ids가 있으면, 그 도구의 '결과 복사/결과 공유' 버튼(data-anchor)으로 복사·공유하는 글 끝에
 *   같은 입력값으로 열리는 링크(#s=...)가 자동으로 붙어요. 링크를 연 사람은 같은 결과를 보게 돼요.
 *   주소의 # 뒤 내용은 서버로 가지 않아서, 입력값이 사이트 서버나 분석 도구에 남지 않아요.
 * - data-reset이 있으면 '초기화'가 생겨요. 그 저장값을 지우고 페이지를 다시 열어요.
 * - data-copyfn이 있으면 '결과 복사'가 생겨요. 함수가 돌려준 글을 복사해요.
 * - 결과 버튼(data-anchor)이 있으면 'MY에 저장'과 '이미지로 저장'이 생겨요.
 *   MY에 저장: 도구 이름·결과 한 줄·저장 시각·다시 여는 링크를 sd_my_results(최대 30개)에 넣어요.
 *   결과는 window.__myResult()가 있으면 그 값을, 없으면 #res(+#cap)·#jrText·#big·#month 글을 써요.
 */
(function(){
'use strict';
var me=document.currentScript; if(!me) return;
var D=me.dataset, split=function(s){return (s||'').split(/\s+/).filter(Boolean);};
var KEYS=split(D.keys), IDS=split(D.ids), RESET=split(D.reset);
function b64e(s){return btoa(unescape(encodeURIComponent(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function b64d(s){s=s.replace(/-/g,'+').replace(/_/g,'/'); while(s.length%4) s+='='; return decodeURIComponent(escape(atob(s)));}
/* 짧은 링크용 표기: 따옴표·괄호가 적은 JSON 비슷한 글 (예: (amount:'3,600',mode:annual))을 만든 뒤
   영문·숫자만 쓰는 base64로 감싸요. 메신저가 링크 끝 괄호를 잘라먹지 않게요. */
var SAFE=/^[A-Za-z_][A-Za-z0-9_.-]*$/;
function renc(v){
  if(v===null||v===undefined) return '!n';
  if(v===true) return '!t'; if(v===false) return '!f';
  if(typeof v==='number') return isFinite(v)?String(v):'!n';
  if(typeof v==='string'){ if(SAFE.test(v)&&!/^(-?\d|\.)/.test(v)) return v;
    return "'"+v.replace(/!/g,'!!').replace(/'/g,"!'")+"'"; }
  if(Array.isArray(v)) return '!('+v.map(renc).join(',')+')';
  if(typeof v==='object') return '('+Object.keys(v).map(function(k){return renc(k)+':'+renc(v[k]);}).join(',')+')';
  return '!n';
}
function rdec(str){
  var i=0;
  function val(){
    var c=str[i];
    if(c==='!'){ var n=str[i+1]; i+=2; if(n==='n') return null; if(n==='t') return true; if(n==='f') return false;
      if(n==='('){ var a=[]; if(str[i]===')'){i++; return a;} for(;;){ a.push(val()); if(str[i]===','){i++; continue;} if(str[i]===')'){i++; return a;} throw 0; } }
      throw 0; }
    if(c==='('){ i++; var o={}; if(str[i]===')'){i++; return o;} for(;;){ var k=val(); if(str[i]!==':') throw 0; i++; o[k]=val(); if(str[i]===','){i++; continue;} if(str[i]===')'){i++; return o;} throw 0; } }
    if(c==="'"){ i++; var out=''; for(;;){ if(i>=str.length) throw 0; var ch=str[i];
        if(ch==='!'){ out+=str[i+1]; i+=2; continue; } if(ch==="'"){ i++; break; } out+=ch; i++; }
      return out; }
    var j=i; while(i<str.length&&!/[,:)(]/.test(str[i])) i++; var t=str.slice(j,i); if(!t) throw 0;
    return /^-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(t)?Number(t):t;
  }
  var r=val(); if(i!==str.length) throw 0; return r;
}
function lsGet(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function lsSet(k,v){try{localStorage.setItem(k,v); return true;}catch(e){return false;}}
function lsDel(k){try{localStorage.removeItem(k);}catch(e){}}
/* 공유 링크로 연 동안에는 링크 속 값을 메모리에만 둔다. 받는 사람이 이 기기에 저장해 둔 값은 덮어쓰지 않아요. */
var MEM=null;
function memOn(){
  if(MEM) return; MEM={};
  try{ var LS=window.localStorage, P=Storage.prototype, g=P.getItem, st=P.setItem, rm=P.removeItem, has=function(k){return Object.prototype.hasOwnProperty.call(MEM,k);};
    P.getItem=function(k){ if(this===LS&&has(k)) return MEM[k]; return g.apply(this,arguments); };
    P.setItem=function(k,v){ if(this===LS&&has(k)){ MEM[k]=String(v); return; } return st.apply(this,arguments); };
    P.removeItem=function(k){ if(this===LS&&has(k)){ MEM[k]=null; return; } return rm.apply(this,arguments); };
  }catch(e){}
}

/* 1) 공유 링크로 들어왔다면, 도구 스크립트가 읽기 전에 저장값을 넣어 둔다 */
var pendingIds=null, pendingX=null, opened=false;
var raw=(location.href.split('#')[1]||'');
var m=raw.match(/^s=([A-Za-z0-9_-]{1,12000})$/), mr=raw.match(/^z=([A-Za-z0-9_-]{1,12000})$/), hp=raw.match(/^p=([A-Za-z0-9_-]{1,4000})$/), handed=null;
/* 다른 계산기에서 넘겨받은 값(#p=): 이 도구의 저장값에 몇 칸만 덮어 넣어요. 도구가 읽기 전에 해 둬야 해요. */
if(hp){
  try{ var HP=JSON.parse(b64d(hp[1]));
    if(HP&&KEYS.indexOf(HP.k)>=0&&HP.m&&typeof HP.m==='object'){
      var cur=null; try{ cur=JSON.parse(lsGet(HP.k)); }catch(e){}
      if(!cur||typeof cur!=='object'||Array.isArray(cur)) cur={};
      Object.keys(HP.m).slice(0,20).forEach(function(f){ var v=HP.m[f]; if((typeof v==='string'&&v.length<40)||typeof v==='number'||typeof v==='boolean') cur[f]=v; });
      lsSet(HP.k,JSON.stringify(cur)); handed=typeof HP.f==='string'?HP.f.slice(0,20):'다른 계산기';
    } }catch(e){}
  try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
}
if(mr){
  /* 짧은 링크: k는 저장키 순서대로, i는 입력칸 값 */
  try{ var R=rdec(b64d(mr[1])), K={};
    (Array.isArray(R.k)?R.k:[]).forEach(function(v,n){ if(KEYS[n]&&v!==null) K[KEYS[n]]=typeof v==='string'?v:JSON.stringify(v); });
    m=['', b64e(JSON.stringify({k:K,i:R.i||{},x:R.x}))];
  }catch(e){ m=null; }
}
if(m||mr){
  try{
    var d=JSON.parse(b64d(m[1]));
    if(d&&d.k&&typeof d.k==='object') Object.keys(d.k).forEach(function(k){ if(KEYS.indexOf(k)>=0&&typeof d.k[k]==='string'&&d.k[k].length<8000){ memOn(); if(MEM) MEM[k]=d.k[k]; else lsSet(k,d.k[k]); } });
    if(d&&d.i&&typeof d.i==='object') pendingIds=d.i;
    if(d&&d.x!==undefined&&d.x!==null) pendingX=d.x;
    opened=true;
  }catch(e){}
  try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
}

function makeLink(){
  var d={k:{},i:{}}, kk=[], ii={}, hasI=false;
  KEYS.forEach(function(k){ var v=lsGet(k); if(v!=null) d.k[k]=v;
    var pv=null; if(v!=null){ try{ pv=JSON.parse(v); if(pv===null||typeof pv!=='object') pv=v; }catch(e){ pv=v; } } kk.push(pv); });
  IDS.forEach(function(id){var el=document.getElementById(id); if(el&&el.value){ d.i[id]=String(el.value).slice(0,200); ii[id]=d.i[id]; hasI=true; }});
  var X=null; try{ var xf=window.__shareX; if(xf&&typeof xf.get==='function') X=xf.get(); }catch(e){}
  if(X!=null) d.x=X;
  var base=location.origin+location.pathname;
  var a='#s='+b64e(JSON.stringify(d)), o={}; if(kk.length) o.k=kk; if(hasI) o.i=ii; if(X!=null) o.x=X;
  var b='#z='+b64e(renc(o));
  /* 두 방식 중 더 짧은 쪽 (한글이 많으면 #s=가 짧을 때가 있어요) */
  return base+(b.length<=a.length?b:a);
}
async function copyText(t){
  try{ await navigator.clipboard.writeText(t); return true; }
  catch(e){ try{ var ta=document.createElement('textarea'); ta.value=t; ta.setAttribute('readonly',''); ta.style.position='fixed'; ta.style.opacity='0'; document.body.appendChild(ta); ta.select(); var ok=document.execCommand('copy'); ta.remove(); return ok; }catch(e2){ return false; } }
}
function flash(b,txt){ var o=b.dataset.label; b.textContent=txt; clearTimeout(b._t); b._t=setTimeout(function(){b.textContent=o;},1600); }
function btn(label,cls){ var b=document.createElement('button'); b.type='button'; b.className='tb '+cls; b.textContent=label; b.dataset.label=label; return b; }
function toast(msg){
  var t=document.createElement('div'); t.className='tbtoast'; t.setAttribute('role','status'); t.textContent=msg; document.body.appendChild(t);
  setTimeout(function(){t.classList.add('out');},2600); setTimeout(function(){t.remove();},3100);
}

/* 결과 복사·공유 버튼을 누른 직후의 복사/공유 글 끝에 링크를 붙인다 */
function armLink(anchor){
  var armed=0;
  var aid=anchor.id; document.addEventListener('click',function(e){ var t=e.target; if(t&&t.closest&&(aid?t.closest('#'+aid):(t===anchor||anchor.contains(t)))) armed=Date.now(); },true);
  var add=function(t){ if(typeof t!=='string'||Date.now()-armed>4000||t.indexOf('#s=')>=0||t.indexOf('#z=')>=0) return t; armed=0; var L=makeLink();
    /* 글 안에 이 페이지 주소가 이미 있으면 그 자리를 결과 링크로 바꾸고, 없으면 끝에 붙인다 */
    var plain=[location.origin+location.pathname,'https://sonandogu.com'+location.pathname];
    for(var i=0;i<plain.length;i++){ var re=new RegExp(plain[i].replace(/[.*+?^${}()|[\]\\\/]/g,'\\$&')+'(?![#\\w/-])'); if(re.test(t)) return t.replace(re,L); }
    return t.replace(/\s+$/,'')+'\n\n이 결과 다시 보기: '+L; };
  try{ var cb=navigator.clipboard; if(cb&&cb.writeText){ var w=cb.writeText.bind(cb); cb.writeText=function(t){ return w(add(t)); }; } }catch(e){}
  try{ if(navigator.share){ var sh=navigator.share.bind(navigator); navigator.share=function(d){ if(d&&typeof d.text==='string'){ d=Object.assign({},d,{text:add(d.text)}); } return sh(d); }; } }catch(e){}
}
/* ---------- MY에 저장 · 이미지로 저장 ---------- */
var RESK='sd_my_results', RESMAX=30;
function clip(s,n){ s=String(s==null?'':s).replace(/\s+/g,' ').trim(); return s.length>n?s.slice(0,n-1)+'…':s; }
function toolName(){
  var h=document.querySelector('main h1,.intro h1,h1'), t='';
  if(h){ t=(h.firstChild&&h.firstChild.nodeType===3&&h.firstChild.textContent.trim())?h.firstChild.textContent:h.textContent; }
  if(!t) t=document.title.split(/ [-|] /)[0];
  return clip(t,24)||'손안의도구';
}
var EMPTYRE=/(넣으면|넣어 ?주세요|넣어 ?보세요|입력하면|고르면|골라 ?주|골라보|누르면|눌러|적고|정하고|여기에 표시|여기에 나와|아직 없어요)/;
function txt(el){ return el&&el.offsetParent!==null&&!el.hidden&&!el.classList.contains('empty')?clip(el.innerText.replace(/\s*보기$/,''),80):''; }
function okText(t){ return t&&!/^[-0\s원.,%]*$/.test(t)&&!EMPTYRE.test(t); }
function resultText(){
  try{ var f=window.__myResult; if(typeof f==='function'){ var v=f(); if(v&&typeof v==='object'&&v.val) return {cap:clip(v.cap||'',30),val:clip(v.val,60)}; if(typeof v==='string'&&v.trim()) return {cap:'',val:clip(v,60)}; } }catch(e){}
  var cap=txt(document.getElementById('cap')); if(!okText(cap)) cap='';
  var ids=['res','big','month'];
  for(var i=0;i<ids.length;i++){ var t=txt(document.getElementById(ids[i])); if(okText(t)) return {cap:clip(cap,30),val:clip(t,60)}; }
  /* 첫 화면 요약 줄(예: '월 실수령액 약 2,657,670원 · 세전 월급 3,000,000원') */
  var q=txt(document.querySelector('.qnet')); if(okText(q)) return {cap:'',val:clip(q,60)};
  if(D.copyfn){ try{ var g=window[D.copyfn], s2=typeof g==='function'?g():''; if(s2) return {cap:'',val:clip(String(s2).split('\n')[0],60)}; }catch(e){} }
  var j=txt(document.getElementById('jrText')); if(okText(j)) return {cap:'',val:clip(j,60)};
  return null;
}
function myLink(){
  var L=(KEYS.length||IDS.length)?makeLink():location.href.split('#')[0];
  try{ var u=new URL(L); L=u.pathname+u.hash; }catch(e){ L=location.pathname; }
  return L.length>3000?location.pathname:L;
}
function saveToMy(b){
  var r=resultText(); if(!r){ flash(b,'저장할 결과가 아직 없어요'); return; }
  var list=[]; try{ list=JSON.parse(lsGet(RESK)||'[]'); }catch(e){} if(!Array.isArray(list)) list=[];
  list.unshift({id:'r'+Date.now().toString(36)+Math.random().toString(36).slice(2,4),label:toolName(),val:clip((r.cap?r.cap+' ':'')+r.val,60),at:Date.now(),link:myLink()});
  if(list.length>RESMAX) list=list.slice(0,RESMAX); /* 넘치면 오래된 것부터 지워요 */
  if(!lsSet(RESK,JSON.stringify(list))){ toast('저장 공간이 부족해서 저장하지 못했어요'); return; }
  try{ window.dispatchEvent(new CustomEvent('sonandogu-my-changed',{detail:{k:RESK}})); }catch(e){}
  toast('MY에 저장했어요');
}
/* 정사각형 결과 이미지 (외부 라이브러리 없이 canvas) */
function wrapLines(ctx,text,maxW,maxLines){
  var words=String(text).split(/(\s+)/), lines=[], cur='';
  words.forEach(function(w){ var t=cur+w; if(ctx.measureText(t.trim()).width<=maxW||!cur.trim()){ cur=t; } else { lines.push(cur.trim()); cur=w.trim(); } });
  if(cur.trim()) lines.push(cur.trim());
  /* 띄어쓰기 없이 긴 줄은 글자 단위로 자르기 */
  var out=[]; lines.forEach(function(l){ while(ctx.measureText(l).width>maxW&&l.length>1){ var k=l.length; while(k>1&&ctx.measureText(l.slice(0,k)).width>maxW) k--; out.push(l.slice(0,k)); l=l.slice(k); } out.push(l); });
  if(out.length>maxLines){ out=out.slice(0,maxLines); out[maxLines-1]=out[maxLines-1].replace(/.$/,'…'); }
  return out;
}
function makeImage(r){
  var S=1080, c=document.createElement('canvas'); c.width=S; c.height=S; var x=c.getContext('2d'); if(!x) return null;
  var F=(getComputedStyle(document.body).fontFamily||'')+', "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  var g=x.createLinearGradient(0,0,S,S); g.addColorStop(0,'#FFF6F0'); g.addColorStop(1,'#FFFFFF'); x.fillStyle=g; x.fillRect(0,0,S,S);
  x.fillStyle='#FF5A1F'; x.fillRect(0,0,S,14);
  var M=90; x.textBaseline='alphabetic'; x.fillStyle='#C2410C'; x.font='800 44px '+F; x.fillText(toolName(),M,170);
  var y=330;
  if(r.cap){ x.fillStyle='#63656B'; x.font='700 42px '+F; wrapLines(x,r.cap,S-M*2,2).forEach(function(l){ x.fillText(l,M,y); y+=60; }); y+=30; }
  x.fillStyle='#141518'; var fs=r.val.length>24?72:(r.val.length>14?92:118); x.font='850 '+fs+'px '+F;
  wrapLines(x,r.val,S-M*2,4).forEach(function(l){ x.fillText(l,M,y+fs*.4); y+=fs*1.22; });
  var d=new Date(), ds=d.getFullYear()+'년 '+(d.getMonth()+1)+'월 '+d.getDate()+'일';
  x.fillStyle='#63656B'; x.font='600 36px '+F; x.fillText(ds+' 계산',M,S-190);
  x.strokeStyle='#E7E8EB'; x.lineWidth=2; x.beginPath(); x.moveTo(M,S-140); x.lineTo(S-M,S-140); x.stroke();
  x.fillStyle='#141518'; x.font='800 40px '+F; x.fillText('손안의도구',M,S-80);
  x.fillStyle='#C2410C'; x.font='700 36px '+F; x.textAlign='right'; x.fillText('sonandogu.com',S-M,S-80);
  return c;
}
function saveImage(b){
  var r=resultText(); if(!r){ flash(b,'저장할 결과가 아직 없어요'); return; }
  var c=makeImage(r); if(!c){ flash(b,'이미지를 만들지 못했어요'); return; }
  var name='sonandogu-'+(location.pathname.replace(/^\/|\/$/g,'').replace(/\//g,'-')||'result')+'.png';
  c.toBlob(async function(blob){
    if(!blob){ flash(b,'이미지를 만들지 못했어요'); return; }
    var touch=matchMedia('(pointer:coarse)').matches;
    if(touch&&window.File&&navigator.canShare){ try{ var file=new File([blob],name,{type:'image/png'}); if(navigator.canShare({files:[file]})){ await navigator.share({files:[file],title:toolName()}); return; } }catch(e){ if(e&&e.name==='AbortError') return; } }
    var a=document.createElement('a'), u=URL.createObjectURL(blob); a.href=u; a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){URL.revokeObjectURL(u);},4000);
    flash(b,'이미지를 저장했어요');
  },'image/png');
}
function init(){
  /* 공유 링크로 받은 입력칸 값 채우기 (저장값을 쓰지 않는 도구용) */
  if(pendingIds) IDS.forEach(function(id){ var el=document.getElementById(id), v=pendingIds[id];
    if(el&&typeof v==='string'){ el.value=v.slice(0,200); el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); } });
  if(pendingX!=null){ try{ var xs=window.__shareX; if(xs&&typeof xs.set==='function') xs.set(pendingX); }catch(e){} }
  if(handed) setTimeout(function(){toast(handed+'에서 넘겨받은 값을 넣었어요. 나머지 칸만 채우면 돼요.');},400);
  if(opened) setTimeout(function(){toast(MEM?'공유받은 결과를 열었어요. 내가 저장해 둔 값은 그대로 있고, 새로고침하면 돌아와요.':'공유받은 계산 결과를 열었어요. 숫자를 바꿔 다시 계산해 볼 수 있어요.');},400);

  var anchor=D.anchor?document.getElementById(D.anchor):null;
  if((KEYS.length||IDS.length)&&anchor) armLink(anchor);
  var host=D.place?document.querySelector(D.place):(anchor&&(anchor.closest('.acts2,.acts,.dfoot,.wacts')||anchor.parentNode));
  if(!host) return;
  var bar=document.createElement('div'); bar.className='tbar';

  if(D.copyfn){
    var c=btn('결과 복사','tcopy');
    c.addEventListener('click',async function(){ var f=window[D.copyfn], t=typeof f==='function'?f():''; if(!t){ flash(c,'복사할 결과가 아직 없어요'); return; } flash(c,(await copyText(t))?'복사했어요':'복사하지 못했어요'); });
    bar.appendChild(c);
  }
  if(RESET.length){
    var r=btn('초기화','treset');
    r.addEventListener('click',function(){ RESET.forEach(lsDel); location.reload(); });
    bar.appendChild(r);
  }
  if(anchor){
    var my=btn('MY에 저장','tmy'); my.addEventListener('click',function(){ saveToMy(my); }); bar.appendChild(my);
    var im=btn('이미지로 저장','timg'); im.addEventListener('click',function(){ saveImage(im); }); bar.appendChild(im);
  }
  if(bar.children.length) host.parentNode.insertBefore(bar,host.nextSibling);
}
/* 휴대폰 키보드가 결과를 가릴 때: 입력하는 동안 화면 위쪽에 결과를 작게 띄워요 */
function peek(){
  var src=document.getElementById('res')||document.getElementById('jrText')||document.getElementById('big')||document.getElementById('month'); if(!src) return;
  var cap=document.getElementById('cap');
  var pill=document.createElement('div'); pill.className='tbpeek'; pill.setAttribute('aria-hidden','true'); pill.hidden=true; document.body.appendChild(pill);
  var on=false;
  function text(){ var t=src.innerText.replace(/\s+/g,' ').replace(/\s*보기$/,'').trim(); if(/^[-0\s원]*$/.test(t)) return ''; var c=(cap&&src.id==='res')?cap.innerText.replace(/\s+/g,' ').trim():''; return (c?c+' ':'')+t; }
  function upd(){
    if(!on){ pill.hidden=true; return; }
    var vv=window.visualViewport, vh=vv?vv.height:innerHeight, vt=vv?vv.offsetTop:0;
    var r=src.getBoundingClientRect(), hidden=r.top>vt+vh-24||r.bottom<vt+60;
    var t=text(); if(!hidden||!t){ pill.hidden=true; return; }
    pill.textContent=t; pill.style.top=(vt+8)+'px'; pill.hidden=false;
  }
  document.addEventListener('focusin',function(e){ if(e.target.matches('input:not([type=checkbox]):not([type=radio]),textarea')&&matchMedia('(pointer:coarse)').matches){ on=true; setTimeout(upd,350); } });
  document.addEventListener('focusout',function(){ on=false; setTimeout(upd,50); });
  document.addEventListener('input',function(){ setTimeout(upd,30); });
  if(window.visualViewport){ visualViewport.addEventListener('resize',upd); visualViewport.addEventListener('scroll',upd); }
  window.addEventListener('scroll',upd,{passive:true});
}
function start(){ init(); peek(); }
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start); else start();
window.SonShare={link:makeLink, result:resultText, saveToMy:function(){ var b=document.querySelector('.tbar .tmy'); if(b) saveToMy(b); }, handoff:function(path,key,fields,from){ return path+'#p='+b64e(JSON.stringify({k:key,m:fields,f:from})); }};
})();
