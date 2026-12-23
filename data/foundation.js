window.EN9_DATA = window.EN9_DATA || { units: [], exams: [] };

window.EN9_DATA.foundation = {
  title: "Phần 0: Lấy Lại Gốc Cấp Tốc",
  subtitle: "Nắm chắc 5 thì cốt lõi, 4 từ loại vàng, 60 động từ bất quy tắc và quy tắc phát âm/trọng âm trước khi chinh phục 12 Unit lớp 9.",
  tenses: [
    {
      id: "present-simple",
      name: "Hiện tại đơn",
      enName: "Present Simple",
      quick10s: "Dùng cho thói quen hằng ngày, sự thật hiển nhiên, lịch trình cố định (tàu xe, thời khóa biểu).",
      formula: {
        aff: "S + V(s/es)  |  S + am/is/are + N/Adj",
        neg: "S + don't / doesn't + V(nguyên thể)  |  S + am/is/are + not",
        q: "Do / Does + S + V(nguyên thể)?  |  Am/Is/Are + S + ...?"
      },
      signals: ["always", "usually", "often", "sometimes", "rarely", "never", "every day/week", "once a week"],
      examples: [
        { en: "My aunt sells handmade pottery every morning.", vi: "Dì của tôi bán đồ gốm thủ công mỗi sáng.", note: "Chủ ngữ số ít 'my aunt' nên động từ 'sell' thêm -s." },
        { en: "Water boils at 100 degrees Celsius.", vi: "Nước sôi ở 100 độ C.", note: "Sự thật hiển nhiên luôn chia Hiện tại đơn." },
        { en: "Does the bus leave at 6:30 a.m.?", vi: "Xe buýt có khởi hành lúc 6:30 sáng không?", note: "Mượn trợ động từ 'Does' thì 'leave' trở về nguyên thể." }
      ],
      trap: "Bẫy hay gặp: Đã mượn 'doesn't' hoặc 'Does' thì tuyệt đối KHÔNG thêm -s/-es vào động từ chính nữa! (Sai: He doesn't likes... → Đúng: He doesn't like...)."
    },
    {
      id: "present-continuous",
      name: "Hiện tại tiếp diễn",
      enName: "Present Continuous",
      quick10s: "Dùng cho việc đang xảy ra ngay lúc nói, xung quanh thời điểm nói, hoặc kế hoạch chắc chắn sắp tới.",
      formula: {
        aff: "S + am / is / are + V-ing",
        neg: "S + am / is / are + not + V-ing",
        q: "Am / Is / Are + S + V-ing?"
      },
      signals: ["now", "right now", "at the moment", "at present", "Look!", "Listen!", "Be quiet!"],
      examples: [
        { en: "Look! The artisans are painting the conical hats.", vi: "Nhìn kìa! Các nghệ nhân đang vẽ lên nón lá.", note: "Có dấu hiệu 'Look!' ở đầu câu." },
        { en: "I am revising my notes at the moment.", vi: "Lúc này tôi đang ôn lại ghi chú của mình.", note: "Chủ ngữ 'I' đi với 'am + V-ing'." },
        { en: "She is not watching TV; she is doing homework.", vi: "Cô ấy không đang xem TV; cô ấy đang làm bài tập.", note: "Đối chiếu hai hành động ngay lúc nói." }
      ],
      trap: "Không chia tiếp diễn với động từ chỉ trạng thái/cảm xúc quen thuộc: know, love, like, want, need, believe, remember, understand."
    },
    {
      id: "past-simple",
      name: "Quá khứ đơn",
      enName: "Past Simple",
      quick10s: "Dùng cho việc đã xảy ra VÀ kết thúc hẳn trong quá khứ, có mốc thời gian cụ thể.",
      formula: {
        aff: "S + V2 / V-ed  |  S + was / were + N/Adj",
        neg: "S + didn't + V(nguyên thể)  |  S + wasn't / weren't",
        q: "Did + S + V(nguyên thể)?  |  Was / Were + S + ...?"
      },
      signals: ["yesterday", "last night/week/year", "two days ago", "in 2020", "when I was a child"],
      examples: [
        { en: "We visited a peaceful fishing village last Sunday.", vi: "Chúng tôi đã thăm một làng chài yên bình Chủ nhật trước.", note: "'visit' là động từ có quy tắc nên thêm -ed." },
        { en: "Lan bought a new dictionary yesterday.", vi: "Lan đã mua một quyển từ điển mới hôm qua.", note: "'buy' là động từ bất quy tắc: V2 là 'bought'." },
        { en: "Did you finish the project two days ago?", vi: "Em đã hoàn thành dự án cách đây hai ngày chưa?", note: "Mượn 'Did' thì 'finish' giữ nguyên thể." }
      ],
      trap: "Tuyệt đối tránh nhầm 'didn't + V2' (Sai: didn't went). Luôn đưa động từ về V nguyên thể (Đúng: didn't go)."
    },
    {
      id: "past-continuous",
      name: "Quá khứ tiếp diễn",
      enName: "Past Continuous",
      quick10s: "Dùng cho việc đang diễn ra tại một giờ cụ thể trong quá khứ, hoặc hành động dài đang xảy ra thì hành động ngắn xen vào.",
      formula: {
        aff: "S + was / were + V-ing",
        neg: "S + was / were + not + V-ing",
        q: "Was / Were + S + V-ing?"
      },
      signals: ["at 8 p.m. yesterday", "at this time last week", "while", "when (xen ngang)"],
      examples: [
        { en: "At 9 p.m. last night, I was reading an English story.", vi: "Lúc 9 giờ tối qua, tôi đang đọc một truyện tiếng Anh.", note: "Giờ cụ thể trong quá khứ → Quá khứ tiếp diễn." },
        { en: "While we were walking home, it suddenly started to rain.", vi: "Trong khi chúng tôi đang đi bộ về nhà thì trời bỗng đổ mưa.", note: "Hành động dài 'were walking', hành động ngắn xen vào 'started'." },
        { en: "She was cooking while her brother was cleaning the floor.", vi: "Cô ấy đang nấu ăn trong khi anh trai đang lau sàn.", note: "Hai hành động diễn ra song song → cả hai chia was/were + V-ing." }
      ],
      trap: "Chủ ngữ 'I / He / She / It / số ít' đi với 'was'; 'You / We / They / số nhiều' đi với 'were'. Rất hay nhầm 'I were' trong thì này!"
    },
    {
      id: "present-perfect",
      name: "Hiện tại hoàn thành",
      enName: "Present Perfect",
      quick10s: "Dùng cho trải nghiệm (không nêu rõ lúc nào), việc bắt đầu từ quá khứ còn kéo dài đến hiện tại, hoặc việc vừa xong có kết quả ngay lúc này.",
      formula: {
        aff: "S + have / has + V3 / V-ed",
        neg: "S + haven't / hasn't + V3 / V-ed",
        q: "Have / Has + S + V3 / V-ed?"
      },
      signals: ["since + mốc thời gian", "for + khoảng thời gian", "ever", "never", "already", "yet", "just", "recently", "so far"],
      examples: [
        { en: "I have lived in this neighbourhood for ten years.", vi: "Tôi đã sống ở khu phố này được 10 năm rồi.", note: "'for + khoảng thời gian' (10 years) → Hiện tại hoàn thành." },
        { en: "Have you ever tried making bamboo baskets?", vi: "Bạn đã từng thử đan giỏ tre bao giờ chưa?", note: "Hỏi về trải nghiệm đời sống dùng 'ever'." },
        { en: "She has just finished her presentation.", vi: "Cô ấy vừa mới hoàn thành bài thuyết trình xong.", note: "'just' đứng giữa has/have và V3." }
      ],
      trap: "Thấy 'yesterday / ago / last / in 2018' thì PHẢI dùng Quá khứ đơn, KHÔNG được dùng Hiện tại hoàn thành! Nhớ: 'since' + mốc (since 2020), 'for' + khoảng (for 3 years)."
    }
  ],
  wordClasses: [
    {
      code: "N",
      name: "Danh từ (Noun)",
      role: "Chỉ người, vật, địa điểm, sự việc hoặc khái niệm trừu tượng.",
      suffixes: ["-tion / -sion", "-ment", "-ness", "-ity", "-ance / -ence", "-er / -or / -ist"],
      positions: ["Đứng đầu câu làm chủ ngữ (S)", "Đứng sau mạo từ a/an/the", "Đứng sau tính từ (a beautiful village)", "Đứng sau giới từ (in, on, of, with...)"],
      examples: [
        { en: "The craftsman keeps the tradition alive.", vi: "Người thợ thủ công giữ gìn truyền thống sống mãi." },
        { en: "Good preparation brings confidence.", vi: "Sự chuẩn bị kỹ mang lại sự tự tin." }
      ]
    },
    {
      code: "V",
      name: "Động từ (Verb)",
      role: "Chỉ hành động hoặc trạng thái của chủ ngữ.",
      suffixes: ["-ize / -ise", "-ate", "-ify", "-en (widen, shorten)"],
      positions: ["Đứng ngay sau chủ ngữ (chia thì theo S)", "Đứng sau 'to' (to protect)", "Đứng sau động từ khuyết thiếu (can, should, must + V nguyên thể)"],
      examples: [
        { en: "Teenagers should balance study and rest.", vi: "Tuổi teen nên cân bằng việc học và nghỉ ngơi." },
        { en: "We preserve old stories for young readers.", vi: "Chúng tôi gìn giữ những câu chuyện cũ cho độc giả trẻ." }
      ]
    },
    {
      code: "Adj",
      name: "Tính từ (Adjective)",
      role: "Miêu tả đặc điểm, tính chất của người hoặc sự vật.",
      suffixes: ["-ful", "-less", "-ous", "-able / -ible", "-al", "-ic", "-ive", "-y"],
      positions: ["Đứng TRƯỚC danh từ (a peaceful town)", "Đứng SAU động từ nối (be, look, feel, sound, become, seem)"],
      examples: [
        { en: "The mountain air feels fresh and quiet.", vi: "Không khí vùng núi mang lại cảm giác trong lành và yên tĩnh." },
        { en: "She gave a helpful suggestion yesterday.", vi: "Cô ấy đã đưa ra một gợi ý rất hữu ích hôm qua." }
      ]
    },
    {
      code: "Adv",
      name: "Trạng từ (Adverb)",
      role: "Bổ sung ý nghĩa cho động từ (làm như thế nào?), tính từ hoặc cả câu.",
      suffixes: ["Đa số là Adj + -ly (carefully, slowly, easily)", "Ngoại lệ giữ nguyên: fast, hard, late, early; good → well"],
      positions: ["Đứng sau động từ thường (speak clearly)", "Đứng trước tính từ (very/really important)", "Đứng đầu câu (Luckily, ...)"],
      examples: [
        { en: "Please read the instructions carefully.", vi: "Vui lòng đọc kỹ hướng dẫn nhé." },
        { en: "Nam works hard and speaks English well.", vi: "Nam học chăm và nói tiếng Anh tốt." }
      ]
    }
  ],
  goldenOrder: {
    formula: "S (Chủ ngữ) + V (Động từ) + O (Tân ngữ) + Place (Nơi chốn) + Time (Thời gian)",
    tip: "Mẹo vàng: Nơi chốn luôn đứng TRƯỚC Thời gian (nhớ nhanh: 'Đi ĐÂU trước, Khi NÀO sau').",
    examples: [
      { s: "My sister", v: "bought", o: "a ceramic vase", p: "in Bat Trang", t: "last weekend.", vi: "Chị tôi đã mua một chiếc bình gốm ở Bát Tràng cuối tuần trước." },
      { s: "The students", v: "practise", o: "speaking English", p: "at the library", t: "every Friday.", vi: "Các bạn học sinh luyện nói tiếng Anh ở thư viện mỗi thứ Sáu." },
      { s: "Tourists", v: "took", o: "many photos", p: "near the lake", t: "yesterday morning.", vi: "Du khách đã chụp nhiều ảnh gần hồ vào sáng hôm qua." },
      { s: "Our team", v: "will clean", o: "the playground", p: "in the park", t: "tomorrow afternoon.", vi: "Nhóm chúng tôi sẽ dọn sân chơi trong công viên chiều mai." }
    ]
  },
  irregularVerbs: [
    { v1: "be", v2: "was/were", v3: "been", meaning: "thì, là, ở", group: "Đổi hoàn toàn" },
    { v1: "become", v2: "became", v3: "become", meaning: "trở nên, trở thành", group: "V1 = V3" },
    { v1: "begin", v2: "began", v3: "begun", meaning: "bắt đầu", group: "i - a - u" },
    { v1: "break", v2: "broke", v3: "broken", meaning: "làm vỡ, hỏng", group: "Đuôi -en" },
    { v1: "bring", v2: "brought", v3: "brought", meaning: "mang đến", group: "V2 = V3" },
    { v1: "build", v2: "built", v3: "built", meaning: "xây dựng", group: "V2 = V3" },
    { v1: "buy", v2: "bought", v3: "bought", meaning: "mua", group: "V2 = V3" },
    { v1: "catch", v2: "caught", v3: "caught", meaning: "bắt, kịp (xe)", group: "V2 = V3" },
    { v1: "choose", v2: "chose", v3: "chosen", meaning: "lựa chọn", group: "Đuôi -en" },
    { v1: "come", v2: "came", v3: "come", meaning: "đến", group: "V1 = V3" },
    { v1: "cost", v2: "cost", v3: "cost", meaning: "có giá", group: "3 cột giống nhau" },
    { v1: "cut", v2: "cut", v3: "cut", meaning: "cắt, giảm bớt", group: "3 cột giống nhau" },
    { v1: "do", v2: "did", v3: "done", meaning: "làm", group: "Đổi hoàn toàn" },
    { v1: "draw", v2: "drew", v3: "drawn", meaning: "vẽ, kéo", group: "Đuôi -n" },
    { v1: "drink", v2: "drank", v3: "drunk", meaning: "uống", group: "i - a - u" },
    { v1: "drive", v2: "drove", v3: "driven", meaning: "lái xe", group: "Đuôi -en" },
    { v1: "eat", v2: "ate", v3: "eaten", meaning: "ăn", group: "Đuôi -en" },
    { v1: "fall", v2: "fell", v3: "fallen", meaning: "ngã, rơi", group: "Đuôi -en" },
    { v1: "feel", v2: "felt", v3: "felt", meaning: "cảm thấy", group: "V2 = V3" },
    { v1: "find", v2: "found", v3: "found", meaning: "tìm thấy", group: "V2 = V3" },
    { v1: "fly", v2: "flew", v3: "flown", meaning: "bay", group: "Đuôi -n" },
    { v1: "forget", v2: "forgot", v3: "forgotten", meaning: "quên", group: "Đuôi -en" },
    { v1: "get", v2: "got", v3: "got/gotten", meaning: "nhận được, trở nên", group: "V2 = V3" },
    { v1: "give", v2: "gave", v3: "given", meaning: "cho, tặng", group: "Đuôi -en" },
    { v1: "go", v2: "went", v3: "gone", meaning: "đi", group: "Đổi hoàn toàn" },
    { v1: "grow", v2: "grew", v3: "grown", meaning: "lớn lên, trồng", group: "Đuôi -n" },
    { v1: "have", v2: "had", v3: "had", meaning: "có", group: "V2 = V3" },
    { v1: "hear", v2: "heard", v3: "heard", meaning: "nghe thấy", group: "V2 = V3" },
    { v1: "hold", v2: "held", v3: "held", meaning: "cầm, tổ chức", group: "V2 = V3" },
    { v1: "keep", v2: "kept", v3: "kept", meaning: "giữ", group: "V2 = V3" },
    { v1: "know", v2: "knew", v3: "known", meaning: "biết", group: "Đuôi -n" },
    { v1: "lead", v2: "led", v3: "led", meaning: "dẫn dắt", group: "V2 = V3" },
    { v1: "learn", v2: "learnt/learned", v3: "learnt/learned", meaning: "học", group: "V2 = V3" },
    { v1: "leave", v2: "left", v3: "left", meaning: "rời đi, để lại", group: "V2 = V3" },
    { v1: "lend", v2: "lent", v3: "lent", meaning: "cho mượn", group: "V2 = V3" },
    { v1: "lose", v2: "lost", v3: "lost", meaning: "mất, thua", group: "V2 = V3" },
    { v1: "make", v2: "made", v3: "made", meaning: "làm, tạo ra", group: "V2 = V3" },
    { v1: "mean", v2: "meant", v3: "meant", meaning: "có nghĩa là", group: "V2 = V3" },
    { v1: "meet", v2: "met", v3: "met", meaning: "gặp gỡ", group: "V2 = V3" },
    { v1: "pay", v2: "paid", v3: "paid", meaning: "trả tiền", group: "V2 = V3" },
    { v1: "put", v2: "put", v3: "put", meaning: "đặt, để", group: "3 cột giống nhau" },
    { v1: "read", v2: "read", v3: "read", meaning: "đọc (V2/V3 đọc /red/)", group: "3 cột giống nhau" },
    { v1: "ride", v2: "rode", v3: "ridden", meaning: "cưỡi, đạp xe", group: "Đuôi -en" },
    { v1: "ring", v2: "rang", v3: "rung", meaning: "reo, rung chuông", group: "i - a - u" },
    { v1: "run", v2: "ran", v3: "run", meaning: "chạy", group: "V1 = V3" },
    { v1: "say", v2: "said", v3: "said", meaning: "nói", group: "V2 = V3" },
    { v1: "see", v2: "saw", v3: "seen", meaning: "nhìn thấy", group: "Đuôi -n" },
    { v1: "sell", v2: "sold", v3: "sold", meaning: "bán", group: "V2 = V3" },
    { v1: "send", v2: "sent", v3: "sent", meaning: "gửi", group: "V2 = V3" },
    { v1: "show", v2: "showed", v3: "shown", meaning: "chỉ ra, trình diễn", group: "Đuôi -n" },
    { v1: "sing", v2: "sang", v3: "sung", meaning: "hát", group: "i - a - u" },
    { v1: "sit", v2: "sat", v3: "sat", meaning: "ngồi", group: "V2 = V3" },
    { v1: "sleep", v2: "slept", v3: "slept", meaning: "ngủ", group: "V2 = V3" },
    { v1: "speak", v2: "spoke", v3: "spoken", meaning: "nói (ngôn ngữ)", group: "Đuôi -en" },
    { v1: "spend", v2: "spent", v3: "spent", meaning: "dành thời gian, tiêu tiền", group: "V2 = V3" },
    { v1: "stand", v2: "stood", v3: "stood", meaning: "đứng", group: "V2 = V3" },
    { v1: "take", v2: "took", v3: "taken", meaning: "lấy, mang, mất (thời gian)", group: "Đuôi -en" },
    { v1: "teach", v2: "taught", v3: "taught", meaning: "dạy học", group: "V2 = V3" },
    { v1: "tell", v2: "told", v3: "told", meaning: "kể, bảo", group: "V2 = V3" },
    { v1: "write", v2: "wrote", v3: "written", meaning: "viết", group: "Đuôi -en" }
  ],
  pronunciationRules: {
    ses: {
      title: "Quy tắc phát âm đuôi -s / -es",
      mantra: "Thần chú: 'Sáng Sớm Chạy Xe SH Zỏm' (âm gió /s, z, ʃ, ʒ, tʃ, dʒ/ đọc /ɪz/) • 'Thời Phong Kiến Phương Tây' (/t, p, k, f, θ/ đọc /s/) • Còn lại đọc /z/.",
      groups: [
        { sound: "/ɪz/", when: "Sau chữ tận cùng âm gió: s, ss, x, sh, ch, z, ge, ce", words: ["watches", "boxes", "dishes", "changes", "places"] },
        { sound: "/s/", when: "Sau âm vô thanh: p, k, t, f (ph, gh đọc /f/), th (/θ/)", words: ["books", "stops", "cats", "laughs", "months"] },
        { sound: "/z/", when: "Sau tất cả nguyên âm và phụ âm hữu thanh còn lại", words: ["bags", "pens", "plays", "tours", "learns"] }
      ]
    },
    ed: {
      title: "Quy tắc phát âm đuôi -ed",
      mantra: "Thần chú: 'Tiền Đô' (/t, d/ → /ɪd/) • 'Chính Phủ Pháp Không Thích Xem Sổ Sách' (/tʃ, p, f, k, θ, s, ʃ/ → /t/) • Còn lại đọc /d/.",
      groups: [
        { sound: "/ɪd/", when: "Động từ tận cùng là âm /t/ hoặc /d/", words: ["wanted", "needed", "visited", "decided", "collected"] },
        { sound: "/t/", when: "Sau âm vô thanh: k, p, f, s, sh, ch, x, ce, gh (/f/)", words: ["worked", "stopped", "washed", "watched", "laughed"] },
        { sound: "/d/", when: "Sau nguyên âm và phụ âm hữu thanh còn lại", words: ["played", "cleaned", "lived", "preserved", "explored"] }
      ]
    },
    stress: {
      title: "6 quy tắc đánh trọng âm đề thi lớp 9",
      rules: [
        { num: 1, title: "Danh từ & Tính từ 2 âm tiết", rule: "Đa số nhấn âm 1.", examples: ["table", "happy", "village", "famous"] },
        { num: 2, title: "Động từ 2 âm tiết", rule: "Đa số nhấn âm 2 (trừ khi âm 2 chứa /ə/ hoặc /ɪ/ ngắn như enter, visit, open).", examples: ["decide", "protect", "explore", "enjoy"] },
        { num: 3, title: "Đuôi -ic, -ious, -ion, -ity", rule: "Nhấn ngay âm tiết ĐỨNG TRƯỚC đuôi đó.", examples: ["historic", "delicious", "tradition", "community"] },
        { num: 4, title: "Đuôi -ee, -eer, -ese, -ette", rule: "Trọng âm rơi CHÍNH VÀO đuôi đó.", examples: ["volunteer", "Vietnamese", "employee", "engineer"] },
        { num: 5, title: "Tiền tố & hậu tố thường", rule: "un-, im-, re-, -ful, -less, -ment, -ness thường KHÔNG làm đổi trọng âm gốc.", examples: ["unhappy", "carefully", "development", "kindness"] },
        { num: 6, title: "Từ ghép danh từ", rule: "Thường nhấn mạnh vào từ thứ NHẤT.", examples: ["classroom", "homework", "bus stop", "landmark"] }
      ]
    }
  }
};
