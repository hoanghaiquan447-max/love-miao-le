/* =========================================================================
 * 圣诞 7 天倒数盲盒日历（12.19 ~ 12.25）· 献给李昊淼与胡佳乐五口之家
 * 支持真实日期逐日解锁 + 提前预览模式 + 云端双人同步（/api/love-sync）
 * ========================================================================= */
(function () {
  "use strict";

  var ADVENT_DAYS = [
    {
      dayKey: "12-19",
      dateISO: "2026-12-19",
      dayNum: "DAY 01",
      dateLabel: "12月19日",
      icon: "💌",
      shortTitle: "冬日第一封小情书",
      badge: "DAY 1 · 暖冬序章",
      title: "《冬日第一场温柔》",
      body: "亲爱的李昊淼：\n从今天开始，距离圣诞节还有 7 天。我想把今年冬天所有的偏爱，拆成每天一份的小惊喜慢慢送给你。\n外面的风再冷也没关系，只要你一转身，我的外套、热奶茶和怀抱永远都在。",
      voucherTag: "暖冬投喂券 · 随时生效",
      voucherText: "🧋 凭本盲盒召唤一杯热奶茶或热可可（加料随你挑，立刻安排！）",
      ctaText: "",
      ctaHref: ""
    },
    {
      dayKey: "12-20",
      dateISO: "2026-12-20",
      dayNum: "DAY 02",
      dateLabel: "12月20日",
      icon: "❄️",
      shortTitle: "雪球的圣诞偷偷话",
      badge: "DAY 2 · 布偶猫雪球来信",
      title: "雪球在被窝里踩奶许愿啦",
      body: "“喵呜～妈妈李昊淼你好！我是家里最白最软的布偶猫雪球 ❄️\n刚才我偷偷趴在胡佳乐键盘旁边看他写代码，他说要把全世界最温柔的粉色圣诞树送给你。\n作为家里的小雪团，我宣布今天妈妈可以无限次撸我肚皮，还要爸爸附赠一个超级紧的大抱抱！”",
      voucherTag: "雪球担保 · 能量补给券",
      voucherText: "🫂 60 秒超紧充电抱抱券（不许提前松手，抱到心情满格为止！）",
      ctaText: "",
      ctaHref: ""
    },
    {
      dayKey: "12-21",
      dateISO: "2026-12-21",
      dayNum: "DAY 03",
      dateLabel: "12月21日 · 冬至",
      icon: "🥟",
      shortTitle: "冬至暖胃霸王餐",
      badge: "DAY 3 · 冬至特别彩蛋",
      title: "冬至大如年，小淼有人疼",
      body: "今天是 2026 年冬至，是一年里黑夜最长的一天，但从明天起，阳光和好日子都会一点点变长。\n俗话说冬至不端饺子碗，冻掉耳朵没人管——今天不管是热腾腾的饺子、汤圆还是沸腾的火锅烤肉，都由胡佳乐全额买单！",
      voucherTag: "冬至限定 · 霸王餐券",
      voucherText: "🍲 冬至暖胃霸王餐一份（饺子 / 火锅 / 烤肉任选，绝不AA！）",
      ctaText: "",
      ctaHref: ""
    },
    {
      dayKey: "12-22",
      dateISO: "2026-12-22",
      dayNum: "DAY 04",
      dateLabel: "12月22日",
      icon: "🐶",
      shortTitle: "肉卷的放松特权",
      badge: "DAY 4 · 小泰迪肉卷派送",
      title: "肉卷叼来一张专属按摩券",
      body: "“汪汪！摇尾巴报道～我是你们的小开心果肉卷 🐶\n妈妈最近辛苦啦！我刚刚监督爸爸练好了专业肩颈和小腿放松手法，力度轻重随你指挥。\n今晚窝在沙发上追剧的时候，记得把这张盲盒券亮出来使唤爸爸干活！”",
      voucherTag: "肉卷盖章 · 贴身放松券",
      voucherText: "💆‍♀️ 20 分钟专属肩颈 / 小腿放松按摩（支持随时加钟续杯 ✨）",
      ctaText: "",
      ctaHref: ""
    },
    {
      dayKey: "12-23",
      dateISO: "2026-12-23",
      dayNum: "DAY 05",
      dateLabel: "12月23日",
      icon: "🐱",
      shortTitle: "咪咪的烦恼退散符",
      badge: "DAY 5 · 狸花猫咪咪护航",
      title: "咪咪派发「不开心退散」守护符",
      body: "“喵～我是高冷但最护妈妈的狸花猫咪咪 🐱\n我已经在窗口巡逻完一圈啦，把所有坏情绪和烦心事都拍飞了！\n以后只要你有一点点委屈或想吐槽，不管几点都可以摇醒胡佳乐，他保证只站你这边、负责把你哄到笑出来。”",
      voucherTag: "咪咪特批 · 情绪树洞券",
      voucherText: "🌙 无条件站你这边 & 哄开心特权券（24小时全年无休有效 ♥）",
      ctaText: "",
      ctaHref: ""
    },
    {
      dayKey: "12-24",
      dateISO: "2026-12-24",
      dayNum: "DAY 06",
      dateLabel: "12月24日 · 平安夜",
      icon: "🍎",
      shortTitle: "平安夜粉钻圣诞树",
      badge: "DAY 6 · 平安夜浪漫之约",
      title: "平安夜快乐 · 去点亮你的圣诞树吧",
      body: "今晚是平安夜 🍎 愿我的女孩李昊淼岁岁常欢愉，年年皆胜意，平安顺遂。\n我已经悄悄把粉钻圣诞树装饰上了 7 种圣诞小挂件，还在树底下藏了 4 个发光惊喜礼盒和夜空驯鹿雪橇——快点下面去看看今晚只为你旋转发光的星河吧！",
      voucherTag: "平安夜彩蛋 · 专属通行证",
      voucherText: "🍎 平安果一篮 + 粉钻圣诞树下 4 枚隐藏礼盒无限拆特权",
      ctaText: "🎄 前往点亮粉钻圣诞树",
      ctaHref: "./christmas.html"
    },
    {
      dayKey: "12-25",
      dateISO: "2026-12-25",
      dayNum: "DAY 07 · FINALE",
      dateLabel: "12月25日 · 圣诞节",
      icon: "👑",
      shortTitle: "圣诞终极神秘大奖",
      badge: "DAY 7 · 圣诞终极神秘大奖",
      title: "《致李昊淼的 2026 圣诞终极情书》",
      body: "小淼，圣诞快乐！🎄♥\n一路拆完这 7 扇冬日小门，其实最想告诉你的是：和你在一起的每一天，对我来说都是拆不完的礼物。\n谢谢你带着温柔闯进我的世界，和我一起把雪球、肉卷、咪咪的五口之家过得热气腾腾。今年的圣诞心愿我已经提前许好了——愿明年的圣诞、后年的圣诞、往后余生的每一个冬天，我都能紧紧牵着你的手。\n\n还有一份隐藏惊喜：别忘了去看看我为你准备的「2027 跨年海面烟花倒计时」哦！",
      voucherTag: "👑 终极金色万能心愿券",
      voucherText: "✨ 万能心愿实现券 × 1：你想让胡佳乐做什么、送什么、去哪玩，填什么都百分百兑现！",
      ctaText: "🎆 提前看 2027 跨年烟花盛典",
      ctaHref: "./newyear.html",
      isFinale: true
    }
  ];

  var LOCAL_KEY = "love-miao-le-advent-2026-v1";
  var SYNC_API = (location.hostname === "love-miao-le.netlify.app" || location.hostname === "localhost" || location.hostname === "127.0.0.1")
    ? "/api/love-sync"
    : "https://love-miao-le.netlify.app/api/love-sync";

  var gridEl = document.getElementById("advent-grid");
  var progressEl = document.getElementById("advent-progress");
  var previewBtn = document.getElementById("btn-advent-preview");
  var modalEl = document.getElementById("modal-advent");
  var mBadge = document.getElementById("advent-modal-badge");
  var mTitle = document.getElementById("advent-modal-title");
  var mBody = document.getElementById("advent-modal-body");
  var mVoucherTag = document.getElementById("advent-voucher-tag");
  var mVoucherText = document.getElementById("advent-voucher-text");
  var mCta = document.getElementById("advent-modal-cta");
  var mCloseBtns = document.querySelectorAll("[data-close-modal='modal-advent']");

  if (!gridEl) return;

  var openedMap = {};
  var previewMode = false;

  function loadLocalOpened() {
    try {
      var raw = window.localStorage && localStorage.getItem(LOCAL_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") openedMap = parsed;
      }
    } catch (e) {}
  }

  function saveLocalOpened() {
    try {
      if (window.localStorage) localStorage.setItem(LOCAL_KEY, JSON.stringify(openedMap));
    } catch (e) {}
  }

  function getTodayISO() {
    var d = new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function daysUntil(targetISO) {
    var now = new Date();
    var todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    var parts = targetISO.split("-");
    var targetMid = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])).getTime();
    return Math.ceil((targetMid - todayMid) / 86400000);
  }

  function playOpenChime() {
    if (typeof AudioContext === "undefined") return;
    try {
      var ctx = new AudioContext();
      var notes = [523.25, 659.25, 783.99, 1046.5];
      var now = ctx.currentTime;
      for (var i = 0; i < notes.length; i++) {
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(notes[i], now + i * 0.06);
        g.gain.setValueAtTime(0.001, now + i * 0.06);
        g.gain.linearRampToValueAtTime(0.045, now + i * 0.06 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0005, now + i * 0.06 + 0.36);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + i * 0.06);
        osc.stop(now + i * 0.06 + 0.38);
      }
    } catch (e) {}
  }

  function syncOpenToCloud(dayKey) {
    if (typeof fetch !== "function" || !location.protocol || location.protocol.indexOf("http") !== 0) return;
    fetch(SYNC_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "openAdventBox",
        payload: { dayKey: dayKey, openedAt: Date.now(), by: "李昊淼" }
      })
    }).catch(function () {});
  }

  function pullCloudOpened() {
    if (typeof fetch !== "function" || !location.protocol || location.protocol.indexOf("http") !== 0) return;
    fetch(SYNC_API, { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (j && j.ok && j.state && j.state.adventOpened && typeof j.state.adventOpened === "object") {
          var keys = Object.keys(j.state.adventOpened);
          var changed = false;
          for (var i = 0; i < keys.length; i++) {
            if (!openedMap[keys[i]]) {
              openedMap[keys[i]] = j.state.adventOpened[keys[i]];
              changed = true;
            }
          }
          if (changed) {
            saveLocalOpened();
            renderGrid();
          }
        }
      })
      .catch(function () {});
  }

  function openDayModal(item) {
    if (!modalEl) return;
    if (mBadge) mBadge.textContent = item.badge;
    if (mTitle) mTitle.textContent = item.title;
    if (mBody) mBody.textContent = item.body;
    if (mVoucherTag) mVoucherTag.textContent = item.voucherTag;
    if (mVoucherText) mVoucherText.textContent = item.voucherText;
    if (mCta) {
      if (item.ctaHref && item.ctaText) {
        mCta.href = item.ctaHref;
        mCta.textContent = item.ctaText;
        mCta.hidden = false;
      } else {
        mCta.hidden = true;
      }
    }
    modalEl.hidden = false;
  }

  function handleBoxClick(item, btnEl) {
    var left = daysUntil(item.dateISO);
    var unlocked = previewMode || left <= 0 || Boolean(openedMap[item.dayKey]);

    if (!unlocked) {
      btnEl.classList.remove("is-shaking");
      void btnEl.offsetWidth;
      btnEl.classList.add("is-shaking");
      var statusEl = btnEl.querySelector(".advent-status");
      if (statusEl) {
        statusEl.textContent = "还有 " + left + " 天 · 可点右上预览";
      }
      return;
    }

    var firstTime = !openedMap[item.dayKey];
    if (firstTime) {
      openedMap[item.dayKey] = { openedAt: Date.now(), by: "李昊淼" };
      saveLocalOpened();
      syncOpenToCloud(item.dayKey);
      renderGrid();
    }
    playOpenChime();
    openDayModal(item);
  }

  function renderGrid() {
    var todayISO = getTodayISO();
    var openedCount = 0;
    gridEl.innerHTML = "";

    for (var i = 0; i < ADVENT_DAYS.length; i++) {
      (function (item) {
        var isOpened = Boolean(openedMap[item.dayKey]);
        if (isOpened) openedCount++;
        var left = daysUntil(item.dateISO);
        var isToday = item.dateISO === todayISO;
        var canOpen = previewMode || left <= 0 || isOpened;

        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "advent-door"
          + (item.isFinale ? " is-finale" : "")
          + (isOpened ? " is-opened" : (canOpen ? " is-ready" : " is-locked"))
          + (isToday ? " is-today" : "");
        btn.setAttribute("data-day-key", item.dayKey);

        var statusText = isOpened
          ? "已拆开 · 点击重温"
          : (canOpen ? (previewMode && left > 0 ? "预览可拆 ✨" : "今日可拆 🎁") : ("还有 " + left + " 天解锁"));

        btn.innerHTML =
          '<span class="advent-door-top">'
          + '<span class="advent-day-num">' + item.dayNum + '</span>'
          + '<span class="advent-date">' + item.dateLabel + '</span>'
          + '</span>'
          + '<span class="advent-icon">' + item.icon + '</span>'
          + '<strong class="advent-short-title">' + (isOpened || canOpen ? item.shortTitle : "神秘圣诞盲盒") + '</strong>'
          + '<span class="advent-status">' + statusText + '</span>';

        btn.addEventListener("click", function () { handleBoxClick(item, btn); });
        gridEl.appendChild(btn);
      })(ADVENT_DAYS[i]);
    }

    if (progressEl) {
      progressEl.textContent = "已拆 " + openedCount + " / " + ADVENT_DAYS.length + " 格";
    }
  }

  if (previewBtn) {
    previewBtn.addEventListener("click", function () {
      previewMode = !previewMode;
      previewBtn.classList.toggle("is-active", previewMode);
      previewBtn.textContent = previewMode ? "🔓 预览已开（可拆全部）" : "✨ 提前预览全部";
      renderGrid();
    });
  }

  for (var c = 0; c < mCloseBtns.length; c++) {
    mCloseBtns[c].addEventListener("click", function () {
      if (modalEl) modalEl.hidden = true;
    });
  }
  if (modalEl) {
    modalEl.addEventListener("click", function (ev) {
      if (ev.target === modalEl) modalEl.hidden = true;
    });
  }

  loadLocalOpened();
  renderGrid();
  pullCloudOpened();

  window.__ADVENT_CAL__ = {
    getStats: function () {
      return {
        totalDays: ADVENT_DAYS.length,
        openedCount: Object.keys(openedMap).length,
        previewMode: previewMode
      };
    },
    togglePreview: function () {
      if (previewBtn) previewBtn.click();
    },
    openDay: function (idx) {
      var item = ADVENT_DAYS[idx || 0];
      if (item) {
        previewMode = true;
        handleBoxClick(item, gridEl.children[idx || 0] || { classList: { remove: function () {}, add: function () {} }, querySelector: function () { return null; } });
      }
    }
  };
})();
