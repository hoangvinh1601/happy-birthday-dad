// ===== SỬA NỘI DUNG Ở ĐÂY =====
window.DATA = {
  // Thứ tự chiếu video. id là tên tệp: media/videos/<id>.mp4 và media/finale/<id>.mp4
  // animal: "khoai-lang" | "khoai-tay" (hai cún) | "de-em" | "de-anh" | "meo" | "heo" | "trau" | "tho" | "tho-trang"
  kids: [
    { id: "khoai-lang", name: "Khoai Lang", role: "Chú cún nâu", animal: "khoai-lang" },
    { id: "khoai-tay", name: "Khoai Tây", role: "Chú cún vàng", animal: "khoai-tay" },
    { id: "duyen", name: "Duyên", role: "Dê em", animal: "de-em" },
    { id: "vinh", name: "Vinh", role: "Mèo anh", animal: "meo" },
    { id: "hieu", name: "Hiếu", role: "Dê anh", animal: "de-anh" },
    { id: "chin", name: "Chin", role: "Heo con", animal: "heo" },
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
    [2.6, 6.8, "Ngày xửa ngày xưa, phía sau một khu rừng…"], [7.4, 11.4, "…có một ngọn núi to ơi là to."],
    [12.8, 17, "Dưới chân núi là nhà của trâu chị, mèo anh, dê anh, dê em…"], [22.6, 26.4, "…hai chú cún con, một bé heo con…"], [26.8, 30.4, "…và biết bao nhiêu con vật nhỏ khác."],
    [31.8, 35.6, "Núi cho chỗ ở. Núi cho bóng mát."], [36.2, 41.2, "Cả khu rừng lớn lên nhờ có núi che chở."],
    [43.2, 48.4, "Giông bão kéo tới, núi đứng ra chắn hết."], [49.8, 55, "Nên dưới chân núi, lúc nào cũng bình yên."],
    [57, 61.4, "Rồi một ngày, ngọn núi bỗng cao thêm một xíu…"], [62.2, 67.8, "…và cũng già thêm một xíu."],
    [69.8, 75.6, "Lạ quá! Tụi nhỏ rủ nhau lại gần xem thử."], [78, 82, "Gần thêm chút nữa…"],
    [101.4, 106, "Thì ra, đó là một con mèo già khổng lồ."], [107, 112.6, "Đó là cha. Người cha vĩ đại, hôm nay vừa thêm một tuổi."],
  ],
  ahhh: [97.2, 100.6, "Ahhhhh…"],
  photoLines: ["Năm tháng trôi qua thật nhanh…", "…mà cha vẫn luôn là ngọn núi của tụi con."],
  kidsLine: "Và đây là những lời chúc gửi tới cha",
  partyLine: "Cả nhà mình cùng nói nào…",
  fakeEnd: "Hết phim rồi…", secret: ["À khoan! Còn một bí mật…", "Cha còn là một nghệ sĩ hát rất hay"],
  wish: "Cảm ơn cha đã luôn là ngọn núi che chở cho cả nhà.",
};
