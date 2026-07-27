# 🚀 QuizPilot

**QuizPilot** adalah framework otomasi browser berbasis **Playwright** untuk mengerakan quiz secara otomatis dengan konfigurasi desentralisasi via `config.json`. Anda dapat mengatur HTML tags apa yang di-highlight, selector mana yang diambil sebagai soal/jawaban, serta memilih jawaban secara manual melalui CLI terminal.

---

## 📁 Struktur Project

```
QuizPilot/
├── config.json              # File konfigurasi utama (DIUBAH USER)
├── package.json
├── .env.example
├── src/
│   ├── index.js             # CLI Entry Point
│   ├── runner.js            # Main Automation Loop
│   ├── browser.js           # Playwright Browser Setup
│   ├── highlighter.js       # Dynamic HTML Highlighting engine
│   ├── quiz-solver.js       # Quiz extraction & Manual CLI Input logic
│   └── utils/
│       ├── config-loader.js # Config Parser & Validator
│       └── logger.js        # Console Logging Utilities
├── screenshots/             # Tempat penyimpanan screenshot otomatis
└── README.md
```

---

## 🛠️ Instalasi

1. Clone atau buka directory project:
   ```bash
   cd QuizPilot
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Install Playwright browser binaries:
   ```bash
   npx playwright install chromium
   ```

---

## ⚙️ Konfigurasi (`config.json`)

Semua behavior dan selector diatur di `config.json` tanpa perlu mengubah kode JavaScript.

```json
{
  "browser": {
    "engine": "chromium",       // chromium, firefox, webkit
    "headless": false,          // set true untuk background mode
    "slowMo": 200,              // delay antar aksi (ms)
    "viewport": { "width": 1280, "height": 800 }
  },
  "target": {
    "url": "https://example.com/quiz",
    "waitForSelector": ".quiz-container"
  },
  "selectors": {
    "questionText": ".question-title",
    "answerOptions": ".answer-option",
    "radioInput": "input[type=radio]",
    "submitButton": ".btn-submit",
    "nextButton": ".btn-next"
  },
  "highlight": {
    "enabled": true,
    "question": {
      "tags": ["h2", ".question-title"],
      "style": "outline: 3px solid #00FF88 !important; background: rgba(0, 255, 136, 0.15) !important;"
    },
    "answer": {
      "tags": [".answer-option", "label", "input[type=radio]"],
      "style": "outline: 2px solid #3B82F6 !important; background: rgba(59, 130, 246, 0.15) !important;"
    },
    "selected": {
      "style": "outline: 3px solid #F59E0B !important; background: rgba(245, 158, 11, 0.25) !important;"
    }
  },
  "behavior": {
    "autoAnswer": false,
    "delayBetweenActions": 1000,
    "screenshotOnEachStep": true,
    "screenshotDir": "screenshots",
    "manualConfirmBeforeSubmit": true
  },
  "manualInput": {
    "enabled": true,
    "promptStyle": "cli"
  }
}
```

---

## 🏃 Cara Menjalankan

### 1. Dry Run (Cek Konfigurasi)
```bash
npm run test:dry
```

### 2. Jalankan Automation
```bash
npm start
```

### 3. Menggunakan Custom Config File
```bash
node src/index.js --config my-custom-config.json
```

---

## 🎨 Fitur Highlight HTML Desentralisasi

Komponen `highlighter.js` akan membaca tag yang dimasukkan dalam `config.json` pada objek `highlight.question.tags` dan `highlight.answer.tags`. 

Contoh: Jika Anda ingin meng-highlight tag `<h3>`, `<p class="soal">`, atau `<input type="radio">`, cukup masukkan ke array `tags` di `config.json`!
