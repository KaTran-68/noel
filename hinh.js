// Nhân vật pixel tự vẽ. Mỗi ký tự là một ô màu, dấu chấm là trong suốt.
window.Hinh = (() => {
  const PAL = {
    o: '#3b3552', w: '#fffaf5', c: '#fbeacb', p: '#ff9fb2', k: '#2a2038', r: '#e8262f', R: '#b3131f',
    t: '#35b5ab', T: '#1d857f', f: '#ffd2ac', n: '#ff9a86', b: '#30222f', y: '#ffd76a', Y: '#fff0b8',
    s: '#a9642f', S: '#7e451c', m: '#c4424a', h: '#9be3ff', H: '#e6f9ff', g: '#5cc4f0',
  };
  const grid = rows => rows.map(r => [...r]);
  const mirror = (rows, odd) => grid(rows.map(r => r + [...r].reverse().join('').slice(odd ? 1 : 0)));
  function stamp(base, rows, x, y) {
    rows.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.' && base[y + j]) base[y + j][x + i] = c; }));
    return base;
  }
  function pad(g, l, r, t = 0) {
    const w = Math.max(...g.map(a => a.length)) + l + r;
    const out = g.map(a => { const row = [...Array(l).fill('.'), ...a]; while (row.length < w) row.push('.'); return row; });
    for (let i = 0; i < t; i++) out.unshift(Array(w).fill('.'));
    return out;
  }
  const swap = (g, map) => g.map(r => r.map(c => map[c] || c));

  const bunny = () => mirror([
    '..ooo....', '.owwwo...', '.owpwo...', '.owpwo...', '.owpwwo..', '..owpwo..', '..owpwooo', '..owwwwww',
    '.owwwwwww', 'owwwwwwww', 'owwwwwwww', 'owwkkwwww', 'owwkkwwwp', 'owppwwwww', '.owwwwwww', '..ooowwww',
    '..orrrrrr', '.owwrrrrr', 'owwowwwww', '.ooowwwww', '..owwwwww', '..owwwwoo', '..owwwo..', '...ooo...',
  ], true);

  const hat = stamp(bunny(), [
    '......RrrrR....', '....RrrrrrrrR..', '...Rrrrrrrrrrww', '..Rrrrrrrrrrrww', '.wwwwwwwwwwww..', '.wwwwwwwwwwww..',
  ], 1, 3);

  let muffs = stamp(bunny(), ['tttttt', 'tttttt'], 5, 6);
  for (const x of [0, 14]) stamp(muffs, ['ttt', 'tTt', 'tTt', 'tTt', 'ttt'], x, 9);
  muffs = swap(muffs, { w: 'c', r: 't' });

  const bow = stamp(bunny(), ['rr..rr', 'rRrrRr', 'rRyyRr', 'rrrrrr', 'r....r'], 9, 5);
  stamp(bow, ['yy'], 8, 17);

  const santaBody = mirror([
    '.......ooooo', '......orrrrr', '.....orrrrrr', '....orrrrrrr', '....orrrrrrr', '...owwwwwwww', '...owwwwwwww', '...offffffff', '...offwwwfff', '...offfkkfff', '...offfkkffn', '...owppffffn', '...owwwwwwww', '...owwwwwwmm', '...owwwwwwww', '....owwwwwww', '..oorrwwwwww', '.orrrrwwwwww', '.orrrrrwwwww', '.orrrrrrrwww', '.obbbbbbbbyy', '.obbbbbbbbyy', '.orrrrrrrrrr', '.owwwwwwwwww', '..obbbbboo..', '..obbbbbbo..',
  ], false);
  const sack = ['...SSS..', '..SsssS.', '.SssssS.', '.SsssssS', 'SssssssS', 'SssssssS', 'SssssssS', '.SssssS.', '..SSSS..'];
  function santa(up) {
    let g = pad(santaBody.map(r => [...r]), 5, 5);
    // bao quà nằm phía sau, nên chỉ tô vào ô trống
    sack.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.' && g[14 + j][26 + i] === '.') g[14 + j][26 + i] = c; }));
    stamp(g, ['.www.', 'wwwww', 'wwwww', '.www.'], 23, 2);
    if (up) stamp(g, ['.ttt...', '.tttt..', '.tttT..', '..www..', '..rrrr.', '...rrrr', '....rrr'], 0, 11);
    else stamp(g, ['ttt....', 'tttw...', 'tttwrr.', '...wrrr', '....rrr'], 0, 13);
    return g;
  }

  function gift(w, h, body, dark, ribbon) {
    const mid = w >> 1, g = [], lid = Math.max(3, h * .28 | 0);
    for (let y = 0; y < h; y++) {
      g.push(Array.from({ length: w }, (_, x) => {
        if (y >= lid && (x === 0 || x === w - 1)) return '.';
        if (Math.abs(x - mid) <= (w > 11 ? 1 : 0)) return ribbon;
        return y === lid || y === h - 1 || x >= w - 2 ? dark : body;
      }));
    }
    const top = Array.from({ length: 3 }, () => Array(w).fill('.'));
    stamp(top, ['yyy.yyy', 'y.yyy.y', '.yyyyy.'], mid - 3, 0);
    return [...top, ...g];
  }

  const heart = grid(['.gg.gg.', 'gHhghhg', 'ghhhhhg', 'ghhhhhg', '.ghhhg.', '..ghg..', '...g...']);

  const FONT = {
    M: ['X...X', 'XX.XX', 'XXXXX', 'X.X.X', 'X...X', 'X...X', 'X...X'], E: ['XXXXX', 'X....', 'X....', 'XXXX.', 'X....', 'X....', 'XXXXX'],
    R: ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X.X..', 'X..X.', 'X...X'], Y: ['X...X', 'X...X', '.X.X.', '..X..', '..X..', '..X..', '..X..'],
    X: ['X...X', 'X...X', '.X.X.', '..X..', '.X.X.', 'X...X', 'X...X'], A: ['.XXX.', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X'],
    S: ['.XXXX', 'X....', 'X....', '.XXX.', '....X', '....X', 'XXXX.'],
  };

  // Vẽ sẵn sprite ra canvas nhỏ để mỗi khung hình chỉ cần một lệnh drawImage
  function bake(g) {
    const w = Math.max(...g.map(r => r.length)), h = g.length, k = 8;
    const c = document.createElement('canvas');
    c.width = w * k; c.height = h * k;
    const x = c.getContext('2d');
    g.forEach((r, j) => r.forEach((ch, i) => { if (PAL[ch]) { x.fillStyle = PAL[ch]; x.fillRect(i * k, j * k, k, k); } }));
    return { grid: g, w, h, img: c };
  }

  return {
    PAL, FONT,
    hat: bake(hat), muffs: bake(muffs), bow: bake(bow), santaUp: bake(santa(true)), santaDown: bake(santa(false)),
    giftRed: bake(gift(15, 12, 'r', 'R', 'Y')), giftGold: bake(gift(9, 8, 'y', 'r', 'r')), giftTeal: bake(gift(12, 10, 't', 'T', 'Y')),
    heart: bake(heart),
  };
})();
