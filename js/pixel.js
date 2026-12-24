/*
  [그림] 알파카와 풍경, 수레 위의 짐칸을 그립니다.
  도트 그림은 글자 하나가 점 하나이고, 점(.)은 투명입니다. 색은 COLORS 에서 바꿉니다.
*/
window.PIXEL = (function () {
  const COLORS = {
    k: "#1d2027", w: "#fff8ec", c: "#e6d3bd", p: "#f0a6a6", r: "#c93a55", s: "#ffffff", d: "#cfe0ee",
    B: "#8f5a35", t: "#2f8a5f", T: "#226b49", o: "#ee8a3c"
  };
  const alpaca = [
    "..........kk.k..",
    ".........kwwkwk.",
    "........kwwwwwwk",
    "........kwwwwkwk",
    "........kwwwwwpk",
    "........kwwwwwk.",
    "........krrrrk..",
    ".kkkkkkkkwwwk...",
    "kwwwwwwwwwwwk...",
    "kwwwwwwwwwwwk...",
    "kwwwwwwwwwwck...",
    "kcwwwwwwwwwck...",
    ".kccccccccck....",
    ".kwkwk.kwkwk....",
    ".kwkwk.kwkwk....",
    ".kkkkk.kkkkk...."];
  const snowman = [
    "...kkkkk...",
    "...krrrk...",
    "..kkkkkkk..",
    "..ksssssk..",
    "..kskskskk.",
    "..kssoook..",
    "..ksssssk..",
    "..krrrrrk..",
    ".ksssrsssk.",
    "ksssskssssk",
    "ksssssssssk",
    "ksssskssssk",
    "kdsssssssdk",
    ".kdddddddk.",
    "..kkkkkkk.."];
  // s(눈)는 눈이 꺼져 있으면 잎 색으로 그림
  const tree = [
    "......k......",
    ".....ksk.....",
    "....ksssk....",
    "...kstttsk...",
    "...kttttTk...",
    "..kkstttskk..",
    "..kstttttsk..",
    ".ksttttttTsk.",
    ".kkkstttskkk.",
    ".ksttttttTsk.",
    "ksttttttttTsk",
    "kttttttttttTk",
    "kkkkkkkkkkkkk",
    ".....kBk.....",
    ".....kBk.....",
    ".....kkk....."];

  function svg(rows, size, colors) {
    let out = "";
    rows.forEach((row, y) => {
      // 같은 색이 이어지면 한 번에 그림
      for (let x = 0; x < row.length;) {
        let n = 1;
        while (row[x + n] === row[x]) n++;
        if (row[x] !== ".") out += `<rect x="${x}" y="${y}" width="${n}" height="1" fill="${colors[row[x]]}"/>`;
        x += n;
      }
    });
    const w = rows[0].length, h = rows.length;
    return `<svg viewBox="0 0 ${w} ${h}" width="${w * size}" height="${h * size}" shape-rendering="crispEdges" aria-hidden="true">${out}</svg>`;
  }
  const put = (id, html) => { document.getElementById(id).innerHTML = html; };

  // 눈이 오면 눈밭과 눈사람, 그치면 풀밭
  function weather(snowing) {
    document.body.classList.toggle("winter", snowing);
    put("scenery", `<div style="display:flex;align-items:flex-end;gap:4px">${svg(tree, 5, snowing ? COLORS : { ...COLORS, s: COLORS.t })}${snowing ? svg(snowman, 4, COLORS) : ""}</div>`);
    put("snow", snowing ? Array.from({ length: 34 }, (_, i) => {
      const time = 9 + i % 6;
      return `<i style="left:${(i * 37 + 5) % 100}%;--rest:${(i * 53) % 90}%;animation-duration:${time}s;animation-delay:-${(i * 2.3) % time}s"></i>`;
    }).join("") : "");
  }

  // boxes = [{ tier, count }] 한 칸에 하나씩. slots = 최대 칸 수
  function cargo(boxes, slots) {
    const total = Math.min(60, Math.max(slots, boxes.length));
    const rows = total > 16 ? Math.ceil(total / 8) : 2, cols = Math.ceil(total / rows);
    const cells = Array.from({ length: total }, (_, i) => boxes[i]
      ? `<div class="crate t${boxes[i].tier}${i >= slots ? " over" : ""}">T${boxes[i].tier}<small>${boxes[i].count}개</small></div>`
      : `<div class="crate empty"></div>`);
    // 아랫줄부터 채워서 위에 빈칸이 남게 함
    const lines = [];
    for (let i = 0; i < total; i += cols) lines.unshift(cells.slice(i, i + cols).concat(Array(Math.max(0, i + cols - total)).fill("<div></div>")).join(""));
    const el = document.getElementById("crates");
    el.style.gridTemplateColumns = `repeat(${cols}, var(--box))`;
    el.innerHTML = lines.join("");
  }

  put("alpaca", svg(alpaca, 7, COLORS));
  return { cargo, weather };
})();
