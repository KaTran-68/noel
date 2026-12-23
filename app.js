(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('canvas'), screen = canvas.getContext('2d'), stage = $('stage'), H = window.Hinh, player = window.MayPhat;
  let ctx = screen;
  const W = 576, HT = 720, CX = W / 2, TAU = Math.PI * 2;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Mốc thời gian (giây) của từng phần
  const T = { tree: [.4, 4.2], lights: [4.2, 6.2], balls: [4.9, 7.2], star: 7.2, title: 8, type: [2.5, 16], hearts: 16, end: 20 };

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = v => { v = clamp(v); return v * v * (3 - 2 * v); };
  const span = (t, [a, b]) => clamp((t - a) / (b - a));
  const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

  let vw, vh, dpr, S, OX, OY, t = 0, started = false, clock = 0, stars = [], sky, glyphs, roam = null;

  // ---------- Bảng ký tự vẽ sẵn ----------
  const CHARS = [...'vxw&VXo0H|'], CW = 6.4, CH = 8, LEVELS = 10;
  const COLORS = [];
  for (let i = 0; i < LEVELS; i++) {
    const k = i / (LEVELS - 1), mix = (a, b) => Math.round(a + (b - a) * k);
    COLORS.push(`rgb(${mix(8, 112)},${mix(44, 214)},${mix(44, 172)})`);
  }
  const [WHITE, GOLD, RED, BLUE, YELLOW, BROWN] = ['#f2fffd', '#ffe352', '#ff2f45', '#5cc8ff', '#ffd21f', '#c67a35'].map(c => COLORS.push(c) - 1);
  function buildGlyphs() {
    const k = S * dpr, cw = Math.ceil(10 * k), ch = Math.ceil(12 * k);
    glyphs = { c: document.createElement('canvas'), cw, ch, w: cw / k, h: ch / k };
    glyphs.c.width = cw * CHARS.length; glyphs.c.height = ch * COLORS.length;
    const g = glyphs.c.getContext('2d');
    g.font = `bold ${8.6 * k}px Menlo,Consolas,"Roboto Mono",monospace`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    COLORS.forEach((col, j) => { g.fillStyle = col; CHARS.forEach((c, i) => g.fillText(c, (i + .5) * cw, (j + .5) * ch)); });
  }
  const glyph = (c, col, x, y) => ctx.drawImage(glyphs.c, c * glyphs.cw, col * glyphs.ch, glyphs.cw, glyphs.ch, x - glyphs.w / 2, y - glyphs.h / 2, glyphs.w, glyphs.h);

  function makeGlow(rgb) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, `rgba(${rgb},.9)`); r.addColorStop(.25, `rgba(${rgb},.35)`); r.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    return c;
  }
  const GLOW = { warm: makeGlow('255,214,120'), ice: makeGlow('190,240,255'), red: makeGlow('255,60,80'), gold: makeGlow('255,180,50'), lamp: makeGlow('255,176,36'), blue: makeGlow('70,180,255') };
  function glow(img, x, y, r, a) {
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = clamp(a);
    ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }

  // ---------- Chỗ đứng: đúng 2 hàng, hàng dưới giãn ra tới hai góc màn hình ----------
  let spots = {};
  function placeAll(panel) {
    const left = Math.min(340, Math.max(0, OX / S - 12));
    let right = Math.min(900, Math.max(0, (vw - OX) / S - W - 12));
    // màn hình ngang quá thấp thì khung thư che mất phần đất bên phải, khi đó không giãn sang
    if (roam && panel.offsetTop + panel.offsetHeight > OY + 596 * S) right = Math.min(right, Math.max(0, (panel.offsetLeft - OX) / S - W - 6));
    const near = Math.min(left, right, 120);
    spots = {
      oiia: 35 - left, hat: 96 - left * .55, dog: 162 - left * .12,
      kitty: 380 + right * .06, bear: 459 + right * .32, pile: right > 260 ? 500 + right * .66 : null, clap: 536 + right,
      banana: 72 - near * .35, hatcat: 504 + near * .35,
    };
  }

  // ---------- Kích thước ----------
  // Bàn phím điện thoại mở ra có thể làm màn hình thấp đi: khi đó giữ nguyên mọi thứ, đừng xếp lại
  const touch = matchMedia('(pointer:coarse),(max-width:600px)');
  const wide = matchMedia('(min-width:860px) and (min-aspect-ratio:1/1),(max-height:520px) and (orientation:landscape)');
  let typing = false, typingEnd = 0;
  addEventListener('focusin', e => { if (e.target.matches('input,textarea')) { clearTimeout(typingEnd); typing = true; } });
  addEventListener('focusout', e => {
    if (!e.target.matches('input,textarea')) return;
    clearTimeout(typingEnd);
    // chờ bàn phím thu xuống hẳn; iPhone đôi khi để trang lệch lại nên kéo về đầu
    typingEnd = setTimeout(() => { typing = false; scrollTo(0, 0); if (innerWidth !== vw || innerHeight !== vh) resize(); }, 700);
  });
  if (window.visualViewport) visualViewport.addEventListener('resize', () => {
    const el = document.activeElement;
    // ô nhập đã nằm trên bàn phím rồi thì không cần trang cuộn lên
    if (typing && touch.matches && scrollY && el.getBoundingClientRect().bottom + scrollY < visualViewport.height) scrollTo(0, 0);
  });
  function resize() {
    if (typing && touch.matches && innerWidth === vw && innerHeight < vh) return;
    vw = innerWidth; vh = innerHeight;
    document.documentElement.style.setProperty('--h', vh + 'px');
    document.body.classList.toggle('wide', wide.matches);
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = vw * dpr; canvas.height = vh * dpr;
    const b = stage.getBoundingClientRect();
    S = Math.max(.1, Math.min(b.width / W, b.height / HT));
    OX = b.left + (b.width - W * S) / 2; OY = b.top + (b.height - HT * S) / 2;
    buildGlyphs(); leafAt = -1;
    // khung lời chúc nằm cạnh cây (màn hình ngang) thì tuần lộc bay quanh nó
    const pb = $('panel');
    roam = b.width < vw * .75 ? { x: pb.offsetLeft + pb.offsetWidth / 2, y: pb.offsetTop + pb.offsetHeight / 2, w: pb.offsetWidth, h: pb.offsetHeight } : null;
    placeAll(pb);
    sky = document.createElement('canvas'); sky.width = canvas.width; sky.height = canvas.height;
    const g = sky.getContext('2d');
    g.scale(dpr, dpr);
    g.fillStyle = '#010a12'; g.fillRect(0, 0, vw, vh);
    const cx = OX + CX * S, cy = OY + 380 * S, r = g.createRadialGradient(cx, cy, 0, cx, cy, 420 * S);
    r.addColorStop(0, '#062230'); r.addColorStop(1, '#010a1200');
    g.fillStyle = r; g.fillRect(0, 0, vw, vh);
    const n = Math.min(420, vw * vh / 1700 | 0);
    stars = [];
    for (let i = 0; i < n; i++) {
      const s = { x: hash(i, 1) * vw, y: hash(i, 2) * vh, r: .6 + hash(i, 3) ** 3 * 1.5, a: .2 + hash(i, 4) * .6 };
      if (i % 6 === 0) stars.push({ ...s, p: hash(i, 5) * TAU });
      else { g.globalAlpha = s.a; g.fillStyle = '#cfeaf5'; g.fillRect(s.x, s.y, s.r, s.r); }
    }
  }

  // ---------- Cây ----------
  const TOP = 166, BOT = 556, ROWS = Math.floor((BOT - TOP) / CH);
  function radius(h, th) {
    const tier = (h * 4.3) % 1;
    const base = 20 + 158 * Math.pow(h, .88) + tier * 9 - (h > .95 ? (h - .95) * 520 : 0);
    return base * (1 + .05 * Math.sin(3 * th + h * 9) + .035 * Math.sin(5 * th - h * 17));
  }
  const at = (h, th, out = 1) => ({ x: CX + radius(h, th) * out * Math.sin(th), y: TOP + h * (BOT - TOP) + Math.cos(th) * 9 * (.3 + h), z: Math.cos(th) });

  const COLS = Math.ceil(212 / CW);
  function drawTree(rot) {
    const grow = smooth(span(t, T.tree)) * 1.12;
    if (grow <= 0) return;
    // thân cây
    const up = clamp((t - .1) / .8);
    for (let r = 0; r < 8; r++) {
      if (r > up * 8) break;
      const y = 616 - r * CH, wide = r < 2 ? 3 : 2;
      for (let c = -wide; c <= wide; c++) glyph((c + r) & 1 ? 9 : 8, BROWN, CX + c * CW, y);
    }
    for (let r = 0; r < ROWS; r++) {
      const h = (r + .5) / ROWS, y = TOP + h * (BOT - TOP), rise = grow - (1 - h);
      if (rise < -.06) continue;
      const left = radius(h, rot - Math.PI / 2), right = radius(h, rot + Math.PI / 2);
      for (let c = -COLS; c <= COLS; c++) {
        const x = c * CW, u = x < 0 ? x / left : x / right;
        if (u <= -1 || u >= 1) continue;
        const seed = hash(c, r);
        if (u * u > .8 && seed < .3) continue;
        const age = rise + .03 * Math.sin(c * .35 + 1) + .018 * hash(c, 7);
        if (age < 0) continue;
        const ch = seed * 6 | 0;
        if (age < .075 && grow < 1.1) { glyph(ch, WHITE, CX + x, y); continue; }
        const th = Math.asin(u) + rot;
        const n = Math.sin(5 * th + 11 * h) + Math.sin(8 * th - 27 * h) + Math.sin(3 * th + 44 * h);
        const light = .42 + .13 * n + .34 * Math.sqrt(1 - u * u) - .24 * u - .14 + (seed - .5) * .2;
        glyph(ch, clamp(Math.round(light * LEVELS), 0, LEVELS - 1), CX + x, y);
      }
    }
    if (grow < 1.1) {
      const h = clamp(1 - grow + .04), w = radius(h, 0);
      for (let i = -3; i <= 3; i++) glow(GLOW.ice, CX + i / 3 * w * .8, TOP + h * (BOT - TOP), 46, .28);
    }
  }

  // Tán lá xoay chậm nên chỉ cần vẽ lại ~18 lần/giây vào lớp riêng, đỡ nặng máy
  const leaf = document.createElement('canvas'), leafCtx = leaf.getContext('2d');
  let leafAt = -1;
  function treeLayer(rot) {
    const k = S * dpr, w = Math.ceil(W * k), h = Math.ceil(HT * k);
    if (leafAt < 0 || t - leafAt > .055 || t < leafAt) {
      leafAt = t;
      leaf.width = w; leaf.height = h;
      leafCtx.setTransform(k, 0, 0, k, 0, 0);
      ctx = leafCtx; drawTree(rot); ctx = screen;
    }
    ctx.drawImage(leaf, 0, 0, w / k, h / k);
  }

  const TURNS = 4.6, BULBS = 420;
  function drawLights(rot) {
    const p = span(t, T.lights);
    if (p <= 0) return;
    for (let i = 0; i < BULBS * p; i++) {
      const k = i / BULBS, h = .93 - k * .85;
      const q = at(h, k * TURNS * TAU + rot, 1.02);
      if (q.z < -.12) continue;
      const near = clamp(q.z + .35), fresh = p < 1 ? clamp(1 - (BULBS * p - i) / 14) : 0;
      if (i % 7 === 0) {
        const tw = .45 + .55 * Math.sin(clock * 2.6 + i * 1.7) ** 2;
        glow(GLOW.lamp, q.x, q.y, 17 + 10 * tw + fresh * 12, (.65 + .35 * tw) * near + fresh);
        ctx.globalAlpha = near;
        ctx.fillStyle = '#ffc21a'; ctx.beginPath(); ctx.arc(q.x, q.y, 3.7 + tw, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fffbe0'; ctx.beginPath(); ctx.arc(q.x, q.y, 2 + tw * .8, 0, TAU); ctx.fill();
      } else {
        ctx.fillStyle = '#ffcf33'; ctx.globalAlpha = near;
        ctx.fillRect(q.x - 1.5, q.y - 1.5, 3, 3);
      }
      ctx.globalAlpha = 1;
    }
  }

  // Quả châu rải đều quanh cây theo góc vàng
  const BALLS = Array.from({ length: 46 }, (_, i) => ({ h: .13 + .8 * Math.sqrt((i + .5) / 46), th: i * 2.39996, c: [RED, RED, BLUE, RED, YELLOW][i % 5] }));
  function drawBalls(rot) {
    const p = span(t, T.balls);
    if (p <= 0) return;
    BALLS.forEach((b, i) => {
      const age = p * BALLS.length - (BALLS.length - 1 - i);
      if (age < 0) return;
      const q = at(b.h, b.th + rot, .95);
      if (q.z < .05) return;
      const flash = p < 1 ? clamp(1 - age / 7) : 0;
      const img = b.c === RED ? GLOW.red : b.c === BLUE ? GLOW.blue : GLOW.gold;
      glow(img, q.x, q.y, 21 + flash * 14, .3 + .4 * q.z + flash * .7);
      ctx.globalAlpha = clamp(.55 + q.z);
      const sq = .55 + .45 * q.z;
      // nền đặc phía sau ký tự để quả châu không bị nền tối làm xỉn
      ctx.fillStyle = b.c === RED ? '#c3112a' : b.c === BLUE ? '#1f7fc4' : '#d99400';
      ctx.beginPath(); ctx.ellipse(q.x, q.y, 7.6 * sq, 8.4, 0, 0, TAU); ctx.fill();
      for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) {
        if (y && !x) continue;
        glyph(7, flash > .4 ? WHITE : b.c, q.x + x * (y ? 2.8 : 5.4) * sq, q.y + y * 6);
      }
      ctx.globalAlpha = 1;
    });
  }

  const STAR = [], STAR_SHAPE = new Path2D();
  (() => {
    const pt = i => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 15.5 : 37; return [Math.cos(a) * r, Math.sin(a) * r]; };
    const poly = Array.from({ length: 10 }, (_, i) => pt(i));
    poly.forEach(([x, y]) => STAR_SHAPE.lineTo(x, y)); STAR_SHAPE.closePath();
    for (let y = -36; y <= 34; y += 5.6) for (let x = -35; x <= 35; x += 5) {
      let inside = false;
      for (let i = 0, j = 9; i < 10; j = i++) {
        const [a, b] = poly[i], [c, d] = poly[j];
        if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) inside = !inside;
      }
      if (inside) STAR.push([x, y]);
    }
  })();
  function drawStar() {
    const p = clamp((t - T.star) / .7);
    if (p <= 0) return;
    const y0 = 137, pulse = .5 + .5 * Math.sin(clock * 2.2), flare = Math.sin(p * Math.PI);
    glow(GLOW.gold, CX, y0, 92 + pulse * 14 + flare * 70, .75 + pulse * .2 + flare * .4);
    // thân sao tô đặc, ký tự nằm bên trên
    ctx.save(); ctx.translate(CX, y0); ctx.globalAlpha = p;
    ctx.fillStyle = '#ffae12'; ctx.fill(STAR_SHAPE);
    ctx.strokeStyle = '#ffd94a'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke(STAR_SHAPE);
    ctx.restore();
    glow(GLOW.warm, CX, y0, 26 + pulse * 5, .75);
    ctx.globalAlpha = p;
    for (const [x, y] of STAR) glyph(6, x * x + y * y < 190 || flare > .6 ? WHITE : GOLD, CX + x, y0 + y);
    ctx.globalAlpha = 1;
  }

  // ---------- Chữ MERRY XMAS và trái tim ----------
  const TITLE = 'MERRY XMAS', PX = 6.4;
  const RAMP = ['#fff6d2', '#ffe9a0', '#ffcf5a', '#ffae34', '#ff7f27', '#f0502a', '#cf2a2c'];
  const SLOTS = []; let titleW = 0;
  for (const c of TITLE) { if (c === ' ') { titleW += 3; continue; } SLOTS.push({ c, x: titleW }); titleW += 6; }
  const HEART_AT = titleW + 2; titleW = HEART_AT + 7;
  function drawTitle() {
    const e = t - T.title;
    if (e <= 0) return;
    const x0 = CX - titleW * PX / 2, bob = i => Math.round(2.4 * Math.sin(clock * 2.4 - i * .42));
    SLOTS.forEach((s, i) => {
      const age = e - i * .22;
      if (age <= 0) return;
      H.FONT[s.c].forEach((row, j) => {
        const k = smooth((age - j * .07) / .2);
        if (k <= 0) return;
        ctx.globalAlpha = k;
        ctx.fillStyle = age - j * .07 < .22 ? '#ffd9c8' : RAMP[j];
        for (let c = 0; c < 5; c++) if (row[c] === 'X') ctx.fillRect(x0 + (s.x + c) * PX, 26 + bob(i) + j * PX, PX + .3, PX + .3);
      });
      ctx.globalAlpha = 1;
    });
    const ha = e - SLOTS.length * .22 - .2;
    if (ha > 0) {
      const beat = (ha < .5 ? smooth(ha / .3) : 1) * (1 + .1 * Math.max(0, Math.sin(clock * 4)) ** 4);
      const hx = x0 + (HEART_AT + 3.5) * PX, hy = 26 + bob(10) + 3.5 * PX, w = 7 * PX * beat;
      glow(GLOW.ice, hx, hy, 42 * beat, .4);
      ctx.drawImage(H.heart.img, hx - w / 2, hy - w / 2, w, w);
    }
    for (const [x, d] of [[24, 0], [W - 24, 2.3]]) {
      const n = smooth((e - d) / .45) * (8 + 3 * Math.sin(clock * 4 + d));
      if (n < 1) continue;
      ctx.fillStyle = '#fff0b8';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? n * .28 : n; ctx.lineTo(x + Math.cos(a) * r, 48 + Math.sin(a) * r); }
      ctx.fill();
    }
  }

  // ---------- Quà và nhân vật: hiện dần từ dưới lên, viền tuyết trắng ----------
  function shade(x, y, w, p) {
    ctx.fillStyle = '#0c3350'; ctx.globalAlpha = .75 * p;
    ctx.beginPath(); ctx.ellipse(x, y, w * .42, 4, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
  }
  function sprite(s, cx, base, px, start, lift = 0, shadow = true) {
    const p = clamp((t - start) / 2);
    if (p <= 0) return;
    const x0 = cx - s.w * px / 2, y0 = base - s.h * px - lift;
    if (shadow) shade(cx, base, s.w * px, p);
    if (p >= 1) { ctx.drawImage(s.img, x0, y0, s.w * px, s.h * px); return; }
    const front = s.h - smooth(p) * (s.h + 7);
    for (let j = Math.max(0, Math.floor(front) - 1); j < s.h; j++) for (let i = 0; i < s.w; i++) {
      const col = H.PAL[s.grid[j][i]], d = j - front - hash(i, 9) * 3;
      if (!col || d < 0) continue;
      ctx.fillStyle = d < 3.5 ? '#f4fdff' : col;
      ctx.fillRect(x0 + i * px, y0 + j * px, px + .3, px + .3);
    }
  }
  // ---------- Mèo meme nhảy trên mây ----------
  const beat = () => Math.abs(Math.sin(clock * 6));
  // Đỉnh cây ở y≈100, gốc ở y≈616: mọi con đều nằm trọn từ giữa cây (y≈358) trở xuống
  const MEMES = [
    { at: 13.4, spot: 'banana', y: 500, cloud: true, img: () => H.banana, move: () => ({ up: 11 * beat(), sy: .9 + .14 * beat(), r: .07 * Math.sin(clock * 6) }) },
    { at: 13.9, spot: 'hatcat', y: 500, cloud: true, img: () => H.hatcat, move: () => ({ up: 6 * beat(), r: .17 * Math.sin(clock * 6) }) },
    { at: 12.2, spot: 'oiia', y: 690, img: () => H.oiia, move: () => ({ sx: clock % 6 < 4.2 ? Math.cos(clock * 10) : 1, up: 3 * beat() }) },
    { at: 13.2, spot: 'clap', y: 690, img: () => !calm && Math.sin(clock * 12) > 0 ? H.clapB : H.clapA, move: () => ({ up: 5 * beat() }) },
  ];
  function drawMemes() {
    const px = 3.1;
    for (const m of MEMES) {
      const x = spots[m.spot], y = m.y + (m.cloud && !calm ? Math.sin(clock * .9 + m.at) * 3 : 0);
      const snow = () => sprite(H.mound, x, y + (m.cloud ? 9 : 8), px, m.at - .4, 0, false);
      if (m.cloud) sprite(H.cloud, x, y + 14, px, m.at - .4, 0, false);
      if (t < m.at + 2 || calm) { sprite(m.img(), x, y, px, m.at, 0, !m.cloud); snow(); continue; }
      const { sx = 1, sy = 1, up = 0, r = 0 } = m.move(), s = m.img(), w = s.w * px, h = s.h * px;
      if (!m.cloud) shade(x, y, w, 1);
      ctx.save();
      ctx.translate(x, y - up); ctx.rotate(r); ctx.scale(Math.abs(sx) < .12 ? .12 : sx, sy);
      ctx.drawImage(s.img, -w / 2, -h, w, h);
      ctx.restore();
      snow();
    }
  }

  const hop = (d, h = 5) => calm || t < 14 ? 0 : Math.max(0, Math.sin(clock * 3 + d)) * h;
  function drawFriends() {
    sprite(H.giftGold, 228, 692, 3.3, 1.8);
    sprite(H.giftRed, 270, 686, 3.3, 1.2);
    sprite(H.giftTeal, 317, 690, 3.3, 2.3);
    if (spots.pile) { sprite(H.giftTeal, spots.pile - 20, 688, 3.3, 12); sprite(H.giftGold, spots.pile + 18, 692, 3.3, 12.4); }
    const px = 3.1;
    sprite(H.hat, spots.hat, 690, px, 11.4, hop(0));
    sprite(H.dog, spots.dog, 692, px, 11.9, hop(1.6));
    sprite(H.kitty, spots.kitty, 692, px, 12.5, hop(3.1));
    sprite(!calm && t > 14.5 && Math.sin(clock * 6) > 0 ? H.bear : H.bearUp, spots.bear, 690, px, 13);
    if (t < T.hearts) return;
    for (const [x, y, d] of [[spots.hat, 606, 0], [spots.dog - 4, 622, 1.3], [spots.kitty - 4, 622, 2.4]]) {
      const q = calm ? .3 : ((clock + d) % 3.6) / 1.8;
      if (q > 1) continue;
      ctx.globalAlpha = Math.sin(q * Math.PI);
      ctx.drawImage(H.heart.img, x - 7, y - 7 - q * 22, 14, 14);
      ctx.globalAlpha = 1;
    }
  }

  // ---------- Sao băng: mỗi chu kỳ một vệt, lệch giờ và lệch chỗ cho tự nhiên ----------
  const METEOR = { every: 5.5, life: 1.1 };
  function drawMeteor() {
    if (calm) return;
    const n = Math.floor(clock / METEOR.every), k = (clock - n * METEOR.every - hash(n, 51) * 4) / METEOR.life;
    if (k <= 0 || k >= 1) return;
    const dir = hash(n, 52) < .5 ? -1 : 1, angle = .45 + hash(n, 53) * .35, size = Math.min(1.6, Math.max(.8, vw / 800));
    const dx = Math.cos(angle) * dir, dy = Math.sin(angle), run = k * (330 + hash(n, 54) * 170) * size;
    const x = vw * (dir > 0 ? .02 + hash(n, 55) * .6 : .98 - hash(n, 55) * .6) + dx * run, y = vh * (.02 + hash(n, 56) * .26) + dy * run;
    const len = 130 * size * Math.min(1, k * 4), a = Math.sin(Math.PI * Math.sqrt(k));
    const g = ctx.createLinearGradient(x, y, x - dx * len, y - dy * len);
    g.addColorStop(0, `rgba(240,252,255,${a})`); g.addColorStop(.25, `rgba(170,222,255,${a * .55})`); g.addColorStop(1, 'rgba(150,210,255,0)');
    ctx.strokeStyle = g; ctx.lineWidth = 2.2 * size; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - dx * len, y - dy * len); ctx.stroke();
    glow(GLOW.ice, x, y, 13 * size, a);
  }

  // ---------- Ông già Noel cưỡi tuần lộc bay ngang trời (toạ độ theo cả màn hình) ----------
  const FLY = { start: 10.5, cross: 13, every: 15, orbit: 17 };
  function drawRider() {
    const e = t - FLY.start;
    if (e < 0) return;
    const wide = roam !== null, px = (wide ? 3.7 : 3.2) * S, w = H.riderA.w * px, h = H.riderA.h * px;
    const turn = Math.floor(e / FLY.every), dir = turn % 2 ? -1 : 1;
    // Máy tính: lượn qua lại phía trên khung lời chúc. Điện thoại: bay ngang qua lại sau ngọn cây.
    const pos = wide
      ? s => {
        const far = 1 + 1.4 * (1 - smooth(s / 3.5)), th = -.5 - s / FLY.orbit * TAU;
        return { x: roam.x + Math.cos(th) * roam.w * .52 * far, y: Math.max(h * .6, (roam.y - roam.h / 2) * .5) + Math.sin(th) * h * .26 };
      }
      : s => {
        const k = (s - turn * FLY.every) / FLY.cross, x = -w + k * (vw + 2 * w);
        return { x: dir > 0 ? x : vw - x, y: OY + 178 * S + Math.sin(k * 9 + turn) * 16 * S };
      };
    const now = calm ? (wide ? FLY.orbit * .25 : FLY.cross * .84) : e;
    // vệt bụi sao phía sau
    for (let i = 1; i <= 26 && !calm; i++) {
      const p = pos(now - .3 - i * .1), fade = 1 - i / 26;
      ctx.globalAlpha = fade * (.35 + .65 * Math.sin(clock * 7 + i * 2.1) ** 2);
      ctx.fillStyle = i % 3 ? '#ffe08a' : '#bfeaff';
      const s = (1.4 + 2.4 * hash(i, 41)) * Math.max(1, S);
      ctx.fillRect(p.x, p.y + h * .2 + (hash(i, 42) - .5) * h * .5 + (1 - fade) * h * .25, s, s);
    }
    ctx.globalAlpha = 1;
    const p = pos(now), q = pos(now + .05), vx = (q.x - p.x) / S, vy = (q.y - p.y) / S;
    // ở hai đầu vòng bay, hình lật mỏng dần như đang quay người
    const face = clamp(vx / 1.6, -1, 1) || 1, flip = Math.abs(face) < .15 ? .15 * Math.sign(face) : face;
    ctx.save();
    ctx.translate(p.x, p.y); ctx.scale(flip, 1);
    ctx.rotate(clamp(Math.atan2(vy, Math.abs(vx)), -.45, .45) * .6);
    ctx.drawImage((calm || Math.sin(clock * 9) > 0 ? H.riderA : H.riderB).img, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  // ---------- Hộp quà mở đầu, tia sáng, tuyết ----------
  function drawIntro() {
    const s = H.giftRed, px = 8, x = vw / 2, y = vh / 2 - 10;
    const shake = calm ? 0 : Math.sin(clock * 26) * .06 * Math.max(0, Math.sin(clock * 2.4)) ** 3;
    glow(GLOW.gold, x, y, 170 + 14 * Math.sin(clock * 2), .32);
    ctx.save(); ctx.translate(x, y + 60); ctx.rotate(shake);
    ctx.drawImage(s.img, -s.w * px / 2, -s.h * px, s.w * px, s.h * px);
    ctx.restore();
  }
  const BURST = Array.from({ length: 70 }, (_, i) => ({ a: hash(i, 21) * TAU, v: 90 + hash(i, 22) * 330, s: 2 + hash(i, 23) * 4, c: ['#fff0b8', '#ff5a5f', '#9be3ff', '#fffaf5', '#35b5ab'][i % 5] }));
  function drawBurst() {
    if (t > 1.6 || calm) return;
    glow(GLOW.warm, vw / 2, vh / 2, 80 + t * 420, .9 - t * 1.4);
    ctx.globalAlpha = clamp(1 - t / 1.5);
    for (const b of BURST) {
      const d = b.v * (1 - Math.exp(-2.4 * t));
      ctx.fillStyle = b.c;
      ctx.fillRect(vw / 2 + Math.cos(b.a) * d, vh / 2 + Math.sin(b.a) * d + 130 * t * t, b.s, b.s);
    }
    ctx.globalAlpha = 1;
  }
  const SNOW = Array.from({ length: 115 }, (_, i) => ({ x: hash(i, 31), y: hash(i, 32), v: 16 + hash(i, 33) * 30, s: 1.3 + hash(i, 34) * 2, p: hash(i, 35) * TAU }));
  function drawSnow() {
    ctx.fillStyle = '#e4f6ff';
    for (const f of SNOW) {
      ctx.globalAlpha = .25 + f.s * .16;
      const y = calm ? f.y * vh : (f.y * vh + clock * f.v) % (vh + 10) - 5;
      ctx.fillRect(f.x * vw + Math.sin(clock * .6 + f.p) * 12, y, f.s, f.s);
    }
    ctx.globalAlpha = 1;
  }

  // ---------- Lời chúc gõ từng chữ ----------
  const text = $('text'), rows = [], cursor = document.createElement('span');
  let total = 0, typed = -1;
  cursor.className = 'cursor';
  (() => {
    const lines = [...window.THIEP.loiChuc, '', window.THIEP.nguoiGui];
    const sr = document.createElement('p');
    sr.className = 'sr'; sr.textContent = lines.join(' ');
    text.before(sr);
    lines.forEach((line, i) => {
      const row = document.createElement('div'), num = document.createElement('b'), p = document.createElement('p');
      const shown = document.createElement('span'), rest = document.createElement('span');
      row.className = i === lines.length - 1 ? 'row sign' : line ? 'row' : 'row gap';
      row.setAttribute('aria-hidden', 'true');
      num.textContent = i + 1; rest.className = 'rest';
      p.append(shown, rest); row.append(num, p); text.append(row);
      // cuối chữ ký là trái tim xanh giống trên đầu khung thư
      if (i === lines.length - 1) p.append(document.querySelector('.name .heart').cloneNode(true));
      const chars = [...line];
      rows.push({ row, num, p, shown, rest, chars, from: total });
      total += chars.length + 1;
    });
  })();
  function type() {
    const n = Math.floor(span(t, [T.type[0], Math.min(T.type[1], T.type[0] + total / 12)]) * total);
    if (n === typed) return;
    typed = n;
    document.body.classList.toggle('read', n >= total);
    let active = rows[0];
    for (const r of rows) {
      const k = clamp(n - r.from, 0, r.chars.length);
      r.shown.textContent = r.chars.slice(0, k).join('');
      r.rest.textContent = r.chars.slice(k).join('');
      r.num.style.visibility = n >= r.from ? 'visible' : 'hidden';
      if (n >= r.from) active = r;
    }
    active.p.insertBefore(cursor, active.rest);
    // Nếu lời chúc dài hơn khung thì tự cuộn theo dòng đang gõ
    const box = text.getBoundingClientRect(), c = cursor.getBoundingClientRect();
    if (c.bottom > box.bottom - 8) text.scrollTop += c.bottom - box.bottom + 12;
  }

  // ---------- Vòng lặp ----------
  let last = 0;
  function frame(now) {
    // theo giờ thật để máy yếu vẫn khớp nhạc; khi ẩn tab thì last được đặt lại
    const dt = last ? Math.min(1.5, (now - last) / 1000) : 0;
    last = now;
    if (!calm) clock += dt;
    if (started) t = calm ? T.end : t + dt;
    // trang vừa mở có thể chưa có kích thước: bỏ qua khung hình này, đừng để vòng lặp chết
    if (!sky.width || !sky.height) return requestAnimationFrame(frame);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(sky, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#e8f8ff';
    for (const s of stars) { ctx.globalAlpha = s.a * (.5 + .5 * Math.sin(clock * 1.7 + s.p)); ctx.fillRect(s.x, s.y, s.r + .6, s.r + .6); }
    ctx.globalAlpha = 1;
    drawMeteor();
    if (!started) drawIntro();
    else {
      drawRider();
      const k = S * dpr, rot = clock * .42;
      ctx.setTransform(k, 0, 0, k, OX * dpr, OY * dpr);
      treeLayer(rot); drawLights(rot); drawBalls(rot); drawStar(); drawTitle(); drawMemes(); drawFriends();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawBurst();
      type();
    }
    drawSnow();
    requestAnimationFrame(frame);
  }

  function begin() {
    t = 0; typed = -1; text.scrollTop = 0; started = true;
    document.body.classList.add('started');
    if (!player.playing) player.start();
  }
  // Lần đầu vào web phải xong đố vui thì hộp quà mới mở được
  let locked = !!(window.THIEP.doVui || []).length, openQuiz;
  const label = () => { $('open').firstElementChild.textContent = locked ? '🎮 Chơi Quiz có quà' : 'Chạm để mở quà 🎁'; $('copy').hidden = !locked; };
  label();
  $('open').addEventListener('click', () => {
    if (locked) { if (!player.playing) player.start(); openQuiz(); return; }
    begin(); $('replay').focus({ preventScroll: true });
  });
  // Quay lại màn hộp quà; bài đang chọn được giữ nguyên cho lần mở sau
  $('replay').addEventListener('click', () => {
    started = false;
    player.start();
    document.body.classList.remove('started', 'read');
    $('open').focus({ preventScroll: true });
  });
  $('mute').addEventListener('click', () => {
    player.mute(!player.muted);
  });

  // ---------- Copy link để mở trên máy tính ----------
  for (const b of [$('copy'), $('booth-lap')]) { let copied = 0; b.addEventListener('click', async () => {
    const link = location.origin + location.pathname;
    let ok = true;
    try { await navigator.clipboard.writeText(link); } catch {
      // trình duyệt trong app chat hay chặn cách trên, thử cách cũ
      const box = document.createElement('textarea');
      box.value = link; box.readOnly = true; box.style.cssText = 'position:fixed;top:0;opacity:0';
      // để cạnh nút: khi có khung đang mở, phần ngoài khung không chọn chữ được
      b.parentElement.append(box); box.select(); box.setSelectionRange(0, link.length);
      ok = document.execCommand('copy'); box.remove(); b.focus({ preventScroll: true });
    }
    b.textContent = ok ? '✅ Đã copy link' : link.replace(/^https?:\/\/|\/$/g, '');
    clearTimeout(copied); copied = setTimeout(() => { b.textContent = '💻 Xem ở lap'; }, ok ? 2500 : 15000);
  }); }

  // ---------- Bảng chọn bài hát ----------
  const dialog = $('songs'), list = $('list');
  const items = player.songs.map((s, i) => {
    const li = document.createElement('li'), b = document.createElement('button');
    const name = document.createElement('strong'), by = document.createElement('small');
    b.type = 'button'; name.textContent = s.ten;
    b.append(name, by); li.append(b); list.append(li);
    b.addEventListener('click', () => { player.choose(i); dialog.close(); });
    return { b, by, s };
  });
  player.onchange = () => {
    items.forEach(({ b, by, s }, i) => {
      b.setAttribute('aria-current', i === player.current);
      by.textContent = s.loi ? 'Không tải được, bạn thử lại nhé' : s.caSi;
    });
    $('pick').title = `Đang chọn: ${player.songs[player.current].ten}`;
    const m = $('mute');
    m.setAttribute('aria-pressed', player.muted); m.setAttribute('aria-label', player.muted ? 'Bật nhạc' : 'Tắt nhạc');
  };
  player.onchange();
  $('pick').addEventListener('click', () => {
    const v = document.querySelector('#quiz-gif video');
    if (v) v.pause(); // đang xem video mà đổi bài thì dừng video để không chồng tiếng
    dialog.showModal();
  });
  // Khung đang mở che hết phần còn lại của trang, nên nút đổi bài được dời vào chính khung đó để luôn bấm được
  const dock = () => (['hint', 'lap', 'quiz', 'mail', 'booth'].map($).find(d => d.open) || document.body).append($('pick'));
  for (const id of ['hint', 'lap', 'quiz', 'mail', 'booth']) $(id).addEventListener('close', dock);
  for (const d of document.querySelectorAll('dialog')) {
    d.querySelector('.close').addEventListener('click', () => d.close());
    d.addEventListener('click', e => { if (e.target === d) d.close(); });
  }

  // ---------- Đố vui mèo meme ----------
  (() => {
    const quiz = window.THIEP.doVui || [], modal = $('quiz'), input = $('answer'), slots = $('slots'), say = $('quiz-status');
    const icon = $('quiz-icon'), gif = $('quiz-gif'), next = $('quiz-next'), form = $('quiz-form'), pick = $('quiz-pick'), skip = $('quiz-skip');
    let at = 0, wrong = 0, solved = false, clap = 0, before = '', clip = null;
    // lấy ngẫu nhiên nhưng không lặp lại câu vừa hiện
    const any = list => { const rest = list.filter(s => s !== before); return before = rest[Math.floor(Math.random() * rest.length)] || list[0]; };
    // hai hình thay nhau để mèo vỗ tay
    function flip(q, ms) {
      clearInterval(clap);
      if (q.anh) { icon.src = q.anh; return; }
      const src = [H[q.hinh], H[q.hinh2]].map(s => s && s.img.toDataURL());
      let n = 0;
      icon.src = src[0];
      if (src[1] && ms && !calm) clap = setInterval(() => { icon.src = src[++n % 2]; }, ms);
    }
    // bỏ dấu, khoảng trắng và không phân biệt hoa thường
    const letters = s => s.normalize('NFD').replace(/đ/gi, 'd').replace(/[^a-z]/gi, '').toUpperCase();
    // Bộ gõ Telex có thể biến "bana" thành "bân" nên nuốt mất một hai chữ, vẫn tính là đúng
    const right = (raw, key) => {
      const got = letters(raw);
      if (got === key) return true;
      if (got === raw.replace(/\s/g, '').toUpperCase() || got.length < key.length - 2) return false;
      let i = 0;
      for (const c of key) if (c === got[i]) i++;
      return i === got.length;
    };
    function draw(text = letters(input.value)) {
      let n = 0;
      slots.replaceChildren(...quiz[at].dapAn.split(' ').map(word => {
        const w = document.createElement('span');
        for (const _ of word) {
          const s = document.createElement('i');
          s.textContent = text[n] || '';
          if (n === text.length) s.className = 'here';
          w.append(s); n++;
        }
        return w;
      }));
    }
    // tải trước video ngay khi hiện câu hỏi; lúc video chạy thì nhạc nền tạm dừng
    function video(q) {
      const v = document.createElement('video');
      v.src = q.video; v.preload = 'auto'; v.playsInline = true; v.controls = true;
      v.addEventListener('play', () => { if (v.isConnected) player.duck(true); });
      for (const e of ['pause', 'ended', 'error']) v.addEventListener(e, () => player.duck(false));
      return v;
    }
    function clear() { if (clip) clip.pause(); gif.replaceChildren(); player.duck(false); }
    function show(i) {
      const q = quiz[at = i];
      wrong = 0; solved = false; input.value = ''; say.textContent = '';
      $('quiz-title').textContent = `${q.anh ? 'Đố vui' : 'Đố vui mèo meme'} (${i + 1}/${quiz.length})`;
      flip(q, 260); icon.hidden = false; icon.className = q.anh ? 'photo' : q.chon ? 'small' : q.xoay ? 'xoay' : '';
      $('hint-open').hidden = !q.goiY; skip.hidden = false;
      icon.alt = q.moTa || 'Hình pixel của một chú mèo meme';
      clip = q.video ? video(q) : null;
      clear(); gif.hidden = true; next.hidden = true; form.hidden = !!q.chon; pick.hidden = !q.chon;
      if (q.chon) {
        const ask = document.createElement('p');
        ask.id = 'quiz-ask'; ask.textContent = q.hoi; pick.setAttribute('aria-labelledby', ask.id);
        pick.replaceChildren(ask, ...q.chon.map((c, k) => {
          const b = document.createElement('button'), key = document.createElement('b');
          b.type = 'button'; key.textContent = 'ABCD'[k] + '.'; b.append(key, c);
          b.addEventListener('click', () => choose(q, c, b));
          return b;
        }));
        pick.querySelector('button').focus();
        return;
      }
      input.setAttribute('aria-label', `Tên mèo, gồm ${q.dapAn.split(' ').map(w => w.length + ' chữ cái').join(' và ')}`);
      draw();
      // điện thoại: để người chơi tự chạm rồi bàn phím mới mở
      if (touch.matches) say.textContent = 'Chạm vào các gạch để gõ'; else input.focus();
    }
    function done() {
      solved = true; skip.hidden = true;
      if (at + 1 === quiz.length) { locked = false; label(); }
      next.textContent = at + 1 < quiz.length ? 'Câu tiếp theo' : 'Nhận quà 🎁';
      next.hidden = false; next.focus({ preventScroll: true });
    }
    function choose(q, c, b) {
      if (c !== q.dapAn) {
        say.textContent = any(window.THIEP.cauSai);
        b.disabled = true;
        pick.classList.remove('shake'); void pick.offsetWidth; pick.classList.add('shake');
        pick.querySelector('button:enabled').focus({ preventScroll: true });
        say.scrollIntoView({ block: 'nearest' }); // máy nhỏ: cuộn cho thấy câu trêu
        return;
      }
      pick.hidden = true;
      win(q.dap);
    }
    function win(line) {
      const q = quiz[at], f = clip || document.createElement('iframe');
      if (!clip) f.src = `https://giphy.com/embed/${q.gif}`; f.title = q.ten || q.dapAn; f.referrerPolicy = 'no-referrer'; f.allowFullscreen = true;
      gif.style.setProperty('--r', q.tiLe); gif.replaceChildren(f);
      icon.hidden = true; gif.hidden = false;
      if (clip) { clip.muted = player.muted; clip.play().catch(() => {}); }
      form.hidden = true; clearInterval(clap);
      say.textContent = `${any(window.THIEP.cauDung)} 🎉\n${line || `Chính là ${q.dapAn}!`}`;
      done();
    }
    input.addEventListener('input', e => {
      const max = quiz[at].dapAn.replace(/ /g, '').length;
      if (!e.isComposing && letters(input.value).length > max) input.value = letters(input.value).slice(0, max);
      say.textContent = ''; draw();
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const key = letters(quiz[at].dapAn);
      if (solved) return;
      if (right(input.value, key)) return win();
      if (!letters(input.value)) say.textContent = 'Bạn điền tên mèo vào chỗ trống nhé.';
      else say.textContent = any(window.THIEP.cauSai) + (++wrong < 3 ? '' : `\nGợi ý: ${quiz[at].dapAn.split(' ').map(w => [...w].map((c, i) => i < wrong - 2 ? c : '_').join(' ')).join('   ')}`);
      slots.classList.remove('shake'); void slots.offsetWidth; slots.classList.add('shake');
      input.focus(); input.select();
    });
    $('hint-open').addEventListener('click', () => { $('hint-text').textContent = quiz[at].goiY; $('hint').showModal(); dock(); });
    $('hint').addEventListener('close', () => { if (!touch.matches) input.focus(); });
    const go = () => at + 1 < quiz.length ? show(at + 1) : modal.close();
    next.addEventListener('click', go);
    // bỏ qua câu cuối thì vẫn được mở quà
    skip.addEventListener('click', () => { if (at + 1 === quiz.length) { locked = false; label(); } go(); });
    // Lỡ đóng giữa chừng thì mở lại ở câu đang dở
    openQuiz = () => {
      for (const q of quiz) if (q.anh) new Image().src = q.anh;
      modal.showModal(); dock(); show(solved ? at + 1 : at); };
    modal.addEventListener('close', () => { clear(); clearInterval(clap); });
  })();

  const openBooth = () => { $('booth').showModal(); dock(); window.Photobooth.open(); };
  // Trên điện thoại, lần đầu bấm vào thì nhắc dùng lap trước; đóng kiểu nào cũng là bỏ qua. Camera chỉ mở sau đó
  let told = !matchMedia('(pointer:coarse)').matches;
  $('booth-open').addEventListener('click', () => { if (told) return openBooth(); told = true; $('lap').showModal(); dock(); });
  $('lap-skip').addEventListener('click', () => $('lap').close());
  $('lap').addEventListener('close', openBooth);

  // ---------- Gửi lời chúc ẩn danh vào Google Form ----------
  const box = window.THIEP.hopThu, wish = $('wish'), send = $('send'), status = $('mail-status');
  $('write').hidden = !(box && box.form && box.o);
  $('write').addEventListener('click', () => { status.textContent = ''; $('mail').showModal(); dock(); if (!touch.matches) wish.focus(); });
  $('mail-form').addEventListener('submit', async e => {
    e.preventDefault();
    const text = wish.value.trim();
    if (!text || send.disabled) return;
    send.disabled = true; status.textContent = 'Đang gửi...';
    try {
      // Google không cho trang khác đọc phản hồi (no-cors), nên chỉ biết được là đã gửi tới nơi hay mất mạng
      await fetch(box.form, { method: 'POST', mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer', body: new URLSearchParams({ [box.o]: text }) });
      wish.value = ''; status.textContent = 'Đã gửi rồi, cảm ơn bạn 🩵';
    } catch {
      status.textContent = 'Chưa gửi được. Bạn kiểm tra mạng rồi bấm gửi lại nhé.';
    }
    send.disabled = false;
  });
  document.addEventListener('visibilitychange', () => { last = 0; player.hidden(document.hidden); });
  addEventListener('resize', resize);
  new ResizeObserver(resize).observe(stage);
  resize();
  requestAnimationFrame(frame);
  player.auto();
})();
