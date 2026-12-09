// 손안의도구 자동 검사: 판 배치
// 실행: node .github/tests/layout.test.js            (python3 .github/tests/serve.py . 로 사이트를 띄운 상태)
//       node .github/tests/layout.test.js --update   (디자인을 일부러 바꿨을 때 기준을 새로 저장)
// 페이지마다 큰 틀(입력 카드, 결과 칸, 게임 판, 홈 공지 칸, 서랍 등)의 가로 위치와 폭을 컴퓨터·휴대폰 화면에서 재서
// .github/tests/layout-baseline.json 의 기준과 비교해요. 16px 넘게 옆으로 밀리거나 폭이 바뀌면 "판 배치가 바뀜"으로 알려요.
// (2026-11-29 홈 공지 칸 스타일이 사다리 판까지 덮어 가로로 깨졌던 일을 다시 놓치지 않으려고 만든 검사)
const {chromium}=require('playwright');
const fs=require('fs'), path=require('path');
const B=process.env.BASE||'http://localhost:8765';
const ROOT=path.join(__dirname,'..','..'), FILE=path.join(__dirname,'layout-baseline.json');
const UPDATE=process.argv.includes('--update'), TOL=16;
const favjs=fs.readFileSync(path.join(ROOT,'assets/favorites.js'),'utf8');
const TOOLS=JSON.parse(favjs.match(/var TOOLS=(\[[^\]]*\])/)[1].replace(/'/g,'"'));
const PAGES=['/','/tools/','/blog/','/blog/shift-schedule/','/about/','/my/',...TOOLS];
const VIEWS={pc:{width:1366,height:900},phone:{width:390,height:844}};
/* 늘 있는 큰 틀만 잰다 (결과처럼 값에 따라 나타났다 사라지는 것은 빼고) */
const SEL=['header.top','.container','.hero','.work','.work > main','.work > aside','main > .card','.card','.disp','.board','.board > *','aside.board','aside.board > .bx','.cat','.ntg','.guide','.bc','.bcv','.bcd','article.post','main.list','.sb','.sbcal','.sbage','.kpis','.bento','.calgrid'];
const MAXN=8;
(async()=>{
  const b=await chromium.launch(), now={}, fails=[], notes=[];
  for(const [vn,vp] of Object.entries(VIEWS)){
    const ctx=await b.newContext({viewport:vp,deviceScaleFactor:1,reducedMotion:'reduce'});
    for(const u of PAGES){
      const p=await ctx.newPage();
      try{ await p.goto(B+u,{waitUntil:'load'}); await p.waitForTimeout(500); }catch(e){ fails.push(`${vn} ${u}: 열지 못함`); await p.close(); continue; }
      const m=await p.evaluate(({SEL,MAXN})=>{ const o={};
        SEL.forEach(s=>{ let i=0; document.querySelectorAll(s).forEach(e=>{ if(i>=MAXN) return; const r=e.getBoundingClientRect(); if(r.width<2||r.height<2) return; const cs=getComputedStyle(e); if(cs.visibility==='hidden'||cs.display==='none') return; o[s+' #'+i]=[Math.round(r.left+scrollX),Math.round(r.width)]; i++; }); });
        return o; },{SEL,MAXN});
      now[vn+' '+u]=m; await p.close();
    }
    await ctx.close();
  }
  await b.close();
  if(UPDATE||!fs.existsSync(FILE)){ fs.writeFileSync(FILE,JSON.stringify(now,null,0).replace(/\],"/g,'],\n"').replace(/\},"/g,'},\n"')+'\n'); console.log(`판 배치 기준을 저장했어요: 화면 ${Object.keys(now).length}개`); return; }
  const base=JSON.parse(fs.readFileSync(FILE,'utf8'));
  for(const [k,m] of Object.entries(now)){
    const bm=base[k]; if(!bm){ notes.push(`새 페이지라 기준이 없어요: ${k} (--update로 저장)`); continue; }
    const bad=[];
    for(const [s,[x,w]] of Object.entries(bm)){ const c=m[s]; if(!c){ bad.push(`${s} 사라짐`); continue; } if(Math.abs(c[0]-x)>TOL||Math.abs(c[1]-w)>TOL) bad.push(`${s} 위치 ${x}→${c[0]}, 폭 ${w}→${c[1]}`); }
    for(const s of Object.keys(m)) if(!(s in bm)) bad.push(`${s} 새로 생김`);
    if(bad.length) fails.push(`판 배치가 바뀜: ${k}\n    `+bad.slice(0,6).join('\n    ')+(bad.length>6?`\n    …그 밖에 ${bad.length-6}곳`:''));
  }
  notes.forEach(n=>console.log('· '+n));
  console.log(`· 화면 ${Object.keys(now).length}개 비교 (컴퓨터·휴대폰)`);
  if(fails.length){ fails.forEach(f=>console.log('FAIL '+f)); console.log(`\n판 배치 검사 실패 ${fails.length}건. 일부러 바꾼 디자인이면 node .github/tests/layout.test.js --update 로 기준을 새로 저장하세요.`); process.exit(1); }
  console.log('판 배치 검사 모두 통과');
})().catch(e=>{ console.error(e); process.exit(1); });
