// 새 버전이 올라오면 화면이 스스로 새로고침돼요. index.html, bible/index.html, soldier_a/index.html이 같이 써요.
// 화면을 열 때와 다른 앱에서 돌아올 때 version.txt의 숫자를 보고, 이 화면의 숫자(update.js?v=숫자)보다 크면 새로 불러와요.
// 웹에 올리기 전에 sh bump.sh 를 실행하면 숫자가 한꺼번에 올라가요. 안 올리면 새로고침도 일어나지 않아요.
// 쓰는 법: AppUpdate.start({ name, page: 이 화면의 주소, busy: () => 지금 새로고침하면 안 되면 true, save: () => 보던 자리 })
//          AppUpdate.resume(name) → 새로고침 바로 앞에 save가 돌려준 값 (없으면 null)
window.AppUpdate = (() => {
  const me = new URL(document.currentScript.src), MINE = +me.searchParams.get("v") || 0, FILE = new URL("version.txt", me).href;
  const TRIED = "app.update.tried", AGAIN = 15 * 60e3;   // 같은 버전으로는 15분에 한 번만 시도 (끝없이 되풀이되지 않게)
  const ss = {
    get: k => { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } },
    set: (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del: k => { try { sessionStorage.removeItem(k); } catch (e) {} }
  };
  const seen = e => e.isConnected && e.getClientRects().length > 0;
  const TYPE = /^(text|password|number|date|search|email|tel|url|file|)$/, isText = e => e.tagName === "TEXTAREA" || e.tagName === "SELECT" || (e.tagName === "INPUT" && TYPE.test(e.type)) || e.isContentEditable;
  const typed = new Set(), touched = new WeakSet();   // 사용자가 글을 넣은 칸 / 건드린 양식
  document.addEventListener("input", e => { if (e.target.tagName && isText(e.target)) typed.add(e.target); }, true);
  ["input", "click"].forEach(t => document.addEventListener(t, e => { const f = e.target.closest && e.target.closest("form, .bb-form"); if (f) touched.add(f); }, true));
  // 글을 쓰는 중이거나 저장하지 않은 글이 화면에 있는지
  function writing() {
    const a = document.activeElement; if (a && a !== document.body && isText(a) && seen(a)) return true;
    typed.forEach(e => { if (!e.isConnected) typed.delete(e); });
    return [...typed].some(e => seen(e) && (e.isContentEditable || e.value)) || [...document.querySelectorAll("textarea")].some(e => seen(e) && e.value);
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  function start(o) {
    let running = false, last = 0;
    async function check() {
      if (running || document.hidden || Date.now() - last < 5000) return;
      running = true; last = Date.now();
      try {
        const r = await fetch(FILE + "?t=" + Date.now(), { cache: "no-store" }); if (!r.ok) return;
        const text = (await r.text()).trim(), v = /^\d+$/.test(text) ? +text : 0; if (v <= MINE) return;
        const t = ss.get(TRIED); if (t && t.v === v && Date.now() - t.at < AGAIN) return;
        // 새 화면을 실제로 받을 수 있을 때만 (아직 덜 퍼졌으면 다음에). 받으면서 휴대폰에 남은 옛 화면도 바뀌어요
        const h = await fetch(o.page, { cache: "reload" }); if (!h.ok || !(await h.text()).includes("update.js?v=" + v)) return;
        for (let i = 0; i < 8; i++) {   // 바쁘면 잠깐 기다려 보고, 그래도 바쁘면 다음에 돌아올 때
          if (document.hidden) return;
          if (!writing() && !o.busy()) {
            if (!ss.set(TRIED, { v, at: Date.now() })) return;
            ss.set("app.update." + o.name, { at: Date.now(), y: Math.round(window.scrollY), data: o.save() });
            location.reload(); return;
          }
          await wait(1000);
        }
      } catch (e) {} finally { running = false; }   // 인터넷이 없으면 그대로 써요
    }
    document.addEventListener("visibilitychange", check);
    window.addEventListener("pageshow", e => { if (e.persisted) check(); });
    check();
  }
  let y = 0;
  function resume(name) {
    const k = "app.update." + name, r = ss.get(k); ss.del(k);
    if (!r || Date.now() - r.at > 60e3) return null;
    y = r.y; return r.data;
  }
  // 보던 높이로 되돌리기: 내용이 다 그려질 때까지 잠깐 기다리고, 그사이 손을 대면 그만둬요
  function scrollBack() {
    if (!y) return; const to = y, end = Date.now() + 4000; let stop = false; y = 0;
    ["touchstart", "wheel", "keydown", "mousedown"].forEach(t => window.addEventListener(t, () => { stop = true; }, { once: true, passive: true }));
    (function step() {
      if (stop) return;
      if (document.documentElement.scrollHeight - window.innerHeight >= to) return window.scrollTo(0, to);
      if (Date.now() < end) setTimeout(step, 100);
    })();
  }
  return { start, resume, scrollBack, touched: f => !!f && touched.has(f) };
})();
