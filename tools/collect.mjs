// 깃허브가 정해진 시각에 실행합니다. 키는 깃허브 Secrets 의 NEXON_API_KEY 에서만 읽고 화면이나 파일에 남기지 않습니다.
import fs from "node:fs";
import vm from "node:vm";

const key = (process.env.NEXON_API_KEY || "").trim(), dir = process.argv[2];
if (!key) { console.log("NEXON_API_KEY 가 없어서 시세를 받지 않았습니다."); process.exit(0); }

globalThis.window = globalThis;
for (const f of ["../js/data.js", "../js/calc.js", "../js/auction.js", "./collect-core.js"]) vm.runInThisContext(fs.readFileSync(new URL(f, import.meta.url), "utf8"));

const read = name => { try { return JSON.parse(fs.readFileSync(`${dir}/${name}`, "utf8")); } catch { return null; } };
const write = (name, v) => fs.writeFileSync(`${dir}/${name}`, JSON.stringify(v));
const old = read("prices.json") || {}, market = read("market.json"), gear = read("gear.json"), dye = read("dye.json"), now = Date.now();

let last = 0;
async function list(query, cursor) {
  // 1초에 5번을 넘지 않게 간격을 둠
  const gap = last + 260 - Date.now();
  if (gap > 0) await new Promise(r => setTimeout(r, gap));
  last = Date.now();
  let res, body;
  try {
    res = await fetch("https://open.api.nexon.com/mabinogi/v1/auction/list?" + new URLSearchParams(cursor ? { ...query, cursor } : query), { headers: { "x-nxopen-api-key": key }, signal: AbortSignal.timeout(20000) });
    body = await res.json();
  } catch { throw Object.assign(new Error("연결 실패"), { code: "NETWORK" }); }
  if (!res.ok) throw Object.assign(new Error("조회 실패"), { code: body?.error?.name || "HTTP" + res.status });
  return { items: body.auction_item || [], next: body.next_cursor || null };
}

// 전체를 받을 시각이거나 아직 목록이 없으면 전체, 아니면 재료만. 횟수가 모자라면 재료만 받음
const all = (process.env.MODE === "all" || !market) && COLLECT.canScan(old, market, now), job = { D: DATA, C: CALC, old, now, list };
// 장비 옵션이 아직 없으면 전체를 받기 전에 쪽이 적은 장비 분류만 먼저 받음. 염색 색상은 전체를 받을 때 함께 모음
const only = !all && !gear && COLLECT.room(old, now) >= 60 ? COLLECT.EQUIP_SMALL : null;
let prices;
if (all || only) {
  const r = await COLLECT.scan({ ...job, market, gear, dye, only });
  prices = r.prices; write("market.json", r.market); write("gear.json", r.gear);
  if (r.dye.t) write("dye.json", r.dye);
  console.log(`염색 색상 ${r.dye.rows.length}줄`);
  console.log(`장비 옵션 ${r.gear.rows.length}줄`);
  console.log(`경매장 전체: 아이템 ${r.market.items.length}종, 이번에 받은 분류 ${r.market.cats.filter(c => c.t === now).length}개`);
} else prices = await COLLECT.run(job);
const { stop, ...save } = prices, rec = Object.values(save.items);
write("prices.json", save);
write("history.json", COLLECT.history(read("history.json"), [old.items, save.items], now));
// 받기 전의 목록(market)과 받은 뒤의 목록을 차례로 더함. 재료만 받은 때는 지난 목록이 한 번 더 들어갈 뿐 값은 같음
const need = COLLECT.names(DATA, CALC).need, trend = COLLECT.marketHistory(read("trend.json"), market, need, now);
write("trend.json", COLLECT.marketHistory(trend, read("market.json"), need, now));
console.log(`시세 추이 ${Object.keys(trend.items).length}종`);
console.log(`재료 시세 ${rec.filter(r => r.p !== null).length}종, 매물 없음 ${rec.filter(r => r.p === null).length}종, 최근 24시간 조회 ${save.calls.reduce((s, c) => s + c.n, 0)}번${stop ? ", 멈춘 이유 " + stop : ""}`);
// 키가 틀렸을 때는 실패로 표시해서 알 수 있게 함
if (["OPENAPI00002", "OPENAPI00005"].includes(stop)) process.exit(1);
