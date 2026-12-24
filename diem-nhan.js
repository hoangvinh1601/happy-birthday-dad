// ===== ĐIỂM NHẤN CHO TỪNG VIDEO =====
// Mỗi dòng: [giây, kiểu, ...]. Giây âm là tính từ cuối video, "50%" là giữa video.
//   "no", "CHỮ", giữ mấy giây, cao%       nổ kiểu truyện tranh
//   "chu", "câu chữ", giữ, cao%           chữ viết tay trên giấy xé, nhảy nhót
//   "sang", "câu chữ", giữ, cao%          chữ trắng phát sáng, từng chữ nảy lên
//   "nhan", "câu chữ", giữ, cao%          nhãn trắng trồi lên
//   "sticker", "chữ", số lượng            mưa chữ kim loại kín màn hình, chừa khuôn mặt
//   "tim" | "sao" | "not", số lượng       tim và sao | sao | nốt nhạc
//   "zoom" | "zoomcham", độ lớn, giữ      phóng to vào khuôn mặt, nhanh hoặc chậm
//   "dunghinh", giữ | "rung" | "lac" | "chop"
// mat: tâm khuôn mặt [ngang%, dọc%]. het: cắt video ở giây này. cao%: vị trí trong khung khi hai bên không còn chỗ trống.
window.DIEM_NHAN = {
  video: {
    "khoai-lang": { mat: [46, 37], het: 15, canh: [
      [.1, "chop"], [.75, "no", "KHOAI LANG", 1.7, 78], [8.5, "zoom", 1.12, .8], [12, "zoom", 1.15, 1], [13, "dunghinh", .6], [13, "rung"], [13.02, "sticker", "haha", 24], [14.3, "chu", "Chạy luôn ~", 1.1, 80] ] },
    chin: { mat: [43, 52], canh: [
      [.1, "chop"], [.45, "no", "CHIN", 1.7, 17], [14.75, "zoomcham", 1.08, 1.9], [14.9, "tim", 9], [28, "sao", 12], [29.4, "sao", 10], [44, "zoom", 1.1, .6], [48, "zoom", 1.12, .7], [48.2, "tim", 14], [49.5, "nhan", "Chúc mừng sinh nhật cha", 1.1, 84] ] },
    vinh: { mat: [44, 51], canh: [ // lời Việt để cha hiểu, dịch theo câu tiếng Anh của Vinh
      [.1, "chop"], [1.3, "no", "HAPPY BIRTHDAY", 1.9, 17], [3.55, "chu", "Cha là chỗ dựa vững chắc của con", 2.8, 17], [9.6, "chu", "Cha luôn mở ra những cánh cửa diệu kỳ", 3, 17], [12.05, "sao", 14], [15.4, "chu", "Cảm ơn cha đã mở rộng thế giới của con", 3, 17],
      [20.4, "sang", "Chúc cha thật nhiều sức khoẻ", 2.4, 12], [22.95, "sang", "và thêm thật nhiều năm tháng tuyệt vời", 2, 12], [25.1, "zoom", 1.12, 1.9], [25.1, "sticker", "Yêu cha", 22], [25.3, "nhan", "Con yêu cha!", 1.8, 84] ] },
    "cha-hat": { mat: [50, 38], canh: [ [.1, "chop"], [1.2, "no", "NGHỆ SĨ NHÀ MÌNH", 2.4, 82], [5, "not", 10], [12, "not", 9], [19, "sticker", "Quá đã", 20], [27, "not", 10], [36, "tim", 12], [45, "not", 10], [54, "tim", 12], [-3.5, "nhan", "Cha là số một!", 3, 84] ] },
  },
  // Video nào chưa có dòng riêng ở trên thì dùng bộ này. {ten}, {TEN}, {vai} tự thay theo data.js
  macdinh: [ [.1, "chop"], [.6, "no", "{TEN}", 1.7, 80], ["42%", "zoomcham", 1.1, 2.4], ["60%", "tim", 11], [-3.2, "zoom", 1.12, 1], [-3, "sticker", "Yêu cha", 20], [-2.3, "nhan", "Chúc mừng sinh nhật cha!", 2.2, 84] ],
  // Màn đồng thanh: giây mà mỗi người bắt đầu nói trong media/finale/<id>.mp4, để mọi người cất tiếng cùng lúc
  noi: { macdinh: .5, vinh: 2.15 },
};
