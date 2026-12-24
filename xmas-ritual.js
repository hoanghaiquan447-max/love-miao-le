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

  /* ---------------- A. 平安夜火漆拆信开屏仪式 ---------------- */
  var overlayEl = document.getElementById("eve-ritual-overlay");
  var snowLayer = document.getElementById("eve-snow-layer");
  var envWrap = document.getElementById("eve-envelope-wrap");
  var waxBtn = document.getElementById("btn-eve-wax");
  var letterCard = document.getElementById("eve-letter-card");
  var btnSkipTop = document.getElementById("btn-eve-skip-top");
  var btnEnterHome = document.getElementById("btn-eve-enter");
  var btnGoVoucher = document.getElementById("btn-eve-go-voucher");
  var btnOpenEveHero = document.getElementById("btn-open-eve-letter");

  function initEveSnow() {
    if (!snowLayer || snowLayer.childElementCount > 0) return;
    var count = window.innerWidth < 768 ? 16 : 28;
    for (var i = 0; i < count; i++) {
      var fl = document.createElement("span");
      fl.className = "eve-flake" + (i % 3 === 0 ? " is-pink" : "");
      fl.style.left = (Math.random() * 98).toFixed(1) + "%";
      fl.style.width = (4 + Math.random() * 4).toFixed(1) + "px";
      fl.style.height = fl.style.width;
      fl.style.animationDuration = (5.5 + Math.random() * 6.5).toFixed(2) + "s";
      fl.style.animationDelay = (-Math.random() * 8).toFixed(2) + "s";
      snowLayer.appendChild(fl);
    }
  }

  function openEveOverlay(skipEnvelope) {
    if (!overlayEl) return;
    initEveSnow();
    overlayEl.hidden = false;
    if (skipEnvelope) {
      envWrap.classList.add("is-gone");
      letterCard.hidden = false;
      requestAnimationFrame(function () {
        overlayEl.classList.add("is-visible");
        letterCard.classList.add("is-open");
      });
    } else {
      envWrap.classList.remove("is-opening", "is-gone");
      letterCard.hidden = true;
      letterCard.classList.remove("is-open");
      requestAnimationFrame(function () {
        overlayEl.classList.add("is-visible");
      });
    }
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
      try {
        document.documentElement.style.overflow = "";
        document.body.style.overflow = "";
      } catch (e) {}
    }, 320);
  }

  function breakSealAndUnfold(ev) {
    if (!envWrap || envWrap.classList.contains("is-opening")) return;
    envWrap.classList.add("is-opening");
    var rect = waxBtn ? waxBtn.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0, height: 0 };
    burstSakuraConfetti(rect.left + rect.width / 2, rect.top + rect.height / 2);
    try { if (window.localStorage) localStorage.setItem(LETTER_SEEN_KEY, "2026-12-24"); } catch (e) {}
    setTimeout(function () {
      envWrap.classList.add("is-gone");
      letterCard.hidden = false;
      requestAnimationFrame(function () {
        letterCard.classList.add("is-open");
      });
    }, 460);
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
    unfoldLetter: function () { openEveOverlay(true); },
    closeLetter: function () { closeEveOverlay(false); },
    redeemVoucher: function (id) { redeemVoucher(id); },
    getStats: function () {
      return {
        voucherTotal: XMAS_VOUCHERS.length,
        redeemedCount: Object.keys(redeemedMap).length,
        overlayOpen: !!(overlayEl && !overlayEl.hidden)
      };
    }
  };
})();
