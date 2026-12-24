/* =========================================================================
 * 平安夜/圣诞火漆拆信开屏仪式 + 可撕票核销「圣诞专属特权兑换券本」
 * 双人云端实时同步（复用 /api/love-sync 的 openAdventBox v26-* 键值，零后端改动即刻生效）
 * ========================================================================= */
(function () {
  "use strict";

  var SYNC_API = (location.hostname === "love-miao-le.netlify.app" || location.hostname === "localhost" || location.hostname === "127.0.0.1")
    ? "/api/love-sync"
    : "https://love-miao-le.netlify.app/api/love-sync";

  var LETTER_SEEN_KEY = "love-miao-le-eve-letter-2026-seen";
  var VOUCHER_LOCAL_KEY = "love-miao-le-xmas-vouchers-2026-v1";

  var XMAS_VOUCHERS = [
    {
      id: "v26-milktea",
      serial: "NO.2026-1224-01",
      tag: "暖冬投喂",
      icon: "🧋",
      title: "霸王餐 & 奶茶不限量券",
      desc: "火锅、烤肉、热奶茶或当下最馋的任何宵夜，凭券随时召唤胡佳乐全额买单，绝不 AA！",
      valid: "永久有效 · 随时召唤",
      accent: "linear-gradient(180deg, #ff7ab2, #e44487)"
    },
    {
      id: "v26-massage",
      serial: "NO.2026-1224-02",
      tag: "贴身放松",
      icon: "💆‍♀️",
      title: "30 分钟专属肩颈放松券",
      desc: "逛街走累或忙碌了一天，亮出本券立即开启胡佳乐专属肩颈/小腿轻柔按摩，支持免费加钟。",
      valid: "肉卷盖章 · 力度随调",
      accent: "linear-gradient(180deg, #ffa47a, #e86b58)"
    },
    {
      id: "v26-reconcile",
      serial: "NO.2026-1224-03",
      tag: "偏爱特权",
      icon: "🕊️",
      title: "委屈/闹脾气一键和好券",
      desc: "有一点点不开心或想撒娇时出示，胡佳乐 3 分钟内无条件认错、给大抱抱并负责把你哄笑。",
      valid: "咪咪监督 · 全年无休",
      accent: "linear-gradient(180deg, #a78bfa, #7c5ce6)"
    },
    {
      id: "v26-weekend",
      serial: "NO.2026-1224-04",
      tag: "最高权限",
      icon: "👑",
      title: "周末「全听李昊淼的」券",
      desc: "去哪约会、看什么电影、几点起床、吃哪家餐厅，整天 100% 由你一键拍板，胡佳乐微笑听令。",
      valid: "五口之家最高通行证",
      accent: "linear-gradient(180deg, #f59e0b, #e07616)"
    },
    {
      id: "v26-hug",
      serial: "NO.2026-1224-05",
      tag: "雪球担保",
      icon: "🫂",
      title: "60 秒超紧充电公主抱券",
      desc: "附赠雪球、肉卷、咪咪三只毛孩子围观加油，不许提前松手，必须抱到心情能量满格为止！",
      valid: "支持无限续杯抱抱",
      accent: "linear-gradient(180deg, #34d399, #10a37f)"
    },
    {
      id: "v26-wish",
      serial: "NO.2026-1224-06",
      tag: "圣诞终极",
      icon: "✨",
      title: "2026 圣诞万能心愿空白券",
      desc: "你的专属空白支票：无论想让胡佳乐帮你做什么、去哪里看风景，填上什么都百分百兑现。",
      valid: "2026 圣诞限定 · 必兑现",
      accent: "linear-gradient(180deg, #f472b6, #c026d3)"
    }
  ];

  var redeemedMap = {};
  var pendingConfirmId = null;

  function loadLocalVouchers() {
    try {
      var raw = window.localStorage && localStorage.getItem(VOUCHER_LOCAL_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") redeemedMap = parsed;
      }
    } catch (e) {}
  }

  function saveLocalVouchers() {
    try {
      if (window.localStorage) localStorage.setItem(VOUCHER_LOCAL_KEY, JSON.stringify(redeemedMap));
    } catch (e) {}
  }

  function formatStampTime(ts) {
    var d = new Date(Number(ts) || Date.now());
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    var hh = String(d.getHours()).padStart(2, "0");
    var mm = String(d.getMinutes()).padStart(2, "0");
    return y + "." + m + "." + day + " " + hh + ":" + mm;
  }

  function burstSakuraConfetti(originX, originY) {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var layer = document.createElement("div");
    layer.className = "xv-confetti-layer";
    document.body.appendChild(layer);
    var colors = ["#ff7eb3", "#ffd1e6", "#ff4d94", "#ffe082", "#ffffff", "#c084fc"];
    var n = 28;
    for (var i = 0; i < n; i++) {
      var dot = document.createElement("span");
      dot.className = "xv-confetti-dot";
      var ang = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      var dist = 54 + Math.random() * 110;
      dot.style.left = originX + "px";
      dot.style.top = originY + "px";
      dot.style.background = colors[i % colors.length];
      dot.style.setProperty("--dx", (Math.cos(ang) * dist).toFixed(1) + "px");
      dot.style.setProperty("--dy", (Math.sin(ang) * dist - 26).toFixed(1) + "px");
      layer.appendChild(dot);
    }
    setTimeout(function () {
      if (layer.parentNode) layer.parentNode.removeChild(layer);
    }, 1150);
  }

  /* ---------------- A. 平安夜奢华火漆拆信仪式（星光粒子画布 + 3D 视差 + 翻盖抽信编排） ---------------- */
  var overlayEl = document.getElementById("eve-ritual-overlay");
  var fxCanvas = document.getElementById("eve-fx-canvas");
  var fxCtx = fxCanvas ? fxCanvas.getContext("2d") : null;
  var envWrap = document.getElementById("eve-envelope-wrap");
  var envEl = document.getElementById("eve-envelope");
  var waxBtn = document.getElementById("btn-eve-wax");
  var letterCard = document.getElementById("eve-letter-card");
  var btnSkipTop = document.getElementById("btn-eve-skip-top");
  var btnEnterHome = document.getElementById("btn-eve-enter");
  var btnGoVoucher = document.getElementById("btn-eve-go-voucher");
  var btnOpenEveHero = document.getElementById("btn-open-eve-letter");

  var eveRafId = 0;
  var eveRunning = false;
  var eveW = 1280, eveH = 720, eveDpr = 1;
  var eveLastTs = 0;
  var eveTime = 0;
  var eveAmbient = [];
  var eveBursts = [];
  var eveTrail = [];
  var lastTrailAt = 0;
  var reducedMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  function resizeEveCanvas() {
    if (!fxCanvas || !fxCtx) return;
    eveW = window.innerWidth || 1280;
    eveH = window.innerHeight || 720;
    eveDpr = Math.min(window.devicePixelRatio || 1, 2);
    fxCanvas.width = Math.round(eveW * eveDpr);
    fxCanvas.height = Math.round(eveH * eveDpr);
    fxCtx.setTransform(eveDpr, 0, 0, eveDpr, 0, 0);
  }

  function initEveAmbient() {
    eveAmbient = [];
    var n = (window.innerWidth || 1280) < 768 ? 38 : 64;
    for (var i = 0; i < n; i++) {
      var kind = i % 5 === 0 ? "bokeh" : (i % 4 === 0 ? "star" : "snow");
      eveAmbient.push({
        kind: kind,
        x: Math.random() * eveW,
        y: Math.random() * eveH,
        r: kind === "bokeh" ? (14 + Math.random() * 28) : (kind === "star" ? (2.4 + Math.random() * 2.8) : (1.2 + Math.random() * 2.2)),
        vy: kind === "bokeh" ? -(8 + Math.random() * 14) : (14 + Math.random() * 24),
        vx: (Math.random() - 0.5) * 14,
        phase: Math.random() * Math.PI * 2,
        speed: 1.0 + Math.random() * 2.2,
        col: i % 3 === 0 ? "#ffe2b4" : (i % 2 === 0 ? "#ffb4da" : "#fff7fb")
      });
    }
  }

  function drawMiniHeartFx(ctx, x, y, s, col, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.42);
    ctx.bezierCurveTo(-s * 1.05, -s * 0.16, -s * 0.72, -s * 1.12, 0, -s * 0.36);
    ctx.bezierCurveTo(s * 0.72, -s * 1.12, s * 1.05, -s * 0.16, 0, s * 0.42);
    ctx.fill();
    ctx.restore();
  }

  function burstSealMagic(cx, cy) {
    var count = (window.innerWidth || 1280) < 768 ? 52 : 84;
    var cols = ["#fff8e8", "#ffe0a4", "#ff96cc", "#ff5ea8", "#ffd4ec", "#ffffff"];
    for (var i = 0; i < count; i++) {
      var ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.32;
      var spd = 85 + Math.random() * 260;
      eveBursts.push({
        x: cx, y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 56,
        size: i % 5 === 0 ? (7.2 + Math.random() * 5.2) : (2.4 + Math.random() * 3.2),
        isHeart: i % 5 === 0,
        isStar: i % 3 === 0 && i % 5 !== 0,
        col: cols[i % cols.length],
        life: 0,
        maxLife: 1.35 + Math.random() * 0.85
      });
    }
  }

  function playUnsealChime() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var ac = new AC();
      var now = ac.currentTime;
      var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      for (var i = 0; i < notes.length; i++) {
        var osc = ac.createOscillator();
        var g = ac.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(notes[i], now + i * 0.055);
        g.gain.setValueAtTime(0.0005, now + i * 0.055);
        g.gain.linearRampToValueAtTime(0.036, now + i * 0.055 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0004, now + i * 0.055 + 0.65);
        osc.connect(g);
        g.connect(ac.destination);
        osc.start(now + i * 0.055);
        osc.stop(now + i * 0.055 + 0.68);
      }
      setTimeout(function () { try { ac.close(); } catch (e) {} }, 1200);
    } catch (e) {}
  }

  function renderEveFxFrame(dt) {
    if (!fxCtx) return;
    eveTime += dt;
    fxCtx.clearRect(0, 0, eveW, eveH);
    fxCtx.save();
    fxCtx.globalCompositeOperation = "lighter";

    var moveK = reducedMotion ? 0.22 : 1.0;
    for (var i = 0; i < eveAmbient.length; i++) {
      var a = eveAmbient[i];
      a.x += (a.vx + Math.sin(eveTime * 0.7 + a.phase) * 9) * dt * moveK;
      a.y += a.vy * dt * moveK;
      if (a.y < -40) { a.y = eveH + 36; a.x = Math.random() * eveW; }
      if (a.y > eveH + 36) { a.y = -20; a.x = Math.random() * eveW; }
      if (a.x < -30) a.x = eveW + 25;
      if (a.x > eveW + 30) a.x = -25;

      var tw = reducedMotion ? 0.7 : (0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(eveTime * a.speed + a.phase), 2));
      if (a.kind === "bokeh") {
        var bg = fxCtx.createRadialGradient(a.x, a.y, 1, a.x, a.y, a.r);
        bg.addColorStop(0, a.col === "#ffe2b4" ? ("rgba(255,222,164," + (0.18 * tw) + ")") : ("rgba(255,168,214," + (0.18 * tw) + ")"));
        bg.addColorStop(1, "rgba(0,0,0,0)");
        fxCtx.fillStyle = bg;
        fxCtx.beginPath();
        fxCtx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        fxCtx.fill();
      } else if (a.kind === "star") {
        fxCtx.strokeStyle = a.col;
        fxCtx.globalAlpha = 0.85 * tw;
        fxCtx.lineWidth = 1.1;
        var sr = a.r * (0.8 + 0.5 * tw);
        fxCtx.beginPath();
        fxCtx.moveTo(a.x - sr * 1.9, a.y); fxCtx.lineTo(a.x + sr * 1.9, a.y);
        fxCtx.moveTo(a.x, a.y - sr * 1.9); fxCtx.lineTo(a.x, a.y + sr * 1.9);
        fxCtx.stroke();
        fxCtx.globalAlpha = 1;
      } else {
        fxCtx.fillStyle = a.col;
        fxCtx.globalAlpha = 0.72 * tw;
        fxCtx.beginPath();
        fxCtx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        fxCtx.fill();
        fxCtx.globalAlpha = 1;
      }
    }

    // 指针划过星尘尾迹
    for (var ti = eveTrail.length - 1; ti >= 0; ti--) {
      var tr = eveTrail[ti];
      tr.life += dt;
      if (tr.life >= tr.maxLife) { eveTrail.splice(ti, 1); continue; }
      tr.x += tr.vx * dt;
      tr.y += tr.vy * dt;
      var tf = 1 - tr.life / tr.maxLife;
      fxCtx.fillStyle = tr.col;
      fxCtx.globalAlpha = tf * 0.86;
      fxCtx.beginPath();
      fxCtx.arc(tr.x, tr.y, Math.max(0.7, tr.r * tf), 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.globalAlpha = 1;
    }

    // 拆火漆印爆发香槟金星芒与粉色迷你爱心
    for (var bi = eveBursts.length - 1; bi >= 0; bi--) {
      var b = eveBursts[bi];
      b.life += dt;
      if (b.life >= b.maxLife) { eveBursts.splice(bi, 1); continue; }
      var drag = Math.pow(0.92, dt * 60);
      b.vx *= drag;
      b.vy = b.vy * drag + 115 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      var bf = 1 - b.life / b.maxLife;
      if (b.isHeart) {
        drawMiniHeartFx(fxCtx, b.x, b.y, b.size * (0.65 + 0.35 * bf), b.col, bf * 0.94);
      } else if (b.isStar) {
        fxCtx.strokeStyle = b.col;
        fxCtx.globalAlpha = bf * 0.95;
        fxCtx.lineWidth = 1.25;
        var br = b.size * 2.1 * bf;
        fxCtx.beginPath();
        fxCtx.moveTo(b.x - br, b.y); fxCtx.lineTo(b.x + br, b.y);
        fxCtx.moveTo(b.x, b.y - br); fxCtx.lineTo(b.x, b.y + br);
        fxCtx.stroke();
        fxCtx.globalAlpha = 1;
      } else {
        fxCtx.fillStyle = b.col;
        fxCtx.globalAlpha = bf * 0.92;
        fxCtx.beginPath();
        fxCtx.arc(b.x, b.y, Math.max(0.8, b.size * bf), 0, Math.PI * 2);
        fxCtx.fill();
        fxCtx.globalAlpha = 1;
      }
    }

    fxCtx.restore();
  }

  function startEveFxLoop() {
    if (eveRunning || !fxCanvas) return;
    eveRunning = true;
    resizeEveCanvas();
    if (eveAmbient.length === 0) initEveAmbient();
    eveLastTs = 0;
    function loop(ts) {
      if (!eveRunning) return;
      var dt = eveLastTs ? Math.min(0.05, Math.max(0.004, (ts - eveLastTs) / 1000)) : 0.016;
      eveLastTs = ts;
      renderEveFxFrame(dt);
      eveRafId = requestAnimationFrame(loop);
    }
    renderEveFxFrame(0.016);
    eveRafId = requestAnimationFrame(loop);
  }

  function stopEveFxLoop() {
    eveRunning = false;
    if (eveRafId) {
      cancelAnimationFrame(eveRafId);
      eveRafId = 0;
    }
  }

  window.addEventListener("resize", function () {
    if (eveRunning) resizeEveCanvas();
  });

  if (overlayEl) {
    overlayEl.addEventListener("pointermove", function (ev) {
      if (!eveRunning || reducedMotion) return;
      var now = performance.now ? performance.now() : Date.now();
      if (now - lastTrailAt > 26 && eveTrail.length < 44) {
        lastTrailAt = now;
        eveTrail.push({
          x: ev.clientX + (Math.random() - 0.5) * 8,
          y: ev.clientY + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * 18,
          vy: -14 - Math.random() * 18,
          r: 1.5 + Math.random() * 1.6,
          col: Math.random() < 0.5 ? "#ffe4b8" : "#ffb6dc",
          life: 0,
          maxLife: 0.65 + Math.random() * 0.35
        });
      }
      // 桌面端信封微 3D 视差倾斜
      if (envEl && !envWrap.classList.contains("is-opening") && window.innerWidth >= 820) {
        var r = envEl.getBoundingClientRect();
        var nx = ((ev.clientX - (r.left + r.width / 2)) / (r.width * 0.6));
        var ny = ((ev.clientY - (r.top + r.height / 2)) / (r.height * 0.6));
        var rx = Math.max(-5.5, Math.min(5.5, -ny * 4.5));
        var ry = Math.max(-6.5, Math.min(6.5, nx * 5.2));
        envEl.style.setProperty("--rx", rx.toFixed(2) + "deg");
        envEl.style.setProperty("--ry", ry.toFixed(2) + "deg");
      }
    });
  }

  function openEveOverlay(skipEnvelope) {
    if (!overlayEl) return;
    overlayEl.hidden = false;
    eveBursts = [];
    eveTrail = [];
    if (envEl) {
      envEl.style.setProperty("--rx", "0deg");
      envEl.style.setProperty("--ry", "0deg");
    }
    if (skipEnvelope) {
      envWrap.classList.remove("is-opening", "is-flap-open", "is-peek-up", "is-exit");
      envWrap.classList.add("is-gone");
      letterCard.hidden = false;
      requestAnimationFrame(function () {
        overlayEl.classList.add("is-visible");
        letterCard.classList.add("is-open");
      });
    } else {
      envWrap.classList.remove("is-opening", "is-flap-open", "is-peek-up", "is-exit", "is-gone");
      letterCard.hidden = true;
      letterCard.classList.remove("is-open");
      requestAnimationFrame(function () {
        overlayEl.classList.add("is-visible");
      });
    }
    startEveFxLoop();
    try {
      document.documentElement.style.overflow = "hidden";
      document.body.style.overflow = "hidden";
    } catch (e) {}
  }

  function closeEveOverlay(markSeen) {
    if (!overlayEl) return;
    if (markSeen) {
      try { if (window.localStorage) localStorage.setItem(LETTER_SEEN_KEY, "2026-12-24"); } catch (e) {}
    }
    overlayEl.classList.remove("is-visible");
    setTimeout(function () {
      overlayEl.hidden = true;
      stopEveFxLoop();
      try {
        document.documentElement.style.overflow = "";
        document.body.style.overflow = "";
      } catch (e) {}
    }, 340);
  }

  function breakSealAndUnfold() {
    if (!envWrap || envWrap.classList.contains("is-opening")) return;
    if (envEl) {
      envEl.style.setProperty("--rx", "0deg");
      envEl.style.setProperty("--ry", "0deg");
    }
    envWrap.classList.add("is-opening");
    var rect = waxBtn ? waxBtn.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0, height: 0 };
    burstSealMagic(rect.left + rect.width / 2, rect.top + rect.height / 2);
    playUnsealChime();
    try { if (window.localStorage) localStorage.setItem(LETTER_SEEN_KEY, "2026-12-24"); } catch (e) {}

    // 四段式奢华拆信编排：破火漆爆金心 → 3D 翻开信封盖+暖金内光 → 信纸实体滑出信封口 → 展开全篇情书
    setTimeout(function () { envWrap.classList.add("is-flap-open"); }, 120);
    setTimeout(function () { envWrap.classList.add("is-peek-up"); }, 340);
    setTimeout(function () { envWrap.classList.add("is-exit"); }, 820);
    setTimeout(function () {
      envWrap.classList.add("is-gone");
      letterCard.hidden = false;
      requestAnimationFrame(function () {
        letterCard.classList.add("is-open");
      });
    }, 1020);
  }

  if (waxBtn) waxBtn.addEventListener("click", breakSealAndUnfold);
  if (btnSkipTop) btnSkipTop.addEventListener("click", function () { closeEveOverlay(true); });
  if (btnEnterHome) btnEnterHome.addEventListener("click", function () { closeEveOverlay(true); });
  if (btnGoVoucher) {
    btnGoVoucher.addEventListener("click", function () {
      closeEveOverlay(true);
      setTimeout(function () {
        var sec = document.getElementById("xmas-voucher-book");
        if (sec && typeof sec.scrollIntoView === "function") {
          sec.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 340);
    });
  }
  if (btnOpenEveHero) {
    btnOpenEveHero.addEventListener("click", function () {
      openEveOverlay(false);
    });
  }
  if (overlayEl) {
    overlayEl.addEventListener("click", function (ev) {
      if (ev.target === overlayEl && !letterCard.hidden) closeEveOverlay(true);
    });
  }

  // 判断是否在平安夜/圣诞季首次自动弹出（12.23~12.27 首次访问，或携带 ?eve=1 参数；可通过 ?noeve=1 跳过）
  function shouldAutoShowEveLetter() {
    try {
      var q = window.location.search || "";
      if (q.indexOf("noeve=1") !== -1) return false;
      if (q.indexOf("eve=1") !== -1) return true;
      var seen = window.localStorage && localStorage.getItem(LETTER_SEEN_KEY);
      if (seen) return false;
      var now = new Date();
      var m = now.getMonth() + 1;
      var d = now.getDate();
      return (m === 12 && d >= 23 && d <= 27);
    } catch (e) {
      return false;
    }
  }

  /* ---------------- B. 可撕票核销「圣诞专属特权兑换券本」 ---------------- */
  var gridEl = document.getElementById("xv-grid");
  var progressEl = document.getElementById("xv-progress");
  var syncPillEl = document.getElementById("xv-sync-pill");
  var refreshBtn = document.getElementById("btn-xv-refresh");

  function setSyncLabel(txt) {
    if (syncPillEl) syncPillEl.textContent = txt;
  }

  function pullVouchersFromCloud() {
    if (!/^https?:$/i.test(location.protocol) || typeof fetch !== "function") {
      setSyncLabel("💾 本地已保存");
      return;
    }
    setSyncLabel("☁️ 同步核销状态...");
    fetch(SYNC_API, { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (j && j.ok && j.state && j.state.adventOpened && typeof j.state.adventOpened === "object") {
          var changed = false;
          for (var i = 0; i < XMAS_VOUCHERS.length; i++) {
            var id = XMAS_VOUCHERS[i].id;
            var rem = j.state.adventOpened[id];
            if (rem && !redeemedMap[id]) {
              redeemedMap[id] = {
                redeemedAt: Number(rem.openedAt) || Date.now(),
                by: rem.by || "李昊淼"
              };
              changed = true;
            }
          }
          if (changed) saveLocalVouchers();
          renderVoucherBook();
          setSyncLabel("☁️ 双人云端已同步");
        } else {
          setSyncLabel("💾 本地已保存");
        }
      })
      .catch(function () {
        setSyncLabel("💾 本地离线存档");
      });
  }

  function pushVoucherRedeem(id, ts) {
    if (!/^https?:$/i.test(location.protocol) || typeof fetch !== "function") return;
    setSyncLabel("☁️ 正在同步核销...");
    fetch(SYNC_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "openAdventBox",
        payload: { dayKey: id, openedAt: ts, by: "李昊淼" }
      })
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        setSyncLabel(j && j.ok ? "☁️ 已云端核销同步" : "💾 已本地核销");
      })
      .catch(function () {
        setSyncLabel("💾 已本地核销");
      });
  }

  function redeemVoucher(id, btnEl) {
    if (redeemedMap[id]) return;
    var ts = Date.now();
    redeemedMap[id] = { redeemedAt: ts, by: "李昊淼" };
    pendingConfirmId = null;
    saveLocalVouchers();
    pushVoucherRedeem(id, ts);

    var ticketEl = btnEl ? btnEl.closest(".xv-ticket") : null;
    var rect = ticketEl ? ticketEl.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0, height: 0 };
    burstSakuraConfetti(rect.left + rect.width * 0.72, rect.top + rect.height * 0.5);

    if (ticketEl) {
      ticketEl.classList.add("is-tearing");
      setTimeout(function () {
        renderVoucherBook(id);
      }, 360);
    } else {
      renderVoucherBook(id);
    }
  }

  function renderVoucherBook(justStampedId) {
    if (!gridEl) return;
    var count = 0;
    for (var c = 0; c < XMAS_VOUCHERS.length; c++) {
      if (redeemedMap[XMAS_VOUCHERS[c].id]) count++;
    }
    if (progressEl) {
      progressEl.textContent = "已核销 " + count + " / " + XMAS_VOUCHERS.length + " 张";
    }

    gridEl.innerHTML = "";
    for (var i = 0; i < XMAS_VOUCHERS.length; i++) {
      (function (v) {
        var rec = redeemedMap[v.id];
        var isRedeemed = Boolean(rec);
        var isConfirming = !isRedeemed && pendingConfirmId === v.id;

        var card = document.createElement("article");
        card.className = "xv-ticket" + (isRedeemed ? " is-redeemed" : "") + (justStampedId === v.id ? " is-just-stamped" : "");
        card.style.setProperty("--xv-col", v.accent);
        card.setAttribute("data-voucher-id", v.id);

        var accent = document.createElement("div");
        accent.className = "xv-accent";
        card.appendChild(accent);

        var main = document.createElement("div");
        main.className = "xv-main";
        main.innerHTML =
          '<div class="xv-meta-row">' +
            '<span class="xv-serial">' + v.serial + '</span>' +
            '<span class="xv-pill">' + v.tag + '</span>' +
          '</div>' +
          '<div class="xv-title"><span>' + v.icon + '</span><span>' + v.title + '</span></div>' +
          '<div class="xv-desc">' + v.desc + '</div>' +
          '<div class="xv-foot"><span>TO 李昊淼</span><span>' + v.valid + '</span></div>';

        if (isRedeemed) {
          var stamp = document.createElement("div");
          stamp.className = "xv-stamp";
          stamp.innerHTML = "已核销 · 必兑现<small>" + formatStampTime(rec.redeemedAt) + "</small>";
          main.appendChild(stamp);
        }
        card.appendChild(main);

        var perf = document.createElement("div");
        perf.className = "xv-perf";
        perf.setAttribute("aria-hidden", "true");
        card.appendChild(perf);

        var stub = document.createElement("div");
        stub.className = "xv-stub";
        if (isRedeemed) {
          stub.innerHTML =
            '<div class="xv-redeemed-badge">✓ 票根已撕</div>' +
            '<div class="xv-redeemed-time">已通知胡佳乐</div>';
        } else if (isConfirming) {
          var cbox = document.createElement("div");
          cbox.className = "xv-confirm-box";
          var yesBtn = document.createElement("button");
          yesBtn.type = "button";
          yesBtn.className = "xv-confirm-yes";
          yesBtn.textContent = "✂️ 确认撕票";
          yesBtn.addEventListener("click", function () { redeemVoucher(v.id, yesBtn); });

          var noBtn = document.createElement("button");
          noBtn.type = "button";
          noBtn.className = "xv-confirm-no";
          noBtn.textContent = "先留着";
          noBtn.addEventListener("click", function () {
            pendingConfirmId = null;
            renderVoucherBook();
          });

          cbox.appendChild(yesBtn);
          cbox.appendChild(noBtn);
          stub.appendChild(cbox);
        } else {
          var useBtn = document.createElement("button");
          useBtn.type = "button";
          useBtn.className = "xv-use-btn";
          useBtn.textContent = "✂️ 立即使用";
          useBtn.addEventListener("click", function () {
            pendingConfirmId = v.id;
            renderVoucherBook();
          });
          var note = document.createElement("div");
          note.className = "xv-stub-note";
          note.innerHTML = "沿虚线撕下<br>云端核销";
          stub.appendChild(useBtn);
          stub.appendChild(note);
        }
        card.appendChild(stub);
        gridEl.appendChild(card);
      })(XMAS_VOUCHERS[i]);
    }
  }

  if (refreshBtn) {
    refreshBtn.addEventListener("click", function () {
      pullVouchersFromCloud();
    });
  }

  loadLocalVouchers();
  renderVoucherBook();
  pullVouchersFromCloud();

  if (shouldAutoShowEveLetter()) {
    setTimeout(function () { openEveOverlay(false); }, 180);
  }

  // 暴露自动化验收钩子
  window.__XMAS_RITUAL__ = {
    openLetter: function () { openEveOverlay(false); },
    previewPeek: function () {
      openEveOverlay(false);
      envWrap.classList.add("is-opening", "is-flap-open", "is-peek-up");
      var r = waxBtn ? waxBtn.getBoundingClientRect() : { left: eveW / 2, top: eveH / 2, width: 0, height: 0 };
      burstSealMagic(r.left + r.width / 2, r.top + r.height / 2);
      for (var k = 0; k < 8; k++) renderEveFxFrame(0.03);
    },
    unfoldLetter: function () { openEveOverlay(true); },
    closeLetter: function () { closeEveOverlay(false); },
    redeemVoucher: function (id) { redeemVoucher(id); },
    getStats: function () {
      return {
        voucherTotal: XMAS_VOUCHERS.length,
        redeemedCount: Object.keys(redeemedMap).length,
        overlayOpen: !!(overlayEl && !overlayEl.hidden),
        fxActive: eveRunning
      };
    }
  };
})();
