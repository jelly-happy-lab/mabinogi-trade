/*
  [재료 그림] 알파카와 같은 그림체로 직접 그린 재료 아이콘입니다.
  게임 아이템을 알아볼 수 있게 모양과 색의 특징만 참고하고, 게임 그림을 복사하거나 따라 뜨지 않습니다.
  ICONS.of(이름) 이 그림을 돌려주고, 아직 없는 재료는 빈 글자를 돌려줍니다.
  모양 하나를 색만 바꿔 여러 재료에 씁니다. 색은 [바탕, 그늘, 밝은 곳] 순서입니다.
*/
window.ICONS = (function () {
  const svg = body => `<svg viewBox="0 0 40 40" aria-hidden="true">${body}</svg>`;

  const draw = {
    // 장작: 비스듬히 세운 한 개비
    log: ([a, b, c]) => svg(`<g transform="translate(20 20) scale(1.220 1.080) rotate(14) translate(-20 -20.500)"><rect x="14" y="5" width="12" height="31" rx="4.500" fill="${a}"/><path d="M21.500 7h.5a4 4 0 0 1 4 4v20.500a4.500 4.500 0 0 1-4.500 4.500z" fill="${b}"/><path d="M17 14v7M17.500 25v5M21 12v5M20.700 21.500v8" stroke="${b}" stroke-width="1.500" stroke-linecap="round"/><ellipse cx="20" cy="7.500" rx="6" ry="3.500" fill="${c}"/><ellipse cx="20" cy="7.500" rx="2.800" ry="1.500" fill="none" stroke="${b}" stroke-width="1.200"/></g>`),
    // 실크: 말려 있다가 펼쳐진 천
    silk: ([a, b, c]) => svg(`<path d="M4 12c5-3 9 0 15-2l12 21c-6 2-10 0-15 2z" fill="${a}"/><path d="M9 12.500l11.500 19M14 12l11.500 19" stroke="${c}" stroke-width="2" stroke-linecap="round" opacity=".8"/><path d="M19.500 7.500c3-2.500 6.500-1.500 8 1l8.500 17.500-7.500 6z" fill="${b}"/><path d="M23.500 9.500l9.500 18" stroke="${c}" stroke-width="2.200" stroke-linecap="round" opacity=".75"/><circle cx="31.500" cy="28.800" r="4.800" fill="${c}"/><path d="M31.500 28.800m-2.200 0a2.200 2.200 0 1 1 2.200 2.200" fill="none" stroke="${b}" stroke-width="1.400" stroke-linecap="round"/>`),
    // 옷감: 네모나게 개어 쌓은 천
    cloth: ([a, b, c]) => svg([25, 19.500, 14].map((y, i) => `<path d="M4.500 ${y}v3.500c0 1 .6 1.700 1.500 2.100l12.500 6c1 .5 2 .5 3 0l12.500-6c.9-.4 1.500-1.100 1.500-2.100V${y}z" fill="${b}"/><path d="M18.500 ${y - 7.500}c1-.5 2-.5 3 0l12.500 6c2 1 2 2.500 0 3.400l-12.500 6c-1 .5-2 .5-3 0L6 ${y + 1.900}c-2-.9-2-2.400 0-3.400z" fill="${i === 2 ? c : a}"/>`).join("") + `<path d="M13 13.500l7-3.300" stroke="#fff" stroke-width="1.800" stroke-linecap="round" opacity=".8"/>`),
    // 가죽끈: 가운데를 묶은 8자 타래
    strap: ([a, b, c]) => svg(`<g transform="rotate(38 20 20)" fill="none" stroke-linecap="round"><g stroke="${b}" stroke-width="7.500"><ellipse cx="20" cy="10.500" rx="5.500" ry="6.800"/><ellipse cx="20" cy="29.500" rx="5.500" ry="6.800"/></g><g stroke="${a}" stroke-width="4.600"><ellipse cx="20" cy="10.500" rx="5.500" ry="6.800"/><ellipse cx="20" cy="29.500" rx="5.500" ry="6.800"/></g><path d="M14.500 10.500a5.500 6.800 0 0 1 3-6M14.500 29.500a5.500 6.800 0 0 1 3-6" stroke="${c}" stroke-width="1.500"/><path d="M14.500 20h11" stroke="${b}" stroke-width="6.500"/><path d="M15 19h10" stroke="${c}" stroke-width="1.500"/></g>`),
    // 500 포션: 어깨가 넓은 네모 유리병과 은색 테
    potion: ([a, b, c]) => svg(`<rect x="13.500" y="3" width="13" height="4.500" rx="2.200" fill="#dfe3f0"/><rect x="16.500" y="6.500" width="7" height="4" fill="#c5cbe0"/><path d="M12 10h16l5.500 4.500V33a4 4 0 0 1-4 4h-19a4 4 0 0 1-4-4V14.500z" fill="#dfe3f0"/><path d="M13.500 11.500h13l2.500 2.200H11z" fill="${a}"/><rect x="9" y="17" width="22" height="14" rx="2" fill="${a}"/><path d="M22 17h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-7z" fill="${b}"/><path d="M12.800 20v7.500" stroke="${c}" stroke-width="2.600" stroke-linecap="round"/><path d="M9 34h22" stroke="#b9c0d8" stroke-width="1.600" stroke-linecap="round" stroke-dasharray="1.600 3"/>`),
    // 마리오네트 포션: 둥근 유리병에 반창고 라벨
    jar: ([a, b, c]) => svg(`<rect x="11" y="4" width="18" height="7" rx="3.200" fill="#77738a"/><rect x="9.500" y="8" width="21" height="4" rx="2" fill="#928da6"/><path d="M10.500 12h19c3 2 4.500 4 4.500 7.500V31a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6V19.500C6 16 7.500 14 10.500 12z" fill="${a}"/><path d="M26 12h3.500c3 2 4.500 4 4.500 7.500V31a6 6 0 0 1-6 6h-4c3-5 4-17 2-25z" fill="${b}"/><path d="M20 16.500h7" stroke="${c}" stroke-width="2.600" stroke-linecap="round"/><g transform="rotate(52 13 26)"><rect x="4" y="21.500" width="19" height="9" rx="2.500" fill="#fff"/><path d="M13.500 23.300v5.400M10.800 26h5.400" stroke="#f0a254" stroke-width="2" stroke-linecap="round"/></g>`),
    // 금속판: 빛이 비스듬히 비치는 네모판
    plate: ([a, b, c]) => svg(`<rect x="3.500" y="9.500" width="33" height="23" rx="3" fill="${b}"/><rect x="3.500" y="8" width="33" height="22.500" rx="3" fill="${a}"/><path d="M15 8h8L10.500 30.500h-7V28z" fill="${c}" opacity=".85"/><path d="M26.500 8h2.800L17 30.500h-2.800z" fill="${c}" opacity=".6"/><path d="M36.500 18v9.500a3 3 0 0 1-3 3h-4z" fill="${b}" opacity=".45"/>`),
    // 허브 가루: 소복한 가루 더미
    mound: ([a, b, c]) => svg(`<ellipse cx="20" cy="31.500" rx="17" ry="4" fill="${b}"/><path d="M20 6c3 0 4 5 7 11s9 9 9 13c0 3-32 3-32 0 0-4 6-7 9-13s4-11 7-11z" fill="${a}"/><path d="M20 6c3 0 4 5 7 11s9 9 9 13c0 2-8 2.500-13 2.300 1-8 0-18-3-26.300z" fill="${b}" opacity=".6"/><path d="M17.500 14c-1.500 4-3.500 7-6 9.500" stroke="${c}" stroke-width="2.200" stroke-linecap="round" fill="none"/><circle cx="21" cy="21" r="1.300" fill="${c}"/><circle cx="16.500" cy="27" r="1.300" fill="${c}"/><circle cx="26" cy="26.500" r="1.300" fill="${c}"/>`),
    // 곡물 가루: 목을 묶은 자루
    sack: ([a, b, c]) => svg(`<path d="M14 11c-2-4-1-7 2-7 1.500 0 2.500 1 4 1s2.500-1 4-1c3 0 4 3 2 7z" fill="${a}"/><path d="M13 12h14c5 4 7.500 10 7.500 16 0 6-4 8.500-14.500 8.500S5.500 34 5.500 28C5.500 22 8 16 13 12z" fill="${a}"/><path d="M27 12c5 4 7.500 10 7.500 16 0 5-3 7.700-9.500 8.300 4-6 4-17 0-24.300z" fill="${b}" opacity=".7"/><rect x="12" y="9.500" width="16" height="4" rx="2" fill="${b}"/><path d="M15.500 17v7M19.500 16.500v5" stroke="${b}" stroke-width="1.700" stroke-linecap="round"/><path d="M27.500 18.500l3 2.500M27.500 21.500l3-3M28 25l3 2.500M28 28l3-3" stroke="${c}" stroke-width="1.500" stroke-linecap="round"/>`),
    // 마법가루: 작은 병과 종이에 덜어 놓은 가루
    vial: ([a, b, c]) => svg(`<path d="M2.500 29.500L14 23.500l11.500 6L14 36z" fill="#d9cdef"/><path d="M7.500 29.500c1.500-4 4-5.500 6.500-5.500s5 1.500 6.500 5.500c-3 2-10 2-13 0z" fill="${b}"/><path d="M22 6c2-3 4.500-1 5.500-1S31 3 33 6c1 2-1 3.500-2.500 4h-6C23 9.500 21 8 22 6z" fill="${c}"/><rect x="24" y="9.500" width="7" height="4.500" rx="1.500" fill="#d9b87e"/><path d="M22.500 13.500h10a3 3 0 0 1 3 3V30a3.500 3.500 0 0 1-3.500 3.500h-9a3.500 3.500 0 0 1-3.500-3.500V16.500a3 3 0 0 1 3-3z" fill="#fffaf0"/><path d="M19.500 24h16v6a3.500 3.500 0 0 1-3.500 3.500h-9a3.500 3.500 0 0 1-3.500-3.500z" fill="${a}"/><path d="M23 17v5" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/>`)
  };

  // [이름, 모양, 색]. 위에서부터 먼저 맞는 것을 씀
  const list = [
    [/^나무장작$/, "log", ["#ecd9a4", "#d3b777", "#fbf0cf"]],
    [/^중급 나무장작$/, "log", ["#b3a486", "#8c7d61", "#d9cfb6"]],
    [/^고급 나무장작$/, "log", ["#8a5f55", "#66433d", "#c39a8c"]],
    [/^최고급 나무장작$/, "log", ["#6b6577", "#4d485a", "#a49db3"]],
    [/^특급 나무장작$/, "log", ["#d2705a", "#a94c3d", "#f2b09b"]],
    [/^마력이 깃든 나무장작$/, "log", ["#6d9be8", "#4871c4", "#bcd5fb"]],
    [/^고급 실크$/, "silk", ["#c6e4dd", "#9cc9c0", "#eefaf7"]],
    [/^최고급 실크$/, "silk", ["#c9d68c", "#a0b15c", "#eef4cb"]],
    [/^고급 옷감$/, "cloth", ["#ddd5bd", "#b9ad8d", "#efe9d8"]],
    [/^최고급 옷감$/, "cloth", ["#e6cfc0", "#c5a48f", "#f8e8de"]],
    [/^고급 가죽끈$/, "strap", ["#b5495f", "#84303f", "#e79aa8"]],
    [/^최고급 가죽끈$/, "strap", ["#a4634f", "#744132", "#deaa95"]],
    [/^생명력 (300|500) 포션$/, "potion", ["#ee6a72", "#c9434f", "#fcc0c4"]],
    [/^마나 (300|500) 포션$/, "potion", ["#5f8ae6", "#3f64c2", "#bdd2fb"]],
    [/^스태미나 (300|500) 포션$/, "potion", ["#f8cf4e", "#e3a93a", "#fff0b8"]],
    [/^마리오네트 500 포션$/, "jar", ["#8fd3a4", "#62b383", "#dcf6e3"]],
    [/^동판$/, "plate", ["#d9965a", "#a96a35", "#f7cf9f"]],
    [/^은판$/, "plate", ["#d3d9e6", "#97a0b8", "#ffffff"]],
    [/^금판$/, "plate", ["#f8cf45", "#cf9c25", "#fff0a3"]],
    [/^미스릴판$/, "plate", ["#d8dbc8", "#a6aa93", "#fbfcf2"]],
    [/^적철판$/, "plate", ["#80505a", "#573039", "#d79aa0"]],
    [/^신비한 허브 가루$/, "mound", ["#5aa9dc", "#3b80b4", "#b9e0f7"]],
    [/^밀가루$/, "sack", ["#efdca6", "#cfb573", "#fff8e2"]],
    [/^보릿가루$/, "sack", ["#c98a4f", "#9c6430", "#f6d9b4"]],
    [/^마법가루$/, "vial", ["#dfc08f", "#8f8ba6", "#bdb7d4"]]
  ];
  function of(name) {
    const hit = list.find(x => x[0].test(name));
    return hit ? draw[hit[1]](hit[2]) : "";
  }
  return { of, names: list.map(x => x[0].source.replace(/[\^$]/g, "")) };
})();
