// Photobooth Giáng sinh: chụp 4 tấm, đội mũ theo mặt, ghép thành dải ảnh. Mọi thứ chạy ngay trên máy, không gửi ảnh đi đâu.
window.Photobooth = (() => {
  const $ = id => document.getElementById(id), H = window.Hinh;
  const modal = $('booth'), video = $('booth-video'), say = $('booth-status'), out = $('booth-out');
  const MAX = 4, PW = 880, PH = 660, sleep = ms => new Promise(r => setTimeout(r, ms));
  const phone = matchMedia('(pointer:coarse)');
  // iPhone, iPad (iPad tự nhận là máy Mac nhưng có cảm ứng)
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  let shots = [], stream = null, run = 0, drawn = 0, file = null, frame = 'do', hat = 'noel', noHat = false, nen = 'that', noNen = false, redo = -1, mau = 'goc', theo = true, chu = 'MERRY XMAS';
  // cần tách người khi đổi nền, hoặc khi tô màu mà nền giữ nguyên màu (theo = false)
  const apart = () => !theo && mau !== 'goc', need = () => nen !== 'that' || apart();

  // ---------- Tìm khuôn mặt (thư viện MediaPipe, chỉ tải khi mở photobooth) ----------
  const LIB = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21';
  const MODEL = 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite';
  const CUTTER = 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/1/selfie_segmenter.tflite';
  // tải một lần; mất mạng thì lần sau thử lại
  const lazy = make => { let p = null; return () => p || (p = make().catch(e => { p = null; throw e; })); };
  const soon = p => Promise.race([p, sleep(25000).then(() => { throw new Error('timeout'); })]);
  const loadLib = lazy(async () => {
    const lib = await import(`${LIB}/vision_bundle.mjs`);
    return { lib, wasm: await lib.FilesetResolver.forVisionTasks(`${LIB}/wasm`) };
  });
  // chạy bằng CPU: bản GPU từng cho kết quả sai trên iPhone
  const tool = (name, modelAssetPath, more) => lazy(async () => {
    const { lib, wasm } = await loadLib();
    return lib[name].createFromOptions(wasm, { baseOptions: { modelAssetPath, delegate: 'CPU' }, runningMode: 'IMAGE', ...more });
  });
  const loadFinder = tool('FaceDetector', MODEL, { minDetectionConfidence: .5 });
  const loadCutter = tool('ImageSegmenter', CUTTER, { outputConfidenceMasks: true, outputCategoryMask: false });
  // Tách người khỏi nền trong đúng vùng ảnh sẽ in
  async function cutOut(shot) {
    const ai = await soon(loadCutter()), c = document.createElement('canvas');
    c.width = PW; c.height = PH;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(shot.src, shot.cx, shot.cy, shot.cw, shot.ch, 0, 0, PW, PH);
    const res = ai.segment(c), m = res.confidenceMasks[res.confidenceMasks.length - 1], a = m.getAsFloat32Array(), mw = m.width, mh = m.height;
    const px = g.getImageData(0, 0, PW, PH), k = PW / shot.cw;
    // vùng đầu quanh mỗi khuôn mặt luôn được giữ, kẻo tóc đen lẫn vào nền tối rồi mất
    const heads = (shot.faces || []).map(f => { const c = Math.cos(f.tilt), s = Math.sin(f.tilt), r = f.size * k; return { x: (f.x - shot.cx) * k + s * r * .08, y: (f.y - shot.cy) * k - c * r * .08, c, s, r }; });
    for (let y = 0, i = 0; y < PH; y++) for (let x = 0; x < PW; x++, i++) {
      let v = Math.max(0, Math.min(1, (a[Math.floor(y * mh / PH) * mw + Math.floor(x * mw / PW)] - .35) / .45));
      if (v < 1) for (const h of heads) {
        const dx = x - h.x, dy = y - h.y, e = Math.hypot((dx * h.c + dy * h.s) / (h.r * .5), (dy * h.c - dx * h.s) / (h.r * .64));
        if (e < 1) v = Math.max(v, Math.min(1, (1 - e) / .12));
      }
      px.data[i * 4 + 3] = v * v * (3 - 2 * v) * 255;
    }
    res.close(); g.putImageData(px, 0, 0); shot.cut = c;
  }
  async function findFaces(shot) {
    const ai = await soon(loadFinder());
    const { width: w, height: h } = shot.src;
    shot.faces = ai.detect(shot.src).detections.map(d => {
      const [a, b] = d.keypoints.slice(0, 2).sort((p, q) => p.x - q.x), nose = d.keypoints[2];
      return { x: (a.x + b.x) / 2 * w, y: (a.y + b.y) / 2 * h, tilt: Math.atan2((b.y - a.y) * h, (b.x - a.x) * w), size: d.boundingBox.width, nx: nose.x * w, ny: nose.y * h };
    });
    // ảnh chọn từ máy thường là ảnh dọc: cắt sao cho mắt nằm hơi dưới giữa để còn chỗ cho mũ
    if (shot.free && shot.faces.length) {
      const mid = k => shot.faces.reduce((s, f) => s + f[k], 0) / shot.faces.length;
      place(shot, mid('x') - shot.cw / 2, mid('y') - shot.ch * .56);
    }
  }
  function place(s, x, y) {
    s.cx = Math.max(0, Math.min(s.src.width - s.cw, x)); s.cy = Math.max(0, Math.min(s.src.height - s.ch, y));
  }
  function makeShot(img, w, h, free) {
    const c = document.createElement('canvas'), g = c.getContext('2d');
    if (free) { // giữ cả ảnh, chọn vùng cắt sau
      const k = Math.min(1, 1600 / Math.max(w, h));
      c.width = Math.round(w * k); c.height = Math.round(h * k);
      g.drawImage(img, 0, 0, c.width, c.height);
    } else { // khung camera: cắt đúng phần đang thấy, lật như soi gương
      const k = Math.max(PW / w, PH / h);
      c.width = PW; c.height = PH;
      g.translate(PW, 0); g.scale(-1, 1);
      g.drawImage(img, (PW - w * k) / 2, (PH - h * k) / 2, w * k, h * k);
    }
    const cw = Math.min(c.width, c.height * PW / PH), s = { src: c, free, faces: null, cw, ch: cw * PH / PW };
    place(s, (c.width - s.cw) / 2, (c.height - s.ch) * .3);
    return s;
  }

  // ---------- Camera ----------
  function stopCam() {
    run++;
    if (stream) for (const k of stream.getTracks()) k.stop();
    stream = null; video.srcObject = null;
    $('booth-count').textContent = ''; $('booth-dots').textContent = '';
  }
  function blocked(e) {
    $('booth-cam').classList.remove('live'); $('booth-shoot').hidden = true; $('booth-retry').hidden = false;
    const why = e && e.name === 'NotFoundError' ? 'Máy này không có camera.' : e && e.name === 'NotReadableError' ? 'Camera đang được ứng dụng khác dùng.' : 'Chưa mở được camera.';
    $('booth-note').textContent = '🙈 ' + why;
    say.textContent = e && e.name === 'NotFoundError' ? 'Bạn bấm Chọn ảnh nhé.'
      : 'Đang mở trong Zalo hay Messenger? Bấm nút ⋯ rồi chọn mở bằng Chrome hoặc Safari. Hoặc dùng nút bên dưới để thêm ảnh.';
  }
  async function camera() {
    stopCam();
    const me = run;
    $('booth-cam').hidden = false; $('booth-done').hidden = true; $('booth-more').hidden = false;
    $('booth-shoot').textContent = redo < 0 ? 'Chụp 4 tấm 📸' : `Chụp lại tấm ${redo + 1} 📸`; $('booth-keep').hidden = redo < 0;
    $('booth-cam').classList.remove('live'); $('booth-shoot').hidden = false; $('booth-shoot').disabled = true; $('booth-retry').hidden = true;
    $('booth-note').textContent = '📷 Đang mở camera...'; say.textContent = 'Nếu máy hỏi quyền camera, bạn bấm Cho phép nhé.';
    // có trình duyệt trong app chat không trả lời luôn, nên chờ lâu thì cũng chỉ cách khác
    const slow = setTimeout(() => { if (me === run) blocked(); }, 15000);
    try {
      const got = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } } });
      if (me !== run) { for (const k of got.getTracks()) k.stop(); return; }
      stream = got; video.srcObject = got;
      await video.play();
      if (me !== run) return;
      $('booth-cam').classList.add('live'); $('booth-note').textContent = '';
      $('booth-shoot').hidden = false; $('booth-shoot').disabled = false; $('booth-retry').hidden = true;
      say.textContent = 'Chừa chút chỗ trên đầu để đội mũ nha.';
    } catch (e) { if (me === run) blocked(e); } finally { clearTimeout(slow); }
  }
  // Nhận ảnh mới: thay đúng tấm đang chụp lại, nếu không thì là loạt ảnh mới
  function take(got, more) {
    shots = redo >= 0 ? shots.map((s, i) => i === redo ? got[0] : s) : more ? [...shots, ...got] : got;
    redo = -1; stopCam();
  }
  async function shoot() {
    if (!stream || $('booth-shoot').disabled) return;
    const me = run, count = $('booth-count'), cam = $('booth-cam'), got = [], many = redo < 0 ? MAX : 1;
    $('booth-shoot').disabled = true; $('booth-more').hidden = true; $('booth-keep').hidden = true; say.textContent = '';
    for (let i = 0; i < many; i++) {
      $('booth-dots').textContent = redo < 0 ? `${i + 1}/${MAX}` : `Tấm ${redo + 1}`;
      for (let n = 3; n; n--) { count.textContent = n; await sleep(i ? 750 : 900); if (me !== run) return; }
      count.textContent = '';
      got.push(makeShot(video, video.videoWidth, video.videoHeight, false));
      cam.classList.remove('flash'); void cam.offsetWidth; cam.classList.add('flash');
      await sleep(550); if (me !== run) return;
    }
    take(got); result();
  }

  // ---------- Ảnh chọn từ máy ----------
  async function add(input) {
    const files = [...input.files].slice(0, redo < 0 ? MAX - shots.length : 1), me = run;
    input.value = '';
    if (!files.length) return;
    let bad = 0;
    const got = [];
    for (const f of files) {
      const url = URL.createObjectURL(f), img = new Image();
      try { img.src = url; await img.decode(); got.push(makeShot(img, img.naturalWidth, img.naturalHeight, true)); } catch { bad++; }
      URL.revokeObjectURL(url);
    }
    if (!modal.open || me !== run) return;
    if (!got.length) { say.textContent = 'Không đọc được ảnh này, bạn thử ảnh khác nhé.'; return; }
    take(got, true); result(bad);
  }

  // ---------- Ghép dải ảnh ----------
  const FRAMES = {
    do: { bg: '#b3131f', dot: '#d8303b', line: '#fff0b8', text: '#fff0b8', sub: '#ffd9c9' },
    dem: { bg: '#071c33', dot: '#cfeaff', line: '#9be3ff', text: '#9be3ff', sub: '#e6f9ff' },
    keo: { bg: '#fffaf5', dot: '#f3d9cf', line: '#e8262f', text: '#e8262f', sub: '#1d857f', candy: true },
  };
  const sprite = (g, s, x, y, h) => g.drawImage(s.img, x, y, h * s.w / s.h, h);
  function pixelText(g, str, cx, y, k) {
    let x = cx - ([...str].reduce((s, c) => s + (c === ' ' ? 4 : 6), 0) - 1) * k / 2;
    for (const c of str) {
      if (c !== ' ') H.FONT[c === 'Á' ? 'A' : c].forEach((r, j) => [...r].forEach((p, i) => { if (p === 'X') g.fillRect(x + i * k, y + j * k, k, k); }));
      if (c === 'Á') { g.fillRect(x + 3 * k, y - 3 * k, k, k); g.fillRect(x + 2 * k, y - 2 * k, k, k); } // dấu sắc
      x += (c === ' ' ? 4 : 6) * k;
    }
  }
  // w: bề ngang so với cỡ mặt; up: đặt cao hơn mắt bao nhiêu; mui: gắn ở mũi thay vì ở mắt
  const DO = {
    noel: [{ s: H.mu, w: 1.5, up: .38 }],
    rau: [{ s: H.rau, w: 1.15, mui: true }, { s: H.mu, w: 1.5, up: .38 }],
    sung: [{ s: H.mui, w: .26, mui: true }, { s: H.sung, w: 1.85, up: .5 }],
    tho: [{ s: H.tai, w: 1.65, up: .48 }],
    chuoi: [{ s: H.chuoi, w: 1.72, up: 0 }],
  };
  function wear(g, f, k) {
    for (const { s, w, up = 0, mui } of DO[hat]) {
      const u = f.size * w / s.w;
      g.save(); g.scale(k, k); g.translate(mui ? f.nx : f.x, mui ? f.ny : f.y); g.rotate(f.tilt);
      g.drawImage(s.img, -s.ax * u, -f.size * up - s.ay * u, s.w * u, s.h * u);
      g.restore();
    }
  }
  // ---------- Màu ảnh ----------
  // Safari không có ctx.filter nên tự tính từng điểm ảnh.
  // m: ma trận trộn màu, add: cộng thêm, con: tương phản, vig: tối góc, fog: trắng góc, grain: hạt phim, side: ánh đèn hai bên, scan: sọc màn hình
  const sat = (k, [r, g, b] = [1, 1, 1]) => { const L = [.3, .59, .11]; return [r, g, b].flatMap((v, i) => L.map((l, j) => v * (l * (1 - k) + (i === j ? k : 0)))); };
  const MAU = {
    goc: null,
    vintage: { m: [.66, .34, .08, .19, .72, .08, .14, .26, .42], add: [26, 14, 2], con: .92, vig: .38, grain: 16 },
    tuyet: { m: sat(.8, [.92, 1, 1.07]), add: [0, 8, 20], con: .98, fog: .4 },
    cyber: { m: sat(1.1, [.8, .62, .88]), add: [2, -6, 22], con: 1.2, vig: .3, side: [[78, -26, 58], [-58, 44, 74]], scan: .1 },
    am: { m: sat(1.08, [1.06, 1, .86]), add: [12, 5, -4], con: 1.02, vig: .2 },
    phim: { m: sat(0), add: [4, 4, 4], con: 1.2, vig: .4, grain: 20 },
  };
  const noise = Float32Array.from({ length: 8191 }, () => Math.random() - .5);
  function tint(g, x0, y0, w, h) {
    const F = MAU[mau];
    if (!F) return;
    const { m, add, con, vig = 0, fog = 0, grain = 0, side, scan = 0 } = F, px = g.getImageData(x0, y0, w, h), d = px.data, line = Math.max(3, Math.round(h / 165));
    const left = Float32Array.from({ length: w }, (_, x) => (1 - x / w) ** 1.5), rest = Float32Array.from({ length: w }, (_, x) => (x / w) ** 1.5);
    for (let y = 0, i = 0, n = 0; y < h; y++) {
      const v = (y / h - .5) * 2, dim = scan && y % (line * 2) < line ? 1 - scan : 1;
      for (let x = 0; x < w; x++, i += 4, n++) {
        if (!d[i + 3]) continue;
        const u = (x / w - .5) * 2, e = Math.max(0, u * u + v * v - .35), r = d[i], a = d[i + 1], b = d[i + 2];
        const lit = side ? (.25 + (r + a + b) / 765 * .75) : 0, gr = grain ? noise[n % 8191] * grain : 0, dark = (1 - vig * e * .6) * dim, white = Math.min(.8, fog * e * .6);
        for (let k = 0; k < 3; k++) {
          let c = m[k * 3] * r + m[k * 3 + 1] * a + m[k * 3 + 2] * b + add[k];
          if (side) c += (side[0][k] * left[x] + side[1][k] * rest[x]) * lit;
          c = ((c - 128) * con + 128 + gr) * dark;
          d[i + k] = c + (255 - c) * white;
        }
      }
    }
    g.putImageData(px, x0, y0);
  }
  function strip() {
    const F = FRAMES[frame], W = 1000, M = (W - PW) / 2, TOP = 96, GAP = 46, n = shots.length;
    const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: mau !== 'goc' });
    c.width = W; c.height = TOP + n * PH + (n - 1) * GAP + 290;
    g.fillStyle = F.bg; g.fillRect(0, 0, W, c.height);
    // chấm tuyết rải đều nhưng không đều tăm tắp, chừa vùng chữ kẻo trông như dấu
    g.fillStyle = F.dot;
    for (let i = 0; i < c.height / 9; i++) { const a = Math.sin(i * 12.9898) * 43758.5453, r = a - Math.floor(a), z = 5 + i % 3 * 3, x = r * W, y = i * 9 - c.height; if (y > -265 && y < -50 && x > 160 && x < 840) continue; g.fillRect(x, i * 9, z, z); }
    if (F.candy) {
      g.save(); g.beginPath(); g.rect(0, 0, 26, c.height); g.rect(W - 26, 0, 26, c.height); g.clip();
      g.strokeStyle = F.line; g.lineWidth = 24;
      g.beginPath(); for (let y = -W; y < c.height + W; y += 68) { g.moveTo(-20, y + 46); g.lineTo(46, y - 20); g.moveTo(W - 46, y - 20); g.lineTo(W + 20, y + 46); } g.stroke(); g.restore();
    }
    // dây đèn phía trên
    g.strokeStyle = frame === 'keo' ? '#1d857f' : '#0b3b36'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 14);
    for (let i = 0; i < 5; i++) g.quadraticCurveTo(i * 200 + 100, 78, i * 200 + 200, 14);
    g.stroke();
    ['#ffd76a', '#9be3ff', '#ff7fa3', '#35b5ab', '#ffd76a', '#ff9a86', '#9be3ff', '#ffd76a', '#ff7fa3', '#35b5ab'].forEach((col, i) => { g.fillStyle = col; g.fillRect(i * 100 + 38, 46, 24, 32); g.fillStyle = '#ffffffaa'; g.fillRect(i * 100 + 42, 50, 7, 10); });
    const pals = [H.banana, H.hatcat, H.clapA, H.bearUp];
    shots.forEach((s, i) => {
      const y = TOP + i * (PH + GAP), k = PW / s.cw;
      g.fillStyle = F.line; g.fillRect(M - 9, y - 9, PW + 18, PH + 18);
      g.save(); g.beginPath(); g.rect(M, y, PW, PH); g.clip();
      const swapped = nen !== 'that' && s.cut, dress = (g, x, y) => {
        if (hat !== 'khong') { g.translate(x - s.cx * k, y - s.cy * k); g.imageSmoothingEnabled = false; for (const f of s.faces || []) wear(g, f, k); }
      };
      if (swapped) { g.imageSmoothingEnabled = false; g.drawImage(window.CanhNen(nen), M, y, PW, PH); g.imageSmoothingEnabled = true; }
      else g.drawImage(s.src, s.cx, s.cy, s.cw, s.ch, M, y, PW, PH);
      if (apart() && s.cut) { // tô màu riêng người và đồ đội, rồi mới đặt lên nền
        const c2 = document.createElement('canvas'), g2 = c2.getContext('2d', { willReadFrequently: true });
        c2.width = PW; c2.height = PH; g2.drawImage(s.cut, 0, 0);
        dress(g2, 0, 0); g2.setTransform(1, 0, 0, 1, 0, 0);
        tint(g2, 0, 0, PW, PH); g.drawImage(c2, M, y); g.restore();
      } else {
        if (swapped) g.drawImage(s.cut, M, y);
        dress(g, M, y); g.restore();
        tint(g, M, y, PW, PH);
      }
      const p = pals[i], h = 168, w = h * p.w / p.h, x = i % 2 ? 14 : W - 14 - w;
      sprite(g, p, x, y + PH - h + 26, h);
    });
    const y = c.height - 218;
    const mono = 'ui-monospace,Menlo,Consolas,"Roboto Mono",monospace';
    g.fillStyle = F.text; pixelText(g, chu, W / 2, y, 11);
    const d = new Date(), date = [d.getDate(), d.getMonth() + 1, d.getFullYear()].map(v => String(v).padStart(2, '0')).join('.');
    g.fillStyle = F.sub; g.font = `600 40px ${mono}`; g.textAlign = 'center'; g.fillText(date, W / 2 - 26, y + 146);
    sprite(g, H.heart, W / 2 + g.measureText(date).width / 2 - 8, y + 112, 38);
    sprite(g, H.giftRed, 60, y + 70, 110); sprite(g, H.giftTeal, W - 170, y + 74, 104);
    return c;
  }
  async function draw() {
    const me = ++drawn, c = strip(), height = c.height, url = c.toDataURL('image/jpeg', .9);
    out.src = url;
    // nút chụp lại nằm ở góc phải trên của từng tấm
    $('booth-redo').replaceChildren(...shots.map((s, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.value = i; b.title = `Chụp lại tấm ${i + 1}`; b.setAttribute('aria-label', b.title);
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12a7 7 0 1 0 2.2-5.1M5 4v4h4"/></svg>';
      b.style.top = `${(96 + i * (PH + 46)) / height * 100}%`;
      return b;
    }));
    file = null; $('booth-save').disabled = true;
    // làm sẵn file để lúc bấm Lưu mở được bảng chia sẻ ngay
    const bytes = Uint8Array.from(atob(url.split(',')[1]), ch => ch.charCodeAt(0));
    if (me !== drawn) return;
    file = new File([bytes], 'merry-xmas.jpg', { type: 'image/jpeg' });
    $('booth-save').disabled = false;
  }
  function tell() {
    const miss = shots.map((s, i) => s.faces && !s.faces.length ? i + 1 : 0).filter(Boolean);
    say.textContent = need() && noNen ? 'Chưa tách được nền, bạn kiểm tra mạng rồi chọn lại nhé.'
      : need() && shots.some(s => !s.cut) ? (nen === 'that' ? '✂️ Đang tách nền...' : '🎄 Đang đổi nền...')
      : hat === 'khong' ? '' : noHat ? 'Chưa tải được mũ, nhưng ảnh vẫn lưu được.'
      : shots.some(s => !s.faces) ? '🎅 Đang đội mũ...'
      : miss.length ? `Không thấy mặt ở tấm ${miss.join(', ')} nên chưa đội mũ được.` : '';
    if (need() && !say.textContent) say.textContent = 'Mẹo: đứng trước tường trơn thì tách nền đẹp hơn.';
  }
  async function result(bad) {
    const me = run, mine = shots, gone = () => me !== run || mine !== shots;
    noHat = noNen = false;
    $('booth-cam').hidden = true; $('booth-done').hidden = false;
    $('booth-more').hidden = !shots.some(s => s.free) || shots.length >= MAX;
    draw(); tell();
    try {
      for (const s of mine.slice()) if (!s.faces) { await findFaces(s); if (gone()) return; }
    } catch { if (gone()) return; noHat = true; }
    draw(); tell();
    if (need()) await swap();
    if (gone()) return;
    if (bad) say.textContent = `${bad} ảnh không đọc được nên mình bỏ qua. ${say.textContent}`;
  }
  // Chỉ tách người khi cần (chọn nền khác, hoặc nền không ăn theo màu), tách xong giữ lại để đổi qua lại cho nhanh
  let swapping = null;
  const ready = () => shots.length && (noHat || shots.every(s => s.faces));
  function swap() {
    const me = run, mine = shots;
    noNen = false; tell();
    return swapping || (swapping = (async () => {
      try {
        for (const s of mine.slice()) if (!s.cut) { await sleep(30); if (me !== run || mine !== shots) return; await cutOut(s); }
      } catch { noNen = true; }
      if (me === run && mine === shots) { await draw(); tell(); }
    })().finally(() => { swapping = null; if (mine !== shots && need() && ready()) swap(); }));
  }
  async function save() {
    if (!file) return;
    const data = { files: [file] };
    // iPhone chỉ lưu được vào Ảnh qua bảng chia sẻ. Android thì bảng đó không có mục lưu, nên tải thẳng về máy
    if (apple && navigator.canShare && navigator.canShare(data)) {
      try { await navigator.share(data); return; } catch (e) { if (e.name === 'AbortError' || e.name === 'InvalidStateError') return; }
    }
    const a = document.createElement('a'), url = URL.createObjectURL(file);
    a.href = url; a.download = file.name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    say.textContent = phone.matches ? 'Ảnh đang tải về máy, bạn xem trong Thư viện hoặc mục Tải xuống. Không thấy thì nhấn giữ vào ảnh để lưu nhé.' : 'Ảnh đang được tải về máy.';
    say.scrollIntoView({ block: 'nearest' });
  }

  const cut = () => { if (need() && ready() && shots.some(s => !s.cut)) swap(); };
  const choices = (id, pickOne) => $(id).addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    for (const o of $(id).querySelectorAll('button')) o.setAttribute('aria-pressed', o === b);
    pickOne(b.value); draw(); tell();
  });
  choices('booth-hats', v => { hat = v; });
  choices('booth-frames', v => { frame = v; });
  choices('booth-chu', v => { chu = v; });
  choices('booth-mau', v => { mau = v; cut(); });
  choices('booth-nen', v => { nen = v; cut(); });
  $('booth-theo').addEventListener('change', e => {
    theo = e.target.checked; cut(); draw(); tell();
    if (mau === 'goc' && !say.textContent) say.textContent = 'Bạn chọn thêm một màu để thấy khác nhau nhé.';
  });
  $('booth-shoot').addEventListener('click', shoot);
  $('booth-retry').addEventListener('click', camera);
  $('booth-save').addEventListener('click', save);
  $('booth-again').addEventListener('click', () => { shots = []; redo = -1; camera(); });
  $('booth-redo').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { redo = +b.value; camera(); } });
  $('booth-keep').addEventListener('click', () => { redo = -1; stopCam(); result(); });
  for (const id of ['booth-snap', 'booth-files']) $(id).addEventListener('change', e => add(e.target));
  modal.addEventListener('close', () => { redo = -1; stopCam(); });

  return {
    // Mở lại mà còn dải ảnh vừa chụp thì hiện lại dải ảnh đó
    open() {
      loadFinder().catch(() => {});
      if (shots.length) result(); else camera();
    },
  };
})();
