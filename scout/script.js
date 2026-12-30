/* ==========================================================================
   TIM BASKET SPIRITZ — MODUL SCOUT (SC01–SC04)
   Terintegrasi penuh dengan SpiritzStore (/shared/spiritz-store.js)
   Key bersama: localStorage['spiritz_db_v1']
   ========================================================================== */

(function () {
  "use strict";

  var POSITIONS = [
    { code: "PG", label: "Point Guard (PG)" },
    { code: "SG", label: "Shooting Guard (SG)" },
    { code: "SF", label: "Small Forward (SF)" },
    { code: "PF", label: "Power Forward (PF)" },
    { code: "C", label: "Center (C)" }
  ];

  var GRADES = [
    { code: "A", title: "Grade A", desc: "Sangat direkomendasikan untuk trial", pill: "pill-green", hero: "is-green" },
    { code: "B", title: "Grade B", desc: "Direkomendasikan untuk trial", pill: "pill-blue", hero: "is-blue" },
    { code: "C", title: "Grade C", desc: "Dapat dipertimbangkan", pill: "pill-amber", hero: "is-amber" },
    { code: "D", title: "Grade D", desc: "Kurang direkomendasikan", pill: "pill-orange", hero: "is-orange" },
    { code: "E", title: "Grade E", desc: "Tidak direkomendasikan", pill: "pill-red", hero: "is-red" }
  ];

  var state = {
    view: "sc02-list",
    selectedId: null,
    selectedMatchIdx: 0,
    selectedMediaIdx: 0,
    banner: null,
    emptyDemoMode: false,

    sc02: { search: "", pos: "Semua", status: "Semua", rek: "Semua", sort: "Terbaru", page: 1 },
    sc01: { search: "", status: "Semua", page: 1 },
    sc04: { search: "", grade: "Semua" },

    profileForm: null,
    isProfileDirty: false,

    matchHeader: { tanggal: "", lawan: "", tempat: "", jenis: "Turnamen" },
    matchHeaderErr: {},
    pendingManualMeta: null,
    manualMatch: null,
    liveSession: null,

    mediaFilter: "Semua kategori",
    mediaForm: { kategori: "Video Aksi Calon", tanggal: "24 Nov 2026", laga: "—", fileName: "", fileUrl: null, fileType: null, fileSize: 0, isLocalFile: false, fileExt: "" },
    mediaError: null,
    mediaIsPlaying: false,
    mediaProgress: 28,
    mediaTimer: null,

    sc03: {
      searchCand: "", posCand: "Semua",
      searchTeam: "", posTeam: "Semua",
      candIds: [], teamIds: [],
      validationMsg: null, activeTab: "profil"
    },

    rekForm: { id: null, grade: "", catatan: "", initGrade: "", initCatatan: "", errors: {} }
  };

  // --------------------------------------------------------------------------
  // HELPERS & ADAPTER KE SPIRITZSORE (`localStorage['spiritz_db_v1']`)
  // --------------------------------------------------------------------------
  function escapeHtml(s) {
    if (s === null || s === undefined) return "";
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function getInitials(name) {
    var parts = String(name || "").trim().split(/\s+/);
    if (!parts.length) return "?";
    return (parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[1][0]).toUpperCase();
  }

  function parseNum(v) {
    if (v === null || v === undefined || String(v).trim() === "") return null;
    var n = Number(String(v).trim().replace(",", "."));
    return isNaN(n) ? null : n;
  }

  function fmtC(v) { return (v === null || v === undefined || isNaN(v)) ? "—" : Number(v).toFixed(1).replace(".", ","); }
  function fmtD(v) { return (v === null || v === undefined || isNaN(v)) ? "—" : Number(v).toFixed(1); }
  function pct(m, a) { return (!a || a <= 0) ? 0 : (m / a) * 100; }

  function mapStatusLabel(st) {
    if (st === "completed") return "Selesai";
    if (st === "in_progress") return "Dalam Proses";
    return "Belum Ada";
  }

  function getStatusPill(st) {
    var label = mapStatusLabel(st);
    if (label === "Selesai") return '<span class="pill pill-green">Selesai</span>';
    if (label === "Dalam Proses") return '<span class="pill pill-blue">Dalam Proses</span>';
    return '<span class="pill pill-slate">Belum Ada</span>';
  }

  function getGradeMeta(code) {
    return GRADES.find(function (g) { return g.code === code; }) || null;
  }

  function getGradePill(grade) {
    var g = getGradeMeta(grade);
    return g ? '<span class="pill ' + g.pill + '">' + g.title + "</span>" : '<span class="pill pill-slate">Belum Ada</span>';
  }

  function getDecisionPill(status) {
    if (status === "Dipanggil Trial") return '<span class="pill pill-green">Dipanggil Trial</span>';
    if (status === "Tidak Dilanjutkan") return '<span class="pill pill-red">Tidak Dilanjutkan</span>';
    if (status === "Pemantauan Lanjutan") return '<span class="pill pill-amber">Pemantauan Lanjutan</span>';
    return '<span class="pill pill-slate">' + escapeHtml(status || "Menunggu Keputusan") + "</span>";
  }

  function getAssignedProspects() {
    if (state.emptyDemoMode) return [];
    // Ambil seluruh calon yang sudah ditugaskan Pelatih ke Scout
    return SpiritzStore.getProspects().filter(function (p) { return Boolean(p.assignedScoutId); });
  }

  function getProspect(id) {
    var list = getAssignedProspects();
    var target = id || state.selectedId;
    var found = list.find(function (p) { return p.id === target; });
    if (found) return found;
    return SpiritzStore.getProspectById(target) || list[0] || null;
  }

  function countPhys(p) {
    var vals = [p.heightCm, p.weightKg, p.wingspanCm, p.sprintSec, p.verticalCm];
    return vals.filter(function (v) { return v !== null && v !== undefined && v !== "" && Number(v) > 0; }).length;
  }

  function getProspectStats(p) {
    if (!p || !p.stats) return null;
    var s = p.stats;
    return {
      lagaCount: (p.gameLogs && p.gameLogs.length) || 0,
      ppg: Number(s.ppg) || 0, rpg: Number(s.rpg) || 0, apg: Number(s.apg) || 0,
      bpg: Number(s.bpg) || 0, spg: Number(s.spg) || 0, tpg: Number(s.tpg) || 0,
      ft: Number(s.ftMade) || 0, fta: Number(s.ftAtt) || 0, ftPct: Number(s.ftPct) || pct(s.ftMade, s.ftAtt),
      fg: Number(s.fgMade) || 0, fga: Number(s.fgAtt) || 0, fgPct: Number(s.fgPct) || pct(s.fgMade, s.fgAtt),
      tp: Number(s.tpMade) || 0, tpa: Number(s.tpAtt) || 0, tpPct: Number(s.tpPct) || pct(s.tpMade, s.tpAtt),
      mp: Number(s.mp) || 30.0
    };
  }

  function getTeamPlayerStats(pl) {
    return {
      ppg: Number(pl.ppg) || 0, rpg: Number(pl.rpg) || 0, apg: Number(pl.apg) || 0,
      bpg: Number(pl.bpg) || 0, spg: Number(pl.spg) || 0, tpg: Number(pl.tpg) || 0,
      ft: Number(pl.ftMade) || 0, fta: Number(pl.ftAtt) || 0, ftPct: Number(pl.ftPct) || 0,
      fg: Number(pl.fgMade) || 0, fga: Number(pl.fga || pl.fgAtt) || 0, fgPct: Number(pl.fgPct) || 0,
      tp: Number(pl.tpMade) || 0, tpa: Number(pl.tpAtt) || 0, tpPct: Number(pl.tpPct) || 0
    };
  }

  function getRawDB() {
    return SpiritzStore.getDB();
  }

  function saveRawDB(db, action) {
    db.updatedAt = new Date().toISOString();
    db.meta = { lastActor: "Scout (Hibrizi Fathin)", lastAction: action, lastActionAt: db.updatedAt };
    localStorage.setItem(SpiritzStore.STORAGE_KEY, JSON.stringify(db));
    window.dispatchEvent(new CustomEvent("spiritz:change", { detail: db.meta }));
  }

  function recalcStatsFromLogs(p) {
    var logs = p.gameLogs || [];
    if (!logs.length) return;
    var n = logs.length;
    var sum = function (k) { return logs.reduce(function (a, g) { return a + (Number(g[k]) || 0); }, 0); };
    var fgm = sum("fgm"), fga = sum("fga"), tpm = sum("tpm"), tpa = sum("tpa"), ftm = sum("ftm"), fta = sum("fta");
    // Jika log lama tidak memiliki fgm/fga, gunakan rata-rata yg sudah ada
    var prev = p.stats || {};
    p.stats = {
      ppg: Number((sum("pts") / n).toFixed(1)),
      rpg: Number((sum("reb") / n).toFixed(1)),
      apg: Number((sum("ast") / n).toFixed(1)),
      bpg: Number((sum("blk") / n).toFixed(1)),
      spg: Number((sum("stl") / n).toFixed(1)),
      tpg: Number((sum("to") / n).toFixed(1)),
      fgMade: fga > 0 ? Number((fgm / n).toFixed(1)) : (prev.fgMade || 0),
      fgAtt: fga > 0 ? Number((fga / n).toFixed(1)) : (prev.fgAtt || 0),
      fgPct: fga > 0 ? Number(pct(fgm, fga).toFixed(1)) : Number((sum("fgPct") / n).toFixed(1)),
      tpMade: tpa > 0 ? Number((tpm / n).toFixed(1)) : (prev.tpMade || 0),
      tpAtt: tpa > 0 ? Number((tpa / n).toFixed(1)) : (prev.tpAtt || 0),
      tpPct: tpa > 0 ? Number(pct(tpm, tpa).toFixed(1)) : Number((sum("tpPct") / n).toFixed(1)),
      ftMade: fta > 0 ? Number((ftm / n).toFixed(1)) : (prev.ftMade || 0),
      ftAtt: fta > 0 ? Number((fta / n).toFixed(1)) : (prev.ftAtt || 0),
      ftPct: fta > 0 ? Number(pct(ftm, fta).toFixed(1)) : Number((sum("ftPct") / n).toFixed(1)),
      mp: Number((sum("mp") / n).toFixed(1)) || 30.0
    };
  }

  function showModal(html, wide) {
    var root = document.getElementById("modal-root");
    var dlg = document.getElementById("modal-dialog");
    dlg.className = "modal-dialog" + (wide ? " is-wide" : "");
    dlg.innerHTML = html;
    root.classList.remove("is-hidden");
  }

  function closeModal() {
    document.getElementById("modal-root").classList.add("is-hidden");
    document.getElementById("modal-dialog").innerHTML = "";
  }

  function renderBanner() {
    if (!state.banner) return "";
    return '<div class="alert-banner ' + state.banner.tone + '"><div><div class="alert-title">' + escapeHtml(state.banner.title) + '</div><div class="alert-desc">' + escapeHtml(state.banner.desc) + "</div></div></div>";
  }

  function renderBackBtn(target, id) {
    var arg = id ? ", '" + id + "'" : "";
    return '<button type="button" class="btn-back-arrow" aria-label="Kembali" onclick="app.navigate(\'' + target + "'" + arg + ')"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg></button>';
  }

  function renderSearchIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>';
  }

  function renderSc01Tabs(active, p) {
    var tabs = [
      { id: "sc01-ringkasan", label: "Ringkasan Laporan" },
      { id: "sc01-profil", label: "Profil Calon Pemain" },
      { id: "sc01-stat-umum", label: "Statistik Umum" },
      { id: "sc01-stat-laga", label: "Statistik per Pertandingan" },
      { id: "sc01-media", label: "Media Pemantauan" }
    ];
    return '<div class="module-tabs" role="tablist">' + tabs.map(function (t) {
      return '<button type="button" class="module-tab' + (t.id === active ? " is-active" : "") + '" onclick="app.navigate(\'' + t.id + "', '" + p.id + '\')">' + t.label + "</button>";
    }).join("") + "</div>";
  }

  function closeScoutSidebar() {
    var sb = document.querySelector(".sidebar");
    var bd = document.getElementById("scout-sidebar-backdrop");
    var btn = document.getElementById("btn-scout-mobile-menu");
    if (sb) sb.classList.remove("open");
    if (bd) bd.classList.remove("open");
    if (btn) btn.setAttribute("aria-expanded", "false");
  }

  function syncSidebar(view) {
    var group = view.indexOf("sc01") === 0 ? "sc01" : view.indexOf("sc03") === 0 ? "sc03" : view.indexOf("sc04") === 0 ? "sc04" : "sc02";
    document.querySelectorAll("#sidebar-nav .nav-item").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-nav-group") === group);
    });
  }

  function navigate(view, id, opts) {
    opts = opts || {};
    closeScoutSidebar();
    if (state.view === "sc01-profil" && state.isProfileDirty && !opts.force) {
      openProfileCancelModal(function () { navigate(view, id, { force: true }); });
      return;
    }
    if (state.view === "sc04-form" && isRekDirty() && !opts.force) {
      openRekCancelModal(function () { navigate(view, id, { force: true }); });
      return;
    }
    if (state.mediaTimer) { clearInterval(state.mediaTimer); state.mediaTimer = null; }
    state.mediaIsPlaying = false;
    if (!opts.keepBanner) state.banner = null;
    if (id) state.selectedId = id;
    if (!state.selectedId) {
      var first = getAssignedProspects()[0];
      if (first) state.selectedId = first.id;
    }
    if (view === "sc01-profil") initProfileForm();
    if (view === "sc04-form") initRekForm();
    if (view === "sc01-stat-laga") state.selectedMatchIdx = 0;
    if (view === "sc01-media") { state.selectedMediaIdx = 0; state.mediaError = null; }
    state.view = view;
    render();
    window.scrollTo(0, 0);
  }

  // --------------------------------------------------------------------------
  // SC02: CALON PEMAIN SAYA (01, A1, 02 / 02B)
  // --------------------------------------------------------------------------
  function renderSc02List() {
    var all = getAssignedProspects();
    var q = state.sc02.search.trim().toLowerCase();
    var filtered = all.filter(function (p) {
      if (q && p.name.toLowerCase().indexOf(q) === -1 && p.lastTeam.toLowerCase().indexOf(q) === -1) return false;
      if (state.sc02.pos !== "Semua" && p.position !== state.sc02.pos) return false;
      if (state.sc02.status !== "Semua" && mapStatusLabel(p.status) !== state.sc02.status) return false;
      if (state.sc02.rek !== "Semua") {
        if (state.sc02.rek === "Belum Ada") { if (p.grade) return false; }
        else if (p.grade !== state.sc02.rek) return false;
      }
      return true;
    });
    if (state.sc02.sort === "Nama A-Z") filtered.sort(function (a, b) { return a.name.localeCompare(b.name); });

    var perPage = 5;
    var total = filtered.length;
    var totalPages = Math.max(1, Math.ceil(total / perPage));
    if (state.sc02.page > totalPages) state.sc02.page = totalPages;
    var start = (state.sc02.page - 1) * perPage;
    var items = filtered.slice(start, start + perPage);

    var rowsHtml = "";
    if (state.emptyDemoMode || all.length === 0) {
      rowsHtml = '<tr><td colspan="7"><div class="empty-state-box"><h3 class="empty-state-title">Belum ada calon pemain yang ditugaskan</h3><p class="empty-state-desc">Daftar akan terisi setelah pelatih menugaskan calon pemain kepada Anda.</p>' + (state.emptyDemoMode ? '<button type="button" class="btn btn-outline btn-sm" style="margin-top:8px" onclick="app.toggleEmptyDemo()">Kembali ke Data Penugasan</button>' : "") + "</div></td></tr>";
    } else if (!items.length) {
      rowsHtml = '<tr><td colspan="7"><div class="empty-state-box"><h3 class="empty-state-title">Calon pemain tidak ditemukan</h3><p class="empty-state-desc">Ubah kata kunci atau reset filter untuk melihat seluruh daftar.</p><button type="button" class="btn btn-outline btn-sm" style="margin-top:8px" onclick="app.resetSc02Filters()">Reset Filter</button></div></td></tr>';
    } else {
      rowsHtml = items.map(function (p) {
        return "<tr>" +
          '<td class="cell-primary">' + escapeHtml(p.name) + "</td>" +
          "<td>" + escapeHtml(p.lastTeam) + "</td>" +
          "<td>" + escapeHtml(p.positionLabel || p.position) + "</td>" +
          "<td>" + escapeHtml(p.scoutUpdatedAt || "Baru ditugaskan") + "</td>" +
          "<td>" + getStatusPill(p.status) + "</td>" +
          "<td>" + getGradePill(p.grade) + "</td>" +
          '<td><button type="button" class="btn btn-outline btn-sm" onclick="app.navigate(\'sc02-detail\', \'' + p.id + '\')">Lihat detail</button></td>' +
          "</tr>";
      }).join("");
    }

    var pageBtns = '<button type="button" class="page-btn" ' + (state.sc02.page <= 1 ? "disabled" : "") + ' onclick="app.setSc02Page(' + (state.sc02.page - 1) + ')">&lsaquo;</button>';
    for (var pg = 1; pg <= Math.min(totalPages, 5); pg++) {
      pageBtns += '<button type="button" class="page-btn' + (pg === state.sc02.page ? " is-active" : "") + '" onclick="app.setSc02Page(' + pg + ')">' + pg + "</button>";
    }
    pageBtns += '<button type="button" class="page-btn" ' + (state.sc02.page >= totalPages ? "disabled" : "") + ' onclick="app.setSc02Page(' + (state.sc02.page + 1) + ')">&rsaquo;</button>';

    return '<div class="breadcrumb"><span class="breadcrumb-current">Scout / Calon Pemain Saya</span></div>' +
      '<div class="page-header-row"><div class="page-title-group"><h1 class="page-title">Calon Pemain Saya</h1><p class="page-subtitle">Daftar calon pemain yang ditugaskan kepada Anda untuk dipantau.</p></div></div>' +
      renderBanner() +
      '<div class="toolbar-row">' +
      '<div class="search-box" style="flex:1 1 250px">' + renderSearchIcon() + '<input id="sc02-search" class="input" type="text" placeholder="Cari nama calon pemain atau tim asal" value="' + escapeHtml(state.sc02.search) + '" oninput="app.setSc02Filter(\'search\', this.value)" /></div>' +
      '<select class="select" style="width:auto;font-size:12.5px" onchange="app.setSc02Filter(\'pos\', this.value)"><option value="Semua">Posisi: Semua</option>' + POSITIONS.map(function (pos) { return '<option value="' + pos.code + '"' + (state.sc02.pos === pos.code ? " selected" : "") + ">Posisi: " + pos.code + "</option>"; }).join("") + "</select>" +
      '<select class="select" style="width:auto;font-size:12.5px" onchange="app.setSc02Filter(\'status\', this.value)"><option value="Semua">Laporan: Semua</option><option value="Dalam Proses"' + (state.sc02.status === "Dalam Proses" ? " selected" : "") + '>Laporan: Dalam Proses</option><option value="Selesai"' + (state.sc02.status === "Selesai" ? " selected" : "") + '>Laporan: Selesai</option><option value="Belum Ada"' + (state.sc02.status === "Belum Ada" ? " selected" : "") + '>Laporan: Belum Ada</option></select>' +
      '<select class="select" style="width:auto;font-size:12.5px" onchange="app.setSc02Filter(\'rek\', this.value)"><option value="Semua">Rekomendasi: Semua</option>' + GRADES.map(function (g) { return '<option value="' + g.code + '"' + (state.sc02.rek === g.code ? " selected" : "") + ">Grade " + g.code + "</option>"; }).join("") + '<option value="Belum Ada"' + (state.sc02.rek === "Belum Ada" ? " selected" : "") + '>Belum Ada</option></select>' +
      '<select class="select" style="width:auto;font-size:12.5px" onchange="app.setSc02Filter(\'sort\', this.value)"><option value="Terbaru">Urutkan: Terbaru</option><option value="Nama A-Z"' + (state.sc02.sort === "Nama A-Z" ? " selected" : "") + '>Urutkan: Nama A-Z</option></select>' +
      "</div>" +
      '<div class="table-wrap"><div class="table-scroll"><table class="data-table"><thead><tr><th>Calon Pemain</th><th>Tim Terakhir</th><th>Posisi</th><th>Pembaruan</th><th>Status Laporan</th><th>Rekomendasi</th><th>Aksi</th></tr></thead><tbody>' + rowsHtml + "</tbody></table></div></div>" +
      '<div class="pagination-bar"><div class="pagination-info">' + (total ? (start + 1) + "&ndash;" + (start + items.length) + " dari " + total + " calon pemain" : "Belum ada penugasan") + '</div><div class="pagination-controls">' + pageBtns + "</div></div>";
  }

  function renderSc02Detail() {
    var p = getProspect();
    if (!p) return renderSc02List();
    var st = getProspectStats(p);
    var g = getGradeMeta(p.grade);
    var rekDesc = g ? g.desc + "." : "Belum ada rekomendasi untuk calon ini.";
    var physCount = countPhys(p);
    var summaryLine = (physCount === 5 ? "Profil lengkap" : "Profil " + physCount + "/5") + " &bull; " + ((p.gameLogs && p.gameLogs.length) || 0) + " laga &bull; " + ((p.media && p.media.length) || 0) + " media";

    return '<div class="breadcrumb"><span class="breadcrumb-link" onclick="app.navigate(\'sc02-list\')">Scout</span><span class="breadcrumb-sep">/</span><span class="breadcrumb-link" onclick="app.navigate(\'sc02-list\')">Calon Pemain Saya</span><span class="breadcrumb-sep">/</span><span class="breadcrumb-current">Detail Calon Pemain</span></div>' +
      '<div class="page-header-row"><div class="page-title-group"><div class="page-title-line">' + renderBackBtn("sc02-list") + '<h1 class="page-title">' + escapeHtml(p.name) + '</h1></div><p class="page-subtitle indented">' + escapeHtml(p.lastTeam) + " &bull; " + escapeHtml(p.positionLabel || p.position) + "</p></div>" +
      '<div class="page-actions"><button type="button" class="btn btn-outline" onclick="app.navigate(\'sc01-ringkasan\', \'' + p.id + '\')">Buka Laporan Scout</button>' +
      '<button type="button" class="btn btn-outline" onclick="app.startCompareWith(\'' + p.id + '\')">Bandingkan Pemain</button>' +
      '<button type="button" class="btn btn-orange" onclick="app.navigate(\'sc04-form\', \'' + p.id + '\')">Beri Rekomendasi</button></div></div>' +
      renderBanner() +
      '<div class="detail-top-grid">' +
      '<div class="card"><h2 class="card-title">Identitas dan Profil Awal</h2><p class="card-subtitle">Data penugasan dari pelatih</p>' +
      '<div style="display:flex;align-items:center;gap:16px;margin-top:16px">' + renderAvatarHtml(p, "is-lg") + '<div><div style="font-size:17px;font-weight:700">' + escapeHtml(p.name) + '</div><div class="muted-helper">' + escapeHtml(p.lastTeam) + "</div></div></div>" +
      '<div class="detail-kv-grid">' +
      '<div><div class="kv-label">Scout Ditugaskan</div><div class="kv-value">' + escapeHtml(p.assignedScoutName || "Hibrizi Fathin") + "</div></div>" +
      '<div><div class="kv-label">Posisi</div><div class="kv-value">' + escapeHtml(p.positionLabel || p.position) + "</div></div>" +
      '<div><div class="kv-label">Tinggi badan</div><div class="kv-value">' + (p.heightCm ? p.heightCm + " cm" : "—") + "</div></div>" +
      '<div><div class="kv-label">Berat badan</div><div class="kv-value">' + (p.weightKg ? p.weightKg + " kg" : "—") + "</div></div>" +
      "</div>" +
      (p.coachNotes ? '<div class="alert-banner is-blue" style="margin-top:14px;margin-bottom:0"><div><div class="alert-title">Catatan Pelatih</div><div class="alert-desc">' + escapeHtml(p.coachNotes) + "</div></div></div>" : "") +
      "</div>" +
      '<div class="card"><h2 class="card-title" style="margin-bottom:8px">Status Pemantauan</h2>' +
      '<div class="status-row"><span class="kv-label">Pembaruan terakhir</span><span class="kv-value">' + escapeHtml(p.scoutUpdatedAt || "Baru ditugaskan") + "</span></div>" +
      '<div class="status-row"><div><div class="kv-label">Laporan scout</div><div class="muted-helper" style="margin-top:4px">' + summaryLine + "</div></div>" + getStatusPill(p.status) + "</div>" +
      '<div class="status-row"><div><div class="kv-label">Rekomendasi</div><div class="muted-helper" style="margin-top:4px">' + escapeHtml(rekDesc) + "</div></div>" + getGradePill(p.grade) + "</div>" +
      '<div style="margin-top:12px;background:#eefbf3;border:1px solid #bbf7d0;border-radius:8px;padding:10px 12px;display:flex;align-items:center;justify-content:space-between;gap:8px"><span style="font-size:12px;font-weight:600;color:#475263">Keputusan Pelatih</span>' + getDecisionPill(p.followUpStatus) + "</div>" +
      "</div></div>" +
      '<div class="card"><div class="card-header" style="margin-bottom:14px"><h2 class="card-title">Statistik Pemantauan</h2><span class="muted-helper">' + (st ? st.lagaCount + " laga tercatat" : "Belum ada data pertandingan") + "</span></div>" +
      '<div class="stat-grid-5">' +
      [["PPG", st ? fmtC(st.ppg) : "—"], ["RPG", st ? fmtC(st.rpg) : "—"], ["APG", st ? fmtC(st.apg) : "—"], ["FG%", st ? fmtC(st.fgPct) + "%" : "—"], ["3P%", st ? fmtC(st.tpPct) + "%" : "—"]].map(function (it) {
        return '<div class="stat-tile"><div class="stat-tile-label" style="font-weight:600">' + it[0] + '</div><div class="stat-tile-value is-navy">' + it[1] + "</div></div>";
      }).join("") + "</div></div>";
  }

  // --------------------------------------------------------------------------
  // SC01: DAFTAR LAPORAN, RINGKASAN, PROFIL (A02), STAT UMUM (03b), LAGA (A3/04b/04c), MEDIA (05b/A5)
  // --------------------------------------------------------------------------
  function renderSc01List() {
    var all = getAssignedProspects();
    var q = state.sc01.search.trim().toLowerCase();
    var filtered = all.filter(function (p) {
      if (q && p.name.toLowerCase().indexOf(q) === -1 && p.lastTeam.toLowerCase().indexOf(q) === -1) return false;
      if (state.sc01.status !== "Semua" && mapStatusLabel(p.status) !== state.sc01.status) return false;
      return true;
    });
    var perPage = 8;
    var total = filtered.length;
    var totalPages = Math.max(1, Math.ceil(total / perPage));
    if (state.sc01.page > totalPages) state.sc01.page = totalPages;
    var start = (state.sc01.page - 1) * perPage;
    var items = filtered.slice(start, start + perPage);

    var rowsHtml = items.map(function (p) {
      var pf = countPhys(p);
      var st = getProspectStats(p);
      var isNew = mapStatusLabel(p.status) === "Belum Ada";
      return "<tr>" +
        '<td><div class="cell-primary">' + escapeHtml(p.name) + '</div><div class="cell-sub">' + escapeHtml(p.lastTeam) + " &bull; " + escapeHtml(p.position) + "</div></td>" +
        "<td>" + (pf === 5 ? "Lengkap (5/5)" : "Sebagian (" + pf + "/5)") + "</td>" +
        "<td>" + (st ? "PPG " + fmtD(st.ppg) + " &bull; " + st.lagaCount + " Laga" : "Belum ada laga (0)") + "</td>" +
        "<td>" + ((p.media && p.media.length) || 0) + " Berkas</td>" +
        "<td>" + escapeHtml(p.scoutUpdatedAt || "Belum dimulai") + "</td>" +
        "<td>" + getStatusPill(p.status) + "</td>" +
        '<td><button type="button" class="btn ' + (isNew ? "btn-orange" : "btn-outline") + ' btn-sm" onclick="app.navigate(\'sc01-ringkasan\', \'' + p.id + '\')">' + (isNew ? "Buat Laporan" : "Kelola Laporan") + "</button></td>" +
        "</tr>";
    }).join("") || '<tr><td colspan="7"><div class="empty-state-box"><h3 class="empty-state-title">Laporan tidak ditemukan</h3></div></td></tr>';

    var pageBtns = '<button type="button" class="page-btn" ' + (state.sc01.page <= 1 ? "disabled" : "") + ' onclick="app.setSc01Page(' + (state.sc01.page - 1) + ')">&lsaquo;</button>';
    for (var pg = 1; pg <= Math.min(totalPages, 5); pg++) {
      pageBtns += '<button type="button" class="page-btn' + (pg === state.sc01.page ? " is-active" : "") + '" onclick="app.setSc01Page(' + pg + ')">' + pg + "</button>";
    }
    pageBtns += '<button type="button" class="page-btn" ' + (state.sc01.page >= totalPages ? "disabled" : "") + ' onclick="app.setSc01Page(' + (state.sc01.page + 1) + ')">&rsaquo;</button>';

    return '<div class="breadcrumb"><span class="breadcrumb-current">Scout / Laporan Scout</span></div>' +
      '<div class="page-header-row"><div class="page-title-group"><h1 class="page-title">Daftar Laporan Scout</h1><p class="page-subtitle">Periksa profil, statistik pertandingan, dan media setiap calon pemain.</p></div></div>' +
      renderBanner() +
      '<div class="toolbar-row"><div class="search-box">' + renderSearchIcon() + '<input id="sc01-search" class="input" type="text" placeholder="Cari nama calon pemain atau tim asal" value="' + escapeHtml(state.sc01.search) + '" oninput="app.setSc01Filter(\'search\', this.value)" /></div>' +
      '<select class="select" style="width:220px" onchange="app.setSc01Filter(\'status\', this.value)"><option value="Semua">Status Laporan: Semua</option><option value="Dalam Proses"' + (state.sc01.status === "Dalam Proses" ? " selected" : "") + '>Dalam Proses</option><option value="Selesai"' + (state.sc01.status === "Selesai" ? " selected" : "") + '>Selesai</option><option value="Belum Ada"' + (state.sc01.status === "Belum Ada" ? " selected" : "") + '>Belum Ada</option></select></div>' +
      '<div class="table-wrap"><div class="table-scroll"><table class="data-table"><thead><tr><th>Calon pemain dan asal</th><th>Profil &amp; fisik</th><th>Statistik dan laga</th><th>Media</th><th>Pembaruan</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' + rowsHtml + "</tbody></table></div></div>" +
      '<div class="pagination-bar"><div class="pagination-info">' + (total ? (start + 1) + "&ndash;" + (start + items.length) + " dari " + total + " laporan calon pemain" : "0 laporan") + '</div><div class="pagination-controls">' + pageBtns + "</div></div>";
  }

  function renderSc01Ringkasan() {
    var p = getProspect();
    if (!p) return renderSc01List();
    var st = getProspectStats(p);
    var doneBtn = p.status === "completed"
      ? '<span class="pill pill-green" style="height:36px;padding:0 16px;font-size:13px">&#10003; Laporan Selesai</span>'
      : '<button type="button" class="btn btn-orange" onclick="app.markComplete(\'' + p.id + '\')">Tandai Laporan Selesai</button>';

    return '<div class="breadcrumb"><span class="breadcrumb-link" onclick="app.navigate(\'sc01-list\')">Scout / Laporan Scout</span><span class="breadcrumb-sep">/</span><span class="breadcrumb-current">' + escapeHtml(p.name) + "</span></div>" +
      '<div class="page-header-row"><div class="page-title-line">' + renderBackBtn("sc01-list") + '<h1 class="page-title">Laporan Scout: ' + escapeHtml(p.name) + '</h1></div><div class="page-actions">' + doneBtn + "</div></div>" +
      renderSc01Tabs("sc01-ringkasan", p) + renderBanner() +
      '<div class="card"><div style="display:flex;align-items:center;justify-content:space-between;gap:16px;padding-bottom:18px;border-bottom:1px solid var(--border-light)">' +
      '<div style="display:flex;align-items:center;gap:16px">' + renderAvatarHtml(p, "is-navy") + '<div><div style="font-size:17px;font-weight:700">' + escapeHtml(p.name) + '</div><div class="muted-helper">' + escapeHtml(p.lastTeam) + " &bull; " + escapeHtml(p.positionLabel || p.position) + "</div></div></div>" +
      '<button type="button" class="btn btn-outline" onclick="app.navigate(\'sc01-profil\', \'' + p.id + '\')">Lengkapi Profil</button></div>' +
      '<div class="stat-grid-5" style="margin-top:16px">' +
      '<div><div class="kv-label">Tinggi badan</div><div style="font-size:17px;font-weight:700;margin-top:4px">' + (p.heightCm ? p.heightCm + " cm" : "—") + "</div></div>" +
      '<div><div class="kv-label">Berat badan</div><div style="font-size:17px;font-weight:700;margin-top:4px">' + (p.weightKg ? p.weightKg + " kg" : "—") + "</div></div>" +
      '<div><div class="kv-label">Rentang lengan</div><div style="font-size:17px;font-weight:700;margin-top:4px">' + (p.wingspanCm ? p.wingspanCm + " cm" : "—") + "</div></div>" +
      '<div><div class="kv-label">Kecepatan lari</div><div style="font-size:17px;font-weight:700;margin-top:4px">' + (p.sprintSec ? fmtC(p.sprintSec) + " detik" : "—") + "</div></div>" +
      '<div><div class="kv-label">Loncatan maksimal</div><div style="font-size:17px;font-weight:700;margin-top:4px">' + (p.verticalCm ? p.verticalCm + " cm" : "—") + "</div></div>" +
      "</div></div>" +
      '<div class="card"><div class="card-header"><div><h2 class="card-title">Ringkasan Statistik Umum</h2><p class="card-subtitle">' + (st ? "Berdasarkan " + st.lagaCount + " laga yang tercatat" : "Belum ada pertandingan atau rekap umum") + '</p></div><div class="page-actions"><button type="button" class="btn btn-outline btn-sm" onclick="app.navigate(\'sc01-stat-laga\', \'' + p.id + '\')">Statistik per Laga (' + ((p.gameLogs && p.gameLogs.length) || 0) + ')</button><button type="button" class="btn btn-outline btn-sm" onclick="app.navigate(\'sc01-stat-umum\', \'' + p.id + '\')">Lihat 15 Metrik Umum</button></div></div>' +
      '<div class="stat-grid-3">' +
      [["PPG", "Poin per laga", st ? fmtC(st.ppg) : "—"], ["RPG", "Rebound per laga", st ? fmtC(st.rpg) : "—"], ["APG", "Assist per laga", st ? fmtC(st.apg) : "—"], ["FG%", "Akurasi tembakan", st ? fmtC(st.fgPct) + "%" : "—"], ["3P%", "Tembakan tiga poin", st ? fmtC(st.tpPct) + "%" : "—"], ["FT%", "Lemparan bebas", st ? fmtC(st.ftPct) + "%" : "—"]].map(function (m) {
        return '<div class="stat-tile"><div class="stat-tile-head"><span class="stat-tile-code">' + m[0] + '</span><span class="stat-tile-label">' + m[1] + '</span></div><div class="stat-tile-value">' + m[2] + "</div></div>";
      }).join("") + "</div></div>";
  }

  function initProfileForm() {
    var p = getProspect();
    if (!p) return;
    var src = p.profileDraft || {
      name: p.name, lastTeam: p.lastTeam, position: p.position,
      gender: p.gender || "Laki-laki",
      photoUrl: p.photoUrl || "",
      heightCm: p.heightCm != null ? String(p.heightCm) : "",
      weightKg: p.weightKg != null ? String(p.weightKg) : "",
      wingspanCm: p.wingspanCm != null ? String(p.wingspanCm) : "",
      sprintSec: p.sprintSec != null ? fmtC(p.sprintSec) : "",
      verticalCm: p.verticalCm != null ? String(p.verticalCm) : ""
    };
    state.profileForm = JSON.parse(JSON.stringify(src));
    state.isProfileDirty = false;
  }

  function renderAvatarHtml(p, extraCls, customUrl) {
    var src = customUrl !== undefined ? customUrl : (p.photoUrl || "");
    var cls = "player-avatar" + (extraCls ? " " + extraCls : "");
    if (src) {
      return '<div class="' + cls + '" style="overflow:hidden;padding:0;"><img src="' + escapeHtml(src) + '" alt="' + escapeHtml(p.name) + '" style="width:100%;height:100%;object-fit:cover;display:block;" /></div>';
    }
    return '<div class="' + cls + '">' + escapeHtml(getInitials(p.name)) + '</div>';
  }

  function renderSc01Profil() {
    var p = getProspect();
    if (!p) return renderSc01List();
    if (!state.profileForm) initProfileForm();
    var f = state.profileForm;

    return '<div class="breadcrumb"><span class="breadcrumb-link" onclick="app.navigate(\'sc01-ringkasan\', \'' + p.id + '\')">' + escapeHtml(p.name) + '</span><span class="breadcrumb-sep">/</span><span class="breadcrumb-current">Profil Calon Pemain</span></div>' +
      '<div class="page-header-row"><div class="page-title-line">' + renderBackBtn("sc01-ringkasan", p.id) + '<h1 class="page-title">Profil Calon Pemain</h1></div></div>' +
      renderSc01Tabs("sc01-profil", p) +
      (p.profileDraft ? '<div class="alert-banner is-blue"><div><div class="alert-title">Draf perubahan profil dimuat</div><div class="alert-desc">Anda sedang melanjutkan draf yang tersimpan sebelumnya.</div></div></div>' : "") +
      renderBanner() +
      '<div class="card"><h2 class="card-title" style="margin-bottom:16px">Identitas Calon Pemain</h2>' +
      '<div style="display:flex;gap:22px;align-items:flex-start;flex-wrap:wrap;">' +
      '<div style="display:flex;flex-direction:column;align-items:center;gap:10px;width:96px;flex-shrink:0;">' +
      renderAvatarHtml(p, "is-lg", f.photoUrl) +
      '<input id="prof-photo-input" type="file" accept="image/jpeg,image/png,image/webp" style="display:none" onchange="app.pickProfPhoto(this.files && this.files[0])" />' +
      '<button type="button" class="btn btn-outline btn-sm" style="width:100%;" onclick="document.getElementById(\'prof-photo-input\').click()">Ganti Foto</button>' +
      (f.photoUrl ? '<button type="button" style="background:none;border:0;color:var(--slate-500);font-size:11px;cursor:pointer;padding:0;" onclick="app.clearProfPhoto()">Hapus foto</button>' : '') +
      '</div>' +
      '<div class="form-grid-2" style="flex:1;min-width:260px;">' +
      '<div class="field-group"><label class="field-label">Nama lengkap *</label><input class="input" value="' + escapeHtml(f.name) + '" oninput="app.updProf(\'name\', this.value)" /></div>' +
      '<div class="field-group"><label class="field-label">Tim terakhir / asal *</label><input class="input" value="' + escapeHtml(f.lastTeam) + '" oninput="app.updProf(\'lastTeam\', this.value)" /></div>' +
      '<div class="field-group"><label class="field-label">Jenis kelamin *</label><div class="segmented-toggle">' +
      '<button type="button" class="seg-btn' + (f.gender === "Laki-laki" ? " is-selected" : "") + '" onclick="app.setProfGender(\'Laki-laki\')">Laki-laki</button>' +
      '<button type="button" class="seg-btn' + (f.gender === "Perempuan" ? " is-selected" : "") + '" onclick="app.setProfGender(\'Perempuan\')">Perempuan</button>' +
      '</div></div>' +
      '<div class="field-group"><label class="field-label">Posisi bermain *</label><select class="select" onchange="app.updProf(\'position\', this.value)">' + POSITIONS.map(function (pos) { return '<option value="' + pos.code + '"' + (f.position === pos.code ? " selected" : "") + ">" + pos.label + "</option>"; }).join("") + "</select></div>" +
      '</div></div></div>' +
      '<div class="card"><h2 class="card-title">Pengukuran Fisik</h2><p class="card-subtitle" style="margin-bottom:16px">Gunakan hasil pengukuran terakhir saat pemantauan.</p><div class="form-grid-5">' +
      '<div class="field-group"><label class="field-label">Tinggi badan (cm)</label><input class="input" value="' + escapeHtml(f.heightCm) + '" oninput="app.updProf(\'heightCm\', this.value)" /></div>' +
      '<div class="field-group"><label class="field-label">Berat badan (kg)</label><input class="input" value="' + escapeHtml(f.weightKg) + '" oninput="app.updProf(\'weightKg\', this.value)" /></div>' +
      '<div class="field-group"><label class="field-label">Rentang lengan (cm)</label><input class="input" value="' + escapeHtml(f.wingspanCm) + '" oninput="app.updProf(\'wingspanCm\', this.value)" /></div>' +
      '<div class="field-group"><label class="field-label">Waktu lari (detik)</label><input class="input" value="' + escapeHtml(f.sprintSec) + '" oninput="app.updProf(\'sprintSec\', this.value)" /></div>' +
      '<div class="field-group"><label class="field-label">Loncatan (cm)</label><input class="input" value="' + escapeHtml(f.verticalCm) + '" oninput="app.updProf(\'verticalCm\', this.value)" /></div>' +
      "</div></div>" +
      '<div class="footer-actions-right"><button type="button" class="btn btn-outline-slate" onclick="app.cancelProf()">Batal</button><button type="button" class="btn btn-orange" onclick="app.saveProf()">Simpan Profil</button></div>';
  }

  function openProfileCancelModal(onAfter) {
    window._profNext = onAfter || null;
    showModal('<h3 class="modal-title" id="modal-title">Batalkan perubahan profil?</h3><p class="modal-body">Perubahan profil belum disimpan. Simpan sebagai draf untuk melanjutkan nanti, atau buang perubahan yang baru dibuat.</p><div class="modal-actions"><button type="button" class="btn btn-danger-soft" onclick="app.discardProf()">Buang Perubahan</button><button type="button" class="btn btn-outline-slate" onclick="app.draftProf()">Simpan sebagai Draf</button><button type="button" class="btn btn-navy" onclick="app.closeModal()">Lanjutkan Mengisi</button></div>');
  }

  function renderSc01StatUmum() {
    var p = getProspect();
    if (!p) return renderSc01List();
    var st = getProspectStats(p);
    return '<div class="breadcrumb"><span class="breadcrumb-link" onclick="app.navigate(\'sc01-ringkasan\', \'' + p.id + '\')">' + escapeHtml(p.name) + '</span><span class="breadcrumb-sep">/</span><span class="breadcrumb-current">Statistik Umum</span></div>' +
      '<div class="page-header-row"><div class="page-title-line">' + renderBackBtn("sc01-ringkasan", p.id) + '<h1 class="page-title">Statistik Umum</h1></div>' +
      '<div class="page-actions"><button type="button" class="btn btn-outline" onclick="app.navigate(\'sc01-stat-laga\', \'' + p.id + '\')">+ Catat Laga Live</button><button type="button" class="btn btn-orange" onclick="app.navigate(\'sc01-stat-umum-edit\', \'' + p.id + '\')">Edit Statistik Umum</button></div></div>' +
      renderSc01Tabs("sc01-stat-umum", p) + renderBanner() +
      '<div class="card"><div class="card-header"><div><h2 class="card-title">Kontribusi per pertandingan</h2><p class="card-subtitle">Rata-rata 15 metrik yang disinkronkan ke Dashboard Pelatih.</p></div><span class="pill pill-navy-soft">' + (st ? st.lagaCount + " laga tercatat" : "0 laga") + '</span></div><div class="stat-grid-6">' +
      [["PPG", st ? fmtC(st.ppg) : "—"], ["RPG", st ? fmtC(st.rpg) : "—"], ["APG", st ? fmtC(st.apg) : "—"], ["BPG", st ? fmtC(st.bpg) : "—"], ["SPG", st ? fmtC(st.spg) : "—"], ["TPG", st ? fmtC(st.tpg) : "—"]].map(function (c) {
        return '<div class="stat-tile"><div class="stat-tile-label" style="font-weight:600">' + c[0] + '</div><div class="stat-tile-value is-navy">' + c[1] + "</div></div>";
      }).join("") + "</div></div>" +
      '<div class="card"><h2 class="card-title" style="margin-bottom:14px">Efektivitas Tembakan</h2><div class="table-wrap"><table class="data-table"><thead><tr><th>Jenis tembakan</th><th>Masuk / Laga</th><th>Percobaan / Laga</th><th>Akurasi</th></tr></thead><tbody>' +
      '<tr><td class="cell-primary">Lemparan bebas (FT)</td><td>' + (st ? fmtC(st.ft) : "—") + "</td><td>" + (st ? fmtC(st.fta) : "—") + '</td><td style="font-weight:700;color:var(--navy-500)">' + (st ? fmtC(st.ftPct) + "%" : "—") + "</td></tr>" +
      '<tr><td class="cell-primary">Tembakan lapangan (FG)</td><td>' + (st ? fmtC(st.fg) : "—") + "</td><td>" + (st ? fmtC(st.fga) : "—") + '</td><td style="font-weight:700;color:var(--navy-500)">' + (st ? fmtC(st.fgPct) + "%" : "—") + "</td></tr>" +
      '<tr><td class="cell-primary">Tiga angka (3P)</td><td>' + (st ? fmtC(st.tp) : "—") + "</td><td>" + (st ? fmtC(st.tpa) : "—") + '</td><td style="font-weight:700;color:var(--navy-500)">' + (st ? fmtC(st.tpPct) + "%" : "—") + "</td></tr>" +
      "</tbody></table></div></div>";
  }

  function renderSc01StatUmumEdit() {
    var p = getProspect();
    if (!p) return renderSc01List();
    var st = getProspectStats(p) || { ppg: 0, rpg: 0, apg: 0, bpg: 0, spg: 0, tpg: 0, ft: 0, fta: 0, fg: 0, fga: 0, tp: 0, tpa: 0, ftPct: 0, fgPct: 0, tpPct: 0 };
    return '<div class="breadcrumb"><span class="breadcrumb-link" onclick="app.navigate(\'sc01-stat-umum\', \'' + p.id + '\')">Statistik Umum</span><span class="breadcrumb-sep">/</span><span class="breadcrumb-current">Edit</span></div>' +
      '<div class="page-header-row"><div class="page-title-line">' + renderBackBtn("sc01-stat-umum", p.id) + '<h1 class="page-title">Lengkapi Statistik Umum</h1></div></div>' +
      renderSc01Tabs("sc01-stat-umum", p) +
      '<div class="card"><h2 class="card-title" style="margin-bottom:14px">Rata-rata per pertandingan</h2><div class="form-grid-6">' +
      '<div class="field-group"><label class="field-label">PPG</label><input id="eu-ppg" class="input" type="text" inputmode="decimal" value="' + fmtC(st.ppg) + '" oninput="this.value=this.value.replace(/[^0-9.,]/g,\'\')" /></div>' +
      '<div class="field-group"><label class="field-label">RPG</label><input id="eu-rpg" class="input" type="text" inputmode="decimal" value="' + fmtC(st.rpg) + '" oninput="this.value=this.value.replace(/[^0-9.,]/g,\'\')" /></div>' +
      '<div class="field-group"><label class="field-label">APG</label><input id="eu-apg" class="input" type="text" inputmode="decimal" value="' + fmtC(st.apg) + '" oninput="this.value=this.value.replace(/[^0-9.,]/g,\'\')" /></div>' +
      '<div class="field-group"><label class="field-label">BPG</label><input id="eu-bpg" class="input" type="text" inputmode="decimal" value="' + fmtC(st.bpg) + '" oninput="this.value=this.value.replace(/[^0-9.,]/g,\'\')" /></div>' +
      '<div class="field-group"><label class="field-label">SPG</label><input id="eu-spg" class="input" type="text" inputmode="decimal" value="' + fmtC(st.spg) + '" oninput="this.value=this.value.replace(/[^0-9.,]/g,\'\')" /></div>' +
      '<div class="field-group"><label class="field-label">TPG</label><input id="eu-tpg" class="input" type="text" inputmode="decimal" value="' + fmtC(st.tpg) + '" oninput="this.value=this.value.replace(/[^0-9.,]/g,\'\')" /></div>' +
      "</div></div>" +
      '<div class="card"><h2 class="card-title" style="margin-bottom:14px">Efektivitas Tembakan</h2><div class="form-grid-3" style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px">' +
      '<div class="field-group"><label class="field-label">FT Masuk</label><input id="eu-ft" class="input" type="text" inputmode="decimal" value="' + fmtC(st.ft) + '" oninput="this.value=this.value.replace(/[^0-9.,]/g,\'\')" /></div><div class="field-group"><label class="field-label">FTA</label><input id="eu-fta" class="input" type="text" inputmode="decimal" value="' + fmtC(st.fta) + '" oninput="this.value=this.value.replace(/[^0-9.,]/g,\'\')" /></div><div class="field-group"><label class="field-label">FT% (auto)</label><input class="input is-readonly-auto" readonly value="' + fmtC(st.ftPct) + '%" /></div>' +
      '<div class="field-group"><label class="field-label">FG Masuk</label><input id="eu-fg" class="input" type="text" inputmode="decimal" value="' + fmtC(st.fg) + '" oninput="this.value=this.value.replace(/[^0-9.,]/g,\'\')" /></div><div class="field-group"><label class="field-label">FGA</label><input id="eu-fga" class="input" type="text" inputmode="decimal" value="' + fmtC(st.fga) + '" oninput="this.value=this.value.replace(/[^0-9.,]/g,\'\')" /></div><div class="field-group"><label class="field-label">FG% (auto)</label><input class="input is-readonly-auto" readonly value="' + fmtC(st.fgPct) + '%" /></div>' +
      '<div class="field-group"><label class="field-label">3P Masuk</label><input id="eu-tp" class="input" type="text" inputmode="decimal" value="' + fmtC(st.tp) + '" oninput="this.value=this.value.replace(/[^0-9.,]/g,\'\')" /></div><div class="field-group"><label class="field-label">3PA</label><input id="eu-tpa" class="input" type="text" inputmode="decimal" value="' + fmtC(st.tpa) + '" oninput="this.value=this.value.replace(/[^0-9.,]/g,\'\')" /></div><div class="field-group"><label class="field-label">3P% (auto)</label><input class="input is-readonly-auto" readonly value="' + fmtC(st.tpPct) + '%" /></div>' +
      "</div></div>" +
      '<div class="footer-actions-right"><button type="button" class="btn btn-outline-slate" onclick="app.navigate(\'sc01-stat-umum\', \'' + p.id + '\')">Batal</button><button type="button" class="btn btn-orange" onclick="app.saveStatUmum()">Simpan Statistik Umum</button></div>';
  }

  function renderSc01StatLaga() {
    var p = getProspect();
    if (!p) return renderSc01List();
    var h = state.matchHeader;
    var err = state.matchHeaderErr || {};
    var logs = p.gameLogs || [];
    var act = logs[state.selectedMatchIdx] || logs[0];

    var rows = logs.map(function (gm, i) {
      var opp = String(gm.opponent || "").replace(/^vs\s+/i, "");
      return '<tr class="' + (i === state.selectedMatchIdx ? "is-selected-row" : "") + '"><td>' + escapeHtml(gm.date) + '</td><td class="cell-primary">' + escapeHtml(opp) + "</td><td>" + escapeHtml(gm.tempat || "GOR Klebengan") + "</td><td>" + escapeHtml(gm.type || "Turnamen") + '</td><td style="font-weight:700">' + gm.pts + "</td><td>" + gm.reb + "</td><td>" + gm.ast + "</td><td>" + fmtD(gm.fgPct) + '%</td><td><button type="button" class="link-action" onclick="app.selMatch(' + i + ')">Lihat Detail</button></td></tr>';
    }).join("") || '<tr><td colspan="9"><div class="empty-state-box" style="padding:24px"><div class="empty-state-title" style="font-size:14px">Belum ada pertandingan</div></div></td></tr>';

    return '<div class="breadcrumb"><span class="breadcrumb-link" onclick="app.navigate(\'sc01-ringkasan\', \'' + p.id + '\')">' + escapeHtml(p.name) + '</span><span class="breadcrumb-sep">/</span><span class="breadcrumb-current">Statistik per Pertandingan</span></div>' +
      '<div class="page-header-row"><div class="page-title-line">' + renderBackBtn("sc01-ringkasan", p.id) + '<h1 class="page-title">Statistik per Pertandingan</h1></div></div>' +
      renderSc01Tabs("sc01-stat-laga", p) + renderBanner() +
      (Object.keys(err).length ? '<div class="alert-banner is-red"><div><div class="alert-title">Pertandingan belum dapat disimpan</div><div class="alert-desc">Lengkapi kolom bertanda merah. Isian yang sudah terisi tetap tersimpan.</div></div></div>' : "") +
      '<div class="card"><h2 class="card-title">Tambah Pertandingan Pantauan</h2><p class="card-subtitle" style="margin-bottom:14px">Isi identitas laga, lalu pilih pencatatan langsung (ST01) atau input manual.</p>' +
      '<div class="form-grid-4">' +
      '<div class="field-group"><label class="field-label">Tanggal *</label><input class="input' + (err.tanggal ? " is-error" : "") + '" placeholder="cth: 25 Nov 2026" value="' + escapeHtml(h.tanggal) + '" oninput="app.updMatchHead(\'tanggal\', this.value, this)" />' + (err.tanggal ? '<div class="field-error-text">Tanggal wajib diisi.</div>' : "") + "</div>" +
      '<div class="field-group"><label class="field-label">Tim lawan *</label><input class="input' + (err.lawan ? " is-error" : "") + '" placeholder="Nama tim lawan" value="' + escapeHtml(h.lawan) + '" oninput="app.updMatchHead(\'lawan\', this.value, this)" />' + (err.lawan ? '<div class="field-error-text">Tim lawan wajib diisi.</div>' : "") + "</div>" +
      '<div class="field-group"><label class="field-label">Tempat (GOR) *</label><input class="input' + (err.tempat ? " is-error" : "") + '" placeholder="Nama GOR" value="' + escapeHtml(h.tempat) + '" oninput="app.updMatchHead(\'tempat\', this.value, this)" />' + (err.tempat ? '<div class="field-error-text">Tempat wajib diisi.</div>' : "") + "</div>" +
      '<div class="field-group"><label class="field-label">Jenis *</label><select class="select" onchange="app.updMatchHead(\'jenis\', this.value)"><option value="Turnamen">Turnamen</option><option value="Liga">Liga</option><option value="Friendly">Friendly</option></select></div>' +
      '</div><div class="footer-actions-right"><button type="button" class="btn btn-outline" onclick="app.startMatch(\'manual\')">+ Input Statistik Manual</button><button type="button" class="btn btn-orange" onclick="app.startMatch(\'live\')">Catat Live Saat Laga</button></div></div>' +
      '<div class="card"><h2 class="card-title" style="margin-bottom:14px">Riwayat Pertandingan</h2><div class="table-wrap"><div class="table-scroll"><table class="data-table"><thead><tr><th>Tanggal</th><th>Lawan</th><th>Tempat</th><th>Jenis</th><th>PTS</th><th>REB</th><th>AST</th><th>FG%</th><th>Aksi</th></tr></thead><tbody>' + rows + "</tbody></table></div></div></div>" +
      (act ? '<div class="card"><div class="card-header"><div><div style="font-size:15px;font-weight:700">' + escapeHtml(act.opponent) + " / " + escapeHtml(act.date) + "</div></div></div><div style=\"font-size:13px\">" + act.pts + " poin &bull; " + act.reb + " rebound &bull; " + act.ast + " assist &bull; " + (act.blk || 0) + " block &bull; " + (act.stl || 0) + " steal &bull; " + (act.to || 0) + " turnover &bull; " + (act.mp || 30) + " menit</div><div style=\"font-size:12.5px;color:var(--slate-600);margin-top:8px\">FG " + fmtD(act.fgPct) + "% &nbsp;&bull;&nbsp; 3P " + fmtD(act.tpPct) + "% &nbsp;&bull;&nbsp; FT " + fmtD(act.ftPct) + "%</div></div>" : "");
  }

  function renderSc01LiveSt01() {
    var p = getProspect();
    var ls = state.liveSession;
    if (!p || !ls) return renderSc01StatLaga();
    var s = ls.stats;
    var last = ls.events[ls.events.length - 1];
    return '<div class="breadcrumb"><span class="breadcrumb-current">Scout / Pencatatan Live Laga ST01</span></div>' +
      '<div class="page-header-row"><div class="page-title-line">' + renderBackBtn("sc01-stat-laga", p.id) + '<h1 class="page-title">Pencatatan Live Laga Pantauan</h1></div><button type="button" class="btn btn-orange" onclick="app.finishLive()">Akhiri &amp; Simpan ke Laporan</button></div>' +
      '<div class="live-banner"><div><span class="live-badge"><span class="live-dot"></span> LIVE</span><div class="live-player-line">' + escapeHtml(p.name) + " &middot; " + escapeHtml(p.position) + '</div></div><div><div class="live-match-opponent">' + escapeHtml(ls.meta.lawan) + '</div><div class="live-match-meta">' + escapeHtml(ls.meta.tempat) + " &bull; " + escapeHtml(ls.meta.jenis) + "</div></div></div>" +
      '<div class="card"><div class="stat-grid-6"><div class="stat-tile"><div class="stat-tile-label">Poin</div><div class="stat-tile-value is-navy">' + s.pts + '</div></div><div class="stat-tile"><div class="stat-tile-label">Rebound</div><div class="stat-tile-value is-navy">' + s.reb + '</div></div><div class="stat-tile"><div class="stat-tile-label">Assist</div><div class="stat-tile-value is-navy">' + s.ast + '</div></div><div class="stat-tile"><div class="stat-tile-label">FG</div><div class="stat-tile-value is-navy">' + s.fg + "/" + s.fga + '</div></div><div class="stat-tile"><div class="stat-tile-label">3P</div><div class="stat-tile-value is-navy">' + s.tp + "/" + s.tpa + '</div></div><div class="stat-tile"><div class="stat-tile-label">FT</div><div class="stat-tile-value is-navy">' + s.ft + "/" + s.fta + "</div></div></div></div>" +
      '<div class="st01-action-grid"><div class="card" style="margin:0"><h2 class="card-title" style="margin-bottom:12px">Tembakan</h2><div class="st01-btn-grid"><button type="button" class="st01-pad-btn is-shot-hit" onclick="app.liveEv(\'ft_hit\')">+1 FT Masuk</button><button type="button" class="st01-pad-btn is-shot-hit" onclick="app.liveEv(\'fg_hit\')">+2 FG Masuk</button><button type="button" class="st01-pad-btn is-shot-hit" onclick="app.liveEv(\'tp_hit\')">+3 3P Masuk</button><button type="button" class="st01-pad-btn is-shot-miss" onclick="app.liveEv(\'ft_miss\')">FT Gagal</button><button type="button" class="st01-pad-btn is-shot-miss" onclick="app.liveEv(\'fg_miss\')">FG Gagal</button><button type="button" class="st01-pad-btn is-shot-miss" onclick="app.liveEv(\'tp_miss\')">3P Gagal</button></div></div>' +
      '<div class="card" style="margin:0"><h2 class="card-title" style="margin-bottom:12px">Kontribusi dan pelanggaran</h2><div class="st01-btn-grid"><button type="button" class="st01-pad-btn is-contrib" onclick="app.liveEv(\'reb\')">+1 Rebound</button><button type="button" class="st01-pad-btn is-contrib" onclick="app.liveEv(\'ast\')">+1 Assist</button><button type="button" class="st01-pad-btn is-contrib" onclick="app.liveEv(\'stl\')">+1 Steal</button><button type="button" class="st01-pad-btn is-contrib" onclick="app.liveEv(\'blk\')">+1 Block</button><button type="button" class="st01-pad-btn is-contrib" onclick="app.liveEv(\'to\')">+1 Turnover</button><button type="button" class="st01-pad-btn is-contrib" onclick="app.liveEv(\'foul\')">+1 Foul</button></div></div></div>' +
      '<div class="card" style="display:flex;align-items:center;justify-content:space-between"><div><strong>Kejadian terakhir</strong><div class="muted-helper">' + (last ? "#" + last.no + " &bull; " + escapeHtml(last.label) : "Belum ada kejadian.") + '</div></div><button type="button" class="btn btn-outline-slate" ' + (!last ? "disabled" : "") + ' onclick="app.undoLive()">' + (last ? "Batalkan Event #" + last.no : "Batalkan Event") + "</button></div>";
  }

  function renderSc01ManualMatch() {
    var p = getProspect();
    var meta = state.pendingManualMeta, m = state.manualMatch;
    if (!p || !meta || !m) return renderSc01StatLaga();
    return '<div class="breadcrumb"><span class="breadcrumb-current">Scout / Input Statistik Laga Manual</span></div>' +
      '<div class="page-header-row"><div class="page-title-group"><div class="page-title-line">' + renderBackBtn("sc01-stat-laga", p.id) + '<h1 class="page-title">Input Statistik Laga Manual</h1></div><p class="page-subtitle indented">' + escapeHtml(meta.lawan) + " &bull; " + escapeHtml(meta.tanggal) + " &bull; " + escapeHtml(meta.tempat) + "</p></div></div>" +
      renderBanner() +
      '<div class="card"><div class="form-grid-4">' +
      '<div class="field-group"><label class="field-label">Poin</label><input class="input" type="number" min="0" step="1" inputmode="numeric" value="' + m.pts + '" onkeydown="if([\'e\',\'E\',\'+\',\'-\',\'.\',\',\'].indexOf(event.key)!==-1)event.preventDefault()" oninput="this.value=this.value.replace(/[^0-9]/g,\'\');app.updMM(\'pts\', this.value)" /></div>' +
      '<div class="field-group"><label class="field-label">Rebound</label><input class="input" type="number" min="0" step="1" inputmode="numeric" value="' + m.reb + '" onkeydown="if([\'e\',\'E\',\'+\',\'-\',\'.\',\',\'].indexOf(event.key)!==-1)event.preventDefault()" oninput="this.value=this.value.replace(/[^0-9]/g,\'\');app.updMM(\'reb\', this.value)" /></div>' +
      '<div class="field-group"><label class="field-label">Assist</label><input class="input" type="number" min="0" step="1" inputmode="numeric" value="' + m.ast + '" onkeydown="if([\'e\',\'E\',\'+\',\'-\',\'.\',\',\'].indexOf(event.key)!==-1)event.preventDefault()" oninput="this.value=this.value.replace(/[^0-9]/g,\'\');app.updMM(\'ast\', this.value)" /></div>' +
      '<div class="field-group"><label class="field-label">Durasi (menit)</label><input class="input" type="number" min="0" step="1" inputmode="numeric" value="' + m.mp + '" onkeydown="if([\'e\',\'E\',\'+\',\'-\',\'.\',\',\'].indexOf(event.key)!==-1)event.preventDefault()" oninput="this.value=this.value.replace(/[^0-9]/g,\'\');app.updMM(\'mp\', this.value)" /></div>' +
      '<div class="field-group"><label class="field-label">FT Masuk / FTA</label><div style="display:flex;gap:6px"><input class="input" type="number" min="0" step="1" inputmode="numeric" value="' + m.ft + '" onkeydown="if([\'e\',\'E\',\'+\',\'-\',\'.\',\',\'].indexOf(event.key)!==-1)event.preventDefault()" oninput="this.value=this.value.replace(/[^0-9]/g,\'\');app.updMM(\'ft\', this.value)" /><input class="input" type="number" min="0" step="1" inputmode="numeric" value="' + m.fta + '" onkeydown="if([\'e\',\'E\',\'+\',\'-\',\'.\',\',\'].indexOf(event.key)!==-1)event.preventDefault()" oninput="this.value=this.value.replace(/[^0-9]/g,\'\');app.updMM(\'fta\', this.value)" /></div></div>' +
      '<div class="field-group"><label class="field-label">FG Masuk / FGA</label><div style="display:flex;gap:6px"><input class="input" type="number" min="0" step="1" inputmode="numeric" value="' + m.fg + '" onkeydown="if([\'e\',\'E\',\'+\',\'-\',\'.\',\',\'].indexOf(event.key)!==-1)event.preventDefault()" oninput="this.value=this.value.replace(/[^0-9]/g,\'\');app.updMM(\'fg\', this.value)" /><input class="input" type="number" min="0" step="1" inputmode="numeric" value="' + m.fga + '" onkeydown="if([\'e\',\'E\',\'+\',\'-\',\'.\',\',\'].indexOf(event.key)!==-1)event.preventDefault()" oninput="this.value=this.value.replace(/[^0-9]/g,\'\');app.updMM(\'fga\', this.value)" /></div></div>' +
      '<div class="field-group"><label class="field-label">3P Masuk / 3PA</label><div style="display:flex;gap:6px"><input class="input" type="number" min="0" step="1" inputmode="numeric" value="' + m.tp + '" onkeydown="if([\'e\',\'E\',\'+\',\'-\',\'.\',\',\'].indexOf(event.key)!==-1)event.preventDefault()" oninput="this.value=this.value.replace(/[^0-9]/g,\'\');app.updMM(\'tp\', this.value)" /><input class="input" type="number" min="0" step="1" inputmode="numeric" value="' + m.tpa + '" onkeydown="if([\'e\',\'E\',\'+\',\'-\',\'.\',\',\'].indexOf(event.key)!==-1)event.preventDefault()" oninput="this.value=this.value.replace(/[^0-9]/g,\'\');app.updMM(\'tpa\', this.value)" /></div></div>' +
      "</div></div>" +
      '<div class="footer-actions-right"><button type="button" class="btn btn-outline-slate" onclick="app.navigate(\'sc01-stat-laga\', \'' + p.id + '\')">Batal</button><button type="button" class="btn btn-orange" onclick="app.saveMM()">Simpan Statistik Pertandingan</button></div>';
  }

  var SCOUT_PHOTOS = [
    "/scout/assets/foto_observasi_fisik.jpg",
    "/scout/assets/foto_aksi_basket.jpg"
  ];
  var SCOUT_YT_GAME = ["X4qNHd1_wgg", "UOg6Mf_Hg1Y"];
  var SCOUT_YT_ACTION = ["UOg6Mf_Hg1Y", "bWp6KcDu9-c", "bjzgqbQp_k0"];

  function extractYouTubeId(raw) {
    if (!raw || typeof raw !== "string") return "";
    var s = raw.trim();
    var m = s.match(/(?:youtube\.com\/(?:watch\?.*?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i);
    return m ? m[1] : "";
  }

  function formatFileSize(bytes) {
    if (!bytes || bytes <= 0) return "";
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  }

  function getMediaPreviewInfo(m, idx) {
    if (!m) return null;
    var i = idx || 0;
    var url = (m.url || "").trim();
    // Local uploaded video (blob URL or data:video)
    if (m.type === "video_local" || /^data:video\//i.test(url) || (/^blob:/i.test(url) && (m.type === "video_action" || m.type === "video_game"))) {
      return { kind: "video_local", src: url };
    }
    var ytId = m.youtubeId || extractYouTubeId(m.url) || extractYouTubeId(m.caption);
    if (ytId) {
      return {
        kind: "youtube",
        youtubeId: ytId,
        embedUrl: "https://www.youtube.com/embed/" + ytId + "?rel=0",
        watchUrl: "https://www.youtube.com/watch?v=" + ytId
      };
    }
    if (/^(https?:\/\/|\/scout\/assets\/|data:image\/|blob:)/i.test(url) && (m.type === "photo" || m.type === "image" || /\.(jpg|jpeg|png|webp)(\?.*)?$/i.test(url) || /^data:image\//i.test(url))) {
      return { kind: "photo", src: url };
    }
    var cat = (m.categoryLabel || m.kategori || "").toLowerCase();
    var isPhoto = m.type === "photo" || m.type === "image" || cat.indexOf("foto") !== -1;
    if (isPhoto) {
      var cap = (m.caption || m.nama || "").toLowerCase();
      var photoSrc = (cap.indexOf("aksi") !== -1 || cap.indexOf("shoot") !== -1 || cap.indexOf("game") !== -1)
        ? "/scout/assets/foto_aksi_basket.jpg"
        : (cap.indexOf("fisik") !== -1 || cap.indexOf("tinggi") !== -1 || cap.indexOf("postur") !== -1)
          ? "/scout/assets/foto_observasi_fisik.jpg"
          : SCOUT_PHOTOS[i % SCOUT_PHOTOS.length];
      return { kind: "photo", src: photoSrc };
    }
    var pool = m.type === "video_game" || cat.indexOf("pertandingan") !== -1 ? SCOUT_YT_GAME : SCOUT_YT_ACTION;
    var fallbackId = pool[i % pool.length];
    return {
      kind: "youtube",
      youtubeId: fallbackId,
      embedUrl: "https://www.youtube.com/embed/" + fallbackId + "?rel=0",
      watchUrl: "https://www.youtube.com/watch?v=" + fallbackId
    };
  }

  function renderMediaPreviewHtml(m, idx, isFullscreen) {
    var info = getMediaPreviewInfo(m, idx);
    if (!info) return "";
    var title = escapeHtml(m.caption || m.nama || "Media Pemantauan");
    var cls = "media-embed-frame" + (isFullscreen ? " is-fullscreen" : "");
    if (info.kind === "photo") {
      return '<div class="' + cls + '"><img src="' + escapeHtml(info.src) + '" alt="' + title + '" loading="lazy" /></div>' +
        '<div class="media-stage-meta"><span>Foto Observasi &middot; ' + escapeHtml(m.categoryLabel || m.kategori || "Media") + '</span><span>' + escapeHtml(m.badgeText || m.tanggal || "—") + '</span></div>';
    }
    if (info.kind === "video_local") {
      return '<div class="' + cls + '"><video src="' + escapeHtml(info.src) + '" controls playsinline></video></div>' +
        '<div class="media-stage-meta"><span>Video Lokal &middot; ' + escapeHtml(m.categoryLabel || m.kategori || "Media") + '</span><span>' + escapeHtml(m.badgeText || m.tanggal || "—") + '</span></div>';
    }
    return '<div class="' + cls + '"><iframe src="' + escapeHtml(info.embedUrl) + '" title="' + title + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>' +
      '<div class="media-stage-meta"><span>Video YouTube &middot; ' + escapeHtml(m.categoryLabel || m.kategori || "Media") + '</span><a class="media-yt-link" href="' + escapeHtml(info.watchUrl) + '" target="_blank" rel="noopener noreferrer">Buka di YouTube &#8599;</a></div>';
  }

  function renderSc01Media() {
    var p = getProspect();
    if (!p) return renderSc01List();
    var media = p.media || [];
    var actIdx = Math.min(state.selectedMediaIdx, Math.max(0, media.length - 1));
    var act = media[actIdx] || null;
    var mf = state.mediaForm;
    var listHtml = media.map(function (m, i) {
      var title = m.caption || m.nama || "Media Pemantauan";
      var cat = m.categoryLabel || m.kategori || "Media";
      var info = getMediaPreviewInfo(m, i);
      var thumbHtml = (info && info.kind === "photo")
        ? '<img class="media-thumb" src="' + escapeHtml(info.src) + '" alt="' + escapeHtml(title) + '" />'
        : (info && info.kind === "video_local")
          ? '<div class="media-thumb-yt" title="Video Lokal">MP4 &#9654;</div>'
          : '<div class="media-thumb-yt" title="Video YouTube">YT &#9654;</div>';
      return '<div class="media-item-row' + (i === actIdx ? " is-active" : "") + '"><div style="display:flex;align-items:center;gap:10px;min-width:0">' + thumbHtml + '<div style="min-width:0"><div style="font-weight:700;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + escapeHtml(title) + '</div><div class="muted-helper">' + escapeHtml(cat) + " &middot; " + escapeHtml(m.badgeText || m.tanggal || "—") + '</div></div></div><div style="display:flex;gap:8px;flex-shrink:0"><button type="button" class="btn btn-outline btn-sm" onclick="app.selMedia(' + i + ')">' + (info && info.kind === "photo" ? "Lihat" : "Putar") + '</button><button type="button" class="btn btn-danger-outline btn-sm" onclick="app.delMedia(' + i + ')">Hapus</button></div></div>';
    }).join("") || '<div class="muted-helper" style="padding:16px 0">Belum ada media tersimpan.</div>';

    var stageBody = act
      ? renderMediaPreviewHtml(act, actIdx, false)
      : '<div class="media-stage-center"><div style="font-size:12px;color:var(--slate-300)">Belum ada media untuk dipratinjau.</div></div>';

    var dropzoneContent = mf.isLocalFile
      ? '<div class="media-selected-file"><div style="min-width:0"><div style="font-weight:700;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + escapeHtml(mf.fileName) + '</div><div class="muted-helper">' + (mf.fileType === "video_local" ? "Video lokal" : "Foto lokal") + (mf.fileSize ? " &middot; " + escapeHtml(formatFileSize(mf.fileSize)) : "") + '</div></div><button type="button" class="btn btn-outline btn-sm" onclick="event.stopPropagation();app.clearLocalFile()">Ganti</button></div>'
      : '<div style="font-size:20px;line-height:1">&#128228;</div><div class="media-dropzone-title">Pilih Berkas dari Perangkat</div><div class="media-dropzone-sub">Seret &amp; lepas atau klik di sini (JPG, PNG, WEBP, MP4)</div>';

    return '<div class="breadcrumb"><span class="breadcrumb-link" onclick="app.navigate(\'sc01-ringkasan\', \'' + p.id + '\')">' + escapeHtml(p.name) + '</span><span class="breadcrumb-sep">/</span><span class="breadcrumb-current">Media Pemantauan</span></div>' +
      '<div class="page-header-row"><div class="page-title-line">' + renderBackBtn("sc01-ringkasan", p.id) + '<h1 class="page-title">Media Pemantauan</h1></div></div>' +
      renderSc01Tabs("sc01-media", p) +
      (state.mediaError ? '<div class="alert-banner is-red"><div><div class="alert-title">Unggahan gagal</div><div class="alert-desc">' + escapeHtml(state.mediaError.banner) + "</div></div></div>" : "") +
      renderBanner() +
      '<div class="media-layout"><div>' +
      '<div class="media-player-stage"><div class="media-stage-top"><div style="font-weight:700;font-size:13px">' + (act ? escapeHtml(act.caption || act.nama) : "Pratinjau Media") + "</div>" + (act ? '<button type="button" class="btn btn-outline btn-sm" onclick="app.openFullscreen()">Layar Penuh</button>' : "") + "</div>" +
      stageBody +
      '</div>' +
      '<div class="card"><h2 class="card-title" style="margin-bottom:12px">Media Tersimpan (' + media.length + ")</h2>" + listHtml + "</div></div>" +
      '<div class="card"><h2 class="card-title" style="margin-bottom:14px">Tambah Media</h2><div style="display:flex;flex-direction:column;gap:12px">' +
      '<div class="field-group"><label class="field-label">Kategori media *</label><select class="select" onchange="app.updMedia(\'kategori\', this.value)"><option value="Video Aksi Calon"' + (mf.kategori === "Video Aksi Calon" ? " selected" : "") + '>Video Aksi Calon</option><option value="Foto Observasi Fisik"' + (mf.kategori === "Foto Observasi Fisik" ? " selected" : "") + '>Foto Observasi Fisik</option><option value="Video Pertandingan"' + (mf.kategori === "Video Pertandingan" ? " selected" : "") + '>Video Pertandingan</option></select></div>' +
      '<div class="field-group"><label class="field-label">Tanggal observasi *</label><input class="input" value="' + escapeHtml(mf.tanggal) + '" oninput="app.updMedia(\'tanggal\', this.value)" /></div>' +
      '<div class="field-group"><label class="field-label">Unggah berkas lokal (foto atau video) *</label>' +
      '<input id="media-file-input" type="file" accept="image/jpeg,image/png,image/webp,video/mp4" style="display:none" onchange="app.handleLocalFile(this.files && this.files[0])" />' +
      '<div class="media-dropzone' + (mf.isLocalFile ? " has-file" : "") + (state.mediaError ? " is-error" : "") + '" onclick="document.getElementById(\'media-file-input\').click()" ondragover="event.preventDefault();this.classList.add(\'is-dragover\')" ondragleave="this.classList.remove(\'is-dragover\')" ondrop="event.preventDefault();this.classList.remove(\'is-dragover\');app.handleLocalFile(event.dataTransfer.files && event.dataTransfer.files[0])">' + dropzoneContent + '</div></div>' +
      '<div class="media-divider">atau tempel tautan</div>' +
      '<div class="field-group"><label class="field-label">Tautan YouTube / URL foto</label><input class="input' + (state.mediaError ? " is-error" : "") + '" placeholder="https://www.youtube.com/watch?v=... atau https://..." value="' + (mf.isLocalFile ? "" : escapeHtml(mf.fileName)) + '" oninput="app.updMedia(\'fileName\', this.value)" />' +
      (state.mediaError ? '<div class="field-error-text">' + escapeHtml(state.mediaError.field) + "</div>" : "") +
      '<div class="sample-helper-bar"><span class="muted-helper">Sampel:</span><button type="button" class="sample-chip" onclick="app.pickSample(\'https://www.youtube.com/watch?v=X4qNHd1_wgg\')">YouTube DBL</button><button type="button" class="sample-chip" onclick="app.pickSample(\'observasi_fisik.jpg\')">Foto Fisik</button><button type="button" class="sample-chip" onclick="app.pickSample(\'rekaman.avi\')">.avi (uji A5)</button></div></div>' +
      '<button type="button" class="btn btn-orange btn-lg" onclick="app.uploadMedia()">Simpan &amp; Unggah Media</button></div></div></div>';
  }

  // --------------------------------------------------------------------------
  // SC03: BANDINGKAN PEMAIN (01, A1, A3, 02, 02B, A2)
  // --------------------------------------------------------------------------
  function renderSc03Select() {
    var s = state.sc03;
    var cands = getAssignedProspects().filter(function (p) {
      if (s.searchCand && p.name.toLowerCase().indexOf(s.searchCand.toLowerCase()) === -1) return false;
      if (s.posCand !== "Semua" && p.position !== s.posCand) return false;
      return true;
    });
    var teams = SpiritzStore.getPlayers().filter(function (t) {
      if (s.searchTeam && t.name.toLowerCase().indexOf(s.searchTeam.toLowerCase()) === -1) return false;
      if (s.posTeam !== "Semua" && t.position !== s.posTeam) return false;
      return true;
    });

    return '<div class="breadcrumb"><span class="breadcrumb-current">Scout / Bandingkan Pemain</span></div>' +
      '<div class="page-header-row"><div class="page-title-group"><h1 class="page-title">Bandingkan Pemain</h1><p class="page-subtitle">Pilih minimal satu calon dan satu pemain tim sebagai pembanding. Maksimal empat pemain.</p></div></div>' +
      (s.validationMsg ? '<div class="alert-banner is-red"><div><div class="alert-title">' + escapeHtml(s.validationMsg.title) + '</div><div class="alert-desc">' + escapeHtml(s.validationMsg.desc) + "</div></div></div>" : "") +
      '<div class="compare-picker-grid">' +
      '<div class="card" style="margin:0"><div class="card-header"><h2 class="card-title">Calon Pemain</h2><span class="pill pill-navy-soft">' + s.candIds.length + ' dipilih</span></div><div class="picker-list">' +
      cands.map(function (c) {
        var on = s.candIds.indexOf(c.id) !== -1;
        return '<div class="picker-card' + (on ? " is-selected" : "") + '" onclick="app.togCand(\'' + c.id + '\')"><span class="picker-check">' + (on ? "&#10003;" : "") + '</span><div><div style="font-weight:700;font-size:13px">' + escapeHtml(c.name) + '</div><div class="cell-sub">' + escapeHtml(c.positionLabel || c.position) + " &bull; " + escapeHtml(c.lastTeam) + (!c.stats ? " &bull; Data belum lengkap" : "") + "</div></div></div>";
      }).join("") + "</div></div>" +
      '<div class="card" style="margin:0"><div class="card-header"><h2 class="card-title">Pemain Tim Spiritz</h2><span class="pill pill-navy-soft">' + s.teamIds.length + ' dipilih</span></div><div class="picker-list">' +
      teams.map(function (t) {
        var on = s.teamIds.indexOf(t.id) !== -1;
        return '<div class="picker-card' + (on ? " is-selected" : "") + '" onclick="app.togTeam(\'' + t.id + '\')"><span class="picker-check">' + (on ? "&#10003;" : "") + '</span><div><div style="font-weight:700;font-size:13px">' + escapeHtml(t.name) + '</div><div class="cell-sub">' + escapeHtml(t.positionLabel || t.position) + " &bull; Tim Basket Spiritz</div></div></div>";
      }).join("") + "</div></div></div>" +
      '<div class="compare-bottom-bar"><div><strong>' + s.candIds.length + " calon &middot; " + s.teamIds.length + ' pembanding</strong><div class="muted-helper">' + (s.candIds.length + s.teamIds.length) + ' dari 4 pemain dipilih</div></div><div style="display:flex;gap:10px"><button type="button" class="btn btn-outline-slate" onclick="app.resetComp()">Reset Pilihan</button><button type="button" class="btn btn-orange" onclick="app.submitComp()">Bandingkan Pemain &rarr;</button></div></div>';
  }

  function renderDiff(diff, unit, lowerBetter) {
    if (diff === null || isNaN(diff)) return "";
    var r = Number(diff.toFixed(1));
    var sign = r > 0 ? "+" : "";
    var txt = (unit === "cm" || unit === "kg") ? (sign + Math.round(r) + " " + unit) : (sign + r.toFixed(1) + (unit === "%" ? "%" : unit === "dtk" ? " dtk" : ""));
    if (r === 0) return '<span class="pill pill-slate">' + txt + "</span>";
    var good = lowerBetter ? r < 0 : r > 0;
    return '<span class="pill ' + (good ? "pill-green" : "pill-orange") + '">' + txt + "</span>";
  }

  function renderSc03Result() {
    var cands = state.sc03.candIds.map(function (id) { return getProspect(id); }).filter(Boolean);
    var teams = state.sc03.teamIds.map(function (id) { return SpiritzStore.getPlayerById(id); }).filter(Boolean);
    if (!cands.length || !teams.length) return renderSc03Select();
    var bench = teams[0];
    var incomplete = cands.find(function (c) { return !c.stats; });

    var subs = [];
    cands.forEach(function (c) { subs.push({ isBench: false, name: c.name, pos: c.position, sub: c.lastTeam, phys: { tb: c.heightCm, bb: c.weightKg, ws: c.wingspanCm, sp: c.sprintSec, lc: c.verticalCm }, stats: getProspectStats(c) }); });
    teams.forEach(function (t) { subs.push({ isBench: true, name: t.name, pos: t.position, sub: "Pembanding &middot; Tim Spiritz", phys: { tb: t.heightCm, bb: t.weightKg, ws: t.wingspanCm, sp: t.sprintSec, lc: t.verticalCm }, stats: getTeamPlayerStats(t) }); });
    var bSub = subs.find(function (x) { return x.isBench; });

    var rows = [
      { sec: "Profil dan atribut fisik", id: "cmp-profil" },
      { lbl: "Tinggi Badan (cm)", get: function (x) { return x.phys.tb; }, fmt: function (v) { return v + " cm"; }, u: "cm" },
      { lbl: "Berat Badan (kg)", get: function (x) { return x.phys.bb; }, fmt: function (v) { return v + " kg"; }, u: "kg" },
      { lbl: "Wing Span (cm)", get: function (x) { return x.phys.ws; }, fmt: function (v) { return v + " cm"; }, u: "cm" },
      { lbl: "Kecepatan Lari", get: function (x) { return x.phys.sp; }, fmt: function (v) { return fmtD(v) + " dtk"; }, u: "dtk", low: true },
      { lbl: "Loncatan Maksimal (cm)", get: function (x) { return x.phys.lc; }, fmt: function (v) { return v + " cm"; }, u: "cm" },
      { sec: "Kontribusi per pertandingan", id: "cmp-kontrib" },
      { lbl: "1. PPG (Point / Game)", get: function (x) { return x.stats ? x.stats.ppg : null; }, fmt: fmtD, u: "" },
      { lbl: "2. RPG (Rebound / Game)", get: function (x) { return x.stats ? x.stats.rpg : null; }, fmt: fmtD, u: "" },
      { lbl: "3. APG (Assist / Game)", get: function (x) { return x.stats ? x.stats.apg : null; }, fmt: fmtD, u: "" },
      { lbl: "4. BPG (Block / Game)", get: function (x) { return x.stats ? x.stats.bpg : null; }, fmt: fmtD, u: "" },
      { lbl: "5. SPG (Steal / Game)", get: function (x) { return x.stats ? x.stats.spg : null; }, fmt: fmtD, u: "" },
      { lbl: "6. TPG (Turnover / Game)", get: function (x) { return x.stats ? x.stats.tpg : null; }, fmt: fmtD, u: "", low: true },
      { sec: "Efektivitas dan volume tembakan", id: "cmp-efek" },
      { lbl: "7. FT (Free Throw / Laga)", get: function (x) { return x.stats ? x.stats.ft : null; }, fmt: fmtD, u: "" },
      { lbl: "8. FTA (Percobaan FT / Laga)", get: function (x) { return x.stats ? x.stats.fta : null; }, fmt: fmtD, u: "" },
      { lbl: "9. FT% (Persentase FT)", get: function (x) { return x.stats ? x.stats.ftPct : null; }, fmt: function (v) { return fmtD(v) + "%"; }, u: "%" },
      { lbl: "10. FG (Field Goal / Laga)", get: function (x) { return x.stats ? x.stats.fg : null; }, fmt: fmtD, u: "" },
      { lbl: "11. FGA (Percobaan FG / Laga)", get: function (x) { return x.stats ? x.stats.fga : null; }, fmt: fmtD, u: "" },
      { lbl: "12. FG% (Persentase FG)", get: function (x) { return x.stats ? x.stats.fgPct : null; }, fmt: function (v) { return fmtD(v) + "%"; }, u: "%" },
      { lbl: "13. 3P (3-Point / Laga)", get: function (x) { return x.stats ? x.stats.tp : null; }, fmt: fmtD, u: "" },
      { lbl: "14. 3PA (Percobaan 3P / Laga)", get: function (x) { return x.stats ? x.stats.tpa : null; }, fmt: fmtD, u: "" },
      { lbl: "15. 3P% (Persentase 3P)", get: function (x) { return x.stats ? x.stats.tpPct : null; }, fmt: function (v) { return fmtD(v) + "%"; }, u: "%" }
    ];

    var tbody = rows.map(function (r) {
      if (r.sec) return '<tr id="' + r.id + '" class="compare-section-row"><td colspan="' + (subs.length + 1) + '">' + r.sec + "</td></tr>";
      var bv = bSub ? r.get(bSub) : null;
      return "<tr><td>" + r.lbl + "</td>" + subs.map(function (x) {
        var v = r.get(x);
        if (v === null || v === undefined || isNaN(v)) return '<td><span style="color:var(--slate-400);font-weight:600">&mdash;</span></td>';
        return '<td><div class="compare-cell-val"><span class="' + (x.isBench ? "compare-val-bench" : "compare-val-best") + '">' + r.fmt(v) + "</span>" + (!x.isBench && bv != null ? renderDiff(v - bv, r.u, r.low) : "") + "</div></td>";
      }).join("") + "</tr>";
    }).join("");

    var activeCmpTab = state.sc03.activeTab || "profil";
    return '<div class="breadcrumb" id="cmp-top"><span class="breadcrumb-link" onclick="app.navigate(\'sc03-select\')">Bandingkan Pemain</span><span class="breadcrumb-sep">/</span><span class="breadcrumb-current">Hasil Perbandingan</span></div>' +
      '<div class="page-header-row"><div class="page-title-group"><h1 class="page-title">Hasil Perbandingan Pemain</h1><p class="page-subtitle">Selisih dibandingkan dengan <strong>' + escapeHtml(bench.name) + '</strong> dari Tim Basket Spiritz.</p></div><div class="page-actions"><button type="button" class="btn btn-outline-slate" onclick="app.navigate(\'sc03-select\')">&larr; Pilih Ulang</button><button type="button" class="btn btn-orange" onclick="app.recFromCompare()">Beri Rekomendasi</button></div></div>' +
      (incomplete ? '<div class="alert-banner is-amber"><div><div class="alert-title">Data ' + escapeHtml(incomplete.name.split(" ")[0]) + ' belum lengkap</div><div class="alert-desc">Tanda &mdash; berarti data belum tersedia. Nilai tersebut tidak dihitung sebagai nol.</div></div><button type="button" class="btn btn-outline-slate btn-sm" onclick="app.navigate(\'sc01-ringkasan\', \'' + incomplete.id + '\')">Lengkapi Data</button></div>' : "") +
      '<div class="module-tabs" role="tablist">' +
      '<button type="button" role="tab" class="module-tab' + (activeCmpTab === "profil" ? " is-active" : "") + '" onclick="app.jumpCompareTab(\'profil\', \'cmp-profil\')">Profil dan fisik (5)</button>' +
      '<button type="button" role="tab" class="module-tab' + (activeCmpTab === "kontrib" ? " is-active" : "") + '" onclick="app.jumpCompareTab(\'kontrib\', \'cmp-kontrib\')">Kontribusi laga (6)</button>' +
      '<button type="button" role="tab" class="module-tab' + (activeCmpTab === "efek" ? " is-active" : "") + '" onclick="app.jumpCompareTab(\'efek\', \'cmp-efek\')">Efektivitas tembakan (9)</button>' +
      '</div>' +
      '<div class="table-wrap"><div class="table-scroll"><table class="data-table"><thead><tr><th>Parameter</th>' + subs.map(function (x) { return "<th><div>" + escapeHtml(x.name) + " &middot; " + x.pos + '</div><div style="font-size:11px;font-weight:400;color:var(--slate-300)">' + x.sub + "</div></th>"; }).join("") + "</tr></thead><tbody>" + tbody + "</tbody></table></div></div>";
  }

  // --------------------------------------------------------------------------
  // SC04: REKOMENDASI KE PELATIH (00, 02, A1, B1, B2, 03)
  // --------------------------------------------------------------------------
  function renderSc04List() {
    var q = state.sc04.search.trim().toLowerCase();
    var list = getAssignedProspects().filter(function (p) {
      if (q && p.name.toLowerCase().indexOf(q) === -1 && p.lastTeam.toLowerCase().indexOf(q) === -1) return false;
      if (state.sc04.grade !== "Semua") {
        if (state.sc04.grade === "Belum Ada") { if (p.grade) return false; }
        else if (p.grade !== state.sc04.grade) return false;
      }
      return true;
    });

    var rows = list.map(function (p) {
      var note = p.evaluationParagraphs && p.evaluationParagraphs[0] ? escapeHtml(p.evaluationParagraphs[0]) : '<span class="muted-helper">Belum ada evaluasi tertulis</span>';
      return "<tr><td><div class=\"cell-primary\">" + escapeHtml(p.name) + '</div><div class="cell-sub">' + escapeHtml(p.lastTeam) + " &bull; " + p.position + "</div></td><td>" + getStatusPill(p.status) + "</td><td>" + getGradePill(p.grade) + '</td><td style="max-width:320px">' + note + '</td><td><button type="button" class="btn ' + (p.grade ? "btn-outline" : "btn-orange") + ' btn-sm" onclick="app.navigate(\'' + (p.grade ? "sc04-saved" : "sc04-form") + "', '" + p.id + '\')">' + (p.grade ? "Evaluasi" : "Beri Rekomendasi") + "</button></td></tr>";
    }).join("") || '<tr><td colspan="5"><div class="empty-state-box"><h3 class="empty-state-title">Tidak ditemukan</h3></div></td></tr>';

    return '<div class="breadcrumb"><span class="breadcrumb-current">Scout / Rekomendasi ke Pelatih</span></div>' +
      '<div class="page-header-row"><div class="page-title-group"><h1 class="page-title">Rekomendasi ke Pelatih</h1><p class="page-subtitle">Pilih calon pemain untuk mengirimkan grade rekomendasi (A&ndash;E) dan catatan evaluasi kepada pelatih kepala.</p></div></div>' +
      renderBanner() +
      '<div class="toolbar-row"><div class="search-box">' + renderSearchIcon() + '<input class="input" placeholder="Cari nama calon pemain atau tim asal..." value="' + escapeHtml(state.sc04.search) + '" oninput="app.setSc04Search(this.value)" /></div>' +
      '<select class="select" style="width:190px" onchange="app.setSc04Grade(this.value)"><option value="Semua">Grade: Semua</option>' + GRADES.map(function (g) { return '<option value="' + g.code + '"' + (state.sc04.grade === g.code ? " selected" : "") + ">" + g.title + "</option>"; }).join("") + '<option value="Belum Ada"' + (state.sc04.grade === "Belum Ada" ? " selected" : "") + '>Belum Ada</option></select></div>' +
      '<div class="table-wrap"><div class="table-scroll"><table class="data-table"><thead><tr><th>Calon Pemain</th><th>Laporan Scout</th><th>Rekomendasi</th><th>Ringkasan Evaluasi</th><th>Aksi</th></tr></thead><tbody>' + rows + "</tbody></table></div></div>";
  }

  function initRekForm() {
    var p = getProspect();
    if (!p) return;
    var note = (p.evaluationParagraphs && p.evaluationParagraphs[0]) || "";
    state.rekForm = { id: p.id, grade: p.grade || "", catatan: note, initGrade: p.grade || "", initCatatan: note, errors: {} };
  }

  function isRekDirty() {
    return state.rekForm && (state.rekForm.grade !== state.rekForm.initGrade || state.rekForm.catatan.trim() !== state.rekForm.initCatatan.trim());
  }

  function renderRightPanel(p) {
    var st = getProspectStats(p);
    return '<div class="card"><div style="display:flex;align-items:center;gap:14px;padding-bottom:16px;border-bottom:1px solid var(--border-light)">' + renderAvatarHtml(p, "") + '<div><div style="font-size:16px;font-weight:700">' + escapeHtml(p.name) + '</div><div class="muted-helper">' + escapeHtml(p.lastTeam) + " &bull; " + p.position + "</div></div></div>" +
      '<div style="padding:16px 0;border-bottom:1px solid var(--border-light)"><div style="font-size:14px;font-weight:700;margin-bottom:10px">Ringkasan Statistik</div><div class="form-grid-2"><div><div class="kv-label">PPG</div><div style="font-size:17px;font-weight:700;color:var(--navy-500)">' + (st ? fmtC(st.ppg) : "—") + '</div></div><div><div class="kv-label">RPG</div><div style="font-size:17px;font-weight:700;color:var(--navy-500)">' + (st ? fmtC(st.rpg) : "—") + '</div></div><div><div class="kv-label">APG</div><div style="font-size:17px;font-weight:700;color:var(--navy-500)">' + (st ? fmtC(st.apg) : "—") + '</div></div><div><div class="kv-label">FG%</div><div style="font-size:17px;font-weight:700;color:var(--navy-500)">' + (st ? fmtC(st.fgPct) + "%" : "—") + "</div></div></div></div>" +
      '<div style="padding-top:16px"><button type="button" class="btn btn-outline" style="width:100%" onclick="app.navigate(\'sc01-ringkasan\', \'' + p.id + '\')">Buka Laporan Scout</button></div></div>';
  }

  function renderSc04Form() {
    var p = getProspect();
    if (!p) return renderSc04List();
    if (state.rekForm.id !== p.id) initRekForm();
    var f = state.rekForm;
    var hasErr = Object.keys(f.errors || {}).length > 0;
    var noReport = !p.stats && p.status !== "completed";

    return '<div class="breadcrumb"><span class="breadcrumb-link" onclick="app.navigate(\'sc02-detail\', \'' + p.id + '\')">Detail Calon Pemain</span><span class="breadcrumb-sep">/</span><span class="breadcrumb-current">Rekomendasi ke Pelatih</span></div>' +
      '<div class="page-header-row"><div class="page-title-line">' + renderBackBtn("sc02-detail", p.id) + '<h1 class="page-title">Rekomendasi ke Pelatih</h1></div></div>' +
      (hasErr ? '<div class="alert-banner is-red"><div><div class="alert-title">Rekomendasi belum dapat disimpan</div><div class="alert-desc">Pilih satu grade dan isi catatan evaluasi sebelum menyimpan rekomendasi.</div></div></div>' : noReport ? '<div class="alert-banner is-amber"><div><div class="alert-title">Laporan scout belum tersedia</div><div class="alert-desc">Rekomendasi tetap dapat disimpan untuk calon ini.</div></div></div>' : "") +
      '<div class="rek-layout"><div class="card"><div class="field-label" style="margin-bottom:10px"><span>Grade rekomendasi *</span>' + (f.errors.grade ? '<span class="field-label-error">Pilih satu grade</span>' : "") + "</div>" +
      '<div class="grade-option-list">' + GRADES.map(function (g) {
        return '<div class="grade-option' + (f.grade === g.code ? " is-selected" : "") + '" onclick="app.pickGrade(\'' + g.code + '\')"><span class="grade-radio-dot"></span><span class="pill ' + g.pill + '" style="min-width:74px">' + g.title + '</span><span style="font-size:13.5px">' + g.desc + "</span></div>";
      }).join("") + "</div>" +
      '<div class="field-group"><label class="field-label"><span>Catatan evaluasi *</span>' + (f.errors.catatan ? '<span class="field-label-error">Wajib diisi</span>' : "") + '</label><textarea class="textarea' + (f.errors.catatan ? " is-error" : "") + '" placeholder="Tuliskan kelebihan, kekurangan, dan potensi peran calon pemain..." oninput="app.updRekNote(this.value)">' + escapeHtml(f.catatan) + "</textarea></div>" +
      '<div class="footer-actions-right"><button type="button" class="btn btn-outline-slate" onclick="app.cancelRek()">Batal</button><button type="button" class="btn btn-orange" onclick="app.saveRek()">Simpan Rekomendasi</button></div></div>' +
      renderRightPanel(p) + "</div>";
  }

  function renderSc04Saved() {
    var p = getProspect();
    if (!p || !p.grade) return renderSc04Form();
    var g = getGradeMeta(p.grade);
    var note = (p.evaluationParagraphs && p.evaluationParagraphs[0]) || "";
    return '<div class="breadcrumb"><span class="breadcrumb-current">Scout / Detail Rekomendasi</span></div>' +
      '<div class="page-header-row"><div class="page-title-line">' + renderBackBtn("sc02-detail", p.id) + '<h1 class="page-title">Detail Rekomendasi Calon Pemain</h1></div></div>' +
      '<div class="alert-banner is-green"><div><div class="alert-title">Rekomendasi berhasil disimpan</div><div class="alert-desc">Pelatih sudah dapat melihat rekomendasi ' + g.title + " untuk " + escapeHtml(p.name) + " di Dashboard Pelatih.</div></div></div>" +
      '<div class="rek-layout"><div class="card"><h2 class="card-title" style="margin-bottom:14px">Rekomendasi tersimpan</h2><div class="saved-grade-hero ' + g.hero + '"><div style="font-size:22px;font-weight:700">' + g.title + '</div><div style="font-size:14px;font-weight:600;margin-top:4px">' + g.desc + '</div></div><div style="font-weight:700;margin-bottom:6px">Catatan Evaluasi</div><p style="margin:0 0 20px;color:var(--slate-700)">' + escapeHtml(note) + '</p><div style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" class="btn btn-outline-slate" onclick="app.navigate(\'sc02-detail\', \'' + p.id + '\')">Kembali ke Detail Calon</button><button type="button" class="btn btn-outline" onclick="app.navigate(\'sc02-list\')">Calon Pemain Saya</button><button type="button" class="btn btn-orange" onclick="app.navigate(\'sc04-form\', \'' + p.id + '\')">Ubah Rekomendasi</button></div></div>' +
      renderRightPanel(p) + "</div>";
  }

  function openRekCancelModal(onAfter) {
    window._rekNext = onAfter || null;
    showModal('<h3 class="modal-title" id="modal-title">Batalkan perubahan rekomendasi?</h3><p class="modal-body">Perubahan grade dan catatan evaluasi belum disimpan.</p><div class="modal-actions"><button type="button" class="btn btn-danger-soft" onclick="app.discardRek()">Buang Perubahan</button><button type="button" class="btn btn-navy" onclick="app.closeModal()">Lanjutkan Mengisi</button></div>');
  }

  // --------------------------------------------------------------------------
  // RENDER DISPATCHER & API PUBLIK
  // --------------------------------------------------------------------------
  function render() {
    syncSidebar(state.view);
    var btnEmpty = document.getElementById("btn-empty-demo");
    if (btnEmpty) btnEmpty.textContent = state.emptyDemoMode ? "Isi" : "Kosong";
    var main = document.getElementById("main-content");
    if (!main) return;
    var map = {
      "sc02-list": renderSc02List, "sc02-detail": renderSc02Detail,
      "sc01-list": renderSc01List, "sc01-ringkasan": renderSc01Ringkasan, "sc01-profil": renderSc01Profil,
      "sc01-stat-umum": renderSc01StatUmum, "sc01-stat-umum-edit": renderSc01StatUmumEdit,
      "sc01-stat-laga": renderSc01StatLaga, "sc01-live-st01": renderSc01LiveSt01, "sc01-manual-laga": renderSc01ManualMatch,
      "sc01-media": renderSc01Media,
      "sc03-select": renderSc03Select, "sc03-result": renderSc03Result,
      "sc04-list": renderSc04List, "sc04-form": renderSc04Form, "sc04-saved": renderSc04Saved
    };
    main.innerHTML = (map[state.view] || renderSc02List)();
  }

  window.app = {
    navigate: navigate, closeModal: closeModal,
    toggleEmptyDemo: function () { state.emptyDemoMode = !state.emptyDemoMode; navigate("sc02-list", null, { force: true }); },
    resetDemoData: function () {
      showModal('<h3 class="modal-title">Reset seluruh data demo?</h3><p class="modal-body">Data bersama (Pelatih, Scout, Staf Data) akan dikembalikan ke awal.</p><div class="modal-actions"><button type="button" class="btn btn-outline-slate" onclick="app.closeModal()">Batal</button><button type="button" class="btn btn-orange" onclick="SpiritzStore.resetDB();app.closeModal();app.navigate(\'sc02-list\',null,{force:true})">Reset Data</button></div>');
    },
    setSc02Filter: function (k, v) { state.sc02[k] = v; state.sc02.page = 1; var foc = k === "search"; render(); if (foc) { var el = document.getElementById("sc02-search"); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } } },
    setSc02Page: function (pg) { state.sc02.page = pg; render(); },
    resetSc02Filters: function () { state.sc02 = { search: "", pos: "Semua", status: "Semua", rek: "Semua", sort: "Terbaru", page: 1 }; render(); },
    setSc01Filter: function (k, v) { state.sc01[k] = v; state.sc01.page = 1; var foc = k === "search"; render(); if (foc) { var el = document.getElementById("sc01-search"); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } } },
    setSc01Page: function (pg) { state.sc01.page = pg; render(); },
    markComplete: function (id) {
      var db = getRawDB();
      var p = db.prospects.find(function (x) { return x.id === id; });
      if (!p) return;
      p.status = "completed";
      p.reportSubmitted = true;
      p.scoutUpdatedAt = new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
      saveRawDB(db, "Menandai laporan " + p.name + " selesai");
      state.banner = { tone: "is-green", title: "Laporan selesai", desc: "Status " + p.name + " telah diperbarui menjadi Selesai dan tersinkron ke Pelatih." };
      render();
    },
    updProf: function (k, v) { if (state.profileForm) { state.profileForm[k] = v; state.isProfileDirty = true; } },
    setProfGender: function (g) { if (state.profileForm) { state.profileForm.gender = g; state.isProfileDirty = true; render(); } },
    pickProfPhoto: function (file) {
      if (!file || !state.profileForm) return;
      var ext = (file.name.match(/\.([a-z0-9]+)$/i) || [])[1] || "";
      if (["jpg", "jpeg", "png", "webp"].indexOf(ext.toLowerCase()) === -1) {
        state.banner = { tone: "is-red", title: "Format foto tidak didukung", desc: "Pilih foto JPG, PNG, atau WEBP." };
        render(); return;
      }
      if (file.size <= 1500000 && typeof FileReader !== "undefined") {
        var reader = new FileReader();
        reader.onload = function (ev) {
          state.profileForm.photoUrl = ev.target.result;
          state.isProfileDirty = true;
          state.banner = null;
          render();
        };
        reader.readAsDataURL(file);
      } else {
        state.profileForm.photoUrl = URL.createObjectURL(file);
        state.isProfileDirty = true;
        state.banner = null;
        render();
      }
    },
    clearProfPhoto: function () { if (state.profileForm) { state.profileForm.photoUrl = ""; state.isProfileDirty = true; render(); } },
    cancelProf: function () { if (!state.isProfileDirty) return navigate("sc01-ringkasan", state.selectedId, { force: true }); openProfileCancelModal(); },
    discardProf: function () { var db = getRawDB(); var p = db.prospects.find(function (x) { return x.id === state.selectedId; }); if (p) { p.profileDraft = null; saveRawDB(db, "Buang draf profil"); } state.isProfileDirty = false; closeModal(); if (window._profNext) { var fn = window._profNext; window._profNext = null; fn(); } else navigate("sc01-ringkasan", state.selectedId, { force: true }); },
    draftProf: function () { var db = getRawDB(); var p = db.prospects.find(function (x) { return x.id === state.selectedId; }); if (p) { p.profileDraft = JSON.parse(JSON.stringify(state.profileForm)); if (p.status === "todo") p.status = "in_progress"; saveRawDB(db, "Simpan draf profil " + p.name); } state.isProfileDirty = false; closeModal(); state.banner = { tone: "is-blue", title: "Draf profil tersimpan", desc: "Perubahan profil disimpan sebagai draf." }; if (window._profNext) { var fn = window._profNext; window._profNext = null; fn(); } else navigate("sc01-ringkasan", state.selectedId, { force: true, keepBanner: true }); },
    saveProf: function () {
      var f = state.profileForm;
      var db = getRawDB();
      var p = db.prospects.find(function (x) { return x.id === state.selectedId; });
      if (!p || !f.name.trim() || !f.lastTeam.trim()) return;
      p.name = f.name.trim(); p.lastTeam = f.lastTeam.trim(); p.position = f.position; p.positionLabel = SpiritzStore.POSITION_LABELS[f.position] || f.position;
      p.gender = f.gender || "Laki-laki";
      p.photoUrl = f.photoUrl || "";
      p.heightCm = parseNum(f.heightCm); p.weightKg = parseNum(f.weightKg); p.wingspanCm = parseNum(f.wingspanCm); p.sprintSec = parseNum(f.sprintSec); p.verticalCm = parseNum(f.verticalCm);
      p.profileDraft = null; if (p.status === "todo") p.status = "in_progress";
      p.scoutUpdatedAt = new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
      saveRawDB(db, "Memperbarui profil " + p.name);
      state.isProfileDirty = false; state.banner = { tone: "is-green", title: "Profil disimpan", desc: "Data fisik & identitas " + p.name + " tersinkron ke Pelatih." };
      navigate("sc01-ringkasan", p.id, { force: true, keepBanner: true });
    },
    saveStatUmum: function () {
      var db = getRawDB();
      var p = db.prospects.find(function (x) { return x.id === state.selectedId; });
      if (!p) return;
      var ft = parseNum(document.getElementById("eu-ft").value) || 0, fta = parseNum(document.getElementById("eu-fta").value) || 0;
      var fg = parseNum(document.getElementById("eu-fg").value) || 0, fga = parseNum(document.getElementById("eu-fga").value) || 0;
      var tp = parseNum(document.getElementById("eu-tp").value) || 0, tpa = parseNum(document.getElementById("eu-tpa").value) || 0;
      p.stats = {
        ppg: parseNum(document.getElementById("eu-ppg").value) || 0, rpg: parseNum(document.getElementById("eu-rpg").value) || 0, apg: parseNum(document.getElementById("eu-apg").value) || 0,
        bpg: parseNum(document.getElementById("eu-bpg").value) || 0, spg: parseNum(document.getElementById("eu-spg").value) || 0, tpg: parseNum(document.getElementById("eu-tpg").value) || 0,
        ftMade: ft, ftAtt: fta, ftPct: Number(pct(ft, fta).toFixed(1)), fgMade: fg, fgAtt: fga, fgPct: Number(pct(fg, fga).toFixed(1)), tpMade: tp, tpAtt: tpa, tpPct: Number(pct(tp, tpa).toFixed(1))
      };
      if (p.status === "todo") p.status = "in_progress";
      saveRawDB(db, "Memperbarui statistik umum " + p.name);
      state.banner = { tone: "is-green", title: "Statistik umum disimpan", desc: "15 metrik " + p.name + " telah diperbarui." };
      navigate("sc01-stat-umum", p.id, { keepBanner: true });
    },
    selMatch: function (i) { state.selectedMatchIdx = i; render(); },
    updMatchHead: function (k, v, el) { state.matchHeader[k] = v; delete state.matchHeaderErr[k]; if (el) el.classList.remove("is-error"); },
    startMatch: function (mode) {
      var h = state.matchHeader, errs = {};
      if (!h.tanggal.trim()) errs.tanggal = true; if (!h.lawan.trim()) errs.lawan = true; if (!h.tempat.trim()) errs.tempat = true;
      if (Object.keys(errs).length) { state.matchHeaderErr = errs; render(); return; }
      var meta = { tanggal: h.tanggal.trim(), lawan: h.lawan.trim().replace(/^vs\s+/i, ""), tempat: h.tempat.trim(), jenis: h.jenis };
      state.matchHeaderErr = {};
      if (mode === "manual") { state.pendingManualMeta = meta; state.manualMatch = { pts: 18, reb: 8, ast: 4, mp: 30, ft: 2, fta: 3, fg: 7, fga: 15, tp: 2, tpa: 6 }; navigate("sc01-manual-laga"); }
      else { state.liveSession = { meta: meta, stats: { pts: 0, reb: 0, ast: 0, blk: 0, stl: 0, to: 0, foul: 0, mp: 20, ft: 0, fta: 0, fg: 0, fga: 0, tp: 0, tpa: 0 }, events: [] }; navigate("sc01-live-st01"); }
    },
    liveEv: function (t) {
      var s = state.liveSession.stats;
      var labels = { ft_hit: "FT Masuk (+1)", fg_hit: "FG Masuk (+2)", tp_hit: "3P Masuk (+3)", ft_miss: "FT Gagal", fg_miss: "FG Gagal", tp_miss: "3P Gagal", reb: "+1 Rebound", ast: "+1 Assist", stl: "+1 Steal", blk: "+1 Block", to: "+1 Turnover", foul: "+1 Foul" };
      if (t === "ft_hit") { s.pts += 1; s.ft += 1; s.fta += 1; } else if (t === "fg_hit") { s.pts += 2; s.fg += 1; s.fga += 1; } else if (t === "tp_hit") { s.pts += 3; s.tp += 1; s.tpa += 1; s.fg += 1; s.fga += 1; }
      else if (t === "ft_miss") s.fta += 1; else if (t === "fg_miss") s.fga += 1; else if (t === "tp_miss") { s.tpa += 1; s.fga += 1; }
      else if (s[t] !== undefined) s[t] += 1;
      state.liveSession.events.push({ no: state.liveSession.events.length + 1, type: t, label: labels[t] || t }); render();
    },
    undoLive: function () {
      var last = state.liveSession.events.pop(); if (!last) return;
      var s = state.liveSession.stats, t = last.type;
      if (t === "ft_hit") { s.pts -= 1; s.ft -= 1; s.fta -= 1; } else if (t === "fg_hit") { s.pts -= 2; s.fg -= 1; s.fga -= 1; } else if (t === "tp_hit") { s.pts -= 3; s.tp -= 1; s.tpa -= 1; s.fg -= 1; s.fga -= 1; }
      else if (t === "ft_miss") s.fta -= 1; else if (t === "fg_miss") s.fga -= 1; else if (t === "tp_miss") { s.tpa -= 1; s.fga -= 1; }
      else if (s[t] !== undefined) s[t] -= 1;
      render();
    },
    finishLive: function () {
      var db = getRawDB(), p = db.prospects.find(function (x) { return x.id === state.selectedId; }), ls = state.liveSession;
      if (!p || !ls) return;
      var s = ls.stats;
      p.gameLogs = p.gameLogs || [];
      p.gameLogs.unshift({ gameNo: p.gameLogs.length + 1, date: ls.meta.tanggal, opponent: ls.meta.lawan, tempat: ls.meta.tempat, type: ls.meta.jenis, pts: s.pts, reb: s.reb, ast: s.ast, stl: s.stl, blk: s.blk, to: s.to, fgm: s.fg, fga: s.fga, fgPct: Number(pct(s.fg, s.fga).toFixed(1)), tpm: s.tp, tpa: s.tpa, tpPct: Number(pct(s.tp, s.tpa).toFixed(1)), ftm: s.ft, fta: s.fta, ftPct: Number(pct(s.ft, s.fta).toFixed(1)), mp: s.mp });
      recalcStatsFromLogs(p);
      if (p.status === "todo") p.status = "in_progress";
      saveRawDB(db, "Menyimpan laga live " + ls.meta.lawan);
      state.liveSession = null; state.banner = { tone: "is-green", title: "Laga live disimpan", desc: "Statistik umum & riwayat laga diperbarui otomatis." };
      navigate("sc01-stat-laga", p.id, { keepBanner: true });
    },
    updMM: function (k, v) { if (state.manualMatch) state.manualMatch[k] = Math.max(0, parseInt(v, 10) || 0); },
    saveMM: function () {
      var db = getRawDB(), p = db.prospects.find(function (x) { return x.id === state.selectedId; }), m = state.manualMatch, meta = state.pendingManualMeta;
      if (!p || !m || !meta) return;
      p.gameLogs = p.gameLogs || [];
      p.gameLogs.unshift({ gameNo: p.gameLogs.length + 1, date: meta.tanggal, opponent: meta.lawan, tempat: meta.tempat, type: meta.jenis, pts: m.pts, reb: m.reb, ast: m.ast, stl: 1, blk: 1, to: 2, fgm: m.fg, fga: m.fga, fgPct: Number(pct(m.fg, m.fga).toFixed(1)), tpm: m.tp, tpa: m.tpa, tpPct: Number(pct(m.tp, m.tpa).toFixed(1)), ftm: m.ft, fta: m.fta, ftPct: Number(pct(m.ft, m.fta).toFixed(1)), mp: m.mp });
      recalcStatsFromLogs(p);
      if (p.status === "todo") p.status = "in_progress";
      saveRawDB(db, "Input laga manual " + meta.lawan);
      state.pendingManualMeta = null; state.banner = { tone: "is-green", title: "Statistik laga disimpan", desc: "Rata-rata statistik umum telah diperbarui." };
      navigate("sc01-stat-laga", p.id, { keepBanner: true });
    },
    selMedia: function (i) { state.selectedMediaIdx = i; render(); },
    delMedia: function (i) { var db = getRawDB(), p = db.prospects.find(function (x) { return x.id === state.selectedId; }); if (p && p.media) { p.media.splice(i, 1); saveRawDB(db, "Hapus media"); } state.selectedMediaIdx = 0; render(); },
    togglePlay: function () {
      if (state.mediaIsPlaying) { clearInterval(state.mediaTimer); state.mediaTimer = null; state.mediaIsPlaying = false; render(); return; }
      state.mediaIsPlaying = true; render();
      state.mediaTimer = setInterval(function () { state.mediaProgress = (state.mediaProgress + 10) % 100; var b = document.querySelector(".media-scrubber-fill"); if (b) b.style.width = state.mediaProgress + "%"; }, 500);
    },
    openFullscreen: function () {
      var p = getProspect(), media = p ? (p.media || []) : [];
      var idx = Math.min(state.selectedMediaIdx, Math.max(0, media.length - 1));
      var m = media[idx]; if (!m) return;
      showModal('<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px"><div><h3 class="modal-title" style="margin:0">' + escapeHtml(m.caption || m.nama) + '</h3><div class="muted-helper">' + escapeHtml(m.categoryLabel || m.kategori) + ' &middot; ' + escapeHtml(m.badgeText || m.tanggal || "—") + '</div></div><button type="button" class="btn btn-outline-slate btn-sm" onclick="app.closeModal()">Tutup Layar Penuh</button></div><div class="media-player-stage" style="margin:0">' + renderMediaPreviewHtml(m, idx, true) + '</div>', true);
    },
    updMedia: function (k, v) {
      state.mediaForm[k] = v;
      if (k === "fileName") {
        state.mediaForm.isLocalFile = false;
        state.mediaForm.fileUrl = null;
        state.mediaForm.fileType = null;
        state.mediaForm.fileSize = 0;
        state.mediaForm.fileExt = "";
        state.mediaError = null;
      }
    },
    clearLocalFile: function () {
      state.mediaForm.isLocalFile = false;
      state.mediaForm.fileName = "";
      state.mediaForm.fileUrl = null;
      state.mediaForm.fileType = null;
      state.mediaForm.fileSize = 0;
      state.mediaForm.fileExt = "";
      state.mediaError = null;
      render();
    },
    handleLocalFile: function (file) {
      if (!file) return;
      var ext = (file.name.match(/\.([a-z0-9]+)$/i) || [])[1] || "";
      var low = ext.toLowerCase();
      var allowedImg = ["jpg", "jpeg", "png", "webp"];
      var allowedVid = ["mp4"];
      if (allowedImg.indexOf(low) === -1 && allowedVid.indexOf(low) === -1) {
        state.banner = null;
        state.mediaForm.isLocalFile = false;
        state.mediaForm.fileUrl = null;
        state.mediaForm.fileType = null;
        state.mediaForm.fileSize = 0;
        state.mediaForm.fileName = file.name;
        state.mediaError = {
          banner: "Format berkas tidak didukung. Pilih JPG, PNG, WEBP, atau MP4. Media tersimpan tetap aman.",
          field: "Format " + (ext ? ext.toUpperCase() : "berkas") + " tidak didukung."
        };
        render();
        return;
      }
      state.mediaError = null;
      state.mediaForm.fileName = file.name;
      state.mediaForm.fileSize = file.size || 0;
      state.mediaForm.fileExt = low;
      state.mediaForm.isLocalFile = true;
      if (allowedVid.indexOf(low) !== -1) {
        state.mediaForm.fileType = "video_local";
        state.mediaForm.fileUrl = URL.createObjectURL(file);
        if (state.mediaForm.kategori === "Foto Observasi Fisik") state.mediaForm.kategori = "Video Aksi Calon";
        render();
      } else {
        state.mediaForm.fileType = "photo";
        state.mediaForm.kategori = "Foto Observasi Fisik";
        if (file.size <= 1500000 && typeof FileReader !== "undefined") {
          var reader = new FileReader();
          reader.onload = function (ev) {
            state.mediaForm.fileUrl = ev.target.result;
            render();
          };
          reader.onerror = function () {
            state.mediaForm.fileUrl = URL.createObjectURL(file);
            render();
          };
          reader.readAsDataURL(file);
        } else {
          state.mediaForm.fileUrl = URL.createObjectURL(file);
          render();
        }
      }
    },
    pickSample: function (fn) {
      state.mediaForm.isLocalFile = false;
      state.mediaForm.fileUrl = null;
      state.mediaForm.fileType = null;
      state.mediaForm.fileSize = 0;
      state.mediaForm.fileName = fn;
      if (extractYouTubeId(fn)) state.mediaForm.kategori = "Video Pertandingan";
      else if (/\.jpg$/i.test(fn)) state.mediaForm.kategori = "Foto Observasi Fisik";
      state.mediaError = null;
      render();
    },
    uploadMedia: function () {
      var mf = state.mediaForm;
      var fn = (mf.fileName || "").trim();
      var db = getRawDB(), p = db.prospects.find(function (x) { return x.id === state.selectedId; });
      if (!p) return;
      p.media = p.media || [];

      if (mf.isLocalFile && mf.fileUrl) {
        var localItem = {
          id: "MD-" + Date.now(),
          type: mf.fileType === "video_local" ? "video_local" : "photo",
          categoryLabel: mf.kategori,
          badgeText: mf.tanggal,
          caption: fn,
          url: mf.fileUrl
        };
        p.media.unshift(localItem);
        if (p.status === "todo") p.status = "in_progress";
        saveRawDB(db, "Mengunggah berkas lokal " + localItem.caption);
        state.selectedMediaIdx = 0;
        state.mediaError = null;
        state.mediaForm.isLocalFile = false;
        state.mediaForm.fileName = "";
        state.mediaForm.fileUrl = null;
        state.mediaForm.fileType = null;
        state.mediaForm.fileSize = 0;
        state.banner = { tone: "is-green", title: "Media berhasil diunggah", desc: localItem.caption + " ditambahkan." };
        render();
        return;
      }

      var ytId = extractYouTubeId(fn);
      var isHttpUrl = /^https?:\/\/.+/i.test(fn);
      var cleanPath = fn.split("?")[0];
      var ext = (cleanPath.match(/\.([a-z0-9]+)$/i) || [])[1] || "";
      var isValidExt = ["jpg", "jpeg", "png", "webp", "mp4"].indexOf(ext.toLowerCase()) !== -1;
      if (!ytId && !isValidExt && !(isHttpUrl && /\.(jpg|jpeg|png|webp)(\?|$)/i.test(fn))) {
        state.banner = null;
        state.mediaError = { banner: "Format berkas atau tautan tidak didukung. Gunakan JPG, PNG, WEBP, MP4, atau tautan YouTube. Media tersimpan tetap aman.", field: "Format " + (ext ? ext.toUpperCase() : "tautan") + " tidak didukung." };
        render(); return;
      }
      var item;
      if (ytId) {
        item = { id: "MD-" + Date.now(), type: "video_game", categoryLabel: mf.kategori, badgeText: mf.tanggal, caption: "Highlight YouTube (" + ytId + ")", url: fn, youtubeId: ytId };
      } else if (ext.toLowerCase() === "mp4") {
        item = { id: "MD-" + Date.now(), type: "video_action", categoryLabel: mf.kategori, badgeText: mf.tanggal, caption: fn };
      } else {
        item = { id: "MD-" + Date.now(), type: "photo", categoryLabel: mf.kategori, badgeText: mf.tanggal, caption: isHttpUrl ? "Foto Observasi (" + (ext.toUpperCase() || "URL") + ")" : fn, url: isHttpUrl ? fn : undefined };
      }
      p.media.unshift(item);
      if (p.status === "todo") p.status = "in_progress";
      saveRawDB(db, "Mengunggah media " + item.caption);
      state.selectedMediaIdx = 0;
      state.mediaError = null;
      state.banner = { tone: "is-green", title: "Media berhasil diunggah", desc: item.caption + " ditambahkan." };
      render();
    },
    startCompareWith: function (id) { state.sc03.candIds = [id]; state.sc03.teamIds = []; state.sc03.validationMsg = null; navigate("sc03-select"); },
    togCand: function (id) {
      var l = state.sc03.candIds, i = l.indexOf(id);
      if (i !== -1) l.splice(i, 1);
      else if (l.length + state.sc03.teamIds.length >= 4) { state.sc03.validationMsg = { title: "Batas maksimal 4 pemain tercapai", desc: "Maksimal empat pemain dapat dibandingkan sekaligus. Hapus salah satu pilihan untuk mengganti." }; render(); return; }
      else l.push(id);
      state.sc03.validationMsg = null; render();
    },
    togTeam: function (id) {
      var l = state.sc03.teamIds, i = l.indexOf(id);
      if (i !== -1) l.splice(i, 1);
      else if (state.sc03.candIds.length + l.length >= 4) { state.sc03.validationMsg = { title: "Batas maksimal 4 pemain tercapai", desc: "Maksimal empat pemain dapat dibandingkan sekaligus. Hapus salah satu pilihan untuk mengganti." }; render(); return; }
      else l.push(id);
      state.sc03.validationMsg = null; render();
    },
    resetComp: function () { state.sc03.candIds = []; state.sc03.teamIds = []; state.sc03.validationMsg = null; render(); },
    submitComp: function () {
      if (!state.sc03.candIds.length || !state.sc03.teamIds.length) {
        state.sc03.validationMsg = { title: "Pilihan belum lengkap", desc: "Pilih minimal 1 calon pemain dan 1 pemain tim sebagai pembanding." }; render(); return;
      }
      state.sc03.activeTab = "profil";
      navigate("sc03-result");
    },
    jumpCompareTab: function (tabKey, elId) {
      state.sc03.activeTab = tabKey;
      render();
      var el = document.getElementById(elId);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    recFromCompare: function () {
      var ids = state.sc03.candIds;
      if (ids.length === 1) return navigate("sc04-form", ids[0]);
      showModal('<h3 class="modal-title">Pilih calon untuk diberi rekomendasi</h3><p class="modal-body" style="margin-bottom:14px">Anda membandingkan beberapa calon sekaligus. Pilih satu calon:</p><div style="display:flex;flex-direction:column;gap:10px;margin-bottom:16px">' + ids.map(function (id) { var c = getProspect(id); return '<button type="button" class="btn btn-outline" style="justify-content:space-between" onclick="app.closeModal();app.navigate(\'sc04-form\', \'' + c.id + '\')"><span>' + escapeHtml(c.name) + " (" + c.position + ')</span><span>Pilih &rarr;</span></button>'; }).join("") + '</div><div class="modal-actions"><button type="button" class="btn btn-outline-slate" onclick="app.closeModal()">Tutup</button></div>');
    },
    setSc04Search: function (v) { state.sc04.search = v; render(); },
    setSc04Grade: function (v) { state.sc04.grade = v; render(); },
    pickGrade: function (g) { state.rekForm.grade = g; delete state.rekForm.errors.grade; render(); },
    updRekNote: function (v) { state.rekForm.catatan = v; if (v.trim()) delete state.rekForm.errors.catatan; },
    cancelRek: function () { if (!isRekDirty()) return navigate("sc02-detail", state.selectedId, { force: true }); openRekCancelModal(); },
    discardRek: function () { state.rekForm.grade = state.rekForm.initGrade; state.rekForm.catatan = state.rekForm.initCatatan; state.rekForm.errors = {}; closeModal(); if (window._rekNext) { var fn = window._rekNext; window._rekNext = null; fn(); } else navigate("sc02-detail", state.selectedId, { force: true }); },
    saveRek: function () {
      var f = state.rekForm, errs = {};
      if (!f.grade) errs.grade = true; if (!f.catatan.trim()) errs.catatan = true;
      if (Object.keys(errs).length) { f.errors = errs; render(); return; }
      var p = getProspect(f.id);
      var st = getProspectStats(p) || {};
      SpiritzStore.submitScoutReport(p.id, {
        grade: f.grade,
        ppg: st.ppg || 16.0, rpg: st.rpg || 6.5, apg: st.apg || 3.8,
        bpg: st.bpg || 0.8, spg: st.spg || 1.4, tpg: st.tpg || 1.8,
        fgMade: st.fg || 6.0, fgAtt: st.fga || 12.5, fgPct: st.fgPct || 48.0,
        tpMade: st.tp || 1.6, tpAtt: st.tpa || 4.2, tpPct: st.tpPct || 38.1,
        ftMade: st.ft || 2.4, ftAtt: st.fta || 3.0, ftPct: st.ftPct || 80.0,
        notes: f.catatan.trim()
      });
      f.initGrade = f.grade; f.initCatatan = f.catatan.trim(); f.errors = {};
      navigate("sc04-saved", p.id, { force: true });
    }
  };

  document.addEventListener("DOMContentLoaded", function () {
    var scoutMenuBtn = document.getElementById("btn-scout-mobile-menu");
    var scoutBackdrop = document.getElementById("scout-sidebar-backdrop");
    var scoutSidebar = document.querySelector(".sidebar");
    if (scoutMenuBtn) {
      scoutMenuBtn.addEventListener("click", function () {
        var willOpen = scoutSidebar && !scoutSidebar.classList.contains("open");
        if (scoutSidebar) scoutSidebar.classList.toggle("open", willOpen);
        if (scoutBackdrop) scoutBackdrop.classList.toggle("open", willOpen);
        scoutMenuBtn.setAttribute("aria-expanded", String(Boolean(willOpen)));
      });
    }
    if (scoutBackdrop) scoutBackdrop.addEventListener("click", closeScoutSidebar);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && scoutSidebar && scoutSidebar.classList.contains("open")) closeScoutSidebar();
    });

    // Sinkronisasi otomatis lintas tab (Pelatih / Staf Data -> Scout)
    SpiritzStore.subscribe(function () {
      if (!state.isProfileDirty && !isRekDirty() && state.view !== "sc01-live-st01") {
        render();
      }
    });
    render();
  });
})();
