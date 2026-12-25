/*
  [빠른 검색] 네 페이지에서 같이 씁니다. "/" 또는 Ctrl+K 로 열고, 화면, 교역소, 교역품, 재료, 경매장 아이템을 한 번에 찾습니다.
  단축키: / 빠른 검색, 1 물물교역, 2 한정품, 3 희귀 채집, 4 경매장 (입력칸에 글자를 넣는 중에는 듣지 않음)
  고른 곳은 주소로 옮겨 감: index.html#/화면, #/goods/post/교역소, #/prep/mat/재료, auction.html#/아이템, general.html#/교역품, gather.html#/채집물
  같은 페이지 안에서는 그 페이지가 등록한 window.QUICK_GO(주소) 가 처리함
*/
(function () {
  const D = DATA, C = CALC, A = AUCTION, here = (location.pathname.match(/(auction|general|gather)\.html/) || ["index.html"])[0];
  const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), fmt = n => Math.round(n).toLocaleString("ko-KR");
  const glass = `<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><circle cx="7" cy="7" r="4.500" fill="none" stroke="currentColor" stroke-width="1.700"/><path d="M10.500 10.500L14 14" stroke="currentColor" stroke-width="1.700" stroke-linecap="round"/></svg>`;

  // 우리 쪽에서 찾을 것. { kind, name, note, icon, to }
  const list = [["goods", "교역품"], ["prep", "재료 준비"], ["mats", "재료 시세"], ["sell", "목적지 비교"], ["load", "세부 설정"]].map(([id, name]) => ({ kind: "화면", name, note: "물물교역", icon: "", to: "index.html#/" + id }));
  list.push({ kind: "화면", name: "한정품", note: "교역", icon: "", to: "general.html" }, { kind: "화면", name: "희귀 채집물", note: "", icon: "", to: "gather.html" }, { kind: "화면", name: "경매장", note: "", icon: "", to: "auction.html" });
  D.rare.forEach(r => list.push({ kind: "희귀 채집", name: r.name, note: r.place, icon: ICONS.of(r.name), to: "gather.html#/" + encodeURIComponent(r.name) }));
  [...D.goods, ...D.party].forEach(g => list.push({ kind: g.party ? "상단교역" : g.limited ? "한정품" : "교역품", name: g.name, note: g.from, icon: "", to: "general.html#/" + encodeURIComponent(g.name) }));
  D.posts.forEach(p => {
    list.push({ kind: "교역소", name: p.name, note: "", icon: ICONS.post(p.id), to: "index.html#/goods/post/" + p.id });
    C.itemsOf(D, p.id).forEach(i => list.push({ kind: "교역품", name: i.name, note: `${p.name} T${i.tier}`, icon: ICONS.of(i.name), to: "index.html#/goods/post/" + p.id }));
  });
  const need = C.needs(D, D.posts.flatMap(p => C.itemsOf(D, p.id)).map(item => ({ item, qty: 1 })));
  Object.keys(need).forEach(n => list.push({ kind: "재료", name: n, note: (D.recipes[n] || {}).skill || "", icon: ICONS.of(n), to: "index.html#/prep/mat/" + encodeURIComponent(n) }));
  list.forEach(i => { i.key = A.squash(i.name); });
  let market = null, asked = false; // 경매장 아이템은 처음 열 때 한 번 받음

  const box = document.createElement("dialog");
  box.id = "quick"; box.setAttribute("aria-label", "빠른 검색");
  box.innerHTML = `<div class="ask">${glass}<input id="quickWord" autocomplete="off" enterkeyhint="go" placeholder="재료, 교역품, 경매장 아이템" aria-label="빠른 검색"></div><div id="quickList"></div><p class="keys"><kbd>/</kbd> 빠른 검색 <kbd>1</kbd> 물물교역 <kbd>2</kbd> 한정품 <kbd>3</kbd> 희귀 채집 <kbd>4</kbd> 경매장 <kbd>Esc</kbd> 닫기</p>`;
  document.body.append(box);
  const input = box.querySelector("input"), out = box.querySelector("#quickList");
  let hits = [], at = 0;

  function find() {
    const q = A.squash(input.value), near = l => l.filter(i => i.key.includes(q)).sort((a, b) => b.key.startsWith(q) - a.key.startsWith(q) || a.key.length - b.key.length);
    hits = q ? [...near(list).slice(0, 7), ...near(market || []).slice(0, 6)] : list.filter(i => i.kind === "화면" || i.kind === "교역소");
    at = 0; draw();
  }
  function draw() {
    out.innerHTML = hits.length ? hits.map((i, n) => `<button type="button" data-n="${n}" class="${n === at ? "on" : ""}" tabindex="-1"><i>${i.icon}</i><span>${esc(i.name)}</span><small>${esc(i.note)}</small><em>${i.kind}</em></button>`).join("") : `<p class="hint">검색 결과가 없어요.</p>`;
  }
  function move(by) {
    if (!hits.length) return;
    at = (at + by + hits.length) % hits.length; draw();
    out.children[at].scrollIntoView({ block: "nearest" });
  }
  function go(to) {
    box.close();
    const [page, hash] = to.split("#");
    if (page === here && window.QUICK_GO) return window.QUICK_GO(decodeURIComponent(hash || "").replace(/^\//, ""));
    location.href = to;
  }
  async function open() {
    if (box.open) return;
    box.showModal(); input.value = ""; find(); input.focus();
    if (asked) return;
    asked = true;
    const put = m => { market = m.items.map(([name, c, min]) => ({ kind: "경매장", name, note: fmt(min) + "골드", icon: ICONS.of(name), to: "auction.html#/" + encodeURIComponent(name), key: A.squash(name) })); if (box.open && input.value) find(); };
    const m = await A.market(put);
    if (m) put(m); else if (!market) asked = false;
  }

  input.addEventListener("input", find);
  box.addEventListener("keydown", e => {
    if (e.isComposing) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); move(e.key === "ArrowDown" ? 1 : -1); }
    if (e.key === "Enter") { e.preventDefault(); if (hits[at]) go(hits[at].to); }
    e.stopPropagation();
  });
  // 바깥을 누르면 닫힘. 다른 화면의 누르기 처리와 섞이지 않게 여기서 끝냄
  box.addEventListener("click", e => {
    e.stopPropagation();
    if (e.target === box) return box.close();
    const b = e.target.closest("[data-n]");
    if (b) go(hits[b.dataset.n].to);
  });
  document.addEventListener("keydown", e => {
    const typing = e.target.closest && e.target.closest("input, select, textarea");
    if ((e.ctrlKey || e.metaKey) && e.code === "KeyK") { e.preventDefault(); return open(); }
    if (typing || e.ctrlKey || e.metaKey || e.altKey || box.open) return;
    if (e.code === "Slash") { e.preventDefault(); open(); }
    if (e.code === "Digit1" && here !== "index.html") location.href = "index.html";
    if (e.code === "Digit2" && here !== "general.html") location.href = "general.html";
    if (e.code === "Digit3" && here !== "gather.html") location.href = "gather.html";
    if (e.code === "Digit4" && here !== "auction.html") location.href = "auction.html";
  });
  const btn = document.createElement("button");
  btn.type = "button"; btn.id = "quickOpen"; btn.innerHTML = `${glass}<span>빠른 검색</span><kbd>/</kbd>`; btn.setAttribute("aria-label", "빠른 검색");
  btn.addEventListener("click", e => { e.stopPropagation(); open(); });
  document.querySelector(".bar").append(btn);
})();
