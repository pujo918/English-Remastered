import os

def main():
    filepath = r"C:\Users\Pujo Lestariono\.gemini\antigravity-ide\scratch\english-master\js\csv-parser.js"
    if not os.path.exists(filepath):
        print("Error: csv-parser.js not found.")
        return

    with open(filepath, "r", encoding="utf-8") as f:
        content = f.read()

    start_token = "function getBuiltinGrammar() {"
    end_token = "function getBuiltinReading() {"

    start_idx = content.find(start_token)
    end_idx = content.find(end_token)

    if start_idx == -1 or end_idx == -1:
        print("Error: Could not locate grammar placeholders in file.")
        return

    # Let's draft the new getBuiltinGrammar() implementation with 30 comprehensive topics
    new_grammar_function = """function getBuiltinGrammar() {
  return [
    // ── BEGINNER (10 TOPIK) ──
    {
      id: 'g001',
      level: 'beginner',
      title: 'Simple Present Tense',
      explanation: 'Tense ini digunakan untuk membicarakan kenyataan/fakta umum, kebiasaan sehari-hari, atau situasi yang sifatnya permanen. Bayangkan ini sebagai aktivitas rutin Anda.',
      formula: 'Positif (+): Subject + V1 (tambahkan s/es jika Subject he/she/it)\\nNegatif (-): Subject + do/does + not + V1\\nTanya (?): Do/Does + Subject + V1?',
      usage: 'Fakta umum (contoh: matahari terbit dari timur), kebiasaan (contoh: saya bangun jam 6 pagi), jadwal tetap.',
      mistakes: [
        '❌ She go to school every day. (Salah karena he/she/it butuh s/es) → ✅ She goes to school every day.',
        '❌ He don\\\'t like coffee. (Salah karena he/she/it memakai does) → ✅ He doesn\\\'t like coffee.',
        '❌ Do she work here? → ✅ Does she work here?'
      ],
      examples: [
        'I eat breakfast every morning. (Saya sarapan setiap pagi.)',
        'The sun rises in the east. (Matahari terbit di sebelah timur.)',
        'She doesn\\\'t drink coffee. (Dia tidak minum kopi.)',
        'Do you speak English? (Apakah kamu berbicara bahasa Inggris?)'
      ],
      quiz: [
        { q: 'Choose the correct form: "She ___ to school every day."', opts: ['go', 'goes', 'going', 'gone'], answer: 1 },
        { q: 'Which sentence is correct?', opts: ['He don\\\'t like fish.', 'He doesn\\\'t likes fish.', 'He doesn\\\'t like fish.', 'He not likes fish.'], answer: 2 },
        { q: 'Make a question: "___ they speak English?"', opts: ['Does', 'Do', 'Are', 'Is'], answer: 1 }
      ]
    },
    {
      id: 'g002',
      level: 'beginner',
      title: 'Simple Past Tense',
      explanation: 'Tense ini digunakan untuk menyatakan kejadian yang sudah selesai dilakukan di masa lampau pada waktu yang jelas (seperti kemarin, minggu lalu, tahun lalu).',
      formula: 'Positif (+): Subject + V2 (Regular: +ed, Irregular: bentuk ke-2 khusus)\\nNegatif (-): Subject + did + not + V1 (kembali ke V1 setelah did)\\nTanya (?): Did + Subject + V1?',
      usage: 'Menceritakan peristiwa masa lalu, pengalaman liburan, atau sejarah.',
      mistakes: [
        '❌ I didn\\\'t went to the store. (Salah karena double past tense: didn\\\'t + went) → ✅ I didn\\\'t go to the store.',
        '❌ She goed to the market. (Goed tidak ada, went adalah irregular) → ✅ She went to the market.',
        '❌ Did you went there? → ✅ Did you go there?'
      ],
      examples: [
        'I watched a movie last night. (Saya menonton film tadi malam.)',
        'She went to Bali last year. (Dia pergi ke Bali tahun lalu.)',
        'They didn\\\'t come to the party. (Mereka tidak datang ke pesta.)',
        'Did you see that film? (Apakah kamu melihat film itu?)'
      ],
      quiz: [
        { q: '"He ___ (go) to school yesterday."', opts: ['go', 'went', 'goes', 'going'], answer: 1 },
        { q: 'Which is correct?', opts: ['I didn\\\'t went.', 'I didn\\\'t go.', 'I not went.', 'I not go.'], answer: 1 },
        { q: '"___ she call you?"', opts: ['Do', 'Did', 'Does', 'Has'], answer: 1 }
      ]
    },
    {
      id: 'g003',
      level: 'beginner',
      title: 'Present Continuous Tense',
      explanation: 'Tense ini digunakan untuk menyatakan aksi atau tindakan yang sedang berlangsung sekarang, persis saat pembicaraan terjadi.',
      formula: 'Positif (+): Subject + am/is/are + V-ing\\nNegatif (-): Subject + am/is/are + not + V-ing\\nTanya (?): Am/Is/Are + Subject + V-ing?',
      usage: 'Tindakan yang sedang terjadi saat ini, atau rencana masa depan yang sudah sangat pasti.',
      mistakes: [
        '❌ She is go to school now. (Kurang V-ing) → ✅ She is going to school now.',
        '❌ I am liking this song. (Like adalah kata kerja perasaan, tidak boleh pakai -ing) → ✅ I like this song.',
        '❌ Are you study now? → ✅ Are you studying now?'
      ],
      examples: [
        'I am studying English right now. (Saya sedang belajar bahasa Inggris sekarang.)',
        'She is cooking dinner. (Dia sedang memasak makan malam.)',
        'They are playing football. (Mereka sedang bermain sepak bola.)',
        'Is he sleeping? (Apakah dia sedang tidur?)'
      ],
      quiz: [
        { q: '"They ___ (play) football now."', opts: ['play', 'plays', 'are playing', 'is playing'], answer: 2 },
        { q: 'Which is correct?', opts: ['I am knowing you.', 'I know you.', 'I am know you.', 'I knowing you.'], answer: 1 },
        { q: '"___ she sleeping now?"', opts: ['Do', 'Does', 'Is', 'Are'], answer: 2 }
      ]
    },
    {
      id: 'g004',
      level: 'beginner',
      title: 'Articles (A, An, The)',
      explanation: 'Articles adalah kata sandang sebelum kata benda. A/An digunakan untuk benda umum/tidak spesifik, sedangkan The digunakan untuk benda yang sudah jelas spesifik atau sudah pernah dibahas.',
      formula: 'A + suara konsonan (a dog, a book)\\nAn + suara vokal a/i/u/e/o (an apple, an hour - h tidak bersuara)\\nThe = untuk benda yang khusus / sudah diketahui pendengar',
      usage: 'Membatasi kata benda agar jelas apakah benda tersebut umum atau khusus.',
      mistakes: [
        '❌ I have an university degree. (University dibaca "yu", berbunyi konsonan) → ✅ I have a university degree.',
        '❌ She is best student. (Superlative "best" harus selalu diawali "the") → ✅ She is the best student.',
        '❌ The life is beautiful. (Konsep umum tidak boleh menggunakan "the") → ✅ Life is beautiful.'
      ],
      examples: [
        'I saw a dog in the park. The dog was friendly. (A dog di awal, berubah menjadi The dog setelah disebutkan lagi.)',
        'An elephant is large. (Gajah secara umum adalah besar.)',
        'The book on the table is mine. (Buku yang spesifik berada di atas meja.)',
        'She is the best in her class. (Dia adalah yang terbaik di kelasnya.)'
      ],
      quiz: [
        { q: '"I have ___ apple."', opts: ['a', 'an', 'the', 'no article'], answer: 1 },
        { q: '"She is ___ best student in class."', opts: ['a', 'an', 'the', 'no article'], answer: 2 },
        { q: '"___ university is near my house." (u dibaca "yu")', opts: ['A', 'An', 'The', 'No article'], answer: 0 }
      ]
    },
    {
      id: 'g005',
      level: 'beginner',
      title: 'Pronouns (Kata Ganti)',
      explanation: 'Pronouns digunakan untuk menggantikan kata benda (orang atau benda) agar kita tidak mengulang-ulang nama benda tersebut dalam satu paragraf.',
      formula: 'Subjek: I, you, he, she, it, we, they\\nObjek: me, you, him, her, it, us, them\\nKepemilikan (diikuti benda): my, your, his, her, its, our, their\\nKepemilikan (mandiri): mine, yours, his, hers, ours, theirs',
      usage: 'Menggantikan orang ketiga atau kepemilikan barang.',
      mistakes: [
        '❌ Me and my friend went there. (Me tidak boleh jadi subjek) → ✅ My friend and I went there.',
        '❌ Give it to I. (I tidak boleh jadi objek setelah preposisi) → ✅ Give it to me.',
        '❌ The book is her. (Her harus diikuti benda, gunakan hers) → ✅ The book is hers.'
      ],
      examples: [
        'She gave the book to him. (Dia memberikan buku itu kepadanya.)',
        'This is my bag. That is yours. (Ini tas saya. Itu milikmu.)',
        'We love our country. (Kami mencintai negara kami.)',
        'They did it themselves. (Mereka mengerjakannya sendiri.)'
      ],
      quiz: [
        { q: '"Give the book to ___ (me/I)."', opts: ['I', 'me', 'my', 'mine'], answer: 1 },
        { q: '"___ and I went to school."', opts: ['Me', 'My friend', 'Him', 'Her'], answer: 1 },
        { q: '"This pen is ___. (miliknya/her)"', opts: ['her', 'hers', 'she', 'him'], answer: 1 }
      ]
    },
    {
      id: 'g016',
      level: 'beginner',
      title: 'Simple Future Tense',
      explanation: 'Tense ini digunakan untuk menyatakan rencana, tindakan, atau peristiwa yang akan terjadi di masa depan.',
      formula: 'Will (Spontan/Prediksi): Subject + will + V1\\nBe going to (Rencana matang): Subject + am/is/are + going to + V1\\nNegatif (-): Subject + won\\\'t + V1 / Subject + am/is/are + not + going to + V1',
      usage: 'Membuat janji, merencanakan liburan depan, atau meramal cuaca.',
      mistakes: [
        '❌ I will going to school tomorrow. (Setelah will harus V1 murni) → ✅ I will go to school tomorrow.',
        '❌ She will plays tennis. (Setelah will tidak boleh ditambah s/es) → ✅ She will play tennis.',
        '❌ We are will buy a car. (Jangan gabungkan am/is/are dengan will) → ✅ We are going to buy a car.'
      ],
      examples: [
        'I will call you when I arrive. (Saya akan meneleponmu ketika sampai.)',
        'We are going to buy a new house next month. (Kami berniat membeli rumah baru bulan depan.)',
        'I think it will rain tonight. (Saya rasa hari akan hujan malam ini.)',
        'She is not going to attend the party. (Dia tidak berencana hadir di pesta.)'
      ],
      quiz: [
        { q: '"We ___ buy a new house next month. We have saved enough money."', opts: ['will', 'are going to', 'shall', 'goes to'], answer: 1 },
        { q: '"I think it ___ rain tonight (prediction)."', opts: ['will', 'is going to', 'going to', 'shall'], answer: 0 },
        { q: 'Which sentence is grammatically correct?', opts: ['I will to help you.', 'I will help you.', 'I will helping you.', 'I am will help you.'], answer: 1 }
      ]
    },
    {
      id: 'g017',
      level: 'beginner',
      title: 'Adjectives and Adverbs',
      explanation: 'Adjectives (kata sifat) digunakan untuk menjelaskan kata benda (noun), sedangkan Adverbs (kata keterangan) menjelaskan kata kerja (verb) atau sifat lainnya.',
      formula: 'Adjective + Kata Benda (contoh: a beautiful girl)\\nKata Kerja + Adverb (contoh: she runs quickly - biasanya diakhiri -ly)',
      usage: 'Menerangkan sifat benda/orang atau bagaimana suatu kegiatan dilakukan.',
      mistakes: [
        '❌ She speaks English good. (Good adalah kata sifat, harusnya well) → ✅ She speaks English well.',
        '❌ He ran very quick. (Berlari adalah tindakan, butuh kata keterangan) → ✅ He ran very quickly.',
        '❌ The test was extremely easily. (Mudah menerangkan kata benda "test", pakai easy) → ✅ The test was extremely easy.'
      ],
      examples: [
        'She is a quiet girl. She speaks quietly. (Sifat pendiam, berbicara dengan pelan.)',
        'He is a fast runner. He runs fast. (Fast bisa jadi kata sifat sekaligus kata keterangan.)',
        'The dinner was delicious, and we ate happily. (Makan malamnya lezat, kami makan dengan gembira.)'
      ],
      quiz: [
        { q: '"She sings ___ (beautiful/beautifully)."', opts: ['beautiful', 'beautifully', 'more beautiful', 'beauty'], answer: 1 },
        { q: '"He is a ___ worker. He works ___."', opts: ['hardly / hard', 'hard / hard', 'hard / hardly', 'hardly / hardly'], answer: 1 },
        { q: '"The lesson was very ___ (easy/easily)."', opts: ['easy', 'easily', 'easier', 'ease'], answer: 0 }
      ]
    },
    {
      id: 'g018',
      level: 'beginner',
      title: 'Prepositions of Time and Place (In, On, At)',
      explanation: 'Kata depan untuk waktu dan tempat. Ingat diagram segitiga terbalik: In (paling umum/luas), On (spesifik sedang/hari/jalan), At (sangat spesifik/titik/jam).',
      formula: 'Time: In (bulan/tahun), On (hari/tanggal), At (jam)\\nPlace: In (negara/kota), On (nama jalan/permukaan), At (alamat lengkap/lokasi titik)',
      usage: 'Menentukan tempat dan waktu secara presisi dalam kalimat.',
      mistakes: [
        '❌ I will meet you in 5 o\\\'clock. (Untuk jam wajib menggunakan at) → ✅ I will meet you at 5 o\\\'clock.',
        '❌ My birthday is in October 12th. (Jika ada tanggal lengkap, gunakan on) → ✅ My birthday is on October 12th.',
        '❌ She lives on Jakarta. (Jakarta adalah kota luas, gunakan in) → ✅ She lives in Jakarta.'
      ],
      examples: [
        'The course starts at 9:00 AM on Monday. (Kursus mulai jam 9 pagi pada hari Senin.)',
        'He lives in Jakarta in a quiet apartment. (Dia tinggal di Jakarta di apartemen yang tenang.)',
        'The key is on the table. (Kunci itu ada di atas meja.)',
        'I met him at the lobby. (Saya menemuinya di lobi.)'
      ],
      quiz: [
        { q: '"The concert starts ___ 8 PM ___ Saturday night."', opts: ['in / on', 'on / at', 'at / on', 'at / in'], answer: 2 },
        { q: '"She lives ___ Sudirman Street ___ a big apartment."', opts: ['in / on', 'on / in', 'at / in', 'on / on'], answer: 1 },
        { q: '"My family always gathers together ___ Christmas Day."', opts: ['in', 'on', 'at', 'by'], answer: 1 }
      ]
    },
    {
      id: 'g025',
      level: 'beginner',
      title: 'Singular & Plural Nouns',
      explanation: 'Menjelaskan perbedaan kata benda tunggal (satu buah) dan jamak (lebih dari satu). Biasanya ditandai dengan penambahan akhiran -s atau -es di ujung kata.',
      formula: 'Singular: A/An + Noun (a book, a cat)\\nPlural: Noun + s/es (books, boxes, babies - akhiran y berubah menjadi ies)\\nIrregular: child → children, man → men, foot → feet',
      usage: 'Menghitung kuantitas benda dalam kalimat agar selaras dengan predikat.',
      mistakes: [
        '❌ I have two child. (Dua berarti jamak, gunakan children) → ✅ I have two children.',
        '❌ She bought three box of apples. (Box berakhiran x, gunakan boxes) → ✅ She bought three boxes of apples.',
        '❌ All the mans are here. (Mans salah, bentuk jamaknya men) → ✅ All the men are here.'
      ],
      examples: [
        'This is a beautiful flower. (Ini adalah setangkai bunga yang indah.)',
        'These are beautiful flowers. (Ini adalah bunga-bunga yang indah.)',
        'There are five children playing in the park. (Ada lima anak bermain di taman.)',
        'My feet are cold. (Kedua kaki saya dingin.)'
      ],
      quiz: [
        { q: '"I saw three ___ (baby) in the room."', opts: ['babys', 'babies', 'baby', 'babieses'], answer: 1 },
        { q: '"All ___ (man) must register." (jamak)', opts: ['men', 'mans', 'mens', 'man'], answer: 0 },
        { q: '"She has two ___ (cat) at home."', opts: ['cat', 'cats', 'cates', 'caties'], answer: 1 }
      ]
    },
    {
      id: 'g026',
      level: 'beginner',
      title: 'Question Words (5W + 1H)',
      explanation: 'Kata tanya yang digunakan untuk menanyakan informasi spesifik seperti orang, benda, alasan, tempat, waktu, atau cara.',
      formula: 'Question Word + do/does/is/are + Subject + Verb?\\nWords: Who (Siapa), What (Apa), Where (Dimana), When (Kapan), Why (Kenapa), How (Bagaimana)',
      usage: 'Membuat kalimat tanya untuk menggali informasi.',
      mistakes: [
        '❌ Why you are late? (Urutan kata tanya harus diikuti aux/be dulu) → ✅ Why are you late?',
        '❌ Who did write this book? (Menanyakan subjek langsung tidak butuh did) → ✅ Who wrote this book?',
        '❌ Where you live? → ✅ Where do you live?'
      ],
      examples: [
        'Where do you live? (Di mana kamu tinggal?)',
        'Why are you crying? (Kenapa kamu menangis?)',
        'How does this work? (Bagaimana cara kerja ini?)',
        'Who is that man? (Siapa pria itu?)'
      ],
      quiz: [
        { q: '"___ do you go to school? - By bus."', opts: ['Why', 'How', 'Where', 'When'], answer: 1 },
        { q: '"___ is your birthday? - Next Monday."', opts: ['Where', 'Why', 'When', 'Who'], answer: 2 },
        { q: '"___ wrote this email? - John did."', opts: ['What', 'Which', 'Who', 'Whom'], answer: 2 }
      ]
    },

    // ── ENGLISH (10 TOPIK) ──
    {
      id: 'g006',
      level: 'english',
      title: 'Present Perfect Tense',
      explanation: 'Tense ini menghubungkan masa lalu dengan masa kini. Digunakan untuk kejadian yang sudah selesai dikerjakan tapi efek/hubungannya masih terasa sampai sekarang, atau pengalaman hidup.',
      formula: 'Positif (+): Subject + have/has + V3 (has untuk he/she/it)\\nNegatif (-): Subject + have/has + not + V3\\nTanya (?): Have/Has + Subject + V3?',
      usage: 'Menyatakan pengalaman hidup (pernah/belum pernah), perbuatan yang berulang, atau aksi yang efeknya masih berjalan.',
      mistakes: [
        '❌ I have went there. (Setelah have wajib V3, went adalah V2) → ✅ I have gone there.',
        '❌ She has visit Paris twice. (Visit harus V3) → ✅ She has visited Paris twice.',
        '❌ Have you ate? → ✅ Have you eaten?'
      ],
      examples: [
        'I have visited Japan three times. (Saya sudah mengunjungi Jepang tiga kali.)',
        'She has just finished her homework. (Dia baru saja menyelesaikan PR-nya.)',
        'Have you ever tried sushi? (Apakah kamu pernah mencoba sushi?)',
        'We haven\\\'t seen that movie yet. (Kami belum menonton film itu.)'
      ],
      quiz: [
        { q: '"She ___ (live) here for 5 years."', opts: ['lived', 'has lived', 'is living', 'lives'], answer: 1 },
        { q: '"Have you ___ (eat) breakfast?"', opts: ['eat', 'ate', 'eaten', 'eating'], answer: 2 },
        { q: 'Which uses present perfect correctly?', opts: ['I have seen him yesterday. (Salah karena ada penanda waktu lampau spesifik)', 'I have seen him before.', 'I saw him last night', 'Have you went?'], answer: 1 }
      ]
    },
    {
      id: 'g007',
      level: 'english',
      title: 'Passive Voice (Kalimat Pasif)',
      explanation: 'Passive voice memfokuskan kalimat pada benda yang terkena tindakan (objek), bukan pelakunya. Contoh: "Kue itu dimakan" (pasif) vs "Saya makan kue" (aktif).',
      formula: 'Subject + Be (am/is/are/was/were/been) + V3\\nSimple Present Pasif: is/are + V3\\nSimple Past Pasif: was/were + V3',
      usage: 'Digunakan ketika pelaku tindakan tidak penting, tidak diketahui, atau sengaja disembunyikan.',
      mistakes: [
        '❌ The book was wrote by him. (Wrote adalah V2, harus V3) → ✅ The book was written by him.',
        '❌ The letter is write every day. → ✅ The letter is written every day.',
        '❌ It was build in 1990. (Build adalah V1, bentuk V3-nya built) → ✅ It was built in 1990.'
      ],
      examples: [
        'The cake was eaten by the children. (Kue itu dimakan oleh anak-anak.)',
        'English is spoken worldwide. (Bahasa Inggris dituturkan di seluruh dunia.)',
        'The window was broken. (Jendela itu pecah.)',
        'This road was built in 1995. (Jalan ini dibangun tahun 1995.)'
      ],
      quiz: [
        { q: '"The email ___ (send) yesterday."', opts: ['sent', 'was sent', 'was send', 'is sent'], answer: 1 },
        { q: '"English ___ (speak) in many countries."', opts: ['speaks', 'is speaking', 'is spoken', 'spoken'], answer: 2 },
        { q: 'Active: "They built the bridge in 2000." → Passive?', opts: ['The bridge built in 2000.', 'The bridge was built in 2000.', 'The bridge is built in 2000.', 'The bridge were built in 2000.'], answer: 1 }
      ]
    },
    {
      id: 'g008',
      level: 'english',
      title: 'Conditional Sentences (Pengandaian)',
      explanation: 'Kalimat pengandaian (jika... maka...). Ada 4 tipe tergantung tingkat kemungkinan terjadinya peristiwa tersebut.',
      formula: 'Tipe 0 (Fakta): If + S + V1, S + V1\\nTipe 1 (Rencana Mungkin): If + S + V1, S + will + V1\\nTipe 2 (Khayalan Sekarang): If + S + V2 (were), S + would + V1\\nTipe 3 (Penyesalan Lalu): If + S + had + V3, S + would have + V3',
      usage: 'Menyatakan sebab-akibat imajiner, penyesalan, atau rencana bersyarat.',
      mistakes: [
        '❌ If I will go, I will call you. (Klausa "if" tidak boleh memakai will) → ✅ If I go, I will call you.',
        '❌ If I was rich, I will buy a car. (Di tipe 2, be wajib were untuk semua subjek) → ✅ If I were rich, I would buy a car.',
        '❌ If he had study, he would pass. → ✅ If he had studied, he would have passed.'
      ],
      examples: [
        'If it rains, the grass gets wet. (Tipe 0 - Pasti terjadi.)',
        'If I study hard, I will pass. (Tipe 1 - Mungkin lulus jika rajin.)',
        'If I were a king, I would help the poor. (Tipe 2 - Khayalan belaka.)',
        'If she had come, she would have met him. (Tipe 3 - Kejadian sudah terlanjur lewat.)'
      ],
      quiz: [
        { q: '"If I ___ rich, I would travel the world." (Type 2)', opts: ['am', 'was', 'were', 'will be'], answer: 2 },
        { q: '"If you study hard, you ___ pass." (Type 1)', opts: ['would', 'will', 'had', 'have'], answer: 1 },
        { q: '"If she had known, she ___ have told you." (Type 3)', opts: ['will', 'would', 'could', 'b&c correct'], answer: 3 }
      ]
    },
    {
      id: 'g009',
      level: 'english',
      title: 'Modal Verbs (Kata Kerja Bantu)',
      explanation: 'Kata kerja pembantu yang memberikan makna tambahan seperti kemampuan, izin, kewajiban, saran, atau kemungkinan.',
      formula: 'Subject + Modal + V1 murni (tanpa "to", tanpa s/es)\\nModals: can, could, may, might, should, must, would',
      usage: 'Menunjukkan kemampuan (can), kewajiban mutlak (must), saran (should), atau kemungkinan (may).',
      mistakes: [
        '❌ She can to swim. (Setelah modal tidak boleh menggunakan to) → ✅ She can swim.',
        '❌ You must to go. → ✅ You must go.',
        '❌ He should studies. (Setelah modal wajib V1 murni) → ✅ He should study.'
      ],
      examples: [
        'I can speak three languages. (Saya bisa berbicara tiga bahasa.)',
        'You should see a doctor. (Kamu sebaiknya ke dokter - saran.)',
        'It might rain tomorrow. (Mungkin besok hujan - kemungkinan kecil.)',
        'She must submit the form today. (Dia wajib mengumpulkan formulir hari ini.)'
      ],
      quiz: [
        { q: 'She ___ swim very well. (kemampuan)', opts: ['can to', 'can', 'is able', 'cans'], answer: 1 },
        { q: 'You ___ exercise regularly. (saran)', opts: ['must', 'should', 'would', 'might'], answer: 1 },
        { q: '"He ___ be late – traffic is bad." (kemungkinan)', opts: ['should', 'will', 'might', 'shall'], answer: 2 }
      ]
    },
    {
      id: 'g010',
      level: 'english',
      title: 'Relative Clauses (Who, Which, That)',
      explanation: 'Relative clause digunakan untuk menggabungkan dua kalimat dan memberi informasi tambahan tentang kata benda tanpa harus mengulang kata benda itu sendiri.',
      formula: 'Who = untuk orang (sebagai subjek)\\nWhich = untuk benda/hewan\\nThat = untuk orang/benda (sifatnya umum)\\nWhose = kepemilikan',
      usage: 'Memperluas informasi subjek/objek.',
      mistakes: [
        '❌ The book which I bought it is good. (Kelebihan kata "it" setelah relative clause) → ✅ The book which I bought is good.',
        '❌ The man who he helped me is kind. (Kelebihan kata "he") → ✅ The man who helped me is kind.',
        '❌ She is the girl who\\\'s bag was stolen. (Who\\\'s artinya who is, gunakan whose) → ✅ She is the girl whose bag was stolen.'
      ],
      examples: [
        'The woman who called you is my aunt. (Wanita yang meneleponmu itu adalah bibi saya.)',
        'The book that I borrowed is interesting. (Buku yang saya pinjam itu menarik.)',
        'This is the city where I was born. (Ini adalah kota di mana saya dilahirkan.)',
        'She works for a company which makes software. (Dia bekerja di perusahaan yang memproduksi perangkat lunak.)'
      ],
      quiz: [
        { q: '"The student ___ got the highest score was happy."', opts: ['which', 'where', 'who', 'whose'], answer: 2 },
        { q: '"The car ___ I bought last year is broken."', opts: ['who', 'whom', 'which', 'where'], answer: 2 },
        { q: '"The girl ___ brother is a doctor studies medicine."', opts: ['who', 'whom', 'which', 'whose'], answer: 3 }
      ]
    },
    {
      id: 'g019',
      level: 'english',
      title: 'Past Continuous Tense',
      explanation: 'Tense ini menerangkan aksi yang sedang dalam proses berjalan di masa lalu, sering terpotong oleh kejadian mendadak lainnya.',
      formula: 'Subject + was/were + V-ing\\nUsage: Sering dikombinasikan dengan kata penghubung "when" (saat) atau "while" (selagi).',
      usage: 'Memberikan latar belakang situasi suatu cerita masa lalu.',
      mistakes: [
        '❌ While I was cook, the phone rang. (Wajib V-ing) → ✅ While I was cooking, the phone rang.',
        '❌ They was playing football when it rained. (They berpasangan dengan were) → ✅ They were playing football when it rained.',
        '❌ What did you doing last night? → ✅ What were you doing last night?'
      ],
      examples: [
        'I was studying when the lights went out. (Saya sedang belajar saat lampu padam.)',
        'While they were walking home, they saw a cat. (Selagi mereka berjalan pulang, mereka melihat seekor kucing.)',
        'She was sleeping while her brother was studying. (Dia sedang tidur sementara kakaknya sedang belajar.)'
      ],
      quiz: [
        { q: '"I ___ (sleep) when you called me last night."', opts: ['slept', 'was sleeping', 'were sleeping', 'is sleeping'], answer: 1 },
        { q: '"While my mother ___ dinner, the doorbell rang."', opts: ['cooked', 'is cooking', 'was cooking', 'were cooking'], answer: 2 },
        { q: '"They ___ football when the storm began."', opts: ['were playing', 'was playing', 'played', 'are playing'], answer: 0 }
      ]
    },
    {
      id: 'g020',
      level: 'english',
      title: 'Direct and Indirect Speech',
      explanation: 'Mengubah kalimat langsung (kutipan langsung kata demi kata) menjadi kalimat tidak langsung (melaporkan perkataan tersebut). Biasanya tense kalimat mundur satu langkah.',
      formula: 'Direct: S + said, "I am happy"\\nIndirect: S + said that + Subject + was happy (Present menjadi Past)',
      usage: 'Melaporkan ucapan atau informasi dari orang lain secara tidak langsung.',
      mistakes: [
        '❌ He said me that he was tired. (Say tidak boleh langsung diikuti objek orang, gunakan tell) → ✅ He told me that he was tired.',
        '❌ She asked me where did I live. (Kalimat tanya tidak langsung tidak boleh berpola tanya) → ✅ She asked me where I lived.',
        '❌ He said that he will go. (Will mundur jadi would) → ✅ He said that he would go.'
      ],
      examples: [
        'Direct: "I love coding," he said. → Indirect: He said that he loved coding.',
        'Direct: "Where do you work?" she asked. → Indirect: She asked me where I worked.',
        'Direct: "Don\\\'t go!" he told her. → Indirect: He told her not to go.'
      ],
      quiz: [
        { q: 'Convert to indirect: She said, "I have finished my homework."', opts: ['She said that she has finished her homework.', 'She said that she had finished her homework.', 'She told that she finished her homework.', 'She said she finished her homework yesterday.'], answer: 1 },
        { q: 'He asked me: "Where ___?" (reported question)', opts: ['did I go', 'I went', 'do I go', 'have I gone'], answer: 1 },
        { q: 'Which sentence is grammatically correct?', opts: ['He told that he loved me.', 'He told me that he loved me.', 'He said me that he loved me.', 'He says me that he loves me.'], answer: 1 }
      ]
    },
    {
      id: 'g021',
      level: 'english',
      title: 'Gerunds vs Infinitives',
      explanation: 'Menentukan apakah kata kerja setelah kata kerja utama harus berbentuk V-ing (gerund) atau to-V (infinitive). Kuncinya adalah menghafal kata kerja sebelumnya.',
      formula: 'Verb + V-ing (contoh: enjoy, avoid, suggest, finish)\\nVerb + to-V (contoh: want, decide, hope, promise)',
      usage: 'Menyambung dua aktivitas dalam satu kalimat.',
      mistakes: [
        '❌ I enjoy to watch movies. (Enjoy harus diikuti V-ing) → ✅ I enjoy watching movies.',
        '❌ She decided buying a car. (Decide harus diikuti to-V) → ✅ She decided to buy a car.',
        '❌ He promised not being late. → ✅ He promised not to be late.'
      ],
      examples: [
        'We decided to study together tonight. (Kami memutuskan untuk belajar bersama malam ini.)',
        'I avoid eating spicy food. (Saya menghindari makan makanan pedas.)',
        'She managed to pass the interview. (Dia berhasil lolos wawancara.)',
        'He finished reading the novel. (Dia selesai membaca novel.)'
      ],
      quiz: [
        { q: '"She avoids ___ (eat) fast food."', opts: ['to eat', 'eating', 'eat', 'eaten'], answer: 1 },
        { q: '"They plan ___ (start) a business next year."', opts: ['starting', 'to start', 'start', 'started'], answer: 1 },
        { q: '"I will never forget ___ (meet) the president."', opts: ['to meet', 'meeting', 'meet', 'met'], answer: 1 }
      ]
    },
    {
      id: 'g027',
      level: 'english',
      title: 'Comparison Degrees',
      explanation: 'Tingkat perbandingan kata sifat. Terdiri dari tingkat setara (positive), tingkat lebih (comparative), dan tingkat paling/tertinggi (superlative).',
      formula: 'Comparative: Adj + -er (satu suku kata: taller) / more + Adj (dua/lebih suku kata: more beautiful) + than\\nSuperlative: the + Adj + -est (tallest) / the most + Adj (most beautiful)',
      usage: 'Membandingkan dua objek atau menunjuk satu objek paling menonjol dari kelompoknya.',
      mistakes: [
        '❌ She is more taller than me. (Taller sudah comparative, jangan pakai more lagi) → ✅ She is taller than me.',
        '❌ He is the most smart student. (Smart berakhiran est, bukan most) → ✅ He is the smartest student.',
        '❌ This book is more better. (Better sudah comparative dari good, jangan pakai more) → ✅ This book is better.'
      ],
      examples: [
        'My brother is taller than me. (Kakak saya lebih tinggi dari saya.)',
        'This car is more expensive than that one. (Mobil ini lebih mahal daripada yang itu.)',
        'She is the smartest student in the class. (Dia adalah murid terpintar di kelas.)'
      ],
      quiz: [
        { q: '"This phone is ___ than mine."', opts: ['expensive', 'more expensive', 'most expensive', 'expensiver'], answer: 1 },
        { q: '"He is the ___ (good) football player in town."', opts: ['goodest', 'better', 'best', 'most good'], answer: 2 },
        { q: '"A plane is ___ than a train."', opts: ['fast', 'faster', 'fastest', 'more fast'], answer: 1 }
      ]
    },
    {
      id: 'g028',
      level: 'english',
      title: 'Question Tags',
      explanation: 'Ekor pertanyaan pendek di akhir kalimat untuk menegaskan atau meminta persetujuan (biasa diartikan "...kan?" atau "...bukan?").',
      formula: 'Pernyataan (+), tag (-) → She is smart, isn\\\'t she?\\nPernyataan (-), tag (+) → You don\\\'t like tea, do you?\\nTag disesuaikan dengan auxiliary verb/tenses utama.',
      usage: 'Memastikan informasi dalam obrolan santai sehari-hari.',
      mistakes: [
        '❌ You are a student, aren\\\'t you? (Benar) / ❌ You live here, aren\\\'t you? (Salah, live butuh auxiliary do/don\\\'t) → ✅ You live here, don\\\'t you?',
        '❌ She can swim, doesn\\\'t she? (Ada modal can, gunakan modalnya) → ✅ She can swim, can\\\'t she?',
        '❌ I am right, am not I? (Bentuk am not I tidak ada, gunakan aren\\\'t I) → ✅ I am right, aren\\\'t I?'
      ],
      examples: [
        'It is hot today, isn\\\'t it? (Hari ini panas, kan?)',
        'You haven\\\'t seen him, have you? (Kamu belum melihatnya, kan?)',
        'He will come, won\\\'t he? (Dia akan datang, kan?)',
        'She doesn\\\'t work here, does she? (Dia tidak bekerja di sini, kan?)'
      ],
      quiz: [
        { q: '"You like tea, ___?"', opts: ['aren\\\'t you', 'don\\\'t you', 'do you', 'like you'], answer: 1 },
        { q: '"She hasn\\\'t arrived yet, ___?"', opts: ['has she', 'hasn\\\'t she', 'does she', 'is she'], answer: 0 },
        { q: '"I am late, ___?"', opts: ['am not I', 'aren\\\'t I', 'don\\\'t I', 'isn\\\'t I'], answer: 1 }
      ]
    },

    // ── TOEFL (10 TOPIK) ──
    {
      id: 'g011',
      level: 'toefl',
      title: 'Subjunctive Mood',
      explanation: 'Digunakan untuk mengekspresikan urgensi, saran penting, perintah formal, atau rekomendasi kuat setelah kata-kata seperti suggest, insist, recommend, crucial, important.',
      formula: 'Subject + verb (suggest/insist) + that + Subject + V1 murni (tanpa to, tanpa s/es meskipun he/she/it)\\nUntuk to-be: gunakan "be" untuk semua subjek\\nNegatif: that + Subject + not + V1',
      usage: 'Dipakai pada kalimat akademis TOEFL Structure untuk menunjukkan instruksi formal.',
      mistakes: [
        '❌ I suggest that she goes home. (Setelah suggest, kata kerja harus bare infinitive) → ✅ I suggest that she go home.',
        '❌ It is crucial that he is here on time. (Gunakan be) → ✅ It is crucial that he be here on time.',
        '❌ They insisted that he not goes. → ✅ They insisted that he not go.'
      ],
      examples: [
        'The doctor recommended that she rest for three days. (Dokter menyarankan agar dia beristirahat tiga hari.)',
        'It is essential that everyone be present. (Sangat penting bagi semua orang untuk hadir.)',
        'She insisted that he not be late. (Dia mendesak agar dia tidak terlambat.)'
      ],
      quiz: [
        { q: '"The teacher suggested that he ___ more carefully."', opts: ['reads', 'read', 'is reading', 'to read'], answer: 1 },
        { q: '"It is important that she ___ the document."', opts: ['submits', 'submitted', 'submit', 'is submitting'], answer: 2 },
        { q: '"They demanded that the rule ___ changed."', opts: ['is', 'was', 'be', 'been'], answer: 2 }
      ]
    },
    {
      id: 'g012',
      level: 'toefl',
      title: 'Inversion (Pembalikan Kalimat)',
      explanation: 'Inversion membalik susunan subjek dan kata kerja bantu (auxiliary verb) demi penekanan. Sering dipicu di awal kalimat oleh kata keterangan negatif (rarely, never, seldom, barely) atau frasa "only".',
      formula: 'Kata keterangan negatif + auxiliary/modal + Subject + Verb utama',
      usage: 'Gaya bahasa tertulis formal akademis, sangat sering diuji di TOEFL grammar.',
      mistakes: [
        '❌ Never I have seen such beauty. (Pola harus diinversi) → ✅ Never have I seen such beauty.',
        '❌ Rarely he comes on time. (Butuh kata bantu does) → ✅ Rarely does he come on time.',
        '❌ Only then I realized my mistake. → ✅ Only then did I realize my mistake.'
      ],
      examples: [
        'Never have I witness such dedication. (Belum pernah saya menyaksikan dedikasi seperti ini.)',
        'Seldom does he complain. (Jarang sekali dia mengeluh.)',
        'Not only did he win, but he also broke the record. (Dia tidak hanya menang, tapi juga memecahkan rekor.)'
      ],
      quiz: [
        { q: '"Never ___ such a difficult exam."', opts: ['I have seen', 'have I seen', 'I saw', 'saw I'], answer: 1 },
        { q: '"Seldom ___ late."', opts: ['he is', 'is he', 'he was', 'was it'], answer: 1 },
        { q: '"Not only ___ first, but he also won the prize."', opts: ['he finished', 'did he finish', 'he did finish', 'finished he'], answer: 1 }
      ]
    },
    {
      id: 'g013',
      level: 'toefl',
      title: 'Parallel Structure (Kesejajaran)',
      explanation: 'Struktur paralel menuntut semua elemen dalam daftar atau perbandingan memiliki kelas kata atau bentuk tata bahasa yang setara.',
      formula: 'Elemen A, Elemen B, dan Elemen C (semua harus berupa noun, gerund, adj, atau infinitive yang seragam)\\nNot only A but also B (A dan B harus setara)',
      usage: 'Menyusun kalimat akademis agar seimbang, rapi, dan mudah dibaca.',
      mistakes: [
        '❌ She likes singing, to dance, and swimming. (Bentuk to dance merusak struktur paralel) → ✅ She likes singing, dancing, and swimming.',
        '❌ The project was expensive, time-consuming, and a failure. (Benda a failure merusak susunan kata sifat) → ✅ The project was expensive, time-consuming, and unsuccessful.',
        '❌ Both the manager and working staff. → ✅ Both the manager and the staff.'
      ],
      examples: [
        'He is smart, honest, and hardworking. (Semuanya kata sifat.)',
        'She loves swimming, running, and cycling. (Semuanya gerund.)',
        'You can either write a paper or take the final exam. (Keduanya frasa kata kerja.)'
      ],
      quiz: [
        { q: '"She likes reading, writing, and ___."', opts: ['to draw', 'draws', 'drawing', 'drawn'], answer: 2 },
        { q: '"He is tall, handsome, and ___."', opts: ['intelligence', 'intelligent', 'intelligently', 'being intelligent'], answer: 1 },
        { q: '"Not only ___ smart, but she is also kind."', opts: ['she is', 'is she', 'she was', 'was she'], answer: 1 }
      ]
    },
    {
      id: 'g014',
      level: 'toefl',
      title: 'Participial Phrases',
      explanation: 'Frasa yang berawal dengan Present Participle (V-ing) atau Past Participle (V3) sebagai penjelas singkat subjek utama. Sifatnya meringkas kalimat.',
      formula: 'V-ing phrase (makna aktif) / V3 phrase (makna pasif), + Subject + Verb + Object\\nSubjek di kalimat utama harus merupakan pelaku yang logis dari frasa pembuka.',
      usage: 'Penyusunan kalimat deskriptif kompleks di tulisan akademis.',
      mistakes: [
        '❌ Walking down the street, the rain started. (Dangling modifier: seolah-olah hujan yang berjalan kaki) → ✅ Walking down the street, I felt the rain start.',
        '❌ Finished the test, she went home. (Wajib ditambahkan having untuk arti setelah selesai) → ✅ Having finished the test, she went home.',
        '❌ Placed on the table, I ate the cake. → ✅ Placed on the table, the cake was eaten by me.'
      ],
      examples: [
        'Having studied all night, he fell asleep. (Setelah belajar semalaman, dia tertidur.)',
        'Dressed in black, she stood out in the crowd. (Mengenakan pakaian hitam, dia mencolok di keramaian.)',
        'Knowing the answers, she raised her hand. (Karena mengetahui jawabannya, dia mengacungkan tangan.)'
      ],
      quiz: [
        { q: '"___ the assignment, she went to bed."', opts: ['Finishing', 'Having finished', 'Finished', 'Being finished'], answer: 1 },
        { q: '"___ in China, this product is very popular."', opts: ['Making', 'Made', 'Having made', 'Being making'], answer: 1 },
        { q: 'Which has a dangling modifier?', opts: ['Studying hard, she passed.', 'Having run a mile, she was tired.', 'Walking to school, it rained.', 'Finished with work, he rested.'], answer: 2 }
      ]
    },
    {
      id: 'g015',
      level: 'toefl',
      title: 'Noun Clauses',
      explanation: 'Klausa yang bertindak sebagai satu kata benda utuh. Bisa menjabat sebagai subjek maupun objek kalimat.',
      formula: 'S + V + [that/what/how/whether + Subject + Verb] (ingat: urutan kata di dalam noun clause adalah subjek lalu kata kerja, bukan pola tanya)',
      usage: 'Pernyataan tidak langsung, fakta terbukti, pelaporan analisis ilmiah.',
      mistakes: [
        '❌ I know where is he. (Di dalam klausa harus berpola positif, bukan tanya) → ✅ I know where he is.',
        '❌ What did he say surprised me. → ✅ What he said surprised me.',
        '❌ I wonder that she will join. (Menyatakan ragu gunakan whether/if) → ✅ I wonder whether she will join.'
      ],
      examples: [
        'I believe that she is telling the truth. (Saya percaya bahwa dia jujur.)',
        'What he wrote was highly controversial. (Apa yang dia tulis sangat kontroversial.)',
        'He asked whether they had paid. (Dia bertanya apakah mereka sudah membayar.)'
      ],
      quiz: [
        { q: '"I don\\\'t know ___ he lives. (where)"', opts: ['where is he', 'where does he lives', 'where he lives', 'where he is living always'], answer: 2 },
        { q: '"___ she said surprised everyone."', opts: ['That', 'What', 'Which', 'Who'], answer: 1 },
        { q: '"It is essential ___ all students attend."', opts: ['if', 'whether', 'that', 'what'], answer: 2 }
      ]
    },
    {
      id: 'g022',
      level: 'toefl',
      title: 'Reduced Relative Clauses',
      explanation: 'Menyederhanakan relative clause (who/which/that) dengan membuang relative pronoun dan kata bantu "be" (to be) agar kalimat lebih ringkas.',
      formula: 'Aktif: Buang who/which/that + be, sisakan V-ing\\nPasif: Buang who/which/that + be, sisakan V3',
      usage: 'TOEFL Academic Reading & Writing untuk mengefisiensikan kalimat.',
      mistakes: [
        '❌ The book written by him it became a bestseller. (Pengulangan subjek: book dan it) → ✅ The book written by him became a bestseller.',
        '❌ The people who working here are friendly. (Jika ada who, harus ada to-be: who are working. Atau hilangkan who sekalian) → ✅ The people working here are friendly.'
      ],
      examples: [
        'The candidate selected by the board accepted the offer. (Dari: The candidate who was selected...)',
        'Students scoring above 90% receive prizes. (Dari: Students who score...)',
        'The articles published in this journal are quality research. (Dari: The articles which are published...)'
      ],
      quiz: [
        { q: '"The cars ___ (produce) in this factory are exported."', opts: ['producing', 'produced', 'which produced', 'are produced'], answer: 1 },
        { q: '"Anyone ___ (wish) to apply must submit a form."', opts: ['wishing', 'wished', 'who wishing', 'wishes'], answer: 0 },
        { q: 'Identify the grammatically correct reduced sentence:', opts: ['The girl selected for the team she is my cousin.', 'The girl selected for the team is my cousin.', 'The girl who selected for the team is my cousin.', 'The girl selecting for the team is my cousin.'], answer: 1 }
      ]
    },
    {
      id: 'g023',
      level: 'toefl',
      title: 'Advanced Subject-Verb Agreement',
      explanation: 'Aturan penyesuaian antara subjek dan kata kerja pada struktur kompleks yang sengaja mengecoh (misalnya disisipi kata keterangan tambahan).',
      formula: 'Subject + (together with, as well as, along with, in addition to) + Verb (Verb hanya dipengaruhi oleh Subject pertama)\\nExpressions of quantity: All, Some, Most + of the + noun (Verb ditentukan oleh noun setelah "of")',
      usage: 'Memastikan kecocokan subjek-predikat dalam kalimat beranak-pinak.',
      mistakes: [
        '❌ The box of chocolates are empty. (Subjek utama adalah box - tunggal, bukan chocolates) → ✅ The box of chocolates is empty.',
        '❌ Either the teachers or the director are here. (Verb condong ke subjek terdekat: director - tunggal) → ✅ Either the teachers or the director is here.',
        '❌ Most of the oil were spilled. (Oil tidak bisa dihitung, gunakan was) → ✅ Most of the oil was spilled.'
      ],
      examples: [
        'The manager, along with his assistants, is planning the launch. (Manager = tunggal.)',
        'Some of the apples are rotten. (Apples = jamak.)',
        'One of the main reasons is poor planning. (One = tunggal.)'
      ],
      quiz: [
        { q: '"One of the students ___ (be) absent today."', opts: ['are', 'is', 'were', 'being'], answer: 1 },
        { q: '"The senator, accompanied by his aides, ___ (arrive) shortly."', opts: ['arrive', 'arrives', 'are arriving', 'have arrived'], answer: 1 },
        { q: '"Neither the teacher nor the students ___ (know) the answer."', opts: ['knows', 'know', 'is knowing', 'has known'], answer: 1 }
      ]
    },
    {
      id: 'g024',
      level: 'toefl',
      title: 'Inverted Conditionals (Advanced)',
      explanation: 'Membuat kalimat pengandaian formal tingkat tinggi tanpa menggunakan kata hubung "if". Caranya adalah dengan membuang "if" dan meletakkan kata bantu di depan subjek.',
      formula: 'Tipe 1: Should + Subject + V1 (Should you require... = If you should require...)\\nTipe 2: Were + Subject + to-V1 (Were I to go... = If I went...)\\nTipe 3: Had + Subject + V3 (Had they arrived... = If they had arrived...)',
      usage: 'Penulisan karya ilmiah formal, sastra, dan soal-soal struktur TOEFL.',
      mistakes: [
        '❌ Had I went to the party, I would have met her. (Had wajib diikuti V3, went adalah V2) → ✅ Had I gone to the party, I would have met her.',
        '❌ If had I known the truth. (Jika diinversi, kata "if" wajib dihapus) → ✅ Had I known the truth.'
      ],
      examples: [
        'Should you need help, call me. (Jika sekiranya Anda butuh bantuan, hubungi saya.)',
        'Were I in your shoes, I would resign. (Seandainya saya jadi kamu, saya akan mengundurkan diri.)',
        'Had she studied, she would have passed. (Seandainya dia belajar dulu, dia pasti sudah lulus.)'
      ],
      quiz: [
        { q: '"___ he studied harder, he would have passed the test." (Type 3)', opts: ['If he had', 'Had he', 'Should he', 'Were he'], answer: 1 },
        { q: '"___ you have any questions, feel free to ask." (Type 1)', opts: ['Should', 'Had', 'Were', 'If did'], answer: 0 },
        { q: '"___ I to offer you the job, would you accept it?" (Type 2)', opts: ['Had', 'Should', 'Were', 'Did'], answer: 2 }
      ]
    },
    {
      id: 'g029',
      level: 'toefl',
      title: 'Dangling Modifiers',
      explanation: 'Kesalahan struktur di mana frasa penjelas pembuka menggantung karena salah menerangkan subjek utama kalimat setelah tanda koma.',
      formula: 'Frasa Pembuka (menjelaskan A), [Subjek Utama Kalimat] + V... (Subjek utama wajib berupa si A, bukan objek lain)',
      usage: 'Mendeteksi kerancuan makna subjek penjelas di soal TOEFL structure.',
      mistakes: [
        '❌ Having finished the report, the computer was turned off. (Komputer tidak bisa membuat laporan, pelakunya manusia) → ✅ Having finished the report, John turned off the computer.',
        '❌ While driving home, a dog crossed the road. (Anjing tidak sedang menyetir mobil) → ✅ While driving home, I saw a dog cross the road.'
      ],
      examples: [
        'Looking out the window, she saw a shooting star. (Pelakunya "she", kalimat benar.)',
        'Built of solid oak, the table was heavy. (Meja terbuat dari kayu ek, kalimat benar.)'
      ],
      quiz: [
        { q: '"Walking in the park, ___." (cari subjek logis)', opts: ['a coin was found by me', 'I found a coin', 'the sky began to rain', 'my hat blew away'], answer: 1 },
        { q: '"Having finished the exam, ___."', opts: ['the papers were collected', 'the classroom was quiet', 'the students left the room', 'the bell rang'], answer: 2 },
        { q: 'Which sentence contains a dangling modifier?', opts: ['Covered in mud, the dog looked happy.', 'Covered in mud, I washed the dog.', 'To pass the test, studying hard is required.', 'To pass the test, you must study hard.'] , answer: 2 }
      ]
    },
    {
      id: 'g030',
      level: 'toefl',
      title: 'Causative Verbs (Have, Get, Make, Let)',
      explanation: 'Kata kerja yang digunakan ketika kita menyuruh, meminta, memaksa, atau membiarkan orang lain melakukan suatu pekerjaan untuk kita.',
      formula: 'Aktif: S + make/let/have + Agen + V1 murni (tanpa to) / S + get + Agen + to-V1\\nPasif (semua kata kerja): S + have/get + Objek Benda + V3',
      usage: 'Menyatakan aksi pendelegasian tugas (seperti servis mobil, potong rambut).',
      mistakes: [
        '❌ I will have my assistant to copy the files. (Have aktif memakai V1 murni) → ✅ I will have my assistant copy the files.',
        '❌ She got him clean the kitchen. (Get aktif wajib memakai to-V1) → ✅ She got him to clean the kitchen.',
        '❌ I had my hair cutted. (Cutted tidak ada, V3 dari cut tetap cut) → ✅ I had my hair cut.'
      ],
      examples: [
        'I had the mechanic repair my car. (Aktif - Saya menyuruh mekanik memperbaiki mobil saya.)',
        'I got my sister to clean the room. (Aktif - Saya membujuk adik saya membersihkan kamar.)',
        'I had my car repaired. (Pasif - Mobil saya diperbaiki oleh orang lain.)',
        'She lets her children play outside. (Dia membiarkan anak-anaknya bermain di luar.)'
      ],
      quiz: [
        { q: '"I had my house ___ (paint) last week." (pasif)', opts: ['paint', 'to paint', 'painted', 'painting'], answer: 2 },
        { q: '"She got the plumber ___ (fix) the sink." (aktif get)', opts: ['fix', 'to fix', 'fixed', 'fixing'], answer: 1 },
        { q: '"My boss made me ___ (work) overtime today." (aktif make)', opts: ['work', 'to work', 'worked', 'working'], answer: 0 }
      ]
    }
  ];
}
"""

    # We replace the text in content
    new_content = content[:start_idx] + new_grammar_function + content[end_idx:]

    with open(filepath, "w", encoding="utf-8") as f:
        f.write(new_content)

    print("Successfully replaced and expanded grammar database in csv-parser.js")

if __name__ == "__main__":
    main()
