(function () {
  "use strict";

  const MASCOTS = {
    owl: `<svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Cú mèo học bài">
      <circle cx="60" cy="60" r="54" fill="#E9F1FA"/>
      <ellipse cx="60" cy="70" rx="34" ry="36" fill="#FFFFFF" stroke="#182F46" stroke-width="2.5"/>
      <path d="M31 44L25 27L43 37" fill="#D5E3F2" stroke="#182F46" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M89 44L95 27L77 37" fill="#D5E3F2" stroke="#182F46" stroke-width="2.5" stroke-linejoin="round"/>
      <ellipse cx="60" cy="78" rx="22" ry="22" fill="#FBF3DE"/>
      <path d="M27 65C20 75 23 89 33 93" fill="#D5E3F2" stroke="#182F46" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M93 65C100 75 97 89 87 93" fill="#D5E3F2" stroke="#182F46" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="46" cy="54" r="12" fill="#FFFFFF" stroke="#C9A35B" stroke-width="3"/>
      <circle cx="74" cy="54" r="12" fill="#FFFFFF" stroke="#C9A35B" stroke-width="3"/>
      <path d="M58 54H62" stroke="#C9A35B" stroke-width="3" stroke-linecap="round"/>
      <circle cx="46" cy="54" r="5" fill="#182F46"/>
      <circle cx="74" cy="54" r="5" fill="#182F46"/>
      <circle cx="48" cy="52" r="1.8" fill="#FFFFFF"/>
      <circle cx="76" cy="52" r="1.8" fill="#FFFFFF"/>
      <path d="M55 62L60 69L65 62H55Z" fill="#C9A35B" stroke="#182F46" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="34" cy="64" r="4.5" fill="#FCECED"/>
      <circle cx="86" cy="64" r="4.5" fill="#FCECED"/>
      <path d="M47 104L45 110M51 104L52 110M69 104L68 110M73 104L75 110" stroke="#C9A35B" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M44 82C48 86 53 86 57 82M63 82C67 86 72 86 76 82" stroke="#D8C89E" stroke-width="2" stroke-linecap="round"/>
    </svg>`,

    panda: `<svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Gấu trúc lấy lại gốc">
      <circle cx="60" cy="60" r="54" fill="#E6F4EF"/>
      <circle cx="34" cy="36" r="13" fill="#2A4057" stroke="#182F46" stroke-width="2.5"/>
      <circle cx="86" cy="36" r="13" fill="#2A4057" stroke="#182F46" stroke-width="2.5"/>
      <circle cx="34" cy="36" r="6" fill="#FCECED"/>
      <circle cx="86" cy="36" r="6" fill="#FCECED"/>
      <ellipse cx="60" cy="64" rx="35" ry="32" fill="#FFFFFF" stroke="#182F46" stroke-width="2.5"/>
      <ellipse cx="45" cy="59" rx="10" ry="8.5" transform="rotate(-14 45 59)" fill="#2A4057"/>
      <ellipse cx="75" cy="59" rx="10" ry="8.5" transform="rotate(14 75 59)" fill="#2A4057"/>
      <circle cx="46" cy="58" r="3.6" fill="#FFFFFF"/>
      <circle cx="74" cy="58" r="3.6" fill="#FFFFFF"/>
      <circle cx="46.8" cy="58" r="2" fill="#182F46"/>
      <circle cx="73.2" cy="58" r="2" fill="#182F46"/>
      <ellipse cx="60" cy="68" rx="4.8" ry="3.4" fill="#182F46"/>
      <path d="M53 74C56 78 64 78 67 74" stroke="#182F46" stroke-width="2.3" stroke-linecap="round"/>
      <circle cx="35" cy="70" r="5.5" fill="#FCECED" opacity="0.9"/>
      <circle cx="85" cy="70" r="5.5" fill="#FCECED" opacity="0.9"/>
      <path d="M24 96C34 84 44 82 47 89" stroke="#5E9C7E" stroke-width="3.2" stroke-linecap="round"/>
      <ellipse cx="30" cy="84" rx="7" ry="3.4" transform="rotate(-35 30 84)" fill="#8CC5A8" stroke="#182F46" stroke-width="1.5"/>
      <ellipse cx="40" cy="80" rx="6.5" ry="3" transform="rotate(-10 40 80)" fill="#B4DEC8" stroke="#182F46" stroke-width="1.5"/>
      <circle cx="47" cy="91" r="7" fill="#2A4057"/>
    </svg>`,

    fox: `<svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Cáo cam từ vựng">
      <circle cx="60" cy="60" r="54" fill="#FBF3DE"/>
      <path d="M28 52L25 22L50 38Z" fill="#E8A97C" stroke="#182F46" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M92 52L95 22L70 38Z" fill="#E8A97C" stroke="#182F46" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M32 45L31 30L43 39Z" fill="#FCECED"/>
      <path d="M88 45L89 30L77 39Z" fill="#FCECED"/>
      <path d="M24 62C24 44 40 35 60 35C80 35 96 44 96 62C96 81 74 96 60 99C46 96 24 81 24 62Z" fill="#E8A97C" stroke="#182F46" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M25 65C36 65 48 73 60 97C72 73 84 65 95 65C92 81 73 95 60 99C47 95 28 81 25 65Z" fill="#FFFFFF" stroke="#182F46" stroke-width="2"/>
      <circle cx="45" cy="59" r="4.5" fill="#182F46"/>
      <circle cx="75" cy="59" r="4.5" fill="#182F46"/>
      <circle cx="46.5" cy="57.5" r="1.7" fill="#FFFFFF"/>
      <circle cx="76.5" cy="57.5" r="1.7" fill="#FFFFFF"/>
      <ellipse cx="60" cy="76" rx="5.5" ry="4" fill="#182F46"/>
      <path d="M55 83C58 86 62 86 65 83" stroke="#182F46" stroke-width="2.1" stroke-linecap="round"/>
      <circle cx="36" cy="69" r="5" fill="#FCECED"/>
      <circle cx="84" cy="69" r="5" fill="#FCECED"/>
      <path d="M78 24L80 18L82 24L88 26L82 28L80 34L78 28L72 26L78 24Z" fill="#C9A35B"/>
    </svg>`,

    bunny: `<svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Thỏ trắng ngữ pháp">
      <circle cx="60" cy="60" r="54" fill="#FCECED"/>
      <ellipse cx="44" cy="34" rx="10" ry="24" transform="rotate(-10 44 34)" fill="#FFFFFF" stroke="#182F46" stroke-width="2.5"/>
      <ellipse cx="76" cy="34" rx="10" ry="24" transform="rotate(10 76 34)" fill="#FFFFFF" stroke="#182F46" stroke-width="2.5"/>
      <ellipse cx="44" cy="35" rx="5" ry="15" transform="rotate(-10 44 35)" fill="#F7CFD6"/>
      <ellipse cx="76" cy="35" rx="5" ry="15" transform="rotate(10 76 35)" fill="#F7CFD6"/>
      <ellipse cx="60" cy="72" rx="33" ry="29" fill="#FFFFFF" stroke="#182F46" stroke-width="2.5"/>
      <circle cx="47" cy="69" r="4.3" fill="#182F46"/>
      <circle cx="73" cy="69" r="4.3" fill="#182F46"/>
      <circle cx="48.4" cy="67.6" r="1.6" fill="#FFFFFF"/>
      <circle cx="74.4" cy="67.6" r="1.6" fill="#FFFFFF"/>
      <path d="M56 76L60 80L64 76Z" fill="#E89CB0" stroke="#182F46" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M60 80C57 84 53 84 51 82M60 80C63 84 67 84 69 82" stroke="#182F46" stroke-width="2" stroke-linecap="round"/>
      <circle cx="36" cy="78" r="5.5" fill="#FBE0E4"/>
      <circle cx="84" cy="78" r="5.5" fill="#FBE0E4"/>
      <path d="M27 72H35M85 72H93" stroke="#182F46" stroke-width="1.8" stroke-linecap="round" opacity="0.5"/>
      <circle cx="78" cy="48" r="5" fill="#C9A35B"/>
      <path d="M72 48C72 44 76 44 78 48C80 44 84 44 84 48C82 52 78 52 78 48C78 52 74 52 72 48Z" fill="#E6F4EF" stroke="#182F46" stroke-width="1.5"/>
    </svg>`,

    cat: `<svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Mèo con đọc nghe">
      <circle cx="60" cy="60" r="54" fill="#E9F1FA"/>
      <path d="M31 54L28 28L51 42Z" fill="#F5EFE6" stroke="#182F46" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M89 54L92 28L69 42Z" fill="#F5EFE6" stroke="#182F46" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M34 48L33 35L45 43Z" fill="#FCECED"/>
      <path d="M86 48L87 35L75 43Z" fill="#FCECED"/>
      <ellipse cx="60" cy="68" rx="34" ry="30" fill="#FFFFFF" stroke="#182F46" stroke-width="2.5"/>
      <path d="M53 39V47M60 38V48M67 39V47" stroke="#C9A35B" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="46" cy="66" r="4.5" fill="#182F46"/>
      <circle cx="74" cy="66" r="4.5" fill="#182F46"/>
      <circle cx="47.5" cy="64.5" r="1.6" fill="#FFFFFF"/>
      <circle cx="75.5" cy="64.5" r="1.6" fill="#FFFFFF"/>
      <path d="M56 74H64L60 79Z" fill="#E8A9B4" stroke="#182F46" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M60 79C57 83 53 83 50 81M60 79C63 83 67 83 70 81" stroke="#182F46" stroke-width="2" stroke-linecap="round"/>
      <path d="M22 69L35 71M21 76L34 76M98 69L85 71M99 76L86 76" stroke="#182F46" stroke-width="1.8" stroke-linecap="round" opacity="0.55"/>
      <path d="M48 97L60 92L72 97L68 105L60 99L52 105Z" fill="#C6DCF4" stroke="#182F46" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="60" cy="95" r="3.5" fill="#C9A35B"/>
    </svg>`,

    puppy: `<svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Chú cún cổ vũ">
      <circle cx="60" cy="60" r="54" fill="#F1ECF9"/>
      <path d="M27 52C17 62 15 80 24 88C31 92 38 82 37 66Z" fill="#D5BC9F" stroke="#182F46" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M93 52C103 62 105 80 96 88C89 92 82 82 83 66Z" fill="#D5BC9F" stroke="#182F46" stroke-width="2.5" stroke-linejoin="round"/>
      <ellipse cx="60" cy="64" rx="31" ry="30" fill="#FFF9F0" stroke="#182F46" stroke-width="2.5"/>
      <ellipse cx="60" cy="76" rx="17" ry="13" fill="#FFFFFF"/>
      <circle cx="47" cy="60" r="4.6" fill="#182F46"/>
      <circle cx="73" cy="60" r="4.6" fill="#182F46"/>
      <circle cx="48.5" cy="58.5" r="1.7" fill="#FFFFFF"/>
      <circle cx="74.5" cy="58.5" r="1.7" fill="#FFFFFF"/>
      <ellipse cx="60" cy="70" rx="6" ry="4.5" fill="#182F46"/>
      <path d="M60 74.5C57 79 53 79 51 77M60 74.5C63 79 67 79 69 77" stroke="#182F46" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M56 79C56 84 64 84 64 79" fill="#F29CB0" stroke="#182F46" stroke-width="1.5"/>
      <circle cx="36" cy="70" r="5" fill="#FCECED"/>
      <circle cx="84" cy="70" r="5" fill="#FCECED"/>
      <path d="M60 14L63 22L72 22L65 27L67 35L60 30L53 35L55 27L48 22L57 22Z" fill="#C9A35B" stroke="#182F46" stroke-width="1.5" stroke-linejoin="round"/>
    </svg>`
  };

  window.EN9_MASCOTS = MASCOTS;

  window.EN9_MASCOT_PRAISES = [
    "Xuất sắc lắm! Em đang nắm chắc kiến thức từng bước rồi đó.",
    "Tuyệt vời! Nền tảng của em đang vững lên trông thấy.",
    "Đúng rồi! Cứ bình tĩnh và chắc chắn như vậy là đi thi rất tự tin.",
    "Giỏi quá! Hôm nay em tiến bộ thêm một bước rõ rệt rồi.",
    "Chuẩn không cần chỉnh! Mình cùng giữ nhịp học nhẹ nhàng này nhé.",
    "Cún vàng vỗ tay khen em! Câu vừa rồi em xử lý rất gọn."
  ];

  window.getMascotSvg = function (key, className) {
    const svg = MASCOTS[key] || MASCOTS.owl;
    const cls = className ? `mascot-svg ${className}` : "mascot-svg";
    return `<span class="${cls}" aria-hidden="true">${svg}</span>`;
  };
})();
