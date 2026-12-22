// SỬA LỜI CHÚC Ở ĐÂY. Mỗi dòng nằm trong dấu nháy, dòng trống ghi là "".
window.THIEP = {
  loiChuc: [
    "Gửi bạn, 🎄",
    "",
    "Chúc bạn một mùa Giáng sinh an lành, vui vẻ và thật ấm áp bên gia đình cùng những người thân yêu. ✨",
  ],
  nguoiGui: "From Ka (aka Noen Noem) with luv", // trái tim xanh tự thêm ở cuối

  // Nơi nhận lời chúc ẩn danh (Google Form). Để form trống thì nút gửi tự ẩn.
  hopThu: { form: "https://docs.google.com/forms/d/e/1FAIpQLSdfyBYa7dTnx623x7_c-GpiAY_1aIyY_otFY-I4kUzR_ImRDg/formResponse", o: "entry.1578367149" },

  // Đố vui: hinh là tên hình pixel trong hinh.js, gif là mã GIF trên giphy.com, tiLe là rộng / cao của GIF.
  doVui: [
    { hinh: "banana", dapAn: "Banana Cat", gif: "ruyS8Zw9sBqE5UjOnY", tiLe: "220 / 217", goiY: "1 loại trái cây" },
    { hinh: "oiia", dapAn: "UIA Cat", gif: "Mot2nz72u4HFHEw3Fr", tiLe: "480 / 360", goiY: "3 nguyên âm", xoay: true },
    // Câu trắc nghiệm: dapAn phải trùng với một lựa chọn trong chon
    { hinh: "clapA", hinh2: "clapB", hoi: "Bạn sẽ có tương tác cuối cùng như nào với bé mèo này?",
      chon: ["Vỗ tay theo", "Kêu nó im lặng", "Bắt tay", "Xoa đầu"], dapAn: "Bắt tay", dap: "Bắt tay cái, từ nay là anh em! 🤝",
      ten: "Black Cat Clapping", gif: "4NnaT2C2DEriGP0bKJ", tiLe: "270 / 480" },
    // Câu dùng ảnh và video riêng: anh thay cho hinh, video thay cho gif
    { anh: "do-vui/ngoc-son.jpg", moTa: "Ngọc Sơn đang hát, Mr. Đàm đứng bên cạnh",
      hoi: "Anh Ba Ngọc Sơn đã làm gì trong lúc đang hát khiến Mr. Đàm cười?",
      chon: ["Lạy chúa", "Đại bàng vỗ cánh", "Hóa thiên thần", "Nhảy hiphop"], dapAn: "Đại bàng vỗ cánh", dap: "Thiên thần Ngọc Sơn giáng trần! 😇",
      video: "do-vui/ngoc-son.mp4", tiLe: "640 / 480" },
  ],
  // Hiện ngẫu nhiên khi trả lời sai / đúng
  cauSai: ["Gà vậy bro", "Non choẹt", "Bựa vl", "Vậy mà không biết", "Bạn hầm thuốc bắc à"],
  cauDung: ["Đù đỉnh cao đấy", "Đẳng's cấp's", "Kinh đếy bro"],

  // Danh sách nhạc. Bài đầu tiên phát khi mở quà. Bài không có "file" là nhạc 8-bit có sẵn.
  baiHat: [
    { ten: "Chẳng Giống Giáng Sinh", caSi: "Lu, Willistic & datfitzx", file: "bai-hat/chang-giong-giang-sinh.m4a" },
    { ten: "All I Want For Christmas Is You", caSi: "Mariah Carey", file: "bai-hat/all-i-want.m4a" },
    { ten: "Last Christmas", caSi: "Wham!", file: "bai-hat/last-christmas.m4a" },
    { ten: "chờ chút...", caSi: "TINH HÀ \"SAY HI\" feat. CONGB", file: "bai-hat/cho-chut.m4a" },
    { ten: "Xmas Day, Em Đâu", caSi: "Kai Đinh, PiaLinh, Dangrangto", file: "bai-hat/xmas-day-em-dau.m4a" },
    { ten: "Jingle Bells", caSi: "Bản 8-bit" },
  ],
};
