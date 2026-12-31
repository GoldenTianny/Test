// 성경 본문(개역한글): 날짜 화면의 요약 아래에 그날 읽을 장의 본문을 보여 줘요. bible/index.html과 soldier_a/index.html이 같이 써요.
// 이 파일을 고치면 두 index.html의 "bible-text.js?v=2" 숫자를 하나 올려 주세요. (휴대폰에 남은 옛 파일 대신 새 파일을 받게)
// 처음에는 접혀 있고, 장 이름을 누르면 펼쳐져요. 본문은 krv/책 번호/장 번호.txt 에 장마다 따로 있고, 펼친 장만 받아와요. (본문 설명은 krv/README.txt)
// 쓰는 법: BibleText.show(붙일 곳, [{ no: 책 번호 1~66, name: "시편 119편", c: 119, from: 1, to: 32 }])   from·to 는 장의 일부만 읽는 날에만
window.BibleText = (() => {
  const BASE = new URL("krv/", document.currentScript.src).href;
  const got = {};              // 받아 둔 장: "19/119" → [{ a, b, t }]  (a~b절, 시편 표제는 a = 0)
  const opened = new Set();    // 펼쳐 둔 장 (읽음 표시로 화면을 다시 그려도 펼친 채로)
  const css = document.createElement("style");
  css.textContent = `
    .bt { border-top: 1px dashed #c9d8e6; margin-top: 14px; }
    .bt summary { font-size: 16px; font-weight: 700; color: #1f4468; cursor: pointer; padding: 12px 0; }
    .bt summary small { font-size: 12px; font-weight: 400; color: #777; margin-left: 4px; }
    .bt p { margin: 6px 0 0; font-size: 17px; line-height: 1.8; word-break: keep-all; overflow-wrap: anywhere; }
    .bt p b { font-size: 12px; font-weight: 700; color: #2b5a8c; margin-right: 5px; }
    .bt .bt-t { font-size: 14px; color: #666; }
    .bt .bt-w { font-size: 14px; color: #999; padding: 6px 0; }
    .bt .bt-w button { margin-left: 8px; font-size: 13px; padding: 5px 12px; }
    .bt-src { font-size: 12px; color: #888; margin-top: 14px; line-height: 1.6; }`;
  document.head.append(css);
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const keyOf = x => String(x.no).padStart(2, "0") + "/" + String(x.c).padStart(3, "0");
  const parse = text => text.split("\n").filter(Boolean).map(l => {
    if (l.startsWith("# ")) return { a: 0, b: 0, t: l.slice(2) };
    const m = l.match(/^(\d+)(?:-(\d+))? (.+)$/); if (!m) throw new Error("본문 형식");
    return { a: +m[1], b: +(m[2] || m[1]), t: m[3] };
  });
  async function load(key) {
    const r = await fetch(BASE + key + ".txt"); if (!r.ok) throw new Error(r.status);
    return got[key] = parse(await r.text());
  }
  function fill(body, x) {
    const key = keyOf(x), draw = () => {
      body.innerHTML = "";
      got[key].filter(v => !x.from || (v.a ? v.b >= x.from && v.a <= x.to : x.from === 1)).forEach(v => {
        const p = mk("p", v.a ? "" : "bt-t"); if (v.a) p.append(mk("b", "", v.a === v.b ? String(v.a) : v.a + "-" + v.b));
        p.append(v.t); body.append(p);
      });
    };
    if (got[key]) return draw();   // 받아 둔 장은 바로 (읽음 표시로 다시 그려도 화면이 튀지 않게)
    body.innerHTML = ""; body.append(mk("div", "bt-w", "본문을 불러오는 중…"));
    load(key).then(draw, () => {
      const w = mk("div", "bt-w", "본문을 불러오지 못했어요."), b = mk("button", "", "다시"); b.type = "button";
      b.addEventListener("click", () => fill(body, x)); w.append(b); body.innerHTML = ""; body.append(w);
    });
  }
  function show(box, list) {
    list.forEach(x => {
      const d = mk("details", "bt"), s = mk("summary", "", x.name), body = mk("div"), id = keyOf(x) + ":" + (x.from || "");
      s.append(mk("small", "", (x.from ? x.from + "–" + x.to + "절 " : "") + "본문 (개역한글)"));
      d.append(s, body); box.append(d);
      if (opened.has(id)) { d.open = true; fill(body, x); }
      d.addEventListener("toggle", () => { if (!d.open) opened.delete(id); else { opened.add(id); if (!body.querySelector("p, .bt-w")) fill(body, x); } });
    });
  }
  const source = () => mk("div", "bt-src", "본문: 성경전서 개역한글판 (대한성서공회, 1961)");
  return { show, source };
})();
