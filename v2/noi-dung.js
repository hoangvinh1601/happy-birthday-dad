// ===== SỬA CHỮ NGOÀI PHIM Ở ĐÂY (chữ trong phim nằm ở kich-ban.js) =====
window.NOI = {
  loiMo: "Một bộ phim nhỏ các con làm tặng cha. Cha bật loa lên rồi bấm nút nhé.",
  // Ảnh thật lấy chung ở ../media/photos. Thứ tự: cha với từng người con, rồi cả nhà. Có thêm ảnh thì ghi thêm số tệp vào đúng nhóm.
  anh: [
    { cau: "Our first hero.", so: ["01", "02", "06"] },
    { cau: "Our strongest mountain.", so: ["05", "03", "07"] },
    { cau: "Our forever Super Idol.", so: ["04", "08"] },
  ],
  phan7: ["Đại gia đình cùng chúc mừng", "Mời cha xem từng lời chúc"],
  // Thứ tự chiếu: id là tên tệp ở ../media/videos/<id>.mp4, hinh là chân dung ở phim/ban-<hinh>.jpg
  con: [
    { id: "khoai-lang", ten: "Khoai Lang", vai: "Chú cún nâu", hinh: "lang" },
    { id: "khoai-tay", ten: "Khoai Tây", vai: "Chú cún vàng", hinh: "tay" },
    { id: "duyen", ten: "Duyên", vai: "Dê em", hinh: "deem" },
    { id: "vinh", ten: "Vinh", vai: "Mèo anh", hinh: "meo" },
    { id: "hieu", ten: "Hiếu", vai: "Dê anh", hinh: "deanh" },
    { id: "chin", ten: "Chin", vai: "Chó chị", hinh: "cho" },
    { id: "ngan", ten: "Ngân", vai: "Trâu chị", hinh: "trau" },
  ],
  cho: "Lời chúc của {ten} đang trên đường tới cha",
  cungChuc: "Cả nhà mình cùng nói nào…",
  hetPhim: "Hết phim rồi…", biMat: ["À khoan! Còn một bí mật…", "Cha còn là một nghệ sĩ hát rất hay"],
  hat: "cha-hat", // luôn tắt tiếng của chính video này
  youtube: "Wu8NeFXaoOc", // bài hát sinh nhật; có ../media/music/hbbd.mp3 thì phát tệp đó trước, không mở được cả hai thì phát bản hoà tấu trong nhac/
  ket: "Cảm ơn cha đã luôn là ngọn núi của chúng con.",
  nguon: "Nhạc phim tự soạn. Bầu trời và mặt đá: Poly Haven.",
};
