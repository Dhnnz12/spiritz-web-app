/* ==========================================================================
   TIM BASKET SPIRITZ — Shared localStorage Store (Opsi 2 Contract)
   Key Utama: localStorage['spiritz_db_v1']
   
   File ini adalah SUMBER DATA TUNGGAL untuk:
   - Peran Pelatih (pelatih/)
   - Peran Scout (scout/)        -> membaca penugasan SC02, mengirim laporan SC01/SC04
   - Peran Staf Data (staf-data/) -> memperbarui statistik pemain tim ST01 (pembanding SC03)
   ========================================================================== */

(function (global) {
  'use strict';

  const STORAGE_KEY = 'spiritz_db_v1';
  const DB_VERSION = 1;

  const POSITION_LABELS = {
    PG: 'Point Guard (PG)',
    SG: 'Shooting Guard (SG)',
    SF: 'Small Forward (SF)',
    PF: 'Power Forward (PF)',
    C: 'Center (C)'
  };

  const GRADE_META = {
    A: { label: 'Sangat Direkomendasikan', pillClass: 'sp-pill-green' },
    B: { label: 'Direkomendasikan', pillClass: 'sp-pill-blue' },
    C: { label: 'Pertimbangkan / Cukup', pillClass: 'sp-pill-yellow' },
    D: { label: 'Kurang Direkomendasikan', pillClass: 'sp-pill-orange' },
    E: { label: 'Tidak Direkomendasikan', pillClass: 'sp-pill-red' }
  };

  const MONTH_NAMES_ID = {
    '01': 'Januari', '02': 'Februari', '03': 'Maret', '04': 'April',
    '05': 'Mei', '06': 'Juni', '07': 'Juli', '08': 'Agustus',
    '09': 'September', '10': 'Oktober', '11': 'November', '12': 'Desember'
  };

  const MONTH_SHORT_ID = {
    '01': 'Jan', '02': 'Feb', '03': 'Mar', '04': 'Apr',
    '05': 'Mei', '06': 'Jun', '07': 'Jul', '08': 'Agu',
    '09': 'Sep', '10': 'Okt', '11': 'Nov', '12': 'Des'
  };

  function round1(val) {
    return Math.round((Number(val) || 0) * 10) / 10;
  }

  function formatDateShort(isoDate) {
    if (!isoDate || isoDate.length < 10) return isoDate || '-';
    const parts = isoDate.split('-');
    return `${parts[2]} ${MONTH_SHORT_ID[parts[1]] || parts[1]} ${parts[0].slice(2)}`;
  }

  function formatMonthLabel(monthKey) {
    if (!monthKey || monthKey.length < 7) return monthKey || '-';
    const [y, m] = monthKey.split('-');
    return `${MONTH_NAMES_ID[m] || m} ${y}`;
  }

  /* Helper untuk membangun gameLogs realistis yang rata-ratanya sesuai statistik */
  function generatePlayerLogs(base, count, seedOffset) {
    const opponents = [
      'Tim Lawan B', 'Tim Lawan C', 'Tim Lawan D', 'Tim Lawan E',
      'Tim Lawan F', 'Tim Lawan G', 'Tim Lawan H', 'Tim Lawan I',
      'Garuda Yogyakarta', 'Elang Putih', 'Satria Muda DIY', 'Bintang Utara',
      'Puma Solo', 'Rajawali Semarang', 'Mataram Hoops', 'Persiba Jogja',
      'Bima Sakti', 'Harimau Selatan'
    ];
    const types = ['Liga', 'Liga', 'Turnamen', 'Liga', 'Sparring'];
    // Distribusi tanggal 18 laga di Feb, Mar, Apr 2025 (TIDAK ada Januari 2025 -> agar demo Empty State sesuai Figma!)
    const dates = [
      '2025-02-05', '2025-02-09', '2025-02-13', '2025-02-17', '2025-02-21', '2025-02-25', '2025-02-28',
      '2025-03-05', '2025-03-12', '2025-03-19', '2025-03-26', '2025-03-28', '2025-03-31',
      '2025-04-02', '2025-04-04', '2025-04-11', '2025-04-18', '2025-04-25'
    ];
    const ptsWaves = [-4, 1, -2, 3, -1, 2, 0, -2, 1, -3, 2, -1, 3, -3, 4, 6, 3];
    const logs = [];

    for (let i = 0; i < count; i++) {
      const idx = dates.length - count + i;
      const dateStr = dates[Math.max(0, idx)];
      const wave = ptsWaves[(i + seedOffset) % ptsWaves.length];
      const pts = Math.max(4, Math.round(base.ppg + wave * 0.85));
      const reb = Math.max(1, Math.round(base.rpg + ((i + seedOffset) % 3 - 1)));
      const ast = Math.max(0, Math.round(base.apg + ((i + seedOffset + 1) % 3 - 1)));
      const stl = Math.max(0, Math.round(base.spg + ((i % 2 === 0) ? 0 : 1) - 0.3));
      const blk = Math.max(0, Math.round(base.bpg + ((i % 3 === 0) ? 1 : 0) - 0.3));
      const to = Math.max(0, Math.round(base.tpg + ((i + seedOffset) % 3 - 1) * 0.6));
      const fga = Math.max(5, Math.round(base.fgAtt + ((i % 3) - 1)));
      const fgPctTarget = (base.fgPct + ((i % 5) - 2) * 2.1) / 100;
      const fgm = Math.min(fga, Math.max(1, Math.round(fga * fgPctTarget)));
      const tpa = Math.max(0, Math.round(base.tpAtt + ((i % 3) - 1) * 0.6));
      const tpm = tpa === 0 ? 0 : Math.min(tpa, Math.max(0, Math.round(tpa * ((base.tpPct + ((i % 4) - 1.5) * 3) / 100))));
      const fta = Math.max(0, Math.round(base.ftAtt + ((i % 2) ? 1 : 0)));
      const ftm = fta === 0 ? 0 : Math.min(fta, Math.max(0, Math.round(fta * ((base.ftPct + ((i % 3) - 1) * 3) / 100))));
      const spiritzScore = 65 + ((i * 3 + seedOffset) % 19);
      const oppScore = spiritzScore - 6 + ((i % 4 === 2) ? 10 : 0);

      logs.push({
        gameNo: i + 1,
        date: dateStr,
        monthKey: dateStr.slice(0, 7),
        opponent: opponents[(count - 1 - i + seedOffset) % opponents.length],
        type: types[(i + seedOffset) % types.length],
        score: `${spiritzScore}-${oppScore}`,
        pts, reb, ast, stl, blk, to,
        fgm, fga,
        fgPct: fga > 0 ? round1((fgm / fga) * 100) : 0,
        tpm, tpa,
        tpPct: tpa > 0 ? round1((tpm / tpa) * 100) : 0,
        ftm, fta,
        ftPct: fta > 0 ? round1((ftm / fta) * 100) : 0,
        mp: 26 + ((i * 2 + seedOffset) % 9)
      });
    }

    // Khusus Andi Pratama (#04): samakan baris terbaru persis dengan mockup Figma!
    if (base.id === 'PL-04' && logs.length >= 18) {
      const overrides = [
        { gameNo: 18, date: '2025-04-25', opponent: 'Tim Lawan B', venue: 'GOR Among Rogo', type: 'Liga', score: '78-70', pts: 22, reb: 5, ast: 7, stl: 2, blk: 1, to: 2, fgm: 8, fga: 16, fgPct: 50.0, tpm: 2, tpa: 5, tpPct: 40.0, ftm: 4, fta: 5, ftPct: 80.0, mp: 31 },
        { gameNo: 17, date: '2025-04-18', opponent: 'Tim Lawan C', venue: 'GOR Klebengan', type: 'Liga', score: '65-61', pts: 24, reb: 4, ast: 6, stl: 1, blk: 0, to: 1, fgm: 9, fga: 17, fgPct: 52.9, tpm: 3, tpa: 7, tpPct: 42.8, ftm: 6, fta: 7, ftPct: 85.7, mp: 33 },
        { gameNo: 16, date: '2025-04-11', opponent: 'Tim Lawan D', venue: 'GOR UMY', type: 'Turnamen', score: '81-74', pts: 22, reb: 6, ast: 8, stl: 3, blk: 0, to: 2, fgm: 8, fga: 17, fgPct: 47.1, tpm: 2, tpa: 5, tpPct: 40.0, ftm: 4, fta: 5, ftPct: 80.0, mp: 32 },
        { gameNo: 15, date: '2025-04-04', opponent: 'Tim Lawan E', venue: 'GOR UNY', type: 'Liga', score: '72-68', pts: 15, reb: 3, ast: 5, stl: 2, blk: 1, to: 3, fgm: 6, fga: 14, fgPct: 42.9, tpm: 1, tpa: 3, tpPct: 33.3, ftm: 7, fta: 8, ftPct: 87.5, mp: 29 },
        { gameNo: 14, date: '2025-03-28', opponent: 'Tim Lawan F', venue: 'GOR Among Rogo', type: 'Liga', score: '75-69', pts: 16, reb: 4, ast: 6, stl: 1, blk: 0, to: 2, fgm: 7, fga: 16, fgPct: 43.8, tpm: 1, tpa: 3, tpPct: 33.3, ftm: 4, fta: 5, ftPct: 80.0, mp: 30 },
        { gameNo: 11, date: '2025-03-26', opponent: 'Tim Lawan F', venue: 'GOR Klebengan', type: 'Liga', score: '74-69', pts: 20, reb: 5, ast: 6, stl: 2, blk: 0, to: 2, fgm: 7, fga: 15, fgPct: 46.7, tpm: 2, tpa: 6, tpPct: 33.3, ftm: 5, fta: 6, ftPct: 83.3, mp: 30 },
        { gameNo: 10, date: '2025-03-19', opponent: 'Tim Lawan G', venue: 'GOR Among Rogo', type: 'Turnamen', score: '68-64', pts: 15, reb: 4, ast: 7, stl: 1, blk: 1, to: 2, fgm: 6, fga: 14, fgPct: 42.9, tpm: 2, tpa: 5, tpPct: 40.0, ftm: 3, fta: 4, ftPct: 75.0, mp: 28 },
        { gameNo: 9, date: '2025-03-12', opponent: 'Tim Lawan H', venue: 'GOR Klebengan', type: 'Liga', score: '79-71', pts: 19, reb: 5, ast: 5, stl: 3, blk: 0, to: 1, fgm: 7, fga: 14, fgPct: 50.0, tpm: 2, tpa: 5, tpPct: 40.0, ftm: 4, fta: 5, ftPct: 80.0, mp: 31 },
        { gameNo: 8, date: '2025-03-05', opponent: 'Tim Lawan I', venue: 'GOR UNY', type: 'Sparring', score: '70-66', pts: 16, reb: 3, ast: 6, stl: 1, blk: 0, to: 3, fgm: 7, fga: 16, fgPct: 43.8, tpm: 1, tpa: 4, tpPct: 25.0, ftm: 3, fta: 3, ftPct: 100.0, mp: 27 }
      ];
      overrides.forEach(ov => {
        const target = logs.find(l => l.gameNo === ov.gameNo);
        if (target) Object.assign(target, ov, { monthKey: ov.date.slice(0, 7) });
      });
    }

    return logs;
  }

  function makeMediaSet(prospectName, heightCm, wingspanCm) {
    const items = [];
    const photoLabels = [
      `Tinggi ${heightCm} cm`,
      `Rentang ${wingspanCm} cm`,
      'Postur Samping',
      'Tes Vertical Jump',
      'Tes Sprint 20m'
    ];
    const photoCaptions = [
      `Foto 01: Tinggi Badan (${heightCm} cm)`,
      `Foto 02: Wing Span (${wingspanCm} cm)`,
      'Foto 03: Pemeriksaan Postur Atlet',
      'Foto 04: Pengukuran Loncatan Vertikal',
      'Foto 05: Dokumentasi Tes Kecepatan'
    ];
    photoLabels.forEach((lbl, idx) => {
      items.push({
        id: `MD-P${idx + 1}`,
        type: 'photo',
        categoryLabel: 'Foto Fisik',
        badgeText: lbl,
        caption: photoCaptions[idx],
        detail: `Pengukuran fisik resmi ${prospectName} oleh tim Scout Spiritz.`
      });
    });

    const gameVideos = [
      'Video 01: Laga vs SMA Bopkri 1',
      'Video 02: Laga vs SMAN 8 Yogyakarta',
      'Video 03: Laga vs Klub Mataram',
      'Video 04: Rekaman Kuarter 4 (Clutch)'
    ];
    gameVideos.forEach((cap, idx) => {
      items.push({
        id: `MD-VG${idx + 1}`,
        type: 'video_game',
        categoryLabel: 'Video Laga',
        badgeText: `Durasi ${18 + idx * 4}m`,
        caption: cap,
        detail: `Cuplikan pertandingan penuh untuk mengevaluasi stamina, rotasi defense, dan pengambilan keputusan ${prospectName}.`
      });
    });

    const actionVideos = [
      'Video 02: Highlight Tembakan 3P',
      'Video 03: Transisi Bertahan & Steal',
      'Video 04: Drive & Finishing'
    ];
    actionVideos.forEach((cap, idx) => {
      items.push({
        id: `MD-VA${idx + 1}`,
        type: 'video_action',
        categoryLabel: 'Video Aksi',
        badgeText: `Klip 0${idx + 1}`,
        caption: cap,
        detail: `Kompilasi aksi individu unggulan milik ${prospectName}.`
      });
    });

    return items;
  }

  function createSeedData() {
    const scouts = [
      { id: 'SC-01', name: 'Hibrizi Fathin', focus: 'Guard & Perimeter' },
      { id: 'SC-02', name: 'Rizky Ramadhan', focus: 'Forward & Defense' },
      { id: 'SC-03', name: 'Dimas Arya', focus: 'Center & Rebounding' }
    ];

    const playerSeeds = [
      { id: 'PL-04', number: '04', name: 'Andi Pratama', position: 'PG', heightCm: 178, weightKg: 75, wingspanCm: 182, sprintSec: 4.5, verticalCm: 76, gamesPlayed: 18, ppg: 18.4, rpg: 4.2, apg: 6.1, bpg: 0.4, spg: 1.8, tpg: 2.1, fgMade: 6.3, fgAtt: 13.5, fgPct: 46.5, tpMade: 2.0, tpAtt: 5.2, tpPct: 38.2, ftMade: 3.4, ftAtt: 4.1, ftPct: 84.0 },
      { id: 'PL-07', number: '07', name: 'Budi Santoso', position: 'SG', heightCm: 185, weightKg: 78, wingspanCm: 190, sprintSec: 4.6, verticalCm: 78, gamesPlayed: 18, ppg: 15.0, rpg: 5.1, apg: 3.4, bpg: 0.6, spg: 1.4, tpg: 1.8, fgMade: 5.4, fgAtt: 12.2, fgPct: 44.1, tpMade: 2.1, tpAtt: 5.5, tpPct: 38.0, ftMade: 2.1, ftAtt: 2.6, ftPct: 80.8 },
      { id: 'PL-10', number: '10', name: 'Dimas Putra', position: 'SF', heightCm: 191, weightKg: 84, wingspanCm: 196, sprintSec: 4.7, verticalCm: 74, gamesPlayed: 17, ppg: 11.2, rpg: 6.8, apg: 2.1, bpg: 0.9, spg: 1.1, tpg: 1.5, fgMade: 4.5, fgAtt: 9.2, fgPct: 49.0, tpMade: 0.8, tpAtt: 2.4, tpPct: 33.3, ftMade: 1.4, ftAtt: 1.9, ftPct: 73.7 },
      { id: 'PL-14', number: '14', name: 'Rizky Ramadhan', position: 'PF', heightCm: 194, weightKg: 90, wingspanCm: 200, sprintSec: 4.8, verticalCm: 72, gamesPlayed: 18, ppg: 12.8, rpg: 8.4, apg: 1.9, bpg: 1.3, spg: 0.9, tpg: 1.6, fgMade: 5.2, fgAtt: 10.2, fgPct: 51.2, tpMade: 0.4, tpAtt: 1.3, tpPct: 30.8, ftMade: 2.0, ftAtt: 2.7, ftPct: 74.1 },
      { id: 'PL-23', number: '23', name: 'Bagas Saputra', position: 'C', heightCm: 198, weightKg: 96, wingspanCm: 204, sprintSec: 5.0, verticalCm: 69, gamesPlayed: 16, ppg: 10.5, rpg: 9.6, apg: 1.2, bpg: 1.8, spg: 0.6, tpg: 1.9, fgMade: 4.4, fgAtt: 8.1, fgPct: 54.0, tpMade: 0.0, tpAtt: 0.2, tpPct: 0.0, ftMade: 1.7, ftAtt: 2.5, ftPct: 68.0 },
      { id: 'PL-02', number: '02', name: 'Fajar Hidayat', position: 'PG', heightCm: 176, weightKg: 72, wingspanCm: 180, sprintSec: 4.4, verticalCm: 77, gamesPlayed: 17, ppg: 9.8, rpg: 2.8, apg: 5.4, bpg: 0.2, spg: 1.6, tpg: 1.7, fgMade: 3.7, fgAtt: 8.5, fgPct: 43.5, tpMade: 1.1, tpAtt: 3.2, tpPct: 34.4, ftMade: 1.3, ftAtt: 1.6, ftPct: 81.3 },
      { id: 'PL-05', number: '05', name: 'Gilang Mahendra', position: 'SG', heightCm: 184, weightKg: 77, wingspanCm: 189, sprintSec: 4.5, verticalCm: 75, gamesPlayed: 16, ppg: 11.6, rpg: 3.9, apg: 2.6, bpg: 0.3, spg: 1.2, tpg: 1.4, fgMade: 4.3, fgAtt: 9.6, fgPct: 44.8, tpMade: 1.7, tpAtt: 4.4, tpPct: 38.6, ftMade: 1.3, ftAtt: 1.7, ftPct: 76.5 },
      { id: 'PL-09', number: '09', name: 'Ilham Kurniawan', position: 'SF', heightCm: 189, weightKg: 82, wingspanCm: 194, sprintSec: 4.6, verticalCm: 76, gamesPlayed: 15, ppg: 8.9, rpg: 5.3, apg: 1.8, bpg: 0.7, spg: 1.0, tpg: 1.2, fgMade: 3.5, fgAtt: 7.4, fgPct: 47.3, tpMade: 0.7, tpAtt: 2.1, tpPct: 33.3, ftMade: 1.2, ftAtt: 1.6, ftPct: 75.0 },
      { id: 'PL-11', number: '11', name: 'Kevin Wijaya', position: 'SG', heightCm: 183, weightKg: 76, wingspanCm: 187, sprintSec: 4.5, verticalCm: 79, gamesPlayed: 14, ppg: 10.2, rpg: 3.1, apg: 2.4, bpg: 0.4, spg: 1.3, tpg: 1.5, fgMade: 3.9, fgAtt: 8.8, fgPct: 44.3, tpMade: 1.3, tpAtt: 3.6, tpPct: 36.1, ftMade: 1.1, ftAtt: 1.4, ftPct: 78.6 },
      { id: 'PL-12', number: '12', name: 'Lukman Hakim', position: 'PF', heightCm: 193, weightKg: 89, wingspanCm: 198, sprintSec: 4.8, verticalCm: 73, gamesPlayed: 17, ppg: 9.4, rpg: 7.2, apg: 1.5, bpg: 1.1, spg: 0.8, tpg: 1.3, fgMade: 3.9, fgAtt: 7.6, fgPct: 51.3, tpMade: 0.3, tpAtt: 1.0, tpPct: 30.0, ftMade: 1.3, ftAtt: 1.9, ftPct: 68.4 },
      { id: 'PL-15', number: '15', name: 'M. Naufal Akbar', position: 'C', heightCm: 200, weightKg: 98, wingspanCm: 207, sprintSec: 5.1, verticalCm: 68, gamesPlayed: 13, ppg: 7.6, rpg: 8.1, apg: 0.9, bpg: 1.9, spg: 0.5, tpg: 1.6, fgMade: 3.2, fgAtt: 5.9, fgPct: 54.2, tpMade: 0.0, tpAtt: 0.1, tpPct: 0.0, ftMade: 1.2, ftAtt: 2.0, ftPct: 60.0 },
      { id: 'PL-17', number: '17', name: 'Omar Syarif', position: 'PG', heightCm: 179, weightKg: 74, wingspanCm: 184, sprintSec: 4.5, verticalCm: 74, gamesPlayed: 12, ppg: 6.8, rpg: 2.4, apg: 4.1, bpg: 0.1, spg: 1.1, tpg: 1.4, fgMade: 2.5, fgAtt: 6.1, fgPct: 41.0, tpMade: 0.8, tpAtt: 2.5, tpPct: 32.0, ftMade: 1.0, ftAtt: 1.3, ftPct: 76.9 },
      { id: 'PL-20', number: '20', name: 'Putra Pratama', position: 'SF', heightCm: 190, weightKg: 83, wingspanCm: 195, sprintSec: 4.7, verticalCm: 75, gamesPlayed: 16, ppg: 9.1, rpg: 4.8, apg: 2.0, bpg: 0.6, spg: 0.9, tpg: 1.3, fgMade: 3.6, fgAtt: 7.9, fgPct: 45.6, tpMade: 0.9, tpAtt: 2.6, tpPct: 34.6, ftMade: 1.0, ftAtt: 1.4, ftPct: 71.4 },
      { id: 'PL-24', number: '24', name: 'Qori Al-Faruq', position: 'PF', heightCm: 195, weightKg: 91, wingspanCm: 201, sprintSec: 4.9, verticalCm: 71, gamesPlayed: 15, ppg: 8.3, rpg: 6.6, apg: 1.4, bpg: 1.0, spg: 0.7, tpg: 1.4, fgMade: 3.4, fgAtt: 6.9, fgPct: 49.3, tpMade: 0.2, tpAtt: 0.8, tpPct: 25.0, ftMade: 1.3, ftAtt: 1.8, ftPct: 72.2 },
      { id: 'PL-30', number: '30', name: 'Rendra Saputro', position: 'C', heightCm: 197, weightKg: 94, wingspanCm: 203, sprintSec: 5.0, verticalCm: 70, gamesPlayed: 14, ppg: 6.9, rpg: 7.5, apg: 0.8, bpg: 1.4, spg: 0.4, tpg: 1.5, fgMade: 2.9, fgAtt: 5.5, fgPct: 52.7, tpMade: 0.0, tpAtt: 0.0, tpPct: 0.0, ftMade: 1.1, ftAtt: 1.7, ftPct: 64.7 }
    ];

    const players = playerSeeds.map((p, idx) => ({
      ...p,
      positionLabel: POSITION_LABELS[p.position],
      gameLogs: generatePlayerLogs(p, p.gamesPlayed, idx * 2)
    }));

    function buildProspect(cfg) {
      const hasReport = cfg.status === 'completed';
      const gradeMeta = cfg.grade ? GRADE_META[cfg.grade] : null;
      return {
        id: cfg.id,
        name: cfg.name,
        lastTeam: cfg.lastTeam,
        position: cfg.position,
        positionLabel: POSITION_LABELS[cfg.position],
        heightCm: cfg.heightCm,
        weightKg: cfg.weightKg,
        wingspanCm: cfg.wingspanCm || cfg.heightCm + 6,
        sprintSec: cfg.sprintSec || 4.6,
        verticalCm: cfg.verticalCm || 74,
        assignedScoutId: cfg.assignedScoutId || null,
        assignedScoutName: cfg.assignedScoutName || 'Belum Ditugaskan',
        coachNotes: cfg.coachNotes || '',
        status: cfg.status, // 'unassigned' | 'todo' | 'in_progress' | 'completed'
        reportSubmitted: hasReport,
        grade: hasReport ? cfg.grade : null,
        gradeLabel: hasReport && gradeMeta ? gradeMeta.label : null,
        followUpStatus: hasReport ? (cfg.followUpStatus || 'Menunggu Keputusan') : null,
        scoutUpdatedAt: hasReport ? (cfg.scoutUpdatedAt || '16 Nov 2026') : null,
        evaluationParagraphs: hasReport ? (cfg.evaluationParagraphs || [
          `Akurasi tembakan dan visi bermain ${cfg.name} cukup stabil sepanjang pertandingan pantauan. Mampu mengikuti skema transisi cepat serta menjaga komunikasi pertahanan.`,
          `Perlu peningkatan pada konsistensi keputusan di kuarter keempat dan ketahanan fisik saat menghadapi full-court press lawan.`
        ]) : [],
        stats: hasReport ? cfg.stats : null,
        gameLogs: hasReport ? (cfg.gameLogs || [
          { gameNo: 6, date: '2025-11-16', opponent: 'SMA Bopkri 1', pts: Math.round(cfg.stats.ppg + 2), reb: Math.round(cfg.stats.rpg), ast: Math.round(cfg.stats.apg), stl: 2, blk: 1, to: 2, fgPct: round1(cfg.stats.fgPct + 2.1), tpPct: round1(cfg.stats.tpPct + 2.0), ftPct: round1(cfg.stats.ftPct + 1.5), mp: 32 },
          { gameNo: 5, date: '2025-11-14', opponent: 'SMAN 8 Yogyakarta', pts: Math.round(cfg.stats.ppg - 2), reb: Math.round(cfg.stats.rpg), ast: Math.round(cfg.stats.apg), stl: 1, blk: 2, to: 1, fgPct: round1(cfg.stats.fgPct - 2.3), tpPct: round1(cfg.stats.tpPct - 2.5), ftPct: round1(cfg.stats.ftPct - 1.3), mp: 30 },
          { gameNo: 4, date: '2025-11-08', opponent: 'Klub Mataram', pts: Math.round(cfg.stats.ppg + 1), reb: Math.max(1, Math.round(cfg.stats.rpg - 1)), ast: Math.max(0, Math.round(cfg.stats.apg - 1)), stl: 2, blk: 1, to: 2, fgPct: round1(cfg.stats.fgPct), tpPct: round1(cfg.stats.tpPct), ftPct: round1(cfg.stats.ftPct + 3.0), mp: 31 },
          { gameNo: 3, date: '2025-11-02', opponent: 'SMAN 3 Yogyakarta', pts: Math.round(cfg.stats.ppg), reb: Math.round(cfg.stats.rpg + 1), ast: Math.round(cfg.stats.apg), stl: 1, blk: 0, to: 1, fgPct: round1(cfg.stats.fgPct + 1.2), tpPct: round1(cfg.stats.tpPct - 1.0), ftPct: round1(cfg.stats.ftPct), mp: 29 },
          { gameNo: 2, date: '2025-10-25', opponent: 'Bintang Utara', pts: Math.round(cfg.stats.ppg - 1), reb: Math.round(cfg.stats.rpg), ast: Math.round(cfg.stats.apg + 1), stl: 2, blk: 1, to: 2, fgPct: round1(cfg.stats.fgPct - 1.1), tpPct: round1(cfg.stats.tpPct + 1.5), ftPct: round1(cfg.stats.ftPct - 2.0), mp: 30 },
          { gameNo: 1, date: '2025-10-18', opponent: 'Garuda Yogyakarta', pts: Math.round(cfg.stats.ppg), reb: Math.round(cfg.stats.rpg - 1), ast: Math.round(cfg.stats.apg), stl: 1, blk: 1, to: 2, fgPct: round1(cfg.stats.fgPct + 0.5), tpPct: round1(cfg.stats.tpPct), ftPct: round1(cfg.stats.ftPct + 0.8), mp: 28 }
        ]) : [],
        media: hasReport ? (cfg.media || makeMediaSet(cfg.name, cfg.heightCm, cfg.wingspanCm || cfg.heightCm + 6)) : []
      };
    }

    // Urutan awal disesuaikan persis dengan Figma:
    // - Pemantauan Calon hal. 1 menampilkan 4 status lengkap (Belum Di-assign, Belum Dikerjakan, Selesai Dipantau, Dalam Proses)
    // - Daftar Laporan Scout hal. 1 menampilkan Aditya Pratama, Raka Wijaya, Bagas Pratama, Farhan Maulana (total 18 laporan masuk)
    const prospects = [
      // 1-5: 4 item non-completed + Aditya Pratama (untuk Pemantauan Calon halaman 1)
      buildProspect({
        id: 'PR-01', name: 'Galih Prakoso', lastTeam: 'SMAN 2 Bantul', position: 'PG',
        heightCm: 179, weightKg: 72, wingspanCm: 184, status: 'unassigned',
        coachNotes: 'Pantau pengambilan keputusan playmaking dan akurasi tembakan perimeter.'
      }),
      buildProspect({
        id: 'PR-02', name: 'Farhan Pratama', lastTeam: 'SMAN 3 Yogyakarta', position: 'SF',
        heightCm: 186, weightKg: 77, wingspanCm: 192, assignedScoutId: 'SC-01', assignedScoutName: 'Hibrizi Fathin',
        status: 'todo', coachNotes: 'Perhatikan agresivitas rebound dan transisi defense.'
      }),
      buildProspect({
        id: 'PR-03', name: 'Aditya Pratama', lastTeam: 'Garuda Muda', position: 'SG',
        heightCm: 190, weightKg: 81, wingspanCm: 198, sprintSec: 4.4, verticalCm: 80,
        assignedScoutId: 'SC-01', assignedScoutName: 'Hibrizi Fathin',
        status: 'completed', grade: 'A', followUpStatus: 'Menunggu Keputusan', scoutUpdatedAt: '16 Nov 2026',
        evaluationParagraphs: [
          'Akurasi tembakan 3P konsisten (40%), transisi bertahan cepat, dan wingspan 198 cm unggul untuk duel perimeter. Layak segera dipanggil trial untuk evaluasi tim inti bersama pelatih kepala.',
          'Selain efisiensi ofensif, Aditya menunjukkan kedisiplinan komunikasi pada skema help-defense dan memiliki rasio assist-to-turnover yang sangat baik untuk pemain usia muda. Disarankan masuk jadwal scrimmage internal pekan depan.'
        ],
        stats: { ppg: 20.0, rpg: 9.0, apg: 5.0, bpg: 1.2, spg: 1.9, tpg: 1.6, fgMade: 7.5, fgAtt: 15.0, fgPct: 50.0, tpMade: 2.4, tpAtt: 6.0, tpPct: 40.0, ftMade: 2.6, ftAtt: 3.2, ftPct: 81.3 },
        gameLogs: [
          { gameNo: 6, date: '2025-11-16', opponent: 'SMA Bopkri 1', pts: 22, reb: 9, ast: 5, stl: 2, blk: 1, to: 2, fgPct: 52.9, tpPct: 42.8, ftPct: 83.3, mp: 32 },
          { gameNo: 5, date: '2025-11-14', opponent: 'SMAN 8 Yogyakarta', pts: 18, reb: 9, ast: 5, stl: 1, blk: 2, to: 1, fgPct: 47.1, tpPct: 37.5, ftPct: 80.0, mp: 30 },
          { gameNo: 4, date: '2025-11-08', opponent: 'Klub Mataram', pts: 21, reb: 8, ast: 4, stl: 2, blk: 1, to: 2, fgPct: 50.0, tpPct: 40.0, ftPct: 85.7, mp: 31 },
          { gameNo: 3, date: '2025-11-02', opponent: 'SMAN 3 Yogyakarta', pts: 19, reb: 10, ast: 6, stl: 2, blk: 1, to: 1, fgPct: 48.5, tpPct: 38.0, ftPct: 80.0, mp: 31 },
          { gameNo: 2, date: '2025-10-26', opponent: 'Elang Putih', pts: 20, reb: 9, ast: 5, stl: 2, blk: 1, to: 2, fgPct: 51.0, tpPct: 41.2, ftPct: 82.0, mp: 33 },
          { gameNo: 1, date: '2025-10-19', opponent: 'Satria Muda DIY', pts: 20, reb: 9, ast: 5, stl: 2, blk: 1, to: 2, fgPct: 50.5, tpPct: 40.5, ftPct: 81.0, mp: 30 }
        ]
      }),
      buildProspect({
        id: 'PR-04', name: 'Raka Wijaya', lastTeam: 'SMAN 1 Yogyakarta', position: 'SF',
        heightCm: 187, weightKg: 79, wingspanCm: 193, sprintSec: 4.5, verticalCm: 77,
        assignedScoutId: 'SC-01', assignedScoutName: 'Hibrizi Fathin',
        status: 'completed', grade: 'B', followUpStatus: 'Menunggu Keputusan', scoutUpdatedAt: '14 Nov 2026',
        stats: { ppg: 16.5, rpg: 6.4, apg: 3.1, bpg: 0.7, spg: 1.5, tpg: 1.9, fgMade: 6.2, fgAtt: 13.4, fgPct: 46.3, tpMade: 1.6, tpAtt: 4.4, tpPct: 36.4, ftMade: 2.5, ftAtt: 3.2, ftPct: 78.1 }
      }),
      buildProspect({
        id: 'PR-05', name: 'Bagas Pratama', lastTeam: 'Univ. Islam Indonesia', position: 'C',
        heightCm: 199, weightKg: 94, wingspanCm: 206, sprintSec: 4.9, verticalCm: 72,
        assignedScoutId: 'SC-02', assignedScoutName: 'Rizky Ramadhan',
        status: 'completed', grade: 'A', followUpStatus: 'Dipanggil Trial', scoutUpdatedAt: '12 Nov 2026',
        stats: { ppg: 14.2, rpg: 11.1, apg: 1.8, bpg: 2.3, spg: 0.8, tpg: 1.7, fgMade: 5.9, fgAtt: 10.6, fgPct: 55.7, tpMade: 0.2, tpAtt: 0.7, tpPct: 28.6, ftMade: 2.2, ftAtt: 3.1, ftPct: 71.0 }
      }),
      buildProspect({
        id: 'PR-06', name: 'Farhan Maulana', lastTeam: 'SMAN 3 Yogyakarta', position: 'PG',
        heightCm: 177, weightKg: 70, wingspanCm: 181, sprintSec: 4.3, verticalCm: 75,
        assignedScoutId: 'SC-03', assignedScoutName: 'Dimas Arya',
        status: 'completed', grade: 'C', followUpStatus: 'Pemantauan Lanjutan', scoutUpdatedAt: '10 Nov 2026',
        stats: { ppg: 13.0, rpg: 3.4, apg: 5.8, bpg: 0.2, spg: 1.7, tpg: 2.6, fgMade: 4.9, fgAtt: 11.7, fgPct: 41.9, tpMade: 1.3, tpAtt: 3.9, tpPct: 33.3, ftMade: 1.9, ftAtt: 2.5, ftPct: 76.0 }
      }),
      buildProspect({
        id: 'PR-07', name: 'Daffa Nugraha', lastTeam: 'SMAN 1 Sleman', position: 'PF',
        heightCm: 192, weightKg: 86, wingspanCm: 197, assignedScoutId: 'SC-03', assignedScoutName: 'Dimas Arya',
        status: 'in_progress', coachNotes: 'Masih memantau 2 laga tersisa turnamen antar sekolah.'
      }),
      // Sisa calon sehingga total = 24 calon & 18 laporan selesai
      buildProspect({ id: 'PR-08', name: 'Aldi Kurnia', lastTeam: 'SMA Kolese De Britto', position: 'SG', heightCm: 184, weightKg: 75, assignedScoutId: 'SC-01', assignedScoutName: 'Hibrizi Fathin', status: 'completed', grade: 'B', followUpStatus: 'Menunggu Keputusan', stats: { ppg: 15.4, rpg: 4.8, apg: 2.9, bpg: 0.5, spg: 1.4, tpg: 1.8, fgMade: 5.7, fgAtt: 12.6, fgPct: 45.2, tpMade: 1.9, tpAtt: 5.0, tpPct: 38.0, ftMade: 2.1, ftAtt: 2.6, ftPct: 80.8 } }),
      buildProspect({ id: 'PR-09', name: 'Bima Aryanto', lastTeam: 'UNY Basketball', position: 'PF', heightCm: 195, weightKg: 89, assignedScoutId: 'SC-02', assignedScoutName: 'Rizky Ramadhan', status: 'completed', grade: 'B', followUpStatus: 'Dipanggil Trial', stats: { ppg: 13.8, rpg: 8.6, apg: 1.6, bpg: 1.4, spg: 0.9, tpg: 1.5, fgMade: 5.5, fgAtt: 10.9, fgPct: 50.5, tpMade: 0.6, tpAtt: 1.9, tpPct: 31.6, ftMade: 2.2, ftAtt: 3.0, ftPct: 73.3 } }),
      buildProspect({ id: 'PR-10', name: 'Candra Wijaya', lastTeam: 'SMAN 6 Yogyakarta', position: 'PG', heightCm: 175, weightKg: 68, assignedScoutId: 'SC-01', assignedScoutName: 'Hibrizi Fathin', status: 'completed', grade: 'C', followUpStatus: 'Pemantauan Lanjutan', stats: { ppg: 11.4, rpg: 2.9, apg: 4.7, bpg: 0.1, spg: 1.6, tpg: 2.4, fgMade: 4.2, fgAtt: 10.1, fgPct: 41.6, tpMade: 1.1, tpAtt: 3.4, tpPct: 32.4, ftMade: 1.9, ftAtt: 2.4, ftPct: 79.2 } }),
      buildProspect({ id: 'PR-11', name: 'Denis Pratama', lastTeam: 'UMY Eagle', position: 'C', heightCm: 201, weightKg: 97, assignedScoutId: 'SC-03', assignedScoutName: 'Dimas Arya', status: 'completed', grade: 'A', followUpStatus: 'Menunggu Keputusan', stats: { ppg: 15.1, rpg: 10.4, apg: 1.3, bpg: 2.5, spg: 0.6, tpg: 1.8, fgMade: 6.1, fgAtt: 11.1, fgPct: 55.0, tpMade: 0.0, tpAtt: 0.2, tpPct: 0.0, ftMade: 2.9, ftAtt: 4.0, ftPct: 72.5 } }),
      buildProspect({ id: 'PR-12', name: 'Eko Saputro', lastTeam: 'SMAN 4 Yogyakarta', position: 'SF', heightCm: 188, weightKg: 80, assignedScoutId: 'SC-02', assignedScoutName: 'Rizky Ramadhan', status: 'completed', grade: 'D', followUpStatus: 'Tidak Dilanjutkan', stats: { ppg: 9.2, rpg: 4.1, apg: 1.7, bpg: 0.4, spg: 0.8, tpg: 2.7, fgMade: 3.5, fgAtt: 9.2, fgPct: 38.0, tpMade: 0.6, tpAtt: 2.4, tpPct: 25.0, ftMade: 1.6, ftAtt: 2.4, ftPct: 66.7 } }),
      buildProspect({ id: 'PR-13', name: 'Fikri Ramadhan', lastTeam: 'UGM Basketball', position: 'SG', heightCm: 186, weightKg: 78, assignedScoutId: 'SC-01', assignedScoutName: 'Hibrizi Fathin', status: 'completed', grade: 'A', followUpStatus: 'Dipanggil Trial', stats: { ppg: 18.6, rpg: 5.5, apg: 4.0, bpg: 0.6, spg: 1.8, tpg: 1.5, fgMade: 7.0, fgAtt: 14.3, fgPct: 49.0, tpMade: 2.3, tpAtt: 5.8, tpPct: 39.7, ftMade: 2.3, ftAtt: 2.8, ftPct: 82.1 } }),
      buildProspect({ id: 'PR-14', name: 'Genta Mahendra', lastTeam: 'SMAN 2 Yogyakarta', position: 'PF', heightCm: 193, weightKg: 87, assignedScoutId: 'SC-02', assignedScoutName: 'Rizky Ramadhan', status: 'completed', grade: 'B', followUpStatus: 'Menunggu Keputusan', stats: { ppg: 12.9, rpg: 7.9, apg: 1.9, bpg: 1.2, spg: 0.9, tpg: 1.6, fgMade: 5.1, fgAtt: 10.4, fgPct: 49.0, tpMade: 0.5, tpAtt: 1.6, tpPct: 31.3, ftMade: 2.2, ftAtt: 3.0, ftPct: 73.3 } }),
      buildProspect({ id: 'PR-15', name: 'Hendra Gunawan', lastTeam: 'Klub Bantul Putra', position: 'PG', heightCm: 180, weightKg: 74, assignedScoutId: 'SC-01', assignedScoutName: 'Hibrizi Fathin', status: 'completed', grade: 'B', followUpStatus: 'Pemantauan Lanjutan', stats: { ppg: 14.4, rpg: 3.8, apg: 6.2, bpg: 0.2, spg: 1.5, tpg: 2.0, fgMade: 5.3, fgAtt: 11.8, fgPct: 44.9, tpMade: 1.6, tpAtt: 4.3, tpPct: 37.2, ftMade: 2.2, ftAtt: 2.7, ftPct: 81.5 } }),
      buildProspect({ id: 'PR-16', name: 'Iqbal Firmansyah', lastTeam: 'SMA Bopkri 1', position: 'SF', heightCm: 189, weightKg: 81, assignedScoutId: 'SC-02', assignedScoutName: 'Rizky Ramadhan', status: 'completed', grade: 'A', followUpStatus: 'Menunggu Keputusan', stats: { ppg: 17.3, rpg: 6.7, apg: 3.4, bpg: 0.8, spg: 1.6, tpg: 1.6, fgMade: 6.6, fgAtt: 13.7, fgPct: 48.2, tpMade: 1.9, tpAtt: 4.9, tpPct: 38.8, ftMade: 2.2, ftAtt: 2.8, ftPct: 78.6 } }),
      buildProspect({ id: 'PR-17', name: 'Joko Prasetyo', lastTeam: 'UPN Veteran DIY', position: 'C', heightCm: 196, weightKg: 92, assignedScoutId: 'SC-03', assignedScoutName: 'Dimas Arya', status: 'completed', grade: 'C', followUpStatus: 'Pemantauan Lanjutan', stats: { ppg: 10.6, rpg: 8.3, apg: 1.0, bpg: 1.5, spg: 0.5, tpg: 2.1, fgMade: 4.4, fgAtt: 8.9, fgPct: 49.4, tpMade: 0.0, tpAtt: 0.2, tpPct: 0.0, ftMade: 1.8, ftAtt: 2.8, ftPct: 64.3 } }),
      buildProspect({ id: 'PR-18', name: 'Kiki Fadillah', lastTeam: 'SMAN 1 Kalasan', position: 'SG', heightCm: 182, weightKg: 73, assignedScoutId: 'SC-01', assignedScoutName: 'Hibrizi Fathin', status: 'completed', grade: 'D', followUpStatus: 'Tidak Dilanjutkan', stats: { ppg: 8.8, rpg: 2.6, apg: 2.1, bpg: 0.2, spg: 1.0, tpg: 2.5, fgMade: 3.3, fgAtt: 8.6, fgPct: 38.4, tpMade: 0.8, tpAtt: 3.0, tpPct: 26.7, ftMade: 1.4, ftAtt: 2.0, ftPct: 70.0 } }),
      buildProspect({ id: 'PR-19', name: 'Lutfi Hakim', lastTeam: 'SMAN 5 Yogyakarta', position: 'PF', heightCm: 191, weightKg: 85, assignedScoutId: 'SC-02', assignedScoutName: 'Rizky Ramadhan', status: 'completed', grade: 'B', followUpStatus: 'Menunggu Keputusan', stats: { ppg: 13.2, rpg: 7.4, apg: 1.7, bpg: 1.1, spg: 0.9, tpg: 1.5, fgMade: 5.2, fgAtt: 10.6, fgPct: 49.1, tpMade: 0.5, tpAtt: 1.5, tpPct: 33.3, ftMade: 2.3, ftAtt: 3.0, ftPct: 76.7 } }),
      buildProspect({ id: 'PR-20', name: 'Mario Santoso', lastTeam: 'Sanata Dharma', position: 'PG', heightCm: 178, weightKg: 71, assignedScoutId: 'SC-01', assignedScoutName: 'Hibrizi Fathin', status: 'completed', grade: 'B', followUpStatus: 'Dipanggil Trial', stats: { ppg: 15.2, rpg: 3.6, apg: 6.0, bpg: 0.2, spg: 1.7, tpg: 1.8, fgMade: 5.7, fgAtt: 12.1, fgPct: 47.1, tpMade: 1.7, tpAtt: 4.5, tpPct: 37.8, ftMade: 2.1, ftAtt: 2.5, ftPct: 84.0 } }),
      buildProspect({ id: 'PR-21', name: 'Nanda Pratama', lastTeam: 'SMA Muhammadiyah 1', position: 'SF', heightCm: 185, weightKg: 76, assignedScoutId: 'SC-03', assignedScoutName: 'Dimas Arya', status: 'completed', grade: 'E', followUpStatus: 'Tidak Dilanjutkan', stats: { ppg: 6.2, rpg: 3.1, apg: 1.2, bpg: 0.2, spg: 0.6, tpg: 3.0, fgMade: 2.4, fgAtt: 7.0, fgPct: 34.3, tpMade: 0.4, tpAtt: 1.9, tpPct: 21.1, ftMade: 1.0, ftAtt: 1.8, ftPct: 55.6 } }),
      buildProspect({ id: 'PR-22', name: 'Oka Mahendra', lastTeam: 'SMAN 7 Yogyakarta', position: 'SG', heightCm: 183, weightKg: 75, status: 'unassigned', coachNotes: 'Rekomendasi dari turnamen wilayah DIY.' }),
      buildProspect({ id: 'PR-23', name: 'Pandu Wijaya', lastTeam: 'SMAN 1 Kasihan', position: 'C', heightCm: 196, weightKg: 90, assignedScoutId: 'SC-03', assignedScoutName: 'Dimas Arya', status: 'in_progress', coachNotes: 'Observasi kemampuan box-out & rim protection.' }),
      buildProspect({ id: 'PR-24', name: 'Rizal Fauzi', lastTeam: 'SMAN 9 Yogyakarta', position: 'PF', heightCm: 192, weightKg: 84, assignedScoutId: 'SC-02', assignedScoutName: 'Rizky Ramadhan', status: 'todo', coachNotes: 'Cek akurasi mid-range dan komunikasi bertahan.' })
    ];

    return {
      version: DB_VERSION,
      updatedAt: new Date().toISOString(),
      meta: {
        lastActor: 'System Seed',
        lastAction: 'Inisialisasi data Tim Basket Spiritz',
        lastActionAt: new Date().toISOString()
      },
      scouts,
      players,
      prospects
    };
  }

  function loadDB() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version === DB_VERSION && Array.isArray(parsed.players) && Array.isArray(parsed.prospects)) {
          return parsed;
        }
      }
    } catch (err) {
      console.warn('[SpiritzStore] Gagal membaca localStorage, memuat data awal.', err);
    }
    const seed = createSeedData();
    saveDB(seed, 'System Seed', 'Inisialisasi data Tim Basket Spiritz', true);
    return seed;
  }

  function saveDB(db, actor, action, silent) {
    db.updatedAt = new Date().toISOString();
    db.meta = {
      lastActor: actor || 'System',
      lastAction: action || 'Memperbarui data',
      lastActionAt: db.updatedAt
    };
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (err) {
      console.error('[SpiritzStore] Gagal menyimpan localStorage:', err);
    }
    if (!silent) {
      global.dispatchEvent(new CustomEvent('spiritz:change', { detail: db.meta }));
    }
    return db;
  }

  function recalculatePlayerAverages(player) {
    const logs = player.gameLogs || [];
    if (!logs.length) return;
    const n = logs.length;
    const sum = (key) => logs.reduce((acc, g) => acc + (Number(g[key]) || 0), 0);
    const totalFgm = sum('fgm');
    const totalFga = sum('fga');
    const totalTpm = sum('tpm');
    const totalTpa = sum('tpa');
    const totalFtm = sum('ftm');
    const totalFta = sum('fta');

    player.gamesPlayed = n;
    player.ppg = round1(sum('pts') / n);
    player.rpg = round1(sum('reb') / n);
    player.apg = round1(sum('ast') / n);
    player.bpg = round1(sum('blk') / n);
    player.spg = round1(sum('stl') / n);
    player.tpg = round1(sum('to') / n);
    player.fgMade = round1(totalFgm / n);
    player.fgAtt = round1(totalFga / n);
    player.fgPct = totalFga > 0 ? round1((totalFgm / totalFga) * 100) : 0;
    player.tpMade = round1(totalTpm / n);
    player.tpAtt = round1(totalTpa / n);
    player.tpPct = totalTpa > 0 ? round1((totalTpm / totalTpa) * 100) : 0;
    player.ftMade = round1(totalFtm / n);
    player.ftAtt = round1(totalFta / n);
    player.ftPct = totalFta > 0 ? round1((totalFtm / totalFta) * 100) : 0;
  }

  const SpiritzStore = {
    STORAGE_KEY,
    POSITION_LABELS,
    GRADE_META,
    formatDateShort,
    formatMonthLabel,

    getDB() {
      return loadDB();
    },

    resetDB() {
      try {
        global.localStorage.removeItem('spiritz_st01_matches_v1');
      } catch (err) {
        console.warn('[SpiritzStore] Gagal menghapus data ST01 saat reset.', err);
      }
      const seed = createSeedData();
      return saveDB(seed, 'Reset Demo', 'Data demo dikembalikan ke kondisi awal');
    },

    getScouts() {
      return loadDB().scouts;
    },

    getScoutActiveCount(scoutId) {
      return loadDB().prospects.filter(
        p => p.assignedScoutId === scoutId && (p.status === 'todo' || p.status === 'in_progress')
      ).length;
    },

    /* ---------------- PLAYERS (Dipakai Pelatih, Staf Data ST01, Scout SC03) ---------------- */
    getPlayers() {
      return loadDB().players;
    },

    getPlayerById(id) {
      return loadDB().players.find(p => p.id === id) || null;
    },

    addPlayerGameLog(playerId, logEntry) {
      const db = loadDB();
      const player = db.players.find(p => p.id === playerId);
      if (!player) return null;
      const fgm = Number(logEntry.fgm) || 0;
      const fga = (logEntry.fga !== undefined && logEntry.fga !== null)
        ? Math.max(fgm, Number(logEntry.fga) || 0)
        : fgm;
      const tpm = Number(logEntry.tpm) || 0;
      const tpa = (logEntry.tpa !== undefined && logEntry.tpa !== null)
        ? Math.max(tpm, Number(logEntry.tpa) || 0)
        : tpm;
      const ftm = Number(logEntry.ftm) || 0;
      const fta = (logEntry.fta !== undefined && logEntry.fta !== null)
        ? Math.max(ftm, Number(logEntry.fta) || 0)
        : ftm;
      const dateStr = logEntry.date || new Date().toISOString().slice(0, 10);
      const rawType = String(logEntry.type || 'Liga');
      const normType = rawType.toLowerCase().includes('turnamen')
        ? 'Turnamen'
        : (rawType.toLowerCase().includes('friendly') || rawType.toLowerCase().includes('sparring') ? 'Sparring' : 'Liga');

      const existingIdx = logEntry.matchId
        ? (player.gameLogs || []).findIndex(g => g.matchId === logEntry.matchId)
        : -1;
      const gameNo = existingIdx !== -1
        ? player.gameLogs[existingIdx].gameNo
        : ((player.gameLogs?.length || 0) + 1);

      const record = {
        gameNo,
        matchId: logEntry.matchId || null,
        date: dateStr,
        monthKey: dateStr.slice(0, 7),
        opponent: logEntry.opponent || 'Tim Lawan',
        venue: logEntry.venue || '',
        type: normType,
        score: logEntry.score || '75-68',
        isStarter: logEntry.isStarter !== undefined ? Boolean(logEntry.isStarter) : undefined,
        pts: Number(logEntry.pts) || 0,
        reb: Number(logEntry.reb) || 0,
        rebOff: logEntry.rebOff !== undefined ? (Number(logEntry.rebOff) || 0) : undefined,
        rebDef: logEntry.rebDef !== undefined ? (Number(logEntry.rebDef) || 0) : undefined,
        ast: Number(logEntry.ast) || 0,
        stl: Number(logEntry.stl) || 0,
        blk: Number(logEntry.blk) || 0,
        to: Number(logEntry.to) || 0,
        pf: logEntry.pf !== undefined ? (Number(logEntry.pf) || 0) : undefined,
        fgm, fga, fgPct: fga > 0 ? round1((fgm / fga) * 100) : 0,
        tpm, tpa, tpPct: tpa > 0 ? round1((tpm / tpa) * 100) : 0,
        ftm, fta, ftPct: fta > 0 ? round1((ftm / fta) * 100) : 0,
        mp: Number(logEntry.mp) || 30,
        quarters: Array.isArray(logEntry.quarters) ? logEntry.quarters : undefined
      };

      if (existingIdx !== -1) {
        player.gameLogs[existingIdx] = record;
      } else {
        player.gameLogs.push(record);
      }

      recalculatePlayerAverages(player);
      saveDB(db, 'Staf Data (ST01)', `${existingIdx !== -1 ? 'Memperbarui' : 'Menambah'} laga #${gameNo} untuk ${player.name}`);
      return player;
    },

    updatePlayerDirectStats(playerId, patch) {
      const db = loadDB();
      const player = db.players.find(p => p.id === playerId);
      if (!player) return null;
      ['ppg', 'rpg', 'apg', 'bpg', 'spg', 'tpg', 'fgPct', 'tpPct', 'ftPct', 'heightCm', 'weightKg', 'wingspanCm', 'sprintSec', 'verticalCm'].forEach(k => {
        if (patch[k] !== undefined && patch[k] !== '') {
          player[k] = round1(patch[k]);
        }
      });
      saveDB(db, 'Staf Data (ST01)', `Memperbarui statistik ${player.name}`);
      return player;
    },

    /* ---------------- PROSPECTS (Pelatih <-> Scout SC01/SC02/SC04) ---------------- */
    getProspects() {
      return loadDB().prospects;
    },

    getProspectById(id) {
      return loadDB().prospects.find(p => p.id === id) || null;
    },

    getCompletedReports() {
      return loadDB().prospects.filter(p => p.status === 'completed' && p.reportSubmitted);
    },

    getAssignedProspects(scoutId) {
      return loadDB().prospects.filter(p => !scoutId || p.assignedScoutId === scoutId);
    },

    addAndAssignProspect(payload) {
      const db = loadDB();
      const scout = db.scouts.find(s => s.id === payload.scoutId) || null;
      const pos = payload.position || 'PG';
      const newId = 'PR-' + String(db.prospects.length + 1).padStart(2, '0') + '-' + Date.now().toString().slice(-3);
      const item = {
        id: newId,
        name: payload.name.trim(),
        lastTeam: payload.lastTeam.trim(),
        position: pos,
        positionLabel: POSITION_LABELS[pos] || pos,
        heightCm: Number(payload.heightCm) || 180,
        weightKg: Number(payload.weightKg) || 74,
        wingspanCm: (Number(payload.heightCm) || 180) + 6,
        sprintSec: 4.6,
        verticalCm: 74,
        assignedScoutId: scout ? scout.id : null,
        assignedScoutName: scout ? scout.name : 'Belum Ditugaskan',
        coachNotes: (payload.coachNotes || '').trim(),
        status: scout ? 'todo' : 'unassigned',
        reportSubmitted: false,
        grade: null,
        gradeLabel: null,
        followUpStatus: null,
        scoutUpdatedAt: null,
        evaluationParagraphs: [],
        stats: null,
        gameLogs: [],
        media: []
      };
      db.prospects.unshift(item);
      saveDB(db, 'Pelatih', scout ? `Menugaskan ${scout.name} memantau ${item.name}` : `Menambah calon pemain ${item.name}`);
      return item;
    },

    assignScoutToProspect(prospectId, scoutId, coachNotes) {
      const db = loadDB();
      const prospect = db.prospects.find(p => p.id === prospectId);
      const scout = db.scouts.find(s => s.id === scoutId);
      if (!prospect || !scout) return null;
      prospect.assignedScoutId = scout.id;
      prospect.assignedScoutName = scout.name;
      if (coachNotes !== undefined) prospect.coachNotes = coachNotes;
      if (prospect.status === 'unassigned') prospect.status = 'todo';
      saveDB(db, 'Pelatih', `Menugaskan ${scout.name} untuk ${prospect.name}`);
      return prospect;
    },

    submitScoutReport(prospectId, reportData) {
      const db = loadDB();
      const prospect = db.prospects.find(p => p.id === prospectId);
      if (!prospect) return null;
      const grade = reportData.grade || 'B';
      const gradeMeta = GRADE_META[grade] || GRADE_META.B;
      prospect.status = 'completed';
      prospect.reportSubmitted = true;
      prospect.grade = grade;
      prospect.gradeLabel = gradeMeta.label;
      prospect.followUpStatus = prospect.followUpStatus || 'Menunggu Keputusan';
      prospect.scoutUpdatedAt = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
      prospect.stats = {
        ppg: round1(reportData.ppg ?? 16.0),
        rpg: round1(reportData.rpg ?? 6.5),
        apg: round1(reportData.apg ?? 3.8),
        bpg: round1(reportData.bpg ?? 0.8),
        spg: round1(reportData.spg ?? 1.4),
        tpg: round1(reportData.tpg ?? 1.8),
        fgMade: round1(reportData.fgMade ?? 6.0),
        fgAtt: round1(reportData.fgAtt ?? 12.5),
        fgPct: round1(reportData.fgPct ?? 48.0),
        tpMade: round1(reportData.tpMade ?? 1.6),
        tpAtt: round1(reportData.tpAtt ?? 4.2),
        tpPct: round1(reportData.tpPct ?? 38.1),
        ftMade: round1(reportData.ftMade ?? 2.4),
        ftAtt: round1(reportData.ftAtt ?? 3.0),
        ftPct: round1(reportData.ftPct ?? 80.0)
      };
      prospect.evaluationParagraphs = reportData.evaluationParagraphs || [
        reportData.notes || `Hasil pantauan terbaru menunjukkan ${prospect.name} memiliki potensi kompetitif untuk masuk skuad trial Tim Basket Spiritz.`
      ];
      if (!prospect.gameLogs || !prospect.gameLogs.length) {
        prospect.gameLogs = [
          { gameNo: 1, date: new Date().toISOString().slice(0, 10), opponent: 'Laga Pantauan Resmi', pts: Math.round(prospect.stats.ppg), reb: Math.round(prospect.stats.rpg), ast: Math.round(prospect.stats.apg), stl: 2, blk: 1, to: 2, fgPct: prospect.stats.fgPct, tpPct: prospect.stats.tpPct, ftPct: prospect.stats.ftPct, mp: 30 }
        ];
      }
      if (!prospect.media || !prospect.media.length) {
        prospect.media = makeMediaSet(prospect.name, prospect.heightCm, prospect.wingspanCm);
      }
      saveDB(db, `Scout (${prospect.assignedScoutName})`, `Mengirim laporan Grade ${grade} untuk ${prospect.name}`);
      return prospect;
    },

    updateFollowUpStatus(prospectId, followUpStatus) {
      const db = loadDB();
      const prospect = db.prospects.find(p => p.id === prospectId);
      if (!prospect) return null;
      prospect.followUpStatus = followUpStatus;
      saveDB(db, 'Pelatih', `Mengubah status ${prospect.name} menjadi "${followUpStatus}"`);
      return prospect;
    },

    subscribe(callback) {
      const onCustom = () => callback(loadDB());
      const onStorage = (e) => {
        if (e.key === STORAGE_KEY) callback(loadDB());
      };
      global.addEventListener('spiritz:change', onCustom);
      global.addEventListener('storage', onStorage);
      return () => {
        global.removeEventListener('spiritz:change', onCustom);
        global.removeEventListener('storage', onStorage);
      };
    },

    showToast(message) {
      let wrap = document.querySelector('.sp-toast-container');
      if (!wrap) {
        wrap = document.createElement('div');
        wrap.className = 'sp-toast-container';
        document.body.appendChild(wrap);
      }
      const el = document.createElement('div');
      el.className = 'sp-toast';
      el.textContent = message;
      wrap.appendChild(el);
      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(8px)';
        el.style.transition = 'all 0.2s ease';
        setTimeout(() => el.remove(), 220);
      }, 3000);
    }
  };

  global.SpiritzStore = SpiritzStore;
})(window);
