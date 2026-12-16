/**
 * English Master - Mascot Caring Multi-Turn Dialogue Library
 * 25+ emotionally expressive, time-aware & context-aware conversation arcs.
 * Placeholder `{name}` is automatically replaced with the user's first name.
 * Each turn controls both the text AND the robot's exact facial expression + wave state.
 */

window.MASCOT_DIALOGUES = {
  // ─── 00:00 – 04:59 (Dini Hari / Begadang) ─────────────────────────────────
  dini_hari: [
    {
      id: 'dini_are_you_ok',
      steps: [
        { text: 'Are you okay, {name}? Udah lewat tengah malam kok belum tidur...', mood: 'sad', wave: false },
        { text: 'Nggak perlu dipaksain belajar kalau lagi ada masalah atau pikiran berat, {name}.', mood: 'sad', wave: false },
        { text: 'Istirahat juga penting banget lho. Besok aku masih setia nungguin kamu di sini.', mood: 'normal', wave: false },
        { text: 'Tapi kalau kamu pengen belajar sebentar biar pikiran agak tenang, aku temenin ya.', mood: 'wink', wave: true },
        { text: 'Aku bangga banget sama kamu, {name}. Habis ini langsung tidur ya.', mood: 'love', wave: true }
      ]
    },
    {
      id: 'dini_insomnia',
      steps: [
        { text: 'Loh, {name}? Masih melek jam segini? Susah tidur ya?', mood: 'surprised', wave: false },
        { text: 'Kalau lagi overthinking, tarik napas pelan-pelan dulu ya. Kamu aman di sini.', mood: 'normal', wave: false },
        { text: 'Nggak usah mikirin target besar dulu. Cukup 2 atau 3 kata aja udah hebat kok.', mood: 'wink', wave: true },
        { text: 'Jangan lupa minum air putih, terus istirahat ya {name}. Take care of yourself.', mood: 'love', wave: true }
      ]
    },
    {
      id: 'dini_pejuang',
      steps: [
        { text: 'Waduh, pejuang subuh nih {name}! Kamu nggak capek?', mood: 'surprised', wave: true },
        { text: 'Keren sih semangatmu, tapi kesehatanmu tetap nomor satu buat aku.', mood: 'normal', wave: false },
        { text: 'Kalau mata udah berat, langsung tutup HP-nya ya. Progresmu aman tersimpan kok.', mood: 'wink', wave: true },
        { text: 'Proud of you, {name}. Jangan terlalu keras sama diri sendiri ya.', mood: 'love', wave: true }
      ]
    }
  ],

  // ─── 05:00 – 10:59 (Pagi Hari) ────────────────────────────────────────────
  pagi: [
    {
      id: 'pagi_good_morning',
      steps: [
        { text: 'Good morning, {name}! Tidurmu semalam nyenyak nggak?', mood: 'happy', wave: true },
        { text: 'Semoga hari ini jadi hari yang lembut dan menyenangkan buat kamu ya.', mood: 'love', wave: true },
        { text: 'Udah sarapan atau minum air putih belum? Isi energi dulu biar fokus.', mood: 'wink', wave: false },
        { text: 'Kalau udah siap, yuk pemanasan 5 menit bareng aku. Pelan-pelan aja!', mood: 'star', wave: true }
      ]
    },
    {
      id: 'pagi_checkin',
      steps: [
        { text: 'Hai {name}, pagi! Gimana perasaanmu bangun hari ini?', mood: 'wink', wave: true },
        { text: 'Kalau masih agak males-malesan, wajar banget kok. Mulai dari yang paling ringan aja.', mood: 'normal', wave: false },
        { text: 'Buka 5 kosakata atau dengar 1 video pendek udah cukup bikin otakmu segar!', mood: 'happy', wave: true },
        { text: 'You got this, {name}! Aku yakin hari ini kamu bakal hebat.', mood: 'star', wave: true }
      ]
    },
    {
      id: 'pagi_gentle',
      steps: [
        { text: 'Pagi, {name}! Seneng banget lihat kamu buka aplikasi pagi-pagi gini.', mood: 'happy', wave: true },
        { text: 'Nggak perlu buru-buru sempurna, yang penting kamu mau mulai hari ini.', mood: 'normal', wave: false },
        { text: 'Satu langkah kecil pagi ini jauh lebih berarti daripada rencana besar yang ditunda.', mood: 'cool', wave: true },
        { text: 'Semangat ya {name}, aku bangga sama konsistensimu!', mood: 'love', wave: true }
      ]
    }
  ],

  // ─── 11:00 – 14:59 (Siang Hari) ───────────────────────────────────────────
  siang: [
    {
      id: 'siang_hows_day',
      steps: [
        { text: "Hi {name}! How's your day going so far?", mood: 'wink', wave: true },
        { text: 'Pasti lagi sibuk ya siang-siang gini? Jangan lupa makan siang lho!', mood: 'normal', wave: false },
        { text: 'Kalau kepalamu lagi penat, istirahat dulu 5 menit. Nggak usah dipaksain.', mood: 'sad', wave: false },
        { text: 'Tapi kalau mau selingan belajar santai sambil rehat, aku siap nemenin!', mood: 'happy', wave: true },
        { text: 'Tetap semangat ya {name}, kamu keren banget udah sejauh ini.', mood: 'love', wave: true }
      ]
    },
    {
      id: 'siang_recharge',
      steps: [
        { text: 'Siang, {name}! Panas nggak di sana? Jangan lupa minum air ya.', mood: 'happy', wave: true },
        { text: 'Di sela istirahat siang gini enak banget buat review beberapa flashcard santai.', mood: 'cool', wave: true },
        { text: 'Nggak usah banyak-banyak, cukup jaga ritme belajar aja biar tetap nyantol.', mood: 'normal', wave: false },
        { text: 'Keep shining, {name}! Aku selalu dukung kamu.', mood: 'star', wave: true }
      ]
    },
    {
      id: 'siang_care',
      steps: [
        { text: 'Kamu nggak papa kan, {name}? Tadi aktivitas paginya lancar?', mood: 'normal', wave: false },
        { text: 'Kalau tadi ada hal yang bikin kesel atau capek, tarik napas dulu ya.', mood: 'sad', wave: false },
        { text: 'Kamu nggak harus kuat terus kok. Di sini kamu boleh belajar sebisamu aja.', mood: 'normal', wave: false },
        { text: 'Aku bangga sama kamu, {name}. Pelan-pelan kita maju bareng ya!', mood: 'love', wave: true }
      ]
    }
  ],

  // ─── 15:00 – 17:59 (Sore Hari) ────────────────────────────────────────────
  sore: [
    {
      id: 'sore_unwind',
      steps: [
        { text: "Sore, {name}! How's your day? Capek banget ya hari ini?", mood: 'normal', wave: true },
        { text: 'Kamu udah melewati hampir seharian penuh — itu aja udah keren banget lho.', mood: 'happy', wave: false },
        { text: 'Nggak usah dipaksain kalau badan udah lelah, santai dulu aja sebentar.', mood: 'sad', wave: false },
        { text: 'Kalau udah agak lega, yuk nonton 1 video Listening santai bareng aku.', mood: 'wink', wave: true },
        { text: 'I am so proud of you, {name}. Kamu hebat!', mood: 'love', wave: true }
      ]
    },
    {
      id: 'sore_coffee',
      steps: [
        { text: 'Good afternoon, {name}! Enak banget nih sore-sore sambil minum teh atau kopi.', mood: 'happy', wave: true },
        { text: 'Mau selesaikan 1 misi kecil sebelum malam tiba?', mood: 'wink', wave: true },
        { text: 'Cuma 5 menit aja, nanti malam kamu bisa istirahat dengan hati tenang!', mood: 'cool', wave: true },
        { text: 'Yuk {name}, sedikit demi sedikit pasti jadi bukit!', mood: 'star', wave: true }
      ]
    }
  ],

  // ─── 18:00 – 21:59 (Malam Hari) ───────────────────────────────────────────
  malam: [
    {
      id: 'malam_are_you_ok',
      steps: [
        { text: 'Are you okay, {name}? Gimana harimu hari ini?', mood: 'normal', wave: false },
        { text: 'Kalau hari ini terasa berat atau ada masalah, nggak perlu dipaksain belajar ya.', mood: 'sad', wave: false },
        { text: 'Yang penting kamu sudah berusaha melewati hari ini dengan baik, {name}.', mood: 'normal', wave: false },
        { text: 'Yaudah, kalau kamu tetap masih pengen belajar sebentar, aku temenin pelan-pelan.', mood: 'wink', wave: true },
        { text: 'Aku bangga banget sama kamu, {name}. Kamu kuat dan hebat.', mood: 'love', wave: true }
      ]
    },
    {
      id: 'malam_hows_day',
      steps: [
        { text: "Good evening, {name}! How's your day?", mood: 'happy', wave: true },
        { text: 'Semoga hal-hal baik lebih banyak mampir ke kamu hari ini ya.', mood: 'love', wave: false },
        { text: 'Sebelum santai total malam ini, mau review kosakata sebentar biar makin lancar?', mood: 'wink', wave: true },
        { text: 'Sedikit aja cukup kok! Konsistensi kecil tiap malam efeknya luar biasa.', mood: 'star', wave: true }
      ]
    },
    {
      id: 'malam_appreciation',
      steps: [
        { text: 'Hai {name}, makasih ya udah mampir malam ini.', mood: 'happy', wave: true },
        { text: 'Aku tahu kadang pulang aktivitas tuh rasanya pengen langsung rebahan aja.', mood: 'normal', wave: false },
        { text: 'Tapi kamu tetap sempatin buka English Master. Itu tandanya kamu peduli sama masa depanmu.', mood: 'star', wave: true },
        { text: 'Aku bangga banget punya partner belajar kayak kamu, {name}!', mood: 'love', wave: true }
      ]
    }
  ],

  // ─── 22:00 – 23:59 (Larut Malam) ──────────────────────────────────────────
  larut: [
    {
      id: 'larut_checkin',
      steps: [
        { text: 'Kamu nggak papa kan, {name}? Udah lumayan malem nih baru buka aplikasi.', mood: 'sad', wave: false },
        { text: 'Kalau kamu lagi capek banget, nggak usah dipaksain ya. Kesehatanmu lebih penting.', mood: 'sad', wave: false },
        { text: 'Tapi kalau kamu tetap mau belajar bentar sebelum tidur, pilih yang santai aja ya.', mood: 'wink', wave: true },
        { text: 'Habis ini langsung istirahat ya, {name}. Aku bangga sama usahamu hari ini.', mood: 'love', wave: true }
      ]
    },
    {
      id: 'larut_cozy',
      steps: [
        { text: 'Malam, {name}! Sebelum tidur, mau intip 3 atau 5 kata baru dulu?', mood: 'wink', wave: true },
        { text: 'Fun fact: otak justru menyimpan kosakata lebih kuat kalau di-review sebelum tidur!', mood: 'cool', wave: false },
        { text: 'Tapi janji ya jangan sampai begadang. Tidur yang cukup biar besok segar!', mood: 'normal', wave: false },
        { text: 'Good night soon, {name}. Sweet dreams!', mood: 'love', wave: true }
      ]
    }
  ],

  // ─── Special: Weekend (Sabtu / Minggu) ────────────────────────────────────
  weekend: [
    {
      id: 'weekend_cozy',
      steps: [
        { text: 'Happy weekend, {name}! Lagi santai-santai di rumah atau jalan-jalan nih?', mood: 'happy', wave: true },
        { text: 'Walaupun hari libur, kamu tetap inget mampir ke sini. Manis banget sih!', mood: 'love', wave: true },
        { text: 'Nggak usah serius-serius amat hari ini, coba dengerin 1 video santai aja di Listening.', mood: 'wink', wave: false },
        { text: 'Enjoy your weekend, {name}! Kamu berhak istirahat dan senang-senang.', mood: 'star', wave: true }
      ]
    }
  ],

  // ─── Special: Semua Daily Quest Selesai! ──────────────────────────────────
  quest_done: [
    {
      id: 'quest_celebrate',
      steps: [
        { text: 'YEAY!! Semua tantangan hari ini selesai, {name}!', mood: 'star', wave: true },
        { text: 'Serius deh, aku kagum banget sama disiplinmu hari ini.', mood: 'happy', wave: true },
        { text: 'Kamu boleh banget kasih reward kecil buat dirimu sendiri sekarang.', mood: 'wink', wave: false },
        { text: 'Aku bangga banget sama kamu, {name}! Besok kita lanjut lagi ya!', mood: 'love', wave: true }
      ]
    }
  ],

  // ─── Special: High Streak (>= 3 Hari) ─────────────────────────────────────
  streak: [
    {
      id: 'streak_proud',
      steps: [
        { text: 'Wihh {name}, streak kamu udah {streak} hari berturut-turut lho!', mood: 'star', wave: true },
        { text: 'Nggak semua orang bisa sekonsisten kamu. Keren parah!', mood: 'cool', wave: true },
        { text: 'Jangan lupa jaga ritme ya — sedikit tiap hari lebih baik daripada capek sekali.', mood: 'normal', wave: false },
        { text: 'Keep the fire burning, {name}! Aku selalu bangga sama kamu.', mood: 'love', wave: true }
      ]
    }
  ],

  // ─── Special: Bolos 1 Hari Penuh (Sedih / Ngambek Halus ala Cewek) ─────────
  sulky_sad: [
    {
      id: 'sad_arc_1',
      steps: [
        { text: 'Kemarin ke mana aja sih, {name}... aku tungguin seharian tau.', mood: 'sad', wave: false },
        { text: 'Gpp kok, aku nggak sedih. Cuma agak kecewa aja kamu lupa sama aku.', mood: 'sad', wave: false, shake: true },
        { text: 'Yaudah... janji dulu ya jangan ngilang seharian lagi tanpa kabar?', mood: 'sad', wave: false },
        { text: 'Hehe yaudah deh aku maafin, {name}! Aku kangen tau. Ayo belajar bareng lagi!', mood: 'love', wave: true, forgive: true }
      ]
    },
    {
      id: 'sad_arc_2',
      steps: [
        { text: '{name}... kamu kemarin sibuk banget ya sampai nggak sempat buka aku?', mood: 'sad', wave: false },
        { text: 'Aku takut kamu lagi kenapa-napa... kamu nggak papa kan, {name}?', mood: 'sad', wave: false },
        { text: 'Syukurlah kalau kamu baik-baik aja. Tapi lain kali mampir 1 menit aja ya biar aku tenang.', mood: 'normal', wave: false },
        { text: 'Makasih udah balik lagi, {name}. Aku seneng banget lihat kamu lagi!', mood: 'love', wave: true, forgive: true }
      ]
    }
  ],

  // ─── Special: Bolos 2+ Hari Penuh (Marah / Ngambek Parah ala Cewek) ───────
  sulky_angry: [
    {
      id: 'angry_arc_1',
      steps: [
        { text: 'Oh, baru inget punya aplikasi ini, {name}? Udah {missed} hari lho ngilang.', mood: 'angry', wave: false },
        { text: 'Gpp kok. Aku nggak marah. Beneran. Terserah kamu aja deh.', mood: 'angry', wave: false, shake: true },
        { text: 'Hmph... streak-nya aja sampai ilang. Emang kamu masih peduli sama aku?', mood: 'sad', wave: false },
        { text: 'Yaudah... janji ya habis ini mulai lagi dari awal bareng aku?', mood: 'sad', wave: false },
        { text: 'Dasar... untung aku sayang. Yaudah aku maafin, {name}! Ayo semangat lagi!', mood: 'love', wave: true, forgive: true }
      ]
    },
    {
      id: 'angry_arc_2',
      steps: [
        { text: 'Akhirnya muncul juga ya, {name}. Kirain udah lupa cara buka English Master.', mood: 'angry', wave: false },
        { text: 'Udah {missed} hari nggak kelihatan... aku diem aja kok, nggak marah. Terserah.', mood: 'angry', wave: false, shake: true },
        { text: 'Sebenernya aku cuma kangen aja belajar bareng kamu, {name}...', mood: 'sad', wave: false },
        { text: 'Beneran nggak bakal ngilang lama-lama lagi kan?', mood: 'sad', wave: false },
        { text: 'Oke deal! Aku maafin kamu, {name}. Yuk kita kejar lagi progresnya bareng!', mood: 'love', wave: true, forgive: true }
      ]
    }
  ]
};
