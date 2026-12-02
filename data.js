const i18n = {
  id: {
    a11y: { skip: "Lewati ke konten utama" },
    controls: {
      lang: "Ganti bahasa",
      theme: "Ganti tema editor",
      motion: "Atur animasi",
      themeNames: "Midnight → Paper → Monokai → Teal"
    },
    nav: {
      about: "README.md", projects: "projects.js", skills: "skills.json",
      gallery: "gallery/", journey: "git-log", contact: "contact.sh"
    },
    projects: {
      title: "// 02 Etalase Karya",
      subtitle: "Eksperimen yang pernah saya kerjakan.",
      filterAll: "Semua", filterWeb: "Web", filterGame: "Game", filterUiux: "UI/UX",
      tech: "Teknologi", viewCode: "Lihat Kode", openDemo: "Buka Demo",
      challenge: "Tantangan", solution: "Solusi", result: "Hasil",
      related: "Proyek terkait"
    },
    skills: {
      title: "// 03 Keahlian",
      subtitle: "Penilaian jujur, bukan klaim kosong.",
      core: "Core Stack", sandbox: "Sandbox / Eksplorasi"
    },
    gallery: {
      title: "// 04 Papan Catatan",
      subtitle: "Catatan lapangan dari hidup di luar layar.",
      filterAll: "Semua", fieldNote: "Catatan Lapangan", prototype: "Prototipe",
      viewCase: "Lihat Studi Kasus →"
    },
    journey: {
      title: "// 05 Perjalanan Belajar",
      subtitle: "Riwayat commit hidup saya."
    },
    contact: {
      title: "// 06 Kontak",
      subtitle: "Kirim pesan seperti di zaman mesin tik.",
      name: "Nama", namePlaceholder: "Siapa Anda?",
      email: "Email", emailPlaceholder: "email@contoh.com",
      message: "Pesan", messagePlaceholder: "Minimal 10 karakter.",
      submit: "Kirim", sending: "Mengirim...",
      success: "Pesan terkirim! Saya akan balas dalam 1-2 hari kerja.",
      error: "Gagal mengirim. Coba lagi atau email langsung.",
      copy: "Salin", copied: "Email disalin",
      chipWeb: "Tawaran Proyek Web/Game",
      chipKolab: "Ajakan Kolaborasi",
      chipSapa: "Sekadar Menyapa",
      validation: {
        nameRequired: "Nama wajib diisi.",
        emailRequired: "Email wajib diisi.",
        emailInvalid: "Format email tidak valid.",
        messageRequired: "Pesan wajib diisi.",
        messageMin: "Pesan minimal 10 karakter."
      }
    },
    terminal: {
      help: "Perintah: help, whoami, projects, skills, cv, clear",
      whoami: "Irkham Daffa Fahrezi. Siswa SMK. Web & Game Developer.",
      cv: "Membuka CV...",
      notFound: "Perintah tidak ditemukan. Ketik 'help'."
    },
    footer: {
      philosophy: "Lebih baik selesai daripada sempurna — lalu perbaiki besok.",
      rights: "Dibangun dengan tangan, tanpa library eksternal."
    }
  },
  en: {
    a11y: { skip: "Skip to main content" },
    controls: {
      lang: "Switch language",
      theme: "Toggle editor theme",
      motion: "Adjust motion",
      themeNames: "Midnight → Paper → Monokai → Teal"
    },
    nav: {
      about: "README.md", projects: "projects.js", skills: "skills.json",
      gallery: "gallery/", journey: "git-log", contact: "contact.sh"
    },
    projects: {
      title: "// 02 Projects",
      subtitle: "Experiments I've tinkered with.",
      filterAll: "All", filterWeb: "Web", filterGame: "Game", filterUiux: "UI/UX",
      tech: "Tech Stack", viewCode: "View Code", openDemo: "Open Demo",
      challenge: "Challenge", solution: "Solution", result: "Result",
      related: "Related projects"
    },
    skills: {
      title: "// 03 Skills",
      subtitle: "Honest self-assessment, not empty claims.",
      core: "Core Stack", sandbox: "Sandbox / Exploration"
    },
    gallery: {
      title: "// 04 Gallery",
      subtitle: "Field notes from life off-screen.",
      filterAll: "All", fieldNote: "Field Notes", prototype: "Prototypes",
      viewCase: "View Case Study →"
    },
    journey: {
      title: "// 05 Git Log",
      subtitle: "Commit history of my journey."
    },
    contact: {
      title: "// 06 Contact",
      subtitle: "Send a message like in the typewriter days.",
      name: "Name", namePlaceholder: "Who are you?",
      email: "Email", emailPlaceholder: "email@example.com",
      message: "Message", messagePlaceholder: "Minimum 10 characters.",
      submit: "Send", sending: "Sending...",
      success: "Message sent! I'll reply within 1-2 business days.",
      error: "Failed to send. Try again or email directly.",
      copy: "Copy", copied: "Email copied",
      chipWeb: "Web/Game Project Offer",
      chipKolab: "Collaboration Invite",
      chipSapa: "Just Saying Hi",
      validation: {
        nameRequired: "Name is required.",
        emailRequired: "Email is required.",
        emailInvalid: "Invalid email format.",
        messageRequired: "Message is required.",
        messageMin: "Message must be at least 10 characters."
      }
    },
    terminal: {
      help: "Commands: help, whoami, projects, skills, cv, clear",
      whoami: "Irkham Daffa Fahrezi. Vocational Student. Web & Game Developer.",
      cv: "Opening CV...",
      notFound: "Command not found. Type 'help'."
    },
    footer: {
      philosophy: "Better done than perfect — then improve tomorrow.",
      rights: "Built by hand, without external libraries."
    }
  }
};

const projects = [
  {
    id: "mafia", title: "Mafia Game",
    desc: {
      id: "Game deduksi sosial berbasis browser. Merancang state machine peran, alur giliran malam–siang, log kejadian, dan UI pixel-art yang tetap terbaca di layar kecil.",
      en: "Browser-based social deduction game. Designed role state machines, night-day turn flow, event logs, and pixel-art UI that stays legible on small screens."
    },
    challenge: {
      id: "Sulit membuat logika giliran malam-siang tanpa bug, apalagi sinkronisasi state antar pemain.",
      en: "Hard to build night-day turn logic without bugs, let alone sync state between players."
    },
    solution: {
      id: "Menggunakan state machine sederhana di JS dengan phase 'night', 'discussion', 'vote', dan event log terpusat.",
      en: "Used a simple state machine in JS with 'night', 'discussion', 'vote' phases and centralized event log."
    },
    result: {
      id: "Game berjalan lancar untuk 10+ pemain, jadi favorit main bareng teman sekelas.",
      en: "Game runs smoothly for 10+ players, became a favorite for class game nights."
    },
    img: "mafia.png", color: "#8B3A3A", category: "game",
    tech: ["HTML", "CSS", "JavaScript", "GitHub Pages"],
    link: "https://github.com/ikanbunterl/mafia-game", year: "2025",
    related: ["doodle", "rng2"]
  },
  {
    id: "doodle", title: "DoodleLeap",
    desc: {
      id: "Pemain menggambar pijakan tinta sendiri. Menangani fisika platform, combo bounce, tinta emas, serta lima mekanik baru: gunting, tinta tumpah, roket pensil, platform rapuh, dan penggaris geser.",
      en: "Players draw their own ink platforms. Handled platform physics, combo bounce, golden ink, and five new mechanics: scissors, ink spill, pencil rocket, fragile platforms, and sliding ruler."
    },
    challenge: {
      id: "Collision detection untuk platform yang digambar user — bentuknya tidak beraturan dan berubah setiap frame.",
      en: "Collision detection for user-drawn platforms — irregular shapes that change every frame."
    },
    solution: {
      id: "Sampling titik di sepanjang garis yang digambar, lalu cek collision per titik dengan bounding box player.",
      en: "Sampled points along drawn lines, then checked per-point collision against player bounding box."
    },
    result: {
      id: "Fisika terasa natural, pemain bisa kreatif tanpa frustrasi. 5 mekanik bonus menambah replay value.",
      en: "Physics feels natural, players can be creative without frustration. 5 bonus mechanics add replay value."
    },
    img: "doodle.png", color: "#4A7C59", category: "game",
    tech: ["Canvas API", "JavaScript", "Game Physics"],
    link: "https://github.com/ikanbunterl/doodleleap", year: "2025",
    related: ["mafia", "rng"]
  },
  {
    id: "rng", title: "RNG Simulator",
    desc: {
      id: "Simulator probabilitas dengan animasi roll, riwayat hasil, dan visual rarity. Dibuat untuk mengeksplorasi cara randomness terasa adil dan tetap seru.",
      en: "Probability simulator with roll animations, result history, and rarity visuals. Built to explore how randomness feels fair and still fun."
    },
    challenge: {
      id: "Membuat RNG yang terasa 'adil' padahal komputer tidak benar-benar random — user sering merasa dicurangi.",
      en: "Making RNG feel 'fair' even though computers aren't truly random — users often feel cheated."
    },
    solution: {
      id: "Implementasi pity system + visualisasi distribusi hasil agar user paham probabilitasnya bekerja.",
      en: "Implemented pity system + result distribution visualization so users understand the odds."
    },
    result: {
      id: "User bisa test hoki tanpa keluar uang. Tool edukasi tentang gacha disguised as game.",
      en: "Users can test luck without spending money. Educational tool about gacha disguised as a game."
    },
    img: "rng.png", color: "#B8860B", category: "web",
    tech: ["HTML", "CSS", "JavaScript"],
    link: "https://github.com/ikanbunterl/rng-simulator", year: "2025",
    related: ["rng2", "bot"]
  },
  {
    id: "rng2", title: "Food Gacha",
    desc: {
      id: "Gacha kuliner dengan sistem rarity, pity counter, dan koleksi yang tersimpan di perangkat. Fokus pada animasi reveal yang ringan dan antarmuka 8-bit yang konsisten.",
      en: "Culinary gacha with a rarity system, pity counter, and device-stored collection. Focused on lightweight reveal animations and a consistent 8-bit interface."
    },
    challenge: {
      id: "Menjaga animasi reveal tetap smooth di HP low-end meski banyak partikel dan efek.",
      en: "Keeping reveal animations smooth on low-end phones despite lots of particles and effects."
    },
    solution: {
      id: "Optimasi dengan requestAnimationFrame, mengurangi reflow DOM, dan pakai CSS transforms (GPU-accelerated).",
      en: "Optimized with requestAnimationFrame, minimized DOM reflows, and used CSS transforms (GPU-accelerated)."
    },
    result: {
      id: "60fps stabil di device murah. Koleksi tersimpan rapi di localStorage tanpa backend.",
      en: "Stable 60fps on budget devices. Collection stored neatly in localStorage without a backend."
    },
    img: "rng2.jpg", color: "#D2691E", category: "game",
    tech: ["JavaScript", "CSS", "localStorage"],
    link: "https://github.com/ikanbunterl/food-gacha", year: "2025",
    related: ["rng", "mafia"]
  },
  {
    id: "bot", title: "Bot Kelas",
    desc: {
      id: "Otomasi info kelas harian dari data JSON menjadi kartu pesan yang rapi dan konsisten, dengan template jadwal, seragam, piket, dan tugas.",
      en: "Automated daily class info from JSON data into neat, consistent message cards, with templates for schedules, uniforms, cleaning duties, and assignments."
    },
    challenge: {
      id: "Format info kelas tiap hari berubah — perlu template yang fleksibel tapi tetap rapi.",
      en: "Class info format changes daily — needed flexible but still neat templates."
    },
    solution: {
      id: "Buat template engine sederhana di Python dengan variable substitution dan conditional rendering.",
      en: "Built a simple template engine in Python with variable substitution and conditional rendering."
    },
    result: {
      id: "Wali kelas & teman sekelas tidak perlu lagi tanya 'besok pakai seragam apa?' — bot sudah jawab.",
      en: "Homeroom teacher & classmates no longer ask 'what uniform tomorrow?' — the bot already answers."
    },
    img: "pelajaran.jpg", color: "#5865F2", category: "web",
    tech: ["Python", "pygetwindow", "JSON"],
    link: "https://github.com/ikanbunterl/bot-kelas", year: "2025",
    related: ["rng", "quotes"]
  },
  {
    id: "quotes", title: "Quotes Hari Ini",
    desc: {
      id: "Aplikasi web generator kutipan harian dengan tampilan bersih dan tombol salin cepat untuk dibagikan ke media sosial.",
      en: "Daily quote generator web app with a clean layout and quick-copy action for social sharing."
    },
    challenge: {
      id: "Menyajikan kutipan acak yang tetap nyaman dibaca di berbagai ukuran layar tanpa membuat tampilan terasa kosong.",
      en: "Presenting random quotes that remain readable across screen sizes without making the layout feel empty."
    },
    solution: {
      id: "Merancang tipografi kutipan yang proporsional, pengaturan state kutipan acak di JavaScript, serta deployment otomatis melalui Vercel.",
      en: "Designed proportional quote typography, random quote state handling in JavaScript, and automated deployment via Vercel."
    },
    result: {
      id: "Website ringan yang cepat diakses dari ponsel maupun desktop untuk mencari inspirasi bacaan singkat setiap hari.",
      en: "Lightweight site that loads fast on mobile and desktop for quick daily reading inspiration."
    },
    img: null, color: "#2DD4BF", category: "web",
    tech: ["HTML", "CSS", "JavaScript", "Vercel"],
    link: "https://github.com/ikanbunterl/Quoteshariini",
    demo: "https://quotes-hari-ini.vercel.app/",
    year: "2026",
    related: ["bot", "rng"]
  }
];

const skills = [
  { id: "html", name: "HTML5", value: 90,
    note: { id: "HTML semantik & aksesibel.", en: "Semantic & accessible HTML." }, color: "#F5B642" },
  { id: "css", name: "CSS3 & Responsive", value: 88,
    note: { id: "Layout modern dengan Grid & Flexbox.", en: "Modern layout with Grid & Flexbox." }, color: "#2DD4BF" },
  { id: "js", name: "JavaScript", value: 82,
    note: { id: "Cukup untuk game satu layar.", en: "Enough for single-screen games." }, color: "#F5B642" },
  { id: "canvas", name: "Canvas API", value: 80,
    note: { id: "Animasi & game 2D.", en: "2D animations & games." }, color: "#F5B642" },
  { id: "uiux", name: "UI/UX Design", value: 78,
    note: { id: "Fokus pada aksesibilitas & kenyamanan.", en: "Focus on accessibility & comfort." }, color: "#2DD4BF" },
  { id: "git", name: "Git & GitHub", value: 72,
    note: { id: "Version control & kolaborasi.", en: "Version control & collaboration." }, color: "#8A8F98" },
  { id: "python", name: "Python", value: 70,
    note: { id: "Untuk scripting & otomasi.", en: "For scripting & automation." }, color: "#8A8F98" }
];

const gallery = [
  { id: "beach", role: "fieldNote", img: "beach.jpg", color: "#E6A870",
    caption: { id: "Tempat saya berpikir.", en: "Where I think." } },
  { id: "cathedral", role: "fieldNote", img: "cathedral.jpg", color: "#6B7280",
    caption: { id: "Belajar dari proporsi.", en: "Learning from proportion." } },
  { id: "group", role: "fieldNote", img: "group-cafe.jpg", color: "#A78B74",
    caption: { id: "Kolaborasi & diskusi.", en: "Collaboration & discussion." } },
  { id: "icecream", role: "fieldNote", img: "icecream.jpg", color: "#F9A8D4",
    caption: { id: "Rayakan hal kecil.", en: "Celebrate the small things." } },
  { id: "mafia", role: "prototype", img: "mafia.png", color: "#8B3A3A",
    caption: { id: "Mafia Game", en: "Mafia Game" }, projectLink: "mafia" },
  { id: "doodle", role: "prototype", img: "doodle.png", color: "#4A7C59",
    caption: { id: "DoodleLeap", en: "DoodleLeap" }, projectLink: "doodle" },
  { id: "rng", role: "prototype", img: "rng.png", color: "#B8860B",
    caption: { id: "RNG Simulator", en: "RNG Simulator" }, projectLink: "rng" },
  { id: "rng2", role: "prototype", img: "rng2.jpg", color: "#D2691E",
    caption: { id: "Food Gacha", en: "Food Gacha" }, projectLink: "rng2" },
  { id: "bot", role: "prototype", img: "pelajaran.jpg", color: "#5865F2",
    caption: { id: "Bot Kelas", en: "Class Bot" }, projectLink: "bot" }
];

const journey = [
  { chapter: "01", title: { id: "Berawal dari layar game", en: "Started from the game screen" },
    content: { id: "Awalnya saya cuma suka bermain game. Lama-lama muncul rasa penasaran soal bagaimana karakter bergerak, skor dihitung, dan aturan main bekerja di balik layar.", en: "I just liked playing games at first. Eventually, I got curious about how characters move, how scores are calculated, and how the rules work behind the screen." }, color: "#F5B642" },
  { chapter: "02", title: { id: "Python dan hitungan pertama", en: "Python and the first calculations" },
    content: { id: "Rasa penasaran itu membawa saya masuk ke dunia Python. Proyek pertama saya sangat sederhana, yaitu program matematika dasar di terminal untuk menghitung rumus dan menguji logika angka.", en: "That curiosity led me into Python. My first project was simple: a basic terminal math program to calculate formulas and test number logic." }, color: "#2DD4BF" },
  { chapter: "03", title: { id: "Menekuni JavaScript", en: "Diving into JavaScript" },
    content: { id: "Program berbasis teks terasa kurang interaktif, jadi saya pindah mendalami JavaScript. Lewat browser, saya mulai merakit game dan simulasi yang bisa langsung dimainkan orang lain.", en: "Text-based programs felt less interactive, so I moved to JavaScript. Through the browser, I started building games and simulations others could play directly." }, color: "#8B3A3A" },
  { chapter: "04", title: { id: "Fase bongkar pasang banyak bahasa", en: "Tinkering with many languages" },
    content: { id: "Setelah paham dasar logika, saya mencoba berbagai bahasa dan engine lain. Saya mengutak-atik Ruby, PHP, Python, JavaScript, Java, Godot, hingga Lua untuk melihat cara kerja masing-masing alat.", en: "After grasping basic logic, I tried various other languages and engines. I tinkered with Ruby, PHP, Python, JavaScript, Java, Godot, and Lua to see how each tool works." }, color: "#4A7C59" },
  { chapter: "05", title: { id: "Fokus sekarang", en: "Current focus" },
    content: { id: "Eksplorasi acak itu membantu saya memilih alat yang pas untuk tiap masalah. Sekarang saya memfokuskan waktu di pengembangan web, game browser ringan, dan antarmuka yang rapi.", en: "Random exploration helped me pick the right tool for each problem. Now I focus my time on web development, lightweight browser games, and clean interfaces." }, color: "#5865F2" }
];

const personal = {
  name: "Irkham Daffa Fahrezi",
  identity: { id: "Siswa SMK · Web & Game Developer", en: "Vocational Student · Web & Game Developer" },
  email: "email@irkhamdaffa74.com",
  github: "ikanbunterl",
  instagram: "someoneajahhh",
  web: "ikanbunterl.github.io/portofolioo"
};