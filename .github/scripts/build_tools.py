"""손안의도구 도구 명부(assets/tools.json)로 여러 곳을 한 번에 맞추는 스크립트 (표준 라이브러리만 사용)

만드는 것
  1. 홈(index.html)    분류 버튼, 많이 쓰는 도구 줄, 분류별 도구 카드, 분류 색
  2. 모든 도구(/tools/) 분류별로 모든 도구 이름을 한눈에 보는 페이지
  3. assets/favorites.js  즐겨찾기 별이 동작하는 도구 목록과 이름
  4. 도구 페이지의 경로(전체 도구 / 분류 / 도구) 가운데 분류 링크

새 도구를 만들면
  assets/tools.json 의 tools 에 한 줄 추가 → python3 .github/scripts/build_tools.py
쓰는 법
  python3 .github/scripts/build_tools.py          # 파일을 고쳐요
  python3 .github/scripts/build_tools.py --check  # 어긋난 게 있으면 목록을 보여 주고 1로 끝나요 (자동 점검용)
"""
import datetime, html as H, json, os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SITE = "https://sonandogu.com"
GO = '<span class="go" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M4 10L10 4M5 4h5v5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>'


def rd(p):
    return open(os.path.join(ROOT, p), encoding="utf-8").read()


def load():
    d = json.loads(rd("assets/tools.json"))
    cats = {c["id"]: c for c in d["categories"]}
    for t in d["tools"]:
        assert t["cat"] in cats, f"분류가 없어요: {t['path']} → {t['cat']}"
        assert os.path.exists(os.path.join(ROOT, t["path"].strip("/"), "index.html")), f"페이지가 없어요: {t['path']}"
    return d, cats


def esc(s):
    return H.escape(s, quote=True)


def ic(t):
    st = f' style="{esc(t["iconStyle"])}"' if t.get("iconStyle") else ""
    return f'<span class="ic" aria-hidden="true"{st}>{t["icon"]}</span>'


def card(t):
    new = f' data-new="{t["added"]}"' if t.get("added") else ""
    return (f'<a class="t" href="{t["path"]}"{new} data-kw="{esc(t["kw"])}">{ic(t)}'
            f'<span class="tx"><strong>{esc(t["name"])}</strong><span class="d">{esc(t["desc"])}</span></span>{GO}</a>')


def block(name, body, s):
    a, b = f"<!-- {name}:start -->", f"<!-- {name}:end -->"
    if a not in s:
        raise SystemExit(f"index.html 에 {a} 표시가 없어요")
    return re.sub(re.escape(a) + r".*?" + re.escape(b), lambda m: a + "\n" + body + "\n" + b, s, flags=re.S)


def build_home(d, cats):
    s = rd("index.html")
    per = d.get("home_per_cat", 6)
    tools = d["tools"]
    # 분류 색
    css = "<style>\n" + "\n".join(
        f'#{c["id"]}{{--c1:{c["c1"]}; --c2:{c["c2"]}; --tint:{c["c1"]}1a}} .quick a[data-c="{c["id"]}"] .qi{{background:linear-gradient(145deg,{c["c1"]},{c["c2"]})}}'
        for c in d["categories"]) + "\n</style>"
    s = block("tools:css", css, s)
    # 분류 버튼
    tabs = ('      <div class="tabs2" role="tablist" aria-label="분류"><button role="tab" data-t="all" aria-selected="true">전체</button>'
            + "".join(f'<button role="tab" data-t="{c["id"]}" aria-selected="false"><i style="background:{c["c2"]}"></i>{esc(c["name"])}</button>'
                      for c in d["categories"] if any(t["cat"] == c["id"] for t in tools)) + "</div>")
    s = block("tools:tabs", tabs, s)
    # 많이 쓰는 도구
    by = {t["path"]: t for t in tools}
    qs = [by[p] for p in d.get("quickOrder", []) if p in by and by[p].get("quick")]
    quick = ('  <div class="qh">많이 쓰는 도구</div>\n  <nav class="quick" aria-label="많이 쓰는 도구">'
             + "".join(f'<a href="{t["path"]}" data-c="{t["cat"]}">{ic(t).replace(chr(34)+"ic"+chr(34), chr(34)+"ic qi"+chr(34), 1)}<span>{esc(t["quick"])}</span></a>' for t in qs)
             + "</nav>")
    s = block("tools:quick", "", s)  # 홈 많이 쓰는 도구 줄은 쓰지 않음 (quick 값은 남겨 둠)
    # 홈 맨 위 '최근 쓴 도구' 칩 3개: 처음 그릴 때 바로 만들어 화면이 밀리지 않게 (처음 온 사람은 안 보임)
    names = {t["path"]: t.get("quick") or t["name"] for t in tools}
    recent = ('<div class="rtools" id="rtools" hidden></div>\n<script>(function(){try{var N=' + json.dumps(names, ensure_ascii=False, separators=(",", ":"))
              + ',r=JSON.parse(localStorage.getItem("sd_my_recent")||"null");if(r&&!Array.isArray(r))r=[r];if(!Array.isArray(r))return;'
              'var a=r.filter(function(x){return x&&N[x.path];}).slice(0,3);if(!a.length)return;var b=document.getElementById("rtools");'
              'b.appendChild(Object.assign(document.createElement("span"),{textContent:"최근 쓴 도구"}));'
              'a.forEach(function(x){var e=document.createElement("a");e.href=x.path;e.textContent=N[x.path];b.appendChild(e);});b.hidden=false;}catch(e){}})();</script>')
    s = block("tools:recent", recent, s)
    # 분류별 카드
    secs = []
    for c in d["categories"]:
        ts = [t for t in tools if t["cat"] == c["id"]]
        if not ts:
            continue
        hub = f'<span class="sl"><a href="{c["hub"]}">{esc(c["hubName"])}</a></span>' if c.get("hub") else ""
        more = f'<button type="button" class="more" data-cat="{c["id"]}" hidden>{esc(c["name"])} 전체 보기 <b>{len(ts)}</b></button>'  # 몇 개 넘으면 보일지는 홈 화면이 정해요
        secs.append(f'  <section class="cat" id="{c["id"]}">\n    <div class="ch"><h2>{esc(c["name"])}</h2><span class="cs">{esc(c["sub"])}</span>{hub}</div>\n'
                    f'    <div class="grid">\n' + "\n".join("      " + card(t) for t in ts) + f'\n    </div>{more}\n  </section>')
    s = block("tools:sections", "\n".join(secs), s)
    s = block("tools:board", build_board(d, cats), s)
    s = re.sub(r'(<body[^>]*?)(?: data-per="\d+")?>', lambda m: m.group(1) + f' data-per="{per}">', s, count=1)
    return s


def blog_posts():
    out = []
    for m in re.finditer(r'<a class="item" href="(/blog/[^"]+/)">\s*<span class="tag">([^<]+)</span>\s*<h2>(.*?)</h2>.*?<small>(\d{4})년 (\d{1,2})월 (\d{1,2})일</small>', rd("blog/index.html"), re.S):
        out.append(dict(path=m.group(1), tag=m.group(2).strip(), title=re.sub(r"<[^>]+>", "", m.group(3)).strip(), y=int(m.group(4)), m=int(m.group(5)), d=int(m.group(6))))
    return out


def md(iso):
    y, mo, dd = iso.split("-")
    return f"{int(mo)}월 {int(dd)}일"


def build_board(d, cats):
    by = {t["path"]: t for t in d["tools"]}
    fb = d.get("popular_fallback", {})
    ps = blog_posts(); pby = {p["path"]: p for p in ps}
    def li(href, title, sub, extra="", tag=""):
        tg = f'<i class="tg {tag[0]}">{tag[1]}</i>' if tag else ""
        return f'<li><a href="{href}"{extra}><b>{tg}{esc(title)}</b><span>{esc(sub)}</span></a></li>'
    pop_t = [by[p] for p in fb.get("tools", []) if p in by][:5]
    pop_p = [pby[p] for p in fb.get("posts", []) if p in pby][:5]
    # 공지: 새 도구 + 새 글 + 업데이트를 날짜순으로
    ev = []
    for t in d["tools"]:
        if t.get("added"):
            ev.append((t["added"], 1, li(t["path"], t["name"], f'{cats[t["cat"]]["name"]} · {md(t["added"])}', tag=("tgT", "새 도구"))))
    for p in ps:
        iso = f'{p["y"]}-{p["m"]:02d}-{p["d"]:02d}'
        ev.append((iso, 2, li(p["path"], p["title"], f'{p["tag"]} · {p["m"]}월 {p["d"]}일', tag=("tgP", "새 글"))))
    for n in d.get("notices", []):
        # 링크를 빠뜨리면 공지 앞머리의 도구 이름("팀 나누기: ...")으로 그 도구에 잇는다
        link = n.get("link") or next((t["path"] for t in d["tools"] if n["text"].startswith(t["name"])), "/")
        ev.append((n["date"], 0, li(link, n["text"], md(n["date"]), tag=("tgU", "업데이트"))))
    ev.sort(key=lambda x: (x[0], -x[1]), reverse=True)
    news = "".join(x[2] for x in ev[:3])  # 오른쪽 공지는 최근 3개만
    boxes = [
        ("news", "공지", "새 도구 · 새 글 · 업데이트", news, None, None),
        ("popT", "인기 도구", "즐겨찾기 많은 순", "".join(li(t["path"], t["name"], cats[t["cat"]]["name"], f' data-k="f{t["path"].replace("/", "_")}"') for t in pop_t), "/tools/", "모든 도구"),
        ("popP", "인기 글", "좋아요 많은 순", "".join(li(p["path"], p["title"], p["tag"], f' data-k="l{p["path"].replace("/", "_")}"') for p in pop_p), "/blog/", "블로그 글 전체 보기"),
    ]
    out = ['  <aside class="board" aria-label="공지와 인기">']
    for bid, title, sub, items, more, moretxt in boxes:
        m = f'<a class="bm" href="{more}">{moretxt}</a>' if more else ""
        sb = f'<span class="bs">{sub}</span>' if sub else ""
        out.append(f'    <div class="bx" id="{bid}"><div class="bh"><h2>{title}</h2>{sb}{m}</div><ol>{items}</ol></div>')
    out.append("  </aside>")
    return "\n".join(out)


INTRO = """  <section class="aintro">
    <h2>손안의도구는 이런 곳이에요</h2>
    <p>월급날 실수령액이 궁금할 때, 회식비를 나눠야 할 때, 모임에서 팀을 갈라야 할 때처럼 잠깐 필요한 계산을 바로 끝낼 수 있게 만든 도구 모음이에요. 가입도 설치도 없이 페이지를 열면 바로 쓸 수 있어요.</p>
    <p>급여·세금 계산기는 최저임금, 4대보험 요율, 간이세액표처럼 공식 기준이 바뀔 때마다 확인해서 고치고, 각 페이지에 언제 기준인지 적어 두었어요. 도구에 넣은 숫자와 내용은 이 기기의 브라우저 안에서 계산하고, 로그인해 MY에 직접 저장한 것만 계정에 보관해요.</p>
    <p>자주 쓰는 도구는 도구 페이지 제목 옆 별을 눌러 즐겨찾기에 담아 두세요. 왼쪽 사이드바와 MY에서 바로 열 수 있어요. 필요한 도구가 없거나 계산이 이상하면 <a href="/contact/">문의하기</a>로 알려 주세요.</p>
  </section>
"""


# 모든 도구 페이지 아래 안내(분류 설명·고르는 법·점검 방식)와 자주 묻는 질문. 질문은 화면과 FAQPage 구조화 데이터에 함께 쓰여요.
TOOLS_FAQ = [('도구를 쓰려면 가입해야 하나요?', '아니요. 모든 도구는 가입이나 설치 없이 페이지를 열면 바로 쓸 수 있어요. 구글 로그인은 즐겨찾기와 MY에 저장한 결과를 다른 기기에서도 이어 보고 싶을 때만 쓰는 선택 기능이에요.'), ('계산 기준은 언제 바뀌나요?', '최저임금, 4대보험 요율, 세법처럼 해마다 바뀌는 기준은 정부 고시나 법 개정이 확정되면 반영해요. 각 도구 제목 아래에 "2026년 12월 점검"처럼 마지막으로 확인한 시점을 적어 두었어요.'), ('계산 결과를 공식 서류에 써도 되나요?', '결과는 참고용 예상치예요. 회사 급여 명세서나 국세청·고용센터 같은 기관의 최종 계산이 우선이니, 신청이나 신고 전에는 해당 기관의 안내로 한 번 더 확인해 주세요.'), ('없는 도구를 요청할 수 있나요?', '네. 문의하기 페이지의 이메일이나 각 도구 아래 의견 칸으로 알려 주세요. 여러 분이 요청한 도구부터 만들고, 새 도구가 생기면 홈 공지에 알려 드려요.')]

TOOLS_GUIDE = '  <section class="hubx">\n    <h2>분류별로 이런 일을 해결해요</h2>\n    <h3>급여·근로</h3>\n    <p>알바 시급과 주휴수당, 연봉 실수령액, 4대보험, 퇴직금, 실업급여, 연차, 근무시간처럼 월급과 근로 조건에 걸린 계산을 모았어요. 최저임금법, 근로기준법, 고용보험법 같은 법령과 고용노동부·국민연금공단·국민건강보험공단이 발표한 요율을 기준으로 계산하고, 결과 아래에 계산 과정을 단계별로 보여 줘요.</p>\n    <h3>세금·금융</h3>\n    <p>연말정산 미리보기, 부가세, 대출 이자, 예적금 이자, 전월세 전환처럼 돈이 오가는 순간의 계산이에요. 소득세법과 부가가치세법, 주택임대차보호법을 기준으로 하고, 이자소득세 15.4%처럼 실제로 빠지는 세금까지 넣어 손에 쥐는 금액을 보여 줘요.</p>\n    <h3>날짜·시간</h3>\n    <p>D-day와 기념일, 만 나이, 공휴일과 연휴, 전역일, 일정 달력이 있어요. 민법의 기간 계산 원칙과 관공서 공휴일 규정을 따르고, 음력 날짜는 한국천문연구원 자료를 기준으로 해요. 일정 달력에는 간호사나 공장 교대 근무표도 패턴 한 줄로 채워 넣을 수 있어요.</p>\n    <h3>생활 계산·문서</h3>\n    <p>더치페이, 퍼센트, 평수, BMI, 학점, 글자수 세기, 간이영수증 작성기처럼 하루에도 몇 번씩 막히는 작은 계산과 양식이에요. 공식이 단순해 보여도 나머지 처리나 기준 차이로 틀리기 쉬운 부분을 짚어 두었어요.</p>\n    <h3>모임 놀이·전통 놀이</h3>\n    <p>팀 나누기, 룰렛, 사다리타기, 제비뽑기, 마니또, 랜덤 뽑기, 윷놀이처럼 여럿이 모였을 때 쓰는 도구예요. 결과는 모두 브라우저의 보안 난수로 정해서 누가 돌려도 같은 확률이 나와요. 팀 나누기·룰렛·사다리타기는 결과를 복사해 단톡방에 바로 올릴 수 있어요.</p>\n    <h2>어떤 도구를 고르면 될까요</h2>\n    <div class="dtbl"><table><thead><tr><th>이럴 때</th><th>이 도구</th><th>먼저 준비할 것</th></tr></thead><tbody><tr><td>알바 월급이 맞게 들어왔는지 궁금해요</td><td><a href="/wage/">알바 급여 계산기</a></td><td>시급, 요일별 근무시간</td></tr><tr><td>연봉 계약서를 받았어요</td><td><a href="/salary/">연봉 실수령액 계산기</a></td><td>연봉, 비과세 식대, 부양가족 수</td></tr><tr><td>퇴사를 앞두고 있어요</td><td><a href="/severance/">퇴직금</a> · <a href="/unemployment/">실업급여</a></td><td>입사일, 퇴사일, 최근 3개월 임금</td></tr><tr><td>대출이나 적금을 비교하고 싶어요</td><td><a href="/loan/">대출 이자</a> · <a href="/savings/">예적금 이자</a></td><td>금리, 기간, 상환·이자 방식</td></tr><tr><td>기념일이나 남은 날을 세고 싶어요</td><td><a href="/date/">날짜 계산기</a></td><td>기준 날짜</td></tr><tr><td>모임에서 정해야 할 게 있어요</td><td><a href="/party/">모임 놀이</a></td><td>참가자 이름이나 후보 목록</td></tr></tbody></table></div>\n    <h2>도구를 만들고 점검하는 방식</h2>\n    <p>새 도구는 먼저 법령과 공공기관 자료에서 계산 기준을 찾고, 그 기준으로 만든 예시를 직접 손으로 계산해 결과와 맞춰 본 다음 공개해요. 공개한 뒤에도 사이트를 올릴 때마다 자동 검사가 계산 결과와 화면 배치를 다시 확인해요.</p>\n    <p>기준이 자주 바뀌는 급여·세금 도구는 12월, 1월, 3월, 7월, 8월에 다시 점검하고, 각 도구 제목 아래에 점검한 시점을 적어 두어요. 오류 제보가 오면 확인하는 대로 고치고, 바뀐 내용은 홈 공지와 도구 설명에 함께 남겨요. 자세한 원칙은 <a href="/about/">사이트 소개</a>에 정리해 두었어요.</p>\n    <h2>자주 쓰는 도구를 더 빨리 여는 법</h2>\n    <p>매달 같은 계산을 한다면 도구 제목 옆의 별을 눌러 즐겨찾기에 담아 두세요. 홈 화면의 내 툴박스와 왼쪽 사이드바에 바로 나타나요. 결과 아래의 MY에 저장 버튼을 누르면 계산 결과가 MY에 모여서, 지난번에 계산한 값을 다시 입력하지 않고 꺼내 볼 수 있어요. 최근에 쓴 도구 목록도 MY에서 바로 이어 열 수 있어요. 휴대폰에서는 브라우저 메뉴의 홈 화면에 추가를 쓰면 앱처럼 한 번에 열려요.</p>\n    <p>도구에 넣은 숫자는 기본적으로 지금 쓰는 기기의 브라우저 안에서만 계산해요. 로그인하지 않으면 어떤 값도 운영자에게 전송되지 않고, 로그인한 경우에도 즐겨찾기와 직접 저장한 결과처럼 이용자가 고른 것만 계정에 보관해요. 자세한 내용은 <a href="/privacy/">개인정보처리방침</a>에 있어요.</p>\n    <h2>자주 묻는 질문</h2>\n    {faq}\n  </section>\n'


def tools_guide():
    faq = '<div class="faq">' + "".join(f"\n      <details><summary>{q}</summary><p>{a}</p></details>" for q, a in TOOLS_FAQ) + "\n    </div>"
    return TOOLS_GUIDE.replace("{faq}", faq)


def tools_faq_ld():
    plain = lambda x: re.sub(r"\s+", " ", H.unescape(re.sub(r"<[^>]+>", "", x))).strip()
    return {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": plain(q), "acceptedAnswer": {"@type": "Answer", "text": plain(a)}} for q, a in TOOLS_FAQ]}


def build_all(d, cats):
    s = rd("about/index.html")
    url = SITE + "/tools/"
    n = len(d["tools"])
    title = f"모든 도구 - 손안의도구 무료 계산기·생활 도구·놀이 {n}개 한눈에"
    desc = f"손안의도구의 모든 도구를 분류별로 한눈에 모았어요. 급여·근로, 세금, 날짜, 생활 계산, 글·문서, 모임·뽑기, 게임까지 {n}개 도구를 가입 없이 무료로 바로 쓸 수 있어요."
    s = re.sub(r"<title>[^<]*</title>", f"<title>{esc(title)} | 손안의도구</title>", s, count=1)
    for prop, val in [("og:title", "모든 도구 - 손안의도구"), ("og:description", f"계산기와 생활 도구, 놀이 {n}개를 분류별로 한눈에."), ("og:url", url)]:
        s = re.sub(r'<meta property="%s" content="[^"]*">' % prop, f'<meta property="{prop}" content="{esc(val)}">', s, count=1)
    s = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{esc(desc)}">', s, count=1)
    s = re.sub(r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{url}">', s, count=1)
    s = re.sub(r'<script type="application/ld\+json">.*?</script>\n?', "", s, flags=re.S)
    bc = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "손안의도구", "item": SITE + "/"},
        {"@type": "ListItem", "position": 2, "name": "모든 도구", "item": url}]}
    il = {"@context": "https://schema.org", "@type": "ItemList", "name": "손안의도구 모든 도구", "numberOfItems": n,
          "itemListElement": [{"@type": "ListItem", "position": i + 1, "url": SITE + t["path"], "name": t["name"]} for i, t in enumerate(d["tools"])]}
    ld = "".join('<script type="application/ld+json">' + json.dumps(x, ensure_ascii=False) + "</script>\n" for x in (bc, il, tools_faq_ld()))
    s = s.replace("</head>", ld + "</head>", 1)
    css = """<style>
.alltools{padding:8px 0 0}
.alltools .crumb{font-size:14px; font-weight:600; color:var(--muted); margin:22px 0 0}
.alltools .crumb a{color:var(--muted); text-decoration:none}
.alltools .crumb a:hover{color:var(--ink)}
.alltools h1{font-size:clamp(30px,6vw,44px); font-weight:800; letter-spacing:-.05em; margin:28px 0 6px}
.alltools .lead{color:var(--muted); margin:0 0 26px}
.acols{columns:4 220px; column-gap:28px}
.acat{break-inside:avoid; margin:0 0 26px}
.acat h2{display:flex; align-items:center; gap:8px; font-size:16px; font-weight:800; letter-spacing:-.03em; margin:0 0 8px}
.acat h2 i{width:9px; height:9px; border-radius:50%}
.acat h2 small{font-size:13px; font-weight:800; color:var(--faint)}
.acat ul{list-style:none; margin:0; padding:0}
.acat li a{display:inline-block; padding:5px 0; font-size:15px; font-weight:600; color:var(--ink); text-decoration:none; line-height:1.5}
.acat li a:hover{color:var(--orange)}
.aintro{margin:14px 0 8px; padding:22px 24px; border:1px solid var(--line); border-radius:22px; background:var(--surface)}
.aintro h2{font-size:18px; font-weight:800; letter-spacing:-.03em; margin:0 0 10px}
.aintro p{margin:0 0 10px; color:var(--muted); line-height:1.75}
.aintro p:last-child{margin:0}
.aintro a{color:var(--orange); font-weight:700; text-decoration:none}
.acat .nb{display:inline-block; margin-left:6px; padding:0 6px 1px; font-size:10.5px; font-weight:900; color:#fff; background:var(--orange); border-radius:999px; vertical-align:2px}
@media (pointer:coarse){ .acat li a{padding:9px 0} }
</style>"""
    s = s.replace("</head>", css + "\n</head>", 1)
    today = datetime.date.today()
    cols = []
    for c in d["categories"]:
        ts = [t for t in d["tools"] if t["cat"] == c["id"]]
        if not ts:
            continue
        lis = "".join(f'<li><a href="{t["path"]}">{esc(t["name"])}</a>'
                      + (f'<span class="nb" data-new="{t["added"]}">NEW</span>' if t.get("added") else "") + "</li>" for t in ts)
        cols.append(f'    <section class="acat" id="{c["id"]}"><h2><i style="background:{c["c2"]}"></i>{esc(c["name"])} <small>{len(ts)}</small></h2><ul>{lis}</ul></section>')
    body = (f'<div class="container"><main class="alltools">\n  <div class="crumb"><a href="/">전체 도구</a> / 모든 도구</div>\n'
            f'  <h1>모든 도구</h1>\n  <p class="lead">분류 {len(cols)}개, 도구 {n}개. 이름을 누르면 바로 열려요.</p>\n'
            f'  <div class="acols">\n' + "\n".join(cols) + "\n  </div>\n" + INTRO + tools_guide() + "</main></div>")
    i = s.index('<div class="container"><main class="doc">'); j = s.index("</main></div>", i) + len("</main></div>")
    s = s[:i] + body + s[j:]
    # NEW는 14일(2주) 지나면 숨김
    s = s.replace("</body>", '<script>(function(){var n=Date.now();[].slice.call(document.querySelectorAll(".nb[data-new]")).forEach(function(b){var d=Date.parse(b.dataset.new);if(!(n-d<14*864e5))b.remove();});})();</script>\n</body>', 1)
    return s


def build_my(d, cats):
    """MY 대시보드(my/index.html)의 도구 명부를 assets/tools.json 과 맞춰요."""
    s = rd("my/index.html")
    tools = []
    for t in d["tools"]:
        it = {"path": t["path"], "name": t["name"], "desc": t["desc"], "cat": t["cat"], "icon": t["icon"]}
        if t.get("iconStyle"):
            it["iconStyle"] = t["iconStyle"]
        tools.append(it)
    data = {
        "cats": [{"id": c["id"], "name": c["name"], "c1": c["c1"], "c2": c["c2"]} for c in d["categories"]],
        "tools": tools,
        "quickOrder": d.get("quickOrder", []),
    }
    js = "<script>var DATA=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";</script>"
    return block("my:data", js, s)


def build_fav(d):
    s = rd("assets/favorites.js")
    paths = [t["path"] for t in d["tools"]]
    s = re.sub(r"var TOOLS=\[[^\]]*\];", "var TOOLS=[" + ",".join(f"'{p}'" for p in paths) + "];", s, count=1)
    s = re.sub(r"var NAMES=\{[^}]*\};", "var NAMES={" + ",".join(f"'{t['path']}':'{t['name']}'" for t in d["tools"]) + "};", s, count=1)
    cats = [{"id": c["id"], "n": c["name"], "c": c["c2"], "c1": c["c1"], "g": c.get("glyph", c["name"][0]), "t": [t["path"] for t in d["tools"] if t["cat"] == c["id"]]} for c in d["categories"]]
    cats = [c for c in cats if c["t"]]
    s = re.sub(r"var HOT=\[.*?\];/\*hot\*/", lambda m: "var HOT=" + json.dumps(d.get("hot", []), ensure_ascii=False, separators=(",", ":")) + ";/*hot*/", s, count=1, flags=re.S)
    hol = {}
    m = re.search(r"const HD_DATA=\{(.*?)\n\};", rd("holiday/index.html"), re.S)
    if m:
        for y, body in re.findall(r"(\d{4}):\[(.*?)\]\s*,?\s*(?=\n|$)", m.group(1), re.S):
            for md_, nm in re.findall(r"\['(\d{2}-\d{2})','([^']*)'\]", body):
                hol[f"{y}-{md_}"] = nm
    s = re.sub(r"var HOLI=\{.*?\};/\*holi\*/", lambda m: "var HOLI=" + json.dumps(hol, ensure_ascii=False, separators=(",", ":")) + ";/*holi*/", s, count=1, flags=re.S)
    icons = {t["path"]: t["icon"] for t in d["tools"]}
    s = re.sub(r"var ICONS=\{.*?\};/\*icons\*/", lambda m: "var ICONS=" + json.dumps(icons, ensure_ascii=False, separators=(",", ":")) + ";/*icons*/", s, count=1, flags=re.S)
    s = re.sub(r"var CATS=\[.*?\];/\*cats\*/", lambda m: "var CATS=" + json.dumps(cats, ensure_ascii=False, separators=(",", ":")) + ";/*cats*/", s, count=1, flags=re.S)
    return s


def build_crumbs(d, cats):
    out = {}
    for t in d["tools"]:
        p = t["path"].strip("/") + "/index.html"
        s = rd(p)
        c = cats[t["cat"]]
        n = re.sub(r'(<div class="crumb"><a href="/">전체 도구</a> / )<a href="/#[a-z]+">[^<]*</a>',
                   lambda m: m.group(1) + f'<a href="/#{c["id"]}">{c["name"]}</a>', s, count=1)
        if n != s:
            out[p] = n
    return out


def main():
    check = "--check" in sys.argv
    d, cats = load()
    writes = {}
    pages = [("index.html", build_home(d, cats)), ("tools/index.html", build_all(d, cats)), ("assets/favorites.js", build_fav(d))]
    if os.path.exists(os.path.join(ROOT, "my/index.html")):
        pages.append(("my/index.html", build_my(d, cats)))
    for path, new in pages:
        old = rd(path) if os.path.exists(os.path.join(ROOT, path)) else ""
        if old != new:
            writes[path] = new
    writes.update(build_crumbs(d, cats))
    if check:
        if writes:
            print("\n".join(f"- 도구 명부와 어긋나요: {w} (build_tools.py 를 실행해 주세요)" for w in writes)); sys.exit(1)
        print("도구 명부와 모두 맞아요"); sys.exit(0)
    for path, s in writes.items():
        os.makedirs(os.path.dirname(os.path.join(ROOT, path)), exist_ok=True)
        open(os.path.join(ROOT, path), "w", encoding="utf-8").write(s)
    print(f"도구 {len(d['tools'])}개 · 분류 {len(d['categories'])}개 · 고친 파일 {len(writes)}개")
    for w in sorted(writes):
        print("  " + w)


if __name__ == "__main__":
    main()
