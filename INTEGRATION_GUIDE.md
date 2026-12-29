# Panduan Integrasi Tim Basket Spiritz (Opsi 2 — Satu Repo & Satu URL Vercel)

Repositori ini dirancang agar kode milik **Pelatih**, **Scout**, dan **Staf Data** tetap terpisah rapi per folder, namun saling terhubung melalui **satu kontrak `localStorage` bersama** (`spiritz_db_v1`).

---

## 1. Struktur Folder

```text
spiritz-web-app/
├── index.html                  # Halaman Entry / Portal Pilih Peran
├── vercel.json                 # Konfigurasi hosting statis Vercel
├── shared/
│   ├── spiritz-store.js        # SINGLE SOURCE OF TRUTH (localStorage['spiritz_db_v1'])
│   └── spiritz-theme.css       # Palet warna, tipografi, tombol & pill bersama
├── pelatih/
│   ├── index.html              # Dashboard Pelatih (13 layar lengkap sesuai Figma)
│   ├── pelatih.css
│   └── pelatih.js
├── scout/
│   └── index.html              # GANTI dengan file HTML/CSS/JS teman bagian Scout
├── staf-data/
│   └── index.html              # GANTI dengan file HTML/CSS/JS teman bagian Staf Data
└── INTEGRATION_GUIDE.md
```

---

## 2. Langkah Menggabungkan Kode Teman

### A. Untuk Anggota Peran **Scout** (`SC01–SC04`)
1. Masukkan seluruh file HTML/CSS/JS milik temanmu ke dalam folder `/scout/`.
2. Tambahkan script store bersama sebelum script utama temanmu (gunakan path absolut `/` agar aman di Vercel & `npx serve`):
   ```html
   <script src="/shared/spiritz-store.js"></script>
   ```
3. Gunakan API berikut untuk sinkronisasi otomatis dengan Pelatih:
   - **SC02 — Ambil daftar calon yang ditugaskan Pelatih:**
     ```js
     const daftarTugas = SpiritzStore.getAssignedProspects();
     // atau filter per scout: SpiritzStore.getAssignedProspects('SC-01')
     ```
   - **SC03 — Ambil angka pembanding Pemain Tim Basket Spiritz (dari Staf Data):**
     ```js
     const pemainTim = SpiritzStore.getPlayers();
     ```
   - **SC01 / SC04 — Kirim laporan & Grade A–E ke Pelatih:**
     ```js
     SpiritzStore.submitScoutReport(prospectId, {
       grade: 'A', // 'A' | 'B' | 'C' | 'D' | 'E'
       ppg: 19.2,
       rpg: 7.4,
       apg: 4.5,
       notes: 'Tembakan perimeter konsisten dan transisi bertahan cepat.'
     });
     ```
4. Tambahkan link kembali ke portal peran di header:
   ```html
   <a href="/">← Ganti Peran</a>
   ```

### B. Untuk Anggota Peran **Staf Data** (`ST01`)
1. Masukkan seluruh file HTML/CSS/JS milik temanmu ke dalam folder `/staf-data/`.
2. Tambahkan script store bersama sebelum script utama temanmu (gunakan path absolut `/` agar aman di Vercel & `npx serve`):
   ```html
   <script src="/shared/spiritz-store.js"></script>
   ```
3. Gunakan API berikut saat menyimpan statistik baru:
   - **Tambah box-score pertandingan baru (otomatis hitung ulang PPG/RPG/APG/FG%):**
     ```js
     SpiritzStore.addPlayerGameLog('PL-04', {
       opponent: 'Satria Muda DIY',
       date: '2025-05-02',
       type: 'Liga',
       score: '82-74',
       pts: 24, reb: 6, ast: 7, stl: 2, blk: 1, to: 1,
       fgm: 9, fga: 16, tpm: 3, tpa: 6, ftm: 3, fta: 4, mp: 32
     });
     ```
   - **Atau perbarui angka rata-rata langsung:**
     ```js
     SpiritzStore.updatePlayerDirectStats('PL-04', { ppg: 19.0, fgPct: 48.0 });
     ```

### C. Sinkronisasi Real-Time Antar Tab
Semua halaman yang memanggil `SpiritzStore.subscribe(renderFn)` akan **otomatis refresh** begitu tab lain menyimpan perubahan ke `localStorage['spiritz_db_v1']`.

---

## 3. Skema Data `localStorage['spiritz_db_v1']`

```json
{
  "version": 1,
  "updatedAt": "2026-12-29T05:00:00.000Z",
  "meta": {
    "lastActor": "Pelatih",
    "lastAction": "Menugaskan Hibrizi Fathin memantau Galih Prakoso",
    "lastActionAt": "2026-12-29T05:00:00.000Z"
  },
  "scouts": [
    { "id": "SC-01", "name": "Hibrizi Fathin", "focus": "Guard & Perimeter" }
  ],
  "players": [
    {
      "id": "PL-04",
      "number": "04",
      "name": "Andi Pratama",
      "position": "PG",
      "positionLabel": "Point Guard (PG)",
      "heightCm": 178,
      "weightKg": 75,
      "wingspanCm": 182,
      "sprintSec": 4.5,
      "verticalCm": 76,
      "gamesPlayed": 18,
      "ppg": 18.4,
      "rpg": 4.2,
      "apg": 6.1,
      "bpg": 0.4,
      "spg": 1.8,
      "tpg": 2.1,
      "fgMade": 6.3,
      "fgAtt": 13.5,
      "fgPct": 46.5,
      "tpMade": 2.0,
      "tpAtt": 5.2,
      "tpPct": 38.2,
      "ftMade": 3.4,
      "ftAtt": 4.1,
      "ftPct": 84.0,
      "gameLogs": []
    }
  ],
  "prospects": [
    {
      "id": "PR-03",
      "name": "Aditya Pratama",
      "lastTeam": "Garuda Muda",
      "position": "SG",
      "positionLabel": "Shooting Guard (SG)",
      "heightCm": 190,
      "weightKg": 81,
      "wingspanCm": 198,
      "sprintSec": 4.4,
      "verticalCm": 80,
      "assignedScoutId": "SC-01",
      "assignedScoutName": "Hibrizi Fathin",
      "coachNotes": "",
      "status": "completed",
      "reportSubmitted": true,
      "grade": "A",
      "gradeLabel": "Sangat Direkomendasikan",
      "followUpStatus": "Menunggu Keputusan",
      "stats": { "ppg": 20.0, "rpg": 9.0, "apg": 5.0, "fgPct": 50.0, "tpPct": 40.0, "ftPct": 81.3 },
      "gameLogs": [],
      "media": []
    }
  ]
}
```

Nilai `status` pada `prospects`:
- `unassigned` → **Belum Di-assign**
- `todo` → **Belum Dikerjakan**
- `in_progress` → **Dalam Proses**
- `completed` → **Selesai Dipantau** (muncul di Daftar Laporan Scout & Pemain vs Calon)

---

## 4. Cara Deploy ke Vercel

1. Push folder `spiritz-web-app` ke satu repository GitHub kelompok.
2. Buka [vercel.com](https://vercel.com) → **Add New Project** → pilih repo tersebut.
3. Biarkan **Framework Preset: Other**, **Build Command: (kosong)**, **Output Directory: `.`**.
4. Klik **Deploy**.
5. Setelah live, satu URL Vercel melayani ketiga peran:
   - `/` → Portal Pilih Peran
   - `/pelatih` → Dashboard Pelatih
   - `/scout` → Modul Scout
   - `/staf-data` → Modul Staf Data
