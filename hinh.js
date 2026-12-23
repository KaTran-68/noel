// Nhân vật pixel tự vẽ. Mỗi ký tự là một ô màu, dấu chấm là trong suốt.
window.Hinh = (() => {
  const PAL = {
    o: '#3b3552', w: '#fffaf5', c: '#fbeacb', p: '#ff9fb2', k: '#2a2038', r: '#e8262f', R: '#b3131f',
    t: '#35b5ab', T: '#1d857f', f: '#ffd2ac', n: '#ff9a86', b: '#30222f', y: '#ffd76a', Y: '#fff0b8',
    s: '#a9642f', S: '#7e451c', m: '#c4424a', h: '#9be3ff', i: '#dbe8fb', j: '#a4bde6', P: '#ff7fa3', e: '#e3ab33', v: '#a3a5b5', V: '#74768a', u: '#34364a', U: '#8c93bd', F: '#e2a67e', L: '#b9d6ea', C: '#86adc9', d: '#c98d55', D: '#8d5c36', a: '#ecca8f', H: '#e6f9ff', g: '#5cc4f0',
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

  function outline(g) {
    const filled = g.map(r => r.map(c => c !== '.'));
    g.forEach((r, y) => r.forEach((c, x) => {
      if (c === '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => filled[y + j] && filled[y + j][x + i])) r[x] = 'o';
    }));
    return g;
  }

  const bunny = () => mirror([
    '..ooo....', '.owwwo...', '.owpwo...', '.owpwo...', '.owpwwo..', '..owpwo..', '..owpwooo', '..owwwwww',
    '.owwwwwww', 'owwwwwwww', 'owwwwwwww', 'owwkkwwww', 'owwkkwwwp', 'owppwwwww', '.owwwwwww', '..ooowwww',
    '..orrrrrr', '.owwrrrrr', 'owwowwwww', '.ooowwwww', '..owwwwww', '..owwwwoo', '..owwwo..', '...ooo...',
  ], true);

  const hat = stamp(bunny(), [
    '......RrrrR....', '....RrrrrrrrR..', '...Rrrrrrrrrrww', '..Rrrrrrrrrrrww', '.wwwwwwwwwwww..', '.wwwwwwwwwwww..',
  ], 1, 3);

  // Cún tai cụp, đốm nâu quanh mắt, thè lưỡi
  const dog = pad(mirror(['...oooooo', '.oocccccc', 'osscccccc', 'osscccccc', 'osscccccc', 'ossckkccc', 'ossckkckk', 'ossppccck', 'oosppcckc', '.oocccccm', '..ooocccc', '..otttttt', '.occttttt', 'occoccccc', '.oooccccc', '..occcccc', '..occccoo', '..occco..', '...ooo...'], true), 0, 3);
  stamp(dog, ['.sss', 'ssss', 'skks', 'skks'], 10, 3);
  stamp(dog, ['.oo.', 'osso', 'oso.', 'so..'], 15, 11);

  // Mèo xanh nhạt, nơ hồng, đeo chuông
  const CAT = ['.oo......', 'oiio.....', 'oipio....', 'oippioooo', 'oiiiiiiii', 'oiiiiiiii', 'oiikkiiii', 'oiikkiiip', 'oppiiiiki', '.oiiiiiii', '..oooiiii', '..orrrrrr', '.oiirrrrr', 'oiioiiiii', '.oooiiiii', '..oiiiiii', '..oiiiioo', '..oiiio..', '...ooo...'];
  const kitty = pad(mirror(CAT, true), 0, 3);
  stamp(kitty, ['j.j.j', '..j..'], 6, 4);
  stamp(kitty, ['PP.PP', 'PPyPP', 'PP.PP'], 11, 1);
  stamp(kitty, ['yy', 'yy'], 8, 12);
  stamp(kitty, ['.oo.', 'oijo', '.oio', '.oio', 'oio.', 'io..'], 15, 9);

  // ---------- Mèo meme (tự vẽ lại kiểu pixel) ----------
  const recolor = (g, map) => g.map(r => r.map(c => map[c] || c));
  // Banana Cat: mèo mít ướt mặc đồ quả chuối
  const banana = mirror(['.......oS', '.......oS', '......oyy', '.....oyyy', '....oyyyy', '...oyyyyy', '..oyyyyyy', '..oyywwww', '.oyywwwww', '.oywkkwww', '.oywkkwwp', '.oywhwwkk', '.oyyhwwmm', '.oyyywwww', '..oyyyyyy', '..oyyyyyy', '..oyyyyyy', '...oyyyyy', '...owwoyy', '....oo.oo'], true);
  banana.forEach((r, y) => { if (y > 2 && y < 18) for (let x = 9; x < 17; x++) if (r[x] === 'y' && (r[x + 1] === 'o' || r[x + 2] === 'o')) r[x] = 'e'; });
  // OIIA Cat: mèo xám trắng há miệng xoay tròn
  const oiia = recolor(mirror(CAT, true), { i: 'v', r: 'v' });
  stamp(oiia, ['V.V.V', '..V..'], 6, 4);
  stamp(oiia, ['wwwww', 'wkkkw', '.mmm.'], 6, 7);
  stamp(oiia, ['p'], 8, 7);
  stamp(oiia, ['.www.', 'wwwww', 'wwwww', '.www.'], 6, 11);
  // Mèo con trắng đội mũ tai thỏ
  const hatcat = pad(recolor(mirror(CAT, true), { i: 'w', r: 'w' }), 2, 2, 5);
  stamp(hatcat, ['..ooo.....ooo..', '.oPPPo...oPPPo.', '.oPwPo...oPwPo.', '.oPwPo...oPwPo.', '.oPwPo...oPwPo.', '.oPPPPoooPPPPo.', 'oPPPPPPPPPPPPPo', 'oPPPPPPPPPPPPPo', 'oPPPPPPPPPPPPPo', 'oPPwwwwwwwwwPPo'], 3, 0);
  stamp(hatcat, ['PPP'], 9, 16);
  stamp(hatcat, ['.oo.', 'owwo', '.owo', '.owo', 'owo.', 'wo..'], 17, 14);
  // Mèo đen cười hở răng, vỗ tay
  function clapcat(together) {
    const g = recolor(mirror(CAT, true), { i: 'u', r: 'u', p: 'u', o: 'U', k: 'y' });
    stamp(g, ['y', 'y'], 3, 6); stamp(g, ['k', 'k'], 4, 6); stamp(g, ['k', 'k'], 12, 6); stamp(g, ['y', 'y'], 13, 6);
    stamp(g, ['..p..', 'kkkkkkkkk'.slice(0, 5)], 6, 7);
    stamp(g, ['kwwwwwwwk', '.kwkwkwk.', '..kkkkk..'], 4, 8);
    if (together) stamp(g, ['.ff.ff.', 'ffffFff', 'ffffFff', '.ffFff.'], 5, 12);
    else stamp(g, ['.ff.......ff.', 'ffff.....ffff', 'ffff.....ffff', '.ff.......ff.'], 2, 12);
    return g;
  }
  const cloud = mirror(['...oooo.....', '..oLLLLooo..', '.oLLLLLLLLoo', 'oLLLLLLLLLLL', 'oCCLLLLCCLLL', '.ooCCCCCCCCC', '...ooooooooo'], false);

  // Ụ tuyết phủ trước chân mấy mèo meme
  const mound = mirror(['......HH.HHH', '...HHwwHwwww', '.HHwwwwwwwww', 'Hwwwwwwwwwww', 'iiHwwwwwHwww', '.LiiiHHiiiHH', '...LLLLLLLLL'], false);

  const sack = ['...SSS..', '..SsssS.', '.SssssS.', '.SsssssS', 'SssssssS', 'SssssssS', 'SssssssS', '.SssssS.', '..SSSS..'];
  // Gấu con quàng khăn, cầm kẹo gậy
  function bear(up) {
    const g = pad(mirror(['..ooo.....', '.odddo....', '.odcddoooo', '.odddddddd', '..oddddddd', '.odddddddd', '.oddkkdddd', '.oddkkdccc', '.oddppcckk', '.oddppcccc', '.odddddccc', '..oddddddd', '..orrrrrrr', '.oorrrrrrr', 'odddoddddd', 'odddodcccc', 'oddoddcccc', '.ooodccccc', '..oddccccc', '..oddccccc', '..odddcccc', '..odddddoo', '..odddddo.', '...ooooo..'], false), 3, 4);
    stamp(g, ['rRr', '.rr', '.Rr', '.rr'], 14, 13);
    stamp(g, ['.wr.', 'r..w', 'w..r', 'r...', 'w...', 'r...', 'w...', 'r...', 'w...'], 22, 8);
    if (up) {
      for (let y = 13; y < 18; y++) for (let x = 3; x < 7; x++) g[y][x] = '.';
      stamp(g, ['.oo....', 'oddo...', 'odddo..', '.odddoo', '..odddd', '...oodd', '.....oo'], 0, 9);
    }
    return g;
  }

  // Ông già Noel cưỡi tuần lộc, nhìn ngang, hướng sang phải; hai dáng chân để phi
  function rider(stretch) {
    const g = Array.from({ length: 26 }, () => Array(38).fill('.'));
    const put = (x, y, ...rows) => stamp(g, rows, x + 2, y + 1);
    const legs = stretch
      ? [[[9, 19], [8, 20], [7, 21], [6, 22]], [[11, 19], [11, 20], [10, 21], [9, 22]], [[19, 19], [20, 20], [21, 21], [22, 22]], [[17, 19], [18, 20], [19, 21], [19, 22]]]
      : [[[8, 19], [8, 20], [9, 21], [10, 22]], [[10, 19], [11, 20], [12, 21], [13, 22]], [[19, 19], [19, 20], [18, 21], [17, 22]], [[17, 19], [16, 20], [15, 21], [15, 22]]];
    legs.forEach((l, n) => l.forEach(([x, y], i) => put(x, y, i === 3 || n % 2 ? 'DD' : 'dd')));
    put(3, 6, ...sack.map(r => r.replace(/s/g, 't').replace(/S/g, 'T')));
    put(6, 13, 'cc.', 'ccd');
    put(8, 14, '.dddddddddddd.', 'dddddddddddddd', 'dddddddddddddd', 'ddcccccccccddd', '.cccccccccccc.');
    put(20, 10, '..dddd', '.ddddd', '.ddddd', 'dddddd', 'ddddd.');
    put(20, 6, 'DD', '.D');
    put(22, 6, '.dddddd...', 'ddddddddd.', 'dddkkdddrr', 'dddddddcrr', '.ddddccc..');
    put(21, 0, 'a..a..a.a', 'a.a...a.a', 'aaa...aaa', '.aa...aa.', '..a...a..', '..a...a..');
    put(11, 14, 'rrrrrrrr', 'rrrrrrrr', 'yyyyyyyy');
    put(10, 0, '...rrr...', '..rrrrr..', '.rrrrrrr.', 'wwwwwwwww');
    put(8, 1, 'ww', 'ww');
    put(11, 4, 'ffffkff.', 'fffffffn', 'wwwwwwww', '.wwwwwww');
    put(10, 8, '.rrrwwwww..', 'rrrrrwwwrr.', 'rrrrrrrrrrt', 'bbbbbyybb.t', 'rrrrrrrr...', 'wwwwwwww...');
    put(14, 13, 'rrr..', '.rrr.', '..bbb', '..bbbb');
    // viền tối quanh hình cho nổi trên nền sao
    return outline(g);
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

  // Đồ đội trong photobooth; ax, ay là điểm giữa vành, đặt lên trán
  const frameOf = rows => outline(pad([...grid(rows), Array(rows[0].length).fill('.')], 1, 1, 1));
  const santa = frameOf(['.......rrrr.......', '.....rrrrrrrr.....', '....rrrrrrrrrr....', '...rrrrrrrrrrRr...', '...rrrrrrrrRRrRww.', '..rrrrrrrrrRR.wwww', '..rrrrrrrrrrRRwwww', '..rrrrrrrrrrrR.ww.', '..rrrrrrrrrrrRR...', '.wwwwwwwwwwwwwww..', 'wwwwwwwwwwwwwwwww.', 'wwwwwwwwwwwwwwiii.', '.iwwwiwwwwiwwiii..']);
  const antler = frameOf(mirror(['dd...dd.....', 'dd...dd.....', '.dd..dd..dd.', '.ddd.dd.ddd.', '..ddddddd...', '....ddddd...', '......ddd...', '.......ddd..', '......rrrrrr', '....rrrr....'], false).map(r => r.join('')));
  const nose = mirror(['..rr', '.rrr', 'rwrr', 'rrrr', 'rrrr', 'rrrr', '.RRr', '..RR'], false);
  stamp(nose, ['rrrr'], 4, 2);

  const ears = frameOf(mirror(['...PPP.....', '..PPPPP....', '..PPwPP....', '..PPwwPP...', '..PPwwPP...', '..PPwwPP...', '...PPwwPP..', '...PPwwPP..', '...PPwwPP..', '....PPwPP..', '....PPPPPPP', '..PPPPPPPPP', '..PPPP.....'], false).map(r => r.join('')));
  // Dấu cách trong hình là chỗ khoét: không tô màu, cũng không vẽ viền
  const beard = frameOf(mirror(['w.........', 'ww........', 'www..wwwww', 'wwwwwwwwww', 'wwwwww    ', 'wwwwwww   ', 'wwwwwwwwww', '.wwwwwiwww', '.wwiwwwwww', '..wwwwwiww', '..wwwiwwww', '...wwwwwww', '....wwwiww', '......wwww', '........ww'], true).map(r => r.join('')));
  // Mặt nạ mèo chuối: khoét chỗ cho khuôn mặt, có hai hàng nước mắt
  const hood = (() => {
    const g = Array.from({ length: 41 }, (_, j) => Array.from({ length: 27 }, (_, i) => {
      const x = i - 13, y = j - 24, a = Math.abs(x);
      if (Math.hypot(x / 8.4, (y - 1.5) / 9.8) < 1) return (a === 4 || a === 5) && y > 1 && y < 6 + a % 2 ? 'h' : ' ';
      if (y < -19) return a < 2 ? 'S' : '.';
      const half = y < 0 ? 12 * Math.sqrt(Math.max(0, 1 - (y / 20) ** 2)) + .6 : 12.4 - Math.max(0, y - 9) * .6;
      return a > half || y > 14 ? '.' : x > half - 3 ? 'e' : 'y';
    }));
    return outline(g);
  })();

  const heart = grid(['.gg.gg.', 'gHhghhg', 'ghhhhhg', 'ghhhhhg', '.ghhhg.', '..ghg..', '...g...']);

  const FONT = {
    M: ['X...X', 'XX.XX', 'XXXXX', 'X.X.X', 'X...X', 'X...X', 'X...X'], E: ['XXXXX', 'X....', 'X....', 'XXXX.', 'X....', 'X....', 'XXXXX'],
    R: ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X.X..', 'X..X.', 'X...X'], Y: ['X...X', 'X...X', '.X.X.', '..X..', '..X..', '..X..', '..X..'],
    X: ['X...X', 'X...X', '.X.X.', '..X..', '.X.X.', 'X...X', 'X...X'], A: ['.XXX.', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X'],
    S: ['.XXXX', 'X....', 'X....', '.XXX.', '....X', '....X', 'XXXX.'],
    D: ['XXXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'XXXX.'], N: ['X...X', 'XX..X', 'XX..X', 'X.X.X', 'X..XX', 'X..XX', 'X...X'],
    G: ['.XXX.', 'X...X', 'X....', 'X.XXX', 'X...X', 'X...X', '.XXX.'], I: ['XXXXX', '..X..', '..X..', '..X..', '..X..', '..X..', 'XXXXX'],
    H: ['X...X', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X'], O: ['.XXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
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
    hat: bake(hat), banana: bake(banana), oiia: bake(oiia), hatcat: bake(hatcat), clapA: bake(clapcat(false)), clapB: bake(clapcat(true)), cloud: bake(cloud), mound: bake(mound),
    dog: bake(dog), kitty: bake(kitty), bearUp: bake(bear(true)), bear: bake(bear(false)),
    giftRed: bake(gift(15, 12, 'r', 'R', 'Y')), giftGold: bake(gift(9, 8, 'y', 'r', 'r')), giftTeal: bake(gift(12, 10, 't', 'T', 'Y')),
    riderA: bake(rider(true)), riderB: bake(rider(false)),
    heart: bake(heart),
    mu: { ...bake(santa), ax: 9.5, ay: 13 }, sung: { ...bake(antler), ax: 13, ay: 10 }, mui: { ...bake(nose), ax: 4, ay: 4 },
    tai: { ...bake(ears), ax: 12, ay: 12 }, rau: { ...bake(beard), ax: 10.5, ay: 2.2 }, chuoi: { ...bake(hood), ax: 13.5, ay: 24 },
  };
})();
