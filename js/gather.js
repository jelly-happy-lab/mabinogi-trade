/*
  [채집] 에린 시간에 맞춰 희귀 채집물 19종이 열리고 닫히는 시간을 보여 줍니다. 게임하는 동안 켜 두는 화면입니다.
  - 시간표와 위치는 data.js 의 rare, 게임 시계와의 차이는 clock
  - 부족한 개수는 물물교역에서 적재한 교역품과 보유 수량으로 셈함
  - 저장: mabi-gather { pick 즐겨찾기 (체크한 것. 모아 보고, 소리로도 알려 줌), view 보기 (time 시간순, skill 스킬별, fav 즐겨찾기만), clock 게임 시계와의 차이(에린 분), sound 열릴 때 소리 }
*/
(function () {
  const D = DATA, C = CALC, A = AUCTION, $ = id => document.getElementById(id), KEY = "mabi-gather", TRADE = "mabi-trade-v1";
  const read = k => { try { return JSON.parse(A.load(k)) || {}; } catch (e) { return {}; } }, fmt = n => Math.round(n).toLocaleString("ko-KR");
  let trade = read(TRADE);
  // 채집이 물물교역 화면 안에 있던 때의 설정(trade.gather)도 이어받음
  const kept = A.load(KEY) ? read(KEY) : trade.gather || {}, S = { pick: [], view: kept.only ? "fav" : "time", clock: null, sound: false, ...kept };
  delete S.only; if (!["time", "skill", "fav"].includes(S.view)) S.view = "time";
  S.pick = Array.isArray(S.pick) ? S.pick.filter(n => D.rare.some(r => r.name === n)) : [];
  if (typeof S.clock !== "number") S.clock = null;
  const save = () => A.store(KEY, JSON.stringify(S));

  const icon = d => `<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round"/></svg>`;
  const speaker = on => `<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M3 7.500h3.200L10.500 4v12l-4.300-3.500H3z" fill="currentColor"/><path d="${on ? "M13 7.500c1.400 1.400 1.400 3.600 0 5M15.300 5.200c2.700 2.700 2.700 6.900 0 9.600" : "M13.500 7.800l4.400 4.400M17.900 7.800l-4.400 4.400"}" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round"/></svg>`;
  const shift = () => S.clock === null ? D.clock : S.clock, now = () => C.erinn(Date.now(), shift());
  const timeText = at => { const h = Math.floor(at / 60), m = Math.floor(at % 60); return `${h < 12 ? "오전" : "오후"} ${h % 12 || 12}:${String(m).padStart(2, "0")}`; };
  const minSec = n => { const t = Math.max(0, Math.ceil(n)); return `${Math.floor(t / 60)}분 ${String(t % 60).padStart(2, "0")}초`; };
  // 열려 있는 것은 먼저 닫히는 순서, 닫혀 있는 것은 먼저 열리는 순서
  const list = (at, picked) => D.rare.filter(r => !picked || S.pick.includes(r.name)).map(r => ({ r, ...C.rareAt(r, at) })).sort((a, b) => b.open - a.open || a.wait - b.wait);

  // 물물교역에 적재한 교역품에 부족한 채집물 { 이름: 개수 }
  function shorts() {
    const go = trade.go || {}, qty = trade.qty || {}, L = D.posts.filter(p => go[p.id]).flatMap(p => C.itemsOf(D, p.id)).map(item => ({ item, qty: qty[item.key] || 0 }));
    const M = { prices: trade.prices || {}, modes: trade.modes || {}, rates: trade.rates || {}, supply: (trade.top || {}).supply || "own" };
    return Object.fromEntries(C.prepAll(D, L, M, trade.have || {}).filter(r => r.short > 0).map(r => [r.name, r.short]));
  }

  // ---------- 화면 ----------
  let drawn = "", need = shorts();
  function draw() {
    const at = now(), rows = list(at, S.view === "fav"), box = $("rare"), key = JSON.stringify([rows.map(x => [x.r.name, x.open]), S, need]);
    if (key !== drawn) {
      drawn = key; SCENE.basket(S.pick);
      const el = document.activeElement, back = el && box.contains(el) ? el.dataset.rare : null;
      const row = x => { const r = x.r, parts = r.to < r.from ? [[r.from, 24], [0, r.to]] : [[r.from, r.to]];
        return `<li class="${x.open ? "open" : ""}"><label class="tick"><input type="checkbox" data-rare="${r.name}"${S.pick.includes(r.name) ? " checked" : ""} aria-label="${r.name} 즐겨찾기"><i class="pic">${ICONS.of(r.name)}</i></label>
          <div><b>${r.name}</b>${S.sound && S.pick.includes(r.name) ? `<span class="rings" title="열릴 때 소리로 알려 줘요">${speaker(true)}</span>` : ""}${need[r.name] ? `<em class="need">${fmt(need[r.name])}개 필요</em>` : ""}<small>${r.place}, ${r.skill}</small></div>
          <div class="day"><span>${parts.map(([a, b]) => `<i style="left:${a / 24 * 100}%;width:${(b - a) / 24 * 100}%"></i>`).join("")}<u></u></span><small>${String(r.from).padStart(2, "0")}:00 ~ ${String(r.to).padStart(2, "0")}:00</small></div>
          <div class="left"><b data-wait="${r.name}"></b><small>${x.open ? "남음" : "이후 시작"}</small></div></li>`; };
      const group = (title, l, note) => `<h2>${title}${note ? `<small>${note}</small>` : ""}</h2>${l.length ? `<ol class="rare">${l.map(row).join("")}</ol>` : `<p class="hint">지금은 없어요.</p>`}`;
      const mine = x => S.pick.includes(x.r.name), rest = S.view === "time" ? rows.filter(x => !mine(x)) : rows, none = `<p class="empty">아직 즐겨찾기한 채집물이 없어요. 시간순이나 스킬별에서 채집물을 체크하면 여기에 모여요.</p>`;
      const byTime = l => group("지금 채집 가능", l.filter(x => x.open)) + group("다음 순서", l.filter(x => !x.open));
      box.innerHTML = S.view === "skill"
        // 같은 스킬끼리 붙이고, 그 안에서는 에린 시간 순서
        ? Object.entries(D.rareKinds).map(([kind, skills]) => group(kind, rows.filter(x => skills.includes(x.r.skill)).sort((p, q) => skills.indexOf(p.r.skill) - skills.indexOf(q.r.skill) || p.r.from - q.r.from), skills.join(", "))).join("")
        : S.view === "fav" ? (S.pick.length ? byTime(rows) : none)
        : (S.pick.length ? group("즐겨찾기", rows.filter(mine)) : "") + byTime(rest);
      document.querySelectorAll("[data-view]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.view === S.view)));
      $("sound").checked = S.sound; $("soundState").textContent = S.sound ? "켜짐" : "꺼짐";
      if (back) { const same = box.querySelector(`[data-rare="${back}"]`); if (same) same.focus({ preventScroll: true }); }
    }
    $("erinn").textContent = timeText(at);
    box.style.setProperty("--now", (at / 1440 * 100).toFixed(2) + "%");
    rows.forEach(x => { const e = box.querySelector(`[data-wait="${x.r.name}"]`); if (e) e.textContent = minSec(x.wait); });
    const say = !S.sound ? "" : !S.pick.length ? "아래에서 채집물을 체크해 즐겨찾기에 넣으면 열리는 순간 소리로 알려 줘요." : audio && audio.state === "running" ? `즐겨찾기한 ${S.pick.length}종이 열리는 순간 한 번씩 울려요. 이 페이지를 닫으면 울리지 않아요.` : "브라우저 규칙 때문에 화면을 한 번 눌러야 소리가 나요.";
    if ($("soundMsg").textContent !== say) $("soundMsg").textContent = say;
  }

  // ---------- 소리 ----------
  // 파일 없이 두 음을 이어서 냄. 브라우저는 화면을 한 번 누르기 전에는 소리를 막음
  let audio = null, heard = null; // heard: 바로 전에 확인한 에린 시간. 그사이에 열린 것만 울림
  function wake() {
    const X = window.AudioContext || window.webkitAudioContext;
    if (!X) return null;
    audio = audio || new X();
    return audio.state === "running" ? Promise.resolve() : audio.resume();
  }
  function ring() {
    if (!audio || audio.state !== "running") return;
    [[784, 0], [1175, .16], [784, .62], [1175, .78]].forEach(([hz, at]) => {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
      o.type = "sine"; o.frequency.value = hz;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.28, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + .5);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .52);
    });
  }
  function beat() {
    const at = now(), before = heard;
    heard = at;
    if (S.sound && before !== null && C.rareOpened(D.rare.filter(r => S.pick.includes(r.name)), before, at).length) ring();
    if (!document.hidden) draw();
  }
  function toggleSound() {
    S.sound = !S.sound; heard = null; save(); draw();
    const w = S.sound && wake(); if (w) w.then(draw);
  }
  // 창이 가려지면 보통 타이머는 1분에 한 번으로 느려지므로, 느려지지 않는 별도 시계(Worker)로 1초마다 확인
  try {
    const w = new Worker(URL.createObjectURL(new Blob(["setInterval(() => postMessage(0), 1000)"], { type: "text/javascript" })));
    w.onmessage = beat; w.onerror = () => setInterval(beat, 1000);
  } catch (e) { setInterval(beat, 1000); }

  // ---------- 게임 위에 떠 있는 작은 창 (크롬, 엣지) ----------
  // 창 안의 시계로 움직여서 이 탭이 가려져도 멈추지 않음
  let small = null;
  // 미니 창에 보일 묶음: 즐겨찾기, 지금, 다음 3개. 채집 화면에서 즐겨찾기 보기를 골랐으면 즐겨찾기만
  function smallParts(at) {
    const l = list(at), mine = x => S.pick.includes(x.r.name), rest = l.filter(x => !mine(x)), only = S.view === "fav" && S.pick.length > 0;
    return [["즐겨찾기", l.filter(mine)], ["지금 (남은 시간)", only ? [] : rest.filter(x => x.open)], ["다음 (시작까지)", only ? [] : rest.filter(x => !x.open).slice(0, 3)]].filter(p => p[1].length);
  }
  async function openSmall() {
    if (small) return small.focus();
    // 높이는 지금 보여 줄 만큼. 머리줄 66, 묶음 제목 29, 한 줄 43. 너무 길면 안에서 밀어서 봄
    const parts = smallParts(now()), height = Math.min(620, 66 + parts.reduce((n, p) => n + 29 + 43 * p[1].length, 0));
    try { small = await documentPictureInPicture.requestWindow({ width: 300, height }); } catch (e) { return; }
    const d = small.document, st = d.createElement("style");
    st.textContent = `html{scrollbar-width:none}body{margin:0;padding:12px 14px;font:14px/1.35 Pretendard,"Malgun Gothic",sans-serif;color:#43285f;background:#fff}p{margin:0 0 8px;font-size:13px;color:#75668a}p b{font-size:19px;color:#43285f;margin-left:4px}h1{margin:10px 0 2px;font-size:12px;color:#75668a}ol{margin:0;padding:0;list-style:none}li{display:grid;grid-template-columns:24px 1fr auto;gap:8px;align-items:center;padding:4px 0}svg{width:24px;height:24px;display:block}small{display:block;font-size:12px;color:#75668a}header{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}header p{margin:0}button{display:grid;place-items:center;width:32px;height:32px;padding:0;border:0;border-radius:9px;background:#f3edf8;color:#43285f;cursor:pointer}button svg{width:19px;height:19px}button[aria-pressed=false]{color:#a99db3}li>b{font-variant-numeric:tabular-nums}.open b{color:#d6336c}`;
    d.head.append(st); d.title = "희귀 채집물";
    // 머리줄은 그대로 두고 목록만 1초마다 다시 그림 (누르는 순간 버튼이 바뀌어 눌리지 않는 일을 막음)
    d.body.innerHTML = `<header><p>에린 <b></b></p><button type="button"></button></header><main></main>`;
    const clock = d.querySelector("b"), mute = d.querySelector("button"), body = d.querySelector("main");
    const paint = () => {
      const at = now(), li = x => `<li class="${x.open ? "open" : ""}">${ICONS.of(x.r.name)}<span>${x.r.name}<small>${x.r.place}, ${x.open ? x.r.to + "시까지" : x.r.from + "시부터"}</small></span><b>${minSec(x.wait)}</b></li>`, state = String(S.sound);
      clock.textContent = timeText(at);
      if (mute.getAttribute("aria-pressed") !== state) { mute.innerHTML = speaker(S.sound); mute.setAttribute("aria-pressed", state); mute.title = S.sound ? "알림 소리 끄기" : "알림 소리 켜기"; mute.setAttribute("aria-label", mute.title); }
      body.innerHTML = smallParts(at).map(([title, l]) => `<h1>${title}</h1><ol>${l.map(li).join("")}</ol>`).join("");
    };
    mute.addEventListener("click", () => { toggleSound(); paint(); });
    paint(); small.setInterval(paint, 1000);
    small.addEventListener("pagehide", () => { small = null; });
  }

  // ---------- 누르기 ----------
  document.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    const d = b.dataset;
    if (d.sync) { S.clock = shift() + Number(d.sync); heard = null; draw(); save(); }
    if (d.view) { S.view = d.view; draw(); save(); }
    if (d.act === "ring") { const w = wake(); if (w) w.then(ring); }
    if (d.act === "float") openSmall();
  });
  document.addEventListener("change", e => {
    const el = e.target;
    if (el.id === "sound") toggleSound();
    if (el.dataset.rare) { S.pick = S.pick.filter(n => n !== el.dataset.rare).concat(el.checked ? el.dataset.rare : []); draw(); save(); }
  });
  ["pointerdown", "keydown"].forEach(t => document.addEventListener(t, () => { if (S.sound) wake(); }, true));
  // 다른 창에서 적재나 보유 수량을 바꾸면 부족한 개수를 다시 셈
  window.addEventListener("storage", e => { if (e.key === TRADE) { trade = read(TRADE); need = shorts(); draw(); } });
  window.addEventListener("pageshow", () => { trade = read(TRADE); need = shorts(); draw(); });

  window.QUICK_GO = name => {
    if (S.view === "fav" && !S.pick.includes(name)) { S.view = "time"; save(); }
    draw();
    const el = document.querySelector(`[data-rare="${name}"]`); if (el) el.closest("li").scrollIntoView({ block: "center" });
  };
  document.querySelector('[data-sync="-1"]').innerHTML = icon("M2 6h8"); document.querySelector('[data-sync="1"]').innerHTML = icon("M6 2v8M2 6h8");
  $("float").hidden = !window.documentPictureInPicture;
  new ResizeObserver(() => document.documentElement.style.setProperty("--top", $("strip").offsetHeight + "px")).observe($("strip"));
  SCENE.place("karu"); SCENE.weather((trade.top || {}).weather || "");
  if (!A.load(KEY) && trade.gather) save();
  draw();
  const first = decodeURIComponent(location.hash.slice(2)); if (first) window.QUICK_GO(first);
})();
