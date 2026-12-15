/**
 * English Master - CSV Parser
 * Parses CSV files from the /data directory
 */

/**
 * Parse a CSV string into array of objects
 * Handles quoted fields containing commas or newlines
 */
function parseCSV(csvText) {
  const lines = String(csvText || '').replace(/^\uFEFF/, '').trim().split('\n');
  if (lines.length < 2) return [];

  const headers = parseCSVLine(lines[0]).map(h => h.replace(/^\uFEFF/, '').trim());
  const result = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const values = parseCSVLine(line);
    const obj = {};
    headers.forEach((header, idx) => {
      obj[header.trim()] = values[idx] !== undefined ? values[idx].trim() : '';
    });
    result.push(obj);
  }

  return result;
}

/**
 * Parse a single CSV line, handling quoted fields
 */
function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }

  result.push(current);
  return result;
}

/**
 * Fetch and parse a CSV file
 */
async function fetchCSV(filepath) {
  try {
    const response = await fetch(filepath);
    if (!response.ok) throw new Error(`HTTP ${response.status}: ${filepath}`);
    const text = await response.text();
    return parseCSV(text);
  } catch (err) {
    console.error(`Failed to load CSV: ${filepath}`, err);
    return [];
  }
}

/**
 * Load all data files and return structured data
 */
async function loadAllData() {
  console.log('Loading data files...');

  let beginnerRaw = [];
  let englishRaw = [];
  let toeflRaw = [];
  let idiomRaw = [];
  let slangRaw = [];

  const useFallback = window.location.protocol === 'file:';

  if (useFallback) {
    console.log('Using embedded fallback data (file:// protocol detected)');
    if (window.FALLBACK_DATA) {
      beginnerRaw = window.FALLBACK_DATA.beginnerRaw || [];
      englishRaw = window.FALLBACK_DATA.englishRaw || [];
      toeflRaw = window.FALLBACK_DATA.toeflRaw || [];
      idiomRaw = window.FALLBACK_DATA.idiomRaw || [];
      slangRaw = window.FALLBACK_DATA.slangRaw || [];
    } else {
      console.warn('FALLBACK_DATA not found, using empty data');
    }
  } else {
    const base = getAppBase();
    try {
      const results = await Promise.all([
        fetchCSV(base + 'data/vocabulary_beginner.csv'),
        fetchCSV(base + 'data/vocabulary_english.csv'),
        fetchCSV(base + 'data/vocabulary_toefl.csv'),
        fetchCSV(base + 'data/idiom.csv'),
        fetchCSV(base + 'data/slang.csv')
      ]);
      beginnerRaw = results[0];
      englishRaw = results[1];
      toeflRaw = results[2];
      idiomRaw = results[3];
      slangRaw = results[4];
    } catch (e) {
      console.warn('Failed to fetch CSV files, falling back to embedded data:', e);
      if (window.FALLBACK_DATA) {
        beginnerRaw = window.FALLBACK_DATA.beginnerRaw || [];
        englishRaw = window.FALLBACK_DATA.englishRaw || [];
        toeflRaw = window.FALLBACK_DATA.toeflRaw || [];
        idiomRaw = window.FALLBACK_DATA.idiomRaw || [];
        slangRaw = window.FALLBACK_DATA.slangRaw || [];
      }
    }
  }

  const cleanSlashes = (str) => {
    return str.replace(/\s*\/\s*/g, '; ');
  };

  // Normalize vocabulary data
  const normalizeVocab = (rows, level) => rows.map((row, idx) => ({
    id: String(row.id || row.No || row.Nomer || row['\uFEFFNomer'] || row['\uFEFFNo'] || (idx + 1)).trim(),
    word: (row.word || row.Word || '').trim(),
    meaning: cleanSlashes((row.meaning || row.Meaning || '').trim()),
    level: level
  })).filter(r => r.word);

  // Normalize idiom data
  const normalizeIdiom = (rows) => rows.map((row, idx) => ({
    id: String(row.Nomer || row['\uFEFFNomer'] || row.No || row.id || (idx + 1)).trim(),
    idiom: (row.Idioms || row.idiom || '').trim(),
    meaning: cleanSlashes((row.Arti || row.meaning || '').trim()),
    nuance: (row.Nuance || '').trim()
  })).filter(r => r.idiom);

  // Normalize slang data
  const normalizeSlang = (rows) => rows.map((row, idx) => ({
    id: String(row.No || row['\uFEFFNo'] || row.id || (idx + 1)).trim(),
    slang: (row['Slang Word'] || row.slang || '').trim(),
    meaning: cleanSlashes((row.Meaning || row.meaning || '').trim()),
    example: (row['Example Sentence'] || row.example || '').trim()
  })).filter(r => r.slang);

  // Process reading data to change slashes to semicolons in data-meaning attributes and vocab lists
  const processedReading = getBuiltinReading().map(r => {
    let content = r.content || '';
    content = content.replace(/data-meaning="([^"]+)"/g, (match, p1) => {
      return `data-meaning="${p1.replace(/\s*\/\s*/g, '; ')}"`;
    });
    const vocabList = (r.vocabulary || []).map(v => ({
      ...v,
      meaning: cleanSlashes(v.meaning)
    }));
    return { ...r, content, vocabulary: vocabList };
  });

  const data = {
    beginner: { vocab: normalizeVocab(beginnerRaw, 'beginner') },
    english: { vocab: normalizeVocab(englishRaw, 'english') },
    toefl: { vocab: normalizeVocab(toeflRaw, 'toefl') },
    idioms: normalizeIdiom(idiomRaw),
    slang: normalizeSlang(slangRaw),
    grammar: getBuiltinGrammar(),
    reading: processedReading
  };

  console.log('Data loaded:', {
    beginner: data.beginner.vocab.length,
    english: data.english.vocab.length,
    toefl: data.toefl.vocab.length,
    idioms: data.idioms.length,
    slang: data.slang.length,
    grammar: data.grammar.length,
    reading: data.reading.length
  });

  return data;
}

/**
 * Built-in Grammar Data
 * (grammar.csv not provided, built in JS)
 */
function getBuiltinGrammar() {
  return [
    // ── BEGINNER (10 TOPIK) ──
    {
      id: 'g001',
      level: 'beginner',
      title: 'Simple Present Tense',
      explanation: 'Tense ini digunakan untuk membicarakan kenyataan atau fakta umum, kebiasaan sehari-hari, atau situasi yang sifatnya permanen. Bayangkan ini sebagai aktivitas yang kamu lakukan secara rutin.',
      formula: 'Positif (+): Subject + V1 (tambahkan s/es jika Subject he/she/it)\nNegatif (-): Subject + do/does + not + V1\nTanya (?): Do/Does + Subject + V1?',
      summaryTable: `<table><tr><th>Subjek</th><th>Positif</th><th>Negatif</th><th>Tanya</th></tr>
<tr><td>I / You / We / They</td><td>I <b>work</b></td><td>I <b>don't work</b></td><td><b>Do</b> I work?</td></tr>
<tr><td>He / She / It</td><td>She <b>works</b></td><td>She <b>doesn't work</b></td><td><b>Does</b> she work?</td></tr></table>`,
      tips: 'Ingat rumus "HE SHE IT → tambah S". Kata kerja yang diakhiri -sh, -ch, -x, -o → tambah -es (watches, goes). Kata kerja berakhiran konsonan + y → ubah y → ies (study → studies).',
      usage: 'Fakta umum (The sun rises in the east), kebiasaan (I wake up at 6 AM), jadwal resmi (The train leaves at 8 PM).',
      mistakes: [
        '❌ She go to school every day. → ✅ She goes to school every day. (he/she/it wajib +s/es)',
        '❌ He don\'t like coffee. → ✅ He doesn\'t like coffee. (he/she/it pakai does, bukan do)',
        '❌ Do she work here? → ✅ Does she work here?'
      ],
      examples: [
        'I eat breakfast every morning. (Saya sarapan setiap pagi.)',
        'The sun rises in the east. (Matahari terbit di sebelah timur.)',
        'She doesn\'t drink coffee. (Dia tidak minum kopi.)',
        'Do you speak English? (Apakah kamu berbicara bahasa Inggris?)',
        'Water boils at 100 degrees Celsius. (Air mendidih di 100 derajat Celsius — fakta ilmiah.)',
        'My father watches TV every night. (Ayahku menonton TV setiap malam.)'
      ],
      conversations: [
        { speaker: 'A', text: 'What do you usually do on weekends?' },
        { speaker: 'B', text: 'I usually go to the gym and read books. How about you?' },
        { speaker: 'A', text: 'I don\'t do much. I just sleep and watch Netflix.' },
        { speaker: 'B', text: 'Ha! My sister does the same thing every weekend.' }
      ],
      fillIn: [
        { sentence: 'She ___ (go) to school every day.', answer: 'goes', hint: 'Subjeknya he/she/it, jadi kata kerja tambah -s/es' },
        { sentence: 'They ___ (not/like) spicy food.', answer: "don't like", hint: 'Subjek they pakai do not' },
        { sentence: '___ he work here? (tanya)', answer: 'Does', hint: 'Subjek he pakai Does untuk kalimat tanya' },
        { sentence: 'Water ___ (boil) at 100°C.', answer: 'boils', hint: 'Fakta ilmiah, water = it, tambah -s' }
      ],
      quiz: [
        { q: 'Choose the correct form: "She ___ to school every day."', opts: ['go', 'goes', 'going', 'gone'], answer: 1 },
        { q: 'Which sentence is correct?', opts: ['He don\'t like fish.', 'He doesn\'t likes fish.', 'He doesn\'t like fish.', 'He not likes fish.'], answer: 2 },
        { q: '"___ they speak English?"', opts: ['Does', 'Do', 'Are', 'Is'], answer: 1 },
        { q: '"My sister ___ (study) English every evening."', opts: ['study', 'studies', 'studied', 'studying'], answer: 1 },
        { q: 'Which is a correct negative sentence?', opts: ['She not drinks milk.', 'She don\'t drink milk.', 'She doesn\'t drink milk.', 'She doesn\'t drinks milk.'], answer: 2 }
      ]
    },
    {
      id: 'g002',
      level: 'beginner',
      title: 'Simple Past Tense',
      explanation: 'Tense ini digunakan untuk menyatakan kejadian yang sudah selesai dilakukan di masa lampau pada waktu yang jelas (kemarin, minggu lalu, tahun lalu, tadi pagi).',
      formula: 'Positif (+): Subject + V2 (Regular: +ed, Irregular: bentuk ke-2 khusus)\nNegatif (-): Subject + did + not + V1 (kembali ke V1 setelah did)\nTanya (?): Did + Subject + V1?',
      summaryTable: `<table><tr><th>Jenis Kata Kerja</th><th>Contoh</th><th>Bentuk Lampau</th></tr>
<tr><td>Regular (beraturan)</td><td>walk, play, watch</td><td>walked, played, watched</td></tr>
<tr><td>Irregular (tidak beraturan)</td><td>go, eat, see</td><td>went, ate, saw</td></tr>
<tr><td>Negatif (semua subjek)</td><td>I / She / They</td><td>didn't + V1 (go, eat, see)</td></tr></table>`,
      tips: 'Kata kunci Simple Past: yesterday, last week/month/year, ago, in 2020, when I was young. Setelah "didn\'t", kata kerja SELALU kembali ke V1 murni!',
      usage: 'Menceritakan pengalaman liburan, kejadian kemarin, atau sejarah.',
      mistakes: [
        '❌ I didn\'t went to the store. → ✅ I didn\'t go to the store. (Setelah didn\'t wajib V1)',
        '❌ She goed to the market. → ✅ She went to the market. (go adalah irregular verb)',
        '❌ Did you went there? → ✅ Did you go there? (Setelah did wajib V1)'
      ],
      examples: [
        'I watched a movie last night. (Saya menonton film tadi malam.)',
        'She went to Bali last year. (Dia pergi ke Bali tahun lalu.)',
        'They didn\'t come to the party. (Mereka tidak datang ke pesta.)',
        'Did you see that film? (Apakah kamu melihat film itu?)',
        'He ate lunch at noon and then slept. (Dia makan siang di sore hari lalu tidur.)',
        'We played football when we were kids. (Kami bermain sepak bola sewaktu kecil.)'
      ],
      conversations: [
        { speaker: 'A', text: 'How was your weekend?' },
        { speaker: 'B', text: 'It was great! I went to the beach with my family.' },
        { speaker: 'A', text: 'Really? Did you swim?' },
        { speaker: 'B', text: 'Yes, we did! We also ate a lot of seafood. It was delicious.' },
        { speaker: 'A', text: 'I didn\'t do anything. I just stayed home and slept.' }
      ],
      fillIn: [
        { sentence: 'He ___ (go) to school yesterday.', answer: 'went', hint: 'go adalah irregular verb, bentuk pastnya went' },
        { sentence: 'I ___ (not/eat) breakfast this morning.', answer: "didn't eat", hint: 'Setelah didn\'t gunakan V1' },
        { sentence: '___ she call you last night?', answer: 'Did', hint: 'Kalimat tanya Simple Past selalu diawali Did' },
        { sentence: 'They ___ (play) football yesterday.', answer: 'played', hint: 'play adalah regular verb, tambah -ed' }
      ],
      quiz: [
        { q: '"He ___ (go) to school yesterday."', opts: ['go', 'went', 'goes', 'going'], answer: 1 },
        { q: 'Which is correct?', opts: ['I didn\'t went.', 'I didn\'t go.', 'I not went.', 'I not go.'], answer: 1 },
        { q: '"___ she call you?"', opts: ['Do', 'Did', 'Does', 'Has'], answer: 1 },
        { q: '"We ___ (watch) a movie last night."', opts: ['watch', 'watches', 'watched', 'watching'], answer: 2 },
        { q: 'Which sentence uses Simple Past correctly?', opts: ['I see him yesterday.', 'She didn\'t came.', 'Did they went?', 'He ate the whole pizza.'], answer: 3 }
      ]
    },
    {
      id: 'g003',
      level: 'beginner',
      title: 'Present Continuous Tense',
      explanation: 'Tense ini digunakan untuk menyatakan aksi atau tindakan yang sedang berlangsung tepat sekarang, persis saat pembicaraan terjadi. Juga dipakai untuk rencana yang sudah pasti di masa dekat.',
      formula: 'Positif (+): Subject + am/is/are + V-ing\nNegatif (-): Subject + am/is/are + not + V-ing\nTanya (?): Am/Is/Are + Subject + V-ing?',
      summaryTable: `<table><tr><th>Subjek</th><th>To Be</th><th>Contoh</th></tr>
<tr><td>I</td><td>am</td><td>I <b>am studying</b></td></tr>
<tr><td>He / She / It</td><td>is</td><td>She <b>is cooking</b></td></tr>
<tr><td>You / We / They</td><td>are</td><td>They <b>are playing</b></td></tr></table>`,
      tips: 'Kata kunci: now, right now, at the moment, currently, look! listen!. Ada kata kerja yang TIDAK BOLEH pakai -ing (stative verbs): know, like, love, hate, want, need, see, hear, believe.',
      usage: 'Tindakan yang sedang terjadi saat ini, atau rencana masa depan yang sudah sangat pasti (I am meeting him tomorrow).',
      mistakes: [
        '❌ She is go to school now. → ✅ She is going to school now. (Wajib V-ing)',
        '❌ I am liking this song. → ✅ I like this song. (like adalah stative verb, tidak pakai -ing)',
        '❌ Are you study now? → ✅ Are you studying now?'
      ],
      examples: [
        'I am studying English right now. (Saya sedang belajar bahasa Inggris sekarang.)',
        'She is cooking dinner. (Dia sedang memasak makan malam.)',
        'They are playing football. (Mereka sedang bermain sepak bola.)',
        'Is he sleeping? (Apakah dia sedang tidur?)',
        'We are leaving for Jakarta tomorrow. (Kami berangkat ke Jakarta besok — rencana pasti.)',
        'The children are not listening to the teacher. (Anak-anak tidak sedang mendengarkan gurunya.)'
      ],
      conversations: [
        { speaker: 'Mom', text: 'What are you doing right now?' },
        { speaker: 'Son', text: 'I\'m studying for my exam tomorrow.' },
        { speaker: 'Mom', text: 'Is your sister sleeping? It\'s already 9 PM.' },
        { speaker: 'Son', text: 'No, she\'s watching TV in her room.' },
        { speaker: 'Mom', text: 'Tell her to stop. We\'re having dinner in 10 minutes.' }
      ],
      fillIn: [
        { sentence: 'They ___ (play) football now.', answer: 'are playing', hint: 'Subjek they → are + V-ing' },
        { sentence: 'I ___ (not/know) the answer. (stative verb)', answer: "don't know", hint: 'know adalah stative verb, tidak boleh -ing' },
        { sentence: '___ she sleeping now?', answer: 'Is', hint: 'Subjek she → Is untuk kalimat tanya' },
        { sentence: 'He ___ (read) a book at the moment.', answer: 'is reading', hint: 'Subjek he → is + V-ing' }
      ],
      quiz: [
        { q: '"They ___ (play) football now."', opts: ['play', 'plays', 'are playing', 'is playing'], answer: 2 },
        { q: 'Which is correct?', opts: ['I am knowing you.', 'I know you.', 'I am know you.', 'I knowing you.'], answer: 1 },
        { q: '"___ she sleeping now?"', opts: ['Do', 'Does', 'Is', 'Are'], answer: 2 },
        { q: '"My parents ___ (travel) to Europe this week."', opts: ['travel', 'travels', 'are travelling', 'is travelling'], answer: 2 },
        { q: 'Which verb CANNOT be used in continuous form?', opts: ['run', 'eat', 'want', 'sleep'], answer: 2 }
      ]
    },
    {
      id: 'g004',
      level: 'beginner',
      title: 'Articles (A, An, The)',
      explanation: 'Articles adalah kata sandang sebelum kata benda. A/An digunakan untuk benda umum atau tidak spesifik (pertama kali disebut). The digunakan untuk benda yang sudah jelas spesifik atau sudah pernah dibahas sebelumnya.',
      formula: 'A + kata dengan suara konsonan (a dog, a book, a university — "yu")\nAn + kata dengan suara vokal a/i/u/e/o (an apple, an hour — h tidak bersuara)\nThe = untuk benda yang spesifik / sudah diketahui',
      summaryTable: `<table><tr><th>Article</th><th>Digunakan untuk</th><th>Contoh</th></tr>
<tr><td><b>A</b></td><td>Benda umum, suara konsonan</td><td>a cat, a book, a university</td></tr>
<tr><td><b>An</b></td><td>Benda umum, suara vokal</td><td>an apple, an hour, an idea</td></tr>
<tr><td><b>The</b></td><td>Benda spesifik/sudah dikenal</td><td>the sun, the book (yg tadi), the best</td></tr>
<tr><td><b>—</b></td><td>Konsep umum, nama kota/negara</td><td>Life is short. I live in Jakarta.</td></tr></table>`,
      tips: 'Dengar SUARA-nya, bukan hurufnya! "An hour" bukan "a hour" karena h-nya diam. "A university" bukan "an university" karena u-nya berbunyi "yu" (konsonan). Superlative SELALU pakai "the" (the best, the tallest).',
      usage: 'Membatasi kata benda agar jelas apakah benda tersebut umum atau khusus.',
      mistakes: [
        '❌ I have an university degree. → ✅ I have a university degree. (university berbunyi "yu-ni-ver-si-ty")',
        '❌ She is best student. → ✅ She is the best student. (superlative wajib "the")',
        '❌ The life is beautiful. → ✅ Life is beautiful. (konsep umum tidak pakai "the")'
      ],
      examples: [
        'I saw a dog in the park. The dog was friendly. (A dog pertama kali, The dog setelah disebutkan.)',
        'An elephant is large. (Gajah secara umum adalah besar.)',
        'The book on the table is mine. (Buku yang spesifik di atas meja.)',
        'She is the best in her class. (Dia adalah yang terbaik di kelasnya.)',
        'He is a doctor. The doctor lives near my house. (Pertama umum, lalu spesifik.)',
        'I need an hour to finish this. (Saya butuh satu jam — an karena "hour" bunyinya "aur".)'
      ],
      conversations: [
        { speaker: 'A', text: 'I saw a cat outside. The cat was white and fluffy.' },
        { speaker: 'B', text: 'Oh! Was it an injured cat?' },
        { speaker: 'A', text: 'No, it looked healthy. I think it\'s the neighbor\'s cat.' },
        { speaker: 'B', text: 'There\'s a pet shop nearby. Maybe the owner bought it from there.' }
      ],
      fillIn: [
        { sentence: 'I have ___ apple. (umum)', answer: 'an', hint: 'apple diawali bunyi vokal "a"' },
        { sentence: 'She is ___ best student in class. (superlative)', answer: 'the', hint: 'Superlative selalu diawali "the"' },
        { sentence: '___ university is near my house. (u dibaca "yu")', answer: 'A', hint: 'university diawali bunyi konsonan "yu"' },
        { sentence: 'I waited for ___ hour. (h diam)', answer: 'an', hint: '"hour" diucapkan "aur", bunyi vokal' }
      ],
      quiz: [
        { q: '"I have ___ apple."', opts: ['a', 'an', 'the', 'no article'], answer: 1 },
        { q: '"She is ___ best student in class."', opts: ['a', 'an', 'the', 'no article'], answer: 2 },
        { q: '"___ university is near my house." (u dibaca "yu")', opts: ['A', 'An', 'The', 'No article'], answer: 0 },
        { q: '"I waited for ___ hour."', opts: ['a', 'an', 'the', 'no article'], answer: 1 },
        { q: 'Which sentence uses articles correctly?', opts: ['The life is short.', 'She is a best.', 'I have the dog at home.', 'He is an honest man.'], answer: 3 }
      ]
    },
    {
      id: 'g005',
      level: 'beginner',
      title: 'Pronouns (Kata Ganti)',
      explanation: 'Pronouns digunakan untuk menggantikan kata benda agar kita tidak mengulang-ulang nama benda tersebut. Ada empat jenis utama: subjek, objek, kata ganti milik (diikuti benda), dan milik mandiri.',
      formula: 'Subjek: I, you, he, she, it, we, they\nObjek: me, you, him, her, it, us, them\nMilik (+benda): my, your, his, her, its, our, their\nMilik (mandiri): mine, yours, his, hers, ours, theirs',
      summaryTable: `<table><tr><th>Orang</th><th>Subjek</th><th>Objek</th><th>Milik (+benda)</th><th>Milik (mandiri)</th></tr>
<tr><td>1st singular</td><td>I</td><td>me</td><td>my</td><td>mine</td></tr>
<tr><td>2nd</td><td>you</td><td>you</td><td>your</td><td>yours</td></tr>
<tr><td>3rd singular ♂</td><td>he</td><td>him</td><td>his</td><td>his</td></tr>
<tr><td>3rd singular ♀</td><td>she</td><td>her</td><td>her</td><td>hers</td></tr>
<tr><td>1st plural</td><td>we</td><td>us</td><td>our</td><td>ours</td></tr>
<tr><td>3rd plural</td><td>they</td><td>them</td><td>their</td><td>theirs</td></tr></table>`,
      tips: 'Cara mudah: jika kata ganti di awal kalimat atau jadi subjek → pakai I/he/she/they. Jika setelah kata kerja atau preposisi (to, for, with) → pakai me/him/her/them. Jika sendirian tanpa benda setelahnya → pakai mine/his/hers/theirs.',
      usage: 'Menggantikan orang ketiga atau kepemilikan barang dalam kalimat.',
      mistakes: [
        '❌ Me and my friend went there. → ✅ My friend and I went there. (Me tidak boleh jadi subjek)',
        '❌ Give it to I. → ✅ Give it to me. (I tidak boleh jadi objek setelah preposisi)',
        '❌ The book is her. → ✅ The book is hers. (Her harus diikuti benda, gunakan hers untuk mandiri)'
      ],
      examples: [
        'She gave the book to him. (Dia memberikan buku itu kepadanya.)',
        'This is my bag. That is yours. (Ini tas saya. Itu milikmu.)',
        'We love our country. (Kami mencintai negara kami.)',
        'They did it themselves. (Mereka mengerjakannya sendiri.)',
        'His car is red, but mine is blue. (Mobilnya merah, milikku biru.)',
        'Can you help us? (Bisakah kamu membantu kami?)'
      ],
      conversations: [
        { speaker: 'A', text: 'Hey, is this your phone?' },
        { speaker: 'B', text: 'No, it\'s not mine. Maybe it\'s hers — I saw her drop something.' },
        { speaker: 'A', text: 'Oh! I\'ll give it to her then. She left without it.' },
        { speaker: 'B', text: 'Good idea. She might be looking for it now.' }
      ],
      fillIn: [
        { sentence: 'Give the book to ___ (I/me).', answer: 'me', hint: 'Setelah preposisi "to" gunakan objek pronoun' },
        { sentence: '___ and I went to school.', answer: 'My friend', hint: 'Jawaban yang berpasangan dengan I sebagai subjek' },
        { sentence: 'This pen is ___. (milik dia/perempuan, mandiri)', answer: 'hers', hint: 'Milik mandiri perempuan = hers' },
        { sentence: '___ car is very fast. (milik mereka)', answer: 'Their', hint: 'Possessive adjective sebelum kata benda = their' }
      ],
      quiz: [
        { q: '"Give the book to ___ (me/I)."', opts: ['I', 'me', 'my', 'mine'], answer: 1 },
        { q: '"___ and I went to school."', opts: ['Me', 'My friend', 'Him', 'Her'], answer: 1 },
        { q: '"This pen is ___. (miliknya/her)"', opts: ['her', 'hers', 'she', 'him'], answer: 1 },
        { q: '"___ parents are very kind."', opts: ['They', 'Them', 'Their', 'Theirs'], answer: 2 },
        { q: '"This bag is mine, not ___." (miliknya/him, mandiri)', opts: ['he', 'him', 'his', 'himself'], answer: 2 }
      ]
    },
    {
      id: 'g016',
      level: 'beginner',
      title: 'Simple Future Tense',
      explanation: 'Tense ini digunakan untuk menyatakan rencana, prediksi, atau tindakan yang akan terjadi di masa depan. Ada dua bentuk utama: "will" untuk keputusan spontan atau prediksi, "be going to" untuk rencana yang sudah dipikirkan matang.',
      formula: 'Will (spontan/prediksi): Subject + will + V1\nBe going to (rencana): Subject + am/is/are + going to + V1\nNegatif: Subject + won\'t + V1 / not going to + V1',
      summaryTable: `<table><tr><th>Bentuk</th><th>Penggunaan</th><th>Contoh</th></tr>
<tr><td><b>will</b></td><td>Keputusan mendadak, prediksi tanpa bukti</td><td>I'll help you! / It will rain.</td></tr>
<tr><td><b>be going to</b></td><td>Rencana matang, prediksi dengan bukti</td><td>I'm going to buy a car. (sudah menabung)</td></tr></table>`,
      tips: 'Ingat: Will = spontan di saat itu juga ("Oh, I\'ll get the door!"). Going to = sudah direncanakan sebelumnya ("I\'m going to study abroad next year"). Keduanya sering bisa dipertukarkan untuk rencana biasa.',
      usage: 'Membuat janji, prediksi cuaca, merencanakan masa depan.',
      mistakes: [
        '❌ I will going to school tomorrow. → ✅ I will go to school tomorrow. (Setelah will harus V1 murni)',
        '❌ She will plays tennis. → ✅ She will play tennis. (Setelah will tidak ada s/es)',
        '❌ We are will buy a car. → ✅ We are going to buy a car. (Jangan gabungkan are + will)'
      ],
      examples: [
        'I will call you when I arrive. (Saya akan meneleponmu ketika sampai — janji.)',
        'We are going to buy a new house next month. (Kami sudah berencana membeli rumah baru.)',
        'I think it will rain tonight. (Saya rasa akan hujan malam ini — prediksi.)',
        'She is not going to attend the party. (Dia tidak berencana hadir di pesta.)',
        'Hold on, I\'ll get you a glass of water! (Keputusan spontan saat itu juga.)',
        'Look at those clouds. It\'s going to rain. (Buktinya ada — awan gelap.)'
      ],
      conversations: [
        { speaker: 'A', text: 'I\'m so thirsty.' },
        { speaker: 'B', text: 'I\'ll get you some water! (spontan)' },
        { speaker: 'A', text: 'Thanks. By the way, what are your plans for the holiday?' },
        { speaker: 'B', text: 'I\'m going to visit my grandparents in Yogyakarta. I already booked the tickets.' },
        { speaker: 'A', text: 'That\'s great! I think the weather will be perfect then.' }
      ],
      fillIn: [
        { sentence: 'We ___ buy a new house. (sudah menabung cukup)', answer: 'are going to', hint: 'Rencana matang pakai be going to' },
        { sentence: 'I think it ___ rain tonight. (prediksi)', answer: 'will', hint: 'Prediksi sederhana pakai will' },
        { sentence: 'She ___ (not/attend) the meeting tomorrow.', answer: "won't attend", hint: 'Negatif will = won\'t + V1' },
        { sentence: 'Look at that! He ___ fall! (ada bukti)', answer: 'is going to', hint: 'Prediksi dengan bukti = be going to' }
      ],
      quiz: [
        { q: '"We ___ buy a new house next month. We have saved enough money."', opts: ['will', 'are going to', 'shall', 'goes to'], answer: 1 },
        { q: '"I think it ___ rain tonight (prediction)."', opts: ['will', 'is going to', 'going to', 'shall'], answer: 0 },
        { q: 'Which sentence is grammatically correct?', opts: ['I will to help you.', 'I will help you.', 'I will helping you.', 'I am will help you.'], answer: 1 },
        { q: '"Oh, you look tired. I ___ make you some tea!" (spontan)', opts: ['am going to', '\'ll', 'goes to', 'shall to'], answer: 1 },
        { q: '"Look at those clouds! It ___ rain." (ada bukti)', opts: ['will', 'is going to', 'shall', 'would'], answer: 1 }
      ]
    },
    {
      id: 'g017',
      level: 'beginner',
      title: 'Adjectives and Adverbs',
      explanation: 'Adjectives (kata sifat) menjelaskan kata benda (noun). Adverbs (kata keterangan) menjelaskan kata kerja (verb), kata sifat lain, atau seluruh kalimat. Banyak adverb dibentuk dengan menambahkan -ly pada adjective.',
      formula: 'Adjective + Kata Benda: a beautiful girl, the fast car\nKata Kerja + Adverb: She runs quickly, He speaks loudly\nAdverb dibentuk: Adjective + -ly (quick → quickly, careful → carefully)',
      tips: 'Kata "good/well" paling sering membingungkan: "good" adalah kata sifat (a good player), "well" adalah kata keterangan (she plays well). Kata "fast, hard, late" bisa jadi adjective SEKALIGUS adverb tanpa -ly. "Hardly" artinya berbeda (hampir tidak)!',
      usage: 'Menerangkan sifat benda atau orang, atau bagaimana suatu kegiatan dilakukan.',
      mistakes: [
        '❌ She speaks English good. → ✅ She speaks English well. (good adalah kata sifat, harusnya well)',
        '❌ He ran very quick. → ✅ He ran very quickly. (berlari adalah tindakan, butuh kata keterangan)',
        '❌ The test was extremely easily. → ✅ The test was extremely easy. (easy menerangkan kata benda "test")'
      ],
      examples: [
        'She is a quiet girl. She speaks quietly. (Sifat pendiam, berbicara dengan pelan.)',
        'He is a fast runner. He runs fast. (Fast bisa jadi kata sifat sekaligus kata keterangan.)',
        'The dinner was delicious, and we ate happily. (Makan malamnya lezat, kami makan dengan gembira.)',
        'She sings beautifully. (Dia bernyanyi dengan indah.)',
        'He worked hard all day. (Dia bekerja keras sepanjang hari.)',
        'She is an incredibly talented musician. (Dia adalah musisi yang sangat berbakat sekali.)'
      ],
      conversations: [
        { speaker: 'A', text: 'How was the presentation?' },
        { speaker: 'B', text: 'She did really well! She spoke clearly and confidently.' },
        { speaker: 'A', text: 'Yes, she\'s always so calm. She\'s a natural speaker.' },
        { speaker: 'B', text: 'I know. I was incredibly nervous. I probably spoke too quickly.' }
      ],
      fillIn: [
        { sentence: 'She sings ___ (beautiful/beautifully).', answer: 'beautifully', hint: 'Menerangkan kata kerja "sings" → pakai adverb' },
        { sentence: 'He is a ___ (hard/hardly) worker.', answer: 'hard', hint: '"hard" sebelum kata benda → adjective' },
        { sentence: 'The lesson was very ___ (easy/easily).', answer: 'easy', hint: 'Menerangkan kata benda "lesson" → pakai adjective' },
        { sentence: 'She speaks English very ___ (good/well).', answer: 'well', hint: 'Menerangkan kata kerja "speaks" → pakai adverb "well"' }
      ],
      quiz: [
        { q: '"She sings ___ (beautiful/beautifully)."', opts: ['beautiful', 'beautifully', 'more beautiful', 'beauty'], answer: 1 },
        { q: '"He is a ___ worker. He works ___."', opts: ['hardly / hard', 'hard / hard', 'hard / hardly', 'hardly / hardly'], answer: 1 },
        { q: '"The lesson was very ___ (easy/easily)."', opts: ['easy', 'easily', 'easier', 'ease'], answer: 0 },
        { q: '"She speaks English very ___."', opts: ['good', 'well', 'better', 'best'], answer: 1 },
        { q: 'Which word can be BOTH an adjective and an adverb?', opts: ['quickly', 'carefully', 'fast', 'beautifully'], answer: 2 }
      ]
    },
    {
      id: 'g018',
      level: 'beginner',
      title: 'Prepositions of Time and Place (In, On, At)',
      explanation: 'Kata depan untuk waktu dan tempat. Ingat piramida terbalik dari yang paling luas ke yang paling spesifik: In → On → At.',
      formula: 'TIME: In (bulan/tahun/musim), On (hari/tanggal), At (jam/waktu spesifik)\nPLACE: In (negara/kota/ruangan), On (jalan/permukaan), At (alamat lengkap/titik pertemuan)',
      summaryTable: `<table><tr><th>Kata Depan</th><th>Waktu</th><th>Tempat</th></tr>
<tr><td><b>IN</b></td><td>in May, in 2023, in the morning, in winter</td><td>in Jakarta, in the room, in the box</td></tr>
<tr><td><b>ON</b></td><td>on Monday, on July 4th, on weekdays</td><td>on the table, on Jl. Sudirman, on the floor</td></tr>
<tr><td><b>AT</b></td><td>at 8 PM, at noon, at night, at midnight</td><td>at the airport, at home, at school, at 45 Baker St.</td></tr></table>`,
      tips: 'Hafal pengecualian: at night (bukan in the night), in the morning/afternoon/evening (tapi AT night). Juga: at home, at school, at work, at the airport — semuanya "tempat tujuan/aktivitas" pakai AT.',
      usage: 'Menentukan waktu dan tempat secara presisi dalam kalimat.',
      mistakes: [
        '❌ I will meet you in 5 o\'clock. → ✅ I will meet you at 5 o\'clock. (Untuk jam wajib at)',
        '❌ My birthday is in October 12th. → ✅ My birthday is on October 12th. (Ada tanggal lengkap → on)',
        '❌ She lives on Jakarta. → ✅ She lives in Jakarta. (Jakarta adalah kota luas → in)'
      ],
      examples: [
        'The course starts at 9:00 AM on Monday. (Kursus mulai jam 9 pagi pada hari Senin.)',
        'He lives in Jakarta in a quiet apartment. (Dia tinggal di Jakarta di apartemen yang tenang.)',
        'The key is on the table. (Kunci itu ada di atas meja.)',
        'I met him at the lobby. (Saya menemuinya di lobi.)',
        'She was born in 1995, on a Tuesday morning, at 3 AM. (Lahir tahun 1995, Selasa pagi, jam 3.)',
        'We always have a big dinner at Christmas. (Kami selalu makan besar saat Natal.)'
      ],
      conversations: [
        { speaker: 'A', text: 'Where should we meet?' },
        { speaker: 'B', text: 'Let\'s meet at the coffee shop on Sudirman Street.' },
        { speaker: 'A', text: 'Sure. What time?' },
        { speaker: 'B', text: 'At 3 PM on Saturday.' },
        { speaker: 'A', text: 'Perfect! See you then. I\'ll be in Jakarta until Sunday.' }
      ],
      fillIn: [
        { sentence: 'The concert starts ___ 8 PM ___ Saturday night.', answer: 'at / on', hint: 'Jam → at, hari → on' },
        { sentence: 'She lives ___ Sudirman Street ___ a big apartment.', answer: 'on / in', hint: 'Nama jalan → on, ruangan/gedung → in' },
        { sentence: 'My family gathers together ___ Christmas Day.', answer: 'on', hint: 'Hari/tanggal spesifik → on' },
        { sentence: 'I was born ___ the morning ___ 1999.', answer: 'in / in', hint: 'Bagian hari → in the morning, tahun → in' }
      ],
      quiz: [
        { q: '"The concert starts ___ 8 PM ___ Saturday night."', opts: ['in / on', 'on / at', 'at / on', 'at / in'], answer: 2 },
        { q: '"She lives ___ Sudirman Street ___ a big apartment."', opts: ['in / on', 'on / in', 'at / in', 'on / on'], answer: 1 },
        { q: '"My family always gathers together ___ Christmas Day."', opts: ['in', 'on', 'at', 'by'], answer: 1 },
        { q: '"I study ___ the morning and relax ___ night."', opts: ['in / in', 'in / at', 'at / in', 'on / at'], answer: 1 },
        { q: '"She was born ___ 1998."', opts: ['on', 'at', 'in', 'by'], answer: 2 }
      ]
    },
    {
      id: 'g025',
      level: 'beginner',
      title: 'Singular & Plural Nouns',
      explanation: 'Menjelaskan perbedaan kata benda tunggal (satu buah) dan jamak (lebih dari satu). Biasanya ditandai dengan penambahan akhiran -s atau -es, namun ada bentuk-bentuk tidak beraturan yang wajib dihafalkan.',
      formula: 'Regular +s: book → books, cat → cats\nAkhiran -ch/-sh/-s/-x/-o → +es: box → boxes, watch → watches\nAkhiran konsonan + y → +ies: baby → babies, city → cities\nIrregular: child → children, man → men, foot → feet, mouse → mice',
      summaryTable: `<table><tr><th>Aturan</th><th>Singular</th><th>Plural</th></tr>
<tr><td>Umum (+s)</td><td>book, cat</td><td>books, cats</td></tr>
<tr><td>Akhiran -s/-sh/-ch/-x/-o (+es)</td><td>box, bus, watch</td><td>boxes, buses, watches</td></tr>
<tr><td>Konsonan + y (→ ies)</td><td>baby, city</td><td>babies, cities</td></tr>
<tr><td>Irregular</td><td>child, man, tooth</td><td>children, men, teeth</td></tr>
<tr><td>Tidak berubah</td><td>sheep, fish, deer</td><td>sheep, fish, deer</td></tr></table>`,
      tips: 'Hafal 10 irregular plural terpenting: child→children, man→men, woman→women, tooth→teeth, foot→feet, mouse→mice, goose→geese, ox→oxen, person→people, leaf→leaves.',
      usage: 'Menghitung kuantitas benda dalam kalimat agar selaras dengan predikat dan artikel.',
      mistakes: [
        '❌ I have two child. → ✅ I have two children. (child adalah irregular noun)',
        '❌ She bought three box of apples. → ✅ She bought three boxes of apples. (box berakhiran x → +es)',
        '❌ All the mans are here. → ✅ All the men are here. (man → men, bukan mans)'
      ],
      examples: [
        'This is a beautiful flower. These are beautiful flowers. (Tunggal vs jamak.)',
        'There are five children playing in the park. (Ada lima anak bermain di taman.)',
        'My feet are cold. (Kedua kaki saya dingin — irregular.)',
        'The sheep are grazing in the field. (Domba-domba sedang merumput — tidak berubah.)',
        'She has two cats and one dog at home. (Dua kucing dan seekor anjing.)',
        'The men carried heavy boxes. (Para pria membawa kotak-kotak berat.)'
      ],
      conversations: [
        { speaker: 'A', text: 'How many children do you have?' },
        { speaker: 'B', text: 'I have two children — a boy and a girl.' },
        { speaker: 'A', text: 'Oh, how cute! Do they have any pets?' },
        { speaker: 'B', text: 'Yes! Three cats and two fish. The cats love chasing the fish!' }
      ],
      fillIn: [
        { sentence: 'I saw three ___ (baby) in the room.', answer: 'babies', hint: 'baby berakhiran konsonan + y → babies' },
        { sentence: 'All ___ (man) must register.', answer: 'men', hint: 'man → men (irregular)' },
        { sentence: 'She has two ___ (cat) at home.', answer: 'cats', hint: 'cat beraturan, tambah -s' },
        { sentence: 'The ___ (child) are playing outside.', answer: 'children', hint: 'child → children (irregular)' }
      ],
      quiz: [
        { q: '"I saw three ___ (baby) in the room."', opts: ['babys', 'babies', 'baby', 'babieses'], answer: 1 },
        { q: '"All ___ (man) must register." (jamak)', opts: ['men', 'mans', 'mens', 'man'], answer: 0 },
        { q: '"She has two ___ (cat) at home."', opts: ['cat', 'cats', 'cates', 'caties'], answer: 1 },
        { q: 'What is the plural of "tooth"?', opts: ['tooths', 'teethes', 'teeth', 'teeths'], answer: 2 },
        { q: 'Which noun does NOT change in plural form?', opts: ['child', 'sheep', 'man', 'mouse'], answer: 1 }
      ]
    },
    {
      id: 'g026',
      level: 'beginner',
      title: 'Question Words (5W + 1H)',
      explanation: 'Kata tanya yang digunakan untuk menggali informasi spesifik: siapa orangnya, apa bendanya, mengapa, di mana, kapan, atau bagaimana cara melakukannya.',
      formula: 'Question Word + auxiliary (do/does/is/are/did) + Subject + Verb?\nWho (Siapa), What (Apa), Where (Di mana), When (Kapan), Why (Kenapa), How (Bagaimana)\nNB: Who sebagai subjek tidak butuh auxiliary (Who wrote this? bukan Who did write this?)',
      summaryTable: `<table><tr><th>Kata Tanya</th><th>Menanyakan</th><th>Contoh</th></tr>
<tr><td><b>Who</b></td><td>Orang (subjek)</td><td>Who called you?</td></tr>
<tr><td><b>Whom</b></td><td>Orang (objek/formal)</td><td>Whom did you call?</td></tr>
<tr><td><b>What</b></td><td>Benda / informasi</td><td>What is this?</td></tr>
<tr><td><b>Where</b></td><td>Tempat</td><td>Where do you live?</td></tr>
<tr><td><b>When</b></td><td>Waktu</td><td>When does it start?</td></tr>
<tr><td><b>Why</b></td><td>Alasan</td><td>Why are you late?</td></tr>
<tr><td><b>How</b></td><td>Cara / kondisi</td><td>How do you feel?</td></tr>
<tr><td><b>How many/much</b></td><td>Jumlah</td><td>How many cats do you have?</td></tr></table>`,
      tips: 'Ingat: "Who" menanyakan SUBJEK → tidak butuh auxiliary (Who broke the window?). "Whom" menanyakan OBJEK → formal (Whom did you meet?). How punya banyak turunan: How long, How far, How often, How much, How many.',
      usage: 'Membuat kalimat tanya untuk menggali informasi lengkap.',
      mistakes: [
        '❌ Why you are late? → ✅ Why are you late? (kata tanya harus diikuti auxiliary/be dulu)',
        '❌ Who did write this book? → ✅ Who wrote this book? (Who sebagai subjek tidak butuh did)',
        '❌ Where you live? → ✅ Where do you live?'
      ],
      examples: [
        'Where do you live? (Di mana kamu tinggal?)',
        'Why are you crying? (Kenapa kamu menangis?)',
        'How does this work? (Bagaimana cara kerja ini?)',
        'Who is that man? (Siapa pria itu?)',
        'How many languages do you speak? (Berapa banyak bahasa yang kamu kuasai?)',
        'When did you arrive? (Kapan kamu tiba?)'
      ],
      conversations: [
        { speaker: 'A', text: 'Where are you going?' },
        { speaker: 'B', text: 'To the library. Why? Do you need something?' },
        { speaker: 'A', text: 'Yes! Can you borrow a book for me?' },
        { speaker: 'B', text: 'Sure! What book do you need?' },
        { speaker: 'A', text: 'It\'s called "How to Win Friends". Do you know who wrote it?' }
      ],
      fillIn: [
        { sentence: '___ do you go to school? — By bus. (cara)', answer: 'How', hint: 'Menanyakan cara → How' },
        { sentence: '___ is your birthday? — Next Monday. (waktu)', answer: 'When', hint: 'Menanyakan waktu → When' },
        { sentence: '___ wrote this email? — John did. (subjek)', answer: 'Who', hint: 'Menanyakan subjek → Who (tidak butuh did)' },
        { sentence: '___ books do you have? (jumlah, countable)', answer: 'How many', hint: 'Menanyakan jumlah benda yang bisa dihitung → How many' }
      ],
      quiz: [
        { q: '"___ do you go to school? - By bus."', opts: ['Why', 'How', 'Where', 'When'], answer: 1 },
        { q: '"___ is your birthday? - Next Monday."', opts: ['Where', 'Why', 'When', 'Who'], answer: 2 },
        { q: '"___ wrote this email? - John did."', opts: ['What', 'Which', 'Who', 'Whom'], answer: 2 },
        { q: '"___ do you feel today?"', opts: ['What', 'How', 'Why', 'Where'], answer: 1 },
        { q: '"___ students are in the class? - Twenty."', opts: ['How much', 'How many', 'How often', 'How long'], answer: 1 }
      ]
    },

    // ── BEGINNER ADDITIONS (g031–g033) ──
    {
      id: 'g031',
      level: 'beginner',
      title: 'Basic "To Be" (Am, Is, Are)',
      explanation: 'To Be digunakan untuk menghubungkan subjek dengan kata benda (noun), kata sifat (adjective), atau tempat/keterangan (adverb). Ini digunakan ketika kalimat tidak memiliki kata kerja tindakan.',
      formula: 'Positif (+): Subject + am/is/are + Noun/Adjective/Adverb\nNegatif (-): Subject + am/is/are + not + Noun/Adjective/Adverb\nTanya (?): Am/Is/Are + Subject + Noun/Adjective/Adverb?',
      summaryTable: `<table><tr><th>Subjek</th><th>To Be</th><th>Contoh (+)</th><th>Contoh (-)</th></tr>
<tr><td>I</td><td>am</td><td>I <b>am</b> a student.</td><td>I <b>am not</b> tired.</td></tr>
<tr><td>He / She / It</td><td>is</td><td>She <b>is</b> kind.</td><td>He <b>is not</b> here.</td></tr>
<tr><td>You / We / They</td><td>are</td><td>They <b>are</b> happy.</td><td>We <b>are not</b> late.</td></tr></table>`,
      tips: 'Ingat singkatan umum: I\'m, He\'s, She\'s, It\'s, You\'re, We\'re, They\'re. Untuk negatif: isn\'t (is not) dan aren\'t (are not). "Am not" tidak disingkat menjadi amn\'t (tetap "am not" atau disingkat "I\'m not").',
      usage: 'Memperkenalkan diri, mendeskripsikan sifat seseorang, menyatakan profesi, atau memberi tahu lokasi saat ini.',
      mistakes: [
        '❌ I is a doctor. → ✅ I am a doctor. (Subjek "I" berpasangan dengan "am")',
        '❌ They is here. → ✅ They are here. (Subjek jamak "They" berpasangan dengan "are")',
        '❌ She not tired. → ✅ She is not tired. (Kalimat deskriptif wajib ada To Be)'
      ],
      examples: [
        'I am a student at English Master. (Saya adalah seorang siswa di English Master.)',
        'She is very kind and helpful. (Dia sangat baik dan suka menolong.)',
        'They are in the classroom right now. (Mereka ada di dalam kelas sekarang.)',
        'We are not ready for the exam. (Kami belum siap untuk ujian.)',
        'Are you hungry? (Apakah kamu lapar?)',
        'It is a beautiful cat. (Itu adalah seekor kucing yang cantik.)'
      ],
      conversations: [
        { speaker: 'A', text: 'Hello! I am John. Are you the new student?' },
        { speaker: 'B', text: 'Yes, I am. My name is Lisa. Nice to meet you!' },
        { speaker: 'A', text: 'Nice to meet you too. Is she your sister?' },
        { speaker: 'B', text: 'No, she is my friend. We are from the same town.' }
      ],
      fillIn: [
        { sentence: 'I ___ a programmer.', answer: 'am', hint: 'Subjek I dipasangkan dengan am' },
        { sentence: 'They ___ (not) angry.', answer: 'are not', hint: 'Subjek They dipasangkan dengan are + not' },
        { sentence: '___ he your teacher?', answer: 'Is', hint: 'Subjek he untuk kalimat tanya dipasangkan dengan Is di awal' },
        { sentence: 'She ___ very smart.', answer: 'is', hint: 'Subjek she dipasangkan dengan is' }
      ],
      quiz: [
        { q: 'Choose the correct form: "I ___ a doctor."', opts: ['is', 'am', 'are', 'be'], answer: 1 },
        { q: '"___ they ready for the game?"', opts: ['Is', 'Am', 'Are', 'Be'], answer: 2 },
        { q: 'Which sentence is CORRECT?', opts: ['She not hungry.', 'She is not hungry.', 'She are not hungry.', 'She am not hungry.'], answer: 1 },
        { q: '"My parents ___ very kind."', opts: ['is', 'am', 'are', 'be'], answer: 2 },
        { q: '"It ___ cold today."', opts: ['is', 'am', 'are', 'were'], answer: 0 }
      ]
    },
    {
      id: 'g032',
      level: 'beginner',
      title: 'Demonstrative Pronouns (This, That, These, Those)',
      explanation: 'Demonstrative pronouns adalah kata tunjuk yang digunakan untuk menunjukkan benda berdasarkan jarak (dekat/jauh) dan jumlahnya (tunggal/jamak).',
      formula: 'Tunggal (+ Dekat): This + is + Noun (Tunggal)\nTunggal (+ Jauh): That + is + Noun (Tunggal)\nJamak (+ Dekat): These + are + Noun (Jamak)\nJamak (+ Jauh): Those + are + Noun (Jamak)',
      summaryTable: `<table><tr><th>Jarak / Jumlah</th><th>Tunggal (Singular)</th><th>Jamak (Plural)</th></tr>
<tr><td><b>Dekat (Near)</b></td><td><b>This</b> (ini)<br><i>This is a book.</i></td><td><b>These</b> (ini semua)<br><i>These are books.</i></td></tr>
<tr><td><b>Jauh (Far)</b></td><td><b>That</b> (itu)<br><i>That is a star.</i></td><td><b>Those</b> (itu semua)<br><i>Those are stars.</i></td></tr></table>`,
      tips: 'Ingat suara pelafalannya! "This" dilafalkan pendek dengan huruf s tajam. "These" dilafalkan lebih panjang dengan suara z di akhir ("thiiz"). "This/That" berpasangan dengan "is", sedangkan "These/Those" berpasangan dengan "are".',
      usage: 'Menunjuk benda secara fisik, memperkenalkan orang (*"This is my mother"*), atau merujuk sesuatu di telepon (*"This is Budi speaking"*).',
      mistakes: [
        '❌ This are my friends. → ✅ These are my friends. (Jamak wajib pakai "These")',
        '❌ Those is books. → ✅ Those are books. (Jamak wajib pakai "Those" + "are")',
        '❌ That books are expensive. → ✅ Those books are expensive. / That book is expensive.'
      ],
      examples: [
        'This is my new laptop. (Ini adalah laptop baru saya — dekat & tunggal.)',
        'These are my keys. (Ini adalah kunci-kunci saya — dekat & jamak.)',
        'That is a high mountain. (Itu adalah gunung yang tinggi — jauh & tunggal.)',
        'Those birds are flying south. (Burung-burung itu sedang terbang ke selatan — jauh & jamak.)',
        'This coffee is hot, but that one is cold. (Kopi ini panas, tapi yang itu dingin.)',
        'Are those your shoes over there? (Apakah itu sepatu-sepatumu di sebelah sana?)'
      ],
      conversations: [
        { speaker: 'A', text: 'Look at this! What is this in my soup?' },
        { speaker: 'B', text: 'Let me see... Ah, that is just a piece of leaf. Don\'t worry.' },
        { speaker: 'A', text: 'And what are those boxes near the door?' },
        { speaker: 'B', text: 'These are gifts for the party tonight.' }
      ],
      fillIn: [
        { sentence: '___ (ini, tunggal) is my phone.', answer: 'This', hint: 'Ini (tunggal) = This' },
        { sentence: '___ (itu, jamak) are my books on the desk.', answer: 'Those', hint: 'Itu (jamak) = Those' },
        { sentence: '___ (ini, jamak) are my keys.', answer: 'These', hint: 'Ini (jamak) = These' },
        { sentence: '___ (itu, tunggal) is a plane in the sky.', answer: 'That', hint: 'Itu (tunggal) = That' }
      ],
      quiz: [
        { q: '"___ is my phone on my hand."', opts: ['This', 'That', 'These', 'Those'], answer: 0 },
        { q: '"___ are stars in the night sky."', opts: ['This', 'That', 'These', 'Those'], answer: 3 },
        { q: 'Which sentence is CORRECT?', opts: ['This are my pens.', 'Those is my shoes.', 'These are my pens.', 'That are my books.'], answer: 2 },
        { q: '"Look at ___ building over there!" (tunggal)', opts: ['this', 'that', 'these', 'those'], answer: 1 },
        { q: '"Do you like ___ cookies here?" (jamak)', opts: ['this', 'that', 'these', 'those'], answer: 2 }
      ]
    },
    {
      id: 'g033',
      level: 'beginner',
      title: 'There is & There are (Keberadaan Benda)',
      explanation: 'Digunakan untuk menyatakan keberadaan suatu benda (ada/tidak ada). "There is" digunakan untuk benda tunggal (singular) atau benda yang tidak bisa dihitung (uncountable). "There are" digunakan untuk benda jamak (plural).',
      formula: 'There is + Singular Noun / Uncountable Noun (There is a cat / There is milk)\nThere are + Plural Noun (There are three cats)\nNegatif: There is not (there isn\'t) / There are not (there aren\'t)\nTanya: Is there...? / Are there...?',
      summaryTable: `<table><tr><th>Jenis Benda</th><th>Bentuk Kalimat</th><th>Contoh Kalimat</th></tr>
<tr><td><b>Tunggal (Singular)</b></td><td>There is + a/an</td><td>There is a computer.</td></tr>
<tr><td><b>Tak Bisa Dihitung</b></td><td>There is + some</td><td>There is some water in the glass.</td></tr>
<tr><td><b>Jamak (Plural)</b></td><td>There are + angka/many</td><td>There are five students.</td></tr>
<tr><td><b>Negatif (Jamak/Uncountable)</b></td><td>There aren't + any</td><td>There aren't any apples.</td></tr></table>`,
      tips: 'Ingat! Gunakan kata "some" (beberapa) dalam kalimat positif jamak/uncountable. Dan gunakan kata "any" dalam kalimat negatif atau kalimat tanya (*"Are there any questions?"*).',
      usage: 'Menyebutkan fasilitas di dalam ruangan, menjelaskan isi tas, atau menyatakan ketersediaan barang.',
      mistakes: [
        '❌ There are a car. → ✅ There is a car. ("a car" tunggal, gunakan is)',
        '❌ There is many people. → ✅ There are many people. ("people" jamak, gunakan are)',
        '❌ There isn\'t some water. → ✅ There isn\'t any water. (Kalimat negatif wajib menggunakan "any")'
      ],
      examples: [
        'There is a cat on the sofa. (Ada seekor kucing di atas sofa.)',
        'There are many books in the library. (Ada banyak buku di dalam perpustakaan.)',
        'There is some milk in the fridge. (Ada susu di dalam kulkas — milk uncountable.)',
        'There aren\'t any cars in the garage. (Tidak ada mobil sama sekali di dalam garasi.)',
        'Is there any sugar left? (Apakah ada gula yang tersisa?)',
        'Are there any questions about the topic? (Apakah ada pertanyaan tentang topik ini?)'
      ],
      conversations: [
        { speaker: 'A', text: 'Is there a supermarket near here?' },
        { speaker: 'B', text: 'Yes, there is a big supermarket on the next corner.' },
        { speaker: 'A', text: 'Great. Are there any ATMs inside?' },
        { speaker: 'B', text: 'Yes, there are three ATMs near the entrance.' }
      ],
      fillIn: [
        { sentence: 'There ___ a pen on the table.', answer: 'is', hint: 'a pen = tunggal' },
        { sentence: 'There ___ five cars in the parking lot.', answer: 'are', hint: 'five cars = jamak' },
        { sentence: 'There isn\'t ___ water in the bottle.', answer: 'any', hint: 'Kalimat negatif untuk benda tak bisa dihitung' },
        { sentence: '___ there any questions? (tanya)', answer: 'Are', hint: 'questions = jamak, gunakan Are di awal tanya' }
      ],
      quiz: [
        { q: '"There ___ a new library in town."', opts: ['is', 'are', 'am', 'be'], answer: 0 },
        { q: '"There ___ many students in the hall."', opts: ['is', 'are', 'am', 'be'], answer: 1 },
        { q: '"Are there ___ apples in the basket?"', opts: ['some', 'any', 'a', 'an'], answer: 1 },
        { q: '"There ___ some milk in the jug."', opts: ['is', 'are', 'were', 'aren\'t'], answer: 0 },
        { q: 'Which sentence is CORRECT?', opts: ['There isn\'t some sugar.', 'There aren\'t some sugar.', 'There is any sugar.', 'There isn\'t any sugar.'], answer: 3 }
      ]
    },

    // ── ENGLISH (10 TOPIK) ──
    {
      id: 'g006',
      level: 'english',
      title: 'Present Perfect Tense',
      explanation: 'Tense ini menghubungkan masa lalu dengan masa kini. Digunakan untuk pengalaman hidup (pernah/belum pernah), hasil yang masih terasa sekarang, atau kejadian yang baru saja terjadi.',
      formula: 'Positif (+): Subject + have/has + V3\nNegatif (-): Subject + have/has + not + V3\nTanya (?): Have/Has + Subject + V3?\nSignal words: ever, never, just, already, yet, recently, since, for',
      summaryTable: `<table><tr><th>Penggunaan</th><th>Contoh</th></tr>
<tr><td>Pengalaman (pernah/belum)</td><td>I have visited Japan. / Have you ever eaten sushi?</td></tr>
<tr><td>Baru saja selesai (just)</td><td>She has just finished her homework.</td></tr>
<tr><td>Belum selesai (yet/still)</td><td>I haven't eaten yet.</td></tr>
<tr><td>Sudah (already)</td><td>He has already left.</td></tr>
<tr><td>Sejak/Selama (since/for)</td><td>I've lived here for 5 years / since 2019.</td></tr></table>`,
      tips: 'Jika ada penanda waktu spesifik masa lalu (yesterday, last week, in 2018), WAJIB pakai Simple Past, BUKAN Present Perfect! "I have seen him yesterday" itu SALAH.',
      usage: 'Menyatakan pengalaman hidup, perbuatan yang berulang, atau aksi yang efeknya masih berjalan.',
      mistakes: [
        '❌ I have went there. → ✅ I have gone there. (Setelah have wajib V3, went adalah V2)',
        '❌ She has visit Paris twice. → ✅ She has visited Paris twice. (V3 dari visit = visited)',
        '❌ I have seen him yesterday. → ✅ I saw him yesterday. (Ada "yesterday" → Simple Past)'
      ],
      examples: [
        'I have visited Japan three times. (Saya sudah mengunjungi Jepang tiga kali — pengalaman.)',
        'She has just finished her homework. (Dia baru saja menyelesaikan PR-nya.)',
        'Have you ever tried sushi? (Apakah kamu pernah mencoba sushi?)',
        'We haven\'t seen that movie yet. (Kami belum menonton film itu.)',
        'He has lived here since 2015. (Dia tinggal di sini sejak 2015 — masih sampai sekarang.)',
        'I\'ve already eaten. Thanks! (Saya sudah makan. Terima kasih!)'
      ],
      conversations: [
        { speaker: 'A', text: 'Have you ever been to Bali?' },
        { speaker: 'B', text: 'Yes, I\'ve been there twice! It\'s amazing.' },
        { speaker: 'A', text: 'Lucky you. I\'ve never been to Bali.' },
        { speaker: 'B', text: 'You should go! Have you booked any trip yet?' },
        { speaker: 'A', text: 'Not yet. I\'ve just started saving money.' }
      ],
      fillIn: [
        { sentence: 'She ___ (live) here for 5 years. (masih tinggal)', answer: 'has lived', hint: 'has/have + V3' },
        { sentence: 'Have you ___ (eat) breakfast?', answer: 'eaten', hint: 'Setelah have wajib V3 dari eat = eaten' },
        { sentence: 'I ___ (just/finish) my report.', answer: 'have just finished', hint: 'baru saja = have just + V3' },
        { sentence: 'She ___ (not/reply) my message yet.', answer: "hasn't replied", hint: 'Negatif = hasn\'t/haven\'t + V3' }
      ],
      quiz: [
        { q: '"She ___ (live) here for 5 years."', opts: ['lived', 'has lived', 'is living', 'lives'], answer: 1 },
        { q: '"Have you ___ (eat) breakfast?"', opts: ['eat', 'ate', 'eaten', 'eating'], answer: 2 },
        { q: 'Which uses present perfect correctly?', opts: ['I have seen him yesterday.', 'I have seen him before.', 'I saw him last night (wrong tense)', 'Have you went?'], answer: 1 },
        { q: '"I ___ (never/be) to Europe."', opts: ['have never been', 'never been', 'has never been', 'never have been'], answer: 0 },
        { q: '"Has she ___ the report yet?"', opts: ['submit', 'submitted', 'submitting', 'submits'], answer: 1 }
      ]
    },
    {
      id: 'g007',
      level: 'english',
      title: 'Passive Voice (Kalimat Pasif)',
      explanation: 'Passive voice memfokuskan kalimat pada objek yang terkena tindakan, bukan pada pelakunya. Digunakan ketika pelaku tidak penting, tidak diketahui, atau sengaja tidak disebutkan.',
      formula: 'Rumus Umum: Subject + Be (am/is/are/was/were) + V3 + (by + Agen)\nSimple Present Pasif: is/are + V3\nSimple Past Pasif: was/were + V3\nPresent Perfect Pasif: has/have + been + V3',
      summaryTable: `<table><tr><th>Tense</th><th>Aktif</th><th>Pasif</th></tr>
<tr><td>Simple Present</td><td>They make cars here.</td><td>Cars are made here.</td></tr>
<tr><td>Simple Past</td><td>She wrote the letter.</td><td>The letter was written (by her).</td></tr>
<tr><td>Present Continuous</td><td>They are fixing the road.</td><td>The road is being fixed.</td></tr>
<tr><td>Present Perfect</td><td>They have built the bridge.</td><td>The bridge has been built.</td></tr></table>`,
      tips: 'Cara konversi: Objek aktif → Subjek pasif. Kata kerja aktif → be + V3. Subjek aktif → by + agen (opsional, bisa dihapus). Selalu gunakan V3 setelah "be", BUKAN V2!',
      usage: 'Digunakan ketika pelaku tindakan tidak penting, tidak diketahui, atau sengaja disembunyikan (contoh: teks ilmiah, berita).',
      mistakes: [
        '❌ The book was wrote by him. → ✅ The book was written by him. (wrote = V2, wajib V3)',
        '❌ The letter is write every day. → ✅ The letter is written every day.',
        '❌ It was build in 1990. → ✅ It was built in 1990. (build → built, bukan builded)'
      ],
      examples: [
        'The cake was eaten by the children. (Kue itu dimakan oleh anak-anak.)',
        'English is spoken worldwide. (Bahasa Inggris dituturkan di seluruh dunia.)',
        'The window was broken. (Jendela itu pecah — pelaku tidak disebutkan.)',
        'This road was built in 1995. (Jalan ini dibangun tahun 1995.)',
        'The winner will be announced tomorrow. (Pemenang akan diumumkan besok.)',
        'My wallet was stolen at the market. (Dompet saya dicuri di pasar.)'
      ],
      conversations: [
        { speaker: 'A', text: 'Did you hear the news? The bank was robbed last night.' },
        { speaker: 'B', text: 'Really?! Was anyone hurt?' },
        { speaker: 'A', text: 'No one was injured, thankfully. But a lot of money was taken.' },
        { speaker: 'B', text: 'Was the thief caught?' },
        { speaker: 'A', text: 'Yes! He was arrested by the police this morning.' }
      ],
      fillIn: [
        { sentence: 'The email ___ (send) yesterday.', answer: 'was sent', hint: 'Simple past pasif = was/were + V3' },
        { sentence: 'English ___ (speak) in many countries.', answer: 'is spoken', hint: 'Simple present pasif = is/are + V3' },
        { sentence: 'The bridge ___ (build) in 2000. (past)', answer: 'was built', hint: 'build irregular → built (V3)' },
        { sentence: 'The report ___ (not/finish) yet.', answer: "hasn't been finished", hint: 'Present perfect pasif = has/have been + V3' }
      ],
      quiz: [
        { q: '"The email ___ (send) yesterday."', opts: ['sent', 'was sent', 'was send', 'is sent'], answer: 1 },
        { q: '"English ___ (speak) in many countries."', opts: ['speaks', 'is speaking', 'is spoken', 'spoken'], answer: 2 },
        { q: 'Active: "They built the bridge in 2000." → Passive?', opts: ['The bridge built in 2000.', 'The bridge was built in 2000.', 'The bridge is built in 2000.', 'The bridge were built in 2000.'], answer: 1 },
        { q: '"The window ___. Nobody knows who did it." (present passive)', opts: ['broke', 'is broken', 'has broke', 'broken'], answer: 1 },
        { q: '"The winner ___ (announce) tomorrow."', opts: ['will announce', 'will be announced', 'will announced', 'announced'], answer: 1 }
      ]
    },
    {
      id: 'g008',
      level: 'english',
      title: 'Conditional Sentences (Pengandaian)',
      explanation: 'Kalimat pengandaian (jika... maka...). Ada 4 tipe berdasarkan tingkat kemungkinan terjadinya peristiwa tersebut, dari fakta pasti hingga penyesalan masa lalu.',
      formula: 'Tipe 0 (Fakta Umum): If + V1, V1\nTipe 1 (Mungkin terjadi): If + V1, will + V1\nTipe 2 (Khayalan sekarang): If + V2/were, would + V1\nTipe 3 (Penyesalan lalu): If + had + V3, would have + V3',
      summaryTable: `<table><tr><th>Tipe</th><th>Kondisi</th><th>Rumus</th><th>Contoh</th></tr>
<tr><td><b>0</b></td><td>Fakta/selalu benar</td><td>If + V1, V1</td><td>If you heat water, it boils.</td></tr>
<tr><td><b>1</b></td><td>Mungkin terjadi</td><td>If + V1, will + V1</td><td>If it rains, I will stay home.</td></tr>
<tr><td><b>2</b></td><td>Khayalan saat ini</td><td>If + V2/were, would + V1</td><td>If I were rich, I would travel.</td></tr>
<tr><td><b>3</b></td><td>Penyesalan masa lalu</td><td>If + had + V3, would have + V3</td><td>If she had studied, she would have passed.</td></tr></table>`,
      tips: 'INGAT: Klausa "if" tidak pernah memakai "will"! Tipe 2 selalu gunakan "were" untuk semua subjek (If I were, If she were — bukan "was"). Tipe 3 = penyesalan karena kebalikan dari apa yang benar-benar terjadi.',
      usage: 'Menyatakan sebab-akibat imajiner, penyesalan, atau rencana bersyarat.',
      mistakes: [
        '❌ If I will go, I will call you. → ✅ If I go, I will call you. (Klausa "if" tidak boleh pakai will)',
        '❌ If I was rich, I will buy a car. → ✅ If I were rich, I would buy a car. (Tipe 2: were + would)',
        '❌ If he had study, he would pass. → ✅ If he had studied, he would have passed. (Tipe 3: had+V3, would have+V3)'
      ],
      examples: [
        'If it rains, the grass gets wet. (Tipe 0 — fakta alam.)',
        'If I study hard, I will pass. (Tipe 1 — kemungkinan terjadi.)',
        'If I were a king, I would help the poor. (Tipe 2 — khayalan belaka.)',
        'If she had come, she would have met him. (Tipe 3 — sudah terlanjur lewat.)',
        'If you heat ice, it melts. (Tipe 0 — sains.)',
        'If I were you, I wouldn\'t do that. (Tipe 2 — saran halus.)'
      ],
      conversations: [
        { speaker: 'A', text: 'What would you do if you won the lottery?' },
        { speaker: 'B', text: 'If I won the lottery, I would travel the world!' },
        { speaker: 'A', text: 'Really? I would invest the money.' },
        { speaker: 'B', text: 'If you had invested earlier, you would have been rich by now!' },
        { speaker: 'A', text: 'I know... If I had listened to my father\'s advice, things would be different.' }
      ],
      fillIn: [
        { sentence: 'If I ___ rich, I would travel the world. (Type 2)', answer: 'were', hint: 'Tipe 2 selalu pakai were untuk semua subjek' },
        { sentence: 'If you study hard, you ___ pass. (Type 1)', answer: 'will', hint: 'Tipe 1: If + V1, will + V1' },
        { sentence: 'If she had known, she ___ have told you. (Type 3)', answer: 'would', hint: 'Tipe 3: would have + V3' },
        { sentence: 'If you heat water to 100°C, it ___. (Type 0)', answer: 'boils', hint: 'Tipe 0 = fakta, kedua klausa pakai V1' }
      ],
      quiz: [
        { q: '"If I ___ rich, I would travel the world." (Type 2)', opts: ['am', 'was', 'were', 'will be'], answer: 2 },
        { q: '"If you study hard, you ___ pass." (Type 1)', opts: ['would', 'will', 'had', 'have'], answer: 1 },
        { q: '"If she had known, she ___ have told you." (Type 3)', opts: ['will', 'would', 'could', 'b&c correct'], answer: 3 },
        { q: '"If you heat ice, it ___." (Type 0)', opts: ['melted', 'would melt', 'melts', 'will melt'], answer: 2 },
        { q: 'Which sentence is a Type 2 Conditional?', opts: ['If I go, I will call.', 'If I were a bird, I would fly.', 'If it rains, the ground gets wet.', 'If she had come, she would have seen him.'], answer: 1 }
      ]
    },
    {
      id: 'g009',
      level: 'english',
      title: 'Modal Verbs (Kata Kerja Bantu)',
      explanation: 'Kata kerja pembantu yang memberikan makna tambahan seperti kemampuan, izin, kewajiban, saran, atau kemungkinan. Modal selalu diikuti oleh V1 murni tanpa "to" dan tanpa s/es.',
      formula: 'Subject + Modal + V1 (tanpa to, tanpa s/es)\nModals: can (bisa), could (bisa-lampau/sopan), may (boleh/mungkin), might (mungkin kecil),\nshould (sebaiknya), must (wajib), would (kondisional), shall (formal)',
      summaryTable: `<table><tr><th>Modal</th><th>Makna Utama</th><th>Contoh</th></tr>
<tr><td><b>can</b></td><td>Kemampuan saat ini</td><td>I can swim.</td></tr>
<tr><td><b>could</b></td><td>Kemampuan lampau / sopan</td><td>Could you help me?</td></tr>
<tr><td><b>may</b></td><td>Izin formal / kemungkinan</td><td>You may leave. / It may rain.</td></tr>
<tr><td><b>might</b></td><td>Kemungkinan kecil</td><td>It might snow tonight.</td></tr>
<tr><td><b>should</b></td><td>Saran / rekomendasi</td><td>You should see a doctor.</td></tr>
<tr><td><b>must</b></td><td>Kewajiban / kepastian logis</td><td>You must wear a seatbelt.</td></tr>
<tr><td><b>would</b></td><td>Kondisional / permintaan sopan</td><td>Would you like some tea?</td></tr></table>`,
      tips: 'Ingat: Setelah modal, kata kerja SELALU V1 murni tanpa "to". "She can to swim" ❌, "She can swim" ✅. "He should studies" ❌, "He should study" ✅. Negatif: can\'t, couldn\'t, shouldn\'t, mustn\'t, won\'t.',
      usage: 'Menunjukkan kemampuan, kewajiban, saran, kemungkinan, atau permintaan sopan.',
      mistakes: [
        '❌ She can to swim. → ✅ She can swim. (Setelah modal tidak boleh "to")',
        '❌ You must to go. → ✅ You must go.',
        '❌ He should studies. → ✅ He should study. (Setelah modal wajib V1 murni)'
      ],
      examples: [
        'I can speak three languages. (Saya bisa berbicara tiga bahasa — kemampuan.)',
        'You should see a doctor. (Kamu sebaiknya ke dokter — saran.)',
        'It might rain tomorrow. (Mungkin besok hujan — kemungkinan kecil.)',
        'She must submit the form today. (Dia wajib mengumpulkan formulir hari ini — kewajiban.)',
        'Could you please help me? (Bisakah kamu membantuku? — permintaan sopan.)',
        'You mustn\'t smoke here. (Kamu tidak boleh merokok di sini — larangan keras.)'
      ],
      conversations: [
        { speaker: 'A', text: 'I have a terrible headache.' },
        { speaker: 'B', text: 'You should take some medicine and rest.' },
        { speaker: 'A', text: 'Can I borrow your jacket? I might go to the clinic.' },
        { speaker: 'B', text: 'Of course! You must see a doctor. It could be serious.' },
        { speaker: 'A', text: 'Would you come with me? I don\'t want to go alone.' }
      ],
      fillIn: [
        { sentence: 'She ___ swim very well. (kemampuan)', answer: 'can', hint: 'Kemampuan = can' },
        { sentence: 'You ___ exercise regularly. (saran)', answer: 'should', hint: 'Saran = should' },
        { sentence: 'He ___ be late – traffic is bad. (kemungkinan)', answer: 'might', hint: 'Kemungkinan kecil = might' },
        { sentence: 'You ___ use your phone in the exam. (larangan)', answer: "mustn't", hint: 'Larangan keras = mustn\'t' }
      ],
      quiz: [
        { q: '"She ___ swim very well." (kemampuan)', opts: ['can to', 'can', 'is able', 'cans'], answer: 1 },
        { q: '"You ___ exercise regularly." (saran)', opts: ['must', 'should', 'would', 'might'], answer: 1 },
        { q: '"He ___ be late – traffic is bad." (kemungkinan)', opts: ['should', 'will', 'might', 'shall'], answer: 2 },
        { q: '"You ___ smoke here. It\'s prohibited." (larangan)', opts: ['shouldn\'t', 'mustn\'t', 'can\'t', 'wouldn\'t'], answer: 1 },
        { q: '"___ you pass me the salt, please?" (permintaan sopan)', opts: ['Can', 'Could', 'Should', 'Both A and B'], answer: 3 }
      ]
    },
    {
      id: 'g010',
      level: 'english',
      title: 'Relative Clauses (Who, Which, That)',
      explanation: 'Relative clause adalah anak kalimat yang memberikan informasi tambahan tentang kata benda di depannya (antecedent). Berfungsi menggabungkan dua kalimat menjadi satu tanpa pengulangan.',
      formula: 'Who = untuk orang (subjek)\nWhom = untuk orang (objek/formal)\nWhich = untuk benda atau hewan\nThat = umum, bisa untuk orang atau benda (dalam defining clause)\nWhose = kepemilikan (orang atau benda)',
      summaryTable: `<table><tr><th>Pronoun</th><th>Menggantikan</th><th>Contoh</th></tr>
<tr><td><b>who</b></td><td>Orang (subjek)</td><td>The woman who called you is my aunt.</td></tr>
<tr><td><b>whom</b></td><td>Orang (objek, formal)</td><td>The man whom I met was kind.</td></tr>
<tr><td><b>which</b></td><td>Benda/hewan</td><td>The book which I read was great.</td></tr>
<tr><td><b>that</b></td><td>Orang atau benda</td><td>The car that I bought is fast.</td></tr>
<tr><td><b>whose</b></td><td>Kepemilikan</td><td>The girl whose bag was stolen cried.</td></tr>
<tr><td><b>where</b></td><td>Tempat</td><td>The city where I was born is Bandung.</td></tr></table>`,
      tips: 'Hindari "double subject": ❌ The man who he helped me (kelebihan "he"). Relative clause bisa dihapus (non-defining, diapit koma) atau tidak bisa dihapus (defining, tanpa koma). "That" tidak bisa dipakai dalam non-defining clause.',
      usage: 'Memperluas informasi subjek/objek tanpa mengulang kata benda.',
      mistakes: [
        '❌ The book which I bought it is good. → ✅ The book which I bought is good. (Kelebihan "it")',
        '❌ The man who he helped me is kind. → ✅ The man who helped me is kind. (Kelebihan "he")',
        '❌ She is the girl who\'s bag was stolen. → ✅ She is the girl whose bag was stolen. (who\'s = who is; kepemilikan = whose)'
      ],
      examples: [
        'The woman who called you is my aunt. (Wanita yang meneleponmu itu adalah bibi saya.)',
        'The book that I borrowed is interesting. (Buku yang saya pinjam itu menarik.)',
        'This is the city where I was born. (Ini adalah kota di mana saya dilahirkan.)',
        'She works for a company which makes software. (Dia bekerja di perusahaan yang memproduksi perangkat lunak.)',
        'The student whose project won is very talented. (Murid yang proyeknya menang sangat berbakat.)',
        'I know someone who can fix your computer. (Saya kenal seseorang yang bisa memperbaiki komputermu.)'
      ],
      conversations: [
        { speaker: 'A', text: 'Do you know the guy who just walked in?' },
        { speaker: 'B', text: 'Yes! That\'s Mark, the person whose startup I told you about.' },
        { speaker: 'A', text: 'Oh! Is he the one who won the business competition last year?' },
        { speaker: 'B', text: 'Exactly! The company that he founded is worth millions now.' }
      ],
      fillIn: [
        { sentence: 'The student ___ got the highest score was happy.', answer: 'who', hint: 'Menerangkan orang sebagai subjek → who' },
        { sentence: 'The car ___ I bought last year is broken.', answer: 'which/that', hint: 'Menerangkan benda → which atau that' },
        { sentence: 'The girl ___ brother is a doctor studies medicine.', answer: 'whose', hint: 'Kepemilikan → whose' },
        { sentence: 'I remember the city ___ we first met.', answer: 'where', hint: 'Menerangkan tempat → where' }
      ],
      quiz: [
        { q: '"The student ___ got the highest score was happy."', opts: ['which', 'where', 'who', 'whose'], answer: 2 },
        { q: '"The car ___ I bought last year is broken."', opts: ['who', 'whom', 'which', 'where'], answer: 2 },
        { q: '"The girl ___ brother is a doctor studies medicine."', opts: ['who', 'whom', 'which', 'whose'], answer: 3 },
        { q: '"I visited the city ___ the Olympics were held."', opts: ['who', 'which', 'where', 'whose'], answer: 2 },
        { q: '"The book ___ I told you about is a bestseller."', opts: ['who', 'which', 'where', 'whose'], answer: 1 }
      ]
    },
    {
      id: 'g019',
      level: 'english',
      title: 'Past Continuous Tense',
      explanation: 'Tense ini menerangkan aksi yang sedang berlangsung di suatu titik waktu di masa lalu. Sering dikombinasikan dengan Simple Past untuk menunjukkan satu kejadian memotong kejadian lain yang sedang berjalan.',
      formula: 'Positif (+): Subject + was/were + V-ing\nNegatif (-): Subject + was/were + not + V-ing\nTanya (?): Was/Were + Subject + V-ing?\nPola umum: was/were + V-ing (tindakan berlangsung) + when + Simple Past (tindakan memotong)',
      summaryTable: `<table><tr><th>Subjek</th><th>To Be</th><th>Contoh</th></tr>
<tr><td>I / He / She / It</td><td>was</td><td>I was sleeping.</td></tr>
<tr><td>You / We / They</td><td>were</td><td>They were studying.</td></tr></table>`,
      tips: '"When" biasanya memperkenalkan kejadian pendek yang memotong (Simple Past). "While" memperkenalkan kejadian panjang yang sedang berjalan (Past Continuous). Contoh: While I was cooking, the phone rang. / I was cooking when the phone rang.',
      usage: 'Memberikan latar belakang situasi cerita masa lalu, atau menggambarkan dua kejadian yang tumpang tindih.',
      mistakes: [
        '❌ While I was cook, the phone rang. → ✅ While I was cooking, the phone rang. (Wajib V-ing)',
        '❌ They was playing football when it rained. → ✅ They were playing football. (They pakai were)',
        '❌ What did you doing last night? → ✅ What were you doing last night?'
      ],
      examples: [
        'I was studying when the lights went out. (Saya sedang belajar saat lampu padam.)',
        'While they were walking home, they saw a cat. (Selagi mereka berjalan pulang, mereka melihat seekor kucing.)',
        'She was sleeping while her brother was studying. (Dia sedang tidur sementara kakaknya belajar.)',
        'It was raining when I woke up this morning. (Hujan saat saya bangun tadi pagi.)',
        'What were you doing at 9 PM last night? (Apa yang sedang kamu lakukan jam 9 malam tadi?)',
        'We were having dinner when the earthquake struck. (Kami sedang makan malam saat gempa terjadi.)'
      ],
      conversations: [
        { speaker: 'A', text: 'I tried to call you last night. Why didn\'t you pick up?' },
        { speaker: 'B', text: 'Sorry! I was taking a shower when you called.' },
        { speaker: 'A', text: 'No worries. What were you doing after that?' },
        { speaker: 'B', text: 'I was watching a movie with my family. We were having such a great time!' }
      ],
      fillIn: [
        { sentence: 'I ___ (sleep) when you called me last night.', answer: 'was sleeping', hint: 'Subjek I + was + V-ing' },
        { sentence: 'While my mother ___ dinner, the doorbell rang.', answer: 'was cooking', hint: 'while + past continuous' },
        { sentence: 'They ___ football when the storm began.', answer: 'were playing', hint: 'Subjek they + were + V-ing' },
        { sentence: '___ you studying at 8 PM yesterday?', answer: 'Were', hint: 'Kalimat tanya dengan subjek you → Were' }
      ],
      quiz: [
        { q: '"I ___ (sleep) when you called me last night."', opts: ['slept', 'was sleeping', 'were sleeping', 'is sleeping'], answer: 1 },
        { q: '"While my mother ___ dinner, the doorbell rang."', opts: ['cooked', 'is cooking', 'was cooking', 'were cooking'], answer: 2 },
        { q: '"They ___ football when the storm began."', opts: ['were playing', 'was playing', 'played', 'are playing'], answer: 0 },
        { q: '"What ___ you doing at 9 PM last night?"', opts: ['did', 'was', 'were', 'are'], answer: 2 },
        { q: '"It ___ (rain) when I left the office."', opts: ['rained', 'raining', 'was raining', 'is raining'], answer: 2 }
      ]
    },
    {
      id: 'g020',
      level: 'english',
      title: 'Direct and Indirect Speech',
      explanation: 'Direct speech mengutip kata-kata seseorang secara verbatim (kata demi kata). Indirect speech melaporkan kembali perkataan itu dengan penyesuaian tense, pronoun, dan keterangan waktu.',
      formula: 'Direct: He said, "I am tired."\nIndirect: He said that he was tired.\nAturan: Present → Past, Past → Past Perfect, will → would, can → could, is/am/are → was/were',
      summaryTable: `<table><tr><th>Direct (kata asli)</th><th>Indirect (setelah diubah)</th></tr>
<tr><td>am/is/are</td><td>was/were</td></tr>
<tr><td>have/has</td><td>had</td></tr>
<tr><td>V1 (Simple Present)</td><td>V2 (Simple Past)</td></tr>
<tr><td>will</td><td>would</td></tr>
<tr><td>can</td><td>could</td></tr>
<tr><td>today</td><td>that day</td></tr>
<tr><td>yesterday</td><td>the day before</td></tr>
<tr><td>tomorrow</td><td>the next day</td></tr></table>`,
      tips: 'Perhatikan: "say" diikuti "that" (He said THAT he was tired). "Tell" diikuti objek orang (He TOLD ME that he was tired). Kalimat tanya tidak langsung memakai pola S+V biasa, bukan pola tanya (She asked where I LIVED, bukan where did I live).',
      usage: 'Melaporkan ucapan atau perintah dari orang lain secara tidak langsung.',
      mistakes: [
        '❌ He said me that he was tired. → ✅ He told me that he was tired. (say + that, tell + orang)',
        '❌ She asked me where did I live. → ✅ She asked me where I lived. (Kalimat tanya tidak langsung berpola S+V)',
        '❌ He said that he will go. → ✅ He said that he would go. (will → would)'
      ],
      examples: [
        'Direct: "I love coding," he said. → Indirect: He said that he loved coding.',
        'Direct: "Where do you work?" she asked. → Indirect: She asked me where I worked.',
        'Direct: "Don\'t go!" he told her. → Indirect: He told her not to go.',
        'Direct: "I can speak French." → Indirect: She said she could speak French.',
        'Direct: "We will arrive tomorrow." → Indirect: They said they would arrive the next day.',
        'Direct: "Have you eaten?" → Indirect: She asked if I had eaten.'
      ],
      conversations: [
        { speaker: 'A', text: 'What did your boss say about the project?' },
        { speaker: 'B', text: 'He said that the project was excellent.' },
        { speaker: 'A', text: 'Really? Did he mention anything about a raise?' },
        { speaker: 'B', text: 'He told me that he would consider it next month.' },
        { speaker: 'A', text: 'That\'s great! Did he ask anything about the deadline?' },
        { speaker: 'B', text: 'Yes, he asked whether we could finish it by Friday.' }
      ],
      fillIn: [
        { sentence: 'She said, "I have finished my homework." → She said that she ___ her homework.', answer: 'had finished', hint: 'have → had (mundur satu tense)' },
        { sentence: 'He asked me: "___ I go?" (reported) → He asked me where ___.', answer: 'I went', hint: 'Kalimat tanya tidak langsung: S+V biasa, bukan pola tanya' },
        { sentence: '"I will come." → She said she ___ come.', answer: 'would', hint: 'will → would dalam indirect speech' },
        { sentence: '"Can you help me?" → He asked if I ___ help him.', answer: 'could', hint: 'can → could dalam indirect speech' }
      ],
      quiz: [
        { q: 'Convert to indirect: She said, "I have finished my homework."', opts: ['She said that she has finished her homework.', 'She said that she had finished her homework.', 'She told that she finished her homework.', 'She said she finished her homework yesterday.'], answer: 1 },
        { q: 'He asked me: "Where ___?" (reported question)', opts: ['did I go', 'I went', 'do I go', 'have I gone'], answer: 1 },
        { q: 'Which sentence is grammatically correct?', opts: ['He told that he loved me.', 'He told me that he loved me.', 'He said me that he loved me.', 'He says me that he loves me.'], answer: 1 },
        { q: '"I will come tomorrow." → She said she ___ come the next day.', opts: ['will', 'would', 'shall', 'should'], answer: 1 },
        { q: '"Can you swim?" → He asked if I ___ swim.', opts: ['can', 'could', 'would', 'might'], answer: 1 }
      ]
    },
    {
      id: 'g021',
      level: 'english',
      title: 'Gerunds vs Infinitives',
      explanation: 'Gerund adalah kata kerja yang ditambahkan -ing dan berfungsi sebagai kata benda (swimming is fun). Infinitive adalah to + V1 (to swim is fun). Keduanya bisa jadi subjek atau objek, namun kata kerja tertentu hanya menerima salah satunya.',
      formula: 'Verb + V-ing (gerund): enjoy, avoid, suggest, finish, consider, mind, practice\nVerb + to-V (infinitive): want, decide, hope, promise, plan, agree, refuse, learn\nVerb + keduanya (makna beda): remember, forget, stop, try',
      summaryTable: `<table><tr><th>Setelah ini → Gerund (-ing)</th><th>Setelah ini → Infinitive (to-V)</th></tr>
<tr><td>enjoy, avoid, finish, mind, consider, practice, suggest, keep, miss</td><td>want, need, decide, hope, agree, plan, promise, refuse, learn, manage</td></tr>
<tr><td colspan="2" style="text-align:center"><b>Keduanya boleh (makna SAMA):</b> like, love, hate, start, begin, continue</td></tr>
<tr><td colspan="2" style="text-align:center"><b>Keduanya boleh (makna BEDA):</b> remember, forget, stop, try, regret</td></tr></table>`,
      tips: 'Untuk kata kerja yang memiliki dua makna berbeda:<br>• remember + gerund = ingat melakukan (I remember locking the door — saya ingat sudah mengunci)<br>• remember + infinitive = ingat untuk melakukan (Remember to lock the door! — ingat untuk mengunci!)<br>• stop + gerund = berhenti melakukan (She stopped smoking.)<br>• stop + infinitive = berhenti untuk melakukan sesuatu lain (She stopped to buy coffee.)',
      usage: 'Menyambung dua aktivitas dalam satu kalimat dengan tepat.',
      mistakes: [
        '❌ I enjoy to watch movies. → ✅ I enjoy watching movies. (enjoy harus diikuti gerund)',
        '❌ She decided buying a car. → ✅ She decided to buy a car. (decide harus diikuti infinitive)',
        '❌ He promised not being late. → ✅ He promised not to be late. (promise → infinitive)'
      ],
      examples: [
        'We decided to study together tonight. (Kami memutuskan untuk belajar bersama malam ini.)',
        'I avoid eating spicy food. (Saya menghindari makan makanan pedas.)',
        'She managed to pass the interview. (Dia berhasil lolos wawancara.)',
        'He finished reading the novel. (Dia selesai membaca novel.)',
        'I remember meeting her at the party. (Saya ingat pernah bertemu dengannya di pesta.)',
        'Remember to bring your ID tomorrow! (Ingat untuk bawa KTP besok!)'
      ],
      conversations: [
        { speaker: 'A', text: 'I want to learn swimming. Can you teach me?' },
        { speaker: 'B', text: 'Sure! But you need to practice every day. Do you enjoy exercising?' },
        { speaker: 'A', text: 'I don\'t mind working out, but I avoid going to crowded places.' },
        { speaker: 'B', text: 'We can practice at the private pool. I\'ll consider booking it for us.' }
      ],
      fillIn: [
        { sentence: 'She avoids ___ (eat) fast food.', answer: 'eating', hint: 'avoid selalu diikuti gerund (-ing)' },
        { sentence: 'They plan ___ (start) a business next year.', answer: 'to start', hint: 'plan selalu diikuti infinitive (to+V)' },
        { sentence: 'I will never forget ___ (meet) the president.', answer: 'meeting', hint: 'forget + gerund = ingat pengalaman yang sudah terjadi' },
        { sentence: 'She stopped ___ (smoke) last year.', answer: 'smoking', hint: 'stop + gerund = berhenti melakukan kegiatan itu' }
      ],
      quiz: [
        { q: '"She avoids ___ (eat) fast food."', opts: ['to eat', 'eating', 'eat', 'eaten'], answer: 1 },
        { q: '"They plan ___ (start) a business next year."', opts: ['starting', 'to start', 'start', 'started'], answer: 1 },
        { q: '"I will never forget ___ (meet) the president."', opts: ['to meet', 'meeting', 'meet', 'met'], answer: 1 },
        { q: '"She stopped ___ (smoke) last year."', opts: ['to smoke', 'smoking', 'smoke', 'smoked'], answer: 1 },
        { q: '"Remember ___ your passport tomorrow!" (reminder)', opts: ['bringing', 'to bring', 'bring', 'brought'], answer: 1 }
      ]
    },
    {
      id: 'g027',
      level: 'english',
      title: 'Comparison Degrees',
      explanation: 'Tingkat perbandingan kata sifat. Terdiri dari tingkat biasa (positive), tingkat lebih (comparative), dan tingkat paling (superlative).',
      formula: 'Comparative: Adj pendek + -er + than (taller than) / more + Adj panjang + than (more beautiful than)\nSuperlative: the + Adj pendek + -est (the tallest) / the most + Adj panjang (the most beautiful)\nIrregular: good → better → best; bad → worse → worst; far → farther → farthest',
      summaryTable: `<table><tr><th>Kata Sifat</th><th>Comparative</th><th>Superlative</th></tr>
<tr><td>tall (pendek, 1 suku)</td><td>taller than</td><td>the tallest</td></tr>
<tr><td>beautiful (panjang)</td><td>more beautiful than</td><td>the most beautiful</td></tr>
<tr><td>good</td><td>better than</td><td>the best</td></tr>
<tr><td>bad</td><td>worse than</td><td>the worst</td></tr>
<tr><td>far</td><td>farther/further</td><td>the farthest/furthest</td></tr></table>`,
      tips: 'Untuk kata sifat 1-2 suku kata: tambahkan -er/-est. Untuk 2+ suku kata (yang memiliki lebih dari 2 suku): pakai more/most. Perhatikan ejaan: big → bigger (dobel konsonan), easy → easier (y → i). Jangan pernah pakai "more" DAN "-er" bersamaan!',
      usage: 'Membandingkan dua objek atau menunjuk satu objek yang paling menonjol.',
      mistakes: [
        '❌ She is more taller than me. → ✅ She is taller than me. (taller sudah comparative, tidak perlu more)',
        '❌ He is the most smart student. → ✅ He is the smartest student. (smart pendek → -est)',
        '❌ This book is more better. → ✅ This book is better. (better sudah comparative dari good)'
      ],
      examples: [
        'My brother is taller than me. (Kakak saya lebih tinggi dari saya.)',
        'This car is more expensive than that one. (Mobil ini lebih mahal daripada yang itu.)',
        'She is the smartest student in the class. (Dia adalah murid terpintar di kelas.)',
        'Today is worse than yesterday. (Hari ini lebih buruk daripada kemarin.)',
        'This is the most delicious food I\'ve ever had! (Ini makanan terlezat yang pernah saya makan!)',
        'He runs faster than his brother. (Dia berlari lebih cepat dari kakaknya.)'
      ],
      conversations: [
        { speaker: 'A', text: 'Which phone do you prefer, iPhone or Samsung?' },
        { speaker: 'B', text: 'I think Samsung is more affordable than iPhone.' },
        { speaker: 'A', text: 'True, but iPhone has the best camera in my opinion.' },
        { speaker: 'B', text: 'Well, my old phone was worse than both of them. Anything is better!' }
      ],
      fillIn: [
        { sentence: 'This phone is ___ than mine. (expensive)', answer: 'more expensive', hint: 'expensive = panjang, gunakan more' },
        { sentence: 'He is the ___ (good) football player in town.', answer: 'best', hint: 'good → better → best (irregular)' },
        { sentence: 'A plane is ___ than a train. (fast)', answer: 'faster', hint: 'fast = pendek, tambahkan -er' },
        { sentence: 'This is the ___ (bad) day of my life.', answer: 'worst', hint: 'bad → worse → worst (irregular)' }
      ],
      quiz: [
        { q: '"This phone is ___ than mine."', opts: ['expensive', 'more expensive', 'most expensive', 'expensiver'], answer: 1 },
        { q: '"He is the ___ (good) football player in town."', opts: ['goodest', 'better', 'best', 'most good'], answer: 2 },
        { q: '"A plane is ___ than a train."', opts: ['fast', 'faster', 'fastest', 'more fast'], answer: 1 },
        { q: '"This is the ___ (bad) movie I\'ve ever seen."', opts: ['worse', 'most bad', 'worst', 'baddest'], answer: 2 },
        { q: '"She is ___ than her sister." (beautiful)', opts: ['beautifuler', 'more beautiful', 'most beautiful', 'more beautifull'], answer: 1 }
      ]
    },
    {
      id: 'g028',
      level: 'english',
      title: 'Question Tags',
      explanation: 'Ekor pertanyaan pendek di akhir kalimat untuk meminta konfirmasi atau persetujuan (dalam Bahasa Indonesia: "...kan?", "...bukan?", "...ya?"). Biasanya lawan dari kalimat utama.',
      formula: 'Kalimat (+), tag (-): She is smart, isn\'t she?\nKalimat (-), tag (+): You don\'t like tea, do you?\nTag disesuaikan dengan tense dan auxiliary di kalimat utama.',
      summaryTable: `<table><tr><th>Kalimat Utama</th><th>Question Tag</th><th>Contoh</th></tr>
<tr><td>is/are/am</td><td>isn't/aren't/aren't</td><td>You are tired, aren't you?</td></tr>
<tr><td>do/does</td><td>don't/doesn't</td><td>She likes coffee, doesn't she?</td></tr>
<tr><td>did</td><td>didn't</td><td>You went there, didn't you?</td></tr>
<tr><td>will</td><td>won't</td><td>He will come, won't he?</td></tr>
<tr><td>have/has</td><td>haven't/hasn't</td><td>They've arrived, haven't they?</td></tr>
<tr><td>can</td><td>can't</td><td>She can swim, can't she?</td></tr></table>`,
      tips: 'Pengecualian penting: "I am right, aren\'t I?" (bukan "am not I"). "Let\'s go, shall we?" Jika subjek utama adalah nama orang → ganti dengan pronoun di tag (John can drive, can\'t he? — bukan "can\'t John?").',
      usage: 'Percakapan santai sehari-hari untuk memastikan informasi atau mencari persetujuan.',
      mistakes: [
        '❌ You live here, aren\'t you? → ✅ You live here, don\'t you? (live = V1 biasa, butuh do/don\'t)',
        '❌ She can swim, doesn\'t she? → ✅ She can swim, can\'t she? (ada modal can → tag pakai can\'t)',
        '❌ I am right, am not I? → ✅ I am right, aren\'t I? (tidak ada "am not I" dalam bahasa Inggris)'
      ],
      examples: [
        'It is hot today, isn\'t it? (Hari ini panas, kan?)',
        'You haven\'t seen him, have you? (Kamu belum melihatnya, kan?)',
        'He will come, won\'t he? (Dia akan datang, kan?)',
        'She doesn\'t work here, does she? (Dia tidak bekerja di sini, kan?)',
        'You were there last night, weren\'t you? (Kamu ada di sana tadi malam, kan?)',
        'Let\'s take a break, shall we? (Ayo kita istirahat, ya?)'
      ],
      conversations: [
        { speaker: 'A', text: 'The weather is beautiful today, isn\'t it?' },
        { speaker: 'B', text: 'Yes, it really is! You\'re going to the park, aren\'t you?' },
        { speaker: 'A', text: 'Yep! You didn\'t go yesterday, did you?' },
        { speaker: 'B', text: 'No, I was busy. But I can come today, can\'t I?' },
        { speaker: 'A', text: 'Of course! Let\'s go together, shall we?' }
      ],
      fillIn: [
        { sentence: 'You like tea, ___ you?', answer: "don't", hint: 'Kalimat positif dengan V1 → tag negatif dengan don\'t' },
        { sentence: 'She hasn\'t arrived yet, ___ she?', answer: 'has', hint: 'Kalimat negatif → tag positif (has)' },
        { sentence: 'I am late, ___ I?', answer: "aren't", hint: 'I am → aren\'t I (pengecualian)' },
        { sentence: 'They will attend the meeting, ___ they?', answer: "won't", hint: 'Kalimat positif dengan will → tag won\'t' }
      ],
      quiz: [
        { q: '"You like tea, ___?"', opts: ['aren\'t you', 'don\'t you', 'do you', 'like you'], answer: 1 },
        { q: '"She hasn\'t arrived yet, ___?"', opts: ['has she', 'hasn\'t she', 'does she', 'is she'], answer: 0 },
        { q: '"I am late, ___?"', opts: ['am not I', 'aren\'t I', 'don\'t I', 'isn\'t I'], answer: 1 },
        { q: '"He can drive, ___?"', opts: ['doesn\'t he', 'can he', 'can\'t he', 'isn\'t he'], answer: 2 },
        { q: '"Let\'s go to the beach, ___?"', opts: ['won\'t we', 'don\'t we', 'shall we', 'will we'], answer: 2 }
      ]
    },

    // ── ENGLISH ADDITIONS (g034–g036) ──
    {
      id: 'g034',
      level: 'english',
      title: 'Past Perfect Tense',
      explanation: 'Tense ini digunakan untuk menyatakan suatu aksi yang sudah selesai terjadi di masa lampau sebelum aksi lampau lainnya terjadi. Ini membantu menjelaskan urutan waktu dari dua kejadian masa lalu.',
      formula: 'Positif (+): Subject + had + V3\nNegatif (-): Subject + had + not + V3\nTanya (?): Had + Subject + V3?\nSignal words: before, after, when, by the time, already',
      summaryTable: `<table><tr><th>Kejadian Pertama (Selesai Dulu)</th><th>Kejadian Kedua (Terjadi Setelahnya)</th></tr>
<tr><td><b>Past Perfect</b> (had + V3)</td><td><b>Simple Past</b> (V2)</td></tr>
<tr><td><i>The train <b>had left</b></i></td><td><i>when I arrived.</i></td></tr>
<tr><td><i>She <b>had studied</b> English</i></td><td><i>before she moved to USA.</i></td></tr></table>`,
      tips: 'Ingat! Kejadian yang terjadi LEBIH DULU selalu menggunakan Past Perfect (had + V3). Kejadian yang terjadi SETELAHNYA menggunakan Simple Past (V2). Jika ada kata "before" atau "after", urutan waktu sudah jelas, tapi penggunaan tenses ini membuat kalimat jauh lebih tepat secara akademis.',
      usage: 'Menjelaskan alasan di masa lalu (*"I was tired because I hadn\'t slept well"*), menceritakan urutan peristiwa sejarah, atau penyesalan.',
      mistakes: [
        '❌ When I arrived at the station, the train left already. → ✅ When I arrived, the train had already left. (Kereta berangkat lebih dulu, harus had + V3)',
        '❌ She had went home before I called. → ✅ She had gone home before I called. (Setelah had wajib V3, bukan V2 went)',
        '❌ By the time we got there, they have finished. → ✅ ... they had finished. (Gunakan had, bukan have karena kejadiannya di masa lalu)'
      ],
      examples: [
        'The train had left when I arrived at the station. (Kereta sudah berangkat ketika saya sampai di stasiun.)',
        'She had already eaten lunch when Budi invited her to eat. (Dia sudah makan siang ketika Budi mengajaknya makan.)',
        'I went to sleep after I had finished my homework. (Saya pergi tidur setelah saya menyelesaikan PR saya.)',
        'By the time the police arrived, the thief had escaped. (Pada saat polisi datang, pencurinya sudah melarikan diri.)',
        'He failed the test because he hadn\'t studied at all. (Dia gagal ujian karena dia tidak belajar sama sekali.)',
        'Had you met him before you worked here? (Apakah kamu sudah pernah bertemu dengannya sebelum kamu bekerja di sini?)'
      ],
      conversations: [
        { speaker: 'A', text: 'Why were you late for the meeting this morning?' },
        { speaker: 'B', text: 'Because my alarm didn\'t go off. By the time I woke up, the meeting had already started.' },
        { speaker: 'A', text: 'Oh no! Had the boss finished his presentation when you entered?' },
        { speaker: 'B', text: 'Yes, he had. It was so embarrassing.' }
      ],
      fillIn: [
        { sentence: 'The film ___ (start) before we arrived at the cinema.', answer: 'had started', hint: 'Film mulai lebih dulu dari kedatangan → had + V3' },
        { sentence: 'I went to bed after I ___ (finish) my work.', answer: 'had finished', hint: 'Menyelesaikan pekerjaan dulu baru tidur → had + V3' },
        { sentence: 'He was hungry because he ___ (not/eat) anything.', answer: 'hadn\'t eaten', hint: 'Sebab masa lalu terjadi lebih dulu → had not + V3' },
        { sentence: 'By the time she turned 20, she ___ (write) two books.', answer: 'had written', hint: 'Menulis buku selesai sebelum usia 20 → had + V3' }
      ],
      quiz: [
        { q: '"The film ___ (start) before we arrived at the cinema."', opts: ['started', 'starts', 'had started', 'has started'], answer: 2 },
        { q: '"By the time the police arrived, the thief ___."', opts: ['escaped', 'has escaped', 'had escaped', 'escapes'], answer: 2 },
        { q: 'Which sentence is CORRECT?', opts: ['She had went home before me.', 'She had gone home before I arrived.', 'She went home after I had gone.', 'She has gone home before I came.'], answer: 1 },
        { q: '"He failed the exam because he ___ studied."', opts: ['hadn\'t', 'hasn\'t', 'didn\'t', 'isn\'t'], answer: 0 },
        { q: '"Had you ___ him before?"', opts: ['see', 'saw', 'seen', 'seeing'], answer: 2 }
      ]
    },
    {
      id: 'g035',
      level: 'english',
      title: 'Conjunctions & Transition Words (Kata Hubung)',
      explanation: 'Kata hubung digunakan untuk menghubungkan dua kata, klausa, atau kalimat agar ide pikiran tersampaikan secara logis dan mengalir lancar. Terdiri dari koordinatif (dan, tapi), subordinatif (karena, meskipun), dan transisi kalimat.',
      formula: 'Kontras/Pertentangan: but, although, however, despite, in spite of\nSebab-Akibat: because, because of, so, therefore, as a result\nTambahan: and, also, furthermore, in addition',
      summaryTable: `<table><tr><th>Fungsi</th><th>Kata Hubung (di tengah klausa)</th><th>Kata Transisi (awal kalimat + koma)</th></tr>
<tr><td><b>Sebab-Akibat</b></td><td>because, since, so</td><td>Therefore, As a result, Consequently</td></tr>
<tr><td><b>Pertentangan</b></td><td>although, but, even though</td><td>However, On the other hand, Nevertheless</td></tr>
<tr><td><b>Penambahan</b></td><td>and, as well as</td><td>Furthermore, In addition, Moreover</td></tr></table>`,
      tips: 'Perhatikan tata bahasa penulisan (Punctuation)!<br>• *Although* diikuti klausa (S+V): *"Although it was raining, we went out."*<br>• *Despite / In spite of* hanya diikuti kata benda/V-ing: *"Despite the rain, we went out."*<br>• *However / Therefore* biasanya diletakkan di awal kalimat baru setelah tanda titik, diikuti tanda koma: *"It was raining. However, we went out."*',
      usage: 'Menyusun esai yang kohesif, menghubungkan argumen dalam debat, dan memperjelas alur sebab-akibat.',
      mistakes: [
        '❌ Although it was raining, but we went out. → ✅ Although it was raining, we went out. / It was raining, but we went out. (Jangan pakai ALTHOUGH dan BUT bersamaan)',
        '❌ Despite it was raining, we went out. → ✅ Despite the rain, we went out. / Although it was raining... (Despite tidak boleh diikuti klausa S+V)',
        '❌ I was tired, therefore I slept. → ✅ I was tired; therefore, I slept. / I was tired. Therefore, I slept.'
      ],
      examples: [
        'Although she was tired, she kept working. (Meskipun dia lelah, dia terus bekerja.)',
        'Despite the heavy traffic, we arrived on time. (Meskipun jalanan sangat macet, kami tiba tepat waktu.)',
        'He studied hard; therefore, he passed the exam easily. (Dia belajar keras; oleh karena itu, dia lulus ujian dengan mudah.)',
        'The match was cancelled because of the rain. (Pertandingan dibatalkan karena hujan — because of + noun.)',
        'I like coffee, but my sister prefers tea. (Saya suka kopi, tapi adik saya lebih memilih teh.)',
        'Furthermore, learning English opens up global career opportunities. (Lagipula, belajar bahasa Inggris membuka peluang karir global.)'
      ],
      conversations: [
        { speaker: 'A', text: 'I didn\'t see you at the party yesterday.' },
        { speaker: 'B', text: 'I wanted to come. However, I had to finish my assignment.' },
        { speaker: 'A', text: 'Oh, that\'s too bad. Although it was a small party, we had a lot of fun.' },
        { speaker: 'B', text: 'I will definitely join next time. In addition, I have free time next weekend.' }
      ],
      fillIn: [
        { sentence: '___ the bad weather, they played football. (kontras + noun)', answer: 'Despite', hint: 'Kontras yang diikuti kata benda = Despite' },
        { sentence: '___ it was raining, they played football. (kontras + S+V)', answer: 'Although', hint: 'Kontras yang diikuti kalimat (S+V) = Although' },
        { sentence: 'He was late ___ the traffic jam. (sebab + noun)', answer: 'because of', hint: 'Sebab yang diikuti kata benda = because of' },
        { sentence: 'I was sick. ___ (Oleh karena itu), I stayed home.', answer: 'Therefore', hint: 'Transisi sebab-akibat di awal kalimat = Therefore' }
      ],
      quiz: [
        { q: '"___ the bad weather, we enjoyed our trip."', opts: ['Although', 'Despite', 'Because', 'However'], answer: 1 },
        { q: '"___ she studied hard, she failed the exam."', opts: ['Although', 'Despite', 'Because of', 'Therefore'], answer: 0 },
        { q: '"The flight was delayed ___ the heavy snow."', opts: ['because', 'because of', 'although', 'therefore'], answer: 1 },
        { q: '"He is rich. ___ (Namun), he is not happy."', opts: ['Although', 'Therefore', 'However', 'Furthermore'], answer: 2 },
        { q: 'Which sentence is grammatically CORRECT?', opts: ['Although he is rich, but he is humble.', 'Despite he is rich, he is humble.', 'Although he is rich, he is humble.', 'Despite of his wealth, he is humble.'], answer: 2 }
      ]
    },
    {
      id: 'g036',
      level: 'english',
      title: 'Used to & Would (Kebiasaan Masa Lalu)',
      explanation: 'Digunakan untuk membicarakan kebiasaan, keadaan, atau aktivitas rutin di masa lalu yang sekarang sudah tidak lagi dilakukan atau tidak terjadi lagi.',
      formula: 'Digunakan untuk aksi & keadaan: Subject + used to + V1\nDigunakan HANYA untuk aksi tindakan: Subject + would + V1\nNegatif: Subject + didn\'t use to + V1\nTanya: Did + Subject + use to + V1?',
      summaryTable: `<table><tr><th>Bentuk Kebiasaan</th><th>Used to</th><th>Would</th></tr>
<tr><td><b>Action Verbs</b> (kata kerja aksi)<br><i>run, play, climb, visit</i></td><td>✅ Boleh<br><i>I used to play soccer.</i></td><td>✅ Boleh<br><i>I would play soccer.</i></td></tr>
<tr><td><b>Stative Verbs</b> (kata kerja keadaan)<br><i>be, have, live, love, know</i></td><td>✅ Boleh<br><i>I used to live in Jakarta.</i></td><td>❌ Tidak Boleh<br><i>I would live in Jakarta (salah)</i></td></tr></table>`,
      tips: 'Hati-hati! Jangan pernah gunakan "would" dengan kata kerja statif (seperti *be, live, like, have*). "I used to have a dog" ✅, "I would have a dog" ❌. Perhatikan juga bentuk negatif: tulisannya "didn\'t **use** to" tanpa huruf "d" di belakang "use" karena sudah ada "didn\'t"!',
      usage: 'Menceritakan masa kecil, perubahan gaya hidup, atau nostalgia masa lalu.',
      mistakes: [
        '❌ I would live in London when I was young. → ✅ I used to live in London. (Live = stative verb, tidak boleh pakai would)',
        '❌ I didn\'t used to like coffee. → ✅ I didn\'t use to like coffee. (Negatif pakai "use to", tanpa "d")',
        '❌ I am used to play tennis. → ✅ I used to play tennis. (Be used to + V-ing berarti terbiasa sekarang, beda makna!)'
      ],
      examples: [
        'I used to play football every Sunday when I was a child. (Saya dulu biasa main bola setiap hari Minggu sewaktu kecil.)',
        'When we lived by the sea, we would swim every morning. (Ketika kami tinggal di tepi laut, kami sering berenang setiap pagi.)',
        'She didn\'t use to like coffee, but now she loves it. (Dia dulu tidak suka kopi, tapi sekarang dia sangat menyukainya.)',
        'I used to have long hair. (Saya dulu memiliki rambut panjang — have = statif.)',
        'Did you use to walk to school? (Apakah kamu dulu biasa jalan kaki ke sekolah?)',
        'There used to be a cinema here. (Dulu ada bioskop di sini — be = statif.)'
      ],
      conversations: [
        { speaker: 'A', text: 'Your English is very fluent now.' },
        { speaker: 'B', text: 'Thanks! I didn\'t use to speak English at all. I was too afraid.' },
        { speaker: 'A', text: 'Really? How did you practice?' },
        { speaker: 'B', text: 'Every night, I would watch movies and repeat the dialogues. I also used to have a private tutor.' }
      ],
      fillIn: [
        { sentence: 'I ___ (live) in Bali, but now I live in Jakarta.', answer: 'used to live', hint: 'live = stative verb, wajib pakai used to' },
        { sentence: 'Every summer, we ___ (visit) our grandparents.', answer: 'would visit / used to visit', hint: 'visit = action verb, bisa pakai used to atau would' },
        { sentence: 'He didn\'t ___ (like) spicy food.', answer: 'use to like', hint: 'Bentuk negatif: didn\'t + use to (tanpa d)' },
        { sentence: 'There ___ (be) a library near my house.', answer: 'used to be', hint: 'be = stative, wajib pakai used to' }
      ],
      quiz: [
        { q: '"I ___ (live) in Bali, but now I live in Jakarta."', opts: ['would live', 'used to live', 'am used to live', 'was used to live'], answer: 1 },
        { q: '"Every summer, my family ___ go to the beach for a week."', opts: ['would', 'used to', 'both are correct', 'am used to'], answer: 2 },
        { q: '"She didn\'t ___ like tea, but now she does."', opts: ['used to', 'use to', 'using to', 'would'], answer: 1 },
        { q: '"I ___ have a red bicycle when I was seven years old."', opts: ['would', 'used to', 'am used to', 'was used to'], answer: 1 },
        { q: 'Which sentence is grammatically INCORRECT?', opts: ['I didn\'t use to study hard.', 'We would go camping every winter.', 'There would be a park here.', 'I used to love ice cream.'], answer: 2 }
      ]
    },

    // ── TOEFL (10 TOPIK) ──
    {
      id: 'g011',
      level: 'toefl',
      title: 'Subjunctive Mood',
      explanation: 'Digunakan untuk mengekspresikan urgensi, saran penting, perintah formal, atau rekomendasi kuat setelah kata-kata tertentu seperti suggest, insist, recommend, require, demand, dan setelah ekspresi seperti it is crucial/essential/important/necessary.',
      formula: 'Subject + verb (suggest/insist/recommend) + that + Subject + V1 murni (tanpa to, tanpa s/es, bahkan jika subjeknya he/she/it)\nUntuk to-be: gunakan "be" untuk semua subjek\nNegatif: that + Subject + not + V1',
      tips: 'Kata kunci pemicu subjunctive: suggest, insist, recommend, require, demand, propose, request, urge, ask + that... Juga: It is crucial/essential/important/necessary/imperative/vital that... Setelah kata-kata ini, kata kerja selalu bare infinitive (V1 tanpa apapun), bahkan untuk he/she/it!',
      usage: 'Dipakai pada kalimat akademis, laporan formal, dan sangat sering diuji di TOEFL Structure.',
      mistakes: [
        '❌ I suggest that she goes home. → ✅ I suggest that she go home. (Setelah suggest+that, V1 murni)',
        '❌ It is crucial that he is here on time. → ✅ It is crucial that he be here on time. (To be → be)',
        '❌ They insisted that he not goes. → ✅ They insisted that he not go. (Negatif: not + V1)'
      ],
      examples: [
        'The doctor recommended that she rest for three days. (Dokter menyarankan agar dia beristirahat tiga hari.)',
        'It is essential that everyone be present at the meeting. (Sangat penting bagi semua orang untuk hadir.)',
        'She insisted that he not be late. (Dia mendesak agar dia tidak terlambat.)',
        'The professor suggested that the student rewrite his thesis. (Profesor menyarankan mahasiswa itu menulis ulang thesisnya.)',
        'It is necessary that all documents be submitted before the deadline. (Semua dokumen harus diserahkan sebelum tenggat.)',
        'The committee demanded that the project be completed on time. (Panitia menuntut proyek diselesaikan tepat waktu.)'
      ],
      conversations: [
        { speaker: 'Professor', text: 'The board recommended that all students submit their papers early.' },
        { speaker: 'Student', text: 'Is it necessary that we use APA format?' },
        { speaker: 'Professor', text: 'Yes. It is essential that every citation be formatted correctly.' },
        { speaker: 'Student', text: 'I understand. The committee also suggested that we include a bibliography.' }
      ],
      fillIn: [
        { sentence: 'The teacher suggested that he ___ more carefully.', answer: 'read', hint: 'Setelah suggest+that → V1 murni tanpa s/es' },
        { sentence: 'It is important that she ___ the document.', answer: 'submit', hint: 'Setelah it is important that → V1 murni' },
        { sentence: 'They demanded that the rule ___ changed.', answer: 'be', hint: 'Pasif subjunctive: be + V3' },
        { sentence: 'It is essential that everyone ___ present.', answer: 'be', hint: 'To be dalam subjunctive = be, bukan is/are' }
      ],
      quiz: [
        { q: '"The teacher suggested that he ___ more carefully."', opts: ['reads', 'read', 'is reading', 'to read'], answer: 1 },
        { q: '"It is important that she ___ the document."', opts: ['submits', 'submitted', 'submit', 'is submitting'], answer: 2 },
        { q: '"They demanded that the rule ___ changed."', opts: ['is', 'was', 'be', 'been'], answer: 2 },
        { q: '"The committee insisted that he ___ the project alone."', opts: ['completes', 'is completing', 'complete', 'completed'], answer: 2 },
        { q: '"It is essential that the data ___ accurate."', opts: ['is', 'are', 'be', 'being'], answer: 2 }
      ]
    },
    {
      id: 'g012',
      level: 'toefl',
      title: 'Inversion (Pembalikan Kalimat)',
      explanation: 'Inversion membalik susunan normal (Subjek + Kata Kerja) menjadi (Kata Kerja + Subjek) untuk memberikan penekanan gaya bahasa. Sering dipicu oleh kata keterangan negatif atau frasa "only" di awal kalimat.',
      formula: 'Pola: Kata Keterangan Negatif + Auxiliary/Modal + Subject + Verb Utama\nKata pemicu: Never, Rarely, Seldom, Barely, Hardly, Scarcely, No sooner, Not only, Only then/after/when',
      summaryTable: `<table><tr><th>Pemicu</th><th>Contoh Normal</th><th>Contoh Inversion</th></tr>
<tr><td>Never</td><td>I have never seen this.</td><td>Never have I seen this.</td></tr>
<tr><td>Rarely</td><td>He rarely comes on time.</td><td>Rarely does he come on time.</td></tr>
<tr><td>Not only</td><td>He not only won, he broke the record.</td><td>Not only did he win, but he also broke the record.</td></tr>
<tr><td>Only then</td><td>I realized my mistake only then.</td><td>Only then did I realize my mistake.</td></tr></table>`,
      tips: 'Ingat: jika kalimat asli menggunakan Simple Present/Past tanpa auxiliary, kamu perlu menambahkan do/does/did setelah kata pemicu. Contoh: "Rarely he comes" → perlu auxiliary "does" → "Rarely does he come".',
      usage: 'Gaya bahasa tertulis formal akademis, sastra, dan sangat sering diuji di TOEFL grammar section.',
      mistakes: [
        '❌ Never I have seen such beauty. → ✅ Never have I seen such beauty. (Auxiliary harus di depan subjek)',
        '❌ Rarely he comes on time. → ✅ Rarely does he come on time. (Butuh auxiliary "does")',
        '❌ Only then I realized my mistake. → ✅ Only then did I realize my mistake.'
      ],
      examples: [
        'Never have I witnessed such dedication. (Belum pernah saya menyaksikan dedikasi seperti ini.)',
        'Seldom does he complain about anything. (Jarang sekali dia mengeluh tentang apapun.)',
        'Not only did he win, but he also broke the record. (Dia tidak hanya menang, tapi juga memecahkan rekor.)',
        'Hardly had I sat down when the phone rang. (Baru saja saya duduk, telepon berdering.)',
        'Only after the meeting did I realize the mistake. (Hanya setelah rapat saya menyadari kesalahan itu.)',
        'Rarely do scientists make such groundbreaking discoveries. (Jarang ilmuwan membuat penemuan sepenting itu.)'
      ],
      conversations: [
        { speaker: 'Narrator', text: 'The researcher made an astonishing claim at the conference.' },
        { speaker: 'Researcher', text: 'Never have we seen results this significant in clinical trials.' },
        { speaker: 'Journalist', text: 'And rarely does a study of this scale get completed in under a year.' },
        { speaker: 'Researcher', text: 'Not only did we finish on time, but we also exceeded our targets.' }
      ],
      fillIn: [
        { sentence: 'Never ___ such a difficult exam.', answer: 'have I seen', hint: 'Never + have/has + Subjek + V3' },
        { sentence: 'Seldom ___ late.', answer: 'is he', hint: 'Seldom + to be + Subjek' },
        { sentence: 'Not only ___ first, but he also won the prize.', answer: 'did he finish', hint: 'Not only + did + Subjek + V1' },
        { sentence: 'Hardly ___ sat down when the alarm rang.', answer: 'had I', hint: 'Hardly + had + Subjek + V3' }
      ],
      quiz: [
        { q: '"Never ___ such a difficult exam."', opts: ['I have seen', 'have I seen', 'I saw', 'saw I'], answer: 1 },
        { q: '"Seldom ___ late."', opts: ['he is', 'is he', 'he was', 'was it'], answer: 1 },
        { q: '"Not only ___ first, but he also won the prize."', opts: ['he finished', 'did he finish', 'he did finish', 'finished he'], answer: 1 },
        { q: '"Hardly ___ arrived when it started raining."', opts: ['we have', 'have we', 'had we', 'we had'], answer: 2 },
        { q: '"Only after the exam ___ how difficult it was."', opts: ['I realized', 'did I realize', 'I did realize', 'realized I'], answer: 1 }
      ]
    },
    {
      id: 'g013',
      level: 'toefl',
      title: 'Parallel Structure (Kesejajaran)',
      explanation: 'Struktur paralel menuntut semua elemen dalam daftar, perbandingan, atau korelasi memiliki kelas kata atau bentuk tata bahasa yang setara satu sama lain. Ini membuat kalimat seimbang, rapi, dan mudah dibaca.',
      formula: 'Elemen A, Elemen B, dan Elemen C → semua harus berupa bentuk yang sama (semuanya noun, semuanya gerund, semuanya infinitive, semuanya adjective)\nKonjungsi korelasi: both A and B, either A or B, not only A but also B, neither A nor B → A dan B harus setara',
      tips: 'Cek dengan meng-"strip" kalimat. Contoh: "She likes singing, dancing, and to draw" → strip menjadi "She likes [singing], [dancing], and [to draw]" → terlihat tidak sejajar! Perbaiki: "singing, dancing, and drawing".',
      usage: 'Menyusun kalimat akademis agar seimbang, rapi, dan gramatikal dalam TOEFL Writing dan Structure.',
      mistakes: [
        '❌ She likes singing, to dance, and swimming. → ✅ She likes singing, dancing, and swimming. (Semuanya gerund)',
        '❌ The project was expensive, time-consuming, and a failure. → ✅ ... and unsuccessful. (Semuanya adjective)',
        '❌ Both the manager and working staff. → ✅ Both the manager and the staff. (Keduanya noun phrase)'
      ],
      examples: [
        'He is smart, honest, and hardworking. (Semuanya kata sifat.)',
        'She loves swimming, running, and cycling. (Semuanya gerund.)',
        'You can either write a paper or take the final exam. (Keduanya frasa kata kerja.)',
        'Not only is she talented, but she is also hardworking. (Not only... but also...)',
        'The report was well-researched, clearly written, and professionally presented. (Semuanya kata sifat.)',
        'He spent his weekend reading, exercising, and cooking. (Semuanya gerund.)'
      ],
      conversations: [
        { speaker: 'Editor', text: 'Your article is well-written, clearly structured, and highly informative.' },
        { speaker: 'Writer', text: 'Thank you! I tried to be both concise and thorough.' },
        { speaker: 'Editor', text: 'Not only did you explain the concept well, but you also gave great examples.' },
        { speaker: 'Writer', text: 'I believe good writing should inform, engage, and inspire.' }
      ],
      fillIn: [
        { sentence: 'She likes reading, writing, and ___ (draw).', answer: 'drawing', hint: 'Sejajarkan dengan reading dan writing → gerund' },
        { sentence: 'He is tall, handsome, and ___. (intelligence)', answer: 'intelligent', hint: 'Sejajarkan dengan tall dan handsome → adjective' },
        { sentence: 'Not only ___ smart, but she is also kind.', answer: 'is she', hint: 'Not only + inversion: is she' },
        { sentence: 'She is good at cooking, cleaning, and ___ (organize) the house.', answer: 'organizing', hint: 'Sejajarkan dengan cooking dan cleaning → gerund' }
      ],
      quiz: [
        { q: '"She likes reading, writing, and ___."', opts: ['to draw', 'draws', 'drawing', 'drawn'], answer: 2 },
        { q: '"He is tall, handsome, and ___."', opts: ['intelligence', 'intelligent', 'intelligently', 'being intelligent'], answer: 1 },
        { q: '"Not only ___ smart, but she is also kind."', opts: ['she is', 'is she', 'she was', 'was she'], answer: 1 },
        { q: '"The company values hard work, ___, and integrity."', opts: ['being honest', 'honest', 'honesty', 'to be honest'], answer: 2 },
        { q: 'Which sentence has correct parallel structure?', opts: ['She can sing, to dance, and act.', 'He likes hiking, to swim, and cycling.', 'We need to plan, prepare, and execute.', 'They enjoy reading, to write, and drawing.'], answer: 2 }
      ]
    },
    {
      id: 'g014',
      level: 'toefl',
      title: 'Participial Phrases',
      explanation: 'Frasa yang dimulai dengan Present Participle (V-ing) atau Past Participle (V3) yang berfungsi sebagai penjelas singkat untuk subjek kalimat utama. Meringkas dua kalimat menjadi satu yang lebih elegan.',
      formula: 'V-ing phrase (makna aktif) / V3 phrase (makna pasif) / Having + V3 (aksi sebelumnya),\n+ Subject + Verb + ...\nPERATURAN KRITIS: Subjek kalimat utama WAJIB merupakan pelaku logis dari frasa pembuka.',
      tips: 'Cek "siapa yang melakukan" frasa pembuka. Jika bukan subjek kalimat utama → itu Dangling Modifier! Contoh: "Walking down the street, the rain started." → Siapa yang berjalan? Rain? Tidak logis! Perbaiki: "Walking down the street, I felt the rain."',
      usage: 'Penyusunan kalimat deskriptif kompleks dalam tulisan akademis dan TOEFL.',
      mistakes: [
        '❌ Walking down the street, the rain started. (Dangling — hujan tidak bisa berjalan) → ✅ Walking down the street, I felt the rain start.',
        '❌ Finished the test, she went home. → ✅ Having finished the test, she went home. (Tambahkan "having" untuk aksi sebelum)',
        '❌ Placed on the table, I ate the cake. → ✅ Placed on the table, the cake was eaten by me.'
      ],
      examples: [
        'Having studied all night, he fell asleep during the exam. (Setelah belajar semalaman, dia tertidur saat ujian.)',
        'Dressed in black, she stood out in the crowd. (Mengenakan pakaian hitam, dia mencolok di keramaian.)',
        'Knowing the answers, she raised her hand confidently. (Karena mengetahui jawabannya, dia mengacungkan tangan.)',
        'Exhausted from the long journey, the hikers set up camp. (Kelelahan akibat perjalanan panjang, para pendaki mendirikan tenda.)',
        'Written in 1850, the book is still relevant today. (Ditulis pada 1850, buku ini masih relevan hingga kini.)',
        'Not knowing where to go, she called her friend. (Tidak tahu harus pergi ke mana, dia menelepon temannya.)'
      ],
      conversations: [
        { speaker: 'A', text: 'I\'m impressed by your paper. Having read it twice, I can say it\'s outstanding.' },
        { speaker: 'B', text: 'Thank you! Written over three months, it took a lot of effort.' },
        { speaker: 'A', text: 'It shows. Knowing your background in linguistics, I expected it to be good.' },
        { speaker: 'B', text: 'Having studied abroad helped me a lot with the research.' }
      ],
      fillIn: [
        { sentence: '___ the assignment, she went to bed.', answer: 'Having finished', hint: '"setelah menyelesaikan" = Having + V3' },
        { sentence: '___ in China, this product is very popular.', answer: 'Made', hint: 'Pasif participial = V3' },
        { sentence: '___ hard all day, he decided to rest.', answer: 'Having worked', hint: '"setelah bekerja keras" = Having + V3' },
        { sentence: '___ the instructions, she started the experiment.', answer: 'Having read', hint: '"setelah membaca" = Having + V3' }
      ],
      quiz: [
        { q: '"___ the assignment, she went to bed."', opts: ['Finishing', 'Having finished', 'Finished', 'Being finished'], answer: 1 },
        { q: '"___ in China, this product is very popular."', opts: ['Making', 'Made', 'Having made', 'Being making'], answer: 1 },
        { q: 'Which has a dangling modifier?', opts: ['Studying hard, she passed.', 'Having run a mile, she was tired.', 'Walking to school, it rained.', 'Finished with work, he rested.'], answer: 2 },
        { q: '"___ all the evidence, the detective solved the case."', opts: ['Examine', 'Having examined', 'Examined', 'Examines'], answer: 1 },
        { q: '"___ in 1960, the building is still standing today."', opts: ['Building', 'Built', 'Having built', 'Builds'], answer: 1 }
      ]
    },
    {
      id: 'g015',
      level: 'toefl',
      title: 'Noun Clauses',
      explanation: 'Klausa yang bertindak sebagai satu kata benda utuh dalam kalimat. Bisa menjadi subjek, objek, atau pelengkap. Penanda: that, what, how, where, whether, if, who, which.',
      formula: 'S + V + [that/what/how/whether + Subject + Verb] (urutan kata di dalam noun clause = S + V biasa, BUKAN pola tanya)\nSebagai subjek: What he said surprised me.\nSebagai objek: I know where he lives.\nSebagai pelengkap: The truth is that she lied.',
      tips: 'Dalam noun clause, JANGAN gunakan pola tanya! Bukan "I know where IS he" tapi "I know where HE IS". Kata "that" bisa dihapus jika noun clause adalah objek: "I believe (that) she is right." Gunakan "whether" atau "if" untuk pilihan ya/tidak.',
      usage: 'Pernyataan tidak langsung, fakta terbukti, pelaporan analisis ilmiah dalam tulisan akademis.',
      mistakes: [
        '❌ I know where is he. → ✅ I know where he is. (Dalam klausa → S+V biasa, bukan pola tanya)',
        '❌ What did he say surprised me. → ✅ What he said surprised me.',
        '❌ I wonder that she will join. → ✅ I wonder whether she will join. (Ya/tidak → whether/if)'
      ],
      examples: [
        'I believe that she is telling the truth. (Saya percaya bahwa dia jujur.)',
        'What he wrote was highly controversial. (Apa yang dia tulis sangat kontroversial.)',
        'He asked whether they had paid. (Dia bertanya apakah mereka sudah membayar.)',
        'The problem is that no one knows the answer. (Masalahnya adalah tidak ada yang tahu jawabannya.)',
        'How she managed to finish so quickly remains a mystery. (Bagaimana dia bisa menyelesaikannya secepat itu tetap menjadi misteri.)',
        'Scientists do not know what causes the phenomenon. (Ilmuwan tidak tahu apa yang menyebabkan fenomena ini.)'
      ],
      conversations: [
        { speaker: 'A', text: 'Do you know what happened at the meeting?' },
        { speaker: 'B', text: 'I heard that the project was cancelled.' },
        { speaker: 'A', text: 'Really? I wonder whether they will start a new one.' },
        { speaker: 'B', text: 'What the manager decides will affect all of us.' }
      ],
      fillIn: [
        { sentence: 'I don\'t know ___ he lives. (where)', answer: 'where he lives', hint: 'Dalam noun clause: S+V biasa (he lives), bukan pola tanya' },
        { sentence: '___ she said surprised everyone.', answer: 'What', hint: 'Noun clause sebagai subjek dimulai dengan What' },
        { sentence: 'It is essential ___ all students attend.', answer: 'that', hint: 'it is essential that + klausa' },
        { sentence: 'I wonder ___ she will accept the offer.', answer: 'whether', hint: 'Untuk pilihan ya/tidak gunakan whether' }
      ],
      quiz: [
        { q: '"I don\'t know ___ he lives. (where)"', opts: ['where is he', 'where does he lives', 'where he lives', 'where he is living always'], answer: 2 },
        { q: '"___ she said surprised everyone."', opts: ['That', 'What', 'Which', 'Who'], answer: 1 },
        { q: '"It is essential ___ all students attend."', opts: ['if', 'whether', 'that', 'what'], answer: 2 },
        { q: '"Scientists are unsure ___ the phenomenon occurs."', opts: ['that', 'which', 'why', 'what'], answer: 2 },
        { q: 'Which sentence has a correctly structured noun clause?', opts: ['I know where is the bank.', 'She asked what did I want.', 'He told me that he was tired.', 'I wonder that she will come.'], answer: 2 }
      ]
    },
    {
      id: 'g022',
      level: 'toefl',
      title: 'Reduced Relative Clauses',
      explanation: 'Menyederhanakan relative clause dengan membuang relative pronoun (who/which/that) beserta kata bantu "be" untuk menciptakan kalimat yang lebih ringkas dan elegan — ciri khas tulisan akademis tingkat tinggi.',
      formula: 'Aktif (makna sedang): Buang who/which/that + is/are → sisakan V-ing\nPasif (makna kena): Buang who/which/that + is/are → sisakan V3\nContoh: The man who is sleeping → The man sleeping\nContoh: The report which was written → The report written',
      tips: 'Kunci: Jika relative clause aktif → simpan V-ing. Jika pasif → simpan V3. Hati-hati jangan sisakan subjek ganda: "The book written by him IT became a bestseller" ❌ (ada "it" berlebih).',
      usage: 'TOEFL Academic Reading & Writing untuk mengefisiensikan kalimat kompleks.',
      mistakes: [
        '❌ The book written by him it became a bestseller. → ✅ The book written by him became a bestseller. (Hilangkan "it")',
        '❌ The people who working here are friendly. → ✅ The people working here are friendly. (Hilangkan "who")'
      ],
      examples: [
        'The candidate selected by the board accepted the offer. (The candidate who was selected...)',
        'Students scoring above 90% receive prizes. (Students who score...)',
        'The articles published in this journal are quality research. (The articles which are published...)',
        'Anyone wishing to participate must register by Friday. (Anyone who wishes...)',
        'The technology developed in this lab is groundbreaking. (The technology which was developed...)',
        'The woman sitting next to me is my professor. (The woman who is sitting...)'
      ],
      conversations: [
        { speaker: 'Professor', text: 'The paper submitted last week showed great improvement.' },
        { speaker: 'Student', text: 'Thank you. The feedback given by you was very helpful.' },
        { speaker: 'Professor', text: 'Students working on similar topics should collaborate.' },
        { speaker: 'Student', text: 'I agree. The resources collected from the library were invaluable.' }
      ],
      fillIn: [
        { sentence: 'The cars ___ (produce) in this factory are exported. (pasif)', answer: 'produced', hint: 'Pasif reduced = V3' },
        { sentence: 'Anyone ___ (wish) to apply must submit a form. (aktif)', answer: 'wishing', hint: 'Aktif reduced = V-ing' },
        { sentence: 'The student ___ (select) for the scholarship is from Java.', answer: 'selected', hint: 'Pasif: dipilih = selected (V3)' },
        { sentence: 'The results ___ (show) in the table indicate progress.', answer: 'shown', hint: 'Pasif: ditunjukkan = shown (V3)' }
      ],
      quiz: [
        { q: '"The cars ___ (produce) in this factory are exported."', opts: ['producing', 'produced', 'which produced', 'are produced'], answer: 1 },
        { q: '"Anyone ___ (wish) to apply must submit a form."', opts: ['wishing', 'wished', 'who wishing', 'wishes'], answer: 0 },
        { q: 'Identify the grammatically correct reduced sentence:', opts: ['The girl selected for the team she is my cousin.', 'The girl selected for the team is my cousin.', 'The girl who selected for the team is my cousin.', 'The girl selecting for the team is my cousin.'], answer: 1 },
        { q: '"The scientist ___ (award) the Nobel Prize gave a speech."', opts: ['awarding', 'awarded', 'who awarding', 'award'], answer: 1 },
        { q: '"The technology ___ (develop) here is world-class."', opts: ['developing', 'developed', 'which developing', 'develops'], answer: 1 }
      ]
    },
    {
      id: 'g023',
      level: 'toefl',
      title: 'Advanced Subject-Verb Agreement',
      explanation: 'Aturan penyesuaian antara subjek dan kata kerja pada struktur kompleks yang sering mengecoh. Kata-kata yang disisipkan di antara subjek dan kata kerja tidak boleh mempengaruhi bentuk kata kerja.',
      formula: 'Subject + (together with / as well as / along with / in addition to / accompanied by) + Verb (Verb mengikuti Subject PERTAMA)\nEither/Neither: Either A or B → Verb mengikuti B. Neither A nor B → Verb mengikuti B.\nExpression of quantity: All/Most/Some/None of the + Noun → Verb mengikuti Noun setelah "of"',
      summaryTable: `<table><tr><th>Struktur</th><th>Aturan Verb</th><th>Contoh</th></tr>
<tr><td>S, along with X,</td><td>Mengikuti S (pertama)</td><td>The manager, along with his team, <b>is</b> ready.</td></tr>
<tr><td>Either A or B</td><td>Mengikuti B</td><td>Either the boys or the girl <b>is</b> here.</td></tr>
<tr><td>Neither A nor B</td><td>Mengikuti B</td><td>Neither he nor they <b>are</b> coming.</td></tr>
<tr><td>Most of the + N</td><td>Mengikuti N</td><td>Most of the water <b>is</b> gone.</td></tr>
<tr><td>Most of the + N (pl)</td><td>Mengikuti N</td><td>Most of the students <b>are</b> ready.</td></tr></table>`,
      tips: 'Strategi: Abaikan semua kata yang ada di dalam koma atau frasa sisipan. Fokus hanya pada subjek asli dan kata kerja. "The box of chocolates" → subjeknya "box" (tunggal) → is, bukan are.',
      usage: 'Memastikan kecocokan subjek-predikat dalam kalimat beranak-pinak di TOEFL.',
      mistakes: [
        '❌ The box of chocolates are empty. → ✅ The box of chocolates is empty. (Subjek = box, tunggal)',
        '❌ Either the teachers or the director are here. → ✅ ... the director is here. (Verb ikut "director")',
        '❌ Most of the oil were spilled. → ✅ Most of the oil was spilled. (oil = uncountable, tunggal)'
      ],
      examples: [
        'The manager, along with his assistants, is planning the launch. (Manager = tunggal.)',
        'Some of the apples are rotten. (Apples = jamak.)',
        'One of the main reasons is poor planning. (One = tunggal.)',
        'Neither the teacher nor the students know the answer. (Verb ikut "students".)',
        'The data collected from the experiments is significant. (Data = tunggal dalam konteks akademis.)',
        'Each of the participants was given a certificate. (Each = tunggal.)'
      ],
      conversations: [
        { speaker: 'A', text: 'The committee, along with the chairman, is ready to vote.' },
        { speaker: 'B', text: 'Good. Either the proposal or the amendments are acceptable.' },
        { speaker: 'A', text: 'Actually, either the proposal or the amendments ARE — the verb follows "amendments".' },
        { speaker: 'B', text: 'Correct! And neither the budget nor the resources are sufficient anyway.' }
      ],
      fillIn: [
        { sentence: 'One of the students ___ (be) absent today.', answer: 'is', hint: 'One = tunggal → is' },
        { sentence: 'The senator, accompanied by his aides, ___ (arrive) shortly.', answer: 'arrives', hint: 'Abaikan sisipan, fokus ke senator = tunggal' },
        { sentence: 'Neither the teacher nor the students ___ (know) the answer.', answer: 'know', hint: 'Neither...nor → verb ikut noun terdekat (students = jamak)' },
        { sentence: 'Most of the oil ___ (spill) onto the floor.', answer: 'was spilled', hint: 'oil = uncountable = tunggal → was' }
      ],
      quiz: [
        { q: '"One of the students ___ (be) absent today."', opts: ['are', 'is', 'were', 'being'], answer: 1 },
        { q: '"The senator, accompanied by his aides, ___ (arrive) shortly."', opts: ['arrive', 'arrives', 'are arriving', 'have arrived'], answer: 1 },
        { q: '"Neither the teacher nor the students ___ (know) the answer."', opts: ['knows', 'know', 'is knowing', 'has known'], answer: 1 },
        { q: '"Most of the water ___ already evaporated."', opts: ['have', 'has', 'are', 'were'], answer: 1 },
        { q: '"The committee, along with its advisors, ___ reached a decision."', opts: ['have', 'has', 'are', 'were'], answer: 1 }
      ]
    },
    {
      id: 'g024',
      level: 'toefl',
      title: 'Inverted Conditionals (Advanced)',
      explanation: 'Membuat kalimat pengandaian formal tanpa menggunakan kata hubung "if", melainkan dengan memindahkan auxiliary verb ke depan subjek. Bentuk ini sangat umum dalam tulisan akademis dan literatur formal.',
      formula: 'Tipe 1 → Should: Should + Subject + V1 (Should you need help = If you should need help)\nTipe 2 → Were: Were + Subject + to-V1 (Were I to go = If I went / Were I rich = If I were rich)\nTipe 3 → Had: Had + Subject + V3 (Had they arrived = If they had arrived)',
      summaryTable: `<table><tr><th>Tipe</th><th>Kondisional Biasa</th><th>Inverted Conditional</th></tr>
<tr><td>1 (Should)</td><td>If you need help, call me.</td><td>Should you need help, call me.</td></tr>
<tr><td>2 (Were)</td><td>If I were you, I would resign.</td><td>Were I you, I would resign.</td></tr>
<tr><td>3 (Had)</td><td>If she had known, she would have told us.</td><td>Had she known, she would have told us.</td></tr></table>`,
      tips: 'Saat menginversi, kata "if" WAJIB dihapus. Jangan tulis "If had I known" — itu salah ganda (ada if + inversion sekaligus). Pilih salah satu: "If I had known" ATAU "Had I known".',
      usage: 'Penulisan karya ilmiah formal, esai TOEFL, dan soal-soal struktur TOEFL.',
      mistakes: [
        '❌ Had I went to the party, I would have met her. → ✅ Had I gone to the party... (went = V2, wajib V3)',
        '❌ If had I known the truth. → ✅ Had I known the truth. (Jika diinversi, kata "if" wajib dihapus)'
      ],
      examples: [
        'Should you need help, please call me. (Jika sekiranya Anda butuh bantuan, silakan hubungi saya.)',
        'Were I in your shoes, I would resign. (Seandainya saya jadi kamu, saya akan mengundurkan diri.)',
        'Had she studied, she would have passed. (Seandainya dia belajar, dia pasti lulus.)',
        'Should any questions arise, feel free to contact us. (Jika ada pertanyaan, jangan ragu menghubungi kami.)',
        'Were the data to prove accurate, our hypothesis would be confirmed. (Seandainya data itu terbukti akurat...)',
        'Had the experiment been conducted properly, we would have gotten better results. (Andaikan eksperimen dilakukan dengan benar...)'
      ],
      conversations: [
        { speaker: 'Lawyer', text: 'Had you read the contract carefully, you would have noticed the clause.' },
        { speaker: 'Client', text: 'I know. Were I to do it again, I\'d hire a consultant.' },
        { speaker: 'Lawyer', text: 'Should you face similar situations in the future, always seek legal advice first.' },
        { speaker: 'Client', text: 'Lesson learned. Had I known this would happen, I never would have signed.' }
      ],
      fillIn: [
        { sentence: '___ he studied harder, he would have passed the test. (Type 3)', answer: 'Had', hint: 'Type 3 inversion dimulai dengan Had' },
        { sentence: '___ you have any questions, feel free to ask. (Type 1)', answer: 'Should', hint: 'Type 1 inversion dimulai dengan Should' },
        { sentence: '___ I to offer you the job, would you accept it? (Type 2)', answer: 'Were', hint: 'Type 2 inversion dimulai dengan Were' },
        { sentence: '___ the results been different, the conclusion would have changed. (Type 3)', answer: 'Had', hint: 'Type 3 inversion = Had + subjek + V3' }
      ],
      quiz: [
        { q: '"___ he studied harder, he would have passed the test." (Type 3)', opts: ['If he had', 'Had he', 'Should he', 'Were he'], answer: 1 },
        { q: '"___ you have any questions, feel free to ask." (Type 1)', opts: ['Should', 'Had', 'Were', 'If did'], answer: 0 },
        { q: '"___ I to offer you the job, would you accept it?" (Type 2)', opts: ['Had', 'Should', 'Were', 'Did'], answer: 2 },
        { q: '"___ the project been funded, we would have succeeded." (Type 3)', opts: ['Should', 'Were', 'Had', 'Did'], answer: 2 },
        { q: '"___ you encounter any problems, please report immediately." (Type 1)', opts: ['Were', 'Had', 'Should', 'Must'], answer: 2 }
      ]
    },
    {
      id: 'g029',
      level: 'toefl',
      title: 'Dangling Modifiers',
      explanation: 'Dangling modifier adalah frasa penjelas pembuka yang "menggantung" karena secara logis tidak menerangkan subjek kalimat utama yang ada setelah koma. Ini menyebabkan kalimat menjadi konyol atau membingungkan secara makna.',
      formula: 'Frasa Pembuka (menjelaskan A), [Subjek Utama] + V... \nKesalahan: Frasa Pembuka (menjelaskan A), [Subjek B bukan A] + V...\nPerbaikan: Pastikan Subjek setelah koma adalah pelaku logis dari frasa pembuka.',
      tips: 'Cara cek: Tanyakan "Siapa yang melakukan aksi dalam frasa pembuka?" Jawabannya HARUS menjadi subjek kalimat utama. Jika bukan → dangling modifier! Perbaiki dengan mengubah subjek kalimat utama atau merevisi frasa pembuka.',
      usage: 'Mendeteksi dan memperbaiki kerancuan makna di soal TOEFL Structure dan Error Identification.',
      mistakes: [
        '❌ Having finished the report, the computer was turned off. (Komputer tidak bisa membuat laporan) → ✅ Having finished the report, John turned off the computer.',
        '❌ While driving home, a dog crossed the road. (Anjing tidak sedang menyetir) → ✅ While driving home, I saw a dog cross the road.'
      ],
      examples: [
        'Looking out the window, she saw a shooting star. (Pelakunya "she", kalimat benar.)',
        'Built of solid oak, the table was extremely heavy. (Meja terbuat dari kayu ek, benar.)',
        'Having read the book, the student wrote a summary. (Siswa yang membaca buku, benar.)',
        'Exhausted from the race, the runner collapsed at the finish line. (Pelari yang kelelahan, benar.)',
        'Growing up in a small town, I learned the value of community. (Saya yang tumbuh di kota kecil, benar.)',
        'Inspired by the speech, the crowd erupted in applause. (Penonton yang terinspirasi, benar.)'
      ],
      conversations: [
        { speaker: 'Editor', text: 'I found a dangling modifier in paragraph three.' },
        { speaker: 'Writer', text: 'Which one?' },
        { speaker: 'Editor', text: '"Walking to class, the bell rang." — The bell wasn\'t walking to class!' },
        { speaker: 'Writer', text: 'Oh! I\'ll fix it: "Walking to class, I heard the bell ring."' }
      ],
      fillIn: [
        { sentence: '"Walking in the park, ___ found a coin." (cari subjek logis)', answer: 'I', hint: 'Siapa yang berjalan di taman? Orang (I), bukan koin' },
        { sentence: '"Having finished the exam, ___ left the room." (logis)', answer: 'the students', hint: 'Siswa yang mengerjakan ujian, lalu meninggalkan ruangan' },
        { sentence: '"Feeling sick, ___ stayed home." (logis)', answer: 'she', hint: 'Siapa yang merasa sakit? Orang (she/he/I dll.)' }
      ],
      quiz: [
        { q: '"Walking in the park, ___.\" (cari subjek logis)', opts: ['a coin was found by me', 'I found a coin', 'the sky began to rain', 'my hat blew away'], answer: 1 },
        { q: '"Having finished the exam, ___.\"', opts: ['the papers were collected', 'the classroom was quiet', 'the students left the room', 'the bell rang'], answer: 2 },
        { q: 'Which sentence contains a dangling modifier?', opts: ['Covered in mud, the dog looked happy.', 'Covered in mud, I washed the dog.', 'To pass the test, studying hard is required.', 'To pass the test, you must study hard.'], answer: 2 },
        { q: 'Which sentence is CORRECT (no dangling modifier)?', opts: ['Driving to work, the rain started.', 'Excited about the news, the party began.', 'Having studied all night, she aced the exam.', 'Running late, the meeting was cancelled.'], answer: 2 },
        { q: '"Printed in 1990, ___ is a rare find." (logis)', opts: ['reading it is', 'the book', 'I collected', 'the library'], answer: 1 }
      ]
    },
    {
      id: 'g030',
      level: 'toefl',
      title: 'Causative Verbs (Have, Get, Make, Let)',
      explanation: 'Kata kerja yang digunakan ketika seseorang menyuruh, meminta, memaksa, atau membiarkan orang lain melakukan pekerjaan untuknya. Sering disebut "menyebabkan/mengakibatkan seseorang melakukan sesuatu".',
      formula: 'MAKE/LET/HAVE + Agen + V1 murni (aktif)\nGET + Agen + to-V1 (aktif)\nHAVE/GET + Objek Benda + V3 (pasif — benda yang dikenai aksi)',
      summaryTable: `<table><tr><th>Causative</th><th>Makna</th><th>Rumus Aktif</th><th>Contoh</th></tr>
<tr><td><b>make</b></td><td>Memaksa</td><td>make + Agen + V1</td><td>She made him apologize.</td></tr>
<tr><td><b>let</b></td><td>Membiarkan/Mengizinkan</td><td>let + Agen + V1</td><td>She lets her child play.</td></tr>
<tr><td><b>have</b></td><td>Menyuruh (resmi)</td><td>have + Agen + V1</td><td>I had the plumber fix it.</td></tr>
<tr><td><b>get</b></td><td>Membujuk/Mengusahakan</td><td>get + Agen + to-V1</td><td>I got him to come.</td></tr>
<tr><td colspan="4" style="text-align:center"><b>Pasif (benda): have/get + Objek Benda + V3</b> → I had my car repaired. / I got my hair cut.</td></tr></table>`,
      tips: 'Ingat perbedaan: MAKE/LET/HAVE + agen + V1 (tanpa to). GET + agen + TO + V1. Untuk benda yang dikenai aksi (pasif): have/get + benda + V3. Contoh: "I got my nails done" = kuku-ku dikerjakan (oleh nail artist).',
      usage: 'Menyatakan aksi pendelegasian tugas atau permintaan kepada orang lain.',
      mistakes: [
        '❌ I will have my assistant to copy the files. → ✅ I will have my assistant copy the files. (have aktif: V1 tanpa to)',
        '❌ She got him clean the kitchen. → ✅ She got him to clean the kitchen. (get aktif wajib to-V1)',
        '❌ I had my hair cutted. → ✅ I had my hair cut. (cut tidak beraturan: V1=V2=V3=cut)'
      ],
      examples: [
        'I had the mechanic repair my car. (Aktif — Saya menyuruh mekanik memperbaiki mobil saya.)',
        'I got my sister to clean the room. (Aktif — Saya membujuk adik saya membersihkan kamar.)',
        'I had my car repaired. (Pasif — Mobil saya diperbaiki oleh orang lain.)',
        'She lets her children play outside. (Dia membiarkan anak-anaknya bermain di luar.)',
        'The teacher made the students rewrite the essay. (Guru memaksa siswa menulis ulang esai.)',
        'I need to get my passport renewed before the trip. (Saya perlu memperpanjang paspor sebelum perjalanan.)'
      ],
      conversations: [
        { speaker: 'A', text: 'My car is making a strange noise.' },
        { speaker: 'B', text: 'You should have a mechanic check it.' },
        { speaker: 'A', text: 'Yeah, I already got my brother to look at it, but he couldn\'t fix it.' },
        { speaker: 'B', text: 'Then have a professional fix it. Don\'t let the problem get worse!' },
        { speaker: 'A', text: 'You\'re right. I\'ll have it repaired this weekend.' }
      ],
      fillIn: [
        { sentence: 'I had my house ___ (paint) last week. (pasif)', answer: 'painted', hint: 'have + benda + V3 (pasif)' },
        { sentence: 'She got the plumber ___ (fix) the sink. (aktif get)', answer: 'to fix', hint: 'get + agen + to-V1' },
        { sentence: 'My boss made me ___ (work) overtime today. (aktif make)', answer: 'work', hint: 'make + agen + V1 tanpa to' },
        { sentence: 'She let her children ___ (stay) up late. (aktif let)', answer: 'stay', hint: 'let + agen + V1 tanpa to' }
      ],
      quiz: [
        { q: '"I had my house ___ (paint) last week." (pasif)', opts: ['paint', 'to paint', 'painted', 'painting'], answer: 2 },
        { q: '"She got the plumber ___ (fix) the sink." (aktif get)', opts: ['fix', 'to fix', 'fixed', 'fixing'], answer: 1 },
        { q: '"My boss made me ___ (work) overtime today." (aktif make)', opts: ['work', 'to work', 'worked', 'working'], answer: 0 },
        { q: '"She ___ her children stay up late." (membiarkan)', opts: ['made', 'got', 'let', 'had'], answer: 2 },
        { q: '"I need to get my car ___." (pasif — dikurangi beratnya)', opts: ['service', 'serviced', 'to service', 'servicing'], answer: 1 }
      ]
    }
  ];
}
function getBuiltinReading() {
  return [
    // ── BEGINNER (7 TEKS) ──
    {
      id: 'r001',
      level: 'beginner',
      title: 'My Daily Routine',
      category: 'Descriptive',
      content: `My name is <span class="highlight" data-word="Maya" data-meaning="Nama orang">Maya</span>. I am a student. I <span class="highlight" data-word="wake up" data-meaning="bangun tidur">wake up</span> at 6 o'clock every morning. First, I wash my face and <span class="highlight" data-word="brush" data-meaning="menyikat">brush</span> my teeth. Then, I eat <span class="highlight" data-word="breakfast" data-meaning="sarapan">breakfast</span> with my family.

After breakfast, I go to school. I <span class="highlight" data-word="study" data-meaning="belajar">study</span> many <span class="highlight" data-word="subjects" data-meaning="mata pelajaran">subjects</span> like Math, Science, and English. I like English very much.

At noon, I eat <span class="highlight" data-word="lunch" data-meaning="makan siang">lunch</span>. In the afternoon, I play with my friends. In the evening, I do my homework. I go to bed at 9 o'clock.`,
      questions: [
        {
          q: 'What time does Maya wake up?',
          opts: ['5 o\'clock', '6 o\'clock', '7 o\'clock', '8 o\'clock'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What does Maya do after breakfast?',
          opts: ['She plays with friends', 'She does homework', 'She goes to school', 'She watches TV'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'Which subject does Maya like?',
          opts: ['Math', 'Science', 'English', 'History'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What time does Maya go to bed?',
          opts: ['8 o\'clock', '9 o\'clock', '10 o\'clock', '7 o\'clock'],
          answer: 1,
          type: 'detail'
        }
      ]
    },
    {
      id: 'r002',
      level: 'beginner',
      title: 'My Family',
      category: 'Descriptive',
      content: `I have a small but <span class="highlight" data-word="happy" data-meaning="bahagia">happy</span> family. There are four people in my family: my father, my mother, my sister, and me.

My father is a <span class="highlight" data-word="doctor" data-meaning="dokter">doctor</span>. He works at a <span class="highlight" data-word="hospital" data-meaning="rumah sakit">hospital</span>. He is tall and <span class="highlight" data-word="kind" data-meaning="baik hati">kind</span>. My mother is a <span class="highlight" data-word="teacher" data-meaning="guru">teacher</span>. She teaches <span class="highlight" data-word="Mathematics" data-meaning="Matematika">Mathematics</span> at a school. She is very <span class="highlight" data-word="patient" data-meaning="sabar">patient</span>.

My sister's name is Lisa. She is 10 years old. She likes to draw and paint. I love my family very much.`,
      questions: [
        {
          q: 'How many people are in the writer\'s family?',
          opts: ['Three', 'Four', 'Five', 'Six'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What is the father\'s job?',
          opts: ['Teacher', 'Engineer', 'Doctor', 'Lawyer'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What subject does the mother teach?',
          opts: ['English', 'Science', 'History', 'Mathematics'],
          answer: 3,
          type: 'detail'
        },
        {
          q: 'What does Lisa like to do?',
          opts: ['Sing and dance', 'Read books', 'Draw and paint', 'Play football'],
          answer: 2,
          type: 'detail'
        }
      ]
    },
    {
      id: 'r003',
      level: 'beginner',
      title: 'The Zoo',
      category: 'Narrative',
      content: `Last Sunday, my family visited the zoo. We were very <span class="highlight" data-word="excited" data-meaning="bersemangat">excited</span>. The zoo had many <span class="highlight" data-word="animals" data-meaning="hewan-hewan">animals</span>.

We saw <span class="highlight" data-word="elephants" data-meaning="gajah-gajah">elephants</span>, <span class="highlight" data-word="lions" data-meaning="singa-singa">lions</span>, monkeys, and many colorful birds. The monkeys were very <span class="highlight" data-word="funny" data-meaning="lucu">funny</span>. They jumped and played all day.

I also saw a <span class="highlight" data-word="giraffe" data-meaning="jerapah">giraffe</span>. It had a very long <span class="highlight" data-word="neck" data-meaning="leher">neck</span>. My favorite animal was the <span class="highlight" data-word="peacock" data-meaning="merak">peacock</span>. Its feathers were so beautiful!

We went home in the evening. It was a wonderful day.`,
      questions: [
        {
          q: 'When did the family visit the zoo?',
          opts: ['Saturday', 'Sunday', 'Monday', 'Friday'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'Which animal was described as "funny"?',
          opts: ['Elephants', 'Lions', 'Monkeys', 'Giraffes'],
          answer: 2,
          type: 'vocabulary'
        },
        {
          q: 'What was the writer\'s favorite animal?',
          opts: ['Elephant', 'Giraffe', 'Lion', 'Peacock'],
          answer: 3,
          type: 'detail'
        },
        {
          q: 'The word "excited" in the text means...',
          opts: ['Tired', 'Sad', 'Enthusiastic', 'Angry'],
          answer: 2,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r008',
      level: 'beginner',
      title: 'The Lost Puppy',
      category: 'Narrative',
      content: `One sunny afternoon, a little boy named Tommy found a <span class="highlight" data-word="puppy" data-meaning="anak anjing">puppy</span> in the park. The puppy was small, brown, and very <span class="highlight" data-word="scared" data-meaning="takut">scared</span>. It was crying because it was <span class="highlight" data-word="lost" data-meaning="tersesat">lost</span>.

Tommy decided to help the puppy find its home. He looked at the collar, but there was no name. Tommy carried the puppy home and showed it to his mother. They gave the puppy some warm milk and food.

Soon, the puppy stopped crying and started to <span class="highlight" data-word="wag" data-meaning="mengibaskan">wag</span> its tail. The next day, they put up posters in the neighborhood. Thankfully, a little girl came to their house and claimed her puppy named Barnaby. She was very happy and thanked Tommy.`,
      questions: [
        {
          q: 'Where did Tommy find the puppy?',
          opts: ['In the street', 'In the park', 'In his backyard', 'At the school'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'Why was the puppy crying?',
          opts: ['It was hungry', 'It was lost and scared', 'It was cold', 'It wanted to play'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What food or drink did Tommy give the puppy?',
          opts: ['Warm milk and food', 'Water and meat', 'A piece of bread', 'Fruits'],
          answer: 0,
          type: 'detail'
        },
        {
          q: 'The word "wag" in the text refers to the movement of which body part?',
          opts: ['Head', 'Ears', 'Tail', 'Legs'],
          answer: 2,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r009',
      level: 'beginner',
      title: 'The Magical Forest',
      category: 'Fantasy',
      content: `In a faraway land, there was a forest where the trees could <span class="highlight" data-word="whisper" data-meaning="berbisik">whisper</span> and the flowers could glow in the dark. A curious girl named Lily wanted to <span class="highlight" data-word="explore" data-meaning="menjelajahi">explore</span> this forest.

One night, she walked into the woods with a small <span class="highlight" data-word="lantern" data-meaning="lentera">lantern</span>. Suddenly, a tiny <span class="highlight" data-word="fairy" data-meaning="peri">fairy</span> named Pip appeared. Pip guided Lily to a giant, ancient tree that stood in the middle of the forest. The tree had a hollow trunk containing a box of glowing seeds.

Pip explained that planting these seeds would bring <span class="highlight" data-word="peace" data-meaning="kedamaian">peace</span> and joy to the village. Lily took a seed, planted it at the edge of the forest, and went home safely.`,
      questions: [
        {
          q: 'What is special about the flowers in the forest?',
          opts: ['They can sing', 'They glow in the dark', 'They walk', 'They change colors'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What did Lily carry to light her path?',
          opts: ['A flashlight', 'A candle', 'A lantern', 'A torch'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'Who guided Lily through the magical forest?',
          opts: ['A giant', 'A talking wolf', 'A fairy named Pip', 'A golden bird'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'The word "whisper" means...',
          opts: ['To shout loudly', 'To speak softly', 'To run fast', 'To sleep'],
          answer: 1,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r010',
      level: 'beginner',
      title: 'My First Cooking Class',
      category: 'Daily Life',
      content: `Yesterday, my sister and I joined our first cooking class. The <span class="highlight" data-word="chef" data-meaning="koki profesional">chef</span> taught us how to bake a chocolate cake.

First, we mixed flour, sugar, and cocoa powder in a bowl. Then, we added eggs and butter. Mixing the <span class="highlight" data-word="ingredients" data-meaning="bahan-bahan makanan">ingredients</span> was the hardest part because my arms got tired. Finally, we poured the batter into a pan and placed it in the <span class="highlight" data-word="oven" data-meaning="oven/pemanggang">oven</span>.

While the cake was baking, the kitchen smelled amazing. When it came out, we decorated the cake with fresh strawberries. It was <span class="highlight" data-word="delicious" data-meaning="lezat/enak">delicious</span>!`,
      questions: [
        {
          q: 'Who taught the cooking class?',
          opts: ['The mother', 'The sister', 'A professional chef', 'A baker'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What cake did they make?',
          opts: ['Vanilla cake', 'Strawberry cake', 'Chocolate cake', 'Cheese cake'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What was the hardest part of the process?',
          opts: ['Baking the cake', 'Mixing the ingredients', 'Decorating the cake', 'Eating the cake'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'The word "delicious" is closest in meaning to...',
          opts: ['Very tasty', 'Very bad', 'Very large', 'Very sweet'],
          answer: 0,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r011',
      level: 'beginner',
      title: 'A Day at the Beach',
      category: 'Daily Life',
      content: `Last weekend, we went to the beach. The weather was hot and sunny. The sand felt warm under our feet. My brother and I built a large <span class="highlight" data-word="sandcastle" data-meaning="istana pasir">sandcastle</span> with towers. We used <span class="highlight" data-word="seashells" data-meaning="kerang laut">seashells</span> to decorate it.

Later, we went <span class="highlight" data-word="swimming" data-meaning="berenang">swimming</span> in the ocean. The waves were big but fun. In the afternoon, my parents set up a picnic under a large umbrella. We ate sandwiches and drank cool orange juice.

We watched the sunset in the evening. The sky turned beautiful shades of orange and pink. It was a perfect day.`,
      questions: [
        {
          q: 'How was the weather at the beach?',
          opts: ['Cloudy and cold', 'Hot and sunny', 'Rainy', 'Windy'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What did they use to decorate the sandcastle?',
          opts: ['Stones', 'Seaweed', 'Seashells', 'Flowers'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'Where did they sit for the picnic?',
          opts: ['In a cafe', 'Under a large umbrella', 'In their car', 'On a boat'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'The word "swimming" describes an action in which environment?',
          opts: ['Land', 'Air', 'Water', 'Forest'],
          answer: 2,
          type: 'vocabulary'
        }
      ]
    },

    // ── ENGLISH / INTERMEDIATE (7 TEKS) ──
    {
      id: 'r004',
      level: 'english',
      title: 'The Power of Social Media',
      category: 'Expository',
      content: `Social media has <span class="highlight" data-word="transformed" data-meaning="mengubah secara mendasar">transformed</span> the way people communicate and share information. Platforms like Instagram, Twitter, and Facebook have become <span class="highlight" data-word="integral" data-meaning="sangat penting/terpadu">integral</span> parts of daily life for billions of people worldwide.

On the positive side, social media <span class="highlight" data-word="facilitates" data-meaning="memudahkan/memfasilitasi">facilitates</span> connections between people across distances. It enables individuals to share ideas, <span class="highlight" data-word="advocate" data-meaning="mendukung/memperjuangkan">advocate</span> for causes, and access information quickly. Businesses use it to reach customers and build brand <span class="highlight" data-word="awareness" data-meaning="kesadaran">awareness</span>.

However, social media also has significant <span class="highlight" data-word="drawbacks" data-meaning="kelemahan/kekurangan">drawbacks</span>. The spread of <span class="highlight" data-word="misinformation" data-meaning="informasi yang salah">misinformation</span> is a serious concern. Excessive use has been linked to mental health issues, particularly among young people. Privacy concerns are also <span class="highlight" data-word="prevalent" data-meaning="umum/meluas">prevalent</span>.

Ultimately, how social media affects individuals depends largely on how it is used. <span class="highlight" data-word="Moderation" data-meaning="kesederhanaan/penggunaan yang tidak berlebihan">Moderation</span> and critical thinking are essential skills in the digital age.`,
      questions: [
        {
          q: 'What is the main topic of this passage?',
          opts: ['The history of the internet', 'The effects of social media', 'How to use Instagram', 'Privacy laws online'],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'According to the passage, what is one POSITIVE effect of social media?',
          opts: ['Misinformation spreads', 'Mental health issues', 'Connecting people across distances', 'Privacy concerns'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'The word "drawbacks" is closest in meaning to...',
          opts: ['Benefits', 'Advantages', 'Disadvantages', 'Features'],
          answer: 2,
          type: 'vocabulary'
        },
        {
          q: 'What does the author suggest as essential skills?',
          opts: ['Programming and coding', 'Moderation and critical thinking', 'Reading and writing', 'Leadership and teamwork'],
          answer: 1,
          type: 'inference'
        },
        {
          q: 'Based on the passage, social media\'s effect on individuals is...',
          opts: ['Always positive', 'Always negative', 'Mostly neutral', 'Dependent on how it\'s used'],
          answer: 3,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r005',
      level: 'english',
      title: 'Climate Change and Its Impacts',
      category: 'Expository',
      content: `Climate change refers to long-term shifts in <span class="highlight" data-word="temperatures" data-meaning="suhu-suhu">temperatures</span> and weather patterns. While some changes occur naturally, scientific <span class="highlight" data-word="consensus" data-meaning="kesepakatan/konsensus">consensus</span> indicates that human <span class="highlight" data-word="activities" data-meaning="kegiatan-kegiatan">activities</span> have been the primary <span class="highlight" data-word="driver" data-meaning="penyebab utama">driver</span> since the 20th century.

The burning of <span class="highlight" data-word="fossil fuels" data-meaning="bahan bakar fosil">fossil fuels</span> such as coal, oil, and gas releases <span class="highlight" data-word="greenhouse gases" data-meaning="gas rumah kaca">greenhouse gases</span> into the atmosphere. These gases trap heat, causing the Earth's <span class="highlight" data-word="average" data-meaning="rata-rata">average</span> temperature to rise — a phenomenon known as global warming.

The consequences are <span class="highlight" data-word="profound" data-meaning="sangat mendalam/serius">profound</span>. Rising sea levels <span class="highlight" data-word="threaten" data-meaning="mengancam">threaten</span> coastal communities. Extreme weather events are becoming more frequent and severe. Ecosystems are <span class="highlight" data-word="disrupted" data-meaning="terganggu">disrupted</span>, threatening biodiversity.

Addressing climate change requires <span class="highlight" data-word="collective" data-meaning="bersama-sama/kolektif">collective</span> action — from governments, businesses, and individuals alike.`,
      questions: [
        {
          q: 'According to the passage, what is the PRIMARY driver of climate change in the 20th century?',
          opts: ['Natural disasters', 'Ocean currents', 'Human activities', 'Solar radiation'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'The word "consensus" most closely means...',
          opts: ['Debate', 'General agreement', 'Research', 'Hypothesis'],
          answer: 1,
          type: 'vocabulary'
        },
        {
          q: 'What do greenhouse gases do?',
          opts: ['Cool the Earth', 'Trap heat in the atmosphere', 'Cause rain', 'Reduce pollution'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What can be INFERRED about the author\'s view on climate action?',
          opts: ['It is not necessary', 'Only governments should act', 'It should involve all parties', 'It is too late to do anything'],
          answer: 2,
          type: 'inference'
        },
        {
          q: 'The word "profound" as used in the passage means...',
          opts: ['Minor', 'Temporary', 'Deep/Serious', 'Unexpected'],
          answer: 2,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r012',
      level: 'english',
      title: 'The Secret of Blackwood Manor',
      category: 'Horror',
      content: `Blackwood Manor had stood empty for over a century, <span class="highlight" data-word="shrouded" data-meaning="diselimuti">shrouded</span> in local legend and mystery. The townspeople claimed the house was haunted by its original owner, Lord Blackwood, who vanished mysteriously one winter night.

A group of adventurous college students decided to investigate the mansion. Armed with flashlights and cameras, they crossed the creaky threshold. As they explored the dusty corridors, they noticed strange portraits whose eyes seemed to follow their movements.

In the library, they discovered a hidden passage behind a bookshelf. The passage led to a damp basement containing an old trunk. Inside the trunk, they found Lord Blackwood's journal, which revealed that he had not vanished, but had spent his final years in hiding to escape a political conspiracy. Suddenly, the basement door <span class="highlight" data-word="slammed" data-meaning="terbanting tutup">slammed</span> shut, trapping them in darkness.`,
      questions: [
        {
          q: 'Who was Lord Blackwood?',
          opts: ['A legendary traveler', 'The original owner of Blackwood Manor', 'A historical writer', 'A famous builder'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'Why did the students enter the mansion?',
          opts: ['To buy it', 'To clean it up', 'To investigate its mystery', 'To hide from the cold'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'Where did the hidden library passage lead?',
          opts: ['To the attic', 'To the backyard', 'To a damp basement', 'To Lord Blackwood\'s bedroom'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'According to the journal, why did Lord Blackwood hide?',
          opts: ['He was afraid of ghosts', 'To escape a political conspiracy', 'He wanted to paint', 'He lost his money'],
          answer: 1,
          type: 'inference'
        },
        {
          q: 'The word "shrouded" in the text is closest in meaning to...',
          opts: ['Revealed', 'Built', 'Covered / Hidden', 'Destroyed'],
          answer: 2,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r013',
      level: 'english',
      title: 'The Artificial Intelligence Revolution',
      category: 'Sci-Fi',
      content: `Artificial intelligence (AI) is no longer a concept confined to science fiction; it is rapidly shaping our modern world. From autonomous vehicles navigating busy streets to algorithms predicting medical outcomes, AI has entered various industries.

The primary technology behind this revolution is machine learning, where computers analyze vast datasets to identify patterns and make decisions without explicit programming. Proponents argue that AI will automate mundane tasks, increase productivity, and solve complex global challenges.

However, critics raise concerns regarding job displacement, algorithmic bias, and privacy issues. Ensuring that AI development remains ethical and beneficial to humanity is a critical challenge for lawmakers and computer scientists alike.`,
      questions: [
        {
          q: 'What is the primary technology driving the AI revolution?',
          opts: ['Internet of Things', 'Machine learning', 'Quantum optics', 'Block chain'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'According to proponents, what is one benefit of AI?',
          opts: ['Algorithmic bias', 'Job displacement', 'Automating mundane tasks', 'Privacy concerns'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'Which concern is raised by critics of AI?',
          opts: ['Increased memory speed', 'Job displacement', 'Better database access', 'Improved graphics'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'How does machine learning operate?',
          opts: ['By manual coding lines', 'By analyzing vast datasets to find patterns', 'By deleting old files', 'By relying on hardware speed alone'],
          answer: 1,
          type: 'inference'
        },
        {
          q: 'The word "mundane" in the text most nearly means...',
          opts: ['Exciting', 'Boring/Ordinary', 'Scientific', 'Dangerous'],
          answer: 1,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r014',
      level: 'english',
      title: 'The Legend of the Golden Dragon',
      category: 'Fantasy',
      content: `High in the misty peaks of the Whispering Mountains, the Golden Dragon was said to guard the Sunstone, a legendary artifact capable of bringing eternal spring to the valley. For decades, the valley had suffered from harsh, endless winters.

A young warrior named Kael volunteered to climb the peak and retrieve the stone. The journey was perilous, filled with freezing winds and slippery cliffs. When Kael finally reached the summit cave, he confronted the massive dragon.

Instead of attacking, the dragon spoke in a voice like rolling thunder, explaining that the Sunstone was not stolen, but hidden to protect it from greedy kings. To prove his pure intentions, Kael offered his sword as a pledge of peace. Impressed by the warrior's selflessness, the dragon granted him the stone, warning him that its power must only be used to nourish, never to conquer.`,
      questions: [
        {
          q: 'Where did the Golden Dragon live?',
          opts: ['In a deep forest', 'In the valley', 'In the Whispering Mountains', 'Under a lake'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What could the Sunstone do?',
          opts: ['Bring eternal spring', 'Make people rich', 'Grant three wishes', 'Create fire'],
          answer: 0,
          type: 'detail'
        },
        {
          q: 'Why was the Sunstone hidden by the dragon?',
          opts: ['To keep it for himself', 'To protect it from greedy kings', 'It was broken', 'To freeze the valley'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'How did Kael prove his pure intentions to the dragon?',
          opts: ['By fighting brave', 'By offering his sword as a pledge of peace', 'By bringing gold', 'By telling a riddle'],
          answer: 1,
          type: 'inference'
        },
        {
          q: 'The word "perilous" as used in the passage means...',
          opts: ['Easy', 'Safe', 'Very dangerous', 'Boring'],
          answer: 2,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r015',
      level: 'english',
      title: 'A Journey to Mars',
      category: 'Sci-Fi',
      content: `Human exploration of Mars represents the next great frontier in space travel. Robotic rovers have sent back invaluable data, but sending astronauts to the Red Planet presents massive engineering and biological challenges.

A round-trip journey to Mars is estimated to take at least two years. During this time, astronauts will be exposed to cosmic radiation, which increases their risk of cancer. Prolonged weightlessness also causes muscle atrophy and bone density loss.

Engineers are designing spacecraft with advanced shielding and artificial gravity systems to mitigate these hazards. Additionally, scientists are researching hydroponic systems to grow food on board. Despite these risks, space agencies worldwide remain committed to establishing a human presence on Mars.`,
      questions: [
        {
          q: 'How long is a round-trip journey to Mars estimated to take?',
          opts: ['Six months', 'One year', 'At least two years', 'Five years'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What is one major health risk faced by astronauts due to radiation?',
          opts: ['Flu', 'Cancer', 'Tooth decay', 'Memory loss'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What happens to the human body during prolonged weightlessness?',
          opts: ['Increased height', 'Muscle atrophy and bone density loss', 'Better eyesight', 'Improved sleep'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'Why are scientists researching hydroponics for space missions?',
          opts: ['To generate fuel', 'To clean the air', 'To grow food on board', 'To build shelters'],
          answer: 2,
          type: 'inference'
        },
        {
          q: 'The word "mitigate" in the text means...',
          opts: ['To increase', 'To study', 'To reduce / make less severe', 'To ignore'],
          answer: 2,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r016',
      level: 'english',
      title: 'The History of Coffee',
      category: 'History',
      content: `Coffee is one of the most popular beverages in the world, but its origins are humble. Legend holds that in the 9th century, an Ethiopian goat herder named Kaldi noticed that his goats became unusually energetic after eating red berries from a certain shrub.

Intrigued, Kaldi tried the berries himself and experienced a similar rush of energy. He took the berries to a local monastery, where the abbot roasted and boiled them, creating the first cup of coffee.

The drink spread to the Arabian Peninsula in the 15th century, where coffee houses became hubs of intellectual and social activity. By the 17th century, coffee had arrived in Europe, replacing traditional morning beverages and fueling the discussions of the Enlightenment. Today, coffee is a multi-billion dollar global industry.`,
      questions: [
        {
          q: 'According to the legend, where was coffee discovered?',
          opts: ['Arabian Peninsula', 'Ethiopia', 'Europe', 'South America'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'Who noticed the goats energy first?',
          opts: ['A monk', 'A merchant', 'A herder named Kaldi', 'A king'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What did the abbot do with the berries?',
          opts: ['Plant them', 'Roast and boil them', 'Throw them away', 'Sell them to merchants'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'Why did coffee houses become important in the Arabian Peninsula?',
          opts: ['They were sleeping centers', 'They were hubs of intellectual and social activity', 'They sold food', 'They were religious centers'],
          answer: 1,
          type: 'inference'
        },
        {
          q: 'The word "intrigued" in the text means...',
          opts: ['Frightened', 'Bored', 'Highly interested / curious', 'Tired'],
          answer: 2,
          type: 'vocabulary'
        }
      ]
    },

    // ── TOEFL / ADVANCED (6 TEKS) ──
    {
      id: 'r006',
      level: 'toefl',
      title: 'The Cognitive Benefits of Bilingualism',
      category: 'Academic',
      content: `Research into <span class="highlight" data-word="bilingualism" data-meaning="kemampuan berbicara dua bahasa">bilingualism</span> has <span class="highlight" data-word="yielded" data-meaning="menghasilkan">yielded</span> compelling evidence that speaking two languages offers significant cognitive advantages beyond mere linguistic ability. Scientists have found that the constant <span class="highlight" data-word="management" data-meaning="pengelolaan">management</span> of two linguistic systems <span class="highlight" data-word="engages" data-meaning="melibatkan/mengaktifkan">engages</span> and strengthens <span class="highlight" data-word="executive" data-meaning="eksekutif (fungsi otak)">executive</span> functions — the mental processes that enable planning, focusing attention, and managing multiple tasks simultaneously.

One of the most <span class="highlight" data-word="striking" data-meaning="mencolok/menarik">striking</span> findings is the potential for bilingualism to <span class="highlight" data-word="delay" data-meaning="menunda">delay</span> the onset of <span class="highlight" data-word="dementia" data-meaning="demensia">dementia</span>. Studies suggest that bilingual individuals may develop dementia symptoms four to five years later than <span class="highlight" data-word="monolingual" data-meaning="hanya berbicara satu bahasa">monolingual</span> counterparts. Researchers <span class="highlight" data-word="attribute" data-meaning="mengaitkan/menganggap karena">attribute</span> this to the concept of "cognitive reserve" — the brain's ability to compensate for neurological damage.

However, some researchers <span class="highlight" data-word="caution" data-meaning="memperingatkan">caution</span> against overstating these benefits. The so-called "bilingual advantage" has proven difficult to <span class="highlight" data-word="replicate" data-meaning="mereplikasi/mengulang">replicate</span> consistently across studies, leading to ongoing <span class="highlight" data-word="scholarly" data-meaning="akademis/ilmiah">scholarly</span> debate.`,
      questions: [
        {
          q: 'The main purpose of this passage is to...',
          opts: [
            'Argue that everyone should learn two languages',
            'Present research findings on cognitive effects of bilingualism',
            'Compare monolingual and bilingual intelligence',
            'Explain how dementia develops'
          ],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'The word "yielded" as used in the text means...',
          opts: ['Requires', 'Produces', 'Destroys', 'Avoids'],
          answer: 1,
          type: 'vocabulary'
        },
        {
          q: 'According to the passage, bilingual individuals may develop dementia...',
          opts: [
            'Earlier than monolinguals',
            'At the same time as monolinguals',
            '4–5 years later than monolinguals',
            'Only in extreme cases'
          ],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'The term "cognitive reserve" refers to...',
          opts: [
            'The number of languages a person speaks',
            'The brain\'s capacity to compensate for neurological damage',
            'A type of memory storage',
            'The ability to concentrate on tasks'
          ],
          answer: 1,
          type: 'vocabulary'
        },
        {
          q: 'What does the final paragraph suggest about the bilingual advantage?',
          opts: [
            'It has been universally confirmed',
            'It is completely false',
            'It is still debated among researchers',
            'It only applies to children'
          ],
          answer: 2,
          type: 'inference'
        },
        {
          q: 'It can be inferred that the author\'s tone is...',
          opts: ['Strongly biased', 'Dismissive', 'Balanced and objective', 'Overly enthusiastic'],
          answer: 2,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r007',
      level: 'toefl',
      title: 'The Role of Sleep in Memory Consolidation',
      category: 'Academic',
      content: `Sleep has long been recognized as essential for physical health, but <span class="highlight" data-word="emerging" data-meaning="yang sedang berkembang">emerging</span> neuroscience research has <span class="highlight" data-word="illuminated" data-meaning="menjelaskan/menerangi">illuminated</span> its critical role in cognitive function, particularly memory <span class="highlight" data-word="consolidation" data-meaning="konsolidasi/pemantapan">consolidation</span>. During sleep, the brain actively processes and <span class="highlight" data-word="integrates" data-meaning="mengintegrasikan">integrates</span> newly acquired information into long-term memory.

Scientists have identified two primary sleep stages involved in memory processing: <span class="highlight" data-word="REM" data-meaning="Rapid Eye Movement - tahap tidur aktif">REM</span> (Rapid Eye Movement) sleep and slow-wave sleep (SWS). REM sleep appears particularly important for <span class="highlight" data-word="procedural" data-meaning="prosedural (berkaitan dengan prosedur/cara melakukan)">procedural</span> and emotional memories, while SWS is associated with the <span class="highlight" data-word="consolidation" data-meaning="konsolidasi/pemantapan">consolidation</span> of <span class="highlight" data-word="declarative" data-meaning="deklaratif (fakta dan kejadian)">declarative</span> memories — those involving facts and events.

The <span class="highlight" data-word="implications" data-meaning="implikasi/dampak">implications</span> for learning are significant. Studies have demonstrated that students who sleep after studying perform considerably better on tests than those who remain awake. This suggests that sleep is not merely a period of rest but an active neurological process that is <span class="highlight" data-word="integral" data-meaning="sangat penting/terpadu">integral</span> to learning.`,
      questions: [
        {
          q: 'What is the central claim of this passage?',
          opts: [
            'Sleep is only important for physical recovery',
            'Sleep plays an active role in memory consolidation',
            'REM sleep is more important than slow-wave sleep',
            'Students should avoid studying before bed'
          ],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'According to the passage, which type of memory is primarily associated with slow-wave sleep?',
          opts: ['Emotional memories', 'Procedural memories', 'Declarative memories', 'Short-term memories'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'The word "illuminated" as used in the passage most nearly means...',
          opts: ['Brightened', 'Clarified', 'Reduced', 'Complicated'],
          answer: 1,
          type: 'vocabulary'
        },
        {
          q: 'What conclusion can be drawn from the study on students?',
          opts: [
            'Studying is unnecessary if you sleep enough',
            'Sleep after studying improves test performance',
            'Students should study during REM sleep',
            'Long study sessions replace the need for sleep'
          ],
          answer: 1,
          type: 'inference'
        },
        {
          q: 'The author\'s attitude toward sleep\'s role in learning is best described as...',
          opts: ['Skeptical', 'Indifferent', 'Supportive based on evidence', 'Uncertain'],
          answer: 2,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r017',
      level: 'toefl',
      title: 'Symbiotic Relationships in Marine Ecosystems',
      category: 'Academic',
      content: `Marine biology highlights symbiosis as a primary driver of coral reef health. The mutualistic relationship between coral polyps and zooxanthellae, a type of photosynthetic algae, is particularly crucial.

The polyps provide the algae with a protected environment and the compounds necessary for photosynthesis, while the algae supply the coral with oxygen, glucose, and vibrant colors. However, rising sea temperatures due to climate change <span class="highlight" data-word="disrupt" data-meaning="mengacaukan/mengganggu">disrupt</span> this delicate balance.

When stressed, corals expel the algae in a process known as coral bleaching, leaving the corals vulnerable and pale. Without the algae, the corals eventually starve and die, threatening the entire reef ecosystem.`,
      questions: [
        {
          q: 'What is the primary topic of the passage?',
          opts: [
            'The taxonomy of marine algae',
            'Symbiotic relationships and coral bleaching',
            'How fish find shelter in reefs',
            'Industrial pollution in the ocean'
          ],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'According to the passage, zooxanthellae provide coral with...',
          opts: ['Vibrant colors and oxygen', 'Polyp cells', 'Calcium carbonate', 'Shelter from predators'],
          answer: 0,
          type: 'detail'
        },
        {
          q: 'What trigger corals to expel their symbiotic algae?',
          opts: ['An increase in predator species', 'Rising sea temperatures', 'Lack of sunlight', 'Overpopulation of polyps'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What can be inferred about corals that have undergone bleaching?',
          opts: ['They grow much faster', 'They become highly toxic', 'They are in critical danger of starving', 'They adapt to freshwater'],
          answer: 2,
          type: 'inference'
        },
        {
          q: 'The word "disrupt" as used in the passage is closest in meaning to...',
          opts: ['Strengthen', 'Observe', 'Disturb / Break', 'Create'],
          answer: 2,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r018',
      level: 'toefl',
      title: 'The Architecture of Ancient Rome',
      category: 'Academic',
      content: `Ancient Roman architecture is renowned for its engineering innovations, particularly the widespread utilization of concrete, arches, and vaults. While the Greeks favored columns and post-and-beam construction, the Romans recognized that arches could support far greater weight, allowing them to build massive structures like the Colosseum and aqueducts.

The development of volcanic concrete enabled Romans to construct underwater foundations and monumental domes, such as the Pantheon. This architectural revolution transformed Rome from a city of brick into a marble empire, demonstrating how engineering prowess could be used to project imperial power and manage urban populations.`,
      questions: [
        {
          q: 'What is the main thesis of the passage?',
          opts: [
            'How the Colosseum was destroyed by wars',
            'Roman engineering innovations and their architectural impacts',
            'A comparison of Roman and Egyptian art',
            'The daily lives of Roman builders'
          ],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'Compared to Greek columns, Roman arches were superior because...',
          opts: ['They were easier to carve', 'They could support far greater weight', 'They were made of wood', 'They took less time to build'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What material allowed Romans to build underwater foundations and massive domes?',
          opts: ['Carved granite', 'Volcanic concrete', 'Timber scaffolding', 'Reinforced steel'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'It can be inferred that Roman architecture served to...',
          opts: ['Promote democracy', 'Project imperial power and manage cities', 'Deter foreign traders', 'House agricultural storage'],
          answer: 1,
          type: 'inference'
        },
        {
          q: 'The word "prowess" in the context of the text means...',
          opts: ['Failure', 'Extraordinary skill or ability', 'Financial cost', 'Ignorance'],
          answer: 1,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r019',
      level: 'toefl',
      title: 'The Psychology of Decision Making',
      category: 'Academic',
      content: `Cognitive psychology research has long challenged the classical economic assumption that humans are rational decision makers. Nobel laureate Daniel Kahneman introduced the dual-process theory, which divides human thinking into two systems: System 1, which operates automatically and fast, and System 2, which requires conscious effort and deliberation.

System 1 relies on heuristics — mental shortcuts that simplify decision making but often introduce systematic biases. These biases, such as loss aversion and anchoring effects, lead individuals to make irrational financial and personal choices. Understanding these cognitive limitations is crucial for designing policies that nudge individuals toward better decisions.`,
      questions: [
        {
          q: 'The passage is primarily concerned with...',
          opts: [
            'The history of economic theories',
            'Dual-process thinking and cognitive biases in decision making',
            'How computers model human brains',
            'The biological structure of the nervous system'
          ],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'According to the passage, System 2 thinking differs from System 1 because System 2...',
          opts: ['Operates automatically', 'Requires conscious effort and deliberation', 'Is faster', 'Is highly emotional'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What are "heuristics" as described in the text?',
          opts: ['Scientific experiments', 'Mathematical formulas', 'Mental shortcuts that simplify choices', 'Physical exercises'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'Why is it important to understand human cognitive biases?',
          opts: ['To build better supercomputers', 'To nudge individuals toward better choices', 'To maximize corporate profits', 'To eliminate the need for System 2 thinking'],
          answer: 1,
          type: 'inference'
        },
        {
          q: 'The word "deliberation" in the text means...',
          opts: ['Haste', 'Careful consideration / deep thought', 'Forgetfulness', 'Confidence'],
          answer: 1,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r020',
      level: 'toefl',
      title: 'Quantum Computing and Cryptography',
      category: 'Academic',
      content: `Quantum computing leverages the principles of quantum mechanics, such as superposition and entanglement, to process complex calculations at speeds unimaginable with classical computers. While this technological leap promises breakthroughs in medicine and materials science, it poses a severe threat to modern digital security.

Most current encryption protocols, such as RSA, rely on the mathematical difficulty of factoring large prime numbers — a task that would take classical supercomputers thousands of years but could be solved by quantum computers in seconds. Consequently, cryptographers are urgently developing quantum-resistant encryption algorithms to secure global communications before quantum supremacy is realized.`,
      questions: [
        {
          q: 'What is the main concern regarding quantum computing discussed in the passage?',
          opts: [
            'Its extreme heat output',
            'The threat it poses to modern digital security',
            'The high cost of parts',
            'Its lack of compatibility with classical monitors'
          ],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'RSA encryption relies on what mathematical concept?',
          opts: ['Addition of large integers', 'The difficulty of factoring large prime numbers', 'Trigonometric functions', 'Binary logic trees'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'How fast could a quantum computer break RSA encryption compared to classical computers?',
          opts: ['Slower', 'In seconds rather than thousands of years', 'At exactly the same speed', 'Over a period of several years'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What action are cryptographers taking in response to this quantum threat?',
          opts: [
            'Shutting down classical databases',
            'Developing quantum-resistant encryption algorithms',
            'Patenting classical RSA chips',
            'Limiting the power supply of quantum labs'
          ],
          answer: 1,
          type: 'inference'
        },
        {
          q: 'The word "supremacy" in this context refers to...',
          opts: ['Political control', 'State of being superior / dominant in capability', 'Physical size', 'High financial value'],
          answer: 1,
          type: 'vocabulary'
        }
      ]
    },
    // ── NEW STORIES (r021 - r035) ──
    {
      id: 'r021',
      level: 'beginner',
      title: 'Rocky the Talking Parrot',
      category: 'Narrative',
      content: `Mr. Davis had a very <span class="highlight" data-word="special" data-meaning="istimewa/spesial">special</span> pet. It was a green parrot named <span class="highlight" data-word="Rocky" data-meaning="Nama burung nuri">Rocky</span>. Rocky could talk like a human. Every morning when Mr. Davis walked into the living room, Rocky would shout, "Good morning, <span class="highlight" data-word="lazy" data-meaning="malas">lazy</span> boy!" Mr. Davis always laughed.

One afternoon, a thief quietly entered the house. He wanted to take the television. Suddenly, a voice from the corner cried, "I see you! The police are coming!" The thief was so <span class="highlight" data-word="terrified" data-meaning="sangat ketakutan">terrified</span> that he dropped the TV and ran out. Mr. Davis heard the noise and came downstairs. He realized that Rocky had saved his house. He gave Rocky a big red apple as a <span class="highlight" data-word="reward" data-meaning="hadiah/penghargaan">reward</span>.`,
      questions: [
        {
          q: 'What kind of animal was Rocky?',
          opts: ['Dog', 'Cat', 'Parrot', 'Rabbit'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What did Rocky say to Mr. Davis every morning?',
          opts: ['"Time to eat!"', '"Good morning, lazy boy!"', '"How are you today?"', '"Goodbye!"'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'Why did the thief run away?',
          opts: ['He saw Mr. Davis', 'A dog chased him', 'Rocky talked and scared him', 'He heard police sirens'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'The word "terrified" means...',
          opts: ['Very happy', 'Very tired', 'Very scared', 'Very quick'],
          answer: 2,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r022',
      level: 'beginner',
      title: 'My First Bike Ride',
      category: 'Daily Life',
      content: `When I was seven years old, my father gave me a bright red bicycle. I was very <span class="highlight" data-word="proud" data-meaning="bangga">proud</span> but also afraid of falling.

First, the bike had two small training wheels. They helped me keep my <span class="highlight" data-word="balance" data-meaning="keseimbangan">balance</span>. After a week, my father removed the training wheels. He held the seat while I pedaled. "Don't let go, Dad!" I <span class="highlight" data-word="begged" data-meaning="memohon">begged</span>. He smiled and said, "Keep looking ahead."

As I rode down the path, the bike felt very steady. I looked back, and my father was standing far behind, waving his hands. I was riding all by <span class="highlight" data-word="myself" data-meaning="diriku sendiri">myself</span>! I felt like I was flying.`,
      questions: [
        {
          q: 'How old was the writer when they got the bicycle?',
          opts: ['Five', 'Seven', 'Nine', 'Ten'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What helped the writer balance at first?',
          opts: ['Their father\'s hand', 'Training wheels', 'A helmet', 'Big pedals'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What did the father do to help the writer ride without training wheels?',
          opts: ['He pushed the bike fast', 'He held the seat while the writer pedaled', 'He rode another bike next to them', 'He gave them money'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'The word "balance" in the text means...',
          opts: ['Speed', 'Stability/Steadiness', 'Weight', 'Distance'],
          answer: 1,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r023',
      level: 'beginner',
      title: 'The Sandbox Mystery',
      category: 'Narrative',
      content: `Sam and Amy loved playing in the sandbox at the park. One afternoon, they wanted to build a giant fortress. Sam went to get his favorite blue <span class="highlight" data-word="shovel" data-meaning="sekop">shovel</span>, but it was gone! "Where is it?" Sam asked, looking worried.

Amy suggested they dig in the sand to find it. They dug a deep hole. Instead of the shovel, they found a small metal box. They opened the box and saw a red toy car, a shiny marble, and a note that said, "Welcome to the secret club!" Sam and Amy laughed.

A few minutes later, Sam noticed a green tip <span class="highlight" data-word="peeking" data-meaning="mengintip/muncul sedikit">peeking</span> out from under a bucket nearby. It was his shovel! They had a wonderful day solving the mystery.`,
      questions: [
        {
          q: 'What color was Sam\'s shovel?',
          opts: ['Red', 'Green', 'Blue', 'Yellow'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What did they find while digging in the sandbox?',
          opts: ['His blue shovel', 'A small metal box', 'A lost key', 'A buried treasure map'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What was written on the note inside the box?',
          opts: ['"Help me!"', '"Do not touch!"', '"Welcome to the secret club!"', '"Happy Birthday!"'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'Where did Sam eventually find his shovel?',
          opts: ['Inside the metal box', 'Under a bucket nearby', 'In Amy\'s bag', 'Under the sandbox slide'],
          answer: 1,
          type: 'detail'
        }
      ]
    },
    {
      id: 'r024',
      level: 'beginner',
      title: 'A Visit to the Farm',
      category: 'Daily Life',
      content: `My uncle owns a beautiful farm in the countryside. Last summer, I stayed there for a week. Every morning, I woke up early to the sound of the <span class="highlight" data-word="rooster" data-meaning="ayam jantan">rooster</span>. My first chore was to collect fresh eggs from the chicken coop. The hens were warm and quiet.

After that, we fed the cows and horses. The cows had big, gentle eyes and chewed grass <span class="highlight" data-word="slowly" data-meaning="secara perlahan">slowly</span>. My favorite animals were the sheep because their wool was extremely soft.

In the afternoon, we rode a tractor across the wide fields of corn. The farm life was busy but very peaceful, and the fresh air made me feel <span class="highlight" data-word="healthy" data-meaning="sehat">healthy</span>.`,
      questions: [
        {
          q: 'How long did the writer stay at the farm?',
          opts: ['One day', 'Three days', 'One week', 'One month'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What did the writer do in the morning?',
          opts: ['Rode a horse', 'Collected fresh eggs', 'Drove the tractor', 'Cut the corn'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'Which animals were the writer\'s favorite?',
          opts: ['Cows', 'Horses', 'Chickens', 'Sheep'],
          answer: 3,
          type: 'detail'
        },
        {
          q: 'The word "rooster" is a type of...',
          opts: ['Cow', 'Horse', 'Bird / Male chicken', 'Pig'],
          answer: 2,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r025',
      level: 'beginner',
      title: 'The Toy Shop Adventure',
      category: 'Fantasy',
      content: `Toby was a small boy who loved toy shops. One cold evening, he stood outside "Wonderland Toys." The window was full of wooden soldiers, stuffed bears, and train sets. Suddenly, Toby saw a tiny train engine move its wheels and blow a small puff of smoke. Toby rubbed his eyes.

The door was unlocked, so he walked inside. The shop was quiet, but as Toby stepped closer, a wooden puppet on the counter <span class="highlight" data-word="waved" data-meaning="melambaikan tangan">waved</span> its hand and whispered, "Hello!" Soon, all the toys came to life. A plush bear danced, and a toy plane flew around the ceiling.

The shop owner, a kind old man with a white beard, came out and smiled. "This is our secret, Toby," he said, giving Toby a small wooden spinning top. Toby promised to keep the secret.`,
      questions: [
        {
          q: 'What did Toby see moving through the shop window?',
          opts: ['A wooden soldier', 'A stuffed bear', 'A toy train engine', 'A puppet'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What did the puppet on the counter do?',
          opts: ['It danced', 'It waved and whispered "Hello!"', 'It jumped off the counter', 'It played a drum'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'Who gave Toby a gift?',
          opts: ['The puppet', 'The plush bear', 'The kind old shop owner', 'His father'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What gift did Toby receive?',
          opts: ['A toy plane', 'A wooden spinning top', 'A plush bear', 'A train set'],
          answer: 1,
          type: 'detail'
        }
      ]
    },
    {
      id: 'r026',
      level: 'english',
      title: 'The Whispering Willows',
      category: 'Horror',
      content: `At the edge of Shadow Creek lies the forest of Whispering Willows, a dark thicket of ancient trees with long, hanging branches. Locals believe that the wind passing through the willows creates voices that warn travelers to turn back.

Julia, a high school biology student, did not believe in ghost stories. She entered the forest at dusk to collect plant samples. As night fell, the temperature dropped rapidly, and a thick fog rolled in. Suddenly, Julia heard a soft, human-like voice whisper, "Don't look back."

Frightened, she turned around but saw nothing but twisting branches. The whispers grew louder, repeating her name. Julia panicked and ran, her flashlight beam jumping wildly in the dark. She finally burst out of the tree line, losing her sample bag but escaping with her life. From that day on, she never doubted the legends of Shadow Creek.`,
      questions: [
        {
          q: 'Why did Julia enter the forest?',
          opts: ['To camp overnight', 'To collect plant samples', 'To search for a lost dog', 'To prove the legends wrong'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What weather change occurred as night fell?',
          opts: ['It started to rain', 'The temperature dropped and fog rolled in', 'A thunderstorm began', 'Snow started falling'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What warning did the whisper give to Julia?',
          opts: ['"Run faster!"', '"Don\'t look back."', '"Leave this place."', '"Help us!"'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What did Julia lose while escaping the forest?',
          opts: ['Her flashlight', 'Her shoes', 'Her plant sample bag', 'Her camera'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'The word "dusk" refers to which time of day?',
          opts: ['Early morning', 'Noon', 'Just before nightfall', 'Midnight'],
          answer: 2,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r027',
      level: 'english',
      title: 'The Clockwork Owl',
      category: 'Mystery',
      content: `Leo was an apprentice clockmaker in the industrial town of Oakhaven. One morning, a mysterious client left a damaged mechanical owl on his workbench. The client did not leave a name or address.

Intrigued, Leo opened the owl's brass chest plate. Inside, instead of standard gears, he found a complex network of gold wheels and a small, hollow cylinder. When he wound the mechanism, the owl's sapphire eyes lit up, and it projected a map of Oakhaven onto the wall. A small red dot was blinking in the old library basement.

Leo realized the owl was a guide to a hidden treasure or a secret archive. He decided to follow the map, unaware that a group of masked men had been watching his workshop from the shadows, eager to seize the clockwork key.`,
      questions: [
        {
          q: 'What trade was Leo learning?',
          opts: ['Blacksmithing', 'Clockmaking', 'Carpentry', 'Bookbinding'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What was inside the clockwork owl instead of standard gears?',
          opts: ['A map on paper', 'Gold wheels and a hollow cylinder', 'Valuable diamonds', 'A key to a lock'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What did the owl project onto the wall?',
          opts: ['A map of Oakhaven', 'A message in letters', 'A picture of Lord Blackwood', 'A secret formula'],
          answer: 0,
          type: 'detail'
        },
        {
          q: 'Where did the blinking red dot point to?',
          opts: ['Leo\'s workshop', 'The town hall', 'The old library basement', 'A mountain peak'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'The word "apprentice" means...',
          opts: ['A master teacher', 'A learner or trainee', 'A rich customer', 'A thief'],
          answer: 1,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r028',
      level: 'english',
      title: 'The Lost City of Atlantis',
      category: 'Mythology',
      content: `The legend of Atlantis has fascinated scholars and adventurers for thousands of years. First described by the Greek philosopher Plato in 360 BC, Atlantis was a powerful naval empire that supposedly sank into the ocean in a single day and night of catastrophe.

According to Plato, the citizens of Atlantis became greedy and corrupt, angering the gods. As punishment, a series of earthquakes and floods swallowed the island city whole. While most historians believe Plato created the story as a moral allegory, others argue that it was based on the actual destruction of the Minoan civilization on the island of Santorini.

Search expeditions have claimed to find the ruins of Atlantis in the Mediterranean, the Atlantic, and even the Caribbean, but no definitive physical evidence has ever been found.`,
      questions: [
        {
          q: 'Who first wrote about the legend of Atlantis?',
          opts: ['Aristotle', 'Homer', 'Plato', 'Socrates'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'According to the legend, why did the gods punish Atlantis?',
          opts: ['They built too many weapons', 'The citizens became greedy and corrupt', 'They stopped farming', 'They lost a war'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What natural disasters destroyed Atlantis?',
          opts: ['Volcanic eruptions and ash', 'Earthquakes and floods', 'Hurricanes and storms', 'Meteor impact'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What real historical event might have inspired the Atlantis story?',
          opts: ['The fall of Troy', 'The destruction of the Minoan civilization', 'The Roman invasion of Greece', 'An Egyptian famine'],
          answer: 1,
          type: 'inference'
        },
        {
          q: 'The word "allegory" in this context refers to...',
          opts: ['A true historical report', 'A story used to teach a moral lesson', 'A map of the stars', 'A scientific experiment'],
          answer: 1,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r029',
      level: 'english',
      title: 'The Echo Chamber',
      category: 'Sci-Fi',
      content: `Deep in the research facilities of Apex Labs, Dr. Sarah Vance created the Echo Chamber — a room lined with synthetic crystals designed to store sound waves indefinitely. During her first test, Sarah spoke a simple sentence: "Is anyone there?"

The room repeated her voice. However, as she listened closely to the subsequent echoes, she noticed a change. The fifth echo was louder, and the voice was deeper. It said, "We are still here, Sarah."

Shocked, Sarah checked the computer logs. The system had not recorded any external interference. The echoes were not reflecting her past voice; they were playing a response from the future. Sarah realized that the crystals were warping time itself, creating an acoustic portal to an unknown timeline. She knew she had to close the experiment before the echoes became a pathway.`,
      questions: [
        {
          q: 'What material lined the walls of the Echo Chamber?',
          opts: ['Copper sheets', 'Synthetic crystals', 'Soundproof foam', 'Mirrors'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What sentence did Sarah speak during the first test?',
          opts: ['"Hello, world!"', '"Is anyone there?"', '"Testing, one two."', '"Can you hear me?"'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'How did the fifth echo differ from Sarah\'s voice?',
          opts: ['It was higher and faster', 'It was louder, deeper, and spoke a response', 'It was silent', 'It played music instead'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What did Sarah conclude about the crystals?',
          opts: ['They were broken', 'They were warping time', 'They were reflecting light', 'They were absorbing too much electricity'],
          answer: 1,
          type: 'inference'
        },
        {
          q: 'The word "indefinitely" in the text means...',
          opts: ['For a short time', 'Without limit or end time', 'Accurately', 'Quietly'],
          answer: 1,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r030',
      level: 'english',
      title: 'The Great Barrier Reef Conservation',
      category: 'Expository',
      content: `The Great Barrier Reef, located off the coast of Australia, is the largest coral reef system in the world. It is home to thousands of marine species, including fish, turtles, and sharks. Unfortunately, this ecological wonder is facing severe threats.

The primary danger is ocean warming, which causes coral bleaching. When the water gets too warm, corals expel the colorful algae living inside them, turning white and losing their main food source. Other threats include agricultural runoff, which pollutes the water, and overfishing, which disrupts the food chain.

Conservationists are working to save the reef by planting heat-resistant coral species and enforcing stricter marine park regulations. Protecting this ecosystem is crucial for global biodiversity.`,
      questions: [
        {
          q: 'Where is the Great Barrier Reef located?',
          opts: ['Off the coast of Africa', 'Off the coast of South America', 'Off the coast of Australia', 'In the Mediterranean Sea'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What happens to corals during bleaching?',
          opts: ['Keep growing much larger', 'They expel algae and turn white', 'They eat more fish', 'They release poison'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What causes ocean warming according to global research?',
          opts: ['Undersea volcanoes', 'Solar cycles', 'Climate change / Greenhouse effect', 'Overfishing'],
          answer: 2,
          type: 'inference'
        },
        {
          q: 'What is one method conservationists are using to save the reef?',
          opts: ['Enforcing a ban on all boats', 'Planting heat-resistant coral species', 'Cooling the water with ice', 'Removing all sharks'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'The word "disrupts" in the passage means...',
          opts: ['Supports', 'Observes', 'Breaks or interrupts', 'Improves'],
          answer: 2,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r031',
      level: 'toefl',
      title: 'The Evolution of Angiosperms',
      category: 'Academic',
      content: `Angiosperms, commonly known as flowering plants, represent the most diverse and dominant group of land plants on Earth today, encompassing over 300,000 species. The evolutionary rise of angiosperms, which occurred during the early Cretaceous period approximately 130 million years ago, remains one of botany's most intriguing puzzles — a phenomenon that Charles Darwin famously described as an "abominable mystery."

Prior to the dominance of angiosperms, gymnosperms, such as conifers and cycads, ruled the terrestrial landscape. Gymnosperms rely almost exclusively on wind pollination, a passive and relatively inefficient method. In contrast, angiosperms co-evolved with insects and other animals, developing flowers that attract pollinators through color, scent, and nectar rewards. This mutualistic relationship significantly increased pollination efficiency and genetic diversity.

Furthermore, angiosperms developed fruits that enclose their seeds, facilitating dispersal by animals that consume the fruit and excrete the seeds in new locations. These key innovations allowed flowering plants to rapidly diversify and outcompete gymnosperms across various ecosystems.`,
      questions: [
        {
          q: 'Which of the following best states the main idea of the passage?',
          opts: ['Charles Darwin\'s contributions to evolutionary botany', 'The differences between wind and insect pollination', 'The evolutionary innovations that led to the success of angiosperms', 'The decline of gymnosperms during the Cretaceous period'],
          answer: 2,
          type: 'main_idea'
        },
        {
          q: 'According to the passage, gymnosperms differ from angiosperms because gymnosperms...',
          opts: ['Attract insects with nectar', 'Rely primarily on wind pollination', 'Produce seeds enclosed in fruit', 'Began to evolve 130 million years ago'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'Why did Darwin refer to the origin of angiosperms as an "abominable mystery"?',
          opts: ['He disliked flowering plants', 'Their rapid diversification lacked a clear explanation in the fossil record', 'He was unable to collect samples', 'They outcompeted his favorite gymnosperms'],
          answer: 1,
          type: 'inference'
        },
        {
          q: 'According to the passage, what is a primary function of angiosperm fruit?',
          opts: ['To perform photosynthesis', 'To protect the plant from pests', 'To facilitate seed dispersal by animals', 'To attract wind currents'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'The word "encompass" in the first paragraph is closest in meaning to...',
          opts: ['Exclude', 'Include / Contain', 'Exaggerate', 'Limit'],
          answer: 1,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r032',
      level: 'toefl',
      title: 'Cognitive Development in Childhood',
      category: 'Academic',
      content: `Swiss psychologist Jean Piaget revolutionized the study of child development by proposing a theory of cognitive stages. Piaget argued that children do not simply absorb information passively; rather, they actively construct their understanding of the world through interaction with their environment.

The first stage, the sensorimotor stage (birth to age two), is characterized by infants learning about the world through their senses and motor actions. A critical milestone of this stage is object permanence — the understanding that objects continue to exist even when they cannot be seen or heard.

The preoperational stage (ages two to seven) features the development of language and symbolic play. However, children in this stage exhibit egocentrism, meaning they struggle to perceive situations from viewpoints other than their own. They also lack the concept of conservation — the understanding that altering the appearance of a substance does not change its basic properties. For example, a preoperational child might believe that pouring water into a taller glass increases the amount of water.`,
      questions: [
        {
          q: 'The primary purpose of the passage is to...',
          opts: ['Compare Piaget\'s theory with other developmental models', 'Explain Piaget\'s stages of sensorimotor and preoperational development', 'Argue that children are passive learners', 'Describe the biological brain development in infants'],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'According to the passage, "object permanence" is the understanding that...',
          opts: ['Infants can move objects with their hands', 'Objects have different weights', 'Objects continue to exist even when out of sight', 'Substances do not change properties when poured'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What would a child who lacks the concept of "conservation" likely do?',
          opts: ['Struggle to speak in full sentences', 'Believe a taller glass contains more water than a wider one containing the same amount', 'Refuse to share toys with other children', 'Forget where they hid a toy'],
          answer: 1,
          type: 'inference'
        },
        {
          q: 'The author uses the example of water poured into a taller glass to illustrate...',
          opts: ['The sensorimotor stage milestone', 'Egocentrism in play', 'A child\'s lack of the concept of conservation', 'Language development limits'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'The word "egocentrism" as used in the passage is closest in meaning to...',
          opts: ['Self-centered perspective / inability to see other views', 'High self-esteem', 'Logical reasoning ability', 'Social cooperativeness'],
          answer: 0,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r033',
      level: 'toefl',
      title: 'The Great Depression and Monetary Policy',
      category: 'Academic',
      content: `The Great Depression of the 1930s was the most severe economic downturn in modern history. While the stock market crash of October 1929 served as the catalyst, economists continue to debate the underlying causes that prolonged the crisis.

Monetarists, led by Milton Friedman, argue that the Federal Reserve's contractionary monetary policy was primarily responsible for turning a typical recession into a catastrophic depression. Following the crash, a wave of bank runs swept the United States, as panicked depositors rushed to withdraw their cash. Instead of acting as a lender of last resort, the Federal Reserve allowed the money supply to collapse by over one-third.

This drastic reduction in liquidity led to widespread business failures, skyrocketing unemployment, and deflation. Critics of this view argue that fiscal policy weaknesses and international trade barriers, such as the Smoot-Hawley Tariff, played equally significant roles. Nonetheless, the monetary collapse remains a central pillar of economic analysis.`,
      questions: [
        {
          q: 'Which of the following best summarizes the main focus of the passage?',
          opts: ['The history of the Federal Reserve System', 'Monetarist arguments regarding the Federal Reserve\'s policy during the Great Depression', 'A comparison of fiscal and monetary policies', 'The international trade effects of the Smoot-Hawley Tariff'],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'According to the monetarist view, how did the Federal Reserve fail during the crisis?',
          opts: ['By increasing interest rates too rapidly', 'By failing to act as a lender of last resort, allowing the money supply to collapse', 'By printing too much currency', 'By supporting the stock market crash'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What is a "bank run" as described in the text?',
          opts: ['A physical race between bank employees', 'Panicked depositors withdrawing their funds simultaneously', 'A bank opening new branches', 'A decline in stock values'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'It can be inferred from the passage that Milton Friedman believed...',
          opts: ['The Great Depression was unavoidable', 'The Federal Reserve could have mitigated the severity of the depression', 'Tariffs were the sole cause of the crisis', 'Fiscal policy is superior to monetary policy'],
          answer: 1,
          type: 'inference'
        },
        {
          q: 'The word "drastic" in the third paragraph is closest in meaning to...',
          opts: ['Gradual', 'Extreme/Severe', 'Beneficial', 'Predictable'],
          answer: 1,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r034',
      level: 'toefl',
      title: 'Plate Tectonics and Continental Drift',
      category: 'Academic',
      content: `In 1912, German meteorologist Alfred Wegener proposed the theory of continental drift, suggesting that all landmasses were once joined in a supercontinent called Pangaea. Wegener pointed to the jigsaw-like fit of South America and Africa, fossil correlations across oceans, and matching geological formations. However, his theory was widely rejected because he could not identify the physical mechanism driving the continents' movement.

It was not until the mid-20th century, with the discovery of seafloor spreading, that Wegener's ideas were vindicated. The modern theory of plate tectonics describes the Earth's lithosphere — the rigid outer crust — as broken into several massive plates that float on the semi-fluid asthenosphere beneath.

Magma rises at mid-ocean ridges, creating new seafloor and pushing plates apart. At subduction zones, one plate is forced beneath another into the mantle, where it melts. This continuous cycle of creation and destruction drives continental movement and triggers earthquakes and volcanic activity.`,
      questions: [
        {
          q: 'The passage primarily discusses...',
          opts: ['Alfred Wegener\'s biography', 'The history and mechanism of plate tectonics', 'The formation of volcanic islands', 'The structure of the mantle'],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'Why was Alfred Wegener\'s theory of continental drift initially rejected?',
          opts: ['He lacked fossil evidence', 'He could not explain the physical mechanism driving the movement', 'The jigsaw fit of continents was proven false', 'He was not a trained geologist'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What occurs at subduction zones?',
          opts: ['New seafloor is created by rising magma', 'One tectonic plate is forced beneath another into the mantle', 'Plates slide past each other horizontally', 'Mountains are formed by folding crust'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'It can be inferred that seafloor spreading...',
          opts: ['Is a theory that has been disproven', 'Provided the missing mechanism for continental drift', 'Only occurs in the Pacific Ocean', 'Prevents earthquakes from occurring'],
          answer: 1,
          type: 'inference'
        },
        {
          q: 'The word "vindicated" in the second paragraph is closest in meaning to...',
          opts: ['Proven wrong', 'Supported / Justified', 'Forgotten', 'Complicated'],
          answer: 1,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r035',
      level: 'toefl',
      title: 'The History of Literary Realism',
      category: 'Academic',
      content: `Literary realism emerged in the mid-19th century as a reaction against the emotional excesses and idealized worlds of Romanticism. Realist authors sought to depict contemporary life and society as they actually were, focusing on the mundane activities and struggles of middle and lower-class individuals.

Realist writers, such as Gustave Flaubert in France and George Eliot in England, rejected the dramatic plots and heroic characters typical of earlier literature. Instead, they emphasized character development, psychological accuracy, and detailed descriptions of everyday settings.

This focus on objectivity and truthfulness often led realists to address controversial social issues, such as poverty, class conflict, and gender inequality, which had been ignored by romantic writers. By documenting the unvarnished realities of the industrial age, literary realism transformed the purpose of fiction from escapism into social critique.`,
      questions: [
        {
          q: 'What is the main topic of the passage?',
          opts: ['The difference between French and English literature', 'The emergence and characteristics of literary realism', 'The biographies of Gustave Flaubert and George Eliot', 'The rise of Romanticism in Europe'],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'According to the passage, literary realism was a reaction against...',
          opts: ['Industrialization and technology', 'The emotional excesses and idealized worlds of Romanticism', 'Scientific objectivity', 'The middle-class lifestyle'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'Realist writers differed from Romantic writers by focusing on...',
          opts: ['Mythological themes and heroes', 'The mundane activities and struggles of ordinary people', 'Fantasy settings and magic', 'Poetic language and rhyme'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'It can be inferred from the passage that literary realism...',
          opts: ['Avoided addressing controversial topics', 'Aimed to help readers escape from daily life', 'Had a significant impact on social awareness', 'Was quickly replaced by Romanticism'],
          answer: 2,
          type: 'inference'
        },
        {
          q: 'The word "unvarnished" in the third paragraph is closest in meaning to...',
          opts: ['Decorated', 'Plain/Truthful/Without disguise', 'Beautiful', 'Temporary'],
          answer: 1,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r036',
      level: 'english',
      title: 'The Mystery of the Aurora Borealis',
      category: 'Science',
      content: `The Aurora Borealis, commonly known as the Northern Lights, is a natural light display in the Earth's sky, predominantly seen in high-latitude regions. This breathtaking <span class="highlight" data-word="spectacle" data-meaning="tontonan/pemandangan indah">spectacle</span> is caused by the <span class="highlight" data-word="collisions" data-meaning="tabrakan">collisions</span> between gaseous particles in the Earth's atmosphere with <span class="highlight" data-word="charged particles" data-meaning="partikel bermuatan">charged particles</span> released from the sun's atmosphere.

The colors of the aurora vary depending on the type of gas particles colliding. For instance, pale-yellowish-green is produced by oxygen molecules located about 60 miles above the earth, while rare all-red auroras are produced by high-altitude oxygen.

Many <span class="highlight" data-word="indigenous" data-meaning="pribumi/asli">indigenous</span> communities have rich mythologies explaining the lights. Some believed the auroras were spirits of their ancestors, while others saw them as markers of good fortune. Today, scientists study the <span class="highlight" data-word="solar wind" data-meaning="angin surya">solar wind</span> to predict these magical displays.`,
      questions: [
        {
          q: 'What causes the Aurora Borealis?',
          opts: [
            'Undersea volcanic eruptions',
            'Collisions between atmospheric gas and charged solar particles',
            'Reflection of moonlight off glaciers',
            'Changes in the Earth\'s orbit'
          ],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What gas produces the common pale-yellowish-green aurora?',
          opts: ['Hydrogen', 'Helium', 'Nitrogen', 'Oxygen'],
          answer: 3,
          type: 'detail'
        },
        {
          q: 'Where are the Northern Lights predominantly seen?',
          opts: ['Equatorial regions', 'High-latitude regions', 'Desert regions', 'Low-altitude valleys'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'The word "indigenous" in the passage is closest in meaning to...',
          opts: ['Foreign', 'Modern', 'Native / Original', 'Scientific'],
          answer: 2,
          type: 'vocabulary'
        },
        {
          q: 'What do scientists study today to predict these magical auroral displays?',
          opts: ['Ocean currents', 'Lunar eclipse cycles', 'Solar wind', 'Bird migration patterns'],
          answer: 2,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r037',
      level: 'english',
      title: 'The Legacy of the Silk Road',
      category: 'History',
      content: `The Silk Road was an ancient network of trade routes that connected the East and West, stretching from China to the Mediterranean Sea. For centuries, it served as a channel for commerce, culture, and technological innovation.

Wealthy <span class="highlight" data-word="merchants" data-meaning="pedagang">merchants</span> traveled in large <span class="highlight" data-word="caravans" data-meaning="rombongan pedagang">caravans</span> to protect themselves from bandits. They traded highly valued <span class="highlight" data-word="commodities" data-meaning="komoditas/barang dagangan">commodities</span> such as silk, tea, paper, and spices from China, while bringing glassware, wool, and precious metals from Europe.

However, the Silk Road's legacy goes beyond trade. It was a bridge for <span class="highlight" data-word="cultural exchange" data-meaning="pertukaran budaya">cultural exchange</span>. Religions like Buddhism and Islam spread along the routes, and scientific knowledge <span class="highlight" data-word="flourished" data-meaning="berkembang pesat">flourished</span> as scholars shared ideas across borders. The Silk Road proved that cooperation and trade can shape civilizations.`,
      questions: [
        {
          q: 'What was the primary purpose of the ancient Silk Road?',
          opts: [
            'To build military fortifications',
            'To serve as trade and cultural routes between East and West',
            'To migrate away from cold areas',
            'To map out the Mediterranean Sea'
          ],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'Why did merchants travel in caravans?',
          opts: [
            'To keep track of the trade path',
            'To find water sources together',
            'To protect themselves from bandits',
            'To entertain each other during the trip'
          ],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'Which commodity did China primarily export along these routes?',
          opts: ['Glassware and wool', 'Silk, tea, and paper', 'Precious metals', 'Spices and coffee only'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'The word "flourished" in the text means...',
          opts: ['Disappeared', 'Struggled', 'Thrived / Grew rapidly', 'Remained unchanged'],
          answer: 2,
          type: 'vocabulary'
        },
        {
          q: 'What is considered the Silk Road\'s most significant legacy beyond goods?',
          opts: ['The map of Europe', 'The discovery of new oceans', 'Cultural and scientific exchange', 'The rise of bandit empires'],
          answer: 2,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r038',
      level: 'english',
      title: 'The Psychology of Procrastination',
      category: 'Psychology',
      content: `Procrastination is the act of delaying tasks despite knowing there will be negative consequences. Many people assume it is a sign of laziness, but psychologists view it as an emotional regulation problem.

When faced with a difficult task, the brain experiences a conflict between the limbic system, which seeks immediate <span class="highlight" data-word="gratification" data-meaning="kepuasan">gratification</span>, and the <span class="highlight" data-word="prefrontal cortex" data-meaning="korteks prefrontal">prefrontal cortex</span> (which is responsible for long-term planning). The limbic system often wins, leading us to <span class="highlight" data-word="procrastinate" data-meaning="menunda-nunda">procrastinate</span> on boring or stressful duties.

To <span class="highlight" data-word="overcome" data-meaning="mengatasi">overcome</span> this habit, experts recommend using <span class="highlight" data-word="strategies" data-meaning="strategi">strategies</span> like the Pomodoro technique — working in short, focused bursts. Breaking tasks into smaller steps also reduces anxiety, helping the prefrontal cortex regain control.`,
      questions: [
        {
          q: 'What is procrastination according to modern psychologists?',
          opts: [
            'A chronic lack of intelligence',
            'An emotional regulation problem',
            'A genetic physical disorder',
            'A simple habit of high-intelligence people'
          ],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'Which brain system is responsible for long-term planning?',
          opts: ['Limbic system', 'Cerebellum', 'Prefrontal cortex', 'Brainstem'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'Why does the limbic system often win in the conflict?',
          opts: [
            'It is physically larger',
            'It seeks immediate gratification',
            'It operates only during sleep',
            'It is controlled by willpower'
          ],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'The word "overcome" is closest in meaning to...',
          opts: ['Accept / Give up to', 'Defeat / Conquer / Manage', 'Double the speed of', 'Ignore completely'],
          answer: 1,
          type: 'vocabulary'
        },
        {
          q: 'What is recommended to help start difficult and stressful tasks?',
          opts: [
            'Waiting until the last minute',
            'Drinking coffee before working',
            'Breaking tasks into smaller steps',
            'Switching to a different job'
          ],
          answer: 2,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r039',
      level: 'english',
      title: 'The Rise of Renewable Energy',
      category: 'Environment',
      content: `The global energy landscape is undergoing a massive <span class="highlight" data-word="transition" data-meaning="transisi/peralihan">transition</span>. As climate concerns grow, nations are shifting from fossil fuels to clean, <span class="highlight" data-word="renewable" data-meaning="terbarukan">renewable</span> energy sources like solar, wind, and <span class="highlight" data-word="geothermal" data-meaning="panas bumi">geothermal</span> power.

Solar panels and wind turbines have become cheaper and more efficient. In many regions, clean energy is now more cost-effective than coal or gas. However, clean energy has a major challenge: <span class="highlight" data-word="intermittency" data-meaning="sifat terputus-putus/ketidakpastian">intermittency</span>. The sun does not always shine, and the wind does not always blow.

To solve this, engineers are developing giant battery storage systems and upgrading the electrical <span class="highlight" data-word="grid" data-meaning="jaringan listrik">grid</span>. If successful, this transition will drastically reduce carbon emissions and secure a cleaner future.`,
      questions: [
        {
          q: 'Which sources are clean alternatives to fossil fuels?',
          opts: [
            'Coal and natural gas',
            'Solar, wind, and geothermal power',
            'Nuclear fusion and kerosene',
            'Wood and charcoal'
          ],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What is the main challenge/disadvantage of solar and wind energy?',
          opts: ['High carbon emissions', 'Extremely high operating costs', 'Intermittency', 'Lack of technology for panels'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What does "intermittency" mean in the context of clean energy?',
          opts: [
            'The energy is too hot to store',
            'The energy source is not continuous or always available',
            'The energy is only produced in oceans',
            'The energy cannot travel through wires'
          ],
          answer: 1,
          type: 'vocabulary'
        },
        {
          q: 'What are engineers developing to solve the energy storage problem?',
          opts: [
            'Bigger wind turbine blades',
            'Giant battery storage systems',
            'More efficient coal plants',
            'Underground cables'
          ],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'The word "grid" in the passage refers to...',
          opts: [
            'A metal barrier',
            'An electrical distribution network',
            'A map coordinates system',
            'A storage box'
          ],
          answer: 1,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r040',
      level: 'english',
      title: 'The Art of Storytelling',
      category: 'Literature',
      content: `Storytelling is a fundamental human activity that dates back to prehistoric cave paintings. Through stories, we share experiences, preserve history, and build social bonds.

Literary scholars have noticed that many stories follow the same basic structure, known as the Hero's Journey <span class="highlight" data-word="archetype" data-meaning="arketipe/pola dasar">archetype</span>, or <span class="highlight" data-word="monomyth" data-meaning="monomit/perjalanan tunggal pahlawan">monomyth</span>. In this structure, a hero leaves their comfort zone, faces trials, and returns with a gift for their community.

Stories have a powerful psychological impact. They trigger the release of chemicals like oxytocin, which enhances <span class="highlight" data-word="empathy" data-meaning="empati/rasa peduli">empathy</span>. When a story achieves emotional <span class="highlight" data-word="resonance" data-meaning="resonansi/gaung emosi">resonance</span> with the audience, it can change beliefs and inspire collective action. Thus, <span class="highlight" data-word="narrative" data-meaning="narasi/cerita">narrative</span> remains our most powerful tool for change.`,
      questions: [
        {
          q: 'What is the primary purpose of storytelling described in the text?',
          opts: [
            'To sell books and gather money',
            'To share experiences, preserve history, and build social bonds',
            'To record physical coordinates of journeys',
            'To teach syntax structure'
          ],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'What structure do many stories from different cultures share?',
          opts: ['The scientific method', 'The Hero\'s Journey or monomyth', 'The dual-process theory', 'Classical economic rules'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'How does storytelling increase empathy?',
          opts: [
            'By forcing logical thinking',
            'By triggering the release of chemicals like oxytocin',
            'By explaining physical rules',
            'By highlighting spelling rules'
          ],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'The word "archetype" most nearly means...',
          opts: [
            'A very old book',
            'A universal pattern or model',
            'A modern writer',
            'A secret room'
          ],
          answer: 1,
          type: 'vocabulary'
        },
        {
          q: 'What does the passage suggest is our most powerful tool for social change?',
          opts: ['Scientific studies', 'Economic tariffs', 'Narrative', 'Advanced shielding'],
          answer: 2,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r041',
      level: 'english',
      title: 'Wonders of Deep-Sea Exploration',
      category: 'Exploration',
      content: `The deep ocean is one of the most hostile environments on Earth. In places like the Mariana <span class="highlight" data-word="trench" data-meaning="palung">trench</span>, the water temperature is near freezing, there is absolute darkness, and the <span class="highlight" data-word="extreme pressure" data-meaning="tekanan ekstrem">extreme pressure</span> is crushing.

Despite these conditions, life thrives in the abyss. Near <span class="highlight" data-word="hydrothermal vents" data-meaning="ventilasi hidrotermal">hydrothermal vents</span> — cracks in the ocean floor that release superheated, mineral-rich water — unique ecosystems exist. Instead of sunlight, these <span class="highlight" data-word="organisms" data-meaning="organisme/makhluk hidup">organisms</span> use chemosynthesis to convert chemicals into energy.

Many deep-sea creatures have developed <span class="highlight" data-word="bioluminescent" data-meaning="pendar hayati/bercahaya sendiri">bioluminescent</span> organs to attract prey or find mates in the dark. Exploring this frontier helps scientists understand the limits of life on Earth and search for life on other planets.`,
      questions: [
        {
          q: 'What makes the deep ocean a hostile environment?',
          opts: [
            'Extreme wind and storms',
            'Freezing temperatures, absolute darkness, and crushing pressure',
            'A lack of minerals and oxygen',
            'The presence of aggressive land predators'
          ],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'How do organisms near hydrothermal vents produce energy without sunlight?',
          opts: ['Photosynthesis', 'Chemosynthesis', 'Thermal conduction', 'Nuclear decay'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What are hydrothermal vents?',
          opts: [
            'Deep trenches under the poles',
            'Cracks in the ocean floor releasing superheated, mineral-rich water',
            'Underwater ice mountains',
            'Artificial research labs'
          ],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'Why do deep-sea creatures use bioluminescence?',
          opts: [
            'To generate physical warmth',
            'To attract prey or find mates in the dark',
            'To communicate with satellites',
            'To scare away the mineral clouds'
          ],
          answer: 1,
          type: 'inference'
        },
        {
          q: 'The word "trench" in the passage refers to...',
          opts: [
            'A shallow beach area',
            'A deep depression or valley on the seafloor',
            'A volcanic mountain top',
            'A wide sand desert'
          ],
          answer: 1,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r042',
      level: 'english',
      title: 'The Great Emu War of 1932',
      category: 'History',
      content: `In 1932, Australia faced an unusual enemy: a population of 20,000 emus. The large, flightless birds had migrated to Western Australia, destroying crops and becoming a massive <span class="highlight" data-word="nuisance" data-meaning="gangguan / hama">nuisance</span> to local farmers.

Desperate for help, the farmers contacted the military. The government <span class="highlight" data-word="deployed" data-meaning="mengerahkan">deployed</span> soldiers armed with machine guns to resolve the situation. However, the emus proved to be surprisingly difficult targets. They ran at high speeds, scattered in small groups, and easily <span class="highlight" data-word="outmaneuvered" data-meaning="dikalahkan secara taktik">outmaneuvered</span> the soldiers.

After several weeks of failed attempts and heavy criticism from the public, the military decided to <span class="highlight" data-word="surrender" data-meaning="menyerah">surrender</span> and withdrew. The emus had won the war, making it one of the most bizarre and hilarious military conflicts in history.`,
      questions: [
        {
          q: 'Why did Western Australia declare war on the emus?',
          opts: [
            'The emus were attacking townspeople',
            'The emus were destroying local farmers\' crops',
            'The government wanted to export emu feathers',
            'The emus were spreading diseases'
          ],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What weapons did the soldiers use in the Emu War?',
          opts: ['Cannons and dynamite', 'Machine guns', 'Nets and traps', 'Pistols and swords'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'Why were the emus difficult targets for the military?',
          opts: [
            'They could fly away quickly',
            'They ran fast, scattered in groups, and outmaneuvered soldiers',
            'They hid underground during the day',
            'Their skin was immune to bullets'
          ],
          answer: 1,
          type: 'inference'
        },
        {
          q: 'What was the final outcome of the Emu War?',
          opts: [
            'The emus were completely eradicated',
            'The military surrendered and withdrew',
            'The government built a giant wall',
            'The farmers successfully tamed the emus'
          ],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'The word "nuisance" in the passage most nearly means...',
          opts: ['A valuable asset', 'A source of trouble or annoyance', 'A beautiful decoration', 'A safe environment'],
          answer: 1,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r043',
      level: 'english',
      title: 'The Ghost Ship: Mary Celeste',
      category: 'Mystery',
      content: `The mystery of the Mary Celeste remains one of maritime history's greatest unsolved riddles. In December 1872, the American merchant brig was found <span class="highlight" data-word="drifting" data-meaning="hanyut / terapung-apung">drifting</span> in the Atlantic Ocean, heading toward the Strait of Gibraltar.

When another ship boarded the Mary Celeste, they discovered it was completely <span class="highlight" data-word="abandoned" data-meaning="ditinggalkan / kosong">abandoned</span>. The captain, his family, and the seven crew members were gone. Strangely, the ship was entirely <span class="highlight" data-word="intact" data-meaning="utuh / tidak rusak">intact</span>, with ample food, water, and cargo. There was no sign of violence or severe storm damage, and the crew's personal items were left behind.

Over the years, historians and sailors have continued to <span class="highlight" data-word="speculate" data-meaning="berspekulasi / menduga">speculate</span> about what happened. Theories range from pirate attacks and sea monsters to sudden leaks and escaping alcohol fumes. Yet, no definitive trace of the passengers has ever been found.`,
      questions: [
        {
          q: 'What was the Mary Celeste doing when it was found?',
          opts: [
            'Sinking rapidly near Spain',
            'Drifting abandoned in the Atlantic Ocean',
            'Trading goods with a British ship',
            'Anchored safely in a harbor'
          ],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What did the boarding crew find strange about the ship?',
          opts: [
            'It was burned to the ground',
            'It was abandoned but completely intact with food and cargo',
            'All the cargo had been stolen',
            'There were wild animals living on it'
          ],
          answer: 1,
          type: 'inference'
        },
        {
          q: 'Which of the following was NOT left behind on the ship?',
          opts: ['Ample food and water', 'The ship\'s cargo', 'The crew\'s personal items', 'The captain and crew'],
          answer: 3,
          type: 'detail'
        },
        {
          q: 'What is the main topic of the passage?',
          opts: [
            'How to sail an American merchant brig',
            'The unsolved mystery of the abandoned Mary Celeste',
            'The life of the captain of the Mary Celeste',
            'A guide to pirate attacks in 1872'
          ],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'The word "speculate" in the text means...',
          opts: [
            'To prove scientifically',
            'To make a guess or form theories without firm evidence',
            'To write a fiction book',
            'To build a new ship'
          ],
          answer: 1,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r044',
      level: 'english',
      title: 'The Tunguska Event of 1908',
      category: 'Incident',
      content: `On June 30, 1908, a massive explosion shook the remote Siberian forests near the Tunguska River. The blast was so powerful that it <span class="highlight" data-word="flattened" data-meaning="meratakan / menumbangkan">flattened</span> over 80 million trees across an area of 800 square miles.

Shockwaves from the <span class="highlight" data-word="epicenter" data-meaning="episentrum / titik pusat ledakan">epicenter</span> were registered as far away as England, and the night sky in Europe was bright enough to read by for several nights. However, when researchers finally reached the site decades later, they found no impact crater or traces of meteorites.

Modern scientists believe the event was caused by an <span class="highlight" data-word="airburst" data-meaning="ledakan di udara">airburst</span> of a stony asteroid or comet, which disintegrated about 5 miles above the surface. The Tunguska event remains the largest recorded impact event in human history, demonstrating the immense <span class="highlight" data-word="devastation" data-meaning="kehancuran / kerusakan parah">devastation</span> space objects can cause.`,
      questions: [
        {
          q: 'What happened near the Tunguska River in 1908?',
          opts: [
            'A massive forest fire broke out',
            'A powerful explosion flattened millions of trees',
            'A large volcano erupted',
            'An earthquake created a deep canyon'
          ],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'Why was the Tunguska event difficult to study at first?',
          opts: [
            'It occurred in a remote Siberian forest and was researched decades later',
            'The explosion was completely silent',
            'All evidence was washed away by a flood',
            'Local residents refused to speak to scientists'
          ],
          answer: 0,
          type: 'inference'
        },
        {
          q: 'What did researchers find unusual about the blast site?',
          opts: [
            'The trees were still standing upright',
            'There was no impact crater or meteorite fragments',
            'The entire forest had turned into sand',
            'A new lake had formed at the center'
          ],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What is the current scientific consensus on the cause of the explosion?',
          opts: [
            'A volcanic eruption under the river',
            'An airburst of a stony asteroid or comet',
            'A secret military weapon test',
            'A lightning strike on oil reserves'
          ],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'The word "devastation" in the text refers to...',
          opts: ['Great destruction and damage', 'Technological progress', 'Scientific research', 'Atmospheric pressure'],
          answer: 0,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r045',
      level: 'english',
      title: 'The Christmas Truce of 1914',
      category: 'History',
      content: `In December 1914, the battles of World War I had been raging for months. The soldiers were exhausted, cold, and stuck in muddy, damp <span class="highlight" data-word="trenches" data-meaning="parit pertahanan">trenches</span>. However, on Christmas Eve, a remarkable event occurred.

German soldiers began decorating their trenches with candles and singing Christmas <span class="highlight" data-word="carols" data-meaning="lagu-lagu natal">carols</span>. British soldiers responded by singing back in English. Soon, soldiers from both sides crossed the freezing mud into <span class="highlight" data-word="no man's land" data-meaning="tanah tak bertuan">no man's land</span>, a dangerous area between trenches.

They agreed to a temporary <span class="highlight" data-word="truce" data-meaning="gencatan senjata">truce</span>. They shook hands, shared food, exchanged gifts, and even played a game of football together. The truce was a brief, beautiful moment of peace in the middle of a brutal war, showing that humanity could still triumph over hatred.`,
      questions: [
        {
          q: 'Where did the WWI soldiers live during the winter of 1914?',
          opts: ['In warm wooden cabins', 'In brick barracks', 'In muddy, damp trenches', 'In underground hotels'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'How did the Christmas Truce begin on Christmas Eve?',
          opts: [
            'A formal agreement was signed by generals',
            'German soldiers sang carols and decorated trenches, and British soldiers responded',
            'A sudden snowstorm forced both sides to hide',
            'The Red Cross ordered a ceasefire'
          ],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What did the soldiers do together in no man\'s land?',
          opts: [
            'They signed a permanent peace treaty',
            'They shared food, exchanged gifts, and played football',
            'They built a joint defense shelter',
            'They planned a retreat'
          ],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What is the main message of the Christmas Truce story?',
          opts: [
            'Military training is inefficient in winter',
            'Humanity and peace could still triumph over hatred and war',
            'Singing carols is important for victory',
            'Football is the best sport for soldiers'
          ],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'The word "truce" in the text means...',
          opts: [
            'A final victory announcement',
            'A temporary agreement to stop fighting',
            'A new type of defense weapon',
            'A festive holiday party'
          ],
          answer: 1,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r046',
      level: 'english',
      title: 'The Antikythera Mechanism',
      category: 'Technology',
      content: `In 1901, divers exploring a Roman-era <span class="highlight" data-word="shipwreck" data-meaning="bangkai kapal karam">shipwreck</span> off the Greek island of Antikythera found a corroded, green lump of bronze. Initially ignored, the artifact turned out to be the Antikythera Mechanism — the world's oldest <span class="highlight" data-word="analog computer" data-meaning="komputer analog">analog computer</span>.

X-ray imaging revealed that the mechanism contained a complex network of over thirty interlocking bronze <span class="highlight" data-word="gears" data-meaning="roda gigi">gears</span>. Built in the late 2nd century BC, it was designed to predict astronomical positions, solar eclipses, and even the cycles of the ancient Olympic Games.

The level of technological sophistication was astonishing, far exceeding anything built for the next 1,500 years. The mechanism proves that ancient civilizations possessed advanced engineering skills that were lost and only rediscovered during the Renaissance.`,
      questions: [
        {
          q: 'Where was the Antikythera Mechanism discovered?',
          opts: [
            'In an ancient temple library',
            'In a Roman-era shipwreck off a Greek island',
            'Under a volcanic ash layer in Italy',
            'At the bottom of the Nile River'
          ],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What makes the Antikythera Mechanism historically significant?',
          opts: [
            'It is the oldest known map of Europe',
            'It is considered the world\'s oldest analog computer',
            'It is the largest bronze artifact ever found',
            'It was built by Plato himself'
          ],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'What was the mechanism designed to do?',
          opts: [
            'Measure the speed of ships',
            'Predict astronomical positions and eclipse cycles',
            'Calculate taxes for the Roman empire',
            'Track military troop movements'
          ],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'Why were scientists astonished by the mechanism\'s gears?',
          opts: [
            'They were made of volcanic stone',
            'Its technological complexity was not matched for another 1,500 years',
            'They were too large to fit in a box',
            'They were decorated with pictures of gods'
          ],
          answer: 1,
          type: 'inference'
        },
        {
          q: 'The word "shipwreck" in the passage refers to...',
          opts: [
            'A port for trading boats',
            'The ruins of a sunken or destroyed ship',
            'A map for sailing across oceans',
            'A special underwater diving gear'
          ],
          answer: 1,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r047',
      level: 'english',
      title: 'The Invention of Cuneiform',
      category: 'History',
      content: `The transition from prehistory to history was marked by the invention of writing. Around 3200 BC, the Sumerians in Mesopotamia developed <span class="highlight" data-word="cuneiform" data-meaning="kuneiform / tulisan paku">cuneiform</span>, which is recognized as the world's earliest writing system.

Initially, cuneiform was not used to write literature, but to keep record of commercial <span class="highlight" data-word="transactions" data-meaning="transaksi / pertukaran barang">transactions</span>. Scribes used sharp reeds to press wedge-shaped signs into wet <span class="highlight" data-word="clay tablets" data-meaning="tablet tanah liat">clay tablets</span>, which were then dried in the sun.

Over centuries, cuneiform evolved from simple pictographs into complex symbols representing sounds and syllables. When scholars finally <span class="highlight" data-word="deciphered" data-meaning="memecahkan / menerjemahkan">deciphered</span> the tablets in the 19th century, it opened a window into the daily life, laws, and literature of ancient Mesopotamia.`,
      questions: [
        {
          q: 'Which civilization developed the cuneiform writing system?',
          opts: ['The ancient Romans', 'The Sumerians', 'The Egyptians', 'The Greeks'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What was the primary purpose of early cuneiform writing?',
          opts: [
            'To write epic poetry and stories',
            'To keep records of commercial trade transactions',
            'To record laws for the kings',
            'To draw maps of Mesopotamia'
          ],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'How did scribes physically create cuneiform writing?',
          opts: [
            'By carving symbols into solid stone walls',
            'By pressing wedge-shaped signs into wet clay tablets',
            'By painting on leather sheets with ink',
            'By stamping metal seals onto papyrus'
          ],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'Why was deciphering the clay tablets in the 19th century important?',
          opts: [
            'It helped discover gold mines',
            'It provided valuable insights into ancient Mesopotamian life and literature',
            'It proved that Sumerians had advanced computers',
            'It resolved current border conflicts'
          ],
          answer: 1,
          type: 'inference'
        },
        {
          q: 'The word "deciphered" in the text most nearly means...',
          opts: [
            'Lost or destroyed',
            'Translated / Solved / Unlocked the meaning of',
            'Copied into a computer database',
            'Sold at a high price'
          ],
          answer: 1,
          type: 'vocabulary'
        }
      ]
    },

    // ── BEGINNER NEW BATCH (r048–r055) ──
    {
      id: 'r048',
      level: 'beginner',
      title: 'A Letter to My Pen Pal',
      category: 'Letter',
      content: `Dear Sofia,

My name is Andi. I am twelve years old. I live in <span class="highlight" data-word="Indonesia" data-meaning="negara di Asia Tenggara">Indonesia</span>. I live with my mother, father, and my younger brother, Doni. Our house is near a big <span class="highlight" data-word="river" data-meaning="sungai">river</span>.

I like playing <span class="highlight" data-word="badminton" data-meaning="bulu tangkis">badminton</span> after school. My <span class="highlight" data-word="favorite" data-meaning="favorit / yang paling disukai">favorite</span> food is fried rice. At school, I study Math, Science, English, and Art. I like Art the most because I love drawing animals.

I want to know more about your country! What do you like to eat? What is your hobby?

Your new friend,
Andi`,
      questions: [
        {
          q: 'How old is Andi?',
          opts: ['Ten years old', 'Eleven years old', 'Twelve years old', 'Thirteen years old'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'Who does Andi live with?',
          opts: ['His grandparents', 'His mother, father, and younger brother', 'His uncle and aunt', 'He lives alone'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'Which subject does Andi like the most?',
          opts: ['Math', 'Science', 'English', 'Art'],
          answer: 3,
          type: 'detail'
        },
        {
          q: 'The word "favorite" means...',
          opts: ['Most disliked', 'Most liked / preferred', 'Most difficult', 'Most expensive'],
          answer: 1,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r049',
      level: 'beginner',
      title: 'School Announcement',
      category: 'Announcement',
      content: `📢 <span class="highlight" data-word="ANNOUNCEMENT" data-meaning="pengumuman">ANNOUNCEMENT</span>

Dear All Students,

We are happy to <span class="highlight" data-word="inform" data-meaning="memberitahu">inform</span> you that our school will hold a Science <span class="highlight" data-word="Fair" data-meaning="pameran / festival">Fair</span> on Friday, 20 July 2025. The event will start at 8:00 AM and end at 12:00 PM in the school hall.

All students from Grade 4 to Grade 6 are <span class="highlight" data-word="required" data-meaning="diwajibkan / diharuskan">required</span> to bring a science project. Projects can be about plants, water, or animals. Students must <span class="highlight" data-word="submit" data-meaning="mengumpulkan / menyerahkan">submit</span> their project titles to the science teacher by Wednesday.

Please be on time. Good luck to all participants!

School Principal`,
      questions: [
        {
          q: 'When will the Science Fair take place?',
          opts: ['Wednesday, 18 July', 'Thursday, 19 July', 'Friday, 20 July', 'Saturday, 21 July'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What time does the event start?',
          opts: ['7:00 AM', '8:00 AM', '9:00 AM', '10:00 AM'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What must students submit to their teacher by Wednesday?',
          opts: ['A drawing', 'A live animal', 'Their project titles', 'An essay'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'The word "required" means...',
          opts: ['Suggested', 'Optional', 'Prohibited', 'Obligatory / Necessary'],
          answer: 3,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r050',
      level: 'beginner',
      title: 'A Shopping List and A Receipt',
      category: 'Practical Text',
      content: `Mia's mother gave her a <span class="highlight" data-word="shopping list" data-meaning="daftar belanjaan">shopping list</span> before going to the market:

🛒 Shopping List:
• 2 kg Rice — Rp 28,000
• 1 liter Cooking Oil — Rp 15,000
• 500g Sugar — Rp 8,000
• 1 dozen <span class="highlight" data-word="Eggs" data-meaning="telur">Eggs</span> — Rp 24,000
• 250g Butter — Rp 18,000

At the market, Mia found that cooking oil was <span class="highlight" data-word="sold out" data-meaning="habis terjual">sold out</span>. She bought everything else. The cashier gave her a <span class="highlight" data-word="receipt" data-meaning="struk / bukti pembayaran">receipt</span>.

Total items purchased: 4
Total cost: Rp 78,000
Mia paid: Rp 100,000
<span class="highlight" data-word="Change" data-meaning="uang kembalian">Change</span>: Rp 22,000`,
      questions: [
        {
          q: 'How many items were on Mia\'s shopping list originally?',
          opts: ['Three', 'Four', 'Five', 'Six'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'Which item could Mia NOT buy?',
          opts: ['Rice', 'Eggs', 'Cooking oil', 'Butter'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'How much change did Mia receive?',
          opts: ['Rp 12,000', 'Rp 20,000', 'Rp 22,000', 'Rp 28,000'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'The word "receipt" is something you receive after...',
          opts: ['Cooking a meal', 'Making a payment', 'Writing a letter', 'Visiting a doctor'],
          answer: 1,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r051',
      level: 'beginner',
      title: 'The Lazy Grasshopper and the Busy Ants',
      category: 'Fable',
      content: `In the summer, a <span class="highlight" data-word="grasshopper" data-meaning="belalang">grasshopper</span> spent his days singing and playing. He saw the ants carrying heavy food to their <span class="highlight" data-word="nest" data-meaning="sarang">nest</span> every day.

"Why do you work so hard?" the grasshopper laughed. "Come, play with me! Summer is wonderful!"

The ants answered, "We are <span class="highlight" data-word="preparing" data-meaning="mempersiapkan">preparing</span> for winter. You should do the same." But the grasshopper just laughed and kept singing.

When winter came, the grasshopper had no food and was very cold and <span class="highlight" data-word="hungry" data-meaning="lapar">hungry</span>. He knocked on the ants' door and asked for food. The ants felt sorry and shared a little, saying, "We hope you have learned your lesson."`,
      questions: [
        {
          q: 'What did the grasshopper do during summer?',
          opts: ['Worked hard', 'Collected food', 'Sang and played', 'Helped the ants'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'Why were the ants carrying food?',
          opts: ['To sell at the market', 'To give to the grasshopper', 'To prepare for winter', 'To build their nest bigger'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What happened to the grasshopper in winter?',
          opts: ['He became rich', 'He had no food and was cold and hungry', 'He went on vacation', 'He found a warm cave'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'The moral of this fable is that...',
          opts: ['Singing is the best hobby', 'You should play while you can', 'Hard work and preparation are important', 'Ants are always right'],
          answer: 2,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r052',
      level: 'beginner',
      title: 'How Plants Grow',
      category: 'Science',
      content: `Plants are living things. They need sunlight, water, and <span class="highlight" data-word="soil" data-meaning="tanah">soil</span> to grow. The tiny beginning of a plant is called a <span class="highlight" data-word="seed" data-meaning="biji">seed</span>.

First, you plant the seed in the soil. Then, you water it every day. After a few days, a small <span class="highlight" data-word="sprout" data-meaning="kecambah / tunas">sprout</span> appears above the ground. Slowly, the sprout grows bigger and becomes a plant. The plant grows leaves and then flowers.

Plants are very important. They give us food, clean air, and <span class="highlight" data-word="shade" data-meaning="keteduhan">shade</span>. Some plants are used as medicine. We must take good care of plants because they help us live.`,
      questions: [
        {
          q: 'What are the three things plants need to grow?',
          opts: ['Salt, water, and wind', 'Sunlight, water, and soil', 'Soil, light, and animals', 'Ice, air, and food'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What appears above ground after watering the seed?',
          opts: ['A flower', 'A leaf', 'A sprout', 'A root'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What is the word for the tiny beginning of a plant?',
          opts: ['Leaf', 'Seed', 'Root', 'Trunk'],
          answer: 1,
          type: 'vocabulary'
        },
        {
          q: 'According to the text, why are plants important?',
          opts: ['They give us food, clean air, and shade', 'They make the sky blue', 'They produce electricity', 'They teach us music'],
          answer: 0,
          type: 'main_idea'
        }
      ]
    },
    {
      id: 'r053',
      level: 'beginner',
      title: 'The Boy Who Cried Wolf',
      category: 'Fable',
      content: `Once there was a young <span class="highlight" data-word="shepherd" data-meaning="penggembala">shepherd</span> boy who watched over a flock of sheep in the hills. He was very bored, so one day he <span class="highlight" data-word="shouted" data-meaning="berteriak">shouted</span>, "Wolf! Wolf! The wolf is eating the sheep!"

The villagers ran up to help, but they found no wolf. The boy laughed at them. He did this again the next day and the same thing happened.

Then, one day, a real wolf came. The boy shouted, "Wolf! Wolf!" this time, but nobody came. The villagers thought he was <span class="highlight" data-word="lying" data-meaning="berbohong">lying</span> again. The wolf ate all his sheep.

The lesson: Nobody <span class="highlight" data-word="believes" data-meaning="mempercayai">believes</span> a liar, even when he tells the truth.`,
      questions: [
        {
          q: 'Why did the shepherd boy cry wolf the first time?',
          opts: ['A wolf really attacked', 'He was bored', 'He wanted food', 'He was lost'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What happened when a real wolf came?',
          opts: ['The villagers came quickly', 'The wolf ran away', 'Nobody came to help', 'The boy scared the wolf away'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'The word "shepherd" means...',
          opts: ['A baker', 'A fisherman', 'A person who takes care of sheep', 'A soldier'],
          answer: 2,
          type: 'vocabulary'
        },
        {
          q: 'What is the lesson of this fable?',
          opts: ['Wolves are dangerous animals', 'Villagers should always run when they hear a shout', 'A person who lies loses the trust of others', 'Sheep are hard to protect'],
          answer: 2,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r054',
      level: 'beginner',
      title: 'A Day in the Rain',
      category: 'Narrative',
      content: `One afternoon, dark clouds filled the sky. It started to <span class="highlight" data-word="pour" data-meaning="hujan deras">pour</span> just as Lea was walking home from school. She did not have an <span class="highlight" data-word="umbrella" data-meaning="payung">umbrella</span>.

Lea ran under a big tree to take <span class="highlight" data-word="shelter" data-meaning="berlindung / tempat berteduh">shelter</span>. An old woman with an umbrella appeared and stood next to her. "Come, share my umbrella, child," the woman said kindly.

Together they walked slowly down the street. The rain made beautiful puddles, and Lea jumped over them, laughing. When Lea finally reached home, she was still a little wet, but her heart felt warm and <span class="highlight" data-word="grateful" data-meaning="berterima kasih">grateful</span>.`,
      questions: [
        {
          q: 'Why did Lea run under a tree?',
          opts: ['She was tired', 'She saw a friend', 'She needed shelter from the rain', 'She dropped her bag'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'Who helped Lea during the rain?',
          opts: ['A young girl', 'A teacher', 'An old woman', 'A shopkeeper'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'How did Lea feel at the end of the story?',
          opts: ['Angry and cold', 'Warm and grateful', 'Sad and lonely', 'Excited and hungry'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'The word "grateful" means...',
          opts: ['Feeling great anger', 'Feeling very sad', 'Feeling thankful', 'Feeling scared'],
          answer: 2,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r055',
      level: 'beginner',
      title: 'Robots in Our Life',
      category: 'Technology',
      content: `A <span class="highlight" data-word="robot" data-meaning="robot">robot</span> is a machine that can do jobs. Some robots are very simple. They can clean the floor or water the garden. Other robots are very smart. They can even talk and answer questions!

In <span class="highlight" data-word="hospitals" data-meaning="rumah sakit">hospitals</span>, robots help doctors to do <span class="highlight" data-word="operations" data-meaning="operasi">operations</span>. In <span class="highlight" data-word="factories" data-meaning="pabrik">factories</span>, robots build cars. Robots do not get tired or hungry. They can work all day and all night.

Some people are worried that robots will take their jobs. But many <span class="highlight" data-word="scientists" data-meaning="ilmuwan">scientists</span> say robots will help people do better work, not replace them.`,
      questions: [
        {
          q: 'What can simple robots do?',
          opts: ['Do operations', 'Build cars', 'Clean the floor or water the garden', 'Answer difficult questions'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'Where do robots help doctors?',
          opts: ['At school', 'In hospitals', 'In factories', 'In supermarkets'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What advantage do robots have over human workers?',
          opts: ['They can think like humans', 'They do not get tired or hungry', 'They earn money', 'They can drive cars'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What do many scientists say about robots and jobs?',
          opts: ['Robots will destroy all jobs', 'Robots will help people do better work', 'Robots are dangerous for factories', 'People should fear robots'],
          answer: 1,
          type: 'inference'
        }
      ]
    },

    // ── ENGLISH NEW BATCH (r056–r062) ──
    {
      id: 'r056',
      level: 'english',
      title: 'Reading a Bar Chart: Global Smartphone Usage',
      category: 'Data / Chart',
      content: `The following passage describes data from a bar chart on global smartphone usage by age group in 2024.

According to the chart, the 18–34 age group has the highest smartphone <span class="highlight" data-word="penetration" data-meaning="penetrasi / tingkat penggunaan">penetration</span> rate at 98%, followed by the 35–54 age group at 89%. The 55–74 age group shows a significantly lower rate of 61%, while adults aged 75 and above have the lowest usage at only 34%.

The data reveals a clear <span class="highlight" data-word="correlation" data-meaning="korelasi / hubungan">correlation</span> between age and smartphone adoption. Younger generations, who grew up as "<span class="highlight" data-word="digital natives" data-meaning="generasi yang tumbuh besar dengan teknologi digital">digital natives</span>," are more <span class="highlight" data-word="accustomed" data-meaning="terbiasa">accustomed</span> to technology. Meanwhile, older adults may face barriers such as unfamiliar interfaces and physical difficulties reading small screens.

Interestingly, the gap between the 35–54 and 18–34 groups is only 9%, suggesting that <span class="highlight" data-word="middle-aged" data-meaning="paruh baya">middle-aged</span> adults have widely <span class="highlight" data-word="embraced" data-meaning="menerima / mengadopsi">embraced</span> smartphone technology in recent years.`,
      questions: [
        {
          q: 'Which age group has the highest smartphone penetration rate?',
          opts: ['35–54', '55–74', '18–34', '75 and above'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What is the smartphone usage rate for adults aged 75 and above?',
          opts: ['61%', '34%', '89%', '45%'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'According to the passage, what is one reason older adults use smartphones less?',
          opts: ['They prefer computers', 'They are too busy working', 'They face unfamiliar interfaces and difficulty reading small screens', 'They are not allowed to own phones'],
          answer: 2,
          type: 'inference'
        },
        {
          q: 'The word "correlation" in the passage means...',
          opts: ['A cause and effect relationship', 'A mutual connection or relationship between two things', 'A mathematical formula', 'An experimental result'],
          answer: 1,
          type: 'vocabulary'
        },
        {
          q: 'What does the small gap between the 18–34 and 35–54 groups suggest?',
          opts: ['Young people no longer use smartphones', 'Middle-aged adults have widely adopted smartphone technology', 'The data was recorded incorrectly', 'Both groups use the same phone models'],
          answer: 1,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r057',
      level: 'english',
      title: 'The Rise of Urban Gardening',
      category: 'Lifestyle',
      content: `As cities become more <span class="highlight" data-word="densely" data-meaning="padat / secara padat">densely</span> populated, residents are increasingly turning to urban gardening as a way to reconnect with nature and improve their quality of life. Rooftop gardens, community plots, and balcony planters are now <span class="highlight" data-word="commonplace" data-meaning="hal yang umum / biasa">commonplace</span> in major cities worldwide.

Beyond <span class="highlight" data-word="aesthetics" data-meaning="estetika / keindahan visual">aesthetics</span>, urban gardening offers substantial practical benefits. Growing one's own vegetables reduces grocery bills and limits the carbon <span class="highlight" data-word="footprint" data-meaning="jejak karbon">footprint</span> associated with food transportation. Studies have shown that gardening also reduces stress and improves mental well-being.

However, urban gardening presents challenges. Limited space, soil <span class="highlight" data-word="contamination" data-meaning="kontaminasi / pencemaran">contamination</span>, and lack of sunlight in dense city environments are significant <span class="highlight" data-word="obstacles" data-meaning="hambatan / rintangan">obstacles</span>. Despite these issues, passionate gardeners continue to innovate, using hydroponics and vertical farming techniques to maximize limited resources.`,
      questions: [
        {
          q: 'What is the main topic of this passage?',
          opts: ['The dangers of living in cities', 'Urban gardening: benefits and challenges', 'How to grow vegetables in a pot', 'Green architecture design'],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'What are two practical benefits of urban gardening mentioned?',
          opts: ['Cleaner streets and better traffic', 'Reduced grocery bills and lower carbon footprint', 'More rain and cleaner air', 'Better exercise and cheaper rent'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What is one challenge of urban gardening?',
          opts: ['Too much sunlight', 'Soil contamination and limited space', 'Difficulty buying seeds', 'No interest from city residents'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'The word "obstacles" most nearly means...',
          opts: ['Opportunities', 'Advantages', 'Barriers or difficulties', 'Goals'],
          answer: 2,
          type: 'vocabulary'
        },
        {
          q: 'What technique do urban gardeners use to address limited space?',
          opts: ['Moving to rural areas', 'Hydroponics and vertical farming', 'Renting larger apartments', 'Buying land outside the city'],
          answer: 1,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r058',
      level: 'english',
      title: 'A Hotel Review',
      category: 'Review',
      content: `⭐⭐⭐⭐☆ — "A Wonderful Stay with Minor Issues"
Reviewed by: David K. | Date: June 2025

I recently stayed at The Grand Paloma Hotel for five nights during a business trip. Overall, my experience was <span class="highlight" data-word="exceptional" data-meaning="luar biasa / sangat baik">exceptional</span> and I would <span class="highlight" data-word="highly recommend" data-meaning="sangat merekomendasikan">highly recommend</span> this hotel to both tourists and business travelers.

The check-in process was <span class="highlight" data-word="seamless" data-meaning="mulus / tanpa hambatan">seamless</span>, and the staff were incredibly friendly and professional. My room on the 14th floor offered a <span class="highlight" data-word="stunning" data-meaning="sangat menakjubkan / memukau">stunning</span> view of the harbor. The bed was comfortable and the in-room Wi-Fi was fast.

The hotel's restaurant, Paloma Bistro, served a large and diverse <span class="highlight" data-word="buffet" data-meaning="prasmanan">buffet</span> for breakfast, which included both local and international dishes. The coffee was excellent.

My only complaint is that the swimming pool was closed for <span class="highlight" data-word="maintenance" data-meaning="perawatan / pemeliharaan">maintenance</span> for two of the five nights I stayed. I hope this is resolved before my next visit. Despite this minor issue, The Grand Paloma remains my top choice in this city.`,
      questions: [
        {
          q: 'What is the main purpose of this text?',
          opts: ['To advertise the hotel', 'To share a guest\'s personal experience of the hotel', 'To complain about the hotel service', 'To compare different hotels'],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'How long did the reviewer stay at The Grand Paloma?',
          opts: ['Three nights', 'Four nights', 'Five nights', 'One week'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What was the reviewer\'s complaint?',
          opts: ['The staff were unfriendly', 'The Wi-Fi was too slow', 'The swimming pool was closed for maintenance', 'The food was not good'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'The word "seamless" in the review means...',
          opts: ['Difficult and slow', 'Smooth and without problems', 'Very loud', 'Extremely cheap'],
          answer: 1,
          type: 'vocabulary'
        },
        {
          q: 'Overall, how does the reviewer feel about the hotel?',
          opts: ['Very disappointed', 'Neutral — neither positive nor negative', 'Mostly positive despite a minor issue', 'Completely negative'],
          answer: 2,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r059',
      level: 'english',
      title: 'The Minimum Wage Debate',
      category: 'Opinion / Editorial',
      content: `The debate over raising the <span class="highlight" data-word="minimum wage" data-meaning="upah minimum">minimum wage</span> continues to divide economists, politicians, and business owners. Supporters argue that a higher minimum wage is essential to lift working-class families out of poverty and reduce income <span class="highlight" data-word="inequality" data-meaning="ketimpangan">inequality</span>.

<span class="highlight" data-word="Proponents" data-meaning="pendukung / penggagas">Proponents</span> point to studies suggesting that higher wages increase worker morale, reduce employee <span class="highlight" data-word="turnover" data-meaning="pergantian karyawan">turnover</span>, and boost consumer spending. They argue that when low-income workers earn more, they spend more — <span class="highlight" data-word="stimulating" data-meaning="menstimulasi / merangsang">stimulating</span> local businesses and the broader economy.

Critics, however, warn that forcing employers to pay higher wages could lead to <span class="highlight" data-word="layoffs" data-meaning="PHK / pemecatan massal">layoffs</span>, reduced working hours, or businesses moving to automated systems. Small businesses in particular may struggle to absorb the increased costs.

Ultimately, the effectiveness of a minimum wage increase depends on local economic conditions. A blanket national policy may benefit some workers while <span class="highlight" data-word="inadvertently" data-meaning="tanpa sengaja / tidak disengaja">inadvertently</span> harming others.`,
      questions: [
        {
          q: 'What is the main issue discussed in this passage?',
          opts: ['How businesses can save money on wages', 'Arguments for and against raising the minimum wage', 'Why employees leave their jobs', 'The history of labor laws'],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'Which of these is a benefit mentioned by supporters of higher minimum wages?',
          opts: ['Reduced tax revenue', 'More automation in factories', 'Increased consumer spending', 'Cheaper production costs'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What concern do critics raise about raising the minimum wage?',
          opts: ['Workers will become lazy', 'Businesses might turn to layoffs or automation', 'Prices of goods will fall too fast', 'Workers will earn too much money'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'The word "inadvertently" means...',
          opts: ['Intentionally', 'Without intending to / accidentally', 'Quickly and efficiently', 'With careful planning'],
          answer: 1,
          type: 'vocabulary'
        },
        {
          q: 'What does the author suggest about a blanket national minimum wage policy?',
          opts: ['It will solve all economic problems', 'It is always the best solution', 'Its effectiveness varies depending on local economic conditions', 'It is harmful to all workers'],
          answer: 2,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r060',
      level: 'english',
      title: 'The Mysterious Lake of Stars',
      category: 'Fantasy',
      content: `High in the mountains of the forgotten land of Elden, there was a lake called the Lake of Stars. Every night, the water would <span class="highlight" data-word="shimmer" data-meaning="berkilauan">shimmer</span> with thousands of silver lights, as if the entire night sky had been captured beneath its surface.

Legend said that anyone who bathed in the lake at the stroke of midnight would be granted a single <span class="highlight" data-word="glimpse" data-meaning="sekilas pandang / penampakan singkat">glimpse</span> of their future. But the journey to reach the lake was <span class="highlight" data-word="treacherous" data-meaning="berbahaya / tidak bisa dipercaya">treacherous</span>: icy cliffs, singing <span class="highlight" data-word="sirens" data-meaning="siren / makhluk mitologi yang menggoda">sirens</span>, and riddles from stone guardians stood in the way.

A young mapmaker named Elara decided to find the lake to learn if her missing brother was still alive. She solved the guardians' riddles with words of truth, <span class="highlight" data-word="resisted" data-meaning="menolak / bertahan">resisted</span> the sirens' songs by filling her ears with wax, and climbed the frozen cliffs with iron hooks. At midnight, she gazed into the lake. For just a moment, she saw her brother, laughing and safe, in a distant coastal city.`,
      questions: [
        {
          q: 'What makes the Lake of Stars unique?',
          opts: ['It is the deepest lake in the world', 'It shimmers with silver lights at night', 'It changes color every season', 'It is filled with magical fish'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What does the legend say a person will receive if they bathe at midnight?',
          opts: ['Immortality', 'A pot of gold', 'A glimpse of their future', 'Superhuman strength'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'How did Elara resist the sirens\' song?',
          opts: ['She sang louder than them', 'She wore a special helmet', 'She filled her ears with wax', 'She ran past them quickly'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'The word "treacherous" describes a journey that is...',
          opts: ['Easy and pleasant', 'Very dangerous and difficult', 'Extremely boring', 'Very short'],
          answer: 1,
          type: 'vocabulary'
        },
        {
          q: 'What can be inferred about Elara\'s character?',
          opts: ['She gave up easily when faced with difficulty', 'She was clever, brave, and determined', 'She was afraid of heights and water', 'She did not really care about her brother'],
          answer: 1,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r061',
      level: 'english',
      title: 'News Report: Flooding in Central Java',
      category: 'News Report',
      content: `📰 <span class="highlight" data-word="BREAKING NEWS" data-meaning="berita terkini">BREAKING NEWS</span> — CENTRAL JAVA FLOODING UPDATE

SEMARANG, June 12 — Heavy <span class="highlight" data-word="monsoon" data-meaning="musim hujan / monsun">monsoon</span> rains have caused severe flooding across several <span class="highlight" data-word="districts" data-meaning="kecamatan / distrik">districts</span> in Central Java, leaving thousands of residents <span class="highlight" data-word="displaced" data-meaning="terpaksa mengungsi">displaced</span>.

According to data from the National Disaster Management Agency (BNPB), more than 12,000 residents have been evacuated to <span class="highlight" data-word="temporary" data-meaning="sementara">temporary</span> shelters in schools and government buildings. Three people have been reported missing.

Local authorities say the flooding was worsened by clogged <span class="highlight" data-word="drainage" data-meaning="saluran pembuangan air">drainage</span> systems and deforestation in the upstream areas of the Serayu River. Rescue teams have been working around the clock to reach <span class="highlight" data-word="isolated" data-meaning="terisolasi / terpencil">isolated</span> communities.

The government has <span class="highlight" data-word="pledged" data-meaning="berjanji / berkomitmen">pledged</span> immediate aid, including food packages, clean water, and medical supplies.`,
      questions: [
        {
          q: 'What is the main cause of the flooding described in the report?',
          opts: ['An earthquake', 'Heavy monsoon rains', 'A broken dam', 'A tsunami'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'How many residents have been evacuated according to BNPB?',
          opts: ['More than 8,000', 'More than 10,000', 'More than 12,000', 'More than 15,000'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What two factors worsened the flooding?',
          opts: ['Earthquakes and fires', 'Clogged drainage and deforestation', 'Strong winds and drought', 'Broken bridges and dams'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'The word "displaced" in the report means...',
          opts: ['Moved away from their homes', 'Injured by floodwater', 'Receiving medical help', 'Reported missing'],
          answer: 0,
          type: 'vocabulary'
        },
        {
          q: 'What can be inferred about the affected communities?',
          opts: ['They are not in need of any help', 'Some are hard to reach and need urgent assistance', 'They have prepared well for flooding', 'The government has fully solved the problem'],
          answer: 1,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r062',
      level: 'english',
      title: 'The Science of Dreams',
      category: 'Science',
      content: `Why do we dream? Scientists have studied this question for decades, but the answer remains elusive. Dreams occur primarily during <span class="highlight" data-word="REM" data-meaning="Rapid Eye Movement — tahap tidur aktif">REM</span> (Rapid Eye Movement) sleep, when brain activity is surprisingly similar to the waking state.

One popular theory, proposed by Sigmund Freud, suggests that dreams represent <span class="highlight" data-word="suppressed" data-meaning="yang ditekan / disembunyikan">suppressed</span> desires and unconscious thoughts. Modern neuroscientists, however, tend to favor the "memory <span class="highlight" data-word="consolidation" data-meaning="konsolidasi / pemantapan">consolidation</span>" theory, which suggests that dreaming helps the brain process and store important experiences from the day.

Another theory, the "threat simulation" hypothesis, proposes that dreaming evolved as a way to <span class="highlight" data-word="rehearse" data-meaning="berlatih / melatih">rehearse</span> responses to dangerous situations. This would explain why nightmares — frightening, stressful dreams — are so common.

Regardless of the cause, research shows that <span class="highlight" data-word="depriving" data-meaning="merampas / mencabut">depriving</span> a person of REM sleep leads to cognitive problems, irritability, and difficulty concentrating, suggesting that dreaming is more than just entertainment — it is essential.`,
      questions: [
        {
          q: 'During which sleep stage do dreams primarily occur?',
          opts: ['Deep sleep', 'REM sleep', 'Light sleep', 'NREM sleep'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What did Sigmund Freud believe dreams represent?',
          opts: ['Future events', 'Random brain signals', 'Suppressed desires and unconscious thoughts', 'Memories of past lives'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'According to the "threat simulation" theory, dreaming evolved to...',
          opts: ['Entertain the brain at night', 'Help us plan our work schedule', 'Rehearse responses to dangerous situations', 'Store food memories'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'The word "depriving" in the final paragraph means...',
          opts: ['Adding more of something', 'Removing or denying someone of something', 'Studying deeply', 'Encouraging someone'],
          answer: 1,
          type: 'vocabulary'
        },
        {
          q: 'What does the research on REM sleep deprivation suggest about dreaming?',
          opts: ['Dreaming is unnecessary for health', 'Dreaming is a sign of mental illness', 'Dreaming is essential for cognitive function', 'Dreaming should be avoided'],
          answer: 2,
          type: 'inference'
        }
      ]
    },

    // ── TOEFL NEW BATCH (r063–r069) ──
    {
      id: 'r063',
      level: 'toefl',
      title: 'Interpreting Research Data: Global CO₂ Emissions',
      category: 'Academic / Data',
      content: `The following passage is based on a hypothetical dataset published by the International Energy Agency (IEA).

According to Table 1, global CO₂ emissions reached a record high of 36.8 gigatonnes (Gt) in 2023, a 1.1% increase from the previous year. Emissions from the energy sector remained the largest contributor, accounting for approximately 73% of total global output. The transportation sector followed at 16%, with industrial processes and agriculture contributing the remaining 11%.

Figure 2 illustrates a diverging trend between developed and developing nations. While emissions in OECD countries — primarily North America and the European Union — declined by 2.3% in 2023, non-OECD nations collectively increased their output by 4.7%, driven largely by economic expansion in Southeast Asia and sub-Saharan Africa.

Critics argue that the current rate of renewable energy <span class="highlight" data-word="deployment" data-meaning="penerapan / penggelaran">deployment</span> is insufficient to <span class="highlight" data-word="offset" data-meaning="mengimbangi / mengompensasi">offset</span> this growth. The IEA projects that without accelerated policy action, emissions from non-OECD nations will surpass the combined total of all developed countries by 2031. This data underscores the urgency of technology transfer and climate finance mechanisms to support green transitions in developing economies.`,
      questions: [
        {
          q: 'According to the passage, which sector is the largest contributor to global CO₂ emissions?',
          opts: ['Transportation', 'Agriculture', 'Industrial processes', 'Energy sector'],
          answer: 3,
          type: 'detail'
        },
        {
          q: 'What trend is described in Figure 2 regarding OECD versus non-OECD countries?',
          opts: ['Both groups increased their emissions at the same rate', 'OECD countries increased while non-OECD countries decreased', 'OECD countries declined while non-OECD countries increased sharply', 'All nations decreased emissions in 2023'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What does the IEA project will happen by 2031 without accelerated policy action?',
          opts: ['Renewable energy will fully replace fossil fuels', 'Non-OECD emissions will surpass the combined total of all developed countries', 'CO₂ emissions will naturally decline', 'All economies will reach carbon neutrality'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'The word "offset" as used in the passage means...',
          opts: ['To directly match or counterbalance the effect of something', 'To ignore a problem completely', 'To increase the rate of emissions', 'To calculate the total amount of carbon'],
          answer: 0,
          type: 'vocabulary'
        },
        {
          q: 'What can be inferred about the relationship between economic growth and CO₂ emissions in developing nations?',
          opts: ['Economic growth in developing nations leads to decreased emissions', 'Economic expansion is a significant driver of increased CO₂ in non-OECD countries', 'Developing nations are already carbon-neutral', 'There is no connection between economic growth and emissions'],
          answer: 1,
          type: 'inference'
        },
        {
          q: 'What does the author suggest is necessary to support green transitions in developing economies?',
          opts: ['Restricting economic growth in Southeast Asia', 'Implementing global tariffs on fossil fuels', 'Technology transfer and climate finance mechanisms', 'Building more nuclear power plants immediately'],
          answer: 2,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r064',
      level: 'toefl',
      title: 'The Neuroscience of Creativity',
      category: 'Academic',
      content: `For centuries, creativity was considered an <span class="highlight" data-word="ephemeral" data-meaning="sementara / tidak abadi">ephemeral</span> divine gift — mysterious and beyond scientific understanding. However, modern neuroscience has begun to <span class="highlight" data-word="demystify" data-meaning="mengungkap misteri / menghilangkan aura misteri">demystify</span> the creative process by mapping its neural <span class="highlight" data-word="substrates" data-meaning="substrat / dasar biologis">substrates</span>.

Brain imaging studies have revealed that creative thinking is not localized in a single region but rather emerges from the dynamic interplay of three large-scale networks: the Default Mode Network (DMN), associated with imagination and spontaneous thought; the Executive Control Network (ECN), responsible for focused attention and evaluation; and the Salience Network, which modulates the switching between the other two.

Crucially, research by Beaty et al. (2016) demonstrated that highly creative individuals show greater <span class="highlight" data-word="functional connectivity" data-meaning="konektivitas fungsional">functional connectivity</span> between the DMN and the ECN — two networks that, in most individuals, are <span class="highlight" data-word="anti-correlated" data-meaning="berkorelasi terbalik">anti-correlated</span> (meaning they typically inhibit each other). This finding suggests that creative expertise involves the unusual ability to simultaneously engage both spontaneous and controlled cognition.

These insights carry significant <span class="highlight" data-word="pedagogical" data-meaning="pedagogis / berkaitan dengan pengajaran">pedagogical</span> implications, suggesting that educational systems should prioritize open-ended, exploratory tasks that exercise both networks concurrently, rather than relying solely on rote memorization.`,
      questions: [
        {
          q: 'What is the central argument of this passage?',
          opts: ['Creativity is a divine gift that cannot be studied scientifically', 'Modern neuroscience is uncovering the neural basis of creativity', 'Only DMN activity is responsible for creative thinking', 'Creative individuals have larger brains than average'],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'According to the passage, which networks are involved in creativity?',
          opts: ['Only the Default Mode Network', 'Only the Executive Control Network and Salience Network', 'The DMN, ECN, and Salience Network working together', 'The visual cortex and prefrontal lobe'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What did Beaty et al. (2016) find about highly creative individuals?',
          opts: ['They use less brain energy during creative tasks', 'They show greater functional connectivity between DMN and ECN', 'Their brains show less activity during imagination', 'They rely exclusively on the Salience Network'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'The word "anti-correlated" in the passage means that these two networks...',
          opts: ['Work together efficiently at all times', 'Typically suppress or inhibit each other', 'Have identical functions', 'Are located in the same brain region'],
          answer: 1,
          type: 'vocabulary'
        },
        {
          q: 'What educational implication does the author derive from this neuroscientific research?',
          opts: ['Students should focus exclusively on memorizing facts', 'Open-ended, exploratory tasks that exercise both networks should be prioritized', 'Only science and math are important for cognitive development', 'Creative tasks should be eliminated from formal education'],
          answer: 1,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r065',
      level: 'toefl',
      title: 'Microplastics and Human Health: An Emerging Crisis',
      category: 'Academic',
      content: `The discovery of microplastics — plastic particles smaller than 5 millimeters — in virtually every corner of the Earth's ecosystems has raised profound concerns about their impact on human health. Recent studies have detected microplastics in human blood, lungs, placentas, and even breast milk, suggesting <span class="highlight" data-word="pervasive" data-meaning="meresap / tersebar luas">pervasive</span> systemic exposure.

While much remains unknown about the full health consequences, preliminary evidence indicates several mechanisms of potential harm. Certain plastic <span class="highlight" data-word="polymers" data-meaning="polimer">polymers</span> are associated with endocrine <span class="highlight" data-word="disruption" data-meaning="gangguan / disruksi">disruption</span>, meaning they can interfere with hormonal signaling pathways. Chemical <span class="highlight" data-word="additives" data-meaning="bahan tambahan">additives</span> in plastics, including phthalates and bisphenol A (BPA), are classified as potential <span class="highlight" data-word="carcinogens" data-meaning="karsinogen / pemicu kanker">carcinogens</span> and have been linked to developmental abnormalities.

The challenge of addressing microplastic pollution is <span class="highlight" data-word="formidable" data-meaning="sangat besar / tangguh">formidable</span>. Unlike many contaminants, microplastics are not <span class="highlight" data-word="biodegradable" data-meaning="dapat terurai secara biologis">biodegradable</span> and can persist in the environment for hundreds of years. Current wastewater treatment technologies capture approximately 70–80% of microplastics, leaving a significant fraction to enter waterways and the food chain.

Regulatory responses have been slow, prompting scientists to call for an international <span class="highlight" data-word="moratorium" data-meaning="moratorium / penghentian sementara">moratorium</span> on single-use plastics and accelerated investment in biodegradable alternatives.`,
      questions: [
        {
          q: 'The main concern raised in this passage is...',
          opts: ['The cost of plastic production globally', 'The pervasive presence of microplastics and their potential harm to human health', 'The economic effects of banning single-use plastic', 'How wastewater treatment plants are built'],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'Where have microplastics been detected in the human body?',
          opts: ['Only in the bloodstream', 'In blood, lungs, placentas, and breast milk', 'Only in the digestive system', 'In bones and teeth only'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What does "endocrine disruption" refer to in the context of the passage?',
          opts: ['A process that repairs damaged organs', 'Interference with the body\'s hormonal signaling pathways', 'The breakdown of plastic in the environment', 'An allergic reaction to water'],
          answer: 1,
          type: 'vocabulary'
        },
        {
          q: 'What percentage of microplastics do current wastewater treatment technologies capture?',
          opts: ['About 30–40%', 'About 50–60%', 'About 70–80%', 'Approximately 95%'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'It can be inferred from the passage that the author believes...',
          opts: ['Current regulations are sufficient to address microplastic pollution', 'International action and investment in alternatives are urgently needed', 'Microplastics pose no significant risk to human health', 'The problem will resolve itself naturally over time'],
          answer: 1,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r066',
      level: 'toefl',
      title: 'The Columbian Exchange and Its Global Impact',
      category: 'Academic',
      content: `The Columbian Exchange refers to the <span class="highlight" data-word="unprecedented" data-meaning="belum pernah terjadi sebelumnya">unprecedented</span> transfer of plants, animals, diseases, and peoples between the Americas and the Old World following Christopher Columbus's 1492 voyage. This biological and cultural exchange had <span class="highlight" data-word="transformative" data-meaning="transformatif / mengubah secara mendasar">transformative</span> consequences for human civilization, reshaping agricultural systems, population dynamics, and global trade patterns.

Among the most significant biological transfers were crops such as maize, potatoes, tomatoes, and cacao from the New World, which <span class="highlight" data-word="subsequently" data-meaning="selanjutnya / kemudian">subsequently</span> became dietary staples across Europe, Africa, and Asia. The potato, in particular, is credited with fueling population growth in Ireland, northern Europe, and parts of the Middle East during the 18th and 19th centuries.

Conversely, the Old World introduced wheat, rice, horses, cattle, and <span class="highlight" data-word="devastating" data-meaning="sangat merusak">devastating</span> infectious diseases — most notably smallpox — to the Americas. Indigenous populations, lacking <span class="highlight" data-word="immunity" data-meaning="kekebalan">immunity</span> to European diseases, suffered catastrophic demographic collapse. Historians estimate that up to 90% of the pre-contact indigenous population perished within a century.

The Columbian Exchange thus represents a defining moment in world history — a process that simultaneously generated unprecedented agricultural productivity in some regions while causing one of history's greatest humanitarian <span class="highlight" data-word="catastrophes" data-meaning="bencana / malapetaka">catastrophes</span>.`,
      questions: [
        {
          q: 'The passage primarily discusses...',
          opts: ['Christopher Columbus\'s biography', 'The causes of the Black Death in Europe', 'The global consequences of the Columbian Exchange', 'How potatoes were cultivated in Ireland'],
          answer: 2,
          type: 'main_idea'
        },
        {
          q: 'Which crops were transferred FROM the New World to the Old World?',
          opts: ['Wheat, rice, and cattle', 'Maize, potatoes, and tomatoes', 'Smallpox and horses', 'Coffee and spices'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What role did the potato play after its introduction to Europe?',
          opts: ['It caused widespread famine', 'It was rejected by most European cultures', 'It fueled population growth in several regions', 'It replaced wheat as the main grain crop immediately'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'The word "immunity" in the passage means...',
          opts: ['The ability to resist disease', 'Extreme physical strength', 'Aggressive military force', 'Legal protection from punishment'],
          answer: 0,
          type: 'vocabulary'
        },
        {
          q: 'It can be inferred that the author views the Columbian Exchange as...',
          opts: ['An entirely positive event for all involved', 'A completely destructive event', 'A complex event with both highly beneficial and deeply tragic consequences', 'An event of no significant long-term impact'],
          answer: 2,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r067',
      level: 'toefl',
      title: 'Urban Heat Islands and Climate Mitigation',
      category: 'Academic',
      content: `An urban heat island (UHI) is a metropolitan area that is measurably warmer than its surrounding rural counterparts, primarily due to human activities. The key mechanisms driving this effect include the <span class="highlight" data-word="prevalence" data-meaning="prevalensi / keberadaan yang dominan">prevalence</span> of dark, <span class="highlight" data-word="impervious" data-meaning="tidak tembus / tidak dapat diresapi">impervious</span> surfaces — such as asphalt roads and concrete buildings — which absorb and <span class="highlight" data-word="re-radiate" data-meaning="memancarkan kembali">re-radiate</span> heat, and the reduction of vegetation, which would otherwise provide cooling through <span class="highlight" data-word="evapotranspiration" data-meaning="evapotranspirasi / proses penguapan air oleh tanaman">evapotranspiration</span>.

Research published in Nature Climate Change (2022) found that UHI effects could add between 1°C and 3°C to local temperatures in cities with populations exceeding one million. This effect <span class="highlight" data-word="exacerbates" data-meaning="memperburuk">exacerbates</span> heat-related health risks, particularly for vulnerable populations such as the elderly and outdoor workers.

Mitigation strategies include: (1) increasing urban green spaces and tree canopy coverage; (2) installing <span class="highlight" data-word="reflective" data-meaning="reflektif / memantulkan">reflective</span> or "cool" roofing materials; (3) introducing permeable paving to allow water absorption; and (4) developing urban waterways. Cities like Singapore and Melbourne have demonstrated measurable success by integrating these strategies into comprehensive urban planning frameworks.`,
      questions: [
        {
          q: 'What is the primary focus of this passage?',
          opts: ['The history of city planning', 'The causes and mitigation strategies for urban heat islands', 'The effects of deforestation on wildlife', 'How reflective roofs are manufactured'],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'According to the passage, what is one key mechanism driving the UHI effect?',
          opts: ['Excessive rainfall in cities', 'Impervious dark surfaces absorbing and re-radiating heat', 'Tall buildings blocking wind', 'Underground geothermal activity'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'How much can UHI effects add to local temperatures in large cities according to research?',
          opts: ['0.5°C to 1°C', '1°C to 3°C', '3°C to 5°C', '5°C to 7°C'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'The word "exacerbates" in the second paragraph most nearly means...',
          opts: ['Reduces or solves', 'Ignores or denies', 'Makes worse or intensifies', 'Measures or calculates'],
          answer: 2,
          type: 'vocabulary'
        },
        {
          q: 'Which of the following can be inferred from the examples of Singapore and Melbourne?',
          opts: ['UHI effects are impossible to reduce', 'Urban heat island mitigation strategies can be effectively implemented', 'Only island cities can address UHI problems', 'Vegetation has no effect on urban temperatures'],
          answer: 1,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r068',
      level: 'toefl',
      title: 'The Philosophy of Free Will',
      category: 'Academic',
      content: `The question of whether human beings possess genuine free will has occupied philosophers, neuroscientists, and theologians for millennia. At its core, the debate centers on the <span class="highlight" data-word="dichotomy" data-meaning="dikotomi / pembagian dua hal yang berlawanan">dichotomy</span> between determinism — the view that every event, including human thought and behavior, is causally necessitated by prior events — and libertarian free will, the belief that agents can make genuinely uncaused choices.

<span class="highlight" data-word="Compatibilists" data-meaning="kompatibilis / penganut pandangan bahwa kehendak bebas bisa berdampingan dengan determinisme">Compatibilists</span> attempt to reconcile these positions by arguing that free will and determinism are not mutually exclusive. On this view, a person acts freely when their actions are caused by their own desires and <span class="highlight" data-word="deliberations" data-meaning="pertimbangan / perenungan">deliberations</span>, even if those desires are themselves shaped by prior causes.

Neuroscientific research, particularly the landmark experiments of Benjamin Libet in the 1980s, has added a new dimension to this debate. Libet's studies found that brain activity associated with a voluntary movement began approximately 550 milliseconds before a participant consciously decided to act, suggesting that the conscious sense of free will may be a post-hoc <span class="highlight" data-word="rationalization" data-meaning="rasionalisasi / justifikasi">rationalization</span> of a decision already made at the neural level.

Critics of Libet's interpretation argue that the experiments measured neural <span class="highlight" data-word="preparation" data-meaning="persiapan">preparation</span>, not decision-making, and that the veto power to cancel a movement remains a meaningful exercise of will.`,
      questions: [
        {
          q: 'What is the central philosophical conflict described in this passage?',
          opts: ['The difference between religion and science', 'The debate between determinism and libertarian free will', 'Whether neuroscience is a reliable discipline', 'How memories are formed in the brain'],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'What do compatibilists argue?',
          opts: ['Free will is a complete illusion created by society', 'Determinism proves that humans cannot be held morally responsible', 'Free will and determinism are not necessarily mutually exclusive', 'The brain always overrides conscious decision-making'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What did Libet\'s experiments suggest about conscious free will?',
          opts: ['Humans make decisions long before brain activity begins', 'Conscious awareness of a decision follows brain activity by about 550 milliseconds', 'The prefrontal cortex controls all voluntary movement', 'Sleep deprivation eliminates free will'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'The word "dichotomy" as used in the passage refers to...',
          opts: ['A logical paradox with no solution', 'A division into two contrasting or opposed groups', 'A type of philosophical experiment', 'A medical diagnosis'],
          answer: 1,
          type: 'vocabulary'
        },
        {
          q: 'How do critics respond to Libet\'s interpretation of his own experiments?',
          opts: ['They argue the experiments are fully correct', 'They say the experiments measured preparation, not actual decision-making, and note the importance of veto power', 'They believe free will was disproved by the results', 'They suggest the participants were lying'],
          answer: 1,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r069',
      level: 'toefl',
      title: 'Ocean Acidification and Marine Biodiversity',
      category: 'Academic',
      content: `Ocean acidification, driven by the <span class="highlight" data-word="absorption" data-meaning="penyerapan">absorption</span> of anthropogenic CO₂ by seawater, represents one of the most pressing ecological threats of the 21st century. Since the Industrial Revolution, ocean pH has declined from approximately 8.2 to 8.1 — a seemingly minor shift that, on a <span class="highlight" data-word="logarithmic" data-meaning="logaritmik">logarithmic</span> scale, represents a 26% increase in acidity.

This increased acidity <span class="highlight" data-word="impedes" data-meaning="menghambat">impedes</span> the ability of calcifying organisms — including oysters, mussels, corals, and certain species of plankton — to build and maintain their calcium carbonate shells and skeletons. Laboratory experiments have demonstrated that under projected acidification levels for 2100, shell formation rates in some species decline by over 25%, potentially threatening entire marine food webs that depend on these <span class="highlight" data-word="foundational" data-meaning="fundamental / yang mendasari">foundational</span> organisms.

Beyond these direct impacts, ocean acidification <span class="highlight" data-word="synergizes" data-meaning="bersinergi / bekerja bersama untuk meningkatkan dampak">synergizes</span> with other climate-change stressors — including rising sea temperatures and oxygen <span class="highlight" data-word="depletion" data-meaning="penipisan / pengurangan">depletion</span> — amplifying harm to ecosystems. Coral reef systems, which support roughly 25% of all marine species despite covering less than 1% of the ocean floor, are particularly <span class="highlight" data-word="susceptible" data-meaning="rentan">susceptible</span> to this combined assault.

Research priorities now include identifying naturally acidification-resistant species and developing marine protected areas to serve as ecological <span class="highlight" data-word="refugia" data-meaning="refugia / zona perlindungan ekologi">refugia</span> for at-risk populations.`,
      questions: [
        {
          q: 'What is the primary driver of ocean acidification described in the passage?',
          opts: ['Freshwater runoff from rivers', 'Absorption of anthropogenic CO₂ by seawater', 'Underwater volcanic eruptions', 'Decrease in solar radiation'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'Why does the passage state that a decline from pH 8.2 to 8.1 is significant?',
          opts: ['Because it is a 50% reduction in water quality', 'Because on a logarithmic scale it represents a 26% increase in acidity', 'Because it is an unusually fast change in geological terms', 'Because both animals and humans can now taste the difference'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'Which organisms are directly harmed by ocean acidification?',
          opts: ['Sharks and whales', 'Calcifying organisms such as oysters, corals, and certain plankton', 'Warm-water fish only', 'Only deep-sea organisms'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'The word "synergizes" in the passage means that multiple stressors...',
          opts: ['Cancel each other out', 'Work together to amplify their combined negative effects', 'Reduce overall environmental impact', 'Act independently without interaction'],
          answer: 1,
          type: 'vocabulary'
        },
        {
          q: 'What does the author suggest is a priority for ongoing research?',
          opts: ['Developing technologies to increase ocean CO₂ absorption', 'Identifying acidification-resistant species and creating marine protected areas', 'Eliminating all human fishing activities immediately', 'Cooling ocean temperatures by artificial means'],
          answer: 1,
          type: 'inference'
        }
      ]
    },

    // ── BEGINNER BATCH 3 (r070–r078) ──
    {
      id: 'r070',
      level: 'beginner',
      title: 'How to Make a Simple Sandwich',
      category: 'Instruction / Recipe',
      content: `A <span class="highlight" data-word="sandwich" data-meaning="sandwich / roti isi">sandwich</span> is a quick and easy food you can make at home. Here is how to make a simple egg sandwich.

<span class="highlight" data-word="Ingredients" data-meaning="bahan-bahan">Ingredients</span>:
• 2 slices of bread
• 1 boiled egg
• 2 tablespoons of <span class="highlight" data-word="mayonnaise" data-meaning="mayones">mayonnaise</span>
• A pinch of salt and pepper
• A few lettuce leaves

<span class="highlight" data-word="Steps" data-meaning="langkah-langkah">Steps</span>:
1. Peel the egg and slice it into thin pieces.
2. Spread mayonnaise on both slices of bread.
3. Place lettuce on one slice, then lay the egg slices on top.
4. Sprinkle salt and pepper.
5. Put the other slice of bread on top and <span class="highlight" data-word="press" data-meaning="tekan">press</span> gently.
6. Cut it in half. Your sandwich is ready!`,
      questions: [
        {
          q: 'How many slices of bread do you need?',
          opts: ['One', 'Two', 'Three', 'Four'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What is the first step to make this sandwich?',
          opts: ['Spread mayonnaise', 'Cut the bread', 'Peel and slice the egg', 'Place the lettuce'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What do you do after placing the second slice of bread on top?',
          opts: ['Toast it in the oven', 'Cut it in half', 'Add more mayonnaise', 'Boil it again'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'The word "ingredients" refers to...',
          opts: ['The cooking instructions', 'The items you need to make a food', 'The cooking time', 'The kitchen equipment'],
          answer: 1,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r071',
      level: 'beginner',
      title: 'A Conversation at the Pharmacy',
      category: 'Dialogue',
      content: `<span class="highlight" data-word="Pharmacist" data-meaning="apoteker">Pharmacist</span>: Good morning! How can I help you?

Customer: Good morning. I have a bad <span class="highlight" data-word="headache" data-meaning="sakit kepala">headache</span> and a slight fever. Do you have something for that?

Pharmacist: Yes, I recommend this <span class="highlight" data-word="paracetamol" data-meaning="parasetamol / obat penurun panas">paracetamol</span>. Take two tablets every six hours after meals. Do you have any other <span class="highlight" data-word="symptoms" data-meaning="gejala">symptoms</span>?

Customer: Yes, my throat is also a little sore.

Pharmacist: I see. I'll add a throat <span class="highlight" data-word="lozenge" data-meaning="tablet hisap">lozenge</span> for you. Dissolve it in your mouth slowly. And please drink lots of warm water and get plenty of rest.

Customer: Thank you very much. How much is the total?

Pharmacist: That will be Rp 35,000 in total.

Customer: Here you go. Thank you!

Pharmacist: You're welcome. Feel better soon!`,
      questions: [
        {
          q: 'Why did the customer go to the pharmacy?',
          opts: ['To buy vitamins', 'Because of a headache and fever', 'To pick up a prescription', 'Because of a broken arm'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'How often should the customer take paracetamol?',
          opts: ['Every two hours', 'Every four hours', 'Every six hours', 'Once a day'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What was the customer\'s additional symptom?',
          opts: ['Stomachache', 'A sore throat', 'A runny nose', 'Coughing'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'The word "symptoms" means...',
          opts: ['Types of medicines', 'Signs that show a person might be sick', 'Hospital records', 'Doctor recommendations'],
          answer: 1,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r072',
      level: 'beginner',
      title: 'A Birthday Card',
      category: 'Card / Letter',
      content: `🎂 <span class="highlight" data-word="Happy Birthday" data-meaning="Selamat Ulang Tahun">Happy Birthday</span>, Clara! 🎉

Dear Clara,

<span class="highlight" data-word="Wishing" data-meaning="mengucapkan / mendoakan">Wishing</span> you a wonderful day filled with joy and laughter! You are one of the most <span class="highlight" data-word="kind-hearted" data-meaning="baik hati">kind-hearted</span> people I know, and the world is a better place with you in it.

I hope this year brings you everything you have dreamed of — success in school, new adventures, and lots of good food and cake! 🎈

Your best friend forever,
Nadia

P.S. — Your <span class="highlight" data-word="gift" data-meaning="hadiah">gift</span> is hidden under your bed. Don't <span class="highlight" data-word="peek" data-meaning="mengintip">peek</span> until tonight!`,
      questions: [
        {
          q: 'Who wrote the birthday card?',
          opts: ['Clara', 'Nadia', 'The teacher', 'A family member'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'Where is Clara\'s gift hidden?',
          opts: ['In the closet', 'On the table', 'Under her bed', 'In the kitchen'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What does Nadia wish for Clara this year?',
          opts: ['Money and a new phone', 'Success, new adventures, and good food', 'A new school and new friends', 'A vacation abroad'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'The word "peek" means...',
          opts: ['To shout loudly', 'To look secretly at something', 'To open a box', 'To wrap a gift'],
          answer: 1,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r073',
      level: 'beginner',
      title: 'My Weekly Schedule',
      category: 'Schedule / Timetable',
      content: `This is Maya's weekly <span class="highlight" data-word="schedule" data-meaning="jadwal">schedule</span> for after school activities.

📅 Monday — 3:00–4:30 PM: English <span class="highlight" data-word="tutoring" data-meaning="les privat / bimbingan">tutoring</span> at home
📅 Tuesday — 4:00–5:00 PM: Swimming class at Green Pool Sports Center
📅 Wednesday — FREE day (homework and rest)
📅 Thursday — 3:30–5:00 PM: Art class at Creative Kids Studio
📅 Friday — 4:00–5:30 PM: <span class="highlight" data-word="Badminton" data-meaning="bulu tangkis">Badminton</span> practice at school gym
📅 Saturday — 9:00–11:00 AM: Piano lesson at home
📅 Sunday — Family day 🏡

Maya says her <span class="highlight" data-word="favorite" data-meaning="favorit / yang paling disukai">favorite</span> activity is swimming because it makes her feel <span class="highlight" data-word="refreshed" data-meaning="segar / bersemangat kembali">refreshed</span> and happy.`,
      questions: [
        {
          q: 'On which day does Maya have her art class?',
          opts: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'],
          answer: 3,
          type: 'detail'
        },
        {
          q: 'What does Maya do on Wednesday?',
          opts: ['Goes swimming', 'Has piano lessons', 'Has a free day for homework and rest', 'Plays badminton'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What is Maya\'s favorite activity?',
          opts: ['Piano', 'Art', 'Swimming', 'Badminton'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'The word "tutoring" means...',
          opts: ['A group sport', 'Private or extra teaching and learning', 'Drawing and painting', 'Playing music'],
          answer: 1,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r074',
      level: 'beginner',
      title: 'The Brave Little Firefighter',
      category: 'Narrative',
      content: `Ben was nine years old and wanted to be a <span class="highlight" data-word="firefighter" data-meaning="pemadam kebakaran">firefighter</span> when he grew up. He loved watching the big red trucks race through the streets with their <span class="highlight" data-word="sirens" data-meaning="sirine">sirens</span> blaring.

One summer afternoon, Ben smelled smoke coming from the neighbor's kitchen window. He ran to tell his mother, who quickly called the fire department. Within minutes, a fire truck arrived. The firefighters put out the <span class="highlight" data-word="flames" data-meaning="api / nyala api">flames</span> before they could spread.

The neighbor, Mrs. Lim, hugged Ben. "You were so brave and quick!" she said. The lead firefighter walked over and knelt down to Ben's level. "Son, you might have saved this whole street today," he said. He gave Ben a small gold <span class="highlight" data-word="badge" data-meaning="lencana">badge</span>. Ben wore it with pride all day long.`,
      questions: [
        {
          q: 'What did Ben dream of becoming when he grew up?',
          opts: ['A doctor', 'A police officer', 'A firefighter', 'A pilot'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What alerted Ben to the danger?',
          opts: ['He heard a loud bang', 'He smelled smoke from his neighbor\'s kitchen', 'His mother told him', 'He saw the flames directly'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What did the lead firefighter give Ben?',
          opts: ['A toy fire truck', 'A certificate', 'A small gold badge', 'A candy bar'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'The word "flames" in the story refers to...',
          opts: ['Smoke in the air', 'The burning fire itself', 'The fire truck lights', 'Sparks from a machine'],
          answer: 1,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r075',
      level: 'beginner',
      title: 'What Is the Internet?',
      category: 'Informational',
      content: `The <span class="highlight" data-word="Internet" data-meaning="internet">Internet</span> is a giant <span class="highlight" data-word="network" data-meaning="jaringan">network</span> that connects millions of computers all over the world. It is like a very large, invisible library where you can find <span class="highlight" data-word="information" data-meaning="informasi">information</span> about almost anything.

People use the internet to search for facts, watch videos, listen to music, and talk to friends in other countries. It is also used by <span class="highlight" data-word="businesses" data-meaning="bisnis / usaha">businesses</span> to sell products and by schools to teach students.

However, the Internet also has <span class="highlight" data-word="dangers" data-meaning="bahaya">dangers</span>. Some websites share bad or false information. It is important to ask a trusted adult if you are not sure about something you see online. Always stay safe and be smart when using the internet!`,
      questions: [
        {
          q: 'What is the Internet compared to in the passage?',
          opts: ['A very large telephone', 'A giant invisible library', 'A huge television', 'A massive highway'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What are three things people use the Internet for?',
          opts: ['Cooking, sleeping, and running', 'Searching facts, watching videos, and talking to friends', 'Playing sports, swimming, and gardening', 'Reading books, drawing, and singing'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What danger of the Internet is mentioned in the passage?',
          opts: ['It makes computers very slow', 'Some websites share bad or false information', 'It costs too much money', 'It causes eye damage immediately'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'The word "network" in the passage means...',
          opts: ['A machine that prints documents', 'A system of connected things or computers', 'A type of online game', 'A website for shopping'],
          answer: 1,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r076',
      level: 'beginner',
      title: 'Milo the Lost Dog',
      category: 'Narrative',
      content: `Milo was a golden dog with floppy ears who lived on Maple Street. One rainy Thursday, the gate was accidentally left open and Milo <span class="highlight" data-word="wandered" data-meaning="berkeliaran / mengembara">wandered</span> out into the street.

His owner, a girl named Priya, cried when she discovered Milo was gone. She and her parents made <span class="highlight" data-word="flyers" data-meaning="selebaran / brosur">flyers</span> with Milo's photo and put them on every tree and post in the neighborhood. They also posted on a local community app.

The next morning, a man named Mr. Tan called. He had found Milo hiding under his porch, <span class="highlight" data-word="shivering" data-meaning="menggigil">shivering</span> from the cold rain. Priya's family rushed to Mr. Tan's house and Priya threw her arms around Milo. She promised to always <span class="highlight" data-word="double-check" data-meaning="memeriksa ulang">double-check</span> the gate every day.`,
      questions: [
        {
          q: 'How did Milo escape?',
          opts: ['He jumped over the fence', 'He dug under the wall', 'The gate was accidentally left open', 'Someone took him away'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What did Priya and her parents do to find Milo?',
          opts: ['Called the police', 'Made flyers and posted on a community app', 'Walked around all night', 'Hired a pet detective'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'Where was Milo found?',
          opts: ['In a park', 'At a neighbor\'s garden', 'Under Mr. Tan\'s porch', 'At a nearby shop'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'The word "shivering" describes someone who is...',
          opts: ['Running very fast', 'Trembling from cold or fear', 'Sleeping deeply', 'Jumping with excitement'],
          answer: 1,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r077',
      level: 'beginner',
      title: 'A Short Biography: Marie Curie',
      category: 'Biography',
      content: `Marie Curie was a <span class="highlight" data-word="scientist" data-meaning="ilmuwan">scientist</span> born in Warsaw, Poland, in 1867. She is one of the most <span class="highlight" data-word="famous" data-meaning="terkenal">famous</span> scientists in history.

She moved to Paris to study at a university when she was 24 years old. She worked very hard, even when she had very little money. Marie was <span class="highlight" data-word="passionate" data-meaning="bersemangat / antusias">passionate</span> about science and <span class="highlight" data-word="dedicated" data-meaning="berdedikasi / gigih">dedicated</span> her life to research.

Marie Curie became the first woman to win a Nobel Prize. In fact, she won two Nobel Prizes — one in Physics and one in Chemistry. She <span class="highlight" data-word="discovered" data-meaning="menemukan">discovered</span> two chemical elements: radium and polonium. She died in 1934, but her discoveries still help scientists and doctors today.`,
      questions: [
        {
          q: 'Where was Marie Curie born?',
          opts: ['France', 'Poland', 'Germany', 'England'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'How many Nobel Prizes did Marie Curie win?',
          opts: ['One', 'Two', 'Three', 'Four'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What two elements did Marie Curie discover?',
          opts: ['Carbon and oxygen', 'Hydrogen and helium', 'Radium and polonium', 'Iron and gold'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'The word "dedicated" describes someone who...',
          opts: ['Is very lazy', 'Gives up easily', 'Works very hard and commits to a goal', 'Is afraid of failure'],
          answer: 2,
          type: 'vocabulary'
        }
      ]
    },
    {
      id: 'r078',
      level: 'beginner',
      title: 'A Poster: Clean Up Our School!',
      category: 'Poster / Notice',
      content: `🌿 <span class="highlight" data-word="CLEAN UP" data-meaning="bersihkan / kerja bakti">CLEAN UP</span> OUR SCHOOL! 🌿

📣 Join our school <span class="highlight" data-word="environment" data-meaning="lingkungan">environment</span> campaign!

We are <span class="highlight" data-word="organizing" data-meaning="mengorganisir / menyelenggarakan">organizing</span> a school clean-up day on:
📅 Date: Saturday, 26 July 2025
⏰ Time: 7:30 AM – 10:00 AM
📍 Place: School garden and classrooms

All students are <span class="highlight" data-word="encouraged" data-meaning="didorong / dianjurkan">encouraged</span> to participate! Please bring:
✅ A pair of gloves
✅ Old clothes
✅ A reusable bag

Let's keep our school clean and beautiful! Every small action makes a big <span class="highlight" data-word="difference" data-meaning="perbedaan / perubahan">difference</span>.

👉 <span class="highlight" data-word="Sign up" data-meaning="daftar">Sign up</span> with your class teacher by Friday.`,
      questions: [
        {
          q: 'When is the school clean-up day?',
          opts: ['Friday, 25 July', 'Saturday, 26 July', 'Sunday, 27 July', 'Monday, 28 July'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What should students bring to the event?',
          opts: ['Books and pencils', 'Gloves, old clothes, and a reusable bag', 'Sports equipment', 'A packed lunch'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'How do students sign up for the event?',
          opts: ['By calling the school office', 'By sending an email', 'By telling their class teacher by Friday', 'By filling in an online form'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'The word "encouraged" means...',
          opts: ['Required and compulsory', 'Strongly suggested / motivated to do something', 'Forbidden to participate', 'Paid to do something'],
          answer: 1,
          type: 'vocabulary'
        }
      ]
    },

    // ── ENGLISH BATCH 3 (r079–r085) ──
    {
      id: 'r079',
      level: 'english',
      title: 'A Travel Journal: Hiking Mount Rinjani',
      category: 'Diary / Journal',
      content: `Day 1 — Base Camp, 2,000m

I finally arrived at the base camp of Mount <span class="highlight" data-word="Rinjani" data-meaning="nama gunung di Lombok, Indonesia">Rinjani</span>, Indonesia's second highest volcano. The air is noticeably thinner up here, and my breathing feels labored after even a short walk. My porter, a cheerful man named Agus, joked that the mountain would teach me <span class="highlight" data-word="humility" data-meaning="kerendahan hati">humility</span>.

Day 2 — Rim Crater, 3,726m

The <span class="highlight" data-word="ascent" data-meaning="pendakian / kenaikan">ascent</span> was brutal. Eight hours of steep, <span class="highlight" data-word="relentless" data-meaning="tanpa henti / tidak kenal lelah">relentless</span> climbing. Every muscle in my legs burned. But then, at the summit rim, the view silenced everything. The crater lake, Segara Anak, sat far below — a <span class="highlight" data-word="turquoise" data-meaning="biru kehijauan / turquoise">turquoise</span> jewel wrapped in clouds. I understood, in that moment, why people come back to climb this mountain again and again.

Day 3 — Descent

Going down is never as <span class="highlight" data-word="triumphant" data-meaning="penuh kemenangan / memenangkan">triumphant</span> as reaching the top, but it carries its own quiet satisfaction. Agus sang old Lombok folk songs the whole way down.`,
      questions: [
        {
          q: 'What is the writer\'s general purpose for this text?',
          opts: ['To give advice on hiking equipment', 'To share a personal experience of climbing Mount Rinjani', 'To describe Indonesian culture', 'To argue that hiking is dangerous'],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'At what altitude did the writer reach the crater rim?',
          opts: ['2,000 meters', '2,726 meters', '3,726 meters', '4,000 meters'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What is the crater lake called?',
          opts: ['Lake Rinjani', 'Lake Lombok', 'Segara Anak', 'Crater Blue'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'The word "relentless" in Day 2 most nearly means...',
          opts: ['Easy and enjoyable', 'Continuous and without stopping', 'Slow and peaceful', 'Short and refreshing'],
          answer: 1,
          type: 'vocabulary'
        },
        {
          q: 'What can be inferred from the writer\'s experience at the summit rim?',
          opts: ['The writer decided never to climb again', 'The view was disappointing after the difficult climb', 'The beauty of the summit made the difficult journey worthwhile', 'The writer was angry at the guide for making it too hard'],
          answer: 2,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r080',
      level: 'english',
      title: 'Social Media and Teen Mental Health',
      category: 'Expository / Psychology',
      content: `A growing body of research is linking heavy social media use to increased rates of <span class="highlight" data-word="anxiety" data-meaning="kecemasan">anxiety</span>, depression, and low self-esteem among teenagers. Psychologists point to several key mechanisms driving this relationship.

First, the <span class="highlight" data-word="curated" data-meaning="dikurasi / dipilih dengan cermat">curated</span> nature of social media feeds means that users predominantly see highlight reels of other people's lives — vacations, achievements, and perfect appearances — rather than everyday realities. This constant exposure to <span class="highlight" data-word="idealized" data-meaning="yang diidealkan / sempurna">idealized</span> images can cause teenagers to feel inadequate by <span class="highlight" data-word="comparison" data-meaning="perbandingan">comparison</span>.

Second, notification systems are deliberately designed to create <span class="highlight" data-word="compulsive" data-meaning="kompulsif / sulit ditahan">compulsive</span> checking behaviors, reducing sleep quality and concentration. Studies show that teens who spend more than three hours daily on social media are twice as likely to report poor mental health.

However, researchers also note that social media can foster community, support networks, and creative expression when used <span class="highlight" data-word="intentionally" data-meaning="secara sengaja / dengan tujuan">intentionally</span>.`,
      questions: [
        {
          q: 'What is the main argument of this passage?',
          opts: ['Social media is only beneficial for teenagers', 'Heavy social media use is linked to negative mental health outcomes in teens', 'Teenagers should be banned from using social media', 'Screen time has no effect on mental health'],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'According to the passage, what is a key reason social media causes teens to feel inadequate?',
          opts: ['There are too many advertisements', 'They see only curated highlight reels of others\' lives', 'Their parents monitor their usage', 'Social media shows too many news reports'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What amount of daily social media use doubles the risk of poor mental health?',
          opts: ['More than one hour', 'More than two hours', 'More than three hours', 'More than five hours'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'The word "compulsive" in the passage means...',
          opts: ['Boring and repetitive', 'Difficult to resist or control', 'Healthy and beneficial', 'Creative and inspiring'],
          answer: 1,
          type: 'vocabulary'
        },
        {
          q: 'What does the passage suggest about social media when used "intentionally"?',
          opts: ['It becomes more addictive', 'It can have positive effects like fostering community and creativity', 'It is still harmful regardless of intent', 'It immediately improves mental health'],
          answer: 1,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r081',
      level: 'english',
      title: 'The Legend of Sangkuriang',
      category: 'Folklore / Legend',
      content: `Long ago in the land of West Java, there lived a beautiful woman named <span class="highlight" data-word="Dayang Sumbi" data-meaning="tokoh perempuan dalam legenda Sangkuriang">Dayang Sumbi</span>. She had a son named Sangkuriang who was raised in the forest. One day, the young man <span class="highlight" data-word="unknowingly" data-meaning="tanpa sadar / tanpa mengetahui">unknowingly</span> killed his own father — a dog who was, through a curse, the <span class="highlight" data-word="reincarnation" data-meaning="reinkarnasi / jelmaan">reincarnation</span> of a divine spirit.

As punishment, Dayang Sumbi sent him away. Many years later, a handsome young man arrived at her home and fell in love with her, not realizing she was his mother. When Dayang Sumbi discovered the truth, she was <span class="highlight" data-word="horrified" data-meaning="sangat terkejut / ngeri">horrified</span> and sought to stop the marriage.

She agreed to marry him only if he could build a vast lake and a huge boat in a single night. Sangkuriang nearly <span class="highlight" data-word="succeeded" data-meaning="berhasil">succeeded</span> with the help of spirits, but Dayang Sumbi tricked the dawn into coming early. When Sangkuriang realized he had been deceived, he kicked the unfinished boat into the sky in <span class="highlight" data-word="rage" data-meaning="amarah / kemarahan">rage</span>. It became the volcano known today as Mount Tangkuban Parahu.`,
      questions: [
        {
          q: 'Who is Dayang Sumbi in the legend?',
          opts: ['A goddess from the sky', 'A beautiful woman who is Sangkuriang\'s mother', 'A wicked queen from the East', 'The spirit of the lake'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'Why did Dayang Sumbi set an impossible task for Sangkuriang?',
          opts: ['She wanted to test his strength', 'She was trying to prevent their marriage', 'She needed a new boat', 'She wanted to build a lake'],
          answer: 1,
          type: 'inference'
        },
        {
          q: 'What became of the unfinished boat after Sangkuriang kicked it in rage?',
          opts: ['It fell into the sea', 'It turned into the sun', 'It became Mount Tangkuban Parahu', 'It floated away to the horizon'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'The word "rage" in the text means...',
          opts: ['Sadness and tears', 'Intense anger', 'Extreme happiness', 'Sudden tiredness'],
          answer: 1,
          type: 'vocabulary'
        },
        {
          q: 'What genre best describes this text?',
          opts: ['A science fiction story', 'A historical news report', 'A traditional folklore / legend', 'A personal diary'],
          answer: 2,
          type: 'main_idea'
        }
      ]
    },
    {
      id: 'r082',
      level: 'english',
      title: 'How Recycling Works',
      category: 'Environment / Informational',
      content: `<span class="highlight" data-word="Recycling" data-meaning="daur ulang">Recycling</span> is the process of converting used materials into new products, reducing the need for raw material <span class="highlight" data-word="extraction" data-meaning="ekstraksi / pengambilan">extraction</span> and minimizing waste. The concept has existed for centuries, but modern industrial recycling became widespread only in the late 20th century.

The recycling process typically involves three stages: collection and sorting, processing, and <span class="highlight" data-word="manufacturing" data-meaning="manufaktur / pembuatan">manufacturing</span>. After items are collected, they are sorted by material type — glass, paper, plastic, and metal — either by hand or by automated machinery. Processed materials are then sold to manufacturers who use them as raw inputs.

Despite its clear environmental benefits, recycling faces significant challenges. <span class="highlight" data-word="Contamination" data-meaning="kontaminasi / pencemaran">Contamination</span> — when non-recyclable items are placed in recycling bins — renders entire batches <span class="highlight" data-word="unusable" data-meaning="tidak dapat digunakan">unusable</span>. Additionally, fluctuating market prices for recycled materials sometimes make recycling less economically <span class="highlight" data-word="viable" data-meaning="layak / mungkin dilakukan">viable</span> than simply creating new products.`,
      questions: [
        {
          q: 'What is the main topic of this passage?',
          opts: ['How landfills are managed', 'The process and challenges of recycling', 'A comparison of plastic types', 'The history of environmentalism'],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'What are the three stages of recycling mentioned in the passage?',
          opts: ['Collecting, melting, and selling', 'Collection/sorting, processing, and manufacturing', 'Cleaning, separating, and burning', 'Design, building, and testing'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What does "contamination" do to recycling batches?',
          opts: ['It makes them more valuable', 'It speeds up the recycling process', 'It can render entire batches unusable', 'It reduces the cost of processing'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'The word "viable" in the passage means...',
          opts: ['Very expensive', 'Possible and practical to do', 'Environmentally harmful', 'Very fast to execute'],
          answer: 1,
          type: 'vocabulary'
        },
        {
          q: 'It can be inferred from the passage that recycling...',
          opts: ['Is perfect and faces no challenges', 'Is simple and requires no effort', 'Is beneficial but requires proper public behavior to work effectively', 'Should be abandoned in favor of new production methods'],
          answer: 2,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r083',
      level: 'english',
      title: 'The Frozen Kingdom of Varek',
      category: 'Fantasy',
      content: `The Kingdom of Varek had not seen sunlight in three hundred years. A powerful sorcerer named Mordain had stolen the kingdom's <span class="highlight" data-word="celestial" data-meaning="surgawi / langit">celestial</span> jewel — the <span class="highlight" data-word="Solstone" data-meaning="nama batu ajaib (rekaan)">Solstone</span> — which maintained the balance between day and night. Without it, the world was locked in <span class="highlight" data-word="perpetual" data-meaning="abadi / terus-menerus">perpetual</span> winter.

Princess Lira, descended from a long line of astronomer-warriors, <span class="highlight" data-word="vowed" data-meaning="berjanji / bersumpah">vowed</span> to reclaim the stone. She assembled three allies: Kye, a blind cartographer who could read wind patterns; Beren, an exiled blacksmith who forged weapons from meteorite iron; and Zora, a healer who could speak to sleeping spirits in the earth.

After crossing the Shattered Tundra and <span class="highlight" data-word="outwitting" data-meaning="mengakali / lebih cerdik dari">outwitting</span> Mordain's ice sentinels, they reached the Obsidian Citadel at the frozen pole. Lira discovered that the Solstone could not be taken by force — it could only be awakened by a song of pure grief and hope, sung in the language of the first stars. She sang, and the world cracked into golden light.`,
      questions: [
        {
          q: 'Why was the Kingdom of Varek in eternal winter?',
          opts: ['A dragon burned the sun', 'A sorcerer stole the Solstone', 'The princess refused to rule', 'A great war destroyed the season cycle'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What was the unique skill of Kye, the blind cartographer?',
          opts: ['He could forge special weapons', 'He could heal the sick', 'He could read wind patterns', 'He could speak to spirits'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'How could the Solstone be reclaimed?',
          opts: ['By defeating Mordain in battle', 'By smashing it with a meteorite weapon', 'By singing a song of pure grief and hope', 'By placing it in sunlight for one hour'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'The word "perpetual" in the passage means...',
          opts: ['Temporary and short', 'Seasonal and changing', 'Never-ending / continuous', 'Cold and stormy only'],
          answer: 2,
          type: 'vocabulary'
        },
        {
          q: 'What can be inferred about Princess Lira\'s character?',
          opts: ['She relied entirely on her team and did nothing herself', 'She was fearful and hesitant throughout the journey', 'She was brave, resourceful, and carried a unique ability to save the kingdom', 'She was seeking personal power, not the kingdom\'s welfare'],
          answer: 2,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r084',
      level: 'english',
      title: 'Podcast Transcript: The Future of Food',
      category: 'Transcript / Technology',
      content: `[Excerpt from "Future Forward" Podcast, Episode 44]

Host: Welcome back, everyone. Today we\'re talking about what we might be eating in 2050. I have Dr. Amara Solis, a food scientist at Wageningen University, with me. Dr. Solis, what are the biggest <span class="highlight" data-word="breakthroughs" data-meaning="terobosan / pencapaian besar">breakthroughs</span> in food technology right now?

Dr. Solis: Great question. The most exciting areas are <span class="highlight" data-word="lab-grown meat" data-meaning="daging hasil kultur laboratorium">lab-grown meat</span> and plant-based proteins. Lab-grown meat is real animal muscle tissue, but it\'s grown in a bioreactor instead of in a living animal. This means we can produce protein without the massive land, water, and carbon costs of traditional <span class="highlight" data-word="livestock" data-meaning="ternak">livestock</span> farming.

Host: And how close are we to seeing this in supermarkets?

Dr. Solis: Several countries have already approved it for sale. The main <span class="highlight" data-word="hurdle" data-meaning="hambatan / rintangan">hurdle</span> right now is bringing down production costs. Currently, one kilogram of lab-grown meat costs several times more than conventional meat. But the price has dropped dramatically over the past decade — and it\'ll keep dropping.

Host: What about <span class="highlight" data-word="consumer" data-meaning="konsumen">consumer</span> acceptance? Are people ready to eat it?

Dr. Solis: That\'s the real challenge — not just the science, but the <span class="highlight" data-word="perception" data-meaning="persepsi / pandangan">perception</span>. Many people feel uncomfortable with the idea at first. But research shows that once people try it without knowing, most cannot tell the difference.`,
      questions: [
        {
          q: 'What is the main topic of this podcast excerpt?',
          opts: ['The history of farming', 'Future food technology, specifically lab-grown meat', 'How to cook plant-based proteins', 'The environmental effects of deforestation'],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'How is lab-grown meat produced?',
          opts: ['By genetically modifying plant cells', 'By growing real animal muscle tissue in a bioreactor', 'By extracting proteins from insects', 'By chemically synthesizing animal proteins'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What is the main "hurdle" for lab-grown meat becoming widely available?',
          opts: ['The technology doesn\'t exist yet', 'Consumer health concerns', 'The high production cost', 'Legal restrictions in all countries'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'The word "perception" in the passage refers to...',
          opts: ['The official legal status of a product', 'How people view or think about something', 'The scientific analysis of a food\'s nutrition', 'The taste and texture of a product'],
          answer: 1,
          type: 'vocabulary'
        },
        {
          q: 'What does Dr. Solis imply when she says people "cannot tell the difference" in blind taste tests?',
          opts: ['Lab-grown meat tastes terrible', 'The quality of lab-grown meat is comparable to conventional meat', 'People have a poor sense of taste', 'Lab-grown meat should be kept secret from consumers'],
          answer: 1,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r085',
      level: 'english',
      title: 'Is Homework Beneficial? An Argument',
      category: 'Opinion / Debate',
      content: `The question of whether homework is truly beneficial for students has long been <span class="highlight" data-word="contested" data-meaning="diperdebatkan / diperselisihkan">contested</span> by educators and parents alike. Those in favor argue that homework <span class="highlight" data-word="reinforces" data-meaning="memperkuat / mengulang">reinforces</span> classroom learning, develops self-discipline, and prepares students for the independent study habits required in higher education.

Opponents, however, point to a growing body of research suggesting that excessive homework — especially for younger children — yields <span class="highlight" data-word="diminishing returns" data-meaning="hasil yang semakin berkurang / tidak sebanding">diminishing returns</span>. Studies indicate that while moderate homework has positive effects for high school students, there is little <span class="highlight" data-word="empirical" data-meaning="empiris / berdasarkan pengalaman/data nyata">empirical</span> evidence that homework improves academic outcomes for primary school children.

Furthermore, large homework loads can <span class="highlight" data-word="exacerbate" data-meaning="memperburuk">exacerbate</span> inequality. Students from lower-income households may lack the quiet study space, parental support, or internet access needed to complete assignments effectively.

A balanced <span class="highlight" data-word="approach" data-meaning="pendekatan">approach</span> — where homework is purposeful, age-appropriate, and limited — appears to be the most <span class="highlight" data-word="pragmatic" data-meaning="pragmatis / praktis">pragmatic</span> solution.`,
      questions: [
        {
          q: 'What is the central debate in this passage?',
          opts: ['Whether teachers are paid fairly', 'Whether homework benefits or harms students', 'The best subjects to assign homework in', 'The history of public education'],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'For which group of students does research show homework has positive effects?',
          opts: ['Primary school children', 'Middle school children only', 'High school students', 'University students'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'How does homework "exacerbate inequality" according to the passage?',
          opts: ['Smarter students always finish homework faster', 'Lower-income students may lack the resources to do homework effectively', 'Schools give too much homework to private school students', 'Teachers mark work unfairly'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'The word "empirical" as used in the passage means...',
          opts: ['Based on theory only', 'Based on real data and observation', 'Relating to the behavior of teachers', 'Legally binding'],
          answer: 1,
          type: 'vocabulary'
        },
        {
          q: 'What solution does the author consider most "pragmatic"?',
          opts: ['Eliminating all homework immediately', 'Doubling the amount of homework assigned', 'A balanced approach with purposeful, age-appropriate, limited homework', 'Letting students choose their own homework'],
          answer: 2,
          type: 'inference'
        }
      ]
    },

    // ── TOEFL BATCH 3 (r086–r091) ──
    {
      id: 'r086',
      level: 'toefl',
      title: 'CRISPR-Cas9 and the Ethics of Gene Editing',
      category: 'Academic',
      content: `The development of CRISPR-Cas9 technology has fundamentally altered the landscape of genetic research. This molecular tool allows scientists to make <span class="highlight" data-word="precise" data-meaning="tepat / presisi">precise</span> edits to DNA sequences in living organisms, offering transformative potential for medicine, agriculture, and basic biology.

In the medical domain, CRISPR has shown <span class="highlight" data-word="remarkable" data-meaning="luar biasa / menakjubkan">remarkable</span> early results in targeting genetic disorders such as sickle cell disease and certain forms of hereditary blindness. Clinical trials have demonstrated the ability to <span class="highlight" data-word="correct" data-meaning="memperbaiki / mengoreksi">correct</span> disease-causing mutations in somatic (non-reproductive) cells, which does not affect future generations.

However, the 2018 announcement by Chinese scientist He Jiankui that he had created the first gene-edited human babies — altering <span class="highlight" data-word="germline" data-meaning="germline / sel reproduktif yang perubahannya diwariskan ke generasi berikut">germline</span> cells that would pass modifications to all future descendants — provoked an international scientific and ethical crisis. Critics argue that germline editing crosses a fundamental moral boundary: the permanent and heritable alteration of the human species without the <span class="highlight" data-word="consent" data-meaning="persetujuan / izin">consent</span> of future generations.

The scientific community has broadly called for a <span class="highlight" data-word="moratorium" data-meaning="moratorium / penghentian sementara">moratorium</span> on germline editing until robust governance frameworks are established, while acknowledging that somatic applications hold immense <span class="highlight" data-word="therapeutic" data-meaning="terapeutik / berhubungan dengan pengobatan">therapeutic</span> promise.`,
      questions: [
        {
          q: 'What is the primary focus of this passage?',
          opts: ['The history of biology as a scientific discipline', 'CRISPR\'s potential and the ethical concerns surrounding germline editing', 'A comparison between somatic and reproductive medicine', 'How CRISPR is used in agriculture'],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'What is the key difference between somatic and germline gene editing described in the passage?',
          opts: ['Somatic editing is cheaper and faster', 'Germline edits are inherited by all future descendants, while somatic edits are not', 'Somatic editing is more controversial than germline editing', 'Germline editing only targets eye diseases'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'Why did He Jiankui\'s work provoke an international ethical crisis?',
          opts: ['Because it failed to treat the targeted disease', 'Because it permanently altered heritable human DNA without global consensus or future generations\' consent', 'Because he used the wrong molecular tool', 'Because his findings were never published'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'The word "consent" in the passage refers to...',
          opts: ['Scientific approval from a laboratory review board', 'Permission or agreement willingly given', 'A legal contract signed by both parties', 'An ethical framework for medical research'],
          answer: 1,
          type: 'vocabulary'
        },
        {
          q: 'What position does the broader scientific community take on germline editing?',
          opts: ['It is fully supported with no reservations', 'It should be banned permanently with no exceptions', 'A moratorium is needed until proper governance is in place, but somatic applications are promising', 'Scientists are divided and have no consensus'],
          answer: 2,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r087',
      level: 'toefl',
      title: 'The Sociology of Gentrification',
      category: 'Academic',
      content: `Gentrification — the process by which low-income urban neighborhoods are transformed through an influx of wealthier residents and capital investment — has become one of the most <span class="highlight" data-word="contested" data-meaning="diperdebatkan / kontroversial">contested</span> topics in urban sociology. Proponents argue that gentrification reduces crime, improves infrastructure, and revitalizes <span class="highlight" data-word="dilapidated" data-meaning="kumuh / rusak parah">dilapidated</span> housing stock. Critics, however, contend that these benefits come at an unacceptable social cost.

The most significant concern is <span class="highlight" data-word="displacement" data-meaning="pengungsian / pemindahan paksa">displacement</span>. As property values and rents rise, long-term residents — often minority and low-income populations — are economically forced out of their communities. This process does not merely disrupt individual lives; it <span class="highlight" data-word="dismantles" data-meaning="membongkar / menghancurkan">dismantles</span> social networks, cultural institutions, and community identity that took decades to build.

Recent scholarship has challenged the simple narrative that gentrification universally improves neighborhoods. Studies using longitudinal census data find that while commercial activity increases, educational and health outcomes for displaced populations do not improve — and may worsen due to the instability of forced relocation.

A growing number of urban planners advocate for "equitable development" models — strategies that invite investment while implementing <span class="highlight" data-word="anti-displacement" data-meaning="anti-penggusuran">anti-displacement</span> policies, such as community land trusts and affordable housing mandates.`,
      questions: [
        {
          q: 'The passage primarily discusses...',
          opts: ['The economic benefits of urban renovation', 'The sociological debate over the costs and benefits of gentrification', 'The history of neighborhood planning in the United States', 'How to invest in real estate in urban areas'],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'What is the most significant concern critics raise about gentrification?',
          opts: ['It reduces property taxes', 'It increases traffic and noise pollution', 'It displaces long-term, low-income residents from their communities', 'It discourages new businesses from opening'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What does recent scholarship using longitudinal census data suggest about displaced populations?',
          opts: ['Their educational and health outcomes improve significantly', 'They benefit financially from the increased neighborhood value', 'Their outcomes do not improve and may worsen due to forced relocation', 'They typically return to the neighborhood within two years'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'The word "dismantles" in the passage is closest in meaning to...',
          opts: ['Strengthens and preserves', 'Takes apart / Destroys gradually', 'Observes and records', 'Rebuilds and revitalizes'],
          answer: 1,
          type: 'vocabulary'
        },
        {
          q: 'What does the author suggest is a more socially responsible alternative to unchecked gentrification?',
          opts: ['Preventing all new investment in urban areas', 'Equitable development with anti-displacement policies', 'Rebuilding cities from scratch', 'Moving low-income populations to rural areas'],
          answer: 1,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r088',
      level: 'toefl',
      title: 'Language Extinction and Linguistic Diversity',
      category: 'Academic',
      content: `Of the approximately 7,000 languages currently spoken worldwide, linguists estimate that between 50% and 90% will be <span class="highlight" data-word="extinct" data-meaning="punah">extinct</span> by the end of the 21st century. A language is considered endangered when it is no longer being transmitted to children as a first language. The dominant drivers of this crisis include <span class="highlight" data-word="urbanization" data-meaning="urbanisasi">urbanization</span>, economic pressures to adopt dominant languages, and the historical <span class="highlight" data-word="legacy" data-meaning="warisan / dampak masa lalu">legacy</span> of colonial language policies.

The loss of a language is not merely a cultural tragedy; it represents an <span class="highlight" data-word="irreplaceable" data-meaning="tak tergantikan">irreplaceable</span> loss of human cognitive and ecological knowledge. Many endangered languages encode unique conceptual systems, <span class="highlight" data-word="classification" data-meaning="klasifikasi / penggolongan">classification</span> schemes for plants and animals, and environmental knowledge that has no equivalent in dominant world languages. When a language dies, this knowledge effectively vanishes.

<span class="highlight" data-word="Revitalization" data-meaning="revitalisasi / pemulihan">Revitalization</span> efforts — such as the successful revival of Hebrew and ongoing programs for Welsh, Māori, and Hawaiian — demonstrate that language death is not inevitable. However, such efforts require substantial political will, community engagement, and financial investment. Crucially, revitalization must be community-driven to be <span class="highlight" data-word="sustainable" data-meaning="berkelanjutan">sustainable</span>; external interventions imposed without community input have historically failed.`,
      questions: [
        {
          q: 'According to the passage, what percentage of current languages may be extinct by 2100?',
          opts: ['10–20%', '30–40%', '50–90%', 'Nearly 100%'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'Beyond cultural loss, what other type of loss does language extinction represent?',
          opts: ['Loss of global trade networks', 'Loss of irreplaceable ecological and cognitive knowledge encoded in the language', 'Loss of national economic productivity', 'Loss of scientific terminology'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What does the successful revival of Hebrew demonstrate?',
          opts: ['That language revival is only possible for ancient languages', 'That language death is not inevitable and revitalization can succeed', 'That colonial policies were beneficial in the long run', 'That modern technology is the only solution'],
          answer: 1,
          type: 'inference'
        },
        {
          q: 'The word "revitalization" in the passage most nearly means...',
          opts: ['The destruction of a cultural practice', 'The process of restoring life and vigor to something that was dying', 'A government policy restricting language use', 'A study of language history'],
          answer: 1,
          type: 'vocabulary'
        },
        {
          q: 'The author suggests that for revitalization efforts to be sustainable, they must be...',
          opts: ['Funded entirely by international organizations', 'Imposed by government legislation', 'Community-driven rather than externally imposed', 'Limited to school-age children'],
          answer: 2,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r089',
      level: 'toefl',
      title: 'Behavioral Economics: Nudge Theory',
      category: 'Academic',
      content: `Traditional economic theory assumes that individuals make rational decisions by carefully evaluating all available options and selecting the one that <span class="highlight" data-word="maximizes" data-meaning="memaksimalkan">maximizes</span> their personal utility. <span class="highlight" data-word="Behavioral economics" data-meaning="ekonomi perilaku">Behavioral economics</span>, developed by scholars including Daniel Kahneman and Richard Thaler, challenges this assumption by demonstrating that human decision-making is systematically influenced by cognitive biases, social norms, and the way choices are <span class="highlight" data-word="framed" data-meaning="dikemas / dipaparkan">framed</span>.

Thaler and Sunstein's concept of the "nudge" — detailed in their 2008 book — proposes that by thoughtfully designing the environments in which people make decisions (called "choice architectures"), policymakers can predictably <span class="highlight" data-word="steer" data-meaning="mengarahkan">steer</span> behavior toward better outcomes without restricting freedom of choice. Classic examples include setting healthy food as the <span class="highlight" data-word="default" data-meaning="pilihan bawaan / yang otomatis dipilih">default</span> option in school cafeterias, or enrolling employees in pension plans <span class="highlight" data-word="automatically" data-meaning="secara otomatis">automatically</span> (with opt-out options).

Critics raise concerns about the <span class="highlight" data-word="paternalism" data-meaning="paternalisme / sikap penguasa yang memperlakukan rakyat seperti anak kecil">paternalism</span> inherent in nudge theory — the idea that policymakers presume to know what is best for individuals. Defenders counter that all choice architectures inevitably nudge people in some direction; the question is whether nudges are <span class="highlight" data-word="transparent" data-meaning="transparan / terbuka">transparent</span> and aligned with the public good.`,
      questions: [
        {
          q: 'What is the central concept introduced by Thaler and Sunstein?',
          opts: ['That traditional economics is completely correct', 'That governments should restrict all freedom of choice', 'That designing "choice architectures" can predictably steer better decisions without limiting choice', 'That cognitive biases should be eliminated through education'],
          answer: 2,
          type: 'main_idea'
        },
        {
          q: 'Which of the following is an example of a "nudge" mentioned in the passage?',
          opts: ['Banning unhealthy food from schools entirely', 'Fining people who don\'t save for retirement', 'Setting healthy food as the default option in cafeterias', 'Mandating all employees join pension plans by law'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What is the main criticism of nudge theory mentioned in the passage?',
          opts: ['It is too complicated to implement in real policy', 'It is ineffective at changing behavior', 'It is paternalistic — assuming policymakers know what\'s best for individuals', 'It only works in wealthy countries'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'The word "default" in the passage refers to...',
          opts: ['A financial failure or debt', 'The option that is automatically selected if no other choice is made', 'The most popular product in a market', 'A legal obligation for all citizens'],
          answer: 1,
          type: 'vocabulary'
        },
        {
          q: 'How do defenders of nudge theory respond to accusations of paternalism?',
          opts: ['They admit that nudges should be hidden from the public', 'They argue that all choice architectures nudge behavior; the key is whether nudges are transparent and beneficial', 'They claim individuals should have no freedom of choice at all', 'They propose eliminating behavioral economics research'],
          answer: 1,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r090',
      level: 'toefl',
      title: 'Fire Ecology: The Necessary Role of Wildfire',
      category: 'Academic',
      content: `For much of the 20th century, wildfire was treated as a uniformly <span class="highlight" data-word="destructive" data-meaning="merusak / destruktif">destructive</span> force to be suppressed as rapidly and completely as possible. Policies of total fire suppression, most famously codified in the United States Smokey Bear campaign, were adopted across much of the temperate world. However, contemporary fire ecology has fundamentally <span class="highlight" data-word="revised" data-meaning="merevisi / mengubah">revised</span> this understanding.

Research now demonstrates that many ecosystems are not merely tolerant of periodic fire — they are fundamentally <span class="highlight" data-word="dependent" data-meaning="bergantung">dependent</span> on it. Fire <span class="highlight" data-word="recycles" data-meaning="mendaur ulang / mengolah kembali">recycles</span> nutrients from dead organic matter into the soil, reduces the <span class="highlight" data-word="accumulation" data-meaning="akumulasi / penumpukan">accumulation</span> of flammable fuel loads, and creates habitat mosaics that support greater biodiversity than either continuous burned or unburned landscapes. Species such as the lodgepole pine have evolved serotinous cones — cones that open and release seeds only when exposed to the intense heat of a fire.

The paradox of 20th-century fire suppression is that by preventing small, manageable fires, it allowed <span class="highlight" data-word="catastrophic" data-meaning="bencana / sangat merusak">catastrophic</span> fuel loads to build up over decades. When fires do ignite in these fuel-rich environments — often exacerbated by climate change — they burn with unprecedented intensity, overwhelming the very ecosystems suppression was designed to protect. Modern fire management now employs <span class="highlight" data-word="prescribed" data-meaning="yang direncanakan / disengaja">prescribed</span> burns — deliberate, controlled fires set under safe conditions — as a key tool for ecosystem restoration and risk reduction.`,
      questions: [
        {
          q: 'What is the main argument of this passage?',
          opts: ['All wildfires should be suppressed immediately', 'Fire is purely destructive and has no ecological benefit', 'Fire is a natural process many ecosystems depend on, and total suppression is counterproductive', 'Climate change is the only cause of catastrophic wildfires'],
          answer: 2,
          type: 'main_idea'
        },
        {
          q: 'What ecological functions does fire perform, according to the passage?',
          opts: ['It eliminates all plant and animal life', 'It recycles nutrients, reduces fuel loads, and creates biodiverse habitats', 'It only affects soil chemistry with no other effect', 'It prevents the spread of invasive species exclusively'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'What is a "serotinous cone" as described in the passage?',
          opts: ['A type of seed that grows only in wet conditions', 'A cone that opens and releases seeds only after exposure to intense fire heat', 'A prehistoric plant species that survived all fires', 'A synthetic seed developed for forest restoration'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'The word "prescribed" as used in the phrase "prescribed burns" means...',
          opts: ['Unplanned and accidental', 'Deliberately planned and controlled', 'Required by law to be suppressed', 'Caused naturally by lightning'],
          answer: 1,
          type: 'vocabulary'
        },
        {
          q: 'What was the unintended consequence of 20th-century fire suppression policies?',
          opts: ['It reduced the diversity of forest ecosystems', 'It caused more small fires to occur throughout the year', 'It allowed fuel loads to build up, leading to more catastrophic fires when they eventually occurred', 'It eliminated fire-dependent species immediately'],
          answer: 2,
          type: 'inference'
        }
      ]
    },
    {
      id: 'r091',
      level: 'toefl',
      title: 'The Fermi Paradox and the Search for Extraterrestrial Life',
      category: 'Academic',
      content: `In 1950, physicist Enrico Fermi posed a deceptively simple question at a lunch conversation: "Where is everybody?" The universe is approximately 13.8 billion years old and contains an estimated 200 billion trillion stars — many of which host planetary systems. Even under <span class="highlight" data-word="conservative" data-meaning="konservatif / berhati-hati">conservative</span> assumptions, the probability of life arising elsewhere seems extraordinarily high. Yet we have found no confirmed evidence of extraterrestrial <span class="highlight" data-word="intelligence" data-meaning="kecerdasan">intelligence</span>. This tension is known as the Fermi Paradox.

Proposed solutions fall into two broad categories: those that argue intelligent life is <span class="highlight" data-word="exceedingly" data-meaning="sangat / luar biasa">exceedingly</span> rare (the "Rare Earth" hypothesis), and those that suggest intelligent civilizations exist but are silent, distant, short-lived, or actively avoiding contact (the "Great Filter" and "Dark Forest" theories).

The Great Filter hypothesis, proposed by economist Robin Hanson, suggests that there is some universal barrier — perhaps the emergence of complex multicellular life, or the development of intelligence itself — that most civilizations fail to <span class="highlight" data-word="surmount" data-meaning="mengatasi / melampaui">surmount</span>. The critical and unsettling question is whether humanity has already passed this filter — or whether it lies ahead of us, in forms such as self-inflicted environmental or technological <span class="highlight" data-word="catastrophe" data-meaning="bencana">catastrophe</span>.

The ongoing work of the Search for Extraterrestrial Intelligence (SETI) program uses radio telescopes and optical instruments to scan the cosmos for <span class="highlight" data-word="anomalous" data-meaning="anomali / tidak normal">anomalous</span> signals, though no verified extraterrestrial signal has yet been detected.`,
      questions: [
        {
          q: 'What is the Fermi Paradox as described in the passage?',
          opts: ['The theory that the universe contains no other life', 'The contradiction between the high probability of extraterrestrial life and the absence of confirmed evidence for it', 'Fermi\'s proof that intelligent life can only exist on Earth', 'The debate between physicists and biologists about the origin of life'],
          answer: 1,
          type: 'main_idea'
        },
        {
          q: 'What do "Rare Earth" hypothesis supporters argue?',
          opts: ['Intelligent civilizations exist but are deliberately hiding', 'The universe is too young to have developed life', 'Intelligent life is extremely uncommon in the universe', 'All civilizations eventually destroy themselves'],
          answer: 2,
          type: 'detail'
        },
        {
          q: 'What is the "Great Filter" and why is it described as "unsettling"?',
          opts: ['It refers to the difficulty of traveling between stars; it is unsettling because it makes space travel impossible', 'It is a universal barrier few civilizations survive; it is unsettling because it may still be ahead of humanity', 'It is a theory that the universe is a simulation; it is unsettling because it challenges scientific methods', 'It describes the danger of making contact with aliens; it is unsettling because it could lead to invasion'],
          answer: 1,
          type: 'detail'
        },
        {
          q: 'The word "surmount" in the passage most nearly means...',
          opts: ['To fall completely', 'To study carefully', 'To overcome or get past', 'To ignore intentionally'],
          answer: 2,
          type: 'vocabulary'
        },
        {
          q: 'It can be inferred from the passage that the author considers the Fermi Paradox...',
          opts: ['A fully solved problem in modern astrophysics', 'A philosophical question with no real scientific relevance', 'A deeply significant and unresolved question with potential implications for humanity\'s future', 'A minor curiosity that scientists no longer take seriously'],
          answer: 2,
          type: 'inference'
        }
      ]
    }
  ];
}
