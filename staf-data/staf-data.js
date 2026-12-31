/* ==========================================================================
   TIM BASKET SPIRITZ — MODUL STAFF DATA (ST01)
   7 Layar Sesuai Figma Tablet 1280x800 + Sinkron Live ke SpiritzStore
   ========================================================================== */

(function () {
  "use strict";

  var ST_KEY = "spiritz_st01_matches_v1";

  var EVENT_TYPES = [
    { key: "ft_hit", label: "+1 FT Masuk", log: "FT Masuk (+1 PTS)", pts: 1, group: "shot", cls: "is-blue" },
    { key: "ft_miss", label: "FT Gagal (+FTA)", log: "FT Gagal", pts: 0, group: "shot", cls: "" },
    { key: "fg_hit", label: "+2 FG Masuk", log: "2P FG Masuk (+2 PTS)", pts: 2, group: "shot", cls: "is-blue" },
    { key: "fg_miss", label: "FG Gagal (+FGA)", log: "FG Gagal", pts: 0, group: "shot", cls: "" },
    { key: "tp_hit", label: "+3 3P Masuk", log: "3P Masuk (+3 PTS)", pts: 3, group: "shot", cls: "is-blue" },
    { key: "tp_miss", label: "3P Gagal (+3PA)", log: "3P Gagal", pts: 0, group: "shot", cls: "" },
    { key: "reb_off", label: "Reb Off", log: "Offensive Rebound", pts: 0, group: "shot", cls: "is-blue" },
    { key: "reb_def", label: "Reb Def", log: "Defensive Rebound", pts: 0, group: "shot", cls: "is-blue" },
    { key: "ast", label: "Assist", log: "Assist", pts: 0, group: "ctrl", cls: "is-blue" },
    { key: "stl", label: "Steal", log: "Steal", pts: 0, group: "ctrl", cls: "is-green" },
    { key: "blk", label: "Block", log: "Block", pts: 0, group: "ctrl", cls: "is-green" },
    { key: "to", label: "Turnover", log: "Turnover", pts: 0, group: "ctrl", cls: "is-amber" },
    { key: "pf", label: "Foul", log: "Personal Foul", pts: 0, group: "ctrl", cls: "is-red" }
  ];

  function evMeta(key) {
    return EVENT_TYPES.find(function (e) { return e.key === key; }) || { key: key, label: key, log: key, pts: 0 };
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function seedMatches() {
    var players = SpiritzStore.getPlayers();
    var ids = players.map(function (p) { return p.id; });
    var st = ids.slice(0, 5);
    var bn = ids.slice(5, 9);

    function makeLog(no, q, clock, pid, type) {
      return { id: "EV-" + no, no: no, quarter: q, clock: clock, playerId: pid, type: type };
    }

    // baseStats menyimpan kontribusi kuarter sebelumnya (Q1-Q3) pada laga demo bawaan agar skor realistis & sinkron dengan PL02,
    // sementara event terakhir di `events` tetap bisa diedit/dihapus dan menghitung ulang skor secara realtime.
    var liveBase = {};
    liveBase[st[0]] = { mp: 27, pts: 14, reb: 5, rebOff: 1, rebDef: 4, ast: 6, stl: 2, blk: 1, to: 2, pf: 2, fgm: 5, fga: 12, tpm: 0, tpa: 3, ftm: 4, fta: 5 }; // +8 dr events = 22 PTS
    liveBase[st[1]] = { mp: 29, pts: 9, reb: 3, rebOff: 1, rebDef: 2, ast: 2, stl: 1, blk: 0, to: 1, pf: 2, fgm: 4, fga: 9, tpm: 1, tpa: 4, ftm: 0, fta: 1 };  // +5 dr events = 14 PTS
    liveBase[st[2]] = { mp: 25, pts: 7, reb: 6, rebOff: 2, rebDef: 4, ast: 1, stl: 1, blk: 1, to: 2, pf: 3, fgm: 3, fga: 7, tpm: 0, tpa: 2, ftm: 1, fta: 2 };  // +4 dr events = 11 PTS
    liveBase[st[3]] = { mp: 28, pts: 11, reb: 8, rebOff: 3, rebDef: 5, ast: 2, stl: 1, blk: 2, to: 1, pf: 2, fgm: 5, fga: 9, tpm: 0, tpa: 1, ftm: 1, fta: 1 }; // +1 dr events = 12 PTS
    liveBase[st[4]] = { mp: 26, pts: 9, reb: 7, rebOff: 2, rebDef: 5, ast: 1, stl: 0, blk: 2, to: 2, pf: 1, fgm: 4, fga: 8, tpm: 0, tpa: 0, ftm: 1, fta: 2 };  // +0 dr events = 9 PTS -> total 68

    var doneCBase = {};
    doneCBase[st[0]] = { mp: 33, pts: 19, reb: 4, rebOff: 1, rebDef: 3, ast: 5, stl: 1, blk: 0, to: 1, pf: 2, fgm: 7, fga: 14, tpm: 2, tpa: 6, ftm: 3, fta: 4 }; // +5 = 24 PTS
    doneCBase[st[1]] = { mp: 31, pts: 11, reb: 4, rebOff: 1, rebDef: 3, ast: 3, stl: 1, blk: 0, to: 1, pf: 2, fgm: 4, fga: 10, tpm: 2, tpa: 5, ftm: 1, fta: 1 }; // +3 = 14 PTS
    doneCBase[st[2]] = { mp: 28, pts: 7, reb: 6, rebOff: 2, rebDef: 4, ast: 2, stl: 1, blk: 1, to: 2, pf: 3, fgm: 3, fga: 8, tpm: 0, tpa: 1, ftm: 1, fta: 2 };   // +2 = 9 PTS
    doneCBase[st[3]] = { mp: 30, pts: 9, reb: 8, rebOff: 3, rebDef: 5, ast: 1, stl: 1, blk: 1, to: 1, pf: 2, fgm: 4, fga: 9, tpm: 0, tpa: 1, ftm: 1, fta: 2 };   // +2 = 11 PTS
    doneCBase[st[4]] = { mp: 28, pts: 7, reb: 8, rebOff: 2, rebDef: 6, ast: 1, stl: 0, blk: 2, to: 2, pf: 2, fgm: 3, fga: 7, tpm: 0, tpa: 0, ftm: 1, fta: 2 };   // +0 = 7 PTS -> total 65

    var doneDBase = {};
    doneDBase[st[0]] = { mp: 32, pts: 19, reb: 6, rebOff: 2, rebDef: 4, ast: 8, stl: 3, blk: 0, to: 2, pf: 2, fgm: 7, fga: 15, tpm: 2, tpa: 5, ftm: 3, fta: 4 }; // +3 = 22 PTS
    doneDBase[st[1]] = { mp: 31, pts: 18, reb: 5, rebOff: 1, rebDef: 4, ast: 4, stl: 2, blk: 0, to: 1, pf: 2, fgm: 7, fga: 14, tpm: 3, tpa: 6, ftm: 1, fta: 2 }; // +0 = 18 PTS
    doneDBase[st[2]] = { mp: 29, pts: 11, reb: 7, rebOff: 2, rebDef: 5, ast: 2, stl: 1, blk: 1, to: 2, pf: 3, fgm: 5, fga: 10, tpm: 0, tpa: 2, ftm: 1, fta: 2 }; // +3 = 14 PTS
    doneDBase[st[3]] = { mp: 30, pts: 13, reb: 9, rebOff: 3, rebDef: 6, ast: 2, stl: 1, blk: 2, to: 1, pf: 2, fgm: 5, fga: 10, tpm: 0, tpa: 1, ftm: 3, fta: 4 }; // +2 = 15 PTS
    doneDBase[st[4]] = { mp: 28, pts: 12, reb: 9, rebOff: 3, rebDef: 6, ast: 1, stl: 1, blk: 2, to: 2, pf: 2, fgm: 5, fga: 9, tpm: 0, tpa: 0, ftm: 2, fta: 3 };  // +0 = 12 PTS -> total 81

    return [
      {
        id: "MT-LIVE-01",
        opponent: "Tim Lawan B",
        date: "2025-04-25",
        venue: "GOR Among Rogo",
        type: "Liga Resmi",
        status: "live", // 'live' | 'scheduled' | 'done'
        quarter: "Q4",
        clockSec: 222,
        oppScore: 64,
        starters: st.slice(),
        bench: bn.slice(),
        syncedToStore: false,
        baseStats: liveBase,
        events: [
          makeLog(1, "Q1", "08:40", st[0], "fg_hit"),
          makeLog(2, "Q1", "07:15", st[1], "tp_hit"),
          makeLog(3, "Q2", "06:30", st[2], "fg_hit"),
          makeLog(4, "Q2", "05:10", st[3], "ft_hit"),
          makeLog(5, "Q2", "04:05", st[4], "reb_def"),
          makeLog(6, "Q3", "07:50", st[0], "ast"),
          makeLog(7, "Q3", "06:12", st[0], "tp_hit"),
          makeLog(8, "Q3", "04:40", st[1], "fg_hit"),
          makeLog(9, "Q4", "05:18", st[4], "reb_def"),
          makeLog(10, "Q4", "05:02", st[2], "fg_hit"),
          makeLog(11, "Q4", "04:35", st[1], "pf"),
          makeLog(12, "Q4", "04:10", st[0], "tp_hit")
        ]
      },
      {
        id: "MT-SCH-02",
        opponent: "Tim Lawan G",
        date: "2025-05-02",
        venue: "GOR Among Rogo",
        type: "Liga Resmi",
        status: "scheduled",
        quarter: "Q1",
        clockSec: 600,
        oppScore: 0,
        starters: st.slice(),
        bench: bn.slice(),
        syncedToStore: false,
        events: []
      },
      {
        id: "MT-SCH-03",
        opponent: "Tim Lawan H",
        date: "2025-05-09",
        venue: "GOR Klebengan",
        type: "Turnamen",
        status: "scheduled",
        quarter: "Q1",
        clockSec: 600,
        oppScore: 0,
        starters: st.slice(),
        bench: bn.slice(),
        syncedToStore: false,
        events: []
      },
      {
        id: "MT-DONE-04",
        opponent: "Tim Lawan C",
        date: "2025-04-18",
        venue: "GOR Klebengan",
        type: "Liga Resmi",
        status: "done",
        quarter: "Q4",
        clockSec: 0,
        oppScore: 61,
        starters: st.slice(),
        bench: bn.slice(),
        syncedToStore: true,
        baseStats: doneCBase,
        events: [
          makeLog(1, "Q1", "09:10", st[0], "tp_hit"),
          makeLog(2, "Q1", "08:00", st[1], "fg_hit"),
          makeLog(3, "Q2", "07:20", st[2], "fg_hit"),
          makeLog(4, "Q2", "05:30", st[3], "fg_hit"),
          makeLog(5, "Q3", "06:40", st[4], "reb_off"),
          makeLog(6, "Q3", "05:10", st[0], "ast"),
          makeLog(7, "Q4", "02:30", st[0], "fg_hit"),
          makeLog(8, "Q4", "01:10", st[1], "ft_hit")
        ]
      },
      {
        id: "MT-DONE-05",
        opponent: "Tim Lawan D",
        date: "2025-04-11",
        venue: "GOR UMY",
        type: "Turnamen",
        status: "done",
        quarter: "Q4",
        clockSec: 0,
        oppScore: 74,
        starters: st.slice(),
        bench: bn.slice(),
        syncedToStore: true,
        baseStats: doneDBase,
        events: [
          makeLog(1, "Q1", "08:50", st[0], "fg_hit"),
          makeLog(2, "Q2", "06:20", st[2], "tp_hit"),
          makeLog(3, "Q3", "04:10", st[3], "fg_hit"),
          makeLog(4, "Q4", "01:40", st[0], "ft_hit")
        ]
      }
    ];
  }

  function loadMatches() {
    try {
      var raw = localStorage.getItem(ST_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch (e) {}
    var seeded = seedMatches();
    saveMatches(seeded);
    return seeded;
  }

  function saveMatches(arr) {
    try { localStorage.setItem(ST_KEY, JSON.stringify(arr)); } catch (e) {}
  }

  var state = {
    view: "list", // 'list' | 'create' | 'live' | 'finalize' | 'archive'
    returnView: "list",
    filterStatus: "ALL",
    search: "",
    page: 1,
    activeMatchId: "MT-LIVE-01",
    targetPlayerId: null,
    timerRunning: false,
    timerHandle: null,
    banner: null,
    createForm: null,
    createErrors: {}
  };

  function getMatch(id) {
    var list = loadMatches();
    return list.find(function (m) { return m.id === (id || state.activeMatchId); }) || list[0] || null;
  }

  function updateMatch(id, fn) {
    var list = loadMatches();
    var m = list.find(function (x) { return x.id === id; });
    if (!m) return null;
    fn(m);
    saveMatches(list);
    return m;
  }

  function formatDateID(iso) {
    if (!iso) return "—";
    var d = new Date(iso + "T00:00:00");
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
  }

  function fmtClock(sec) {
    var s = Math.max(0, sec | 0);
    var mm = String(Math.floor(s / 60)).padStart(2, "0");
    var ss = String(s % 60).padStart(2, "0");
    return mm + ":" + ss;
  }

  function computeBoxScore(m) {
    var map = {};
    var players = SpiritzStore.getPlayers();
    var rosterIds = [].concat(m.starters || [], m.bench || []);
    var baseMap = m.baseStats || {};
    var teamPts = 0;

    function emptyQuarterMap() {
      return {
        Q1: { pts: 0, reb: 0, ast: 0, fgm: 0, fga: 0 },
        Q2: { pts: 0, reb: 0, ast: 0, fgm: 0, fga: 0 },
        Q3: { pts: 0, reb: 0, ast: 0, fgm: 0, fga: 0 },
        Q4: { pts: 0, reb: 0, ast: 0, fgm: 0, fga: 0 }
      };
    }

    rosterIds.forEach(function (pid) {
      var p = players.find(function (x) { return x.id === pid; });
      if (!p) return;
      var b = baseMap[pid];
      var isSt = (m.starters || []).indexOf(pid) !== -1;
      map[pid] = {
        id: pid, number: p.number, name: p.name, pos: p.position,
        isStarter: isSt,
        mp: b ? (b.mp || (isSt ? 26 : 14)) : (isSt ? 26 : 14),
        pts: b ? (b.pts || 0) : 0,
        reb: b ? (b.reb || 0) : 0,
        rebOff: b ? (b.rebOff || 0) : 0,
        rebDef: b ? (b.rebDef || 0) : 0,
        ast: b ? (b.ast || 0) : 0,
        stl: b ? (b.stl || 0) : 0,
        blk: b ? (b.blk || 0) : 0,
        to: b ? (b.to || 0) : 0,
        pf: b ? (b.pf || 0) : 0,
        fgm: b ? (b.fgm || 0) : 0,
        fga: b ? (b.fga || 0) : 0,
        tpm: b ? (b.tpm || 0) : 0,
        tpa: b ? (b.tpa || 0) : 0,
        ftm: b ? (b.ftm || 0) : 0,
        fta: b ? (b.fta || 0) : 0,
        qMap: emptyQuarterMap()
      };
      if (b && b.pts) teamPts += b.pts;
    });
    (m.events || []).forEach(function (ev) {
      if (ev.type === "sub") return;
      var s = map[ev.playerId];
      if (!s) return;
      var qKey = (ev.quarter === "Q1" || ev.quarter === "Q2" || ev.quarter === "Q3" || ev.quarter === "Q4") ? ev.quarter : "Q4";
      var qRow = s.qMap[qKey];
      switch (ev.type) {
        case "ft_hit": s.pts += 1; s.ftm += 1; s.fta += 1; teamPts += 1; qRow.pts += 1; break;
        case "ft_miss": s.fta += 1; break;
        case "fg_hit": s.pts += 2; s.fgm += 1; s.fga += 1; teamPts += 2; qRow.pts += 2; qRow.fgm += 1; qRow.fga += 1; break;
        case "fg_miss": s.fga += 1; qRow.fga += 1; break;
        case "tp_hit": s.pts += 3; s.tpm += 1; s.tpa += 1; s.fgm += 1; s.fga += 1; teamPts += 3; qRow.pts += 3; qRow.fgm += 1; qRow.fga += 1; break;
        case "tp_miss": s.tpa += 1; s.fga += 1; qRow.fga += 1; break;
        case "reb_off": s.reb += 1; s.rebOff += 1; qRow.reb += 1; break;
        case "reb_def": s.reb += 1; s.rebDef += 1; qRow.reb += 1; break;
        case "ast": s.ast += 1; qRow.ast += 1; break;
        case "stl": s.stl += 1; break;
        case "blk": s.blk += 1; break;
        case "to": s.to += 1; break;
        case "pf": s.pf += 1; break;
      }
    });
    var rows = Object.keys(map).map(function (k) {
      var r = map[k];
      if (!m.baseStats) {
        var perQMp = Math.floor(r.mp / 4);
        var remMp = r.mp - perQMp * 4;
        r.quarters = ["Q1", "Q2", "Q3", "Q4"].map(function (q, idx) {
          var qr = r.qMap[q];
          return { q: q, pts: qr.pts, reb: qr.reb, ast: qr.ast, fg: qr.fgm + " / " + qr.fga, mp: (perQMp + (idx < remMp ? 1 : 0)) + "m" };
        });
      }
      return r;
    });
    return { rows: rows, teamPts: teamPts, map: map };
  }

  function statusPill(m) {
    if (m.status === "live") return '<span class="st-pill st-pill-live">● LIVE (' + esc(m.quarter) + ')</span>';
    if (m.status === "scheduled") return '<span class="st-pill st-pill-scheduled">Terjadwal</span>';
    return '<span class="st-pill st-pill-done">Selesai</span>';
  }

  function syncNav() {
    var grp = (state.view === "live") ? "live" : (state.view === "archive" || state.view === "finalize") ? "archive" : "list";
    document.querySelectorAll("#st-nav .st-nav-item").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-st-nav") === grp);
    });
  }

  function renderBanner() {
    if (!state.banner) return "";
    var cls = state.banner.tone === "red" ? "st-alert-red" : "st-alert-green";
    return '<div class="st-alert ' + cls + '"><div><div class="st-alert-title">' + esc(state.banner.title) + '</div><div>' + esc(state.banner.desc) + '</div></div><button type="button" class="st-btn st-btn-sm st-btn-outline" onclick="stApp.clearBanner()">Tutup</button></div>';
  }

  function openModal(html) {
    document.getElementById("st-modal-dialog").innerHTML = html;
    document.getElementById("st-modal-root").hidden = false;
  }

  function closeModal() {
    document.getElementById("st-modal-root").hidden = true;
    document.getElementById("st-modal-dialog").innerHTML = "";
  }

  /* ---- VIEW 1: DAFTAR & MANAJEMEN LAGA ---- */
  function renderList(isArchiveOnly) {
    var all = loadMatches();
    var cAll = all.length;
    var cLive = all.filter(function (m) { return m.status === "live"; }).length;
    var cSch = all.filter(function (m) { return m.status === "scheduled"; }).length;
    var cDone = all.filter(function (m) { return m.status === "done"; }).length;

    var q = state.search.trim().toLowerCase();
    var filtered = all.filter(function (m) {
      if (isArchiveOnly && m.status !== "done") return false;
      if (!isArchiveOnly && state.filterStatus !== "ALL" && m.status !== state.filterStatus) return false;
      if (q && m.opponent.toLowerCase().indexOf(q) === -1 && m.venue.toLowerCase().indexOf(q) === -1) return false;
      return true;
    });

    var perPage = 5;
    var totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
    if (state.page > totalPages) state.page = totalPages;
    var start = (state.page - 1) * perPage;
    var pageItems = filtered.slice(start, start + perPage);

    var rowsHtml = pageItems.map(function (m) {
      var bx = computeBoxScore(m);
      var scoreText = m.status === "scheduled" ? "—" : (bx.teamPts + " – " + m.oppScore);
      var aksi = "";
      if (m.status === "live") {
        aksi = '<button type="button" class="st-btn st-btn-sm st-btn-orange" onclick="stApp.openLive(\'' + m.id + '\')">Lanjutkan Live</button> <button type="button" class="st-btn st-btn-sm st-btn-outline" onclick="stApp.openCreate(\'' + m.id + '\')">Edit Info</button>';
      } else if (m.status === "scheduled") {
        aksi = '<button type="button" class="st-btn st-btn-sm st-btn-navy" onclick="stApp.startScheduled(\'' + m.id + '\')">Mulai Live</button> <button type="button" class="st-btn st-btn-sm st-btn-outline" onclick="stApp.openCreate(\'' + m.id + '\')">Edit Roster</button>';
      } else {
        aksi = '<button type="button" class="st-btn st-btn-sm st-btn-soft" onclick="stApp.openFinalize(\'' + m.id + '\')">Lihat Box Score</button> <button type="button" class="st-btn st-btn-sm st-btn-outline" onclick="stApp.openLive(\'' + m.id + '\')">Koreksi Log</button>';
      }
      var jenisPill = m.type === "Liga Resmi" ? '<span class="st-pill st-pill-blue">Liga Resmi</span>' : '<span class="st-pill st-pill-amber">' + esc(m.type) + '</span>';
      return '<tr class="' + (m.status === "live" ? "is-live-row" : "") + '">' +
        '<td style="white-space:nowrap;">' + esc(SpiritzStore.formatDateShort(m.date)) + '</td>' +
        '<td><strong>Spiritz vs ' + esc(m.opponent) + '</strong></td>' +
        '<td>' + jenisPill + '</td>' +
        '<td>' + esc(m.venue) + '</td>' +
        '<td>' + statusPill(m) + '</td>' +
        '<td style="white-space:nowrap;"><strong>' + esc(scoreText) + '</strong></td>' +
        '<td style="white-space:nowrap;"><div class="st-aksi-group">' + aksi + '</div></td></tr>';
    }).join("") || '<tr><td colspan="7" style="text-align:center;padding:28px;color:var(--st-muted);">Belum ada pertandingan sesuai filter.</td></tr>';

    var pagBtns = "";
    for (var i = 1; i <= totalPages; i++) {
      pagBtns += '<button type="button" class="st-page-btn' + (i === state.page ? " is-active" : "") + '" onclick="stApp.setPage(' + i + ')">' + i + '</button>';
    }

    return '<div class="st-breadcrumb">Staff Data / ' + (isArchiveOnly ? "Arsip Box Score" : "Daftar &amp; Manajemen Laga") + '</div>' +
      '<div class="st-header-row"><div><h1 class="st-title">' + (isArchiveOnly ? "Arsip Box Score" : "Daftar &amp; Manajemen Laga") + '</h1>' +
      '<p class="st-subtitle">' + (isArchiveOnly ? "Tinjau seluruh box score pertandingan yang telah selesai dan tersinkron ke Pelatih." : "Kelola jadwal pertandingan, buat laga baru, lanjutkan pencatatan live, atau tinjau arsip box score.") + '</p></div>' +
      (!isArchiveOnly ? '<button type="button" class="st-btn st-btn-orange" onclick="stApp.openCreate(null)">+ Buat Pertandingan Baru</button>' : '') + '</div>' +
      renderBanner() +
      '<div class="st-toolbar">' +
      (!isArchiveOnly
        ? '<div class="st-filter-pills">' +
          '<button type="button" class="st-fpill' + (state.filterStatus === "ALL" ? " is-active" : "") + '" onclick="stApp.setFilter(\'ALL\')">Semua Laga (' + cAll + ')</button>' +
          '<button type="button" class="st-fpill is-live-pill' + (state.filterStatus === "live" ? " is-active" : "") + '" onclick="stApp.setFilter(\'live\')">● Sedang LIVE (' + cLive + ')</button>' +
          '<button type="button" class="st-fpill' + (state.filterStatus === "scheduled" ? " is-active" : "") + '" onclick="stApp.setFilter(\'scheduled\')">Terjadwal (' + cSch + ')</button>' +
          '<button type="button" class="st-fpill' + (state.filterStatus === "done" ? " is-active" : "") + '" onclick="stApp.setFilter(\'done\')">Selesai (' + cDone + ')</button>' +
          '</div>'
        : '<div style="font-size:13px;font-weight:700;color:var(--st-navy);">' + cDone + ' Pertandingan Selesai</div>') +
      '<div style="width:240px;"><input id="st-search-inp" class="st-input" placeholder="Cari lawan atau GOR..." value="' + esc(state.search) + '" oninput="stApp.setSearch(this.value)" /></div></div>' +
      '<div class="st-table-wrap"><div class="st-table-scroll"><table class="st-table">' +
      '<thead><tr><th>Tanggal</th><th>Pertandingan</th><th>Jenis</th><th>Tempat (GOR)</th><th>Status</th><th>Skor</th><th>Aksi</th></tr></thead>' +
      '<tbody>' + rowsHtml + '</tbody></table></div></div>' +
      '<div class="st-pagination"><span>Menampilkan ' + (filtered.length ? (start + 1) + "–" + Math.min(start + perPage, filtered.length) : "0") + ' dari ' + filtered.length + ' pertandingan tercatat</span>' +
      '<div class="st-page-btns"><button type="button" class="st-page-btn" ' + (state.page <= 1 ? "disabled" : "") + ' onclick="stApp.setPage(' + (state.page - 1) + ')">Sebelumnya</button>' + pagBtns +
      '<button type="button" class="st-page-btn" ' + (state.page >= totalPages ? "disabled" : "") + ' onclick="stApp.setPage(' + (state.page + 1) + ')">Berikutnya</button></div></div>';
  }

  /* ---- VIEW 2 & 3: BUAT LAGA & SUSUNAN STARTER (+ VALIDASI A1) ---- */
  function renderCreate() {
    var f = state.createForm;
    var err = state.createErrors || {};
    var players = SpiritzStore.getPlayers();
    var starterCount = f.starters.length;
    var hasErr = Object.keys(err).length > 0;

    return '<div class="st-breadcrumb"><span class="st-breadcrumb-link" onclick="stApp.go(\'list\')">Daftar &amp; Manajemen Laga</span> / ' + (f.id ? "Edit Laga &amp; Roster" : "Buat Laga Baru") + '</div>' +
      '<div class="st-header-row"><div class="st-title-line"><button type="button" class="st-back-btn" onclick="stApp.go(\'list\')">←</button>' +
      '<div><h1 class="st-title">' + (f.id ? "Edit Laga &amp; Susunan Starter" : "Buat Laga &amp; Susunan Starter") + '</h1>' +
      '<p class="st-subtitle">Lengkapi identitas laga dan pilih tepat 5 pemain inti (Starter) sebelum pencatatan live.</p></div></div></div>' +
      (hasErr ? '<div class="st-alert st-alert-red"><div><div class="st-alert-title">Pertandingan belum dapat disimpan (Validasi A1)</div><div>' + esc(err._summary || "Periksa isian bertanda merah dan pastikan tepat 5 Starter dipilih.") + '</div></div></div>' : '') +
      '<div class="st-card"><h2 class="st-card-title">1. Informasi Pertandingan</h2><div class="st-form-grid-4">' +
      '<div><label class="st-field-label">Tim Lawan *</label><input class="st-input' + (err.opponent ? " is-error" : "") + '" placeholder="Contoh: Tim Lawan X" value="' + esc(f.opponent) + '" oninput="stApp.updCreate(\'opponent\', this.value)" />' + (err.opponent ? '<div class="st-field-err">' + esc(err.opponent) + '</div>' : '') + '</div>' +
      '<div><label class="st-field-label">Tanggal Laga *</label><input class="st-input' + (err.date ? " is-error" : "") + '" type="date" value="' + esc(f.date) + '" oninput="stApp.updCreate(\'date\', this.value)" />' + (err.date ? '<div class="st-field-err">' + esc(err.date) + '</div>' : '') + '</div>' +
      '<div><label class="st-field-label">Tempat (GOR) *</label><input class="st-input' + (err.venue ? " is-error" : "") + '" placeholder="Contoh: GOR Among Rogo" value="' + esc(f.venue) + '" oninput="stApp.updCreate(\'venue\', this.value)" />' + (err.venue ? '<div class="st-field-err">' + esc(err.venue) + '</div>' : '') + '</div>' +
      '<div><label class="st-field-label">Jenis Pertandingan *</label><select class="st-select" onchange="stApp.updCreate(\'type\', this.value)">' +
      '<option value="Liga Resmi"' + (f.type === "Liga Resmi" ? " selected" : "") + '>Liga Resmi</option>' +
      '<option value="Turnamen"' + (f.type === "Turnamen" ? " selected" : "") + '>Turnamen</option>' +
      '<option value="Friendly"' + (f.type === "Friendly" ? " selected" : "") + '>Friendly / Sparring</option></select></div></div></div>' +
      '<div class="st-card"><div class="st-card-head"><h2 class="st-card-title" style="margin:0;">2. Susunan Pemain (Pilih 5 Starter)</h2>' +
      '<span class="st-pill ' + (starterCount === 5 ? "st-pill-done" : "st-pill-amber") + '">' + starterCount + ' / 5 Starter Dipilih</span></div>' +
      (err.starters ? '<div class="st-field-err" style="margin-bottom:10px;">' + esc(err.starters) + '</div>' : '') +
      '<p style="margin:0 0 12px;font-size:12px;color:var(--st-muted);">Klik pemain untuk memilih sebagai <strong>Starter</strong> (maks. 5). Pemain sisanya otomatis masuk sebagai cadangan (<strong>Bench</strong>).</p>' +
      '<div class="st-roster-grid">' +
      players.map(function (p) {
        var isS = f.starters.indexOf(p.id) !== -1;
        return '<button type="button" class="st-roster-card' + (isS ? " is-starter" : "") + '" onclick="stApp.toggleStarter(\'' + p.id + '\')">' +
          '<div><div style="font-weight:700;font-size:12.5px;color:var(--st-navy);">#' + esc(p.number) + ' ' + esc(p.name) + '</div>' +
          '<div style="font-size:11px;color:var(--st-muted);">' + esc(p.positionLabel) + '</div></div>' +
          '<span class="st-pill ' + (isS ? "st-pill-amber" : "st-pill-blue") + '">' + (isS ? "Starter" : "Bench") + '</span></button>';
      }).join("") + '</div></div>' +
      '<div style="display:flex;justify-content:flex-end;gap:10px;">' +
      '<button type="button" class="st-btn st-btn-outline" onclick="stApp.go(\'list\')">Batal</button>' +
      (f.origStatus === "live"
        ? '<button type="button" class="st-btn st-btn-orange" onclick="stApp.saveCreate(\'live\')">Simpan &amp; Kembali ke Live</button>'
        : '<button type="button" class="st-btn st-btn-soft" onclick="stApp.saveCreate(\'scheduled\')">' + (f.id ? "Simpan Perubahan" : "Simpan Terjadwal") + '</button>' +
          '<button type="button" class="st-btn st-btn-orange" onclick="stApp.saveCreate(\'live\')">Mulai Pencatatan Live</button>') +
      '</div>';
  }

  /* ---- VIEW 4: KONSOL PENCATATAN REALTIME ---- */
  function renderLive() {
    var m = getMatch();
    if (!m) return renderList(false);
    var bx = computeBoxScore(m);
    var players = SpiritzStore.getPlayers();
    var pMap = {};
    players.forEach(function (p) { pMap[p.id] = p; });

    if (!state.targetPlayerId || (m.starters || []).indexOf(state.targetPlayerId) === -1) {
      state.targetPlayerId = (m.starters || [])[0] || null;
    }
    var targetP = pMap[state.targetPlayerId];
    var recentEvents = (m.events || []).slice().reverse();

    var activeCards = (m.starters || []).map(function (pid) {
      var p = pMap[pid];
      var s = bx.map[pid] || { pts: 0, reb: 0, ast: 0, pf: 0 };
      if (!p) return "";
      var isT = pid === state.targetPlayerId;
      return '<div class="st-player-active-card' + (isT ? " is-target" : "") + '" onclick="stApp.pickTarget(\'' + pid + '\')">' +
        '<div><div style="font-weight:800;font-size:13px;color:var(--st-navy);">#' + esc(p.number) + ' ' + esc(p.name) + ' (' + esc(p.position) + ')</div>' +
        '<div style="font-size:11.5px;color:var(--st-muted);margin-top:2px;">' + s.pts + ' PTS &bull; ' + s.reb + ' REB &bull; ' + s.ast + ' AST &bull; ' + s.pf + ' PF</div></div>' +
        '<button type="button" class="st-btn st-btn-sm st-btn-outline" onclick="event.stopPropagation();stApp.openSubModal(\'' + pid + '\')">Tarik ⇄</button></div>';
    }).join("");

    var benchBtns = (m.bench || []).slice(0, 6).map(function (pid) {
      var p = pMap[pid];
      if (!p) return "";
      return '<button type="button" class="st-bench-btn" onclick="stApp.openSubModal(null, \'' + pid + '\')">#' + esc(p.number) + ' ' + esc(p.name.split(" ")[0]) + ' (' + esc(p.position) + ') ↑</button>';
    }).join("");

    var logRows = recentEvents.map(function (ev) {
      var p = pMap[ev.playerId];
      var em = evMeta(ev.type);
      var label = ev.type === "sub" ? ev.note : ("#" + (p ? p.number : "?") + " " + (p ? p.name : "Pemain") + " — " + em.log);
      return '<div class="st-log-row"><div style="min-width:0;"><span class="st-log-meta">#' + ev.no + ' &nbsp;' + esc(ev.quarter) + ' ' + esc(ev.clock) + '</span> ' +
        '<span style="font-weight:600;color:var(--st-navy);">' + esc(label) + '</span></div>' +
        (ev.type !== "sub"
          ? '<div style="display:flex;gap:6px;flex-shrink:0;"><button type="button" class="st-btn st-btn-sm st-btn-outline" onclick="stApp.openEditLog(\'' + ev.id + '\')">Edit</button>' +
            '<button type="button" class="st-btn st-btn-sm st-btn-danger-soft" onclick="stApp.deleteLog(\'' + ev.id + '\')">Hapus</button></div>'
          : '') + '</div>';
    }).join("") || '<div style="text-align:center;padding:20px;color:var(--st-muted);font-size:12.5px;">Belum ada kejadian tercatat. Klik tombol di atas untuk mencatat aksi pertama.</div>';

    var shotBtns = EVENT_TYPES.filter(function (e) { return e.group === "shot"; }).map(function (e) {
      return '<button type="button" class="st-pad-btn ' + e.cls + '" onclick="stApp.logEvent(\'' + e.key + '\')">' + esc(e.label) + '</button>';
    }).join("");
    var ctrlBtns = EVENT_TYPES.filter(function (e) { return e.group === "ctrl"; }).map(function (e) {
      return '<button type="button" class="st-pad-btn ' + e.cls + '" onclick="stApp.logEvent(\'' + e.key + '\')">' + esc(e.label) + '</button>';
    }).join("");

    var isDoneMode = m.status === "done";
    return '<div class="st-breadcrumb"><span class="st-breadcrumb-link" onclick="stApp.go(\'' + esc(state.returnView || "list") + '\')">Daftar Laga</span> / vs ' + esc(m.opponent) + ' / ' + (isDoneMode ? "Koreksi Log" : "Pencatatan Live") + '</div>' +
      '<div class="st-header-row"><h1 class="st-title">' + (isDoneMode ? "Koreksi Log Kejadian — vs " : "Konsol Pencatatan Realtime — vs ") + esc(m.opponent) + '</h1>' +
      '<div class="st-actions"><button type="button" class="st-btn st-btn-outline" onclick="stApp.go(\'' + esc(state.returnView || "list") + '\')">← Daftar Laga</button>' +
      '<button type="button" class="st-btn st-btn-orange" onclick="stApp.openFinalize(\'' + m.id + '\')">' + (isDoneMode ? "Lihat Box Score &amp; Simpan" : "Akhiri &amp; Finalisasi Laga") + '</button></div></div>' +
      renderBanner() +
      '<div class="st-scoreboard"><div class="st-sb-left">' + (isDoneMode ? '<span class="st-pill st-pill-done">✓ SELESAI (Koreksi)</span>' : '<span class="st-pill st-pill-live">● LIVE</span>') +
      '<div class="st-sb-score">SPIRITZ <span>' + bx.teamPts + '</span> — ' + m.oppScore + ' ' + esc(m.opponent.toUpperCase()) + '</div>' +
      '<div class="st-sb-group"><span style="font-size:11px;opacity:.75;">Skor Lawan:</span>' +
      '<button type="button" class="st-sb-mini" onclick="stApp.addOppScore(1)">+1</button>' +
      '<button type="button" class="st-sb-mini" onclick="stApp.addOppScore(2)">+2</button>' +
      '<button type="button" class="st-sb-mini" onclick="stApp.addOppScore(3)">+3</button>' +
      '<button type="button" class="st-sb-mini" onclick="stApp.addOppScore(-1)">-1</button></div></div>' +
      '<div class="st-sb-group">' +
      ["Q1", "Q2", "Q3", "Q4", "OT"].map(function (q) {
        return '<button type="button" class="st-sb-mini' + (m.quarter === q ? " is-active" : "") + '" onclick="stApp.setQuarter(\'' + q + '\')">' + q + '</button>';
      }).join("") +
      '<span class="st-timer" id="st-clock">' + fmtClock(m.clockSec) + ' / 10:00</span>' +
      '<button type="button" class="st-sb-mini" onclick="stApp.toggleTimer()">' + (state.timerRunning ? "⏸ Pause" : "▶ Mulai") + '</button></div></div>' +
      '<div class="st-console-grid">' +
      '<div class="st-card" style="margin:0;"><div class="st-card-head"><h2 class="st-card-title" style="margin:0;">1. Pemain di Lapangan (5 Aktif)</h2>' +
      '<button type="button" class="st-btn st-btn-sm st-btn-outline" onclick="stApp.openSubModal()">Substitusi ⇄</button></div>' +
      '<div class="st-active-list">' + activeCards + '</div>' +
      '<div class="st-pad-label" style="margin-top:14px;">Pemain Cadangan (Bench — klik ↑ untuk masuk)</div>' +
      '<div class="st-bench-grid">' + benchBtns + '</div></div>' +
      '<div><div class="st-card"><div class="st-card-head"><h2 class="st-card-title" style="margin:0;">2. Input Kejadian Cepat</h2>' +
      '<span class="st-pill st-pill-amber">Target: ' + (targetP ? "#" + esc(targetP.number) + " " + esc(targetP.name) + " (" + esc(targetP.position) + ")" : "—") + '</span></div>' +
      '<div class="st-pad-label" style="margin-top:2px;">Tembakan &amp; Skor</div><div class="st-pad-grid-4">' + shotBtns + '</div>' +
      '<div class="st-pad-label">Playmaking, Bertahan &amp; Pelanggaran</div><div class="st-pad-grid-5">' + ctrlBtns + '</div></div>' +
      '<div class="st-card" style="margin:0;"><div class="st-card-head"><div><h2 class="st-card-title" style="margin:0;">Log Kejadian Terakhir (Urut: Terbaru di Atas)</h2>' +
      '<div style="font-size:11.5px;color:var(--st-muted);">Total ' + (m.events || []).length + ' kejadian tercatat. Klik Edit/Hapus jika salah input.</div></div>' +
      '<button type="button" class="st-btn st-btn-sm st-btn-outline" ' + (!recentEvents.length ? "disabled" : "") + ' onclick="stApp.undoLast()">↶ Undo Terakhir</button></div>' +
      '<div class="st-log-list">' + logRows + '</div></div></div></div>';
  }

  /* ---- VIEW 7: FINALISASI & VERIFIKASI BOX SCORE ---- */
  function renderFinalize() {
    var m = getMatch();
    if (!m) return renderList(true);
    var bx = computeBoxScore(m);
    var tot = { mp: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, to: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0 };
    bx.rows.forEach(function (r) {
      tot.mp += r.mp; tot.pts += r.pts; tot.reb += r.reb; tot.ast += r.ast; tot.stl += r.stl;
      tot.blk += r.blk; tot.to += r.to; tot.fgm += r.fgm; tot.fga += r.fga; tot.tpm += r.tpm;
      tot.tpa += r.tpa; tot.ftm += r.ftm; tot.fta += r.fta;
    });

    var rowsHtml = bx.rows.map(function (r) {
      return '<tr><td><span class="st-pill st-pill-blue">#' + esc(r.number) + '</span></td>' +
        '<td><strong>' + esc(r.name) + (r.isStarter ? " *" : " (Bench)") + '</strong></td>' +
        '<td>' + esc(r.pos) + '</td><td>' + r.mp + 'm</td>' +
        '<td style="color:var(--st-blue);font-weight:800;">' + r.pts + '</td>' +
        '<td>' + r.reb + '</td><td>' + r.ast + '</td><td>' + r.stl + '</td><td>' + r.blk + '</td><td>' + r.to + '</td>' +
        '<td>' + r.fgm + '/' + r.fga + '</td><td>' + r.tpm + '/' + r.tpa + '</td><td>' + r.ftm + '/' + r.fta + '</td>' +
        '<td><span class="st-pill st-pill-done">✓ Valid (15 Metrik)</span></td></tr>';
    }).join("");

    var isDoneFin = m.status === "done";
    var backClick = isDoneFin ? "stApp.go('" + esc(state.returnView || "list") + "')" : "stApp.openLive('" + m.id + "')";
    return '<div class="st-breadcrumb"><span class="st-breadcrumb-link" onclick="stApp.go(\'' + esc(state.returnView || "list") + '\')">Daftar Laga</span> / vs ' + esc(m.opponent) + ' / Finalisasi Box Score</div>' +
      '<div class="st-header-row"><div class="st-title-line"><button type="button" class="st-back-btn" onclick="' + backClick + '" title="' + (isDoneFin ? "Kembali ke Daftar Laga" : "Kembali ke Konsol Live") + '">←</button>' +
      '<h1 class="st-title">Finalisasi &amp; Verifikasi Box Score — vs ' + esc(m.opponent) + '</h1></div></div>' +
      renderBanner() +
      '<div class="st-final-banner"><div><div style="font-size:12px;opacity:.85;"><span class="st-pill st-pill-done" style="margin-right:8px;">✓ ' + (isDoneFin ? "SELESAI" : "SIAP FINALISASI") + ' • ' + esc(m.quarter) + '</span>' +
      esc(formatDateID(m.date)) + ' • ' + esc(m.venue) + ' • ' + esc(m.type) + ' • ' + (m.events || []).length + ' Event Tercatat</div>' +
      '<div class="st-final-score">TIM BASKET SPIRITZ <span>' + bx.teamPts + '</span> — ' + m.oppScore + ' ' + esc(m.opponent.toUpperCase()) + '</div></div>' +
      '<div class="st-actions"><button type="button" class="st-btn st-btn-outline" onclick="stApp.openLive(\'' + m.id + '\')">' + (isDoneFin ? "Koreksi Log Event" : "Kembali ke Konsol Live") + '</button></div></div>' +
      '<div class="st-table-wrap"><div class="st-table-scroll"><table class="st-table">' +
      '<thead><tr><th>No.</th><th>Nama Pemain</th><th>Pos</th><th>MP</th><th>PTS</th><th>REB</th><th>AST</th><th>STL</th><th>BLK</th><th>TO</th><th>FG</th><th>3P</th><th>FT</th><th>Status</th></tr></thead>' +
      '<tbody>' + rowsHtml +
      '<tr class="is-total-row"><td>—</td><td>TOTAL TIM SPIRITZ</td><td>—</td><td>' + tot.mp + 'm</td><td style="color:var(--st-orange);">' + tot.pts + '</td>' +
      '<td>' + tot.reb + '</td><td>' + tot.ast + '</td><td>' + tot.stl + '</td><td>' + tot.blk + '</td><td>' + tot.to + '</td>' +
      '<td>' + tot.fgm + '/' + tot.fga + '</td><td>' + tot.tpm + '/' + tot.tpa + '</td><td>' + tot.ftm + '/' + tot.fta + '</td>' +
      '<td><span class="st-pill st-pill-done">✓ 100% Sinkron Skor</span></td></tr></tbody></table></div></div>' +
      '<div class="st-card" style="margin-top:16px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">' +
      '<div style="font-size:12.5px;color:var(--st-muted);">' + (m.syncedToStore ? '✓ Statistik laga ini sudah tersinkronisasi ke halaman Pelatih (PL01–PL04) &amp; pembanding SC03 Scout.' : 'Setelah dikunci, seluruh 15 metrik langsung tersinkronisasi ke halaman Pelatih &amp; pembanding SC03 Scout.') + '</div>' +
      '<div class="st-actions"><button type="button" class="st-btn st-btn-outline" onclick="stApp.saveDraftFinalize()">Simpan Draft</button>' +
      '<button type="button" class="st-btn st-btn-orange" onclick="stApp.lockAndSync(\'' + m.id + '\')">' + (m.syncedToStore ? "Perbarui Sinkronisasi ✓" : "Kunci &amp; Finalisasi Laga ✓") + '</button></div></div>';
  }

  function render() {
    syncNav();
    var main = document.getElementById("st-main");
    if (state.view === "create") main.innerHTML = renderCreate();
    else if (state.view === "live") main.innerHTML = renderLive();
    else if (state.view === "finalize") main.innerHTML = renderFinalize();
    else if (state.view === "archive") main.innerHTML = renderList(true);
    else main.innerHTML = renderList(false);
  }

  function stopTimer() {
    if (state.timerHandle) { clearInterval(state.timerHandle); state.timerHandle = null; }
    state.timerRunning = false;
  }

  window.stApp = {
    go: function (view) { stopTimer(); state.view = view; state.page = 1; state.banner = null; render(); },
    clearBanner: function () { state.banner = null; render(); },
    setFilter: function (f) { state.filterStatus = f; state.page = 1; render(); },
    setSearch: function (v) {
      state.search = v; state.page = 1; render();
      var el = document.getElementById("st-search-inp");
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    },
    setPage: function (pg) { state.page = pg; render(); },
    resetDemo: function () {
      openModal('<h3 class="st-modal-title">Reset seluruh data demo?</h3><p class="st-modal-sub">Daftar pertandingan ST01, log kejadian, dan statistik tersinkronisasi di Pelatih akan dikembalikan ke data awal.</p>' +
        '<div class="st-modal-actions"><button type="button" class="st-btn st-btn-outline" onclick="stApp.closeModal()">Batal</button>' +
        '<button type="button" class="st-btn st-btn-orange" onclick="stApp.confirmReset()">Reset Data</button></div>');
    },
    confirmReset: function () {
      stopTimer();
      SpiritzStore.resetDB();
      saveMatches(seedMatches());
      closeModal();
      state.activeMatchId = "MT-LIVE-01";
      state.view = "list";
      state.returnView = "list";
      state.banner = { tone: "green", title: "Data demo berhasil direset", desc: "Daftar pertandingan ST01 dan statistik Pelatih kembali ke data awal." };
      render();
    },
    closeModal: closeModal,

    openCreate: function (id) {
      stopTimer();
      var players = SpiritzStore.getPlayers();
      if (id) {
        var m = getMatch(id);
        state.createForm = { id: m.id, origStatus: m.status, opponent: m.opponent, date: m.date, venue: m.venue, type: m.type, starters: (m.starters || []).slice() };
      } else {
        state.createForm = { id: null, origStatus: null, opponent: "", date: "", venue: "", type: "Liga Resmi", starters: players.slice(0, 5).map(function (p) { return p.id; }) };
      }
      state.createErrors = {};
      state.banner = null;
      state.view = "create";
      render();
    },
    updCreate: function (k, v) { state.createForm[k] = v; delete state.createErrors[k]; delete state.createErrors._summary; },
    toggleStarter: function (pid) {
      var arr = state.createForm.starters;
      var idx = arr.indexOf(pid);
      if (idx !== -1) arr.splice(idx, 1);
      else if (arr.length < 5) arr.push(pid);
      else {
        state.createErrors.starters = "Maksimal tepat 5 pemain Starter. Hapus salah satu Starter untuk mengganti.";
        render(); return;
      }
      delete state.createErrors.starters;
      render();
    },
    saveCreate: function (mode) {
      var f = state.createForm;
      var errs = {};
      if (!f.opponent.trim()) errs.opponent = "Nama tim lawan wajib diisi.";
      if (!f.date.trim()) errs.date = "Tanggal laga wajib diisi.";
      if (!f.venue.trim()) errs.venue = "Tempat (GOR) wajib diisi.";
      if (f.starters.length !== 5) errs.starters = "Pilih tepat 5 pemain Starter (saat ini " + f.starters.length + "/5).";
      if (Object.keys(errs).length) {
        errs._summary = "Lengkapi semua isian wajib bertanda merah dan pastikan susunan memiliki tepat 5 Starter.";
        state.createErrors = errs;
        render();
        return;
      }
      var allPlayers = SpiritzStore.getPlayers();
      var bench = allPlayers.map(function (p) { return p.id; }).filter(function (id) { return f.starters.indexOf(id) === -1; });
      var list = loadMatches();
      var targetId = f.id;
      if (f.id) {
        var existing = list.find(function (x) { return x.id === f.id; });
        if (existing) {
          existing.opponent = f.opponent.trim().replace(/^vs\s+/i, "");
          existing.date = f.date;
          existing.venue = f.venue.trim();
          existing.type = f.type;
          existing.starters = f.starters.slice();
          existing.bench = bench;
          if (mode === "live") existing.status = "live";
        }
      } else {
        targetId = "MT-" + Date.now();
        list.unshift({
          id: targetId,
          opponent: f.opponent.trim().replace(/^vs\s+/i, ""),
          date: f.date,
          venue: f.venue.trim(),
          type: f.type,
          status: mode === "live" ? "live" : "scheduled",
          quarter: "Q1",
          clockSec: 600,
          oppScore: 0,
          starters: f.starters.slice(),
          bench: bench,
          syncedToStore: false,
          events: []
        });
      }
      saveMatches(list);
      state.activeMatchId = targetId;
      state.targetPlayerId = f.starters[0];
      if (mode === "live") {
        state.view = "live";
        state.banner = { tone: "green", title: "Laga siap dicatat", desc: "Pilih pemain aktif lalu tekan tombol kejadian cepat." };
      } else {
        state.view = "list";
        state.banner = { tone: "green", title: "Jadwal pertandingan disimpan", desc: "Spiritz vs " + f.opponent.trim() + " tersimpan dengan 5 Starter." };
      }
      render();
    },

    startScheduled: function (id) {
      updateMatch(id, function (m) { m.status = "live"; });
      state.activeMatchId = id;
      state.view = "live";
      state.banner = { tone: "green", title: "Pencatatan live dimulai", desc: "Konsol realtime aktif." };
      render();
    },
    openLive: function (id) {
      stopTimer();
      if (state.view === "list" || state.view === "archive") state.returnView = state.view;
      state.activeMatchId = id; state.banner = null; state.view = "live"; render();
    },
    openFinalize: function (id) {
      stopTimer();
      if (state.view === "list" || state.view === "archive") state.returnView = state.view;
      state.activeMatchId = id; state.banner = null; state.view = "finalize"; render();
    },

    pickTarget: function (pid) { state.targetPlayerId = pid; render(); },
    setQuarter: function (q) { updateMatch(state.activeMatchId, function (m) { m.quarter = q; }); render(); },
    addOppScore: function (delta) { updateMatch(state.activeMatchId, function (m) { m.oppScore = Math.max(0, (m.oppScore || 0) + delta); }); render(); },
    toggleTimer: function () {
      if (state.timerRunning) { stopTimer(); render(); return; }
      state.timerRunning = true;
      render();
      state.timerHandle = setInterval(function () {
        var m = updateMatch(state.activeMatchId, function (x) { x.clockSec = Math.max(0, (x.clockSec || 0) - 1); });
        var el = document.getElementById("st-clock");
        if (el && m) el.textContent = fmtClock(m.clockSec) + " / 10:00";
        if (m && m.clockSec <= 0) { stopTimer(); render(); }
      }, 1000);
    },
    logEvent: function (type) {
      if (!state.targetPlayerId) return;
      updateMatch(state.activeMatchId, function (m) {
        m.events = m.events || [];
        var nextNo = m.events.length ? m.events[m.events.length - 1].no + 1 : 1;
        m.events.push({ id: "EV-" + Date.now() + "-" + nextNo, no: nextNo, quarter: m.quarter, clock: fmtClock(m.clockSec), playerId: state.targetPlayerId, type: type });
      });
      render();
    },
    undoLast: function () {
      updateMatch(state.activeMatchId, function (m) { if (m.events && m.events.length) m.events.pop(); });
      render();
    },
    deleteLog: function (evId) {
      updateMatch(state.activeMatchId, function (m) { m.events = (m.events || []).filter(function (e) { return e.id !== evId; }); });
      render();
    },

    /* ---- MODAL 04A: SUBSTITUSI PEMAIN ---- */
    openSubModal: function (outId, inId) {
      var m = getMatch();
      var players = SpiritzStore.getPlayers();
      var pMap = {}; players.forEach(function (p) { pMap[p.id] = p; });
      var selOut = outId || state.targetPlayerId || (m.starters || [])[0];
      var selIn = inId || (m.bench || [])[0];
      var outOpts = (m.starters || []).map(function (id) {
        var p = pMap[id]; return '<option value="' + id + '"' + (id === selOut ? " selected" : "") + '>#' + esc(p.number) + ' ' + esc(p.name) + ' (' + esc(p.position) + ')</option>';
      }).join("");
      var inOpts = (m.bench || []).map(function (id) {
        var p = pMap[id]; return '<option value="' + id + '"' + (id === selIn ? " selected" : "") + '>#' + esc(p.number) + ' ' + esc(p.name) + ' (' + esc(p.position) + ')</option>';
      }).join("");
      openModal('<h3 class="st-modal-title">Substitusi Pemain (04A)</h3><p class="st-modal-sub">Pilih pemain aktif yang ditarik keluar dan pemain cadangan yang masuk ke lapangan.</p>' +
        '<div style="display:grid;gap:12px;">' +
        '<div><label class="st-field-label">Pemain Keluar (Aktif)</label><select id="sub-out" class="st-select">' + outOpts + '</select></div>' +
        '<div><label class="st-field-label">Pemain Masuk (Bench)</label><select id="sub-in" class="st-select">' + inOpts + '</select></div></div>' +
        '<div class="st-modal-actions"><button type="button" class="st-btn st-btn-outline" onclick="stApp.closeModal()">Batal</button>' +
        '<button type="button" class="st-btn st-btn-orange" onclick="stApp.confirmSub()">Konfirmasi Substitusi</button></div>');
    },
    confirmSub: function () {
      var outId = document.getElementById("sub-out").value;
      var inId = document.getElementById("sub-in").value;
      var players = SpiritzStore.getPlayers();
      var pOut = players.find(function (x) { return x.id === outId; });
      var pIn = players.find(function (x) { return x.id === inId; });
      if (!pOut || !pIn) return closeModal();
      updateMatch(state.activeMatchId, function (m) {
        m.starters = m.starters.map(function (id) { return id === outId ? inId : id; });
        m.bench = m.bench.map(function (id) { return id === inId ? outId : id; });
        var nextNo = m.events.length ? m.events[m.events.length - 1].no + 1 : 1;
        m.events.push({ id: "EV-" + Date.now(), no: nextNo, quarter: m.quarter, clock: fmtClock(m.clockSec), playerId: inId, outId: outId, type: "sub", note: "Substitusi: #" + pIn.number + " " + pIn.name + " masuk ganti #" + pOut.number + " " + pOut.name });
      });
      state.targetPlayerId = inId;
      closeModal();
      render();
    },

    /* ---- MODAL 04B: KOREKSI & HAPUS LOG ---- */
    openEditLog: function (evId) {
      var m = getMatch();
      var ev = (m.events || []).find(function (e) { return e.id === evId; });
      if (!ev) return;
      var players = SpiritzStore.getPlayers();
      var rosterIds = [].concat(m.starters || [], m.bench || []);
      var pOpts = rosterIds.map(function (id) {
        var p = players.find(function (x) { return x.id === id; });
        return p ? '<option value="' + p.id + '"' + (p.id === ev.playerId ? " selected" : "") + '>#' + esc(p.number) + ' ' + esc(p.name) + ' (' + esc(p.position) + ')</option>' : '';
      }).join("");
      var tOpts = EVENT_TYPES.map(function (t) {
        return '<option value="' + t.key + '"' + (t.key === ev.type ? " selected" : "") + '>' + esc(t.log) + '</option>';
      }).join("");
      var qOpts = ["Q1", "Q2", "Q3", "Q4", "OT"].map(function (q) {
        return '<option value="' + q + '"' + (q === ev.quarter ? " selected" : "") + '>' + q + '</option>';
      }).join("");
      openModal('<h3 class="st-modal-title">Koreksi &amp; Hapus Log #' + ev.no + ' (04B)</h3><p class="st-modal-sub">Perubahan akan langsung menghitung ulang skor dan statistik pemain.</p>' +
        '<div style="display:grid;gap:12px;">' +
        '<div><label class="st-field-label">Pemain</label><select id="el-player" class="st-select">' + pOpts + '</select></div>' +
        '<div class="st-form-grid-2"><div><label class="st-field-label">Kejadian</label><select id="el-type" class="st-select">' + tOpts + '</select></div>' +
        '<div><label class="st-field-label">Kuarter</label><select id="el-quarter" class="st-select">' + qOpts + '</select></div></div></div>' +
        '<div class="st-modal-actions" style="justify-content:space-between;">' +
        '<button type="button" class="st-btn st-btn-danger-soft" onclick="stApp.deleteLogFromModal(\'' + ev.id + '\')">Hapus Kejadian</button>' +
        '<div style="display:flex;gap:8px;"><button type="button" class="st-btn st-btn-outline" onclick="stApp.closeModal()">Batal</button>' +
        '<button type="button" class="st-btn st-btn-orange" onclick="stApp.saveEditLog(\'' + ev.id + '\')">Simpan Koreksi</button></div></div>');
    },
    saveEditLog: function (evId) {
      var pid = document.getElementById("el-player").value;
      var tp = document.getElementById("el-type").value;
      var qt = document.getElementById("el-quarter").value;
      updateMatch(state.activeMatchId, function (m) {
        var ev = (m.events || []).find(function (e) { return e.id === evId; });
        if (ev) { ev.playerId = pid; ev.type = tp; ev.quarter = qt; }
      });
      closeModal();
      render();
    },
    deleteLogFromModal: function (evId) {
      updateMatch(state.activeMatchId, function (m) { m.events = (m.events || []).filter(function (e) { return e.id !== evId; }); });
      closeModal();
      render();
    },

    saveDraftFinalize: function () {
      state.banner = { tone: "green", title: "Draft box score tersimpan", desc: "Anda dapat melanjutkan koreksi sebelum mengunci laga." };
      render();
    },
    lockAndSync: function (id) {
      var m = getMatch(id);
      if (!m) return;
      var bx = computeBoxScore(m);
      var wasSynced = Boolean(m.syncedToStore);
      var syncedCount = 0;
      var participatedIds = {};
      (m.events || []).forEach(function (ev) {
        if (ev.playerId) participatedIds[ev.playerId] = true;
        if (ev.outId) participatedIds[ev.outId] = true;
      });
      var scoreStr = bx.teamPts + "-" + (m.oppScore || 0);
      bx.rows.forEach(function (r) {
        var hasStat = !(r.pts === 0 && r.reb === 0 && r.ast === 0 && r.stl === 0 && r.blk === 0 && r.to === 0 && r.fga === 0 && r.fta === 0);
        if (!r.isStarter && !participatedIds[r.id] && !hasStat) return;
        SpiritzStore.addPlayerGameLog(r.id, {
          matchId: m.id,
          opponent: m.opponent,
          date: m.date,
          venue: m.venue,
          type: m.type,
          score: scoreStr,
          isStarter: r.isStarter,
          pts: r.pts, reb: r.reb, rebOff: r.rebOff, rebDef: r.rebDef,
          ast: r.ast, stl: r.stl, blk: r.blk, to: r.to, pf: r.pf,
          fgm: r.fgm, fga: r.fga, tpm: r.tpm, tpa: r.tpa, ftm: r.ftm, fta: r.fta,
          mp: r.mp,
          quarters: r.quarters
        });
        syncedCount++;
      });
      updateMatch(id, function (x) { x.status = "done"; x.syncedToStore = true; });
      state.banner = {
        tone: "green",
        title: wasSynced ? "Sinkronisasi box score diperbarui" : "Laga berhasil dikunci & tersinkronisasi",
        desc: "Statistik " + syncedCount + " pemain untuk laga vs " + m.opponent + " (" + m.venue + ", skor " + bx.teamPts + "–" + (m.oppScore || 0) + ") telah dikirim ke Dashboard Pelatih (PL01–PL04) & pembanding SC03 Scout."
      };
      render();
    }
  };

  document.addEventListener("DOMContentLoaded", function () {
    var stSidebar = document.getElementById("st-sidebar");
    var stBackdrop = document.getElementById("st-sidebar-backdrop");
    var stMenuBtn = document.getElementById("st-mobile-menu");
    function closeStSidebar() {
      if (stSidebar) stSidebar.classList.remove("open");
      if (stBackdrop) stBackdrop.classList.remove("open");
      if (stMenuBtn) stMenuBtn.setAttribute("aria-expanded", "false");
    }
    if (stMenuBtn) {
      stMenuBtn.addEventListener("click", function () {
        var willOpen = stSidebar && !stSidebar.classList.contains("open");
        if (stSidebar) stSidebar.classList.toggle("open", willOpen);
        if (stBackdrop) stBackdrop.classList.toggle("open", willOpen);
        stMenuBtn.setAttribute("aria-expanded", String(Boolean(willOpen)));
      });
    }
    if (stBackdrop) stBackdrop.addEventListener("click", closeStSidebar);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && stSidebar && stSidebar.classList.contains("open")) closeStSidebar();
    });

    document.querySelectorAll("#st-nav .st-nav-item").forEach(function (btn) {
      btn.addEventListener("click", function () {
        closeStSidebar();
        var target = btn.getAttribute("data-st-nav");
        if (target === "live") {
          var liveM = loadMatches().find(function (m) { return m.status === "live"; }) || loadMatches()[0];
          if (liveM) state.activeMatchId = liveM.id;
        }
        stApp.go(target);
      });
    });
    render();
  });
})();
