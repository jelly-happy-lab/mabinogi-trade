/*
  [설정 옮기기] 이 기기의 설정과 재고, 즐겨찾기를 링크 하나에 담아 다른 기기에서 불러옵니다.
  - 서버가 없습니다. 내용은 주소의 # 뒤에 들어가고, # 뒤는 어떤 서버에도 전송되지 않습니다.
  - 경매장에서 받은 시세는 어느 기기에서나 새로 받으므로 담지 않습니다. API 키는 이 사이트에 없습니다.
  - 받은 내용은 모르는 항목과 특수문자를 걸러낸 뒤에만 저장합니다.
*/
window.MOVE = (function () {
  const TRADE = "mabi-trade-v1", KEYS = [TRADE, "mabi-auction-favs", "mabi-auction-past", "mabi-auction-goals", "mabi-general", "mabi-gather"];
  const GROUPS = ["top", "go", "load", "bonus", "guaranteePrice", "speed", "prices", "modes", "rates", "sell", "sellAt", "towns", "left", "qty", "hand", "have", "prep"];

  // 숫자, 참거짓, 짧은 글자만 남김. 화면에 그대로 그려도 안전하도록 태그에 쓰는 글자가 있으면 버림
  const okText = t => typeof t === "string" && t.length <= 80 && !/[<>"'`&\\]/.test(t);
  function clean(v, depth) {
    if (v === null || typeof v === "boolean" || (typeof v === "number" && isFinite(v))) return v;
    if (typeof v === "string") return okText(v) ? v : undefined;
    if (depth > 3 || typeof v !== "object") return undefined;
    if (Array.isArray(v)) return v.slice(0, 200).map(x => clean(x, depth + 1)).filter(x => x !== undefined);
    return Object.fromEntries(Object.entries(v).slice(0, 3000).filter(([k]) => okText(k) && k !== "__proto__").map(([k, x]) => [k, clean(x, depth + 1)]).filter(e => e[1] !== undefined));
  }

  function gather(load) {
    const out = {};
    KEYS.forEach(k => { try { const v = JSON.parse(load(k)); if (v) out[k] = v; } catch (e) { /* 없는 것은 담지 않음 */ } });
    const t = out[TRADE];
    if (t) { const auto = t.auto || {}; t.prices = Object.fromEntries(Object.entries(t.prices || {}).filter(([n]) => !(n in auto))); delete t.auto; }
    return out;
  }
  // 받은 내용을 저장할 모양으로. 알아볼 수 없으면 null
  function sort(data) {
    if (!data || typeof data !== "object" || Array.isArray(data)) return null;
    const out = {}, t = clean(data[TRADE], 0), obj = v => v && typeof v === "object" && !Array.isArray(v);
    if (obj(t)) out[TRADE] = Object.fromEntries(GROUPS.filter(g => obj(t[g])).map(g => [g, t[g]]));
    KEYS.slice(1, 3).forEach(k => { const v = clean(data[k], 0); if (Array.isArray(v)) out[k] = v.filter(x => typeof x === "string"); });
    KEYS.slice(3).forEach(k => { const v = clean(data[k], 0); if (obj(v)) out[k] = v; });
    return Object.keys(out).length ? out : null;
  }

  const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
  const toText = b => { let s = ""; b.forEach(x => { s += String.fromCharCode(x); }); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
  const toBytes = t => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
  async function pack(data) { return toText(await pipe(new TextEncoder().encode(JSON.stringify(data)), new CompressionStream("deflate-raw"))); }
  async function unpack(text) {
    const m = String(text).match(/#\/move\/([\w-]+)/) || String(text).trim().match(/^([\w-]{20,})$/);
    if (!m) return null;
    try { return sort(JSON.parse(new TextDecoder().decode(await pipe(toBytes(m[1]), new DecompressionStream("deflate-raw"))))); } catch (e) { return null; }
  }
  return { gather, sort, pack, unpack, KEYS };
})();

(function () {
  if (!document.getElementById("hero") || !document.querySelector("[data-page]")) return; // 물물교역 화면에서만
  const M = MOVE, get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const say = t => { const e = document.getElementById("moveText"); if (e) e.textContent = t; };

  async function send() {
    try {
      const url = location.origin + location.pathname + "#/move/" + await M.pack(M.gather(get));
      await navigator.clipboard.writeText(url);
      say("링크를 복사했어요. 다른 기기로 보내서 열어 주세요.");
    } catch (e) { say("이 브라우저에서는 링크를 만들 수 없어요. 브라우저를 업데이트해 주세요."); }
  }
  function ask(html) {
    const box = document.createElement("dialog");
    box.className = "confirm"; box.innerHTML = html;
    document.body.append(box);
    box.addEventListener("close", () => box.remove());
    box.showModal();
    return box;
  }
  async function receive(text, opened) {
    const got = await M.unpack(text);
    if (!got && opened) return ask(`<h2>링크를 읽을 수 없어요</h2><p>링크가 중간에 잘렸을 수 있어요. 보낸 기기에서 다시 복사해 주세요.</p><form method="dialog" class="buttons"><button class="main">확인</button></form>`);
    if (!got) return say("옮기기 링크가 아니에요. 링크 전체를 붙여 넣어 주세요.");
    const t = got[M.KEYS[0]] || {}, n = Object.values(t.have || {}).filter(v => v > 0).length, f = (got[M.KEYS[1]] || []).length;
    const box = ask(`<h2>설정을 불러올까요?</h2><p>재고 ${n}종, 경매장 즐겨찾기 ${f}개와 교역 설정이 들어 있어요. 이 기기에 있던 설정은 바뀌어요.</p><div class="buttons"><button type="button" class="main" value="yes">불러오기</button><button type="button">취소</button></div>`);
    box.addEventListener("click", e => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.value !== "yes") return box.close();
      try { Object.entries(got).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v))); } catch (x) { box.close(); return say("이 브라우저에는 저장할 수 없어요."); }
      history.replaceState(null, "", location.pathname + "#/goods"); location.reload();
    });
  }
  const first = location.hash, come = h => { if (h.startsWith("#/move/")) receive(h, true); }; // app.js 가 주소를 바꾸기 전에 기억해 둠
  document.addEventListener("DOMContentLoaded", () => come(first));
  window.addEventListener("hashchange", () => come(location.hash));
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-move]");
    if (!b) return;
    if (b.dataset.move === "send") send(); else receive(document.getElementById("moveLink").value);
  });
})();
