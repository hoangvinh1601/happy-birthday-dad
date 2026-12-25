// ===== SỬA NỘI DUNG Ở ĐÂY =====
window.DATA = {
  // Thứ tự chiếu video. id là tên tệp: media/videos/<id>.mp4 và media/finale/<id>.mp4
  // animal: "khoai-lang" | "khoai-tay" (hai cún) | "de-em" | "de-anh" | "meo" | "cho" | "trau" | "tho" | "tho-trang"
  kids: [
    { id: "khoai-lang", name: "Khoai Lang", role: "Chú cún nâu", animal: "khoai-lang" },
    { id: "khoai-tay", name: "Khoai Tây", role: "Chú cún vàng", animal: "khoai-tay" },
    { id: "duyen", name: "Duyên", role: "Dê em", animal: "de-em" },
    { id: "vinh", name: "Vinh", role: "Mèo anh", animal: "meo" },
    { id: "hieu", name: "Hiếu", role: "Dê anh", animal: "de-anh" },
    { id: "chin", name: "Chin", role: "Chó chị", animal: "cho" },
    { id: "ngan", name: "Ngân", role: "Trâu chị", animal: "trau" },
  ],
  more: ["tho", "tho-trang"],           // những con vật khác trong rừng, không có video
  waiting: "Lời chúc của {name} đang trên đường tới cha", // hiện khi chưa có video
  last: "cha-hat",                      // media/videos/cha-hat.mp4: chiếu sau cùng, luôn tắt tiếng
  // Bài hát sinh nhật: có media/music/hbbd.mp3 thì phát tệp đó. Không có thì hiện trình phát YouTube này (kênh chính thức của Phan Đinh Tùng).
  // Không mở được cả hai thì trang tự chơi giai điệu sinh nhật.
  youtube: "Wu8NeFXaoOc",
  // Lời kể: [giây bắt đầu, giây kết thúc, câu]
  lines: [
    [1.2, 4.2, "Ngày xửa ngày xưa, phía sau một khu rừng…"], [4.5, 7.3, "…có một ngọn núi to ơi là to."],
    [7.9, 11.3, "Dưới chân núi là nhà của trâu chị…"], [11.9, 15.6, "…của mèo anh, dê anh, dê em…"], [16.2, 20, "…của chó chị và hai em cún con…"], [20.7, 24.6, "…và của biết bao bạn nhỏ khác nữa."],
    [25.325, 29.525, "Núi cho chỗ ở, núi cho bóng mát, để cả đàn lớn lên."],
    [30.225, 33.625, "Giông bão kéo tới, núi đứng ra chắn hết."], [34.025, 36.825, "Nên dưới chân núi, lúc nào cũng bình yên."],
    [37.525, 40.425, "Rồi một ngày, ngọn núi bỗng cao thêm một xíu…"], [40.825, 43.525, "…và cũng già thêm một xíu."],
    [43.725, 46.025, "Lạ quá! Tụi nhỏ rủ nhau lại gần xem thử."], [46.225, 48.225, "Gần thêm chút nữa…"],
    [55.425, 59.225, "Thì ra, đó là một con mèo già khổng lồ."], [61.525, 64.625, "Đó là cha!"], [71.225, 77.225, "Người cha vĩ đại, hôm nay vừa thêm một tuổi."],
  ],
  ahhh: [51.825, 54.425, "Ahhhhh…", ""],
  sieu: [66.125, 69.725, "SuperDad", "Siêu anh hùng của cả nhà"],
  photoLines: ["Năm tháng trôi qua thật nhanh…", "…mà cha vẫn luôn là ngọn núi của tụi con."],
  kidsLine: "Và đây là những lời chúc gửi tới cha",
  partyLine: "Cả nhà mình cùng nói nào…",
  fakeEnd: "Hết phim rồi…", secret: ["À khoan! Còn một bí mật…", "Cha còn là một nghệ sĩ hát rất hay"],
  wish: "Cảm ơn cha đã luôn là ngọn núi che chở cho cả nhà.",
};
