// Máy phát: chuyển qua lại giữa nhạc 8-bit (Nhac) và các file trong danh sách.
window.MayPhat = (() => {
  const songs = window.THIEP.baiHat, chip = window.Nhac, audio = new Audio();
  audio.preload = 'auto'; audio.volume = .8;
  let current = 0, muted = false, playing = false, resume = false, ducked = false;
  // Tải sẵn bài đầu tiên để mở quà là có nhạc ngay
  if (songs[0].file) audio.src = songs[0].file;
  const api = {
    songs,
    onchange() {},
    get current() { return current; },
    get muted() { return muted; },
    // Phát bài đang chọn từ đầu. Phải gọi từ một lần chạm thì trình duyệt mới cho phát.
    start() {
      const { file } = songs[current];
      playing = true;
      if (!file) { audio.pause(); chip.start(); }
      else {
        chip.stop();
        if (audio.getAttribute('src') !== file) audio.src = file;
        else if (audio.readyState) audio.currentTime = 0;
        audio.play().catch(() => {});
      }
      api.onchange();
    },
    get playing() { return playing; },
    // Thử phát ngay khi vừa vào web. Nhiều trình duyệt chặn tới khi người xem chạm vào trang; khi đó nhạc bắt đầu lúc bấm chơi quiz.
    auto() { if (songs[current].file) audio.play().then(() => { playing = true; }, () => {}); },
    choose(i) { current = i; songs[i].loi = false; api.mute(false); api.start(); },
    // Hết bài thì sang bài kế, bỏ qua bài lỗi, hết danh sách thì quay lại từ đầu
    next() {
      do current = (current + 1) % songs.length; while (songs[current].loi);
      api.start();
      // iPhone có thể không cho nhạc 8-bit tự bật khi không có chạm: khi đó sang luôn bài sau
      if (!songs[current].file) { const i = current; setTimeout(() => { if (current === i && !chip.running && !document.hidden && !ducked) api.next(); }, 1500); }
    },
    mute(m) { muted = m; audio.muted = m; chip.mute(m); api.onchange(); },
    // Nhường tiếng cho video trong đố vui rồi phát tiếp từ chỗ đang dở
    duck(d) {
      if (d === ducked) return;
      if (d) { api.hidden(true); ducked = true; } else { ducked = false; api.hidden(false); }
    },
    hidden(h) {
      if (ducked) return;
      chip.hidden(h);
      if (h) { resume = playing && !audio.paused; audio.pause(); }
      else if (resume) audio.play().catch(() => {});
    },
  };
  audio.addEventListener('ended', () => api.next());
  chip.onend = () => api.next();
  // File hỏng hoặc mất mạng: đánh dấu bài lỗi rồi sang bài kế; chưa phát gì thì chuyển sẵn về bản 8-bit
  audio.addEventListener('error', () => {
    if (!songs[current].file) return;
    songs[current].loi = true;
    audio.removeAttribute('src');
    if (playing && songs.some(s => !s.loi)) return api.next();
    current = Math.max(0, songs.findIndex(s => !s.file));
    api.onchange();
  });
  return api;
})();
