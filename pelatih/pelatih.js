/* ==========================================================================
   PELATIH MODULE — Tim Basket Spiritz (pelatih.js)
   Mengimplementasikan 13 Layar sesuai Figma + Sinkronisasi localStorage Opsi 2
   ========================================================================== */

(function () {
  'use strict';

  const Store = window.SpiritzStore;

  const state = {
    view: 'pemain-tim', // 'pemain-tim' | 'perkembangan' | 'komparasi-tim' | 'komparasi-matriks' | 'pvc-select' | 'pvc-result' | 'laporan-scout' | 'laporan-detail' | 'pemantauan-calon' | 'tugaskan-scout'
    // 1. Pemain Tim & PL01/PL02 Detail
    ptSearch: '',
    ptPos: 'ALL',
    ptSort: 'ppg_desc',
    ptPage: 1,
    ptPerPage: 5,
    detailPlayerId: 'PL-04',
    rlSearch: '',
    rlType: 'ALL',
    rlPeriod: 'ALL',
    rlPage: 1,
    rlPerPage: 5,
    boxGameNo: null,
    boxOpponent: null,
    boxDate: null,
    // 2. Perkembangan Statistik
    statsPlayerId: 'PL-04',
    statsMode: 'range', // 'range' | 'lastN' | 'month'
    statsFrom: 1,
    statsTo: 7,
    statsLastN: 5,
    statsMonth: '2025-03', // '2025-01' memicu Empty State persis Figma!
    statsPreset: '',
    statsMetric: 'pts',
    statsShowAllRows: false,
    // 3. Komparasi Tim
    ktSearch: '',
    ktPos: 'ALL',
    ktPerPage: 5,
    ktPage: 1,
    ktSelected: [],
    // 4. Pemain vs Calon
    pvcPlayerSearch: '',
    pvcPlayerPos: 'ALL',
    pvcProspectSearch: '',
    pvcProspectGrade: 'ALL',
    pvcPlayerId: null,
    pvcProspectId: null,
    // 5. Daftar Laporan Scout
    lsSearch: '',
    lsPos: 'ALL',
    lsGrade: 'ALL',
    lsPage: 1,
    lsPerPage: 4,
    detailProspectId: 'PR-03',
    detailNoteExpanded: false,
    detailLogPage: 1,
    detailMediaFilter: 'all', // 'all' | 'photo' | 'video_game' | 'video_action'
    // 6. Pemantauan Calon
    pcSearch: '',
    pcStatus: 'ALL',
    pcPage: 1,
    pcPerPage: 5,
    // 7. Tugaskan Scout Form
    assignTargetId: null, // null = tambah baru, string = assign/ubah tugas calon existing
    assignSelectedScoutId: 'SC-01'
  };

  const mainEl = document.getElementById('main-view');
  const modalRoot = document.getElementById('modal-root');
  const modalDialog = document.getElementById('modal-dialog');
  const sidebarEl = document.getElementById('sidebar');
  const sidebarBackdrop = document.getElementById('sidebar-backdrop');

  /* ------------------ UTILITIES ------------------ */
  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function initials(name) {
    return String(name || 'SP')
      .split(/\s+/)
      .slice(0, 2)
      .map(s => s[0] || '')
      .join('')
      .toUpperCase();
  }

  function fmt1(n) {
    return (Number(n) || 0).toFixed(1);
  }

  function navGroupFor(view) {
    if (view === 'pemain-tim' || view === 'profil-umum' || view === 'riwayat-laga' || view === 'box-score-player' || view === 'box-score-team' || view === 'perkembangan') return 'pemain-tim';
    if (view === 'komparasi-tim' || view === 'komparasi-matriks') return 'komparasi-tim';
    if (view === 'pemain-vs-calon' || view === 'pvc-select' || view === 'pvc-result') return 'pemain-vs-calon';
    if (view === 'laporan-scout' || view === 'laporan-detail') return 'laporan-scout';
    if (view === 'pemantauan-calon' || view === 'tugaskan-scout') return 'pemantauan-calon';
    return 'pemain-tim';
  }

  function setView(viewName, patch = {}) {
    Object.assign(state, patch, { view: viewName });
    sidebarEl.classList.remove('open');
    sidebarBackdrop.classList.remove('open');
    const mb = document.getElementById('btn-mobile-menu');
    if (mb) mb.setAttribute('aria-expanded', 'false');
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function gradePill(grade) {
    if (!grade) return '<span class="cell-muted">—</span>';
    const meta = Store.GRADE_META[grade] || { pillClass: 'sp-pill-gray' };
    return `<span class="sp-pill ${meta.pillClass}">Grade ${esc(grade)}</span>`;
  }

  function followUpPill(status) {
    if (status === 'Dipanggil Trial') return '<span class="sp-pill sp-pill-green">Dipanggil Trial</span>';
    if (status === 'Pemantauan Lanjutan') return '<span class="sp-pill sp-pill-yellow">Pemantauan Lanjutan</span>';
    if (status === 'Tidak Dilanjutkan') return '<span class="sp-pill sp-pill-red">Tidak Dilanjutkan</span>';
    return '<span class="sp-pill sp-pill-yellow">Menunggu Keputusan</span>';
  }

  function monitoringPill(status) {
    if (status === 'unassigned') return '<span class="sp-pill sp-pill-gray">Belum Di-assign</span>';
    if (status === 'todo') return '<span class="sp-pill sp-pill-yellow">Belum Dikerjakan</span>';
    if (status === 'in_progress') return '<span class="sp-pill sp-pill-blue">Dalam Proses</span>';
    return '<span class="sp-pill sp-pill-green">Selesai Dipantau</span>';
  }

  function renderPagination(currentPage, totalItems, perPage, labelText, opts = {}) {
    const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
    const safePage = Math.min(currentPage, totalPages);
    const start = totalItems === 0 ? 0 : (safePage - 1) * perPage + 1;
    const end = Math.min(totalItems, safePage * perPage);
    const pages = [];
    for (let i = 1; i <= totalPages; i++) pages.push(i);
    const prevLabel = opts.textButtons ? 'Sebelumnya' : '‹';
    const nextLabel = opts.textButtons ? 'Berikutnya' : '›';

    return `
      <div class="pagination-bar">
        <div>Menampilkan <strong>${start}–${end}</strong> dari <strong>${totalItems}</strong> ${labelText}${opts.showPageInfo ? ` (Halaman ${safePage} dari ${totalPages})` : ''}</div>
        <div class="pager">
          <button class="page-btn" data-page="${safePage - 1}" ${safePage <= 1 ? 'disabled' : ''}>${prevLabel}</button>
          ${pages.map(p => `<button class="page-btn ${p === safePage ? 'active' : ''}" data-page="${p}">${p}</button>`).join('')}
          <button class="page-btn" data-page="${safePage + 1}" ${safePage >= totalPages ? 'disabled' : ''}>${nextLabel}</button>
        </div>
      </div>
    `;
  }

  function openModal(html) {
    modalDialog.innerHTML = html;
    modalRoot.hidden = false;
    modalDialog.querySelectorAll('[data-close-modal]').forEach(el => {
      el.addEventListener('click', closeModal);
    });
  }

  function closeModal() {
    modalRoot.hidden = true;
    modalDialog.innerHTML = '';
  }

  /* ------------------ SVG LINE CHART ------------------ */
  function renderLineChartSVG(logs, metricKey) {
    const metricLabels = {
      pts: 'PTS', reb: 'REB', ast: 'AST', stl: 'STL', blk: 'BLK', to: 'TO',
      fgPct: 'FG%', tpPct: '3P%', ftPct: 'FT%'
    };
    const label = metricLabels[metricKey] || metricKey.toUpperCase();
    const values = logs.map(l => Number(l[metricKey]) || 0);
    const isPct = metricKey.endsWith('Pct');
    const maxVal = isPct ? 100 : Math.max(10, Math.ceil((Math.max(...values, 10) + 2) / 10) * 10);
    const W = 820, H = 200;
    const padL = 44, padR = 28, padT = 22, padB = 34;
    const chartW = W - padL - padR;
    const chartH = H - padT - padB;

    const ticks = [0, 1, 2, 3].map(i => Math.round((maxVal / 3) * i));
    const stepX = logs.length > 1 ? chartW / (logs.length - 1) : 0;
    const coords = logs.map((l, idx) => {
      const x = logs.length > 1 ? padL + idx * stepX : padL + chartW / 2;
      const y = padT + chartH - (values[idx] / maxVal) * chartH;
      return { x, y, val: values[idx], log: l };
    });

    const polyPoints = coords.map(c => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const areaPath = coords.length > 1
      ? `M ${coords[0].x},${padT + chartH} L ${polyPoints} L ${coords[coords.length - 1].x},${padT + chartH} Z`
      : '';

    const showEvery = logs.length > 10 ? 2 : 1;

    return `
      <svg class="chart-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Grafik tren ${label}">
        <defs>
          <linearGradient id="spLineArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1D4ED8" stop-opacity="0.14"/>
            <stop offset="100%" stop-color="#1D4ED8" stop-opacity="0.01"/>
          </linearGradient>
        </defs>
        <text x="${padL - 8}" y="${padT - 8}" text-anchor="end" fill="#64748B" font-size="10.5" font-weight="700">${esc(label)}</text>
        ${ticks.map(t => {
          const y = padT + chartH - (t / maxVal) * chartH;
          return `
            <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#E2E8F0" stroke-width="1" />
            <text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="#94A3B8" font-size="10.5">${t}</text>
          `;
        }).join('')}
        ${areaPath ? `<path d="${areaPath}" fill="url(#spLineArea)" />` : ''}
        ${coords.length > 1 ? `<polyline points="${polyPoints}" fill="none" stroke="#1D4ED8" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>` : ''}
        ${coords.map((c, idx) => {
          const shortDate = Store.formatDateShort(c.log.date).slice(0, 6);
          const xText = `Laga #${c.log.gameNo} (${shortDate})`;
          return `
            <g>
              <circle cx="${c.x}" cy="${c.y}" r="4.5" fill="#1D4ED8" stroke="#FFFFFF" stroke-width="2">
                <title>${esc(xText)} vs ${esc(c.log.opponent)}: ${c.val}${isPct ? '%' : ' ' + label}</title>
              </circle>
              ${idx % showEvery === 0 ? `<text x="${c.x}" y="${H - 10}" text-anchor="middle" fill="#64748B" font-size="10">${esc(xText)}</text>` : ''}
            </g>
          `;
        }).join('')}
      </svg>
    `;
  }

  /* ------------------ VIEW 1: DAFTAR PEMAIN TIM ------------------ */
  function renderPemainTim() {
    let list = [...Store.getPlayers()];
    const q = state.ptSearch.trim().toLowerCase();
    if (q) list = list.filter(p => p.name.toLowerCase().includes(q) || p.number.includes(q));
    if (state.ptPos !== 'ALL') list = list.filter(p => p.position === state.ptPos);

    const sorters = {
      ppg_desc: (a, b) => b.ppg - a.ppg,
      rpg_desc: (a, b) => b.rpg - a.rpg,
      apg_desc: (a, b) => b.apg - a.apg,
      fg_desc: (a, b) => b.fgPct - a.fgPct,
      name_asc: (a, b) => a.name.localeCompare(b.name)
    };
    list.sort(sorters[state.ptSort] || sorters.ppg_desc);

    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / state.ptPerPage));
    if (state.ptPage > totalPages) state.ptPage = totalPages;
    const pageItems = list.slice((state.ptPage - 1) * state.ptPerPage, state.ptPage * state.ptPerPage);

    mainEl.innerHTML = `
      <div class="breadcrumb">Pelatih <span class="sep">/</span> Pemain Tim</div>
      <div class="page-header">
        <div>
          <h1 class="page-title">Daftar Pemain Tim</h1>
          <p class="page-subtitle">Pilih pemain untuk melihat profil, riwayat laga, atau tren performa.</p>
        </div>
        <button class="sp-btn sp-btn-orange" id="btn-go-compare">Bandingkan Pemain</button>
      </div>

      <div class="toolbar">
        <input class="search-input" id="pt-search" placeholder="Cari nama lengkap pemain..." value="${esc(state.ptSearch)}" />
        <select class="filter-select" id="pt-pos">
          <option value="ALL" ${state.ptPos === 'ALL' ? 'selected' : ''}>Posisi: Semua</option>
          ${['PG', 'SG', 'SF', 'PF', 'C'].map(p => `<option value="${p}" ${state.ptPos === p ? 'selected' : ''}>Posisi: ${p}</option>`).join('')}
        </select>
        <select class="filter-select" id="pt-sort">
          <option value="ppg_desc" ${state.ptSort === 'ppg_desc' ? 'selected' : ''}>Urutkan: PPG Tertinggi</option>
          <option value="rpg_desc" ${state.ptSort === 'rpg_desc' ? 'selected' : ''}>Urutkan: RPG Tertinggi</option>
          <option value="apg_desc" ${state.ptSort === 'apg_desc' ? 'selected' : ''}>Urutkan: APG Tertinggi</option>
          <option value="fg_desc" ${state.ptSort === 'fg_desc' ? 'selected' : ''}>Urutkan: FG% Tertinggi</option>
          <option value="name_asc" ${state.ptSort === 'name_asc' ? 'selected' : ''}>Urutkan: Nama A–Z</option>
        </select>
      </div>

      <div class="card">
        <div class="table-scroll">
          <table class="sp-table">
            <thead>
              <tr>
                <th>No</th>
                <th>Nama Lengkap Pemain</th>
                <th>Posisi</th>
                <th>Laga</th>
                <th>PPG</th>
                <th>RPG</th>
                <th>APG</th>
                <th>FG%</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${pageItems.length ? pageItems.map(p => `
                <tr>
                  <td class="num-jersey">#${esc(p.number)}</td>
                  <td class="cell-strong">${esc(p.name)}</td>
                  <td class="cell-muted">${esc(p.positionLabel)}</td>
                  <td>${p.gamesPlayed}</td>
                  <td class="cell-strong">${fmt1(p.ppg)}</td>
                  <td>${fmt1(p.rpg)}</td>
                  <td>${fmt1(p.apg)}</td>
                  <td>${fmt1(p.fgPct)}%</td>
                  <td>
                    <div class="pl-action-group">
                      <button class="sp-btn pl-btn-outline-blue" style="padding:6px 11px; font-size:12px;" data-open-profil="${p.id}">Profil &amp; Stats</button>
                      <button class="sp-btn sp-btn-outline" style="padding:6px 11px; font-size:12px;" data-open-riwayat="${p.id}">Riwayat Laga</button>
                      <button class="sp-btn sp-btn-outline" style="padding:6px 11px; font-size:12px;" data-open-stats="${p.id}">Tren</button>
                    </div>
                  </td>
                </tr>
              `).join('') : `<tr><td colspan="9" style="text-align:center; padding:36px; color:#64748B;">Tidak ada pemain yang cocok dengan pencarian.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
      ${renderPagination(state.ptPage, total, state.ptPerPage, 'pemain tim terdaftar', { textButtons: true })}
    `;

    document.getElementById('btn-go-compare').addEventListener('click', () => setView('komparasi-tim'));
    document.getElementById('pt-search').addEventListener('input', e => {
      state.ptSearch = e.target.value;
      state.ptPage = 1;
      renderPemainTim();
      const input = document.getElementById('pt-search');
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    });
    document.getElementById('pt-pos').addEventListener('change', e => { state.ptPos = e.target.value; state.ptPage = 1; renderPemainTim(); });
    document.getElementById('pt-sort').addEventListener('change', e => { state.ptSort = e.target.value; state.ptPage = 1; renderPemainTim(); });
    mainEl.querySelectorAll('[data-open-profil]').forEach(btn => {
      btn.addEventListener('click', () => setView('profil-umum', { detailPlayerId: btn.dataset.openProfil }));
    });
    mainEl.querySelectorAll('[data-open-riwayat]').forEach(btn => {
      btn.addEventListener('click', () => setView('riwayat-laga', { detailPlayerId: btn.dataset.openRiwayat, rlPage: 1, rlSearch: '', rlType: 'ALL', rlPeriod: 'ALL' }));
    });
    mainEl.querySelectorAll('[data-open-stats]').forEach(btn => {
      btn.addEventListener('click', () => setView('perkembangan', { statsPlayerId: btn.dataset.openStats, statsMode: 'range', statsShowAllRows: false }));
    });
    mainEl.querySelectorAll('[data-page]').forEach(btn => {
      btn.addEventListener('click', () => { state.ptPage = Number(btn.dataset.page); renderPemainTim(); });
    });
  }

  function openSwitchPlayerModal(targetView, activePlayerId) {
    const players = Store.getPlayers();
    openModal(`
      <div class="modal-header">
        <h3 class="modal-title">Ganti Pemain Tim</h3>
        <button class="modal-close" data-close-modal>×</button>
      </div>
      <div class="modal-body" style="max-height:360px; overflow-y:auto; display:grid; gap:8px;">
        ${players.map(p => `
          <button class="radio-card ${p.id === activePlayerId ? 'selected' : ''}" data-pick-pl="${p.id}" style="width:100%; text-align:left;">
            <div>
              <div class="radio-card-title">#${esc(p.number)} ${esc(p.name)}</div>
              <div class="radio-card-meta">${esc(p.positionLabel)} • ${p.gamesPlayed} Laga • PPG ${fmt1(p.ppg)}</div>
            </div>
            <span class="sp-pill sp-pill-blue">Pilih</span>
          </button>
        `).join('')}
      </div>
    `);
    modalDialog.querySelectorAll('[data-pick-pl]').forEach(btn => {
      btn.addEventListener('click', () => {
        closeModal();
        if (targetView === 'perkembangan') {
          setView('perkembangan', { statsPlayerId: btn.dataset.pickPl, statsShowAllRows: false });
        } else {
          setView(targetView, { detailPlayerId: btn.dataset.pickPl, rlPage: 1 });
        }
      });
    });
  }

  function parseMatchWinLoss(scoreStr) {
    const parts = String(scoreStr || '').split(/[-–]/).map(s => Number(s.trim()));
    if (parts.length === 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
      return parts[0] >= parts[1];
    }
    return true;
  }

  function venueForLog(log, idx) {
    if (log && log.venue) return log.venue;
    const venues = ['GOR Among Rogo', 'GOR Klebengan', 'GOR UMY', 'GOR UNY'];
    return venues[(Number(log?.gameNo || idx) + idx) % venues.length];
  }

  function renderDetailHeader(player, activeTab, breadcrumbTail) {
    return `
      <div class="breadcrumb">Pelatih <span class="sep">/</span> Pemain Tim <span class="sep">/</span> ${esc(player.name)} <span class="sep">/</span> ${esc(breadcrumbTail)}</div>
      <div class="page-header">
        <div class="page-title-row">
          <button class="back-btn" id="btn-pl-back-list" title="Kembali ke Daftar Pemain">←</button>
          <h1 class="page-title">Detail Pemain — ${esc(player.name)} (#${esc(player.number)})</h1>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="sp-btn sp-btn-outline" id="btn-pl-switch">Ganti Pemain</button>
          <button class="sp-btn sp-btn-soft" id="btn-pl-trend">Grafik Tren →</button>
          <button class="sp-btn sp-btn-orange" id="btn-pl-compare">Bandingkan Pemain</button>
        </div>
      </div>
      <div class="pl-subtabs">
        <button class="pl-subtab ${activeTab === 'profil' ? 'active' : ''}" data-pl-tab="profil-umum">Statistik Umum</button>
        <button class="pl-subtab ${activeTab === 'riwayat' ? 'active' : ''}" data-pl-tab="riwayat-laga">Statistik per Pertandingan</button>
      </div>
    `;
  }

  function bindDetailHeader(player, currentView) {
    document.getElementById('btn-pl-back-list').addEventListener('click', () => setView('pemain-tim'));
    document.getElementById('btn-pl-switch').addEventListener('click', () => openSwitchPlayerModal(currentView, player.id));
    document.getElementById('btn-pl-trend').addEventListener('click', () => setView('perkembangan', { statsPlayerId: player.id, statsMode: 'range', statsShowAllRows: false }));
    document.getElementById('btn-pl-compare').addEventListener('click', () => setView('komparasi-tim', { ktSelected: [player.id] }));
    mainEl.querySelectorAll('[data-pl-tab]').forEach(btn => {
      btn.addEventListener('click', () => setView(btn.dataset.plTab, { detailPlayerId: player.id, rlPage: 1 }));
    });
  }

  /* ------------------ VIEW 1B: PROFIL & STATISTIK UMUM (PL01/02) ------------------ */
  function renderProfilUmum() {
    const players = Store.getPlayers();
    const player = players.find(p => p.id === state.detailPlayerId) || players[0];
    const isStarter = ['PL-04', 'PL-07', 'PL-10', 'PL-14', 'PL-23'].includes(player.id);

    mainEl.innerHTML = `
      ${renderDetailHeader(player, 'profil', 'Statistik Umum')}

      <div class="pl-hero-card">
        <div class="pl-hero-left">
          <div class="pl-avatar-lg">${esc(initials(player.name))}</div>
          <div>
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <strong style="font-size:18px; color:var(--sp-navy);">${esc(player.name)}</strong>
              <span class="sp-pill sp-pill-blue">#${esc(player.number)}</span>
              <span class="sp-pill ${isStarter ? 'sp-pill-green' : 'sp-pill-gray'}">${isStarter ? 'Starter Aktif' : 'Cadangan'}</span>
            </div>
            <div style="font-size:12.5px; color:var(--sp-text-muted); margin-top:4px;">
              ${esc(player.positionLabel)} • Laki-laki • Skuad Internal Tim Basket Spiritz • ${player.gamesPlayed} Laga Musim Ini
            </div>
          </div>
        </div>
        <button class="sp-btn sp-btn-soft" id="btn-hero-riwayat">Lihat Riwayat Laga →</button>
      </div>

      <div class="card card-padded" style="margin-bottom:16px;">
        <div class="pl-section-head">
          <div>
            <h2 class="pl-section-title">Statistik Utama Rata-Rata Musim</h2>
            <p class="pl-section-sub">Rata-rata per pertandingan (per-game average) dari ${player.gamesPlayed} laga resmi &amp; turnamen</p>
          </div>
          <span class="sp-pill sp-pill-blue">15 Metrik Resmi SRS</span>
        </div>
        <div class="pl-kpi-grid-6">
          <div class="pl-stat-tile"><div class="pl-stat-tile-lbl">PPG</div><div class="pl-stat-tile-val">${fmt1(player.ppg)}</div><div class="pl-stat-tile-sub">Poin per laga</div></div>
          <div class="pl-stat-tile"><div class="pl-stat-tile-lbl">RPG</div><div class="pl-stat-tile-val">${fmt1(player.rpg)}</div><div class="pl-stat-tile-sub">Rebound per laga</div></div>
          <div class="pl-stat-tile"><div class="pl-stat-tile-lbl">APG</div><div class="pl-stat-tile-val">${fmt1(player.apg)}</div><div class="pl-stat-tile-sub">Assist per laga</div></div>
          <div class="pl-stat-tile"><div class="pl-stat-tile-lbl">FG%</div><div class="pl-stat-tile-val">${fmt1(player.fgPct)}%</div><div class="pl-stat-tile-sub">Akurasi tembakan</div></div>
          <div class="pl-stat-tile"><div class="pl-stat-tile-lbl">3P%</div><div class="pl-stat-tile-val">${fmt1(player.tpPct)}%</div><div class="pl-stat-tile-sub">Tembakan 3 poin</div></div>
          <div class="pl-stat-tile"><div class="pl-stat-tile-lbl">FT%</div><div class="pl-stat-tile-val">${fmt1(player.ftPct)}%</div><div class="pl-stat-tile-sub">Lemparan bebas</div></div>
        </div>
      </div>

      <div class="pl-two-cards">
        <div class="card card-padded">
          <div class="pl-section-head">
            <h2 class="pl-section-title">Atribut Fisik Pemain</h2>
            <span class="cell-muted" style="font-size:11.5px;">Ukur terakhir: 15 Apr 2025</span>
          </div>
          <div class="pl-stat-tiles-6">
            <div class="pl-stat-tile"><div class="pl-stat-tile-lbl muted">Tinggi Badan</div><div class="pl-stat-tile-val md">${player.heightCm} cm</div></div>
            <div class="pl-stat-tile"><div class="pl-stat-tile-lbl muted">Berat Badan</div><div class="pl-stat-tile-val md">${player.weightKg} kg</div></div>
            <div class="pl-stat-tile"><div class="pl-stat-tile-lbl muted">Rentang Lengan</div><div class="pl-stat-tile-val md">${player.wingspanCm} cm</div></div>
            <div class="pl-stat-tile"><div class="pl-stat-tile-lbl muted">Kecepatan Lari</div><div class="pl-stat-tile-val md">${fmt1(player.sprintSec)} dtk</div></div>
            <div class="pl-stat-tile"><div class="pl-stat-tile-lbl muted">Loncatan Maksimal</div><div class="pl-stat-tile-val md">${player.verticalCm} cm</div></div>
            <div class="pl-stat-tile"><div class="pl-stat-tile-lbl muted">Posisi Utama</div><div class="pl-stat-tile-val md">${esc(player.positionLabel.split(' (')[0])}</div></div>
          </div>
        </div>

        <div class="card card-padded">
          <div class="pl-section-head">
            <h2 class="pl-section-title">Metrik Bertahan &amp; Tembakan</h2>
            <span class="cell-muted" style="font-size:11.5px;">Rata-rata per laga</span>
          </div>
          <div class="pl-stat-tiles-6">
            <div class="pl-stat-tile"><div class="pl-stat-tile-lbl muted">BPG (Block)</div><div class="pl-stat-tile-val md">${fmt1(player.bpg)}</div></div>
            <div class="pl-stat-tile"><div class="pl-stat-tile-lbl muted">SPG (Steal)</div><div class="pl-stat-tile-val md">${fmt1(player.spg)}</div></div>
            <div class="pl-stat-tile"><div class="pl-stat-tile-lbl muted">TPG (Turnover)</div><div class="pl-stat-tile-val md">${fmt1(player.tpg)}</div></div>
            <div class="pl-stat-tile"><div class="pl-stat-tile-lbl muted">FG / FGA</div><div class="pl-stat-tile-val md">${fmt1(player.fgMade)} / ${fmt1(player.fgAtt)}</div></div>
            <div class="pl-stat-tile"><div class="pl-stat-tile-lbl muted">3P / 3PA</div><div class="pl-stat-tile-val md">${fmt1(player.tpMade)} / ${fmt1(player.tpAtt)}</div></div>
            <div class="pl-stat-tile"><div class="pl-stat-tile-lbl muted">FT / FTA</div><div class="pl-stat-tile-val md">${fmt1(player.ftMade)} / ${fmt1(player.ftAtt)}</div></div>
          </div>
        </div>
      </div>
    `;

    bindDetailHeader(player, 'profil-umum');
    document.getElementById('btn-hero-riwayat').addEventListener('click', () => setView('riwayat-laga', { detailPlayerId: player.id, rlPage: 1 }));
  }

  /* ------------------ VIEW 2A: STATISTIK PER PERTANDINGAN (PL02/01 + EMPTY A1) ------------------ */
  function renderRiwayatLaga() {
    const players = Store.getPlayers();
    const player = players.find(p => p.id === state.detailPlayerId) || players[0];
    const allLogs = [...(player.gameLogs || [])].sort((a, b) => b.gameNo - a.gameNo);

    const q = state.rlSearch.trim().toLowerCase();
    const filtered = allLogs.filter((g, idx) => {
      const venue = venueForLog(g, idx).toLowerCase();
      if (q && !g.opponent.toLowerCase().includes(q) && !venue.includes(q)) return false;
      if (state.rlType !== 'ALL' && g.type !== state.rlType) return false;
      if (state.rlPeriod !== 'ALL' && g.monthKey !== state.rlPeriod) return false;
      return true;
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / state.rlPerPage));
    if (state.rlPage > totalPages) state.rlPage = totalPages;
    const pageItems = filtered.slice((state.rlPage - 1) * state.rlPerPage, state.rlPage * state.rlPerPage);

    const wins = filtered.filter(g => parseMatchWinLoss(g.score)).length;
    const losses = filtered.length - wins;
    const avgPts = filtered.length ? filtered.reduce((s, g) => s + g.pts, 0) / filtered.length : 0;
    const avgReb = filtered.length ? filtered.reduce((s, g) => s + g.reb, 0) / filtered.length : 0;
    const avgAst = filtered.length ? filtered.reduce((s, g) => s + g.ast, 0) / filtered.length : 0;
    const avgFg = filtered.length ? filtered.reduce((s, g) => s + g.fgPct, 0) / filtered.length : 0;

    mainEl.innerHTML = `
      ${renderDetailHeader(player, 'riwayat', 'Statistik per Pertandingan')}

      <div class="toolbar" style="align-items:center;">
        <input class="search-input" id="rl-search" placeholder="Cari tim lawan atau GOR pertandingan..." value="${esc(state.rlSearch)}" />
        <select class="filter-select" id="rl-type" style="min-width:140px;">
          <option value="ALL" ${state.rlType === 'ALL' ? 'selected' : ''}>Jenis: Semua</option>
          <option value="Liga" ${state.rlType === 'Liga' ? 'selected' : ''}>Jenis: Liga</option>
          <option value="Turnamen" ${state.rlType === 'Turnamen' ? 'selected' : ''}>Jenis: Turnamen</option>
          <option value="Sparring" ${state.rlType === 'Sparring' ? 'selected' : ''}>Jenis: Sparring</option>
        </select>
        <select class="filter-select" id="rl-period" style="min-width:160px;">
          <option value="ALL" ${state.rlPeriod === 'ALL' ? 'selected' : ''}>Periode: ${allLogs.length} Laga</option>
          ${(() => {
            const baseMonths = ['2025-04', '2025-03', '2025-02', '2025-12'];
            const extraMonths = [...new Set(allLogs.map(g => g.monthKey).filter(m => m && !baseMonths.includes(m)))].sort().reverse();
            return [...extraMonths, ...baseMonths].map(mk => {
              const lbl = Store.formatMonthLabel(mk).replace('Januari','Jan').replace('Februari','Feb').replace('Maret','Mar').replace('April','Apr').replace('Agustus','Agu').replace('September','Sep').replace('Oktober','Okt').replace('November','Nov').replace('Desember','Des');
              return `<option value="${mk}" ${state.rlPeriod === mk ? 'selected' : ''}>Periode: ${esc(lbl)}</option>`;
            }).join('');
          })()}
        </select>
        <div class="pl-seg-wrap">
          <button type="button" class="pl-seg-btn active" id="btn-seg-player">Riwayat 1 Pemain</button>
          <button type="button" class="pl-seg-btn" id="btn-seg-team" ${!allLogs.length ? 'disabled' : ''}>Rekap Tim per Laga</button>
        </div>
      </div>

      ${filtered.length ? `
        <div class="pl-summary-strip">
          <strong style="color:var(--sp-blue);">Ringkasan ${filtered.length} Laga Terfilter — ${esc(player.name)} (#${esc(player.number)})</strong>
          <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
            <span class="sp-pill sp-pill-green">Menang-Kalah: ${wins}–${losses}</span>
            <span style="color:var(--sp-navy); font-weight:700;">Rata-rata: ${fmt1(avgPts)} PTS &bull; ${fmt1(avgReb)} REB &bull; ${fmt1(avgAst)} AST &bull; FG ${fmt1(avgFg)}%</span>
          </div>
        </div>

        <div class="card">
          <div class="table-scroll">
            <table class="sp-table">
              <thead>
                <tr>
                  <th>Laga</th><th>Tanggal</th><th>Lawan &amp; GOR</th><th>Jenis</th><th>Skor</th>
                  <th>PTS</th><th>REB</th><th>AST</th><th>FG%</th><th>MP</th><th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${pageItems.map((g, idx) => {
                  const win = parseMatchWinLoss(g.score);
                  const venue = venueForLog(g, idx);
                  return `
                    <tr>
                      <td class="num-jersey">#${String(g.gameNo).padStart(2, '0')}</td>
                      <td style="white-space:nowrap;">${esc(Store.formatDateShort(g.date))}</td>
                      <td>
                        <span class="cell-strong">vs ${esc(g.opponent)}</span>
                        <span class="cell-muted"> &bull; ${esc(venue)}</span>
                      </td>
                      <td><span class="sp-pill ${g.type === 'Turnamen' ? 'sp-pill-yellow' : (g.type === 'Sparring' ? 'sp-pill-gray' : 'sp-pill-blue')}">${esc(g.type)}</span></td>
                      <td><span class="sp-pill ${win ? 'sp-pill-green' : 'sp-pill-red'}">${esc(g.score)} ${win ? 'M' : 'K'}</span></td>
                      <td class="cell-strong">${g.pts}</td>
                      <td>${g.reb}</td>
                      <td>${g.ast}</td>
                      <td>${fmt1(g.fgPct)}%</td>
                      <td>${g.mp}m</td>
                      <td>
                        <div class="pl-action-group">
                          <button class="sp-btn pl-btn-outline-blue" style="padding:5px 10px; font-size:11.5px;" data-box-player="${g.gameNo}">Box Score</button>
                          <button class="sp-btn sp-btn-outline" style="padding:5px 10px; font-size:11.5px;" data-box-team="${g.gameNo}">Tim</button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
        ${renderPagination(state.rlPage, total, state.rlPerPage, 'pertandingan', { textButtons: true, showPageInfo: true })}
      ` : `
        <div class="card">
          <div class="empty-state">
            <div class="empty-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18"/></svg>
            </div>
            <span class="sp-pill sp-pill-yellow">0 Pertandingan Ditemukan</span>
            <h3 class="empty-title">Belum Ada Data Pertandingan untuk Filter Ini</h3>
            <p class="empty-desc">Tidak ditemukan catatan laga untuk ${esc(player.name)} (#${esc(player.number)}) dengan filter atau kata kunci yang dipilih.</p>
            <div style="display:flex; gap:10px; flex-wrap:wrap; justify-content:center;">
              <button class="sp-btn sp-btn-navy" id="btn-rl-reset">Reset Semua Filter</button>
              <button class="sp-btn sp-btn-outline" id="btn-rl-back-roster">Kembali ke Daftar Pemain</button>
            </div>
          </div>
        </div>
      `}
    `;

    bindDetailHeader(player, 'riwayat-laga');
    document.getElementById('rl-search').addEventListener('input', e => {
      state.rlSearch = e.target.value; state.rlPage = 1; renderRiwayatLaga();
      const el = document.getElementById('rl-search'); el.focus(); el.setSelectionRange(el.value.length, el.value.length);
    });
    document.getElementById('rl-type').addEventListener('change', e => { state.rlType = e.target.value; state.rlPage = 1; renderRiwayatLaga(); });
    document.getElementById('rl-period').addEventListener('change', e => { state.rlPeriod = e.target.value; state.rlPage = 1; renderRiwayatLaga(); });

    document.getElementById('btn-seg-team').addEventListener('click', () => {
      const targetLog = filtered[0] || allLogs[0];
      if (!targetLog) return;
      setView('box-score-team', { detailPlayerId: player.id, boxGameNo: targetLog.gameNo, boxOpponent: targetLog.opponent, boxDate: targetLog.date });
    });

    mainEl.querySelectorAll('[data-box-player]').forEach(btn => {
      btn.addEventListener('click', () => {
        const g = allLogs.find(x => String(x.gameNo) === btn.dataset.boxPlayer);
        if (!g) return;
        setView('box-score-player', { detailPlayerId: player.id, boxGameNo: g.gameNo, boxOpponent: g.opponent, boxDate: g.date });
      });
    });
    mainEl.querySelectorAll('[data-box-team]').forEach(btn => {
      btn.addEventListener('click', () => {
        const g = allLogs.find(x => String(x.gameNo) === btn.dataset.boxTeam);
        if (!g) return;
        setView('box-score-team', { detailPlayerId: player.id, boxGameNo: g.gameNo, boxOpponent: g.opponent, boxDate: g.date });
      });
    });
    mainEl.querySelectorAll('[data-page]').forEach(btn => {
      btn.addEventListener('click', () => { state.rlPage = Number(btn.dataset.page); renderRiwayatLaga(); });
    });
    document.getElementById('btn-rl-reset')?.addEventListener('click', () => {
      state.rlSearch = ''; state.rlType = 'ALL'; state.rlPeriod = 'ALL'; state.rlPage = 1; renderRiwayatLaga();
    });
    document.getElementById('btn-rl-back-roster')?.addEventListener('click', () => setView('pemain-tim'));
  }

  function splitQuarterBreakdown(g) {
    const splitVal = (total, weights) => {
      const arr = weights.map(w => Math.floor(total * w));
      let rem = total - arr.reduce((a, b) => a + b, 0);
      for (let i = 0; rem > 0; i = (i + 1) % 4, rem--) arr[i] += 1;
      return arr;
    };
    const wPts = [0.27, 0.23, 0.18, 0.32];
    const wOther = [0.25, 0.25, 0.25, 0.25];
    const pts = splitVal(g.pts, wPts);
    const reb = splitVal(g.reb, wOther);
    const ast = splitVal(g.ast, wOther);
    const fgm = splitVal(g.fgm, wPts);
    const fga = splitVal(g.fga, wPts).map((v, i) => Math.max(v, fgm[i]));
    const mp = splitVal(g.mp, [0.26, 0.23, 0.25, 0.26]);
    return ['Q1', 'Q2', 'Q3', 'Q4'].map((q, i) => ({
      q, pts: pts[i], reb: reb[i], ast: ast[i], fg: `${fgm[i]} / ${fga[i]}`, mp: `${mp[i]}m`
    }));
  }

  /* ------------------ VIEW 2B: DETAIL BOX SCORE LAGA (INDIVIDU — PL02/02) ------------------ */
  function renderBoxScorePlayer() {
    const players = Store.getPlayers();
    const player = players.find(p => p.id === state.detailPlayerId) || players[0];
    const logs = [...(player.gameLogs || [])].sort((a, b) => b.gameNo - a.gameNo);
    const g = logs.find(x => x.gameNo === state.boxGameNo) || logs[0];
    if (!g) return setView('riwayat-laga');

    const win = parseMatchWinLoss(g.score);
    const venue = venueForLog(g, 0);
    const offReb = g.rebOff !== undefined ? g.rebOff : Math.max(0, Math.round(g.reb * 0.22));
    const defReb = g.rebDef !== undefined ? g.rebDef : Math.max(0, g.reb - offReb);
    const pf = g.pf !== undefined ? g.pf : Math.max(1, (g.gameNo % 4) + 1);
    const quarters = (Array.isArray(g.quarters) && g.quarters.length === 4) ? g.quarters : splitQuarterBreakdown(g);

    mainEl.innerHTML = `
      <div class="breadcrumb">Pelatih <span class="sep">/</span> Pemain Tim <span class="sep">/</span> ${esc(player.name)} <span class="sep">/</span> Statistik per Pertandingan <span class="sep">/</span> vs ${esc(g.opponent)}</div>
      <div class="page-header">
        <div>
          <div class="page-title-row">
            <button class="back-btn" id="btn-bx-back" title="Kembali ke Statistik per Pertandingan">←</button>
            <h1 class="page-title">Box Score Laga — vs ${esc(g.opponent)} (${esc(Store.formatDateShort(g.date))})</h1>
          </div>
          <p class="page-subtitle" style="margin-left:44px;">${esc(g.type)} &bull; ${esc(venue)} &bull; Skor Akhir: Spiritz ${esc(g.score)} ${esc(g.opponent)} (${win ? 'Menang' : 'Kalah'}) &bull; Minutes Played: ${g.mp} Menit</p>
        </div>
        <button class="sp-btn sp-btn-orange" id="btn-bx-trend">Lihat Grafik Tren →</button>
      </div>

      <div class="pl-subtabs">
        <button class="pl-subtab active" id="tab-bx-ind">Box Score: ${esc(player.name)} (#${esc(player.number)})</button>
        <button class="pl-subtab" id="tab-bx-team">Box Score Semua Pemain Tim</button>
      </div>

      <div class="card card-padded" style="margin-bottom:16px;">
        <div class="pl-section-head">
          <h2 class="pl-section-title">Ringkasan Box Score — ${esc(player.name)} (#${esc(player.number)})</h2>
          <span class="sp-pill ${win ? 'sp-pill-green' : 'sp-pill-red'}">${win ? 'Menang' : 'Kalah'} ${esc(g.score)} &bull; ${esc(player.position)}</span>
        </div>
        <div class="pl-kpi-grid-6">
          <div class="pl-stat-tile"><div class="pl-stat-tile-lbl">PTS</div><div class="pl-stat-tile-val">${g.pts}</div><div class="pl-stat-tile-sub">Total poin</div></div>
          <div class="pl-stat-tile"><div class="pl-stat-tile-lbl">REB</div><div class="pl-stat-tile-val">${g.reb}</div><div class="pl-stat-tile-sub">Total rebound</div></div>
          <div class="pl-stat-tile"><div class="pl-stat-tile-lbl">AST</div><div class="pl-stat-tile-val">${g.ast}</div><div class="pl-stat-tile-sub">Total assist</div></div>
          <div class="pl-stat-tile"><div class="pl-stat-tile-lbl">FG%</div><div class="pl-stat-tile-val">${fmt1(g.fgPct)}%</div><div class="pl-stat-tile-sub">${g.fgm} / ${g.fga} masuk</div></div>
          <div class="pl-stat-tile"><div class="pl-stat-tile-lbl">3P%</div><div class="pl-stat-tile-val">${fmt1(g.tpPct)}%</div><div class="pl-stat-tile-sub">${g.tpm} / ${g.tpa} masuk</div></div>
          <div class="pl-stat-tile"><div class="pl-stat-tile-lbl">FT%</div><div class="pl-stat-tile-val">${fmt1(g.ftPct)}%</div><div class="pl-stat-tile-sub">${g.ftm} / ${g.fta} masuk</div></div>
        </div>
      </div>

      <div class="pl-two-cards">
        <div class="card card-padded">
          <div class="pl-section-head">
            <h2 class="pl-section-title">Rincian Metrik Bertahan &amp; Tembakan (15 Metrik SRS)</h2>
          </div>
          <div class="pl-stat-tiles-6">
            <div class="pl-stat-tile"><div class="pl-stat-tile-lbl muted">Block (BLK)</div><div class="pl-stat-tile-val md">${g.blk}</div></div>
            <div class="pl-stat-tile"><div class="pl-stat-tile-lbl muted">Steal (STL)</div><div class="pl-stat-tile-val md">${g.stl}</div></div>
            <div class="pl-stat-tile"><div class="pl-stat-tile-lbl muted">Turnover (TO)</div><div class="pl-stat-tile-val md">${g.to}</div></div>
            <div class="pl-stat-tile"><div class="pl-stat-tile-lbl muted">FG / FGA</div><div class="pl-stat-tile-val md">${g.fgm} / ${g.fga}</div></div>
            <div class="pl-stat-tile"><div class="pl-stat-tile-lbl muted">3P / 3PA</div><div class="pl-stat-tile-val md">${g.tpm} / ${g.tpa}</div></div>
            <div class="pl-stat-tile"><div class="pl-stat-tile-lbl muted">FT / FTA</div><div class="pl-stat-tile-val md">${g.ftm} / ${g.fta}</div></div>
            <div class="pl-stat-tile"><div class="pl-stat-tile-lbl muted">Off. Rebound</div><div class="pl-stat-tile-val md">${offReb}</div></div>
            <div class="pl-stat-tile"><div class="pl-stat-tile-lbl muted">Def. Rebound</div><div class="pl-stat-tile-val md">${defReb}</div></div>
            <div class="pl-stat-tile"><div class="pl-stat-tile-lbl muted">Personal Foul</div><div class="pl-stat-tile-val md">${pf}</div></div>
          </div>
        </div>

        <div class="card card-padded">
          <div class="pl-section-head">
            <h2 class="pl-section-title">Kontribusi per Kuarter (Q1–Q4)</h2>
          </div>
          <div class="table-scroll">
            <table class="sp-table compact">
              <thead>
                <tr><th>Kuarter</th><th>PTS</th><th>REB</th><th>AST</th><th>FG</th><th>MP</th></tr>
              </thead>
              <tbody>
                ${quarters.map(qr => `
                  <tr>
                    <td class="cell-strong">${qr.q}</td>
                    <td class="num-jersey">${qr.pts}</td>
                    <td>${qr.reb}</td>
                    <td>${qr.ast}</td>
                    <td>${qr.fg}</td>
                    <td>${qr.mp}</td>
                  </tr>
                `).join('')}
                <tr style="background:#F8FAFC; font-weight:800;">
                  <td>Total</td>
                  <td class="num-jersey">${g.pts}</td>
                  <td>${g.reb}</td>
                  <td>${g.ast}</td>
                  <td>${g.fgm} / ${g.fga}</td>
                  <td>${g.mp}m</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    document.getElementById('btn-bx-back').addEventListener('click', () => setView('riwayat-laga'));
    document.getElementById('btn-bx-trend').addEventListener('click', () => setView('perkembangan', { statsPlayerId: player.id, statsMode: 'range', statsShowAllRows: false }));
    document.getElementById('tab-bx-team').addEventListener('click', () => setView('box-score-team', { detailPlayerId: player.id, boxGameNo: g.gameNo, boxOpponent: g.opponent, boxDate: g.date }));
  }

  /* ------------------ VIEW 2C: BOX SCORE SEMUA PEMAIN TIM (PL02/03) ------------------ */
  function renderBoxScoreTeam() {
    const players = Store.getPlayers();
    const activePlayer = players.find(p => p.id === state.detailPlayerId) || players[0];
    const activeLogs = [...(activePlayer.gameLogs || [])].sort((a, b) => b.gameNo - a.gameNo);
    const refLog = activeLogs.find(x => x.gameNo === state.boxGameNo) || activeLogs[0];
    if (!refLog) return setView('riwayat-laga');

    const oppName = state.boxOpponent || refLog.opponent;
    const matchDate = state.boxDate || refLog.date;
    const venue = venueForLog(refLog, 0);
    const win = parseMatchWinLoss(refLog.score);

    const starterIds = ['PL-04', 'PL-07', 'PL-10', 'PL-14', 'PL-23'];
    let rows;
    if (refLog.matchId) {
      rows = players
        .map(pl => {
          const match = (pl.gameLogs || []).find(x => x.matchId === refLog.matchId);
          if (!match) return null;
          return { pl, isStarter: match.isStarter !== undefined ? Boolean(match.isStarter) : starterIds.includes(pl.id), log: match };
        })
        .filter(Boolean)
        .sort((a, b) => Number(b.isStarter) - Number(a.isStarter));
    } else {
      rows = players.slice(0, 7).map(pl => {
        const lgs = pl.gameLogs || [];
        const match = lgs.find(x => x.date === matchDate && x.opponent === oppName)
          || lgs.find(x => x.date === matchDate)
          || lgs[lgs.length - 1]
          || { pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, to: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0, fgPct: 0, mp: 0, gameNo: 1 };
        return { pl, isStarter: starterIds.includes(pl.id), log: match };
      });
    }

    const sum = rows.reduce((acc, r) => {
      const l = r.log;
      acc.mp += l.mp; acc.pts += l.pts; acc.reb += l.reb; acc.ast += l.ast;
      acc.stl += l.stl; acc.blk += l.blk; acc.to += l.to;
      acc.fgm += l.fgm; acc.fga += l.fga; acc.tpm += l.tpm; acc.tpa += l.tpa; acc.ftm += l.ftm; acc.fta += l.fta;
      return acc;
    }, { mp: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, to: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0 });
    const teamFgPct = sum.fga > 0 ? (sum.fgm / sum.fga) * 100 : 0;

    mainEl.innerHTML = `
      <div class="breadcrumb">Pelatih <span class="sep">/</span> Pemain Tim <span class="sep">/</span> ${esc(activePlayer.name)} <span class="sep">/</span> Statistik per Pertandingan <span class="sep">/</span> vs ${esc(oppName)} <span class="sep">/</span> Semua Pemain Tim</div>
      <div class="page-header">
        <div>
          <div class="page-title-row">
            <button class="back-btn" id="btn-bt-back" title="Kembali ke Statistik per Pertandingan">←</button>
            <h1 class="page-title">Box Score Laga — vs ${esc(oppName)} (${esc(Store.formatDateShort(matchDate))})</h1>
          </div>
          <p class="page-subtitle" style="margin-left:44px;">${esc(refLog.type)} &bull; ${esc(venue)} &bull; Skor Akhir: Spiritz ${esc(refLog.score)} ${esc(oppName)} (${win ? 'Menang' : 'Kalah'}) &bull; ${refLog.matchId ? `${rows.length} Pemain Berpartisipasi` : `${players.length} Pemain Terdaftar`}</p>
        </div>
        <button class="sp-btn sp-btn-orange" id="btn-bt-trend">Lihat Grafik Tren →</button>
      </div>

      <div class="pl-subtabs">
        <button class="pl-subtab" id="tab-bt-ind">Box Score: ${esc(activePlayer.name)} (#${esc(activePlayer.number)})</button>
        <button class="pl-subtab active" id="tab-bt-team">Box Score Semua Pemain Tim</button>
      </div>

      <div class="card">
        <div class="table-scroll">
          <table class="sp-table compact">
            <thead>
              <tr>
                <th>No.</th><th>Pemain</th><th>Pos</th><th>MP</th><th>PTS</th><th>REB</th><th>AST</th>
                <th>STL</th><th>BLK</th><th>TO</th><th>FG</th><th>3P</th><th>FT</th><th>FG%</th><th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map(r => `
                <tr>
                  <td class="num-jersey">#${esc(r.pl.number)}</td>
                  <td class="cell-strong">${esc(r.pl.name)}${r.isStarter ? ' *' : ''}</td>
                  <td>${esc(r.pl.position)}</td>
                  <td>${r.log.mp}m</td>
                  <td class="cell-strong">${r.log.pts}</td>
                  <td>${r.log.reb}</td>
                  <td>${r.log.ast}</td>
                  <td>${r.log.stl}</td>
                  <td>${r.log.blk}</td>
                  <td>${r.log.to}</td>
                  <td>${r.log.fgm}/${r.log.fga}</td>
                  <td>${r.log.tpm}/${r.log.tpa}</td>
                  <td>${r.log.ftm}/${r.log.fta}</td>
                  <td>${fmt1(r.log.fgPct)}%</td>
                  <td><button class="sp-btn sp-btn-outline" style="padding:5px 10px; font-size:11.5px;" data-open-pl-box="${r.pl.id}" data-pl-gameno="${r.log.gameNo}">Detail Pemain</button></td>
                </tr>
              `).join('')}
              <tr style="background:#F8FAFC; font-weight:800; border-top:2px solid var(--sp-border-strong);">
                <td>—</td><td>TOTAL TIM SPIRITZ</td><td>—</td><td>${sum.mp}m</td><td class="num-jersey">${sum.pts}</td>
                <td>${sum.reb}</td><td>${sum.ast}</td><td>${sum.stl}</td><td>${sum.blk}</td><td>${sum.to}</td>
                <td>${sum.fgm}/${sum.fga}</td><td>${sum.tpm}/${sum.tpa}</td><td>${sum.ftm}/${sum.fta}</td><td>${fmt1(teamFgPct)}%</td><td></td>
              </tr>
            </tbody>
          </table>
        </div>
        <div style="padding:10px 16px; font-size:11.5px; color:var(--sp-text-muted); border-top:1px solid #F1F5F9;">
          * Menandakan pemain Starting Five pada laga ini. Klik 'Detail Pemain' untuk membuka rincian kontribusi kuarter individu.
        </div>
      </div>
    `;

    document.getElementById('btn-bt-back').addEventListener('click', () => setView('riwayat-laga'));
    document.getElementById('btn-bt-trend').addEventListener('click', () => setView('perkembangan', { statsPlayerId: activePlayer.id, statsMode: 'range', statsShowAllRows: false }));
    document.getElementById('tab-bt-ind').addEventListener('click', () => setView('box-score-player', { detailPlayerId: activePlayer.id, boxGameNo: refLog.gameNo }));
    mainEl.querySelectorAll('[data-open-pl-box]').forEach(btn => {
      btn.addEventListener('click', () => {
        setView('box-score-player', { detailPlayerId: btn.dataset.openPlBox, boxGameNo: Number(btn.dataset.plGameno) });
      });
    });
  }

  /* ------------------ VIEW 2: PERKEMBANGAN STATISTIK (3 MODE + EMPTY STATE) ------------------ */
  function renderPerkembangan() {
    const players = Store.getPlayers();
    const player = players.find(p => p.id === state.statsPlayerId) || players[0];
    const allLogs = [...(player.gameLogs || [])].sort((a, b) => a.gameNo - b.gameNo);
    const maxGame = allLogs.length ? allLogs[allLogs.length - 1].gameNo : 1;

    let filtered = allLogs;
    let subtitleDesc = 'Pantau tren statistik individu antar pertandingan untuk mengevaluasi konsistensi performa.';
    let cardTitle = `Grafik Tren Performa Antar Pertandingan (Laga 1 s/d Laga ${maxGame})`;
    let tableTitle = `Tabel Rincian Statistik Pertandingan`;

    if (state.statsMode === 'range') {
      const from = Math.max(1, Math.min(state.statsFrom, maxGame));
      const to = Math.max(from, Math.min(state.statsTo, maxGame));
      filtered = allLogs.filter(g => g.gameNo >= from && g.gameNo <= to);
      cardTitle = `Grafik Tren Performa Antar Pertandingan (Laga ${from} s/d Laga ${to})`;
      tableTitle = `Tabel Rincian Statistik Pertandingan (Laga ${from} s/d Laga ${to})`;
    } else if (state.statsMode === 'lastN') {
      subtitleDesc = 'Pantau tren statistik individu pada 5, 10, atau 15 pertandingan terakhir yang telah dimainkan.';
      filtered = allLogs.slice(-state.statsLastN);
      const firstNo = filtered[0]?.gameNo || 1;
      const lastNo = filtered[filtered.length - 1]?.gameNo || maxGame;
      cardTitle = `Grafik Tren Performa — ${state.statsLastN} Laga Terakhir (Laga #${firstNo} s/d #${lastNo})`;
      tableTitle = `Tabel Rincian Statistik Pertandingan (${state.statsLastN} Laga Terakhir)`;
    } else if (state.statsMode === 'month') {
      subtitleDesc = 'Pantau tren statistik individu berdasarkan bulan tertentu atau preset N laga terakhir.';
      if (state.statsPreset === '3m') {
        filtered = allLogs.filter(g => ['2025-02', '2025-03', '2025-04'].includes(g.monthKey));
        cardTitle = `Grafik Tren Performa — 3 Bulan Terakhir (${filtered.length} Pertandingan)`;
        tableTitle = `Tabel Rincian Statistik Pertandingan — 3 Bulan Terakhir`;
      } else {
        const mLabel = Store.formatMonthLabel(state.statsMonth);
        filtered = allLogs.filter(g => g.monthKey === state.statsMonth);
        cardTitle = filtered.length
          ? `Grafik Tren Performa Bulan ${mLabel} (${filtered.length} Pertandingan)`
          : `Grafik Tren & Rincian Statistik Pertandingan — ${mLabel}`;
        tableTitle = `Tabel Rincian Statistik Pertandingan — ${mLabel}`;
      }
    }

    const metricMeta = {
      pts: { label: 'Point (PTS)', unit: 'PTS' },
      reb: { label: 'Rebound (REB)', unit: 'REB' },
      ast: { label: 'Assist (AST)', unit: 'AST' },
      stl: { label: 'Steal (STL)', unit: 'STL' },
      blk: { label: 'Block (BLK)', unit: 'BLK' },
      to: { label: 'Turnover (TO)', unit: 'TO' },
      fgPct: { label: 'Field Goal (FG%)', unit: '%' },
      tpPct: { label: 'Three-Point (3P%)', unit: '%' },
      ftPct: { label: 'Free Throw (FT%)', unit: '%' }
    };
    const mInfo = metricMeta[state.statsMetric] || metricMeta.pts;
    const avgVal = filtered.length
      ? filtered.reduce((a, b) => a + (Number(b[state.statsMetric]) || 0), 0) / filtered.length
      : player.ppg;

    const tableRowsDesc = [...filtered].reverse();
    const visibleRows = state.statsShowAllRows ? tableRowsDesc : tableRowsDesc.slice(0, 5);

    mainEl.innerHTML = `
      <div class="breadcrumb">Pelatih <span class="sep">/</span> Pemain Tim <span class="sep">/</span> ${esc(player.name)} <span class="sep">/</span> Perkembangan Statistik</div>
      <div class="page-header">
        <div>
          <div class="page-title-row">
            <button class="back-btn soft" id="btn-back-players">← Daftar Pemain</button>
            <h1 class="page-title">Perkembangan Statistik — ${esc(player.name)} (#${esc(player.number)})</h1>
          </div>
          <p class="page-subtitle" style="margin-left:120px;">${esc(subtitleDesc)}</p>
        </div>
        <button class="sp-btn sp-btn-soft" id="btn-switch-player">Ganti Pemain</button>
      </div>

      <div class="mode-bar">
        <div class="mode-row">
          <span class="mode-label">Mode Filter:</span>
          <button class="mode-pill ${state.statsMode === 'range' ? 'active' : ''}" data-mode="range">Rentang Laga (Ke-X s/d Y)</button>
          <button class="mode-pill ${state.statsMode === 'lastN' ? 'active' : ''}" data-mode="lastN">N Laga Terakhir (5 / 10 / 15)</button>
          <button class="mode-pill ${state.statsMode === 'month' ? 'active' : ''}" data-mode="month">Rentang Bulan / Periode</button>
        </div>

        <div class="mode-row">
          ${state.statsMode === 'range' ? `
            <span class="mode-label">Dari Laga ke:</span>
            <select class="filter-select sm" id="f-from">
              ${allLogs.map(g => `<option value="${g.gameNo}" ${g.gameNo === state.statsFrom ? 'selected' : ''}>Laga ${g.gameNo}</option>`).join('')}
            </select>
            <span class="mode-label">Sampai Laga ke:</span>
            <select class="filter-select sm" id="f-to">
              ${allLogs.map(g => `<option value="${g.gameNo}" ${g.gameNo === state.statsTo ? 'selected' : ''}>Laga ${g.gameNo}</option>`).join('')}
            </select>
            <button class="sp-btn sp-btn-navy" id="btn-apply-filter">Terapkan Filter</button>
          ` : ''}

          ${state.statsMode === 'lastN' ? `
            <span class="mode-label">Jumlah Laga Terakhir:</span>
            <select class="filter-select sm" id="f-lastn">
              ${[5, 10, 15].map(n => `<option value="${n}" ${n === state.statsLastN ? 'selected' : ''}>${n} Laga Terakhir</option>`).join('')}
            </select>
            <span class="cell-muted" style="font-size:12px;">(Opsi kelipatan: 5 / 10 / 15 laga terakhir)</span>
            <button class="sp-btn sp-btn-navy" id="btn-apply-filter">Terapkan Filter</button>
          ` : ''}

          ${state.statsMode === 'month' ? `
            <span class="mode-label">Pilih Bulan:</span>
            <select class="filter-select sm" id="f-month">
              <option value="2025-01" ${state.statsMonth === '2025-01' ? 'selected' : ''}>Januari 2025</option>
              <option value="2025-02" ${state.statsMonth === '2025-02' ? 'selected' : ''}>Februari 2025</option>
              <option value="2025-03" ${state.statsMonth === '2025-03' ? 'selected' : ''}>Maret 2025</option>
              <option value="2025-04" ${state.statsMonth === '2025-04' ? 'selected' : ''}>April 2025</option>
            </select>
            <span class="mode-label">atau Preset Periode / N Laga:</span>
            <select class="filter-select sm" id="f-preset">
              <option value="" ${state.statsPreset === '' ? 'selected' : ''}>Pilih Preset</option>
              <option value="3m" ${state.statsPreset === '3m' ? 'selected' : ''}>3 Bulan Terakhir</option>
            </select>
            <button class="sp-btn sp-btn-navy" id="btn-apply-filter">Terapkan Filter</button>
            <button class="sp-btn sp-btn-outline" id="btn-reset-range">${filtered.length ? 'Kembali ke Rentang Laga' : 'Reset Filter'}</button>
          ` : ''}
        </div>
      </div>

      <div class="card" style="margin-bottom:16px;">
        <div class="card-head-dark">
          <span>${esc(cardTitle)}</span>
          <div class="meta-right">
            <span>Rata-rata: <strong style="color:#93C5FD;">${filtered.length ? fmt1(avgVal) + ' ' + mInfo.unit : '—'}</strong></span>
            <label style="display:flex; align-items:center; gap:6px;">
              <span>Metrik:</span>
              <select id="f-metric">
                ${Object.entries(metricMeta).map(([k, v]) => `<option value="${k}" ${state.statsMetric === k ? 'selected' : ''}>${v.label}</option>`).join('')}
              </select>
            </label>
          </div>
        </div>

        ${filtered.length ? `
          <div class="chart-body">
            ${renderLineChartSVG(filtered, state.statsMetric)}
          </div>
        ` : `
          <div class="empty-state">
            <div class="empty-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3v18h18"/><path d="M7 14h3m3 0h4"/></svg>
            </div>
            <h3 class="empty-title">Belum ada data pertandingan pada ${esc(Store.formatMonthLabel(state.statsMonth))}</h3>
            <p class="empty-desc">Tidak ditemukan catatan statistik untuk filter periode yang dipilih. Silakan ubah bulan atau rentang laga pada filter di atas untuk menampilkan grafik tren dan rincian pertandingan.</p>
            <button class="sp-btn sp-btn-navy" id="btn-reset-all-games">Reset ke Semua Laga</button>
          </div>
        `}
      </div>

      ${filtered.length ? `
        <div class="card">
          <div class="gallery-head">
            <strong style="font-size:13.5px; color:var(--sp-navy);">${esc(tableTitle)}</strong>
            ${tableRowsDesc.length > 5 ? `<button class="sp-btn sp-btn-soft" style="padding:6px 12px; font-size:12px;" id="btn-toggle-logs">${state.statsShowAllRows ? 'Ringkas (5 Laga)' : 'Lihat Semua Laga'}</button>` : ''}
          </div>
          <div class="table-scroll">
            <table class="sp-table compact">
              <thead>
                <tr>
                  <th>Laga</th><th>Tanggal</th><th>Lawan</th><th>Jenis</th><th>Skor</th>
                  <th>PTS</th><th>REB</th><th>AST</th><th>STL</th><th>BLK</th><th>TO</th>
                  <th>FG%</th><th>3P%</th><th>FT%</th><th>MP</th>
                </tr>
              </thead>
              <tbody>
                ${visibleRows.map(g => `
                  <tr>
                    <td class="num-jersey">#${String(g.gameNo).padStart(2, '0')}</td>
                    <td>${esc(Store.formatDateShort(g.date))}</td>
                    <td>${esc(g.opponent)}</td>
                    <td>${esc(g.type)}</td>
                    <td>${esc(g.score)}</td>
                    <td class="cell-strong">${g.pts}</td>
                    <td>${g.reb}</td>
                    <td>${g.ast}</td>
                    <td>${g.stl}</td>
                    <td>${g.blk}</td>
                    <td>${g.to}</td>
                    <td>${fmt1(g.fgPct)}%</td>
                    <td>${fmt1(g.tpPct)}%</td>
                    <td>${fmt1(g.ftPct)}%</td>
                    <td>${g.mp}m</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : ''}
    `;

    document.getElementById('btn-back-players').addEventListener('click', () => setView('pemain-tim'));
    document.getElementById('btn-switch-player').addEventListener('click', () => {
      openModal(`
        <div class="modal-header">
          <h3 class="modal-title">Pilih Pemain Tim</h3>
          <button class="modal-close" data-close-modal>×</button>
        </div>
        <div class="modal-body" style="max-height:360px; overflow-y:auto; display:grid; gap:8px;">
          ${players.map(p => `
            <button class="radio-card ${p.id === player.id ? 'selected' : ''}" data-pick-player="${p.id}" style="width:100%; text-align:left;">
              <div>
                <div class="radio-card-title">#${esc(p.number)} ${esc(p.name)}</div>
                <div class="radio-card-meta">${esc(p.positionLabel)} • ${p.gamesPlayed} Laga • PPG ${fmt1(p.ppg)}</div>
              </div>
              <span class="sp-pill sp-pill-blue">Pilih</span>
            </button>
          `).join('')}
        </div>
      `);
      modalDialog.querySelectorAll('[data-pick-player]').forEach(btn => {
        btn.addEventListener('click', () => {
          closeModal();
          setView('perkembangan', { statsPlayerId: btn.dataset.pickPlayer, statsShowAllRows: false });
        });
      });
    });

    mainEl.querySelectorAll('[data-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.statsMode = btn.dataset.mode;
        state.statsShowAllRows = false;
        renderPerkembangan();
      });
    });

    document.getElementById('f-metric').addEventListener('change', e => {
      state.statsMetric = e.target.value;
      renderPerkembangan();
    });

    const applyBtn = document.getElementById('btn-apply-filter');
    if (applyBtn) {
      applyBtn.addEventListener('click', () => {
        if (state.statsMode === 'range') {
          let f = Number(document.getElementById('f-from').value);
          let t = Number(document.getElementById('f-to').value);
          if (f > t) {
            const tmp = f; f = t; t = tmp;
            Store.showToast(`Rentang laga disesuaikan menjadi Laga ${f} s/d Laga ${t}.`);
          }
          state.statsFrom = f;
          state.statsTo = t;
        } else if (state.statsMode === 'lastN') {
          state.statsLastN = Number(document.getElementById('f-lastn').value);
        } else if (state.statsMode === 'month') {
          state.statsMonth = document.getElementById('f-month').value;
          state.statsPreset = document.getElementById('f-preset').value;
        }
        renderPerkembangan();
      });
    }

    document.getElementById('btn-reset-range')?.addEventListener('click', () => {
      state.statsMode = 'range';
      state.statsPreset = '';
      renderPerkembangan();
    });
    document.getElementById('btn-reset-all-games')?.addEventListener('click', () => {
      state.statsMode = 'range';
      state.statsFrom = 1;
      state.statsTo = maxGame;
      renderPerkembangan();
    });
    document.getElementById('btn-toggle-logs')?.addEventListener('click', () => {
      state.statsShowAllRows = !state.statsShowAllRows;
      renderPerkembangan();
    });
  }

  /* ------------------ VIEW 3A: KOMPARASI TIM (PILIH 2-3 PEMAIN) ------------------ */
  function renderKomparasiTim() {
    const allPlayers = Store.getPlayers();
    let list = [...allPlayers];
    const q = state.ktSearch.trim().toLowerCase();
    if (q) list = list.filter(p => p.name.toLowerCase().includes(q) || p.number.includes(q));
    if (state.ktPos !== 'ALL') list = list.filter(p => p.position === state.ktPos);

    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / state.ktPerPage));
    if (state.ktPage > totalPages) state.ktPage = totalPages;
    const pageItems = list.slice((state.ktPage - 1) * state.ktPerPage, state.ktPage * state.ktPerPage);

    const selectedPlayers = state.ktSelected.map(id => allPlayers.find(p => p.id === id)).filter(Boolean);

    mainEl.innerHTML = `
      <div class="breadcrumb">Pelatih <span class="sep">/</span> Komparasi Tim</div>
      <div class="page-header">
        <div>
          <h1 class="page-title">Komparasi Antar Pemain Tim</h1>
          <p class="page-subtitle">Pilih minimal 2 dan maksimal 3 pemain internal (Pemain di Tim Saya) untuk dibandingkan secara langsung.</p>
        </div>
        <button class="sp-btn sp-btn-orange" id="btn-show-matrix" ${selectedPlayers.length < 2 ? 'disabled' : ''}>
          Tampilkan Perbandingan (${selectedPlayers.length}/3)
        </button>
      </div>

      <div class="toolbar">
        <input class="search-input" id="kt-search" placeholder="Cari nama pemain di tim..." value="${esc(state.ktSearch)}" />
        <select class="filter-select" id="kt-pos">
          <option value="ALL" ${state.ktPos === 'ALL' ? 'selected' : ''}>Posisi: Semua</option>
          ${['PG', 'SG', 'SF', 'PF', 'C'].map(p => `<option value="${p}" ${state.ktPos === p ? 'selected' : ''}>Posisi: ${p}</option>`).join('')}
        </select>
        <select class="filter-select" id="kt-perpage">
          ${[5, 10, 15].map(n => `<option value="${n}" ${state.ktPerPage === n ? 'selected' : ''}>Tampilkan: ${n} baris</option>`).join('')}
        </select>
      </div>

      <div class="selected-bar">
        <div class="selected-chips">
          <span>Pemain Terpilih:</span>
          ${selectedPlayers.length ? selectedPlayers.map(p => `
            <span class="chip">${esc(p.name)} (#${esc(p.number)}) <button data-remove-kt="${p.id}" title="Hapus">×</button></span>
          `).join('') : '<span class="cell-muted" style="font-weight:500;">Belum ada pemain dipilih (pilih 2–3 pemain)</span>'}
        </div>
        <div style="display:flex; align-items:center; gap:10px;">
          <span class="sp-pill ${selectedPlayers.length === 3 ? 'sp-pill-blue' : 'sp-pill-gray'}">
            Terpilih: ${selectedPlayers.length} / 3 ${selectedPlayers.length === 3 ? 'Maksimal' : ''}
          </span>
          <button class="link-btn" id="btn-kt-reset">Reset Pilihan</button>
        </div>
      </div>

      <div class="card">
        <div class="table-scroll">
          <table class="sp-table">
            <thead>
              <tr>
                <th>Pilih</th><th>No</th><th>Nama Pemain</th><th>Posisi</th>
                <th>Tinggi / WS</th><th>PPG</th><th>RPG</th><th>APG</th><th>FG%</th>
              </tr>
            </thead>
            <tbody>
              ${pageItems.map(p => {
                const checked = state.ktSelected.includes(p.id);
                return `
                  <tr class="${checked ? 'row-selected' : ''}">
                    <td><input type="checkbox" class="table-check" data-toggle-kt="${p.id}" ${checked ? 'checked' : ''} /></td>
                    <td class="num-jersey">#${esc(p.number)}</td>
                    <td class="cell-strong">${esc(p.name)}</td>
                    <td class="cell-muted">${esc(p.positionLabel)}</td>
                    <td>${p.heightCm} cm / ${p.wingspanCm} cm</td>
                    <td class="cell-strong">${fmt1(p.ppg)}</td>
                    <td>${fmt1(p.rpg)}</td>
                    <td>${fmt1(p.apg)}</td>
                    <td>${fmt1(p.fgPct)}%</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
      ${renderPagination(state.ktPage, total, state.ktPerPage, 'pemain skuad', { textButtons: true, showPageInfo: true })}
    `;

    document.getElementById('btn-show-matrix').addEventListener('click', () => setView('komparasi-matriks'));
    document.getElementById('kt-search').addEventListener('input', e => {
      state.ktSearch = e.target.value;
      state.ktPage = 1;
      renderKomparasiTim();
      const input = document.getElementById('kt-search');
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    });
    document.getElementById('kt-pos').addEventListener('change', e => { state.ktPos = e.target.value; state.ktPage = 1; renderKomparasiTim(); });
    document.getElementById('kt-perpage').addEventListener('change', e => { state.ktPerPage = Number(e.target.value); state.ktPage = 1; renderKomparasiTim(); });
    document.getElementById('btn-kt-reset').addEventListener('click', () => { state.ktSelected = []; renderKomparasiTim(); });
    mainEl.querySelectorAll('[data-remove-kt]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.ktSelected = state.ktSelected.filter(id => id !== btn.dataset.removeKt);
        renderKomparasiTim();
      });
    });
    mainEl.querySelectorAll('[data-toggle-kt]').forEach(chk => {
      chk.addEventListener('change', () => {
        const id = chk.dataset.toggleKt;
        if (chk.checked) {
          if (state.ktSelected.length >= 3) {
            chk.checked = false;
            Store.showToast('Maksimal 3 pemain internal dapat dibandingkan sekaligus.');
            return;
          }
          state.ktSelected.push(id);
        } else {
          state.ktSelected = state.ktSelected.filter(x => x !== id);
        }
        renderKomparasiTim();
      });
    });
    mainEl.querySelectorAll('[data-page]').forEach(btn => {
      btn.addEventListener('click', () => { state.ktPage = Number(btn.dataset.page); renderKomparasiTim(); });
    });
  }

  /* ------------------ VIEW 3B: MATRIKS KOMPARASI PEMAIN TIM ------------------ */
  function renderKomparasiMatriks() {
    const allPlayers = Store.getPlayers();
    const selected = state.ktSelected.map(id => allPlayers.find(p => p.id === id)).filter(Boolean);
    if (selected.length < 2) {
      return setView('komparasi-tim');
    }

    const colSpan = selected.length + 1;
    mainEl.innerHTML = `
      <div class="breadcrumb">Pelatih <span class="sep">/</span> Komparasi Tim <span class="sep">/</span> Matriks Perbandingan</div>
      <div class="page-header">
        <div>
          <div class="page-title-row">
            <button class="back-btn" id="btn-back-kt" title="Kembali pilih pemain">←</button>
            <h1 class="page-title">Matriks Komparasi Pemain Tim (${selected.length} Atlet)</h1>
          </div>
          <p class="page-subtitle" style="margin-left:44px;">Perbandingan berdampingan seluruh statistik rata-rata dan atribut fisik pemain internal.</p>
        </div>
        <button class="sp-btn sp-btn-orange" id="btn-go-pvc">Bandingkan Tim vs Calon</button>
      </div>

      <div class="card">
        <div class="table-scroll">
          <table class="sp-table">
            <thead>
              <tr>
                <th>METRIK &amp; ATRIBUT RESMI</th>
                ${selected.map(p => `<th>${esc(p.name)} (#${esc(p.number)} • ${esc(p.position)})</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              <tr class="cat-row"><td colspan="${colSpan}">KATEGORI: RATA-RATA UTAMA (PER GAME)</td></tr>
              <tr>
                <td class="cell-strong">PPG / RPG / APG</td>
                ${selected.map(p => `<td>${fmt1(p.ppg)} / ${fmt1(p.rpg)} / ${fmt1(p.apg)}</td>`).join('')}
              </tr>
              <tr>
                <td class="cell-strong">BPG / SPG / TPG</td>
                ${selected.map(p => `<td>${fmt1(p.bpg)} / ${fmt1(p.spg)} / ${fmt1(p.tpg)}</td>`).join('')}
              </tr>

              <tr class="cat-row"><td colspan="${colSpan}">KATEGORI: TEMBAKAN &amp; AKURASI</td></tr>
              <tr>
                <td class="cell-strong">FG / FGA (FG%)</td>
                ${selected.map(p => `<td>${fmt1(p.fgMade)} / ${fmt1(p.fgAtt)} (${fmt1(p.fgPct)}%)</td>`).join('')}
              </tr>
              <tr>
                <td class="cell-strong">3P / 3PA (3P%)</td>
                ${selected.map(p => `<td>${fmt1(p.tpMade)} / ${fmt1(p.tpAtt)} (${fmt1(p.tpPct)}%)</td>`).join('')}
              </tr>
              <tr>
                <td class="cell-strong">FT / FTA (FT%)</td>
                ${selected.map(p => `<td>${fmt1(p.ftMade)} / ${fmt1(p.ftAtt)} (${fmt1(p.ftPct)}%)</td>`).join('')}
              </tr>

              <tr class="cat-row"><td colspan="${colSpan}">KATEGORI: ATRIBUT FISIK &amp; ATLETIK</td></tr>
              <tr>
                <td class="cell-strong">Tinggi / Berat Badan</td>
                ${selected.map(p => `<td>${p.heightCm} cm / ${p.weightKg} kg</td>`).join('')}
              </tr>
              <tr>
                <td class="cell-strong">Wing Span</td>
                ${selected.map(p => `<td>${p.wingspanCm} cm</td>`).join('')}
              </tr>
              <tr>
                <td class="cell-strong">Kecepatan Lari / Loncatan</td>
                ${selected.map(p => `<td>${fmt1(p.sprintSec)} dtk / ${p.verticalCm} cm</td>`).join('')}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('btn-back-kt').addEventListener('click', () => setView('komparasi-tim'));
    document.getElementById('btn-go-pvc').addEventListener('click', () => setView('pvc-select'));
  }

  /* ------------------ VIEW 4A: PEMAIN VS CALON (PILIH SUBJEK) ------------------ */
  function renderPvCSelect() {
    let players = [...Store.getPlayers()];
    if (state.pvcPlayerSearch.trim()) {
      const q = state.pvcPlayerSearch.toLowerCase();
      players = players.filter(p => p.name.toLowerCase().includes(q) || p.number.includes(q));
    }
    if (state.pvcPlayerPos !== 'ALL') players = players.filter(p => p.position === state.pvcPlayerPos);

    let prospects = [...Store.getCompletedReports()];
    if (state.pvcProspectSearch.trim()) {
      const q = state.pvcProspectSearch.toLowerCase();
      prospects = prospects.filter(p => p.name.toLowerCase().includes(q) || p.lastTeam.toLowerCase().includes(q));
    }
    if (state.pvcProspectGrade !== 'ALL') prospects = prospects.filter(p => p.grade === state.pvcProspectGrade);

    const chosenPlayer = Store.getPlayerById(state.pvcPlayerId);
    const chosenProspect = Store.getProspectById(state.pvcProspectId);

    mainEl.innerHTML = `
      <div class="breadcrumb">Pelatih <span class="sep">/</span> Pemain vs Calon <span class="sep">/</span> Pilih Subjek</div>
      <div class="page-header">
        <div>
          <h1 class="page-title">Komparasi Bakat: Pilih Pemain Tim &amp; Calon</h1>
          <p class="page-subtitle">Pilih 1 Pemain Tim sebagai tolok ukur (benchmark) dan 1 Calon Pemain hasil pantauan Scout.</p>
        </div>
        <button class="sp-btn sp-btn-orange" id="btn-pvc-go" ${!(chosenPlayer && chosenProspect && chosenProspect.stats) ? 'disabled' : ''}>Bandingkan Sekarang</button>
      </div>

      <div class="two-col">
        <!-- Column 1: Team Players -->
        <div class="card">
          <div class="card-head-dark">1. PILIH PEMAIN TIM (SKUAD INTERNAL)</div>
          <div class="card-padded">
            <div class="toolbar" style="margin-bottom:12px;">
              <input class="search-input" style="min-width:140px;" id="pvc-ps" placeholder="Cari nama pemain tim..." value="${esc(state.pvcPlayerSearch)}" />
              <select class="filter-select sm" id="pvc-ppos">
                <option value="ALL" ${state.pvcPlayerPos === 'ALL' ? 'selected' : ''}>Posisi: Semua</option>
                ${['PG', 'SG', 'SF', 'PF', 'C'].map(p => `<option value="${p}" ${state.pvcPlayerPos === p ? 'selected' : ''}>${p}</option>`).join('')}
              </select>
            </div>
            <div class="selector-list">
              ${players.map(p => `
                <label class="radio-card ${p.id === state.pvcPlayerId ? 'selected' : ''}">
                  <div class="radio-card-left">
                    <input type="radio" name="pvc-player" value="${p.id}" ${p.id === state.pvcPlayerId ? 'checked' : ''} />
                    <div>
                      <div class="radio-card-title">${esc(p.name)} (#${esc(p.number)})</div>
                      <div class="radio-card-meta">${esc(p.positionLabel.split(' (')[0])} • PPG ${fmt1(p.ppg)} • ${p.heightCm} cm</div>
                    </div>
                  </div>
                </label>
              `).join('')}
            </div>
          </div>
        </div>

        <!-- Column 2: Prospects -->
        <div class="card">
          <div class="card-head-dark">2. PILIH CALON PEMAIN (HASIL PEMANTAUAN SCOUT)</div>
          <div class="card-padded">
            <div class="toolbar" style="margin-bottom:12px;">
              <input class="search-input" style="min-width:140px;" id="pvc-cs" placeholder="Cari nama calon..." value="${esc(state.pvcProspectSearch)}" />
              <select class="filter-select sm" id="pvc-cgrade">
                <option value="ALL" ${state.pvcProspectGrade === 'ALL' ? 'selected' : ''}>Grade: Semua</option>
                ${['A', 'B', 'C', 'D', 'E'].map(g => `<option value="${g}" ${state.pvcProspectGrade === g ? 'selected' : ''}>Grade ${g}</option>`).join('')}
              </select>
            </div>
            <div class="selector-list">
              ${prospects.map(c => `
                <label class="radio-card ${c.id === state.pvcProspectId ? 'selected' : ''}">
                  <div class="radio-card-left">
                    <input type="radio" name="pvc-prospect" value="${c.id}" ${c.id === state.pvcProspectId ? 'checked' : ''} />
                    <div>
                      <div class="radio-card-title">${esc(c.name)}</div>
                      <div class="radio-card-meta">${esc(c.lastTeam)} • ${esc(c.position)} • PPG ${fmt1(c.stats?.ppg)} • ${c.heightCm} cm</div>
                    </div>
                  </div>
                  ${gradePill(c.grade)}
                </label>
              `).join('')}
            </div>
          </div>
        </div>
      </div>

      <div class="pair-bar">
        <div>
          <span style="color:var(--sp-blue); font-weight:700;">Pasangan Terpilih:</span>
          <strong>${chosenPlayer ? `${esc(chosenPlayer.name)} (Pemain Tim)` : 'Belum dipilih'}</strong>
          <span style="margin:0 6px; color:var(--sp-text-muted);">vs</span>
          <strong>${chosenProspect ? `${esc(chosenProspect.name)} (Calon Pemain${chosenProspect.grade ? ` • Grade ${chosenProspect.grade}` : ''})` : 'Belum dipilih'}</strong>
        </div>
        <button class="link-btn" id="btn-pvc-reset">Reset Pilihan</button>
      </div>
    `;

    document.getElementById('btn-pvc-go').addEventListener('click', () => setView('pvc-result'));
    document.getElementById('btn-pvc-reset').addEventListener('click', () => {
      state.pvcPlayerId = null;
      state.pvcProspectId = null;
      renderPvCSelect();
    });
    document.getElementById('pvc-ps').addEventListener('input', e => {
      state.pvcPlayerSearch = e.target.value; renderPvCSelect();
      const el = document.getElementById('pvc-ps'); el.focus(); el.setSelectionRange(el.value.length, el.value.length);
    });
    document.getElementById('pvc-ppos').addEventListener('change', e => { state.pvcPlayerPos = e.target.value; renderPvCSelect(); });
    document.getElementById('pvc-cs').addEventListener('input', e => {
      state.pvcProspectSearch = e.target.value; renderPvCSelect();
      const el = document.getElementById('pvc-cs'); el.focus(); el.setSelectionRange(el.value.length, el.value.length);
    });
    document.getElementById('pvc-cgrade').addEventListener('change', e => { state.pvcProspectGrade = e.target.value; renderPvCSelect(); });

    mainEl.querySelectorAll('input[name="pvc-player"]').forEach(r => {
      r.addEventListener('change', () => { state.pvcPlayerId = r.value; renderPvCSelect(); });
    });
    mainEl.querySelectorAll('input[name="pvc-prospect"]').forEach(r => {
      r.addEventListener('change', () => { state.pvcProspectId = r.value; renderPvCSelect(); });
    });
  }

  /* ------------------ VIEW 4B: PEMAIN VS CALON (HASIL HEAD-TO-HEAD) ------------------ */
  function renderPvCResult() {
    const p = Store.getPlayerById(state.pvcPlayerId) || Store.getPlayers()[1];
    const c = Store.getProspectById(state.pvcProspectId) || Store.getCompletedReports()[0];
    if (!p || !c || !c.stats) return setView('pvc-select');
    const cs = c.stats;

    const rows = [
      { label: 'Point Per Game (PPG)', a: p.ppg, b: cs.ppg, unit: '', lowerBetter: false, fa: fmt1(p.ppg), fb: fmt1(cs.ppg) },
      { label: 'Rebound Per Game (RPG)', a: p.rpg, b: cs.rpg, unit: '', lowerBetter: false, fa: fmt1(p.rpg), fb: fmt1(cs.rpg) },
      { label: 'Assist Per Game (APG)', a: p.apg, b: cs.apg, unit: '', lowerBetter: false, fa: fmt1(p.apg), fb: fmt1(cs.apg) },
      { label: 'Block Per Game (BPG)', a: p.bpg, b: cs.bpg, unit: '', lowerBetter: false, fa: fmt1(p.bpg), fb: fmt1(cs.bpg) },
      { label: 'Steal Per Game (SPG)', a: p.spg, b: cs.spg, unit: '', lowerBetter: false, fa: fmt1(p.spg), fb: fmt1(cs.spg) },
      { label: 'Turnover Per Game (TPG)', a: p.tpg, b: cs.tpg, unit: '', lowerBetter: true, fa: fmt1(p.tpg), fb: fmt1(cs.tpg) },
      { label: 'Field Goal (FG%)', a: p.fgPct, b: cs.fgPct, unit: '%', lowerBetter: false, fa: `${fmt1(p.fgPct)}% (${fmt1(p.fgMade)} / ${fmt1(p.fgAtt)})`, fb: `${fmt1(cs.fgPct)}% (${fmt1(cs.fgMade)} / ${fmt1(cs.fgAtt)})` },
      { label: 'Three-Point (3P%)', a: p.tpPct, b: cs.tpPct, unit: '%', lowerBetter: false, fa: `${fmt1(p.tpPct)}% (${fmt1(p.tpMade)} / ${fmt1(p.tpAtt)})`, fb: `${fmt1(cs.tpPct)}% (${fmt1(cs.tpMade)} / ${fmt1(cs.tpAtt)})` },
      { label: 'Free Throw (FT%)', a: p.ftPct, b: cs.ftPct, unit: '%', lowerBetter: false, fa: `${fmt1(p.ftPct)}% (${fmt1(p.ftMade)} / ${fmt1(p.ftAtt)})`, fb: `${fmt1(cs.ftPct)}% (${fmt1(cs.ftMade)} / ${fmt1(cs.ftAtt)})` },
      { label: 'Tinggi Badan', a: p.heightCm, b: c.heightCm, unit: ' cm', lowerBetter: false, fa: `${p.heightCm} cm`, fb: `${c.heightCm} cm`, int: true },
      { label: 'Berat Badan', a: p.weightKg, b: c.weightKg, unit: ' kg', lowerBetter: false, fa: `${p.weightKg} kg`, fb: `${c.weightKg} kg`, int: true },
      { label: 'Wing Span', a: p.wingspanCm, b: c.wingspanCm, unit: ' cm', lowerBetter: false, fa: `${p.wingspanCm} cm`, fb: `${c.wingspanCm} cm`, int: true },
      { label: 'Kecepatan Lari (Sprint)', a: p.sprintSec, b: c.sprintSec, unit: ' dtk', lowerBetter: true, fa: `${fmt1(p.sprintSec)} dtk`, fb: `${fmt1(c.sprintSec)} dtk` },
      { label: 'Tinggi Loncatan (Vertical)', a: p.verticalCm, b: c.verticalCm, unit: ' cm', lowerBetter: false, fa: `${p.verticalCm} cm`, fb: `${c.verticalCm} cm`, int: true }
    ];

    mainEl.innerHTML = `
      <div class="breadcrumb">Pelatih <span class="sep">/</span> Pemain vs Calon <span class="sep">/</span> ${esc(p.name)} vs ${esc(c.name)}</div>
      <div class="page-header">
        <div>
          <div class="page-title-row">
            <button class="back-btn soft" id="btn-back-pvc">← Pilih Subjek</button>
            <h1 class="page-title">Komparasi Bakat: Pemain Tim vs Calon Pemain</h1>
          </div>
          <p class="page-subtitle" style="margin-left:120px;">Evaluasi head-to-head statistik dan fisik antara pemain skuad internal dan calon rekrutan.</p>
        </div>
        <button class="sp-btn sp-btn-orange" id="btn-trial-pvc">${c.followUpStatus === 'Dipanggil Trial' ? '✓ Sudah Dipanggil Trial' : 'Panggil Trial Calon'}</button>
      </div>

      <div class="subject-grid">
        <div class="subject-card">
          <div>
            <div class="subject-kicker">SUBJEK 1 — PEMAIN TIM (BENCHMARK)</div>
            <div class="subject-name">${esc(p.name)} (#${esc(p.number)})</div>
            <div class="subject-sub">Tim Basket Spiritz • ${esc(p.positionLabel)}</div>
          </div>
          <button class="sp-btn sp-btn-soft" style="padding:7px 12px; font-size:12px;" data-reselect>Ganti Pemain Tim</button>
        </div>

        <div class="subject-card accent">
          <div>
            <div class="subject-kicker">SUBJEK 2 — CALON PEMAIN (GRADE ${esc(c.grade)})</div>
            <div class="subject-name">${esc(c.name)} (Calon)</div>
            <div class="subject-sub">${esc(c.lastTeam)} • ${esc(c.positionLabel)}</div>
          </div>
          <button class="sp-btn sp-btn-outline" style="padding:7px 12px; font-size:12px;" data-reselect>Ganti Calon</button>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px;">
        <div class="table-scroll">
          <table class="sp-table compact">
            <thead>
              <tr>
                <th>ATRIBUT &amp; METRIK RESMI</th>
                <th>${esc(p.name)} (#${esc(p.number)})</th>
                <th>${esc(c.name)} (Calon)</th>
                <th>Selisih (Gap)</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map(r => {
                const diff = r.b - r.a;
                const formattedDiff = r.int ? Math.round(diff) : diff.toFixed(1);
                const sign = diff > 0 ? '+' : '';
                const bWins = r.lowerBetter ? diff < 0 : diff > 0;
                const gapCls = diff === 0 ? 'gap-eq' : (diff > 0 ? 'gap-pos' : 'gap-neg');
                return `
                  <tr>
                    <td class="cell-strong">${esc(r.label)}</td>
                    <td class="${!bWins && diff !== 0 ? 'cell-strong' : 'cell-muted'}">${esc(r.fa)}</td>
                    <td class="${bWins ? 'cell-strong' : ''}">${esc(r.fb)}</td>
                    <td class="${gapCls}">${sign}${formattedDiff}${r.unit}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <button class="sp-btn sp-btn-soft" id="btn-open-scout-report">Buka Detail Laporan Scout</button>
    `;

    document.getElementById('btn-back-pvc').addEventListener('click', () => setView('pvc-select'));
    mainEl.querySelectorAll('[data-reselect]').forEach(btn => btn.addEventListener('click', () => setView('pvc-select')));
    document.getElementById('btn-open-scout-report').addEventListener('click', () => {
      setView('laporan-detail', { detailProspectId: c.id, detailNoteExpanded: false, detailLogPage: 1, detailMediaFilter: 'all' });
    });
    document.getElementById('btn-trial-pvc').addEventListener('click', () => openTrialModal(c));
  }

  /* ------------------ MODAL: KEPUTUSAN TRIAL ------------------ */
  function openTrialModal(prospect) {
    const options = ['Dipanggil Trial', 'Pemantauan Lanjutan', 'Menunggu Keputusan', 'Tidak Dilanjutkan'];
    openModal(`
      <div class="modal-header">
        <h3 class="modal-title">Keputusan Tindak Lanjut — ${esc(prospect.name)}</h3>
        <button class="modal-close" data-close-modal>×</button>
      </div>
      <div class="modal-body" style="display:grid; gap:10px;">
        <p style="margin:0 0 4px; font-size:13px; color:var(--sp-text-muted);">
          Pilih keputusan tindak lanjut berdasarkan hasil evaluasi Scout (<strong>Grade ${esc(prospect.grade)}</strong>). Status ini langsung tersimpan di <code>localStorage</code>.
        </p>
        ${options.map(opt => `
          <label class="radio-card ${prospect.followUpStatus === opt ? 'selected' : ''}">
            <div class="radio-card-left">
              <input type="radio" name="trial-status" value="${esc(opt)}" ${prospect.followUpStatus === opt ? 'checked' : ''} />
              <div class="radio-card-title">${esc(opt)}</div>
            </div>
            ${followUpPill(opt)}
          </label>
        `).join('')}
      </div>
      <div class="modal-footer">
        <button class="sp-btn sp-btn-outline" data-close-modal>Batal</button>
        <button class="sp-btn sp-btn-orange" id="btn-save-trial">Simpan Keputusan</button>
      </div>
    `);
    document.getElementById('btn-save-trial').addEventListener('click', () => {
      const picked = modalDialog.querySelector('input[name="trial-status"]:checked')?.value || 'Dipanggil Trial';
      Store.updateFollowUpStatus(prospect.id, picked);
      Store.showToast(`${prospect.name} ditandai sebagai "${picked}".`);
      closeModal();
      render();
    });
  }

  /* ------------------ VIEW 5A: DAFTAR LAPORAN SCOUT ------------------ */
  function renderLaporanScout() {
    let list = [...Store.getCompletedReports()];
    const q = state.lsSearch.trim().toLowerCase();
    if (q) list = list.filter(c => c.name.toLowerCase().includes(q) || c.lastTeam.toLowerCase().includes(q) || c.assignedScoutName.toLowerCase().includes(q));
    if (state.lsPos !== 'ALL') list = list.filter(c => c.position === state.lsPos);
    if (state.lsGrade !== 'ALL') list = list.filter(c => c.grade === state.lsGrade);

    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / state.lsPerPage));
    if (state.lsPage > totalPages) state.lsPage = totalPages;
    const pageItems = list.slice((state.lsPage - 1) * state.lsPerPage, state.lsPage * state.lsPerPage);

    mainEl.innerHTML = `
      <div class="breadcrumb">Pelatih <span class="sep">/</span> Daftar Laporan Scout</div>
      <div class="page-header">
        <div>
          <h1 class="page-title">Daftar Laporan Scout</h1>
          <p class="page-subtitle">Daftar evaluasi lengkap calon pemain yang telah dikirim oleh tim Scout.</p>
        </div>
        <button class="sp-btn sp-btn-orange" id="btn-ls-assign">+ Tugaskan Scout Baru</button>
      </div>

      <div class="toolbar">
        <input class="search-input" id="ls-search" placeholder="Cari nama calon atau tim asal..." value="${esc(state.lsSearch)}" />
        <select class="filter-select" id="ls-pos">
          <option value="ALL" ${state.lsPos === 'ALL' ? 'selected' : ''}>Posisi: Semua</option>
          ${['PG', 'SG', 'SF', 'PF', 'C'].map(p => `<option value="${p}" ${state.lsPos === p ? 'selected' : ''}>Posisi: ${p}</option>`).join('')}
        </select>
        <select class="filter-select" id="ls-grade">
          <option value="ALL" ${state.lsGrade === 'ALL' ? 'selected' : ''}>Rekomendasi: Semua</option>
          ${['A', 'B', 'C', 'D', 'E'].map(g => `<option value="${g}" ${state.lsGrade === g ? 'selected' : ''}>Grade ${g}</option>`).join('')}
        </select>
      </div>

      <div class="card">
        <div class="table-scroll">
          <table class="sp-table">
            <thead>
              <tr>
                <th>Calon Pemain</th><th>Tim Terakhir</th><th>Posisi</th><th>Scout Pemantau</th>
                <th>Rekomendasi</th><th>Status Tindak Lanjut</th><th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${pageItems.length ? pageItems.map(c => `
                <tr>
                  <td class="cell-strong">${esc(c.name)}</td>
                  <td>${esc(c.lastTeam)}</td>
                  <td>${esc(c.position)}</td>
                  <td>${esc(c.assignedScoutName)}</td>
                  <td>${gradePill(c.grade)}</td>
                  <td>${followUpPill(c.followUpStatus)}</td>
                  <td>
                    <button class="sp-btn sp-btn-soft" style="padding:7px 14px; font-size:12px;" data-open-report="${c.id}">Lihat detail</button>
                  </td>
                </tr>
              `).join('') : `<tr><td colspan="7" style="text-align:center; padding:36px; color:#64748B;">Belum ada laporan scout yang sesuai filter.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
      ${renderPagination(state.lsPage, total, state.lsPerPage, 'laporan scout masuk')}
    `;

    document.getElementById('btn-ls-assign').addEventListener('click', () => setView('tugaskan-scout', { assignTargetId: null, assignSelectedScoutId: 'SC-01' }));
    document.getElementById('ls-search').addEventListener('input', e => {
      state.lsSearch = e.target.value; state.lsPage = 1; renderLaporanScout();
      const el = document.getElementById('ls-search'); el.focus(); el.setSelectionRange(el.value.length, el.value.length);
    });
    document.getElementById('ls-pos').addEventListener('change', e => { state.lsPos = e.target.value; state.lsPage = 1; renderLaporanScout(); });
    document.getElementById('ls-grade').addEventListener('change', e => { state.lsGrade = e.target.value; state.lsPage = 1; renderLaporanScout(); });
    mainEl.querySelectorAll('[data-open-report]').forEach(btn => {
      btn.addEventListener('click', () => setView('laporan-detail', { detailProspectId: btn.dataset.openReport, detailNoteExpanded: false, detailLogPage: 1, detailMediaFilter: 'all' }));
    });
    mainEl.querySelectorAll('[data-page]').forEach(btn => {
      btn.addEventListener('click', () => { state.lsPage = Number(btn.dataset.page); renderLaporanScout(); });
    });
  }

  /* ------------------ VIEW 5B: DETAIL LAPORAN SCOUT ------------------ */
  function renderLaporanDetail() {
    const c = Store.getProspectById(state.detailProspectId) || Store.getCompletedReports()[0];
    if (!c || !c.stats) return setView('laporan-scout');

    const logs = c.gameLogs || [];
    const logsPerPage = 3;
    const totalLogPages = Math.max(1, Math.ceil(logs.length / logsPerPage));
    if (state.detailLogPage > totalLogPages) state.detailLogPage = totalLogPages;
    const pageLogs = logs.slice((state.detailLogPage - 1) * logsPerPage, state.detailLogPage * logsPerPage);

    const mediaAll = c.media || [];
    const countPhoto = mediaAll.filter(m => m.type === 'photo').length;
    const countVG = mediaAll.filter(m => m.type === 'video_game').length;
    const countVA = mediaAll.filter(m => m.type === 'video_action').length;
    const mediaFiltered = state.detailMediaFilter === 'all' ? mediaAll : mediaAll.filter(m => m.type === state.detailMediaFilter);

    const paragraphs = c.evaluationParagraphs || [];
    const firstPara = paragraphs[0] || 'Belum ada catatan evaluasi.';
    const notePreview = state.detailNoteExpanded
      ? paragraphs.map(p => `<p class="report-note-text" style="margin-bottom:8px;">${esc(p)}</p>`).join('')
      : `<p class="report-note-text">${esc(firstPara.length > 155 ? firstPara.slice(0, 155) + '...' : firstPara)}</p>`;

    mainEl.innerHTML = `
      <div class="breadcrumb">Pelatih <span class="sep">/</span> Daftar Laporan Scout <span class="sep">/</span> ${esc(c.name)}</div>
      <div class="page-header">
        <div class="page-title-row">
          <button class="back-btn" id="btn-back-ls" title="Kembali ke daftar">←</button>
          <h1 class="page-title">Laporan Scout</h1>
        </div>
        <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
          ${c.followUpStatus && c.followUpStatus !== 'Menunggu Keputusan' ? followUpPill(c.followUpStatus) : ''}
          <button class="sp-btn sp-btn-orange" id="btn-detail-trial">${c.followUpStatus === 'Dipanggil Trial' ? '✓ Dipanggil Trial' : (c.followUpStatus && c.followUpStatus !== 'Menunggu Keputusan' ? 'Ubah Keputusan' : 'Panggil Trial')}</button>
        </div>
      </div>

      <div class="report-hero">
        <div class="report-identity">
          <div class="avatar-circle">${esc(initials(c.name))}</div>
          <div>
            <div style="font-size:18px; font-weight:800; color:var(--sp-navy);">${esc(c.name)}</div>
            <div style="font-size:12.5px; color:var(--sp-text-muted); margin:3px 0 10px;">
              ${esc(c.lastTeam)} • ${esc(c.position)} • ${c.heightCm} cm / ${c.weightKg} kg / WS ${c.wingspanCm} cm
            </div>
            <button class="sp-btn sp-btn-orange" style="padding:7px 14px; font-size:12px;" id="btn-compare-with-team">Bandingkan dengan Pemain Tim</button>
          </div>
        </div>

        <div class="report-note-box">
          <div class="report-note-head">
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              ${gradePill(c.grade)}
              <strong style="font-size:13px; color:var(--sp-navy);">${esc(c.gradeLabel || '')}</strong>
            </div>
            <span style="font-size:12px; font-weight:700; color:var(--sp-blue);">Scout: ${esc(c.assignedScoutName)}</span>
          </div>
          ${notePreview}
          <div class="report-note-foot">
            <span>Diperbarui ${esc(c.scoutUpdatedAt || 'Baru saja')} • ${paragraphs.length} paragraf catatan</span>
            <button class="link-btn" style="color:var(--sp-blue); font-size:11.5px;" id="btn-toggle-note">
              ${state.detailNoteExpanded ? 'Tutup catatan ▴' : 'Baca selengkapnya ▾'}
            </button>
          </div>
        </div>
      </div>

      <!-- Tabel Laga Pantauan -->
      <div class="card" style="margin-bottom:16px;">
        <div class="gallery-head">
          <strong style="font-size:13.5px; color:var(--sp-navy);">Statistik Umum &amp; Rincian Pantauan (${logs.length} Laga)</strong>
          <span style="font-size:11.5px; color:var(--sp-text-muted); font-weight:600;">
            Rata-rata: PPG ${fmt1(c.stats.ppg)} • RPG ${fmt1(c.stats.rpg)} • APG ${fmt1(c.stats.apg)} • FG% ${fmt1(c.stats.fgPct)}% • 3P% ${fmt1(c.stats.tpPct)}% • FT% ${fmt1(c.stats.ftPct)}%
          </span>
        </div>
        <div class="table-scroll">
          <table class="sp-table compact">
            <thead>
              <tr>
                <th>Laga</th><th>Tanggal</th><th>Lawan Pantauan</th>
                <th>PTS</th><th>REB</th><th>AST</th><th>STL</th><th>BLK</th><th>TO</th>
                <th>FG%</th><th>3P%</th><th>FT%</th><th>MP</th>
              </tr>
            </thead>
            <tbody>
              ${pageLogs.map(g => `
                <tr>
                  <td class="num-jersey">#${String(g.gameNo).padStart(2, '0')}</td>
                  <td>${esc(Store.formatDateShort(g.date))}</td>
                  <td>${esc(g.opponent)}</td>
                  <td class="cell-strong">${g.pts}</td>
                  <td>${g.reb}</td>
                  <td>${g.ast}</td>
                  <td>${g.stl}</td>
                  <td>${g.blk}</td>
                  <td>${g.to}</td>
                  <td>${fmt1(g.fgPct)}%</td>
                  <td>${fmt1(g.tpPct)}%</td>
                  <td>${fmt1(g.ftPct)}%</td>
                  <td>${g.mp}m</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        <div style="padding:10px 18px; border-top:1px solid #F1F5F9;">
          ${renderPagination(state.detailLogPage, logs.length, logsPerPage, 'laga (maks. 3 baris per halaman agar galeri tetap terlihat)')}
        </div>
      </div>

      <!-- Galeri Dokumentasi -->
      <div class="card">
        <div class="gallery-head">
          <div>
            <strong style="font-size:13.5px; color:var(--sp-navy);">Galeri Dokumentasi Pemantauan (${mediaAll.length} Berkas)</strong>
            <span style="font-size:11.5px; color:var(--sp-text-muted); margin-left:6px;">• Klik media untuk pratinjau layar penuh</span>
          </div>
          <div class="gallery-filters">
            <button class="gallery-pill ${state.detailMediaFilter === 'all' ? 'active' : ''}" data-mf="all">Semua (${mediaAll.length})</button>
            <button class="gallery-pill ${state.detailMediaFilter === 'photo' ? 'active' : ''}" data-mf="photo">Foto Fisik (${countPhoto})</button>
            <button class="gallery-pill ${state.detailMediaFilter === 'video_game' ? 'active' : ''}" data-mf="video_game">Video Laga (${countVG})</button>
            <button class="gallery-pill ${state.detailMediaFilter === 'video_action' ? 'active' : ''}" data-mf="video_action">Video Aksi (${countVA})</button>
          </div>
        </div>
        <div class="gallery-grid">
          ${mediaFiltered.map((m, idx) => {
            const isVideo = m.type !== 'photo';
            const ytMatch = (m.url || '').match(/(?:youtube\.com\/(?:watch\?.*?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i);
            const ytId = m.youtubeId || (ytMatch ? ytMatch[1] : '');
            const photoSrc = (m.url && /^(https?:\/\/|\/scout\/assets\/|data:image\/|blob:)/i.test(m.url))
              ? m.url
              : ((m.caption || '').toLowerCase().includes('aksi') || (m.caption || '').toLowerCase().includes('wing')
                ? '/scout/assets/foto_aksi_basket.jpg'
                : '/scout/assets/foto_observasi_fisik.jpg');
            const fallbackYt = m.type === 'video_game' ? 'X4qNHd1_wgg' : (idx % 2 === 0 ? 'UOg6Mf_Hg1Y' : 'bWp6KcDu9-c');
            const thumbYtId = ytId || fallbackYt;
            return `
              <button class="media-card" data-open-media="${m.id}">
                <div class="media-thumb ${isVideo ? 'video' : 'photo'}" style="position:relative; overflow:hidden; padding:0;">
                  ${isVideo
                    ? (m.type === 'video_local'
                      ? `<span class="media-play" style="position:relative; z-index:2;">▶</span><span style="position:relative; z-index:2; font-size:11px; font-weight:700; margin-left:6px;">MP4</span>`
                      : `<img src="https://img.youtube.com/vi/${esc(thumbYtId)}/hqdefault.jpg" alt="${esc(m.caption)}" style="width:100%; height:100%; object-fit:cover; opacity:0.85;" /><span class="media-play" style="position:absolute;">▶</span>`)
                    : `<img src="${esc(photoSrc)}" alt="${esc(m.caption)}" style="width:100%; height:100%; object-fit:cover;" />`
                  }
                  <span class="media-expand" title="Perbesar" style="z-index:3;">⤢</span>
                </div>
                <div class="media-caption">${esc(m.caption)}</div>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;

    document.getElementById('btn-back-ls').addEventListener('click', () => setView('laporan-scout'));
    document.getElementById('btn-detail-trial').addEventListener('click', () => openTrialModal(c));
    document.getElementById('btn-compare-with-team').addEventListener('click', () => setView('pvc-result', { pvcProspectId: c.id }));
    document.getElementById('btn-toggle-note').addEventListener('click', () => { state.detailNoteExpanded = !state.detailNoteExpanded; renderLaporanDetail(); });
    mainEl.querySelectorAll('[data-page]').forEach(btn => {
      btn.addEventListener('click', () => { state.detailLogPage = Number(btn.dataset.page); renderLaporanDetail(); });
    });
    mainEl.querySelectorAll('[data-mf]').forEach(btn => {
      btn.addEventListener('click', () => { state.detailMediaFilter = btn.dataset.mf; renderLaporanDetail(); });
    });
    mainEl.querySelectorAll('[data-open-media]').forEach(btn => {
      btn.addEventListener('click', () => {
        const m = mediaAll.find(item => item.id === btn.dataset.openMedia);
        if (!m) return;
        const isVideo = m.type !== 'photo';
        const ytMatch = (m.url || '').match(/(?:youtube\.com\/(?:watch\?.*?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i);
        const ytId = m.youtubeId || (ytMatch ? ytMatch[1] : (m.type === 'video_game' ? 'X4qNHd1_wgg' : 'UOg6Mf_Hg1Y'));
        const photoSrc = (m.url && /^(https?:\/\/|\/scout\/assets\/|data:image\/|blob:)/i.test(m.url))
          ? m.url
          : ((m.caption || '').toLowerCase().includes('aksi') || (m.caption || '').toLowerCase().includes('wing')
            ? '/scout/assets/foto_aksi_basket.jpg'
            : '/scout/assets/foto_observasi_fisik.jpg');
        const previewHtml = !isVideo
          ? `<div style="border-radius:12px; overflow:hidden; background:#07111f; margin-bottom:14px;"><img src="${esc(photoSrc)}" alt="${esc(m.caption)}" style="width:100%; max-height:360px; object-fit:contain; display:block;" /></div>`
          : (m.type === 'video_local' && m.url
            ? `<div style="border-radius:12px; overflow:hidden; background:#07111f; margin-bottom:14px;"><video src="${esc(m.url)}" controls playsinline style="width:100%; max-height:360px; display:block;"></video></div>`
            : `<div style="border-radius:12px; overflow:hidden; background:#07111f; margin-bottom:10px; aspect-ratio:16/9;"><iframe src="https://www.youtube.com/embed/${esc(ytId)}?rel=0" title="${esc(m.caption)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen style="width:100%; height:100%; border:0; display:block;"></iframe></div><div style="text-align:right; margin-bottom:10px;"><a href="https://www.youtube.com/watch?v=${esc(ytId)}" target="_blank" rel="noopener noreferrer" style="font-size:12px; font-weight:700; color:var(--sp-orange);">Buka di YouTube ↗</a></div>`);
        openModal(`
          <div class="modal-header">
            <h3 class="modal-title">${esc(m.caption)}</h3>
            <button class="modal-close" data-close-modal>×</button>
          </div>
          <div class="modal-body">
            ${previewHtml}
            <p style="margin:0; font-size:13px; color:var(--sp-text-secondary);">${esc(m.detail || m.categoryLabel || '')}</p>
          </div>
          <div class="modal-footer">
            <button class="sp-btn sp-btn-navy" data-close-modal>Tutup Pratinjau</button>
          </div>
        `);
      });
    });
  }

  /* ------------------ VIEW 6A: DAFTAR PEMANTAUAN CALON PEMAIN ------------------ */
  function renderPemantauanCalon() {
    let list = [...Store.getProspects()];
    const q = state.pcSearch.trim().toLowerCase();
    if (q) list = list.filter(c => c.name.toLowerCase().includes(q) || c.lastTeam.toLowerCase().includes(q) || c.assignedScoutName.toLowerCase().includes(q));
    if (state.pcStatus !== 'ALL') list = list.filter(c => c.status === state.pcStatus);

    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / state.pcPerPage));
    if (state.pcPage > totalPages) state.pcPage = totalPages;
    const pageItems = list.slice((state.pcPage - 1) * state.pcPerPage, state.pcPage * state.pcPerPage);

    mainEl.innerHTML = `
      <div class="breadcrumb">Pelatih <span class="sep">/</span> Pemantauan Calon</div>
      <div class="page-header">
        <div>
          <h1 class="page-title">Daftar Pemantauan Calon Pemain</h1>
          <p class="page-subtitle">Pantau status penugasan observasi serta hasil rekomendasi calon pemain dari tim Scout.</p>
        </div>
        <button class="sp-btn sp-btn-orange" id="btn-pc-add">+ Tambah &amp; Tugaskan Calon</button>
      </div>

      <div class="toolbar">
        <input class="search-input" id="pc-search" placeholder="Cari nama calon atau tim asal..." value="${esc(state.pcSearch)}" />
        <select class="filter-select" id="pc-status">
          <option value="ALL" ${state.pcStatus === 'ALL' ? 'selected' : ''}>Status: Semua (${Store.getProspects().length})</option>
          <option value="unassigned" ${state.pcStatus === 'unassigned' ? 'selected' : ''}>Belum Di-assign</option>
          <option value="todo" ${state.pcStatus === 'todo' ? 'selected' : ''}>Belum Dikerjakan</option>
          <option value="in_progress" ${state.pcStatus === 'in_progress' ? 'selected' : ''}>Dalam Proses</option>
          <option value="completed" ${state.pcStatus === 'completed' ? 'selected' : ''}>Selesai Dipantau</option>
        </select>
      </div>

      <div class="card">
        <div class="table-scroll">
          <table class="sp-table">
            <thead>
              <tr>
                <th>Calon Pemain</th><th>Tim Terakhir</th><th>Estimasi Posisi</th>
                <th>Scout Ditugaskan</th><th>Status Pemantauan</th><th>Rekomendasi</th><th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${pageItems.length ? pageItems.map(c => {
                let actionBtn = '';
                if (c.status === 'unassigned') {
                  actionBtn = `<button class="sp-btn sp-btn-orange" style="padding:7px 12px; font-size:12px; white-space:nowrap;" data-assign-id="${c.id}">Tugaskan Scout</button>`;
                } else if (c.status === 'todo') {
                  actionBtn = `<button class="sp-btn sp-btn-soft" style="padding:7px 14px; font-size:12px;" data-assign-id="${c.id}">Ubah Tugas</button>`;
                } else if (c.status === 'in_progress') {
                  actionBtn = `<button class="sp-btn sp-btn-soft" style="padding:7px 14px; font-size:12px;" data-assign-id="${c.id}">Lihat detail</button>`;
                } else {
                  actionBtn = `<button class="sp-btn sp-btn-soft" style="padding:7px 14px; font-size:12px;" data-open-rep="${c.id}">Lihat laporan</button>`;
                }
                return `
                  <tr>
                    <td class="cell-strong">${esc(c.name)}</td>
                    <td>${esc(c.lastTeam)}</td>
                    <td>${esc(c.positionLabel)}</td>
                    <td class="${c.status === 'unassigned' ? 'cell-muted' : ''}">${esc(c.assignedScoutName)}</td>
                    <td>${monitoringPill(c.status)}</td>
                    <td>${gradePill(c.grade)}</td>
                    <td>${actionBtn}</td>
                  </tr>
                `;
              }).join('') : `<tr><td colspan="7" style="text-align:center; padding:36px; color:#64748B;">Tidak ada calon pemain pada filter status ini.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
      ${renderPagination(state.pcPage, total, state.pcPerPage, 'calon pemain dalam daftar pantauan')}
    `;

    document.getElementById('btn-pc-add').addEventListener('click', () => setView('tugaskan-scout', { assignTargetId: null, assignSelectedScoutId: 'SC-01' }));
    document.getElementById('pc-search').addEventListener('input', e => {
      state.pcSearch = e.target.value; state.pcPage = 1; renderPemantauanCalon();
      const el = document.getElementById('pc-search'); el.focus(); el.setSelectionRange(el.value.length, el.value.length);
    });
    document.getElementById('pc-status').addEventListener('change', e => { state.pcStatus = e.target.value; state.pcPage = 1; renderPemantauanCalon(); });
    mainEl.querySelectorAll('[data-assign-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = Store.getProspectById(btn.dataset.assignId);
        setView('tugaskan-scout', {
          assignTargetId: target.id,
          assignSelectedScoutId: target.assignedScoutId || 'SC-01'
        });
      });
    });
    mainEl.querySelectorAll('[data-open-rep]').forEach(btn => {
      btn.addEventListener('click', () => setView('laporan-detail', { detailProspectId: btn.dataset.openRep, detailNoteExpanded: false, detailLogPage: 1, detailMediaFilter: 'all' }));
    });
    mainEl.querySelectorAll('[data-page]').forEach(btn => {
      btn.addEventListener('click', () => { state.pcPage = Number(btn.dataset.page); renderPemantauanCalon(); });
    });
  }

  /* ------------------ VIEW 6B: FORM TUGASKAN SCOUT ------------------ */
  function renderTugaskanScout() {
    const existing = state.assignTargetId ? Store.getProspectById(state.assignTargetId) : null;
    const scouts = Store.getScouts();

    mainEl.innerHTML = `
      <div class="breadcrumb">Pelatih <span class="sep">/</span> Pemantauan Calon <span class="sep">/</span> Tugaskan Scout</div>
      <div class="page-header">
        <div class="page-title-row">
          <button class="back-btn" id="btn-back-pc" title="Kembali">←</button>
          <div>
            <h1 class="page-title">${existing ? `Tugaskan Scout — ${esc(existing.name)}` : 'Tugaskan Scout'}</h1>
            <p class="page-subtitle">Lengkapi data calon pemain dan pilih Scout yang akan bertugas memantau.</p>
          </div>
        </div>
      </div>

      <form id="form-assign-scout">
        <div class="two-col-form">
          <div class="card">
            <div class="card-head-dark">1. DATA CALON PEMAIN</div>
            <div class="card-padded form-stack">
              <div>
                <label class="form-label" for="inp-name">Nama Calon Pemain (Wajib)</label>
                <input class="form-input" id="inp-name" required placeholder="Contoh: Galih Prakoso" value="${esc(existing?.name || '')}" ${existing ? 'readonly style="background:#F8FAFC;"' : ''} />
              </div>
              <div>
                <label class="form-label" for="inp-team">Tim Terakhir – Sekolah / Kampus / Klub (Wajib)</label>
                <input class="form-input" id="inp-team" required placeholder="Contoh: SMA Negeri 2 Bantul" value="${esc(existing?.lastTeam || '')}" ${existing ? 'readonly style="background:#F8FAFC;"' : ''} />
              </div>
              <div>
                <label class="form-label" for="inp-pos">Estimasi Posisi Bermain (Opsional)</label>
                <select class="form-select" id="inp-pos" ${existing ? 'disabled style="background:#F8FAFC;"' : ''}>
                  ${Object.entries(Store.POSITION_LABELS).map(([code, lbl]) => `<option value="${code}" ${(existing?.position || 'PG') === code ? 'selected' : ''}>${lbl}</option>`).join('')}
                </select>
              </div>
              <div class="form-grid-2">
                <div>
                  <label class="form-label" for="inp-h">Tinggi Badan (cm)</label>
                  <div class="input-unit-wrap">
                    <input class="form-input" type="number" id="inp-h" min="140" max="230" placeholder="179" value="${esc(existing?.heightCm || '')}" ${existing ? 'readonly style="background:#F8FAFC;"' : ''} />
                    <span class="unit">cm</span>
                  </div>
                </div>
                <div>
                  <label class="form-label" for="inp-w">Berat Badan (kg)</label>
                  <div class="input-unit-wrap">
                    <input class="form-input" type="number" id="inp-w" min="40" max="150" placeholder="72" value="${esc(existing?.weightKg || '')}" ${existing ? 'readonly style="background:#F8FAFC;"' : ''} />
                    <span class="unit">kg</span>
                  </div>
                </div>
              </div>
              <div>
                <label class="form-label" for="inp-notes">Catatan untuk Scout (Opsional)</label>
                <textarea class="form-textarea" id="inp-notes" placeholder="Pantau pengambilan keputusan playmaking dan akurasi tembakan perimeter.">${esc(existing?.coachNotes || '')}</textarea>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-head-dark">2. PILIH SCOUT YANG BERTUGAS</div>
            <div class="card-padded form-stack">
              <div style="font-size:12.5px; color:var(--sp-text-muted);">Pilih satu Scout untuk memantau calon pemain ini:</div>
              ${scouts.map(s => {
                const count = Store.getScoutActiveCount(s.id);
                const selected = state.assignSelectedScoutId === s.id;
                return `
                  <label class="radio-card ${selected ? 'selected' : ''}">
                    <div class="radio-card-left">
                      <input type="radio" name="scout-id" value="${s.id}" ${selected ? 'checked' : ''} />
                      <div>
                        <div class="radio-card-title">${esc(s.name)}</div>
                        <div class="radio-card-meta">Fokus: ${esc(s.focus)}</div>
                      </div>
                    </div>
                    <span class="sp-pill sp-pill-blue">${count} Calon Aktif</span>
                  </label>
                `;
              }).join('')}
            </div>
          </div>
        </div>

        <div class="form-footer-actions">
          <button type="button" class="sp-btn sp-btn-outline" id="btn-cancel-assign">Batal</button>
          <button type="submit" class="sp-btn sp-btn-orange">Tugaskan Scout</button>
        </div>
      </form>
    `;

    document.getElementById('btn-back-pc').addEventListener('click', () => setView('pemantauan-calon'));
    document.getElementById('btn-cancel-assign').addEventListener('click', () => setView('pemantauan-calon'));

    mainEl.querySelectorAll('input[name="scout-id"]').forEach(r => {
      r.addEventListener('change', () => {
        state.assignSelectedScoutId = r.value;
        mainEl.querySelectorAll('input[name="scout-id"]').forEach(other => {
          other.closest('.radio-card').classList.toggle('selected', other.checked);
        });
      });
    });

    document.getElementById('form-assign-scout').addEventListener('submit', e => {
      e.preventDefault();
      const scoutId = state.assignSelectedScoutId;
      const notes = document.getElementById('inp-notes').value;
      if (existing) {
        Store.assignScoutToProspect(existing.id, scoutId, notes);
        Store.showToast(`Tugas pemantauan ${existing.name} berhasil disimpan ke localStorage.`);
      } else {
        const name = document.getElementById('inp-name').value.trim();
        const lastTeam = document.getElementById('inp-team').value.trim();
        if (!name || !lastTeam) return;
        Store.addAndAssignProspect({
          name,
          lastTeam,
          position: document.getElementById('inp-pos').value,
          heightCm: document.getElementById('inp-h').value || 180,
          weightKg: document.getElementById('inp-w').value || 74,
          coachNotes: notes,
          scoutId
        });
        Store.showToast(`Calon baru "${name}" berhasil ditugaskan ke Scout (muncul di SC02).`);
      }
      setView('pemantauan-calon', { pcPage: 1, pcStatus: 'ALL', pcSearch: '' });
    });
  }

  /* ------------------ MASTER RENDER & EVENTS ------------------ */
  function render() {
    const activeNav = navGroupFor(state.view);
    document.querySelectorAll('#sidebar-nav .nav-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.nav === activeNav);
    });

    switch (state.view) {
      case 'pemain-tim': renderPemainTim(); break;
      case 'profil-umum': renderProfilUmum(); break;
      case 'riwayat-laga': renderRiwayatLaga(); break;
      case 'box-score-player': renderBoxScorePlayer(); break;
      case 'box-score-team': renderBoxScoreTeam(); break;
      case 'perkembangan': renderPerkembangan(); break;
      case 'komparasi-tim': renderKomparasiTim(); break;
      case 'komparasi-matriks': renderKomparasiMatriks(); break;
      case 'pemain-vs-calon':
      case 'pvc-select': renderPvCSelect(); break;
      case 'pvc-result': renderPvCResult(); break;
      case 'laporan-scout': renderLaporanScout(); break;
      case 'laporan-detail': renderLaporanDetail(); break;
      case 'pemantauan-calon': renderPemantauanCalon(); break;
      case 'tugaskan-scout': renderTugaskanScout(); break;
      default: renderPemainTim();
    }
  }

  // Sidebar navigation
  document.querySelectorAll('#sidebar-nav .nav-item').forEach(btn => {
    btn.addEventListener('click', () => setView(btn.dataset.nav));
  });

  // Mobile / iPad drawer menu
  const mobileMenuBtn = document.getElementById('btn-mobile-menu');
  function closeSidebarDrawer() {
    sidebarEl.classList.remove('open');
    sidebarBackdrop.classList.remove('open');
    const mb = document.getElementById('btn-mobile-menu');
    if (mb) mb.setAttribute('aria-expanded', 'false');
    if (mobileMenuBtn) mobileMenuBtn.setAttribute('aria-expanded', 'false');
  }
  if (mobileMenuBtn) {
    mobileMenuBtn.setAttribute('aria-expanded', 'false');
    mobileMenuBtn.addEventListener('click', () => {
      const willOpen = !sidebarEl.classList.contains('open');
      sidebarEl.classList.toggle('open', willOpen);
      sidebarBackdrop.classList.toggle('open', willOpen);
      mobileMenuBtn.setAttribute('aria-expanded', String(willOpen));
    });
  }
  sidebarBackdrop.addEventListener('click', closeSidebarDrawer);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && sidebarEl.classList.contains('open')) closeSidebarDrawer();
  });

  // Close modal on backdrop click
  modalRoot.addEventListener('click', e => {
    if (e.target === modalRoot) closeModal();
  });

  // Profile card quick actions
  document.getElementById('btn-profile-menu').addEventListener('click', () => {
    openModal(`
      <div class="modal-header">
        <h3 class="modal-title">Akun &amp; Sinkronisasi Peran</h3>
        <button class="modal-close" data-close-modal>×</button>
      </div>
      <div class="modal-body" style="display:grid; gap:10px;">
        <div style="padding:12px 14px; border-radius:10px; background:var(--sp-bg); border:1px solid var(--sp-border);">
          <div style="font-weight:800; color:var(--sp-navy);">Rachmat Alifin</div>
          <div style="font-size:12.5px; color:var(--sp-text-muted);">Pelatih • Terhubung ke <code>localStorage['${Store.STORAGE_KEY}']</code></div>
        </div>
        <a href="/" class="sp-btn sp-btn-navy">← Kembali ke Portal Pilih Peran</a>
        <a href="/scout" class="sp-btn sp-btn-soft" target="_blank">Buka Tab Scout (SC01–SC04) ↗</a>
        <a href="/staf-data" class="sp-btn sp-btn-soft" target="_blank">Buka Tab Staf Data (ST01) ↗</a>
        <button class="sp-btn sp-btn-outline" id="btn-modal-reset-db">Reset Data Demo ke Awal</button>
      </div>
    `);
    document.getElementById('btn-modal-reset-db').addEventListener('click', () => {
      if (confirm('Reset seluruh data demo localStorage?')) {
        Store.resetDB();
        closeModal();
        Store.showToast('Data demo berhasil direset.');
      }
    });
  });

  // Cross-tab & local store live updates!
  Store.subscribe(() => render());

  // Initial render
  render();
})();
