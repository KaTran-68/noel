// Cảnh nền pixel cho photobooth. Vẽ trên lưới 110×83 rồi phóng to; phần chính nằm hai bên vì người đứng ở giữa.
window.CanhNen = (() => {
  const W = 110, HT = 83, made = {};
  const rnd = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  const scene = draw => {
    const c = document.createElement('canvas'); c.width = W; c.height = HT;
    const g = c.getContext('2d'), P = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), w, h); };
    draw(P); return c;
  };
  const rowsOf = (P, cols, y0, y1) => { for (let y = y0; y < y1; y++) P(cols[Math.min(cols.length - 1, Math.floor((y - y0) / (y1 - y0) * cols.length))], 0, y, W); };
  function disc(P, col, cx, cy, r) { for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y + r * .6)); P(col, cx - w, cy + y, w * 2 + 1); } }
  // Cây thông nhiều tầng, có đèn, bóng và ngôi sao
  function tree(P, cx, top, h, snow) {
    const tiers = 4, th = h / tiers;
    P('#6b4226', cx - 2, top + h, 5, 5); P('#4c2d19', cx + 1, top + h, 2, 5);
    for (let y = 0; y < h; y++) {
      const t = Math.floor(y / th), w = Math.round(1 + t * h * .055 + (y - t * th) / th * h * .15);
      P('#1b6b4a', cx - w, top + y, w * 2 + 1); P('#13523a', cx + Math.round(w * .3), top + y, w - Math.round(w * .3) + 1);
      for (let x = -w; x <= w; x++) if (rnd(x * 7 + y * 31 + cx) > .82) P('#2f8f63', cx + x, top + y);
      if (Math.floor((y + 1) / th) !== t) for (let x = -w; x <= w; x++) if (snow && rnd(x + y * 3) > .25) P('#e9f7ff', cx + x, top + y);
      if (y > 5 && y % 9 < 1) for (let x = -w; x <= w; x += 3) P('#ffe27a', cx + x, top + y + Math.round((x + w) / (w * 2) * 3) - 1);
      if (y > 6 && y % 7 === 3) for (let x = -w + 2; x < w - 1; x += 7) { const i = Math.floor(rnd(x + y * 5) * 4), k = cx + x + Math.floor(rnd(y + x) * 3); P(['#ff4a57', '#5cc8ff', '#ffd23f', '#ff7fa3'][i], k, top + y, 2, 2); P('#ffffffaa', k, top + y); }
    }
    P('#ffd23f', cx - 1, top - 5, 3, 6); P('#ffd23f', cx - 3, top - 3, 7, 2); P('#fff3b0', cx, top - 3);
  }
  function gift(P, x, y, w, h, body, bow) {
    P(body, x, y, w, h); P('#00000030', x + w - 2, y, 2, h); P(bow, x + (w >> 1) - 1, y, 2, h); P(bow, x + (w >> 1) - 3, y - 2, 2, 2); P(bow, x + (w >> 1) + 1, y - 2, 2, 2);
  }
  const flakes = (P, n, max) => { for (let i = 0; i < n; i++) P('#ffffffdd', rnd(i + 1) * W, rnd(i + 99) * max, i % 6 ? 1 : 2, i % 6 ? 1 : 2); };

  const CANH = {
    thong(P) {
      rowsOf(P, ['#081a38', '#0b2347', '#102e58', '#173b69', '#214c7c'], 0, 66);
      for (let i = 0; i < 40; i++) P(i % 4 ? '#9fc4e8' : '#fff', rnd(i + 7) * W, rnd(i + 57) * 44);
      for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) if (x * x + y * y < 40 && (x - 3) ** 2 + (y + 2) ** 2 > 28) P('#fff3c4', 70 + x, 11 + y);
      for (let x = 0; x < W; x++) { const y = 59 + Math.round(Math.sin(x / 9) * 2 + Math.sin(x / 4) * 1); P('#8fb6d6', x, y, 1, HT); }
      tree(P, 55, 40, 20, true);
      tree(P, 93, 22, 44, true); tree(P, 18, 9, 58, true);
      for (let x = 0; x < W; x++) { const y = 71 + Math.round(Math.sin(x / 13 + 2) * 2); P('#d7ecfb', x, y, 1, HT); P('#fff', x, y); }
      gift(P, 31, 68, 9, 8, '#e8262f', '#ffd76a'); gift(P, 3, 70, 8, 7, '#35b5ab', '#fff0b8'); gift(P, 80, 70, 8, 7, '#ffd76a', '#e8262f');
      flakes(P, 55, HT);
    },
    lo(P) {
      P('#6d2f2b', 0, 0, W, HT);
      for (let x = 0; x < W; x += 11) { P('#5d2623', x, 0, 1, HT); P('#7b3934', x + 1, 0, 1, HT); }
      P('#8a5a35', 0, 70, W, 13); for (let y = 70; y < HT; y += 4) P('#704526', 0, y, W);
      // cửa sổ có tuyết bên trái phía sau cây
      P('#d9a066', 30, 12, 20, 26); P('#12305a', 32, 14, 16, 22); for (let i = 0; i < 16; i++) P('#fff', 32 + rnd(i) * 15, 14 + rnd(i + 30) * 20); P('#d9a066', 39, 14, 2, 22); P('#d9a066', 32, 24, 16, 2); P('#fff', 29, 37, 22, 2);
      // lò sưởi
      P('#a04a3c', 68, 28, 42, 46); for (let y = 28; y < 74; y += 5) { P('#7c352b', 68, y, 42); for (let x = 70 + (y % 2) * 4; x < 110; x += 9) P('#7c352b', x, y, 1, 5); }
      P('#d9a066', 64, 25, 46, 4); P('#fff', 64, 24, 46, 2); for (let x = 65; x < 110; x += 5) P('#fff', x, 26, 2, 1 + x % 3);
      P('#1d0f12', 77, 46, 27, 28); disc(P, '#1d0f12', 90, 47, 12);
      P('#ff5a1f', 82, 60, 17, 12); for (const [x, y, h] of [[82, 55, 8], [86, 50, 12], [90, 46, 16], [94, 52, 10], [97, 57, 6]]) P('#ff5a1f', x, y, 3, h);
      P('#ffb02e', 85, 63, 11, 9); P('#ffb02e', 88, 55, 4, 9); P('#fff0a0', 88, 66, 5, 6); P('#6b4226', 80, 71, 21, 3); P('#4c2d19', 82, 73, 17, 1);
      // tất treo
      for (const [x, c] of [[70, '#e8262f'], [104, '#35b5ab']]) { P('#fff', x, 29, 5, 2); P(c, x, 31, 5, 8); P(c, x - 2, 37, 6, 3); }
      P('#fff6d8', 74, 17, 3, 7); P('#ffb02e', 75, 14, 1, 3); P('#fff6d8', 100, 15, 3, 9); P('#ffb02e', 101, 12, 1, 3);
      // dây lá trên cao
      for (let x = 0; x < W; x++) { const y = 3 + Math.round(Math.abs(Math.sin(x / 17.5)) * 5); P('#1b6b4a', x, y, 1, 3); if (x % 3 === 0) P('#2f8f63', x, y - 1, 1, 5); if (x % 8 === 4) P(['#ffd23f', '#ff4a57', '#5cc8ff'][x % 3], x, y + 2, 2, 2); }
      tree(P, 16, 16, 54, false);
      gift(P, 30, 71, 10, 8, '#35b5ab', '#fff0b8'); gift(P, 2, 73, 9, 7, '#ffd76a', '#e8262f');
    },
    tuyet(P) {
      rowsOf(P, ['#6fb7e6', '#86c5ec', '#9dd2f1', '#b7e0f6', '#d0ecfa'], 0, 60);
      for (let x = 0; x < W; x++) { const y = 34 + Math.abs((x + 12) % 46 - 23) * .9; P('#8fb4d4', x, y, 1, 40); P('#fff', x, y, 1, Math.max(0, 9 - Math.abs((x + 12) % 46 - 23) * .5 + x % 3)); }
      for (let x = 0; x < W; x++) P('#e4f3fd', x, 57 + Math.round(Math.sin(x / 11) * 2), 1, HT);
      // nhà gỗ
      P('#8a5a35', 78, 41, 30, 24); for (let y = 44; y < 65; y += 4) P('#704526', 78, y, 30);
      for (let i = 0; i < 14; i++) { P('#fff', 93 - i * 1.4 - 2, 27 + i, Math.round(i * 2.8) + 4, 1); if (i > 4) P('#b3131f', 93 - (i - 4) * 1.4, 27 + i, Math.round((i - 4) * 2.8), 1); }
      P('#7c352b', 101, 25, 5, 10); P('#fff', 100, 24, 7, 2); P('#ffe27a', 82, 47, 7, 7); P('#704526', 85, 47, 1, 7); P('#704526', 82, 50, 7, 1); P('#5a2f1b', 95, 50, 8, 15); P('#ffd23f', 101, 57); P('#1b6b4a', 97, 52, 4, 4); P('#e8262f', 98, 55, 2, 2);
      tree(P, 63, 38, 22, true); tree(P, 5, 24, 36, true);
      // người tuyết
      P('#6b4226', 6, 48, 8, 1); P('#6b4226', 32, 46, 10, 1); P('#6b4226', 40, 43, 1, 4);
      disc(P, '#c9e2f3', 25, 67, 12); disc(P, '#fff', 24, 66, 11); disc(P, '#c9e2f3', 25, 49, 9); disc(P, '#fff', 24, 48, 8); disc(P, '#c9e2f3', 25, 34, 7); disc(P, '#fff', 24, 33, 6);
      P('#2a2038', 21, 31, 2, 2); P('#2a2038', 26, 31, 2, 2); P('#ff8a2b', 24, 34, 6, 2); for (const x of [20, 22, 24, 26]) P('#2a2038', x, 37 + (x > 20 && x < 26 ? 1 : 0));
      P('#2a2038', 17, 26, 15, 2); P('#2a2038', 19, 17, 11, 9); P('#e8262f', 19, 23, 11, 3); P('#e8262f', 17, 40, 15, 3); P('#b3131f', 28, 42, 4, 9); for (const y of [47, 52, 60]) P('#2a2038', 24, y, 2, 2);
      for (let x = 0; x < W; x++) { const y = 74 + Math.round(Math.sin(x / 15 + 1) * 2); P('#fff', x, y, 1, HT); }
      flakes(P, 70, HT);
    },
  };
  return name => made[name] || (made[name] = scene(CANH[name]));
})();
