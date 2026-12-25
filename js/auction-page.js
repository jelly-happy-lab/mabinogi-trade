/*
  [경매장 페이지] auction.html 의 화면입니다. 깃허브가 모아 둔 자료만 쓰므로 API 키가 필요 없습니다.
  보기 세 가지
  - item 아이템: 이름별 최저가와 매물 수 (market.json)
  - gear 장비 매물: 인챈트, 세공, 개조가 붙은 장비를 옵션별로 (gear.json)
  - dye 염색 색상: 염색 앰플을 색상별로 (dye.json)
  검색 조건은 화면의 입력칸에 그대로 두고, 바뀔 때마다 draw() 로 다시 그립니다.
*/
(function () {
  const A = AUCTION, FAV = "mabi-auction-favs", PAST = "mabi-auction-past";
  const $ = id => document.getElementById(id);
  const fmt = n => Math.round(n).toLocaleString("ko-KR");
  // 밖에서 받은 글자는 화면에 넣기 전에 꼭 거침
  const esc = t => String(t === null || t === undefined ? "" : t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const icon = d => `<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const cross = icon("M2 2l8 8M10 2l-8 8"), up = icon("M6 10.500v-9M2.500 5L6 1.500 9.500 5"), down = icon("M6 1.500v9M2.500 7L6 10.500 9.500 7"), back = icon("M7.500 2L3.500 6l4 4");
  const when = t => new Date(t).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
  const number = id => { const t = $(id).value.replace(/[,\s]/g, ""); return /^\d+$/.test(t) ? Number(t) : null; };
  // 큰 금액을 읽기 쉽게: 175,000,000 -> 1억 7,500만
  const korean = n => n < 1e4 ? "" : [[Math.floor(n / 1e8), "억"], [Math.floor(n % 1e8 / 1e4), "만"]].filter(x => x[0]).map(x => fmt(x[0]) + x[1]).join(" ");
  const small = matchMedia("(max-width: 1000px)"); // 상세 검색과 상세를 아래에서 올라오는 창으로 보여 주는 너비

  const read = k => { try { return JSON.parse(A.load(k) || "[]").filter(f => typeof f === "string"); } catch (e) { return []; } };
  let favs = read(FAV), past = read(PAST);
  // 즐겨찾기마다 원하는 가격 { 이름: 골드 }. 최저가가 그 이하이면 맨 앞에 눈에 띄게 보여 줌
  const GOAL = "mabi-auction-goals";
  let goals = {};
  try { goals = Object.fromEntries(Object.entries(JSON.parse(A.load(GOAL) || "{}")).filter(([, v]) => v > 0)); } catch (e) { goals = {}; }

  // ---------- 상태 ----------
  const FIRST = 30, STEP = 50;
  const data = { item: null, gear: null, dye: null }; // 각각 { updated, rows, missing }
  const TABS = [["item", "아이템"], ["gear", "장비 매물"], ["dye", "염색 색상"]];
  const SORTS = { item: ["n", -1], gear: ["min", 1], dye: ["min", 1] };
  let tab = "item", group = "", sort = SORTS.item, picked = null, more = FIRST, rows = [], ready = false;
  let only = ""; // 아이템 하나를 골라 그 매물만 볼 때의 이름
  let auto = true; // 검색어에 맞춰 보기를 저절로 고를지. 직접 고르면 검색어를 바꿀 때까지 그대로 둠

  $("reforge").innerHTML = [1, 2, 3].map(n => `<div class="pair"><span class="clearable"><input id="r${n}" autocomplete="off" aria-label="세공 ${n} 이름" placeholder="${["최대 공격력", "크리티컬 대미지", "스매시 대미지"][n - 1]}"><button type="button" data-clear tabindex="-1" aria-label="지우기"></button></span><input id="l${n}" inputmode="numeric" autocomplete="off" aria-label="세공 ${n} 레벨 이상" placeholder="레벨"></div>`).join("");
  document.querySelectorAll("[data-clear]").forEach(b => { b.innerHTML = cross; });
  const GEAR_FIELDS = ["pre", "suf", "r1", "l1", "r2", "l2", "r3", "l3", "etc"], FIELDS = ["cat", "top", "tint", "near", ...GEAR_FIELDS];

  // ---------- 찾기 ----------
  const words = t => { const all = A.squash(t), each = t.trim().split(/\s+/).map(A.squash).filter(Boolean); return key => !all || key.includes(all) || (each.length > 1 && each.every(w => key.includes(w))); };
  const inCat = i => { const c = $("cat").value; return c ? i.cat === c : !group || i.group === group; };
  function find(kind) {
    const d = data[kind];
    if (!d) return [];
    const hit = words($("word").value), top = number("top"), cheap = i => top === null || i.min <= top;
    if (kind === "item") return d.rows.filter(i => hit(i.key) && inCat(i) && cheap(i));
    if (kind === "dye") {
      const typed = $("tint").value.trim(), want = A.readColor(typed), near = Number($("near").value);
      if (typed && !want) return [];
      return d.rows.filter(i => hit(i.key) && cheap(i) && (!want || (i.gap = A.colorGap(i.rgb, want)) <= near));
    }
    const pre = A.squash($("pre").value), suf = A.squash($("suf").value), etc = $("etc").value.trim().split(/\s+/).map(A.squash).filter(Boolean);
    const want = [1, 2, 3].map(n => ({ name: A.squash($("r" + n).value), level: number("l" + n) || 0 })).filter(r => r.name || r.level);
    // 옵션 없는 장비(plain)는 아이템 하나를 골라 볼 때만
    const base = only ? i => i.name === only : i => !i.plain && hit(i.key) && inCat(i);
    return d.rows.filter(i => base(i) && cheap(i) && (!pre || i.preKey.includes(pre)) && (!suf || i.sufKey.includes(suf))
      && A.reforged(i.reforge, want) && (!etc.length || i.opts.some(o => { const k = A.squash(o.text); return etc.every(w => k.includes(w)); })));
  }
  function order(list) {
    const [key, way] = sort, q = A.squash($("word").value), want = tab === "dye" && A.readColor($("tint").value);
    const by = key === "name" || key === "cat" ? (a, b) => way * a[key].localeCompare(b[key], "ko") || a.min - b.min : (a, b) => way * (a[key] - b[key]) || a.min - b.min;
    // 이름이 똑같은 아이템을 맨 앞에. 색을 골랐으면 가까운 색부터
    return list.sort((a, b) => (tab === "item" && q ? (b.key === q) - (a.key === q) : 0) || (want ? Math.round(a.gap / 8) - Math.round(b.gap / 8) : 0) || by(a, b));
  }

  // ---------- 그리기 ----------
  function drawCats() {
    const d = data[tab === "gear" ? "gear" : "item"], now = $("cat").value;
    $("groups").hidden = tab === "dye" || !d || !!only;
    if (!d) return;
    const cats = [...new Set(d.rows.map(i => i.cat))], groups = new Set(cats.map(A.groupOf));
    if (group && !groups.has(group)) group = "";
    const html = ["", ...Object.keys(A.GROUPS), "기타"].filter(g => !g || groups.has(g)).map(g => `<button type="button" data-group="${g}" aria-pressed="${g === group}">${g || "전체"}</button>`).join("");
    if ($("groups").innerHTML !== html) $("groups").innerHTML = html;
    $("cat").innerHTML = `<option value="">${group || "전체"}</option>` + cats.filter(c => !group || A.groupOf(c) === group).sort((a, b) => a.localeCompare(b, "ko")).map(c => `<option value="${esc(c)}"${c === now ? " selected" : ""}>${esc(c)}</option>`).join("");
  }
  const head = (key, text, cls) => `<th class="${cls || ""}"${sort[0] === key ? ` aria-sort="${sort[1] > 0 ? "ascending" : "descending"}"` : ""}><button type="button" data-sort="${key}">${text}${sort[0] === key ? (sort[1] > 0 ? up : down) : ""}</button></th>`;
  const stat = i => only ? i.opts.filter(o => ["공격", "마법 공격력", "크리티컬", "밸런스", "방어력", "보호"].includes(o.type)).map(o => `${o.type} ${o.value}`) : []; // 이름이 같은 매물끼리 견줄 때
  const line = i => [...i.reforge.map(r => `${r.name} ${r.level}`), ...i.extra, ...stat(i)].map(t => `<span>${esc(t)}</span>`).join("");
  const title = i => i.pre || i.suf ? `<em>${esc([i.pre, i.suf].filter(Boolean).join(" "))}</em> ${esc(i.name)}` : esc(i.name);
  const row = (i, n) => `<tr data-item="${n}"${i === picked ? ` class="on"` : ""}><td><button type="button" class="pickrow" aria-pressed="${i === picked}">${i.hex ? `<i class="chip large" style="background:${i.hex}"></i>` : ""}${tab === "gear" ? title(i) : esc(i.name)}</button>${tab === "gear" ? `<small class="opts">${i.plain ? "<span>인챈트, 세공 없음</span>" : line(i)}${i.n > 1 && !only ? `<span>매물 ${fmt(i.n)}건</span>` : ""}</small>` : tab === "dye" ? `<small>${i.hex.toUpperCase()}, ${i.rgb.join(", ")}</small>` : ""}</td>
    ${tab === "dye" || only ? "" : `<td class="kind">${esc(i.cat)}</td>`}<td class="num"><b>${fmt(i.min)}</b></td>${tab === "gear" && !only ? "" : `<td class="num cnt">${fmt(i.n)}</td>`}</tr>`;

  function draw() {
    const q = $("word").value.trim(), filled = GEAR_FIELDS.some(f => $(f).value.trim());
    const found = { item: find("item"), gear: find("gear"), dye: find("dye") };
    if (tab !== "dye" && !only) {
      // 인챈트나 세공을 적었거나, 검색어가 인챈트 이름이면 장비 매물을 보여 줌
      if (data.gear && filled && tab === "item") setTab("gear");
      else if (auto && data.gear) { const to = q && !filled && ((!found.item.length && found.gear.length) || data.gear.enchants.has(A.squash(q))) ? "gear" : filled ? "gear" : "item"; if (to !== tab) setTab(to); }
    }
    drawCats();
    rows = order(find(tab));
    if (picked && !rows.includes(picked)) picked = null;
    $("tabs").innerHTML = TABS.filter(([id]) => data[id]).map(([id, t]) => `<button type="button" data-tab="${id}" aria-pressed="${tab === id}">${t} <span>${fmt(id === tab ? rows.length : found[id].length)}</span></button>`).join("");
    document.querySelectorAll("[data-for]").forEach(e => { e.hidden = !e.dataset.for.split(" ").includes(tab); });
    const used = FIELDS.filter(f => f !== "near" && !$(f).closest("[data-for]").hidden && $(f).value.trim()).length;
    $("sideOpen").textContent = used ? `상세 검색 ${used}` : "상세 검색";
    $("sideDone").textContent = `${fmt(rows.length)}건 보기`;
    const item = only && data.item && data.item.rows.find(i => i.name === only), listed = only ? data.gear.rows.filter(i => i.name === only) : [], rest = item ? item.n - listed.reduce((n, i) => n + i.n, 0) : 0;
    $("only").innerHTML = only ? `<button type="button" class="text" data-act="back">${back} 목록으로</button><b>${esc(only)}</b><span>${item ? `매물 ${fmt(item.n)}건, 최저 ${fmt(item.min)}골드` : ""}${rest > 0 && !listed.some(i => i.plain) ? `. ${fmt(rest)}건은 옵션이 없거나 수집 전이에요` : ""}</span>` : "";
    const d = data[tab], bad = tab === "dye" && $("tint").value.trim() && !A.readColor($("tint").value);
    $("searchMsg").textContent = !d ? (ready ? "경매장 시세를 불러오지 못했어요. 잠시 후 새로고침해 주세요." : "경매장 시세를 불러오는 중이에요.")
      : bad ? "색상 코드는 #FF9EBB 또는 255,158,187처럼 입력해 주세요." : `${when(d.updated)} 기준 시세${tab === "gear" && d.missing.length ? `. 수집 전 분류: ${d.missing.join(", ")}` : ""}`;
    $("found").innerHTML = !d || bad ? "" : rows.length ? `<table class="market ${tab}"><thead><tr>${head("name", tab === "gear" ? "장비" : tab === "dye" ? "염색 앰플" : "아이템")}${tab === "dye" || only ? "" : head("cat", "분류", "kind")}${head("min", tab === "gear" ? "가격" : "최저가", "num")}${tab === "gear" && !only ? "" : head("n", "매물", "num cnt")}</tr></thead><tbody>${rows.slice(0, more).map(row).join("")}</tbody></table>${rows.length > more ? `<div class="buttons more"><button type="button" data-act="more">더 보기 (${fmt(rows.length - more)}건)</button></div>` : ""}`
      : `<p>조건에 맞는 매물이 없어요.</p>`;
    drawDetail();
  }

  function drawPast() {
    const chip = (text, attr, extra, cls) => `<span class="fav${attr === "unfav" ? " star" : ""}${cls || ""}"><button type="button" data-word="${esc(text)}">${esc(text)}${extra || ""}</button><button type="button" data-${attr}="${esc(text)}" aria-label="${esc(text)} 삭제">${cross}</button></span>`;
    const now = f => { const i = data.item && data.item.rows.find(x => x.key === A.squash(f)); return i ? i.min : null; }, met = f => goals[f] && now(f) !== null && now(f) <= goals[f];
    const price = f => now(f) === null ? (data.item ? " 매물 없음" : "") : ` <b>${fmt(now(f))}</b>${met(f) ? " 목표가 도달" : goals[f] ? ` / 목표 ${fmt(goals[f])}` : ""}`;
    $("past").innerHTML = (favs.length ? `<span class="hint">즐겨찾기</span>` + favs.slice().sort((a, b) => !!met(b) - !!met(a)).map(f => chip(f, "unfav", price(f), met(f) ? " met" : "")).join("") : "")
      + (past.length ? `<span class="hint">최근 검색</span>` + past.map(w => chip(w, "forget")).join("") + (past.length > 1 ? `<button type="button" class="text" data-act="forgetall">모두 삭제</button>` : "") : "");
  }

  // 같은 아이템 등록가의 중간값과 견줌. 장비는 인챈트와 세공에 따라 값이 제각각이라 보여 주지 않음
  function middle(i) {
    const item = i.hex ? null : i.mid ? i : data.item && data.item.rows.find(x => x.name === i.name);
    if (!item || !item.mid || item.n < 3 || ["무기", "방어구", "장신구"].includes(item.group)) return "";
    const gap = Math.round((i.min / item.mid - 1) * 100);
    return `<p class="hint">등록가 중간값 ${fmt(item.mid)}골드${gap ? `, ${Math.abs(gap)}% ${gap < 0 ? "저렴" : "비쌈"}` : ""}</p>`;
  }

  // 이름과 가격은 위에 그대로 있고 옵션만 스크롤됨
  function drawDetail() {
    const box = $("detail"), i = picked, was = box.dataset.name, was2 = $("trendArea") ? $("trendArea").innerHTML : "";
    box.classList.toggle("open", !!i);
    if (!i) { box.dataset.name = ""; box.innerHTML = rows.length ? `<p class="hint">목록에서 선택하면 자세한 정보가 나와요.</p>` : ""; return; }
    const fav = favs.includes(i.name);
    const sets = new Map();
    (i.opts || []).forEach(o => sets.set(o.type, (sets.get(o.type) || []).concat(o)));
    const all = [...sets], stats = all.filter(([, l]) => l.length === 1 && !l[0].desc && !l[0].sub), rest = all.filter(s => !stats.includes(s)).sort((a, b) => A.rank(a[0]) - A.rank(b[0]));
    const li = (name, value) => `<li>${name ? `<span>${esc(name)}</span>` : ""}<b>${value}</b></li>`;
    const body = i.opts ? rest.map(([type, l]) => `<h3>${esc(type)}</h3><ul>${l.map(o => o.desc ? `<li class="wide"><b>${esc([o.sub, o.value].filter(Boolean).join(" "))}</b>${o.desc.split(",").map(t => `<span>${esc(t.trim())}</span>`).join("")}</li>` : li(o.sub, esc(o.value))).join("")}</ul>`).join("")
        + (stats.length ? `<h3>능력치</h3><ul>${stats.map(([type, l]) => li(type, esc(l[0].value === "true" ? "예" : l[0].value))).join("")}</ul>` : "")
        + (i.tints.length ? `<h3>색상</h3><ul>${i.tints.map((c, n) => li("파트 " + "ABC"[n], `<i class="chip" style="background:${c}"></i>${c.toUpperCase()}`)).join("")}</ul>` : "")
      : i.hex ? "" : data.gear && data.gear.missing.includes(i.cat) ? `<p class="hint">이 분류의 옵션은 다음에 전체 시세를 모을 때 함께 들어와요.</p>` : "";
    box.innerHTML = `<div class="top"><button type="button" class="text tolist" data-act="close">${back} 목록으로</button><div class="head"><h2>${i.opts ? title(i) : esc(i.name)}</h2><button type="button" class="text" data-act="close" aria-label="상세 닫기">${cross}</button></div>
        <p class="price">${fmt(i.min)}골드 <small>${korean(i.min)}</small></p>${middle(i)}
        <p class="hint">${i.hex ? `<i class="chip" style="background:${i.hex}"></i>${i.hex.toUpperCase()}, ${i.rgb.join(", ")}<br>` : ""}${esc(i.cat)}${i.opts && i.n === 1 ? "" : `, ${i.opts ? "옵션이 같은 " : ""}매물 ${fmt(i.n)}건`}${i.count > i.n ? `, 총 ${fmt(i.count)}개` : ""}</p></div>
      <div class="body">${body}<div id="trendArea">${box.dataset.name === i.name ? was2 : ""}</div><div class="buttons more"><button type="button" ${fav ? "data-unfav" : "data-fav"}="${esc(i.name)}">${fav ? "즐겨찾기 삭제" : "즐겨찾기 추가"}</button></div>${fav ? `<label class="field goal">목표 가격 (이하이면 표시)<span class="clearable"><input data-goal="${esc(i.name)}" inputmode="numeric" autocomplete="off" placeholder=" " value="${goals[i.name] ? fmt(goals[i.name]) : ""}"><button type="button" data-clear tabindex="-1" aria-label="지우기">${cross}</button></span></label>` : ""}</div>`;
    box.dataset.name = i.name;
    if (was !== i.name) box.querySelector(".body").scrollTop = 0;
    // 장비는 옵션마다, 염색약은 색마다 값이 달라서 추이를 보여 주지 않음
    if (!i.opts && !i.hex) A.trendOf(i.name).then(l => {
      if (picked !== i) return;
      const t = CALC.trend(l), gap = t && t.gap !== null && Math.abs(t.gap) >= 5 ? `평소보다 ${Math.abs(t.gap)}% ${t.gap < 0 ? "저렴" : "비쌈"}` : "";
      $("trendArea").innerHTML = A.chartBox(l, gap);
    });
  }

  // ---------- 자료 받기 ----------
  function readItems(m) {
    return { updated: m.cats.map(c => c.t).sort()[m.cats.length >> 1], missing: [], rows: m.items.map(([name, c, min, n, count, mid]) => ({ mid: mid || null, name, key: A.squash(name), cat: m.cats[c].name, group: A.groupOf(m.cats[c].name), min, n, count })) };
  }
  async function load() {
    // 지난번에 받은 자료를 먼저 보여 주고, 새 자료가 다르면 바꿈
    const put = (kind, stamp, make) => { if (data[kind] && data[kind].stamp === stamp) return; picked = null; data[kind] = { ...make(), stamp }; drawPast(); draw(); };
    const items = m => put("item", m.updated, () => readItems(m)), gears = g => put("gear", g.cats.map(c => c.t).join(), () => A.readGear(g));
    const [m, g, d] = await Promise.all([A.market(items).then(m => { if (m) items(m); return m; }), A.gear(gears), A.dye()]);
    ready = true;
    if (g && g.rows.length) gears(g);
    if (d && d.rows.length) put("dye", d.t, () => ({ updated: d.t, missing: [], rows: d.rows.map(([n, hex, min, count]) => ({ name: d.names[n], key: A.squash(d.names[n]), cat: "염색 앰플", hex: "#" + hex, rgb: A.readColor(hex), min, n: count })) }));
    if (!m) draw();
  }

  // ---------- 움직이기 ----------
  function setTab(to) { if (tab === to) return; tab = to; sort = SORTS[to]; more = FIRST; picked = null; }
  const snap = () => ({ tab, group, auto, only, word: $("word").value, f: Object.fromEntries(FIELDS.map(f => [f, $(f).value])) });
  // 뒤로 가기: 화면을 크게 바꾸기 전의 검색 조건을 남겨 두고, 뒤로 가면 그대로 되돌림
  history.scrollRestoration = "manual";
  const keepBack = () => { history.replaceState({ ...snap(), y: scrollY }, ""); history.pushState(snap(), ""); };
  window.addEventListener("popstate", e => {
    const s = e.state;
    if (!s) return;
    picked = null; tab = s.tab; group = s.group; auto = s.auto; only = s.only || ""; sort = SORTS[tab]; more = FIRST; $("side").classList.remove("open");
    $("word").value = s.word; drawCats(); FIELDS.forEach(f => { $(f).value = s.f[f]; }); draw();
    if (s.y !== undefined) scrollTo(0, s.y);
  });
  // 목록을 새로 볼 때는 위에 붙은 줄 바로 아래에서 시작
  const toTop = () => { const y = $("hero").offsetHeight; if (scrollY > y) scrollTo(0, y); };
  function remember() {
    const w = $("word").value.trim();
    if (w.length < 2) return;
    past = [w, ...past.filter(x => x !== w)].slice(0, 8);
    A.store(PAST, JSON.stringify(past)); drawPast();
  }
  const hasGear = name => !!data.gear && data.gear.rows.some(g => g.name === name);
  // 아이템 하나의 매물을 가운데 목록에 펼침
  function openItem(name) {
    keepBack(); only = name; setTab("gear"); clear(GEAR_FIELDS); clear(["top"]); draw(); toTop();
    if (!small.matches && rows.length) { picked = rows[0]; draw(); }
  }
  // 이름으로 바로 감: 장비면 그 매물 목록, 아니면 검색 결과
  function goWord(w) {
    const same = data.item && data.item.rows.find(r => r.key === A.squash(w));
    if (same && hasGear(same.name)) return openItem(same.name);
    keepBack(); only = ""; clear(FIELDS); group = ""; auto = true; setTab("item"); $("word").value = w; more = FIRST; draw(); toTop();
    if (same && tab === "item" && !small.matches) { picked = same; draw(); }
  }
  window.QUICK_GO = w => { if (w) goWord(w); };
  function pick(i) {
    remember();
    if (tab === "item" && hasGear(i.name)) return openItem(i.name);
    if (small.matches && !picked) keepBack(); // 휴대폰에서는 뒤로 가기로 상세를 닫음
    picked = i;
    document.querySelectorAll("[data-item]").forEach(r => { const on = rows[r.dataset.item] === i; r.classList.toggle("on", on); r.querySelector("button").setAttribute("aria-pressed", on); });
    drawDetail();
  }
  const clear = list => list.forEach(f => { $(f).value = f === "near" ? "40" : ""; });

  document.addEventListener("submit", e => { e.preventDefault(); remember(); $("word").blur(); toTop(); });
  document.addEventListener("click", e => {
    const item = e.target.closest("[data-item]");
    if (item) return pick(rows[item.dataset.item]);
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if ("clear" in d) { const i = b.parentNode.querySelector("input"); i.value = ""; i.dispatchEvent(new Event("input", { bubbles: true })); i.focus({ preventScroll: true }); return; }
    if (d.act === "back") return history.back();
    if (d.tab) { keepBack(); only = ""; setTab(d.tab); if (d.tab === "item") clear(GEAR_FIELDS); auto = false; draw(); toTop(); }
    if ("group" in d) { group = d.group; $("cat").value = ""; more = FIRST; draw(); toTop(); }
    if (d.sort) { sort = [d.sort, sort[0] === d.sort ? -sort[1] : d.sort === "n" ? -1 : 1]; more = FIRST; draw(); toTop(); }
    if (d.word) goWord(d.word);
    if (d.side) { $("side").classList.toggle("open", d.side === "open"); if (d.side === "close") toTop(); }
    if (d.fav) favs.push(d.fav);
    if (d.unfav) { favs = favs.filter(f => f !== d.unfav); delete goals[d.unfav]; A.store(GOAL, JSON.stringify(goals)); }
    if (d.fav || d.unfav) { A.store(FAV, JSON.stringify(favs)); drawPast(); drawDetail(); }
    if (d.forget) past = past.filter(w => w !== d.forget);
    if (d.act === "forgetall") past = [];
    if (d.forget || d.act === "forgetall") { A.store(PAST, JSON.stringify(past)); drawPast(); }
    if (d.act === "more") { more += STEP; draw(); }
    if (d.act === "reset") { only = ""; clear(FIELDS); group = ""; auto = true; draw(); }
    if (d.act === "close") { if (small.matches && history.state) history.back(); else { picked = null; draw(); } }
  });
  // 입력하면 바로 목록이 걸러짐. 한글을 조합하는 중에도 따라감
  document.addEventListener("input", e => {
    if (e.target.dataset.goal) {
      const v = Number(e.target.value.replace(/[^\d]/g, ""));
      if (v) goals[e.target.dataset.goal] = v; else delete goals[e.target.dataset.goal];
      A.store(GOAL, JSON.stringify(goals));
      return drawPast();
    }
    if (e.target.id === "tintPick") $("tint").value = e.target.value.toUpperCase();
    if (e.target.id === "tint") { const c = A.readColor(e.target.value); if (c) $("tintPick").value = A.hexOf(c); }
    if (e.target.id === "word") { auto = tab !== "dye"; only = ""; } // 새로 검색하면 고른 아이템에서 나옴
    more = FIRST; draw();
    if (e.target.id === "word") toTop();
  });
  document.addEventListener("change", e => { const v = e.target.dataset.goal && goals[e.target.dataset.goal]; if (v) e.target.value = fmt(v); });
  document.addEventListener("keydown", e => {
    if (e.key === "Tab" || e.key.startsWith("Arrow")) document.body.classList.add("keys");
    if (e.key === "Escape") { $("side").classList.remove("open"); if (picked) { picked = null; draw(); } }
  });
  document.addEventListener("pointerdown", () => document.body.classList.remove("keys"));
  new ResizeObserver(() => document.documentElement.style.setProperty("--top", $("strip").offsetHeight + "px")).observe($("strip"));

  SCENE.haul("auction"); SCENE.place("pera");
  // 물물교역 페이지에서 고른 날씨를 따라감
  let sky = "";
  try { sky = JSON.parse(A.load("mabi-trade-v1")).top.weather || ""; } catch (e) { sky = ""; }
  SCENE.weather(sky);
  const first = decodeURIComponent(location.hash.slice(2)); // 빠른 검색에서 넘어온 아이템
  drawPast(); draw(); load().then(() => { if (first) goWord(first); });
})();
