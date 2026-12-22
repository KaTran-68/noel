// Máy phát: chuyển qua lại giữa nhạc 8-bit (Nhac) và các file trong danh sách.
window.MayPhat = (() => {
  const songs = window.THIEP.baiHat, chip = window.Nhac, audio = new Audio();
  audio.loop = true; audio.preload = 'auto'; audio.volume = .8;
  let current = 0, muted = false, playing = false, resume = false;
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
    // Thử phát ngay khi vừa vào web. Nhiều trình duyệt chặn tới khi người xem chạm vào trang; khi đó nhạc bắt đầu lúc mở quà.
    auto(blocked) { if (songs[current].file) audio.play().then(() => { playing = true; }, e => { if (e.name === 'NotAllowedError') blocked(); }); },
    choose(i) { current = i; songs[i].loi = false; api.mute(false); api.start(); },
    mute(m) { muted = m; audio.muted = m; chip.mute(m); api.onchange(); },
    hidden(h) {
      chip.hidden(h);
      if (h) { resume = playing && !audio.paused; audio.pause(); }
      else if (resume) audio.play().catch(() => {});
    },
  };
  // File hỏng hoặc mất mạng: quay về bản 8-bit và đánh dấu bài lỗi
  audio.addEventListener('error', () => {
    if (!songs[current].file) return;
    songs[current].loi = true;
    audio.removeAttribute('src');
    current = Math.max(0, songs.findIndex(s => !s.file));
    if (playing && !songs[current].file) api.start(); else api.onchange();
  });
  return api;
})();
