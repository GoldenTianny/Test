// 성경 본문(개역한글): 날짜 화면의 요약 아래에 그날 읽을 장의 본문을 보여 줘요. bible/index.html과 soldier_a/index.html이 같이 써요.
// 고친 뒤 웹에 올리기 전에 맨 위 폴더의 sh bump.sh 를 실행해 주세요. (휴대폰에 남은 옛 파일 대신 새 파일을 받게)
// 처음에는 접혀 있고, 장 이름을 누르면 펼쳐져요. 본문은 krv/책 번호/장 번호.txt 에 장마다 따로 있고, 펼친 장만 받아와요. (본문 설명은 krv/README.txt)
// 쓰는 법: BibleText.show(붙일 곳, [{ no: 책 번호 1~66, name: "시편 119편", c: 119, from: 1, to: 32 }])   from·to 는 장의 일부만 읽는 날에만
//          세 번째에 { copy: 알림 띄우는 함수 } 를 주면 절을 눌러 골라서 복사할 수 있어요. (솔져팀 경건의 시간. 목록에 book: "시편" 도 넣기) 화면을 옮길 때는 BibleText.clear()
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
    .bt .bt-v { cursor: pointer; margin: 2px -6px 0; padding: 3px 6px; border-radius: 6px; touch-action: manipulation; }
    .bt .bt-v.on { background: #fff0b3; }
    .bt .bt-tip { font-size: 13px; color: #777; padding: 0 0 4px; }
    .bt-bar { position: fixed; left: 50%; bottom: calc(14px + env(safe-area-inset-bottom)); transform: translateX(-50%); z-index: 40; width: calc(100% - 24px); max-width: 520px; display: flex; align-items: center; gap: 8px;
      padding: 10px 12px; border-radius: 12px; background: #333; color: #fff; box-shadow: 0 4px 16px rgba(0,0,0,.3); font-size: 14px; }
    .bt-bar span { flex: 1; min-width: 0; font-weight: 700; line-height: 1.4; }
    .bt-bar button { flex: none; padding: 10px 12px; font-size: 14px; border: 1px solid #888; background: none; color: #fff; }
    .bt-bar button.go { background: #fff; border-color: #fff; color: #222; }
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
  // ---- 절 골라 복사하기 ----
  let bar = null, copyDone = null, shown = [];   // shown: 지금 화면에 펼친 본문들 [{ x, body }]
  const picks = body => [...body.querySelectorAll(".bt-v.on")].map(p => p.verse);
  const chosen = () => shown.filter(s => s.body.isConnected).map(s => ({ x: s.x, v: picks(s.body) })).filter(s => s.v.length);
  // [1,2,3,5] → "1-3, 5"
  function range(v) {
    const out = []; v.forEach(({ a, b }) => { const l = out[out.length - 1]; if (l && l.b + 1 === a) l.b = b; else out.push({ a, b }); });
    return out.map(r => r.a === r.b ? r.a : r.a + "-" + r.b).join(", ");
  }
  const refOf = s => (s.x.book || s.x.name) + " " + (s.x.book ? s.x.c + ":" : "") + range(s.v);
  // 복사되는 글: 첫 줄에 장절, 그 아래 본문. 여러 절이면 절 번호도
  const copyText = list => list.map(s => refOf(s) + " (개역한글)\n" + s.v.map(v => (s.v.length > 1 ? (v.a === v.b ? v.a : v.a + "-" + v.b) + " " : "") + v.t).join("\n")).join("\n\n");
  async function put(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {}
    const t = document.createElement("textarea"); t.value = text; t.readOnly = true; t.style.cssText = "position:fixed;top:0;left:0;opacity:0"; document.body.append(t); t.select(); t.setSelectionRange(0, text.length);
    let ok = false; try { ok = document.execCommand("copy"); } catch (e) {} t.remove(); return ok;
  }
  const mark = (p, on) => { p.classList.toggle("on", on); p.setAttribute("aria-pressed", on); };
  function clear() { shown.forEach(s => s.body.querySelectorAll(".bt-v.on").forEach(p => mark(p, false))); drawBar(); }
  function drawBar() {
    const list = chosen(); if (!list.length) { if (bar) bar.remove(); bar = null; return; }
    if (!bar) {
      const btn = (cls, text, f) => { const b = mk("button", cls, text); b.type = "button"; b.addEventListener("click", f); return b; };
      bar = mk("div", "bt-bar"); bar.append(mk("span"),
        btn("", "모두", () => { shown.filter(s => s.body.isConnected).forEach(s => s.body.querySelectorAll(".bt-v").forEach(p => mark(p, true))); drawBar(); }), btn("", "취소", clear),
        btn("go", "복사", async () => { const l = chosen(), ref = l.map(refOf).join(", "), ok = await put(copyText(l)); if (copyDone) copyDone(ok, ref); if (ok) clear(); }));
      document.body.append(bar);
    }
    bar.firstChild.textContent = list.map(refOf).join(", ");
  }
  function pickable(p, v) {
    p.className = "bt-v"; p.verse = v; p.tabIndex = 0; p.setAttribute("role", "button"); mark(p, false);
    const flip = () => { shown = shown.filter(s => s.body.isConnected); mark(p, !p.classList.contains("on")); drawBar(); };
    p.addEventListener("click", () => { if (String(window.getSelection()).trim()) return; flip(); });   // 길게 눌러 글자를 고르는 중이면 그대로 둠
    p.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); } });
  }
  function fill(body, x, copy) {
    const key = keyOf(x), draw = () => {
      body.innerHTML = ""; if (copy) { body.append(mk("div", "bt-tip", "절을 누르면 골라서 복사할 수 있어요.")); shown = shown.filter(s => s.body !== body).concat({ x, body }); }
      got[key].filter(v => !x.from || (v.a ? v.b >= x.from && v.a <= x.to : x.from === 1)).forEach(v => {
        const p = mk("p", v.a ? "" : "bt-t"); if (v.a) p.append(mk("b", "", v.a === v.b ? String(v.a) : v.a + "-" + v.b));
        p.append(v.t); if (copy && v.a) pickable(p, v); body.append(p);
      });
    };
    if (got[key]) return draw();   // 받아 둔 장은 바로 (읽음 표시로 다시 그려도 화면이 튀지 않게)
    body.innerHTML = ""; body.append(mk("div", "bt-w", "본문을 불러오는 중…"));
    load(key).then(draw, () => {
      const w = mk("div", "bt-w", "본문을 불러오지 못했어요."), b = mk("button", "", "다시"); b.type = "button";
      b.addEventListener("click", () => fill(body, x, copy)); w.append(b); body.innerHTML = ""; body.append(w);
    });
  }
  function show(box, list, opt) {
    const copy = !!(opt && opt.copy); if (copy) copyDone = opt.copy;
    list.forEach(x => {
      const d = mk("details", "bt"), s = mk("summary", "", x.name), body = mk("div"), id = keyOf(x) + ":" + (x.from || "");
      s.append(mk("small", "", (x.from ? x.from + "–" + x.to + "절 " : "") + "본문 (개역한글)"));
      d.append(s, body); box.append(d);
      if (opened.has(id)) { d.open = true; fill(body, x, copy); }
      d.addEventListener("toggle", () => { if (!d.open) { opened.delete(id); if (copy) { body.querySelectorAll(".bt-v.on").forEach(p => mark(p, false)); drawBar(); } } else { opened.add(id); if (!body.querySelector("p, .bt-w")) fill(body, x, copy); } });
    });
  }
  const source = () => mk("div", "bt-src", "본문: 성경전서 개역한글판 (대한성서공회, 1961)");
  return { show, source, opened, clear };
})();
