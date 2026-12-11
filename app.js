/**
 * 李昊淼 ♥ 胡佳乐 · 像素恋爱档案核心脚本（100% 离线运行）
 */
(function () {
  "use strict";

  var CFG = window.LOVE_CONFIG || {};
  var MS_PER_DAY = 86400000;

  // ============================================================
  // 1. 本地日期与计时工具（严格按本地时间解析，防止 UTC 时区偏差）
  // ============================================================
  function parseLocalDate(dateStr, timeStr) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(dateStr || "").trim());
    if (!m) return new Date();
    var t = /^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/.exec(String(timeStr || "00:00:00").trim());
    var hh = t ? parseInt(t[1], 10) : 0;
    var mm = t ? parseInt(t[2], 10) : 0;
    var ss = t && t[3] ? parseInt(t[3], 10) : 0;
    return new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10), hh, mm, ss, 0);
  }

  function formatDateYMD(date) {
    var y = date.getFullYear();
    var m = String(date.getMonth() + 1).padStart(2, "0");
    var d = String(date.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  }

  function startOfDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
  }

  function addDaysLocal(baseDate, days) {
    return new Date(
      baseDate.getFullYear(),
      baseDate.getMonth(),
      baseDate.getDate() + days,
      baseDate.getHours(),
      baseDate.getMinutes(),
      baseDate.getSeconds(),
      0
    );
  }

  function addYearsLocal(baseDate, years) {
    return new Date(
      baseDate.getFullYear() + years,
      baseDate.getMonth(),
      baseDate.getDate(),
      baseDate.getHours(),
      baseDate.getMinutes(),
      baseDate.getSeconds(),
      0
    );
  }

  function calcDiffParts(fromDate, toDate) {
    var diffMs = Math.max(0, toDate.getTime() - fromDate.getTime());
    var totalSeconds = Math.floor(diffMs / 1000);
    var days = Math.floor(totalSeconds / 86400);
    var hours = Math.floor((totalSeconds % 86400) / 3600);
    var minutes = Math.floor((totalSeconds % 3600) / 60);
    var seconds = totalSeconds % 60;
    var totalHours = Math.floor(totalSeconds / 3600);
    return { diffMs: diffMs, days: days, hours: hours, minutes: minutes, seconds: seconds, totalHours: totalHours };
  }

  function calcYearMonthString(fromDate, toDate) {
    var y = toDate.getFullYear() - fromDate.getFullYear();
    var m = toDate.getMonth() - fromDate.getMonth();
    var d = toDate.getDate() - fromDate.getDate();
    if (d < 0) m -= 1;
    if (m < 0) {
      y -= 1;
      m += 12;
    }
    if (y < 0) return "即将开始";
    if (y === 0) return m + " 个月";
    return y + " 年 " + m + " 个月";
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function formatNumberComma(num) {
    return String(num).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  // ============================================================
  // 1.5 离线公历 + 农历节日与生日智能识别引擎（2026-2030）
  // ============================================================
  var LUNAR_FALLBACK_MAP = {
    "2026-12-09": { m: 11, d: 1 },
    "2027-02-06": { m: 12, d: 30 },
    "2027-02-07": { m: 1, d: 1 },
    "2027-02-21": { m: 1, d: 15 },
    "2027-08-08": { m: 7, d: 7 },
    "2027-09-15": { m: 8, d: 15 },
    "2028-01-25": { m: 12, d: 29 },
    "2028-01-26": { m: 1, d: 1 },
    "2028-02-09": { m: 1, d: 15 },
    "2028-08-26": { m: 7, d: 7 },
    "2028-10-03": { m: 8, d: 15 },
    "2029-02-12": { m: 12, d: 30 },
    "2029-02-13": { m: 1, d: 1 },
    "2029-02-27": { m: 1, d: 15 },
    "2029-08-16": { m: 7, d: 7 },
    "2029-09-22": { m: 8, d: 15 }
  };

  var lunarFmt = null;
  try {
    if (typeof Intl !== "undefined" && Intl.DateTimeFormat) {
      lunarFmt = new Intl.DateTimeFormat("zh-CN-u-ca-chinese", { month: "numeric", day: "numeric" });
    }
  } catch (e) {}

  function parseChineseNum(str) {
    var s = String(str || "").trim();
    var m = s.match(/\d+/);
    if (m) return parseInt(m[0], 10);
    if (s.indexOf("正") >= 0) return 1;
    if (s.indexOf("冬") >= 0) return 11;
    if (s.indexOf("腊") >= 0) return 12;
    var map = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 廿: 20, 卅: 30 };
    var clean = s.replace(/[闰月初]/g, "");
    if (!clean) return 0;
    if (clean.length === 1 && map[clean]) return map[clean];
    if (clean[0] === "十") return 10 + (map[clean[1]] || 0);
    if (clean[0] === "廿") return 20 + (map[clean[1]] || 0);
    if (clean[0] === "卅") return 30 + (map[clean[1]] || 0);
    return 0;
  }

  function getLunarMonthDay(dateObj) {
    var ymd = formatDateYMD(dateObj);
    if (LUNAR_FALLBACK_MAP[ymd]) {
      return { m: LUNAR_FALLBACK_MAP[ymd].m, d: LUNAR_FALLBACK_MAP[ymd].d, isLeap: false };
    }
    if (!lunarFmt) return { m: 0, d: 0, isLeap: false };
    try {
      var parts = lunarFmt.formatToParts(dateObj);
      var mPart = "";
      var dPart = "";
      parts.forEach(function (p) {
        if (p.type === "month") mPart = p.value;
        if (p.type === "day") dPart = p.value;
      });
      var isLeap = mPart.indexOf("闰") >= 0;
      return { m: parseChineseNum(mPart), d: parseChineseNum(dPart), isLeap: isLeap };
    } catch (e) {
      return { m: 0, d: 0, isLeap: false };
    }
  }

  function getUpcomingFestivals(now, limit) {
    var base = startOfDay(now);
    var results = [];
    var totalDaysStart = calcDiffParts(startOfDay(startDateObj), base).days;

    for (var offset = 0; offset <= 370; offset++) {
      var d = addDaysLocal(base, offset);
      var ymd = formatDateYMD(d);
      var sm = d.getMonth() + 1;
      var sd = d.getDate();
      var lunar = getLunarMonthDay(d);
      var tom = addDaysLocal(d, 1);
      var tomLunar = getLunarMonthDay(tom);
      var items = [];

      // 专属 1000 天 & 纪念日 & 广东重逢日
      var togetherDayNum = totalDaysStart + offset;
      if (togetherDayNum === 1000 || togetherDayNum === 1314 || togetherDayNum === 1500 || togetherDayNum === 2000) {
        items.push({ name: "💖 相恋 " + togetherDayNum + " 天大纪念日", theme: "anniv1000" });
      }
      if (sm === startDateObj.getMonth() + 1 && sd === startDateObj.getDate() && d.getFullYear() > startDateObj.getFullYear()) {
        items.push({ name: "🎂 相恋 " + (d.getFullYear() - startDateObj.getFullYear()) + " 周年纪念日", theme: "anniv1000" });
      }
      if (sm === 8 && sd === 9) items.push({ name: "🚆 广东初见重逢纪念日", theme: "qixi" });

      // 专属生日配置（enabled 为 true 时启用）
      var bCfg = CFG.birthdays || {};
      ["her", "my"].forEach(function (bk) {
        var b = bCfg[bk];
        if (!b || !b.enabled) return;
        var hit =
          b.type === "lunar"
            ? !lunar.isLeap && lunar.m === Number(b.month) && lunar.d === Number(b.day)
            : sm === Number(b.month) && sd === Number(b.day);
        if (hit) items.push({ name: "🎂 " + (b.title || (bk === "her" ? "李昊淼生日" : "胡佳乐生日")), theme: "anniv1000" });
      });

      // 公历浪漫节日
      if (sm === 12 && sd === 24) items.push({ name: "🍎 平安夜", theme: "christmas" });
      if (sm === 12 && sd === 25) items.push({ name: "🎄 圣诞节", theme: "christmas" });
      if (sm === 12 && sd === 31) items.push({ name: "🎆 跨年夜 · 迎接新年", theme: "newyear" });
      if (sm === 1 && sd === 1) items.push({ name: "✨ 元旦 · 新年第一天", theme: "newyear" });
      if (sm === 2 && sd === 14) items.push({ name: "🌹 情人节", theme: "qixi" });
      if (sm === 5 && sd === 20) items.push({ name: "💘 520 告白日", theme: "qixi" });

      // 农历核心节日（自动识别除夕：明天是正月初一）
      if (!tomLunar.isLeap && tomLunar.m === 1 && tomLunar.d === 1) {
        items.push({ name: "🏮 除夕夜 · 守岁贴贴", theme: "spring" });
      }
      if (!lunar.isLeap && lunar.m === 1 && lunar.d === 1) {
        items.push({ name: "🧧 春节 · 正月初一拜年", theme: "spring" });
      }
      if (!lunar.isLeap && lunar.m === 1 && lunar.d === 15) {
        items.push({ name: "🏮 元宵节 · 花灯团圆", theme: "spring" });
      }
      if (!lunar.isLeap && lunar.m === 7 && lunar.d === 7) {
        items.push({ name: "🌌 七夕节 · 银河相会", theme: "qixi" });
      }
      if (!lunar.isLeap && lunar.m === 8 && lunar.d === 15) {
        items.push({ name: "🌕 中秋节 · 月圆人圆", theme: "spring" });
      }

      items.forEach(function (it) {
        results.push({
          date: ymd,
          dayDelta: offset,
          name: it.name,
          theme: it.theme
        });
      });
      if (results.length >= (limit || 6)) break;
    }
    return results.slice(0, limit || 6);
  }

  var startDateObj = parseLocalDate(CFG.startDate || "2024-03-04", CFG.startTime || "00:00:00");
  var currentAutoFestivalTheme = "none";
  function refreshAutoFestivalTheme(now) {
    var list = getUpcomingFestivals(now || new Date(), 4);
    if (list.length && list[0].dayDelta <= 2) {
      return list[0].theme;
    }
    return "none";
  }
  currentAutoFestivalTheme = refreshAutoFestivalTheme(new Date());

  // ============================================================
  // 2. 里程碑整理与自动推算引擎
  // ============================================================
  var CUSTOM_MEMORY_KEY = "love_pixel_custom_memories_v1";
  var customExtraMilestones = [];
  try {
    var savedCustomRaw = window.localStorage ? window.localStorage.getItem(CUSTOM_MEMORY_KEY) : null;
    if (savedCustomRaw) {
      var savedCustomParsed = JSON.parse(savedCustomRaw);
      if (Array.isArray(savedCustomParsed)) customExtraMilestones = savedCustomParsed;
    }
  } catch (e) {}

  function saveCustomMemories() {
    try {
      if (window.localStorage) {
        window.localStorage.setItem(CUSTOM_MEMORY_KEY, JSON.stringify(customExtraMilestones));
      }
    } catch (e) {}
  }

  function buildAllMilestones(now) {
    var todayMidnight = startOfDay(now);
    var baseList = (CFG.milestones || []).map(function (it) {
      return Object.assign({}, it, { isCustomLocal: false });
    });
    var customList = customExtraMilestones.map(function (it) {
      return Object.assign({}, it, { isCustomLocal: true });
    });
    var rawList = baseList.concat(customList);
    var byDate = new Map();

    rawList.forEach(function (item, idx) {
      var dateKey = String(item.date || "").trim();
      if (!dateKey) return;
      var cloned = Object.assign({}, item, {
        id: item.id || "manual-" + idx,
        dateObj: parseLocalDate(dateKey, CFG.startTime || "00:00:00"),
        isAuto: false
      });
      byDate.set(dateKey, cloned);
    });

    var autoCfg = CFG.autoMilestones || { enabled: true };
    if (autoCfg.enabled !== false) {
      var marks = Array.isArray(autoCfg.dayMarks) ? autoCfg.dayMarks : [100, 200, 500, 520, 1000, 1314];
      marks.forEach(function (days) {
        var targetDate = addDaysLocal(startDateObj, days);
        var key = formatDateYMD(targetDate);
        if (byDate.has(key)) {
          var existing = byDate.get(key);
          if (!existing.subtitle) {
            existing.subtitle = "第 " + days + " 天特别纪念";
          }
          return;
        }
        var isMega = days === 520 || days === 1000 || days === 1314 || days % 1000 === 0;
        byDate.set(key, {
          id: "auto-day-" + days,
          date: key,
          dateObj: targetDate,
          title: "相恋第 " + days + " 天里程碑",
          subtitle: isMega ? "超稀有纪念成就达成！" : "一起走过的第 " + days + " 个日夜",
          category: isMega ? "special" : "anniversary",
          icon: isMega ? "trophy" : "star",
          quote: "“每多走过 100 天，就更确定余生都要是你。”",
          description:
            "从 " +
            (CFG.startDate || "2024-03-04") +
            " 到 " +
            key +
            "，" +
            (CFG.herName || "李昊淼") +
            " 和 " +
            (CFG.myName || "胡佳乐") +
            " 的爱情存档累计到达第 " +
            days +
            " 天！感谢彼此一直以来的陪伴与偏爱。",
          photo: "",
          isAuto: true
        });
      });

      // 周年纪念日：覆盖已过周年与未来 maxFutureYears 个周年
      var maxYears = typeof autoCfg.maxFutureYears === "number" ? autoCfg.maxFutureYears : 2;
      var futureCount = 0;
      for (var yr = 1; yr <= 50; yr++) {
        var annivDate = addYearsLocal(startDateObj, yr);
        var annivKey = formatDateYMD(annivDate);
        var isFuture = startOfDay(annivDate).getTime() > todayMidnight.getTime();
        if (isFuture) futureCount += 1;
        if (!byDate.has(annivKey)) {
          byDate.set(annivKey, {
            id: "auto-year-" + yr,
            date: annivKey,
            dateObj: annivDate,
            title: "相恋 " + yr + " 周年纪念日",
            subtitle: "第 " + yr + " 次环绕太阳的快乐存档",
            category: "anniversary",
            icon: "cake",
            quote: "“一岁一礼，一寸欢喜，每年今天都要再爱你一遍。”",
            description:
              annivKey +
              " 是我们在一起整整 " +
              yr +
              " 周年的纪念日。无论未来还有多少个周年，我都想一直陪在老婆大人身边。",
            photo: "",
            isAuto: true
          });
        }
        if (futureCount >= maxYears) break;
      }
    }

    var sorted = Array.from(byDate.values()).sort(function (a, b) {
      return a.dateObj.getTime() - b.dateObj.getTime();
    });

    var foundNext = false;
    sorted.forEach(function (item, idx) {
      item.stageNumber = idx + 1;
      var dayDiff = Math.round((startOfDay(item.dateObj).getTime() - todayMidnight.getTime()) / MS_PER_DAY);
      item.dayDelta = dayDiff;
      if (dayDiff < 0) {
        item.status = "passed";
      } else if (dayDiff === 0) {
        item.status = "today";
      } else {
        item.status = "upcoming";
        if (!foundNext) {
          item.isNext = true;
          foundNext = true;
        }
      }
    });

    return sorted;
  }

  // ============================================================
  // 3. Web Audio 8-bit 复古芯片音效引擎（纯原生无外部音频）
  // ============================================================
  var PixelSound = (function () {
    var ctx = null;
    var enabled = true;

    function getCtx() {
      if (!enabled) return null;
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!ctx) ctx = new AudioCtx();
      if (ctx.state === "suspended") {
        ctx.resume().catch(function () {});
      }
      return ctx;
    }

    function tone(freq, duration, type, delay, vol) {
      var audio = getCtx();
      if (!audio) return;
      var now = audio.currentTime + (delay || 0);
      var osc = audio.createOscillator();
      var gain = audio.createGain();
      osc.type = type || "square";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(vol || 0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now);
      osc.stop(now + duration);
    }

    function glideTone(startFreq, endFreq, duration, type, delay, vol) {
      var audio = getCtx();
      if (!audio) return;
      var now = audio.currentTime + (delay || 0);
      var osc = audio.createOscillator();
      var gain = audio.createGain();
      osc.type = type || "triangle";
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      gain.gain.setValueAtTime(vol || 0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now);
      osc.stop(now + duration);
    }

    var COMBO_SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];

    return {
      isEnabled: function () {
        return enabled;
      },
      toggle: function () {
        enabled = !enabled;
        if (enabled) this.play("heart");
        return enabled;
      },
      play: function (kind, extra) {
        if (!enabled) return;
        if (kind === "click") {
          tone(580, 0.055, "square", 0, 0.032);
        } else if (kind === "heart") {
          tone(523.25, 0.07, "square", 0, 0.038);
          tone(659.25, 0.09, "square", 0.06, 0.038);
        } else if (kind === "meowSoft") {
          glideTone(660, 890, 0.11, "triangle", 0, 0.045);
          glideTone(890, 600, 0.14, "triangle", 0.10, 0.04);
        } else if (kind === "woof") {
          glideTone(340, 490, 0.06, "square", 0, 0.03);
          glideTone(360, 520, 0.07, "square", 0.11, 0.032);
        } else if (kind === "meowTabby") {
          glideTone(560, 780, 0.07, "square", 0, 0.025);
          glideTone(780, 510, 0.09, "triangle", 0.065, 0.034);
        } else if (kind === "purr") {
          glideTone(190, 260, 0.09, "triangle", 0, 0.024);
        } else if (kind === "eat") {
          glideTone(420, 640, 0.05, "square", 0, 0.025);
          glideTone(480, 720, 0.06, "square", 0.07, 0.025);
        } else if (kind === "bounce") {
          glideTone(280, 520, 0.08, "sine", 0, 0.04);
        } else if (kind === "camera") {
          tone(1480, 0.035, "square", 0, 0.04);
          tone(980, 0.055, "triangle", 0.04, 0.045);
        } else if (kind === "flip") {
          glideTone(440, 760, 0.10, "triangle", 0, 0.038);
        } else if (kind === "catch") {
          var idx = Math.min(COMBO_SCALE.length - 1, Math.max(0, (extra || 1) - 1));
          tone(COMBO_SCALE[idx], 0.09, "triangle", 0, 0.045);
        } else if (kind === "open") {
          tone(440, 0.07, "triangle", 0, 0.045);
          tone(554.37, 0.07, "triangle", 0.07, 0.045);
          tone(659.25, 0.12, "triangle", 0.14, 0.045);
        } else if (kind === "levelUp") {
          [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
            tone(f, 0.11, "square", i * 0.08, 0.042);
          });
        }
      },
      playMusicNote: function (freq, duration, vol) {
        var audio = getCtx();
        if (!audio || !freq) return;
        var now = audio.currentTime;
        var osc = audio.createOscillator();
        var gain = audio.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(vol || 0.022, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
        osc.connect(gain);
        gain.connect(audio.destination);
        osc.start(now);
        osc.stop(now + duration);
      }
    };
  })();

  // 柔和 8-bit 恋爱八音盒旋律引擎（支持 3 首曲目切换，纯原生 Web Audio）
  var PixelMusic = (function () {
    var playing = false;
    var timer = null;
    var stepIdx = 0;
    var trackIdx = 0;
    var TRACKS = [
      {
        name: "卡农甜美",
        speed: 360,
        melody: [
          659.25, 523.25, 587.33, 493.88, 523.25, 440.0, 493.88, 392.0,
          523.25, 659.25, 783.99, 659.25, 587.33, 523.25, 587.33, 0,
          659.25, 783.99, 880.0, 783.99, 698.46, 659.25, 587.33, 523.25,
          587.33, 659.25, 523.25, 440.0, 392.0, 493.88, 523.25, 0
        ],
        bass: [
          261.63, 0, 196.0, 0, 220.0, 0, 164.81, 0,
          174.61, 0, 130.81, 0, 174.61, 0, 196.0, 0,
          261.63, 0, 196.0, 0, 220.0, 0, 164.81, 0,
          174.61, 0, 196.0, 0, 261.63, 0, 261.63, 0
        ]
      },
      {
        name: "星愿摇篮",
        speed: 410,
        melody: [
          523.25, 523.25, 783.99, 783.99, 880.0, 880.0, 783.99, 0,
          698.46, 698.46, 659.25, 659.25, 587.33, 587.33, 523.25, 0,
          783.99, 783.99, 698.46, 698.46, 659.25, 659.25, 587.33, 0,
          783.99, 783.99, 698.46, 698.46, 659.25, 587.33, 523.25, 0
        ],
        bass: [
          261.63, 0, 196.0, 0, 174.61, 0, 261.63, 0,
          174.61, 0, 261.63, 0, 196.0, 0, 261.63, 0,
          261.63, 0, 174.61, 0, 261.63, 0, 196.0, 0,
          261.63, 0, 174.61, 0, 196.0, 0, 261.63, 0
        ]
      },
      {
        name: "浪漫约定",
        speed: 340,
        melody: [
          659.25, 659.25, 698.46, 783.99, 783.99, 698.46, 659.25, 587.33,
          523.25, 523.25, 587.33, 659.25, 659.25, 587.33, 587.33, 0,
          659.25, 659.25, 698.46, 783.99, 783.99, 698.46, 659.25, 587.33,
          523.25, 523.25, 587.33, 659.25, 587.33, 523.25, 523.25, 0
        ],
        bass: [
          261.63, 0, 196.0, 0, 220.0, 0, 196.0, 0,
          174.61, 0, 261.63, 0, 196.0, 0, 196.0, 0,
          261.63, 0, 196.0, 0, 220.0, 0, 196.0, 0,
          174.61, 0, 261.63, 0, 196.0, 0, 261.63, 0
        ]
      }
    ];

    function stepNote() {
      if (!playing) return;
      var tr = TRACKS[trackIdx % TRACKS.length];
      var m = tr.melody[stepIdx % tr.melody.length];
      var b = tr.bass[stepIdx % tr.bass.length];
      if (m) PixelSound.playMusicNote(m, 0.34, 0.022);
      if (b) PixelSound.playMusicNote(b, 0.44, 0.015);
      stepIdx += 1;
    }

    function restartTimer() {
      if (timer) clearInterval(timer);
      var tr = TRACKS[trackIdx % TRACKS.length];
      timer = setInterval(stepNote, tr.speed);
    }

    return {
      isPlaying: function () {
        return playing;
      },
      getTrackName: function () {
        return TRACKS[trackIdx % TRACKS.length].name;
      },
      nextTrack: function () {
        trackIdx = (trackIdx + 1) % TRACKS.length;
        stepIdx = 0;
        if (playing) {
          stepNote();
          restartTimer();
        }
        return TRACKS[trackIdx].name;
      },
      toggle: function () {
        playing = !playing;
        if (playing) {
          stepIdx = 0;
          stepNote();
          restartTimer();
        } else if (timer) {
          clearInterval(timer);
          timer = null;
        }
        return playing;
      }
    };
  })();

  // ============================================================
  // 4. 全屏像素爱心烟花特效引擎
  // ============================================================
  var Fireworks = (function () {
    var canvas = document.getElementById("fireworks-canvas");
    var ctx = canvas ? canvas.getContext("2d") : null;
    var particles = [];
    var rafId = null;

    function resize() {
      if (!canvas) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }

    window.addEventListener("resize", resize);
    resize();

    function spawnBurst(x, y, count) {
      var colors = ["#ff6b9d", "#ffd166", "#4ecdc4", "#ff8fab", "#b79ced", "#ffffff"];
      var n = count || 28;
      for (var i = 0; i < n; i++) {
        var angle = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.4;
        var speed = 2.2 + Math.random() * 5.2;
        particles.push({
          x: x,
          y: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.5,
          size: Math.random() > 0.35 ? 6 : 8,
          color: colors[Math.floor(Math.random() * colors.length)],
          life: 1,
          decay: 0.015 + Math.random() * 0.015,
          isHeart: Math.random() > 0.65
        });
      }
      startLoop();
    }

    function launchCelebration() {
      if (!canvas) return;
      var w = canvas.width;
      var h = canvas.height;
      spawnBurst(w * 0.28, h * 0.35, 30);
      setTimeout(function () {
        spawnBurst(w * 0.72, h * 0.3, 30);
      }, 180);
      setTimeout(function () {
        spawnBurst(w * 0.5, h * 0.25, 38);
      }, 360);
    }

    function drawPixelHeart(x, y, s, color) {
      var u = Math.max(2, Math.floor(s / 3));
      ctx.fillStyle = color;
      ctx.fillRect(x - u * 2, y - u, u, u);
      ctx.fillRect(x + u, y - u, u, u);
      ctx.fillRect(x - u * 2.5, y, u * 5, u);
      ctx.fillRect(x - u * 1.5, y + u, u * 3, u);
      ctx.fillRect(x - u * 0.5, y + u * 2, u, u);
    }

    function step() {
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (var i = particles.length - 1; i >= 0; i--) {
        var p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.14;
        p.life -= p.decay;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, p.life);
        if (p.isHeart) {
          drawPixelHeart(Math.round(p.x), Math.round(p.y), p.size, p.color);
        } else {
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
        }
      }
      ctx.globalAlpha = 1;
      if (particles.length > 0) {
        rafId = requestAnimationFrame(step);
      } else {
        rafId = null;
      }
    }

    function startLoop() {
      if (!rafId) rafId = requestAnimationFrame(step);
    }

    return {
      burst: spawnBurst,
      celebrate: launchCelebration
    };
  })();

  // ============================================================
  // 4.5 家族默契值本地存档与等级控制器（100% 离线）
  // ============================================================
  var BondStore = (function () {
    var STORAGE_KEY = "love_pixel_bond_v1";
    var data = { exp: 0, pets: 0, treats: 0, gameBest: 0, weather: "sunny", missCount: 0, quizBest: 0 };

    try {
      var raw = window.localStorage ? window.localStorage.getItem(STORAGE_KEY) : null;
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          data.exp = Number(parsed.exp) || 0;
          data.pets = Number(parsed.pets) || 0;
          data.treats = Number(parsed.treats) || 0;
          data.gameBest = Number(parsed.gameBest) || 0;
          data.weather = parsed.weather || "sunny";
          data.missCount = Number(parsed.missCount) || 0;
          data.quizBest = Number(parsed.quizBest) || 0;
        }
      }
    } catch (e) {}

    function save() {
      try {
        if (window.localStorage) {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        }
      } catch (e) {}
    }

    function getLevel(exp) {
      return Math.floor((exp || 0) / 100) + 1;
    }

    function getRankName(lv) {
      if (lv >= 12) return "宇宙无敌黏糊家庭 ♥";
      if (lv >= 8) return "满分恋爱冒险团";
      if (lv >= 5) return "双向奔赴幸福家";
      if (lv >= 3) return "毛茸茸甜蜜小屋";
      return "初遇萌宠小窝";
    }

    function renderUI() {
      var lv = getLevel(data.exp);
      var inLevel = data.exp % 100;
      var rank = getRankName(lv);

      var badgeEl = document.getElementById("affinity-pill-text");
      if (badgeEl) badgeEl.textContent = "默契 Lv." + lv;

      var bigEl = document.getElementById("affinity-level-big");
      if (bigEl) bigEl.textContent = "Lv." + lv;

      var expEl = document.getElementById("affinity-exp-text");
      if (expEl) expEl.textContent = inLevel + " / 100 EXP";

      var fillEl = document.getElementById("affinity-exp-fill");
      if (fillEl) fillEl.style.width = inLevel + "%";

      var rankEl = document.getElementById("affinity-rank-name");
      if (rankEl) rankEl.textContent = rank;

      var petsEl = document.getElementById("stat-pets-count");
      if (petsEl) petsEl.textContent = data.pets + " 次";

      var treatsEl = document.getElementById("stat-treats-count");
      if (treatsEl) treatsEl.textContent = data.treats + " 份";

      var bestEl = document.getElementById("stat-game-best");
      if (bestEl) bestEl.textContent = data.gameBest + " 分";

      var mgBestEl = document.getElementById("mg-best");
      if (mgBestEl) mgBestEl.textContent = String(data.gameBest);

      var missEl = document.getElementById("miss-count");
      if (missEl) missEl.textContent = String(data.missCount);

      var quizBestEl = document.getElementById("quiz-best-pill");
      var quizTotal = Array.isArray(CFG.loveQuiz) && CFG.loveQuiz.length ? CFG.loveQuiz.length : 5;
      if (quizBestEl) quizBestEl.textContent = "最高 " + data.quizBest + " / " + quizTotal + " 题";
    }

    function addExp(amount, kind) {
      var prevLv = getLevel(data.exp);
      data.exp = Math.max(0, data.exp + (amount || 0));
      if (kind === "pet") data.pets += 1;
      if (kind === "treat") data.treats += 1;
      var nextLv = getLevel(data.exp);
      save();
      renderUI();
      if (nextLv > prevLv) {
        PixelSound.play("levelUp");
        Fireworks.celebrate();
        var bubbleEl = document.getElementById("stage-bubble");
        if (bubbleEl) {
          bubbleEl.textContent = "🎉 家族默契升级到 Lv." + nextLv + "（" + getRankName(nextLv) + "）！";
        }
      }
      return nextLv > prevLv;
    }

    function recordGameScore(score) {
      var isNewBest = score > data.gameBest;
      if (isNewBest) data.gameBest = score;
      save();
      renderUI();
      return isNewBest;
    }

    function setWeather(w) {
      data.weather = w;
      save();
    }

    function addMiss() {
      data.missCount = (Number(data.missCount) || 0) + 1;
      addExp(2, "coupon");
      return data.missCount;
    }

    function setMissCount(n) {
      var next = Math.max(Number(data.missCount) || 0, Number(n) || 0);
      if (next !== data.missCount) {
        data.missCount = next;
        save();
        renderUI();
      }
    }

    function recordQuizBest(score) {
      var prev = Number(data.quizBest) || 0;
      if (score > prev) data.quizBest = score;
      save();
      renderUI();
      return score > prev;
    }

    return {
      addExp: addExp,
      recordGameScore: recordGameScore,
      setWeather: setWeather,
      addMiss: addMiss,
      setMissCount: setMissCount,
      recordQuizBest: recordQuizBest,
      getData: function () {
        return Object.assign({}, data, { level: getLevel(data.exp) });
      },
      renderUI: renderUI
    };
  })();

  // ============================================================
  // 5. PixelStage 像素五口之家物理互动与小游戏舞台引擎
  // ============================================================
  var PixelStage = (function () {
    var canvas = document.getElementById("pixel-stage");
    var ctx = canvas ? canvas.getContext("2d") : null;
    var W = 640;
    var H = 240;

    // 14x18 像素点阵：女主 李昊淼（粉色蝴蝶结 + 温柔长发 + 樱粉小裙）
    var HER_SPRITE = [
      "....PP..PP....",
      "...PrrPPrrP...",
      "...HHHHHHHH...",
      "..HHHHHHHHHH..",
      "..HHSSSSSSHH..",
      "..HHSESSSESH..",
      "..HHSBSSSBSH..",
      "..HHSSSSSSHH..",
      "...HHHHHHHH...",
      "...HDDDDDDH...",
      "..HHDDDDDDHH..",
      "..SSDDDDDDSS..",
      "...DDDDDDDD...",
      "...DDDDDDDD...",
      "..DDDDDDDDDD..",
      "....SS..SS....",
      "....PP..PP....",
      ".............."
    ];

    // 14x18 像素点阵：男主 胡佳乐（元气短发 + 薄荷蓝卫衣）
    var MY_SPRITE = [
      "..............",
      "....BBBBBB....",
      "...BBBBBBBB...",
      "..BBBBBBBBBB..",
      "..BBSSSSSSBB..",
      "..BBSESSSESB..",
      "..BBSSSSSSBB..",
      "...SSSSSSSS...",
      "...MMMMMMMM...",
      "..MMMMMMMMMM..",
      "..SSMMMMMMSS..",
      "...MMMMMMMM...",
      "...MMMMMMMM...",
      "...KKKKKKKK...",
      "...KKK..KKK...",
      "...KKK..KKK...",
      "...WWW..WWW...",
      ".............."
    ];

    // 60x44 精细像素点阵（固定版）：海豹双色布偶猫 雪球（2 帧蓬松大尾巴微摆）
    var RAGDOLL_FRAMES = [
      [
        "............................................................",
        ".............................KK..............KK.............",
        "............................KgGK............KGgK............",
        "...........................KgGGGK..........KGGGgK...........",
        "...........................KgGGGGKKKKKKKKKKGGGGgK...........",
        "..........................KgPGGGGKWggggggWKGGGGPgK..........",
        ".........................KgGPPGggggggggggggggGPPGgK.........",
        ".........................KgGgggggggggWWgggggggggGgK.........",
        "........................KgGGGGGGGGGGWWWWGGGGGGGGGGgK........",
        ".........................KGGGGGGGGGWWWWWWGGGGGGGGGK.........",
        "........................KGGGGGEEEEWWWWWWWWEEEEGGGGGK........",
        "........................KGGGGGBIEBWWWWWWWWBIEBGGGGGK........",
        ".......................KWWWWGGBbEbWWWWWWWWBbEbGGWWWWK.......",
        ".......................KWWWWWWWeeWWWWWWWWWWeeWWWWWWWK.......",
        "....................kkkKWWWWWWWWWWWWWPPWWWWWWWWWWWWWKkkk....",
        ".......................KWWWWWWWWWWWWWggWWWWWWWWWWWWWK.......",
        "....................kkkKWWWWWWWWWWWggWWggWWWWWWWWWWWKkkk....",
        "...........KKKKK........KKWWWWWWWWWWWWWWWWWWWWWWWWKK........",
        "..........KGGGGGK.........KKKWWWWWWWWWWWWWWWWWWKKK..........",
        ".........KGGMMMGGK.........KWWWWWWWWWWWWWWWWWWWWK...........",
        "........KGGMMMMMGGK.......KWWWWWWWWWWWWWWWWWWWWWWK..........",
        "........KGMMMMMMMGK......KWWWWWWWWWWWWWWWWWWWWWWWWK.........",
        ".......KGMMMMMMMGGK......KWWWWWWWWWWWWWWWWWWWWWWWWK.........",
        "......KGMMMMMMMGGGK.......KWWWWWWWWWWWWWWWWWWWWWWK..........",
        ".....KGMMMMMMMMMGGK.......KCWWWWWWWWWWWWWWWWWWWWCK..........",
        "....KGGMMMMMMMMMGK.......KCWWWWWWWWWWWWWWWWWWWWWWCK.........",
        "...KGGGMMMMMMMMMK.......KCCWWWWCWWWWWWWWWWWWCWWWWCCK........",
        "....KGGGMMMMMMMGGK....KKKCWWWWWWWCWCWWWWCWCWWWWWWWCK........",
        "....KGGGGMMMMMGGGGK..KCCCCWWWWWWWWWWWWWWWWWWWWWWWWCCK.......",
        "....KGGGGGGGGGGGGGKKKCCCCCWWWWWWWWWWWWWWWWWWccccccCCK.......",
        ".....KGGGGGGGGGGGGGgCCCCCCWWWWWWWWWWWWWWWWWccccccccCK.......",
        ".....KGGGGGGGGGGGGGgCCCCCCWccccWWWWWWWWWWWWccccccccCK.......",
        "......KGGGGGGGGGGGGGCCCCCCccccccWWWWWWWWWWccccccccccK.......",
        "......KGGGGGGGGGGGGGCCCCCccccccccWWWWWWWWWccccccccccK.......",
        ".......KGGGGGGGGGGGGCCCCCccccccccWWWWWWWWWccccccccccK.......",
        "........KGGGGGgggggggCCCCccccccccWWWWWWWWWccccccccccK.......",
        "........KGGGggggggggggCCCccccWWWWWWWWWWWWWWWWWccccccK.......",
        ".........KGGgggggggggggggccccWWWWWWWWWWWWWWWWWcccccK........",
        "..........KGggggggggggggggCCCWWWWWWWWWWWWWWWWWCCCccK........",
        "...........KggggggggggggggCCCWWWWWWWWccWWWWWWWCCCcK.........",
        "............KKggggggggggggCCCWWWWWWWWccWWWWWWWCCCK..........",
        "..............KKKKKKKKKKKgCCCCCWWcWWWCCWWWcWWCCCCK..........",
        ".........................KKKKKKKWWWWKKKKWWWWKKKKK...........",
        "................................KKKK.KK.KKKK................"
      ],
      [
        "............................................................",
        ".............................KK..............KK.............",
        "............................KgGK............KGgK............",
        "...........................KgGGGK..........KGGGgK...........",
        "...........................KgGGGGKKKKKKKKKKGGGGgK...........",
        "..........................KgPGGGGKWggggggWKGGGGPgK..........",
        ".........................KgGPPGggggggggggggggGPPGgK.........",
        ".........................KgGgggggggggWWgggggggggGgK.........",
        "........................KgGGGGGGGGGGWWWWGGGGGGGGGGgK........",
        ".........................KGGGGGGGGGWWWWWWGGGGGGGGGK.........",
        "........................KGGGGGEEEEWWWWWWWWEEEEGGGGGK........",
        "........................KGGGGGBIEBWWWWWWWWBIEBGGGGGK........",
        ".......................KWWWWGGBbEbWWWWWWWWBbEbGGWWWWK.......",
        ".......................KWWWWWWWeeWWWWWWWWWWeeWWWWWWWK.......",
        "....................kkkKWWWWWWWWWWWWWPPWWWWWWWWWWWWWKkkk....",
        ".......................KWWWWWWWWWWWWWggWWWWWWWWWWWWWK.......",
        "..........KKKKK.....kkkKWWWWWWWWWWWggWWggWWWWWWWWWWWKkkk....",
        ".........KGGGGGK........KKWWWWWWWWWWWWWWWWWWWWWWWWKK........",
        "........KGGMMMGGK.........KKKWWWWWWWWWWWWWWWWWWKKK..........",
        ".......KGGMMMMMGGK.........KWWWWWWWWWWWWWWWWWWWWK...........",
        ".......KGMMMMMMMGK........KWWWWWWWWWWWWWWWWWWWWWWK..........",
        "......KGMMMMMMMGGK.......KWWWWWWWWWWWWWWWWWWWWWWWWK.........",
        ".....KGMMMMMMMGGGK.......KWWWWWWWWWWWWWWWWWWWWWWWWK.........",
        "....KGMMMMMMMMMGGK........KWWWWWWWWWWWWWWWWWWWWWWK..........",
        "...KGGMMMMMMMMMGK.........KCWWWWWWWWWWWWWWWWWWWWCK..........",
        "..KGGGMMMMMMMMMK.........KCWWWWWWWWWWWWWWWWWWWWWWCK.........",
        "...KGGGMMMMMMMGGK.......KCCWWWWCWWWWWWWWWWWWCWWWWCCK........",
        "...KGGGGMMMMMGGGGK....KKKCWWWWWWWCWCWWWWCWCWWWWWWWCK........",
        "...KGGGGGGGGGGGGGK...KCCCCWWWWWWWWWWWWWWWWWWWWWWWWCCK.......",
        "....KGGGGGGGGGGGGGKKKCCCCCWWWWWWWWWWWWWWWWWWccccccCCK.......",
        "....KGGGGGGGGGGGGGGgCCCCCCWWWWWWWWWWWWWWWWWccccccccCK.......",
        ".....KGGGGGGGGGGGGGgCCCCCCWccccWWWWWWWWWWWWccccccccCK.......",
        "......KGGGGGGGGGGGGGCCCCCCccccccWWWWWWWWWWccccccccccK.......",
        "......KGGGGGGGGGGGGGCCCCCccccccccWWWWWWWWWccccccccccK.......",
        ".......KGGGGGGGGGGGGCCCCCccccccccWWWWWWWWWccccccccccK.......",
        "........KGGGGGgggggggCCCCccccccccWWWWWWWWWccccccccccK.......",
        "........KGGGggggggggggCCCccccWWWWWWWWWWWWWWWWWccccccK.......",
        ".........KGGgggggggggggggccccWWWWWWWWWWWWWWWWWcccccK........",
        "..........KGggggggggggggggCCCWWWWWWWWWWWWWWWWWCCCccK........",
        "...........KggggggggggggggCCCWWWWWWWWccWWWWWWWCCCcK.........",
        "............KKggggggggggggCCCWWWWWWWWccWWWWWWWCCCK..........",
        "..............KKKKKKKKKKKgCCCCCWWcWWWCCWWWcWWCCCCK..........",
        ".........................KKKKKKKWWWWKKKKWWWWKKKKK...........",
        "................................KKKK.KK.KKKK................"
      ]
    ];

    // 40x36 精细像素点阵（固定版）：奶油杏泰迪熊小狗 肉卷（2 帧短尾巴微摆）
    var TEDDY_FRAMES = [
      [
        "........................................",
        "..................KKKK..................",
        ".............KKKKKLLLLKKKKK.............",
        "............KLLLLLLLLLLLLLLK............",
        "...........KLLLLLLLLLLLLLLLLK...........",
        ".........KKKLLLLLLLLLLLLLLLLKKK.........",
        "........KDDTTTLLLLLLLLLLLLTTTDDK........",
        "......KKDDTTTLLLLLLLLLLLLLLTTTDDKK......",
        ".....KDDTTTTLLLLLLLLLLLLLLLLTTTTDDK.....",
        ".....KDDTTTLLLIEELLLLLLIEELLLTTTDDK.....",
        "....KDDTTTTLLLEEELLLLLLEEELLLTTTTDDK....",
        "...KKDDTTTTLLLeeeLLNNLLeeeLLLTTTTDDKK...",
        "..KDDTTTTTLLLLLLLLNNNNLLLLLLLLTTTTTDDK..",
        "..KKDDttTTLLLLLLLLNNNNLLLLLLLLTTttDDKK..",
        ".KTDDtttTTLLLLLLLMMMMMMLLLLLLLTTtttDDTK.",
        ".KDDDttttTLLLLLLLMPPPPMLLLLLLLTttttDDDK.",
        ".KDDtttttTTTTTLLLLMPPMLLLLTTTTTtttttDDK.",
        "..KDDttttttKKTTTLLLppLLLTTTKKttttttDDK..",
        "..KDDDDDDDDK.KttttttttttttK.KDDDDDDDDK..",
        "...KDDDDDDDK..KKKKKKKKKKKK..KDDDDDDDK...",
        "..KDDDDDDDK......KKKKKK......KDDDDDDDK..",
        "...KKKKKKK.....KKTLLLLTKK.....KKKKKKK...",
        ".............KKLLLLLLLLLLKK.............",
        "............KTLLLLLLLLLLLLTK............",
        "...........KTLLLLLLLLLLLLLLTK...........",
        "..........KTTLLLLLLLLLLLLLLTTK..........",
        "..........KTTLLLLtLLLLtLLLLTTKKKKK......",
        "..........KTTLLLLtLLLLtLLLLTTTTTTDK.....",
        ".........KTTTLLLLtLLLLtLLLLTTTTTTTTK....",
        "........KTTTTLLLLtLLLLtLLLLTTTTTTTTK....",
        "........KTTttLLLLtLLLLtLLLLttTTTTTK.....",
        "........KTtttLLLLDLLLLDLLLLtttTKKK......",
        ".........KtttLLLLDttttDLLLLtttK.........",
        ".........KtttLTTTDttttDTTTLtttK.........",
        "..........KKKKTTTTKKKKTTTTKKKK..........",
        "..............KKKKKKKKKKKK.............."
      ],
      [
        "........................................",
        "..................KKKK..................",
        ".............KKKKKLLLLKKKKK.............",
        "............KLLLLLLLLLLLLLLK............",
        "...........KLLLLLLLLLLLLLLLLK...........",
        ".........KKKLLLLLLLLLLLLLLLLKKK.........",
        "........KDDTTTLLLLLLLLLLLLTTTDDK........",
        "......KKDDTTTLLLLLLLLLLLLLLTTTDDKK......",
        ".....KDDTTTTLLLLLLLLLLLLLLLLTTTTDDK.....",
        ".....KDDTTTLLLIEELLLLLLIEELLLTTTDDK.....",
        "....KDDTTTTLLLEEELLLLLLEEELLLTTTTDDK....",
        "...KKDDTTTTLLLeeeLLNNLLeeeLLLTTTTDDKK...",
        "..KDDTTTTTLLLLLLLLNNNNLLLLLLLLTTTTTDDK..",
        "..KKDDttTTLLLLLLLLNNNNLLLLLLLLTTttDDKK..",
        ".KTDDtttTTLLLLLLLMMMMMMLLLLLLLTTtttDDTK.",
        ".KDDDttttTLLLLLLLMPPPPMLLLLLLLTttttDDDK.",
        ".KDDtttttTTTTTLLLLMPPMLLLLTTTTTtttttDDK.",
        "..KDDttttttKKTTTLLLppLLLTTTKKttttttDDK..",
        "..KDDDDDDDDK.KttttttttttttK.KDDDDDDDDK..",
        "...KDDDDDDDK..KKKKKKKKKKKK..KDDDDDDDK...",
        "..KDDDDDDDK......KKKKKK......KDDDDDDDK..",
        "...KKKKKKK.....KKTLLLLTKK.....KKKKKKK...",
        ".............KKLLLLLLLLLLKK.............",
        "............KTLLLLLLLLLLLLTK............",
        "...........KTLLLLLLLLLLLLLLTK...........",
        "..........KTTLLLLLLLLLLLLLLTTKKKKK......",
        "..........KTTLLLLtLLLLtLLLLTTTTTTDK.....",
        "..........KTTLLLLtLLLLtLLLLTTTTTTTTK....",
        ".........KTTTLLLLtLLLLtLLLLTTTTTTTTK....",
        "........KTTTTLLLLtLLLLtLLLLTTTTTTTK.....",
        "........KTTttLLLLtLLLLtLLLLttTTKKK......",
        "........KTtttLLLLDLLLLDLLLLtttTK........",
        ".........KtttLLLLDttttDLLLLtttK.........",
        ".........KtttLTTTDttttDTTTLtttK.........",
        "..........KKKKTTTTKKKKTTTTKKKK..........",
        "..............KKKKKKKKKKKK.............."
      ]
    ];

    // 56x42 精细像素点阵（固定版）：中华田园狸花猫 咪咪（2 帧S型环纹尾巴微摆）
    var TABBY_FRAMES = [
      [
        ".........KK..............KK.............................",
        "........KDGK............KGDK............................",
        ".......KDGGGK..........KGGGDK...........................",
        ".......KDGGGGK........KGGGGDK...........................",
        "......KDGPGGGKKKKKKKKKKGGGPGDK..........................",
        "......KDGPPGGGLLLDDLLLGGGPPGDK..........................",
        ".....KDGGPLPGDGLLDDLLGDGPLPGGDK.........................",
        ".....KDGGGGGGGDLLDDLLDGGGGGGGDK.........................",
        "......KGLLLLLLDLLDDLLDLLLLLLGK..........................",
        ".....KGLLLLEEEDLLLLLLEEEDLLLLGK.........................",
        ".....KGGLLLEIEALLLLLLEIEALLLGGK.........................",
        "....KGDDDLLAEAeLLLLLLAEAeLDDDGGK........................",
        "....KGGGGLLLeeLLWWWWLLeeLLLGGGGK........................",
        "..kkkKGGGGGGLLLWWPPWWLLLGGGGGGKkkk...........KKKKK......",
        ".....KDDDGGGGWWWWDDWWWWGGGDDDGK............KKGGGDDK.....",
        "...kkkKGGGGGGWWDDWWDDWWGGGGGGKkkk.........KGDGGGDDDK....",
        ".......KGGGGGWWWWWWWWWWGGGGGK.............KDDDGGDDDDK...",
        "........KKGGGGWWWWWWWWGGGGKK..............KDDDGGDDDGK...",
        "..........KKKGWWWWWWWWGKKK................KGDGKKGDGGGK..",
        "...........KGGGGWWWWGKKKKKKKKK.............KKK.KDGGGK...",
        "..........KGGGWWWWWWWWGGGGGGGGKKK..............KDDGDK...",
        ".........KGGGGWWWWWWWWGGGGGGGGGGGK............KDDDDDK...",
        ".........KGGGWWWWWWWWWWGDDGGGGGGGGKK..........KGDDDK....",
        "........KGGGGWWWWWWWWWWGGDDGGGDDGGGGK........KDGGDGK....",
        ".......KDDDGGWWWWWWWWWWGGDDGGGDDGGGGK........KGGGGGK....",
        ".......KDDDGGGWWWWWWWWGGGGDDGGGDDGGGGK.......KDGGGDK....",
        ".......KGGGGGGGWWWWWWGGGGGDDGGGDDGGDGGK......KDDGDDK....",
        ".......KGGGGGGGWWWWWWGGGGGDDGGGDDGGDGGK......KDDDDDK....",
        ".......KGGGGGGGGGWWGGGGGGGDDGGGDDGGDGGK......KDDDDDK....",
        ".......KDDDGGGGGGGGGGGGGGGDDGGGDDGGDGGK.....KGGDDDK.....",
        ".......KDDDGGGGGGGGGGGGGGGDDGGGDDGGDGGK.....KGGGGGK.....",
        ".......KGGGGGGGGGGGGGGGGLLDDLGGDDGGDGGK....KDGGGGGK.....",
        "........KGGGGGGGGGGGGGLLLDDLLLDDGGGDGGK..KKDDDGGGK......",
        "........KGGGGGGGGGGGGGLLLDDLLLDDGGGDGGKKKGGDDDDDK.......",
        ".........KGGGGGGGGGGGGLLLDDLLLDDGGGDGDDDGGGDDDDDK.......",
        ".........KGGGGGGGGGGGGLLLLLLLDDGGGDGDDDDGGGGDDDK........",
        ".........KGGGGGGGGGGGGLLLLLLLLLGGGGGDDDDGGGGGKK.........",
        ".........KGWWWGGGGWWWGGGLLLLLWWWWWWGDDDDDGGGK...........",
        ".........KWWWWWDDWWWWWGGGGGGGWWWWWWGGDDDKKKK............",
        ".........KWWWWWDDWWWWWGGGGGGGWWWWWWKKKKK................",
        "..........KWWWKKKKWWWKKKKKKKKKKWWKK.....................",
        "...........KKK.KK.KKK..........KK......................."
      ],
      [
        ".........KK..............KK.............................",
        "........KDGK............KGDK............................",
        ".......KDGGGK..........KGGGDK...........................",
        ".......KDGGGGK........KGGGGDK...........................",
        "......KDGPGGGKKKKKKKKKKGGGPGDK..........................",
        "......KDGPPGGGLLLDDLLLGGGPPGDK..........................",
        ".....KDGGPLPGDGLLDDLLGDGPLPGGDK.........................",
        ".....KDGGGGGGGDLLDDLLDGGGGGGGDK.........................",
        "......KGLLLLLLDLLDDLLDLLLLLLGK..........................",
        ".....KGLLLLEEEDLLLLLLEEEDLLLLGK.........................",
        ".....KGGLLLEIEALLLLLLEIEALLLGGK.........................",
        "....KGDDDLLAEAeLLLLLLAEAeLDDDGGK........................",
        "....KGGGGLLLeeLLWWWWLLeeLLLGGGGK........................",
        "..kkkKGGGGGGLLLWWPPWWLLLGGGGGGKkkk............KKKKK.....",
        ".....KDDDGGGGWWWWDDWWWWGGGDDDGK.............KKGGGDDK....",
        "...kkkKGGGGGGWWDDWWDDWWGGGGGGKkkk..........KGDGGGDDDK...",
        ".......KGGGGGWWWWWWWWWWGGGGGK..............KDDDGGDDDDK..",
        "........KKGGGGWWWWWWWWGGGGKK...............KDDDGGDDDGK..",
        "..........KKKGWWWWWWWWGKKK.................KGDGKKGDGGGK.",
        "...........KGGGGWWWWGKKKKKKKKK..............KKK.KDGGGK..",
        "..........KGGGWWWWWWWWGGGGGGGGKKK...............KDDGDK..",
        ".........KGGGGWWWWWWWWGGGGGGGGGGGK.............KDDDDDK..",
        ".........KGGGWWWWWWWWWWGDDGGGGGGGGKK...........KGDDDK...",
        "........KGGGGWWWWWWWWWWGGDDGGGDDGGGGK.........KDGGDGK...",
        ".......KDDDGGWWWWWWWWWWGGDDGGGDDGGGGK.........KGGGGGK...",
        ".......KDDDGGGWWWWWWWWGGGGDDGGGDDGGGGK........KDGGGDK...",
        ".......KGGGGGGGWWWWWWGGGGGDDGGGDDGGDGGK.......KDDGDDK...",
        ".......KGGGGGGGWWWWWWGGGGGDDGGGDDGGDGGK.......KDDDDDK...",
        ".......KGGGGGGGGGWWGGGGGGGDDGGGDDGGDGGK.......KDDDDDK...",
        ".......KDDDGGGGGGGGGGGGGGGDDGGGDDGGDGGK......KGGDDDK....",
        ".......KDDDGGGGGGGGGGGGGGGDDGGGDDGGDGGK.....KDGGGGGK....",
        ".......KGGGGGGGGGGGGGGGGLLDDLGGDDGGDGGK....KDDGGGGGK....",
        "........KGGGGGGGGGGGGGLLLDDLLLDDGGGDGGK..KKDDDDGGGK.....",
        "........KGGGGGGGGGGGGGLLLDDLLLDDGGGDGGKKKGGDDDDDDK......",
        ".........KGGGGGGGGGGGGLLLDDLLLDDGGGDGDDDGGGDDDDDK.......",
        ".........KGGGGGGGGGGGGLLLLLLLDDGGGDGDDDDGGGGDDDK........",
        ".........KGGGGGGGGGGGGLLLLLLLLLGGGGGDDDDGGGGGKK.........",
        ".........KGWWWGGGGWWWGGGLLLLLWWWWWWGDDDDDGGGK...........",
        ".........KWWWWWDDWWWWWGGGGGGGWWWWWWGGDDDKKKK............",
        ".........KWWWWWDDWWWWWGGGGGGGWWWWWWKKKKK................",
        "..........KWWWKKKKWWWKKKKKKKKKKWWKK.....................",
        "...........KKK.KK.KKK..........KK......................."
      ]
    ];

    var HER_PAL = {
      P: "#ff6b9d",
      r: "#ff9ebb",
      H: "#5b3a29",
      S: "#ffe0c8",
      E: "#2d1b2e",
      B: "#ff94b2",
      D: "#ff75a0"
    };

    var MY_PAL = {
      B: "#3a2925",
      S: "#ffdfc4",
      E: "#2d1b2e",
      M: "#4ecdc4",
      K: "#3b4c7a",
      W: "#ffffff"
    };

    var RAGDOLL_PAL = {
      K: "#332628",
      k: "#524644",
      G: "#8c817b",
      g: "#6a605b",
      M: "#aaa099",
      W: "#faf7f2",
      C: "#eae1d4",
      c: "#d5cabd",
      P: "#f294aa",
      B: "#59b5ea",
      b: "#2e83ba",
      E: "#221e2e",
      e: "#221e2e",
      I: "#ffffff",
      S: "#8c817b"
    };

    var TEDDY_PAL = {
      K: "#462e23",
      L: "#fff5e2",
      T: "#f3dab2",
      t: "#e6c38d",
      D: "#d6a46c",
      E: "#211614",
      e: "#211614",
      I: "#ffffff",
      N: "#2a1b18",
      M: "#3d1e1b",
      P: "#ff7ba5",
      p: "#e45484",
      S: "#fff5e2"
    };

    var TABBY_PAL = {
      K: "#2b2523",
      k: "#453e3a",
      G: "#9b9082",
      L: "#bcb1a3",
      D: "#48403b",
      W: "#faf7f2",
      P: "#f094a8",
      E: "#1e1a19",
      e: "#1e1a19",
      I: "#ffffff",
      A: "#d7de9f",
      S: "#9b9082"
    };

    var stars = [];
    for (var s = 0; s < 32; s++) {
      stars.push({
        x: Math.floor(Math.random() * 158) * 4,
        y: Math.floor(Math.random() * 32) * 4,
        phase: Math.random() * Math.PI * 2
      });
    }

    var clouds = [
      { x: 60, y: 34, w: 68 },
      { x: 260, y: 22, w: 84 },
      { x: 470, y: 42, w: 64 }
    ];

    function createActor(homeX, baseY, cols, rows, scale, shadowW) {
      return {
        homeX: homeX,
        x: homeX,
        baseY: baseY,
        w: cols * scale,
        h: rows * scale,
        scale: scale,
        shadowW: shadowW,
        facing: 1,
        jumpT: 0,
        jumpH: 0,
        hopPhase: 0,
        nuzzlePhase: 0,
        tailBoost: 0,
        purrTimer: 0,
        emote: null,
        emoteTimer: 0
      };
    }

    var actors = {
      ragdoll: createActor(180, 148, 60, 44, 1, 48),
      her: createActor(244, 122, 14, 18, 4, 48),
      teddy: createActor(300, 156, 40, 36, 1, 34),
      my: createActor(340, 122, 14, 18, 4, 48),
      tabby: createActor(400, 150, 56, 42, 1, 44)
    };

    var stageParticles = [];
    var floatingTexts = [];
    var weatherParticles = [];
    var activeTreats = [];
    var redPackets = [];
    var festivalTheme = "auto";
    var indoorMode = false;
    var toyBall = null;

    var tick = 0;
    var lastFrameTime = 0;
    var bubbleIdx = 0;
    var petBubbleIdx = { ragdoll: 0, teddy: 0, tabby: 0, her: 0, my: 0 };
    var autoQueue = ["ragdollNuzzleHer", "teddyBegCouple", "tabbyGuardMy", "petsPlay", "familyCheer"];
    var autoQueueIdx = 0;
    var autoCooldown = 130;
    var activeScript = null;
    var lastManualAt = 0;

    var pointerState = {
      down: false,
      dragMoved: false,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      rubAccum: 0,
      lastPurrSoundAt: 0,
      parallaxOffset: 0
    };

    var currentWeather = BondStore.getData().weather || "sunny";
    var keyState = { left: false, right: false };

    var minigame = {
      active: false,
      timeLeftSec: 20,
      score: 0,
      combo: 0,
      spawnTimer: 0,
      leaderX: 292,
      boostTimer: 0,
      items: []
    };

    function drawSprite(grid, palette, ox, oy, scale, blink, flipX, blinkColor) {
      var rows = grid.length;
      for (var row = 0; row < rows; row++) {
        var line = grid[row];
        var cols = line.length;
        for (var col = 0; col < cols; col++) {
          var srcCol = flipX ? cols - 1 - col : col;
          var ch = line[srcCol];
          if (ch === ".") continue;
          if (blink && (ch === "E" || ch === "B" || ch === "b" || ch === "A" || ch === "I")) {
            ctx.fillStyle = blinkColor || palette.S || "#ffe0c8";
          } else {
            ctx.fillStyle = palette[ch] || "#000";
          }
          ctx.fillRect(Math.round(ox) + col * scale, Math.round(oy) + row * scale, scale, scale);
        }
      }
    }

    function drawTinyHeart(cx, cy, u, color) {
      ctx.fillStyle = color;
      ctx.fillRect(cx - 2 * u, cy - u, u, u);
      ctx.fillRect(cx + u, cy - u, u, u);
      ctx.fillRect(cx - 2 * u, cy, 4 * u + u, u);
      ctx.fillRect(cx - u, cy + u, 3 * u, u);
      ctx.fillRect(cx, cy + 2 * u, u, u);
    }

    function drawMiniEmote(type, cx, cy) {
      var x = Math.round(cx);
      var y = Math.round(cy);
      if (type === "heart") {
        drawTinyHeart(x, y, 2, "#ff5c93");
        return;
      }
      if (type === "sparkle") {
        ctx.fillStyle = "#ffe066";
        ctx.fillRect(x - 1, y - 5, 2, 10);
        ctx.fillRect(x - 5, y - 1, 10, 2);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(x - 1, y - 1, 2, 2);
        return;
      }
      if (type === "note") {
        ctx.fillStyle = "#ff6b9d";
        ctx.fillRect(x - 3, y + 1, 4, 4);
        ctx.fillRect(x, y - 5, 2, 8);
        ctx.fillRect(x, y - 5, 5, 2);
        return;
      }
      if (type === "paw") {
        ctx.fillStyle = "#ff85ad";
        ctx.fillRect(x - 3, y, 6, 4);
        ctx.fillRect(x - 4, y - 3, 2, 2);
        ctx.fillRect(x - 1, y - 4, 2, 2);
        ctx.fillRect(x + 2, y - 3, 2, 2);
        return;
      }
      if (type === "alert") {
        ctx.fillStyle = "#ff5c93";
        ctx.fillRect(x - 1, y - 6, 3, 6);
        ctx.fillRect(x - 1, y + 2, 3, 3);
        return;
      }
      if (type === "zzz") {
        ctx.fillStyle = "#b79ced";
        ctx.fillRect(x - 4, y - 4, 6, 2);
        ctx.fillRect(x - 2, y - 2, 2, 2);
        ctx.fillRect(x - 4, y, 6, 2);
        ctx.fillRect(x + 4, y - 8, 4, 2);
        ctx.fillRect(x + 5, y - 6, 2, 2);
        ctx.fillRect(x + 4, y - 4, 4, 2);
      }
    }

    var dressupMode = 0; // 0: 日常, 1: 纪念皇冠, 2: 冬日围巾绒帽, 3: 春日小花
    var DRESSUP_NAMES = ["默认", "小皇冠", "冬日帽", "花花"];
    var idleSleepTicks = 0;

    function drawOutfitOverlay(key, act) {
      if (!dressupMode) return;
      var ox = act._drawX;
      var oy = act._drawY;
      var cx = Math.round(ox + act.w / 2);
      var isHuman = key === "her" || key === "my";
      var dir = act.facing < 0 ? -1 : 1;
      var petHeadX = cx + (key === "ragdoll" ? 8 * dir : key === "tabby" ? -10 * dir : 0);

      if (dressupMode === 1) {
        // 纪念日小金冠（人）与领结（宠物）
        if (isHuman) {
          ctx.fillStyle = "#ffd166";
          ctx.fillRect(cx - 8, oy - 4, 16, 4);
          ctx.fillRect(cx - 8, oy - 8, 4, 4);
          ctx.fillRect(cx - 2, oy - 10, 4, 6);
          ctx.fillRect(cx + 4, oy - 8, 4, 4);
          ctx.fillStyle = "#ff5c93";
          ctx.fillRect(cx - 1, oy - 6, 2, 2);
        } else {
          var neckY = oy + (key === "teddy" ? 18 : 19);
          var bowX = petHeadX;
          ctx.fillStyle = key === "ragdoll" ? "#ff6b9d" : key === "teddy" ? "#ffd166" : "#4ecdc4";
          ctx.fillRect(bowX - 6, neckY - 2, 5, 5);
          ctx.fillRect(bowX + 1, neckY - 2, 5, 5);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(bowX - 1, neckY - 1, 2, 3);
        }
      } else if (dressupMode === 2) {
        // 冬日圣诞暖绒帽 & 小围巾
        if (isHuman) {
          ctx.fillStyle = key === "her" ? "#ff5c93" : "#4ecdc4";
          ctx.fillRect(cx - 12, oy + 32, 24, 5);
          ctx.fillRect(cx + 6, oy + 37, 5, 8);
          ctx.fillStyle = "#e63973";
          ctx.fillRect(cx - 10, oy - 6, 20, 6);
          ctx.fillRect(cx - 6, oy - 11, 12, 5);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(cx - 12, oy - 2, 24, 3);
          ctx.fillRect(cx - 2, oy - 14, 4, 4);
        } else {
          var hatX = petHeadX;
          var hatY = oy + (key === "teddy" ? 4 : 5);
          ctx.fillStyle = "#ff477e";
          ctx.fillRect(hatX - 6, hatY - 6, 12, 4);
          ctx.fillRect(hatX - 3, hatY - 9, 6, 3);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(hatX - 7, hatY - 2, 14, 3);
          ctx.fillRect(hatX - 2, hatY - 11, 4, 3);
        }
      } else if (dressupMode === 3) {
        // 春日小樱花/四叶草头饰
        var fx = isHuman ? cx + 10 : petHeadX + (key === "tabby" ? -7 : 7) * dir;
        var fy = isHuman ? oy + 4 : oy + 5;
        ctx.fillStyle = key === "my" || key === "tabby" ? "#6ed47c" : "#ff85ad";
        ctx.fillRect(fx - 3, fy - 1, 6, 2);
        ctx.fillRect(fx - 1, fy - 3, 2, 6);
        ctx.fillStyle = "#ffe066";
        ctx.fillRect(fx - 1, fy - 1, 2, 2);
      }
    }

    function drawCloud(x, y, w, isNight) {
      ctx.fillStyle = isNight ? "rgba(183, 156, 237, 0.25)" : "#ffffff";
      ctx.fillRect(x, y, w, 14);
      ctx.fillRect(x + 12, y - 10, w - 24, 10);
      ctx.fillRect(x + 22, y - 16, w - 44, 8);
    }

    function drawHouse(x, y, isNight) {
      ctx.fillStyle = isNight ? "#48366c" : "#fff0d6";
      ctx.fillRect(x, y, 56, 40);
      ctx.fillStyle = isNight ? "#ff7eb6" : "#ff6b9d";
      ctx.fillRect(x - 6, y - 12, 68, 12);
      ctx.fillRect(x + 2, y - 22, 52, 10);
      ctx.fillStyle = isNight ? "#ffe066" : "#8fd9ff";
      ctx.fillRect(x + 8, y + 10, 14, 14);
      ctx.fillRect(x + 34, y + 10, 14, 14);
      ctx.fillStyle = "#8a5a44";
      ctx.fillRect(x + 22, y + 20, 12, 20);
    }

    function drawFestivalDecor(theme, isNight) {
      if (!theme || theme === "none") return;
      var pulse = Math.floor(tick / 18) % 2 === 0;
      if (theme === "christmas") {
        // 小屋左侧像素圣诞树
        ctx.fillStyle = "#5c3d2e";
        ctx.fillRect(48, 166, 8, 14);
        ctx.fillStyle = isNight ? "#1e6b43" : "#2d8a56";
        ctx.fillRect(30, 152, 44, 14);
        ctx.fillRect(36, 138, 32, 14);
        ctx.fillRect(42, 126, 20, 12);
        ctx.fillRect(48, 118, 8, 8);
        ctx.fillStyle = "#ffd166";
        ctx.fillRect(49, 111, 6, 6);
        ctx.fillStyle = pulse ? "#ff4d6d" : "#ffd166";
        ctx.fillRect(38, 156, 4, 4);
        ctx.fillRect(58, 142, 4, 4);
        ctx.fillStyle = pulse ? "#7dd3fc" : "#ff8fab";
        ctx.fillRect(54, 158, 4, 4);
        ctx.fillRect(44, 134, 4, 4);
      } else if (theme === "spring") {
        // 除夕/春节：屋檐挂起随风微晃小红灯笼 & 门上小福字
        var sway = Math.round(Math.sin(tick * 0.08));
        [91, 151].forEach(function (lx) {
          ctx.fillStyle = "#ffd166";
          ctx.fillRect(lx, 128, 2, 4);
          ctx.fillStyle = "#e63946";
          ctx.fillRect(lx - 4 + sway, 132, 10, 10);
          ctx.fillStyle = "#ffd166";
          ctx.fillRect(lx - 2 + sway, 131, 6, 2);
          ctx.fillRect(lx - 2 + sway, 142, 6, 2);
          ctx.fillRect(lx + sway, 144, 2, 4);
        });
        ctx.fillStyle = "#e63946";
        ctx.fillRect(120, 164, 8, 8);
        ctx.fillStyle = "#ffd166";
        ctx.fillRect(123, 167, 2, 2);
      } else if (theme === "newyear") {
        // 跨年星光彩带粒子
        var colors = ["#ffd166", "#ff6b9d", "#4ecdc4", "#ffffff"];
        for (var i = 0; i < 8; i++) {
          var sx = 32 + i * 76 + Math.round(Math.sin(tick * 0.05 + i) * 6);
          var sy = 16 + ((i * 23) % 44);
          ctx.fillStyle = colors[(i + (pulse ? 1 : 0)) % colors.length];
          ctx.fillRect(sx, sy, 3, 3);
        }
      } else if (theme === "anniv1000" || theme === "qixi") {
        // 纪念日/浪漫日：小屋屋顶粉金三角彩旗
        for (var b = 0; b < 6; b++) {
          var bx = 92 + b * 11;
          ctx.fillStyle = b % 2 === 0 ? "#ff6b9d" : "#ffd166";
          ctx.fillRect(bx, 114, 7, 4);
          ctx.fillRect(bx + 2, 118, 3, 3);
        }
      }
    }

    function dropRedPacket() {
      idleSleepTicks = 0;
      lastManualAt = Date.now();
      if (minigame.active) return;
      var rx = 286 + Math.floor(Math.random() * 68);
      redPackets.push({ x: rx, y: 74, vy: 2.2, life: 130 });
      var blessings = Array.isArray(CFG.redPacketBlessings) && CFG.redPacketBlessings.length
        ? CFG.redPacketBlessings
        : ["🧧 新年快乐！五口之家福气满满 ♥"];
      var msg = blessings[Math.floor(Math.random() * blessings.length)];
      ["ragdoll", "teddy", "tabby"].forEach(function (k, idx) {
        actors[k].jumpT = 1;
        actors[k].jumpH = 10 + (idx % 2) * 3;
        actors[k].emote = "heart";
        actors[k].emoteTimer = 70;
        actors[k].tailBoost = 50;
      });
      spawnParticles(rx, 150, 18, ["#e63946", "#ffd166", "#ff6b9d", "#ffffff"]);
      addFloatingText(rx, 134, "🧧 +5 EXP", "#e63946");
      BondStore.addExp(5, "coupon");
      PixelSound.play("levelUp");
      setBubbleText(msg);
    }

    function drawTreatSprite(tr) {
      var x = Math.round(tr.x);
      var y = Math.round(tr.y);
      if (tr.kind === "fish") {
        ctx.fillStyle = "#2b4257";
        ctx.fillRect(x - 7, y - 4, 12, 8);
        ctx.fillRect(x - 11, y - 5, 4, 10);
        ctx.fillStyle = "#7dd3fc";
        ctx.fillRect(x - 6, y - 3, 10, 6);
        ctx.fillRect(x - 10, y - 4, 3, 8);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(x + 1, y - 2, 2, 2);
      } else if (tr.kind === "bone") {
        ctx.fillStyle = "#4a3226";
        ctx.fillRect(x - 8, y - 4, 16, 8);
        ctx.fillStyle = "#fff4df";
        ctx.fillRect(x - 7, y - 3, 3, 6);
        ctx.fillRect(x + 4, y - 3, 3, 6);
        ctx.fillRect(x - 4, y - 2, 8, 4);
      } else {
        ctx.fillStyle = "#4a2535";
        ctx.fillRect(x - 7, y - 6, 14, 12);
        ctx.fillStyle = "#ffe5ec";
        ctx.fillRect(x - 6, y - 2, 12, 7);
        ctx.fillStyle = "#ff7aa8";
        ctx.fillRect(x - 6, y - 4, 12, 3);
        ctx.fillStyle = "#ff3366";
        ctx.fillRect(x - 2, y - 7, 4, 3);
      }
    }

    function drawToyBall(ball) {
      if (!ball) return;
      var x = Math.round(ball.x);
      var y = Math.round(ball.y);
      ctx.fillStyle = "#3b2330";
      ctx.fillRect(x - 6, y - 8, 12, 12);
      ctx.fillStyle = "#ff5c93";
      ctx.fillRect(x - 5, y - 7, 10, 10);
      ctx.fillStyle = "#ffe066";
      ctx.fillRect(x - 3, y - 5, 6, 2);
      ctx.fillRect(x - 1, y - 7, 2, 8);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x - 4, y - 6, 2, 2);
    }

    function spawnParticles(cx, cy, count, palette) {
      var colors = palette || ["#ff6b9d", "#ffd166", "#4ecdc4", "#ffffff"];
      for (var i = 0; i < count; i++) {
        var angle = Math.random() * Math.PI * 2;
        var spd = 1.2 + Math.random() * 2.4;
        stageParticles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - 1.8,
          size: 4,
          color: colors[i % colors.length],
          life: 1
        });
      }
    }

    function addFloatingText(x, y, text, color) {
      floatingTexts.push({ x: x, y: y, text: text, color: color || "#ff5c93", life: 1 });
    }

    function setBubbleText(text) {
      var bubbleEl = document.getElementById("stage-bubble");
      if (bubbleEl && text) bubbleEl.textContent = text;
    }

    function pickBubble(list, key) {
      if (!list || !list.length) return "";
      var daysNow = calcDiffParts(startDateObj, new Date()).days;
      var msg = list[petBubbleIdx[key] % list.length];
      petBubbleIdx[key] += 1;
      return String(msg).replace(/\{days\}/g, String(daysNow));
    }

    function triggerActorJump(key, height) {
      var act = actors[key];
      if (!act) return;
      act.jumpT = 0.001;
      act.jumpH = height || 18;
    }

    function setActorEmote(key, type, frames) {
      var act = actors[key];
      if (!act) return;
      act.emote = type;
      act.emoteTimer = frames || 65;
    }

    function moveToward(act, targetX, speed, defaultFacing, flipWhenMovingAway) {
      var dx = targetX - act.x;
      if (Math.abs(dx) <= speed) {
        act.x = targetX;
        act.hopPhase = 0;
        return true;
      }
      act.x += dx > 0 ? speed : -speed;
      act.hopPhase += 0.35;
      if (flipWhenMovingAway) {
        act.facing = dx > 0 ? defaultFacing : -defaultFacing;
      } else {
        act.facing = dx < 0 ? 1 : -1;
      }
      return false;
    }

    function movePetHome(key, speed, tailSide) {
      var act = actors[key];
      var target = act.homeX;
      var dx = target - act.x;
      if (Math.abs(dx) <= speed) {
        act.x = target;
        act.hopPhase = 0;
        act.facing = 1;
        act.tailBoost = 0;
        return true;
      }
      act.x += dx > 0 ? speed : -speed;
      act.hopPhase += 0.32;
      act.facing = tailSide === "left" ? (dx > 0 ? 1 : -1) : (dx < 0 ? 1 : -1);
      return false;
    }

    function allReturnHome(dt) {
      var spd = 1.8 * dt;
      var ok1 = movePetHome("ragdoll", spd, "left");
      var ok2 = movePetHome("her", spd, "left");
      var ok3 = movePetHome("teddy", spd, "right");
      var ok4 = movePetHome("my", spd, "right");
      var ok5 = movePetHome("tabby", spd, "right");
      return ok1 && ok2 && ok3 && ok4 && ok5;
    }

    function startScript(name, isManual, allowAutoBubble) {
      if (minigame.active) return;
      ["ragdoll", "teddy", "tabby"].forEach(function (k) {
        actors[k].tailBoost = 0;
        actors[k].nuzzlePhase = 0;
      });
      activeScript = { name: name, phase: 0, timer: 0, mark: {} };
      if (isManual) {
        lastManualAt = Date.now();
      } else if (allowAutoBubble && Date.now() - lastManualAt > 6000) {
        var autoMap = (CFG.petBubbles && CFG.petBubbles.autoEvents) || {};
        if (autoMap[name]) setBubbleText(autoMap[name]);
      }
    }

    function onceFlag(scr, key) {
      if (scr.mark[key]) return false;
      scr.mark[key] = true;
      return true;
    }

    function stepWeather(dt, isNight) {
      var maxCount = currentWeather === "sunny" ? 10 : currentWeather === "meteor" ? 5 : 22;
      while (weatherParticles.length < maxCount) {
        if (currentWeather === "sakura") {
          weatherParticles.push({
            kind: "sakura",
            x: Math.random() * (W + 80) - 40,
            y: -Math.random() * H,
            vx: 0.45 + Math.random() * 0.55,
            vy: 0.55 + Math.random() * 0.5,
            sway: Math.random() * Math.PI * 2,
            size: Math.random() > 0.5 ? 4 : 3,
            color: Math.random() > 0.35 ? "#ff9ebb" : "#ffd6e6"
          });
        } else if (currentWeather === "snow") {
          weatherParticles.push({
            kind: "snow",
            x: Math.random() * W,
            y: -Math.random() * H,
            vx: (Math.random() - 0.5) * 0.35,
            vy: 0.45 + Math.random() * 0.55,
            sway: Math.random() * Math.PI * 2,
            size: Math.random() > 0.6 ? 4 : 2,
            color: "#ffffff"
          });
        } else if (currentWeather === "meteor") {
          weatherParticles.push({
            kind: "meteor",
            x: 160 + Math.random() * (W - 80),
            y: -20 - Math.random() * 120,
            vx: -(2.6 + Math.random() * 1.8),
            vy: 1.5 + Math.random() * 1.1,
            len: 3,
            color: isNight ? "#ffe066" : "#fff7cc"
          });
        } else {
          weatherParticles.push({
            kind: "sunny",
            x: Math.random() * W,
            y: 40 + Math.random() * 145,
            vx: 0.12 + Math.random() * 0.2,
            vy: -0.08 - Math.random() * 0.1,
            sway: Math.random() * Math.PI * 2,
            size: 2,
            color: isNight ? "#c4b5fd" : "#fff4b8"
          });
        }
      }

      for (var i = weatherParticles.length - 1; i >= 0; i--) {
        var p = weatherParticles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === "sakura" || p.kind === "snow") {
          p.sway += 0.05 * dt;
          p.x += Math.sin(p.sway) * 0.35 * dt;
          if (p.y > 215 || p.x > W + 40) {
            weatherParticles.splice(i, 1);
            continue;
          }
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
        } else if (p.kind === "meteor") {
          if (p.x < -40 || p.y > 165) {
            weatherParticles.splice(i, 1);
            continue;
          }
          for (var seg = 0; seg < p.len; seg++) {
            ctx.globalAlpha = 1 - seg * 0.3;
            ctx.fillStyle = p.color;
            ctx.fillRect(Math.round(p.x + seg * 5), Math.round(p.y - seg * 3), 4 - seg, 4 - seg);
          }
          ctx.globalAlpha = 1;
        } else {
          if (p.x > W + 10 || p.y < 10) {
            weatherParticles.splice(i, 1);
            continue;
          }
          ctx.globalAlpha = 0.4 + 0.4 * Math.abs(Math.sin(tick * 0.04 + p.sway));
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
          ctx.globalAlpha = 1;
        }
      }
    }

    function stepTreats(dt) {
      if (!activeTreats.length) return false;
      var moveSpd = 2.35 * dt;

      for (var i = activeTreats.length - 1; i >= 0; i--) {
        var tr = activeTreats[i];
        tr.vy += 0.25 * dt;
        tr.x += tr.vx * dt;
        tr.y += tr.vy * dt;
        if (tr.y >= 186) {
          tr.y = 186;
          tr.vy = -tr.vy * 0.45;
          tr.vx *= 0.72;
          if (Math.abs(tr.vy) < 0.7) tr.vy = 0;
        }

        var seekers = tr.kind === "fish" ? ["ragdoll", "tabby"] : tr.kind === "bone" ? ["teddy"] : ["her", "my"];
        var eaten = false;

        for (var sIdx = 0; sIdx < seekers.length; sIdx++) {
          var k = seekers[sIdx];
          var act = actors[k];
          act.tailBoost = 1;
          var targetActorX = Math.max(20, Math.min(W - act.w - 20, tr.x - act.w / 2));
          var isRightDefault = k === "ragdoll" || k === "her";
          moveToward(act, targetActorX, moveSpd, 1, isRightDefault);

          if (!eaten && Math.abs(act.x + act.w / 2 - tr.x) <= 18 && tr.y >= 170) {
            eaten = true;
            triggerActorJump(k, 22);
            setActorEmote(k, "heart", 70);
            spawnParticles(tr.x, 178, 12, ["#ff6b9d", "#ffd166", "#ffffff"]);
            PixelSound.play("eat");
            BondStore.addExp(8, "treat");
            addFloatingText(tr.x, 152, "+8 EXP", "#ff5c93");
            if (tr.kind === "fish") {
              setBubbleText((k === "ragdoll" ? "雪球" : "咪咪") + "眼疾爪快叼走小鱼干！喵呜~ 真香 ♥");
            } else if (tr.kind === "bone") {
              setBubbleText("肉卷一口接住骨头饼干，开心得原地转圈：汪汪！");
            } else {
              setBubbleText("李昊淼和胡佳乐一起分享甜蜜草莓小蛋糕~ 🍰♥");
            }
          }
        }

        if (eaten) {
          activeTreats.splice(i, 1);
        }
      }
      return true;
    }

    function stepToyBall(dt) {
      if (!toyBall) return false;
      toyBall.vy += 0.24 * dt;
      toyBall.x += toyBall.vx * dt;
      toyBall.y += toyBall.vy * dt;

      if (toyBall.y >= 188) {
        toyBall.y = 188;
        toyBall.vy = -toyBall.vy * 0.58;
        toyBall.vx *= 0.94;
        if (Math.abs(toyBall.vy) < 0.8) toyBall.vy = 0;
      }
      if (toyBall.x <= 24) {
        toyBall.x = 24;
        toyBall.vx = Math.abs(toyBall.vx) * 0.82;
      } else if (toyBall.x >= W - 24) {
        toyBall.x = W - 24;
        toyBall.vx = -Math.abs(toyBall.vx) * 0.82;
      }

      var pets = ["ragdoll", "teddy", "tabby"];
      var chaserKey = pets[0];
      var bestDist = Infinity;
      pets.forEach(function (k) {
        actors[k].tailBoost = 1;
        var d = Math.abs(actors[k].x + actors[k].w / 2 - toyBall.x);
        if (d < bestDist) {
          bestDist = d;
          chaserKey = k;
        }
      });

      var chaser = actors[chaserKey];
      var chaseTargetX = Math.max(20, Math.min(W - chaser.w - 20, toyBall.x - chaser.w / 2));
      moveToward(chaser, chaseTargetX, 2.25 * dt, 1, chaserKey === "ragdoll");

      if (toyBall.kickCooldown > 0) toyBall.kickCooldown -= dt;
      if (bestDist <= 18 && toyBall.y >= 170 && toyBall.kickCooldown <= 0) {
        toyBall.kicks += 1;
        toyBall.kickCooldown = 28;
        triggerActorJump(chaserKey, 16);
        setActorEmote(chaserKey, "note", 55);
        PixelSound.play("bounce");
        spawnParticles(toyBall.x, toyBall.y, 8, ["#ff5c93", "#ffd166", "#ffffff"]);

        if (toyBall.kicks >= 4) {
          BondStore.addExp(10, "treat");
          addFloatingText(toyBall.x, 148, "+10 玩耍!", "#4ecdc4");
          setBubbleText("雪球、肉卷和咪咪把毛线球踢得满场飞，玩得超尽兴！🧶♥");
          toyBall = null;
          return false;
        } else {
          var dir = toyBall.x > W / 2 ? -1 : 1;
          toyBall.vx = dir * (3.2 + Math.random() * 1.4);
          toyBall.vy = -(4.4 + Math.random() * 1.2);
        }
      }

      if (Math.abs(toyBall.vx) < 0.08 && toyBall.y >= 187) {
        toyBall.idleTicks += dt;
        if (toyBall.idleTicks > 140) toyBall = null;
      } else {
        toyBall.idleTicks = 0;
      }
      return Boolean(toyBall);
    }

    function endMinigame(completedNaturally) {
      if (!minigame.active) return;
      minigame.active = false;
      var btn = document.getElementById("btn-minigame");
      var btnLabel = document.getElementById("btn-minigame-label");
      var island = document.getElementById("minigame-island");
      if (btn) btn.classList.remove("is-active");
      if (btnLabel) btnLabel.textContent = "接爱心";
      if (island) island.hidden = true;
      if (canvas) canvas.classList.remove("is-playing-game");

      var sc = minigame.score;
      var isNewBest = BondStore.recordGameScore(sc);
      var bonusExp = Math.max(5, Math.round(sc / 8));
      BondStore.addExp(bonusExp, "game");

      if (completedNaturally) {
        PixelSound.play("levelUp");
        Fireworks.celebrate();
        startScript("familyCheer", true, false);
        setBubbleText(
          "🎮 接爱心挑战结束！共得 " +
            sc +
            " 分" +
            (isNewBest ? "（刷新最高纪录！）" : "") +
            " · +" +
            bonusExp +
            " EXP ♥"
        );
      } else {
        setBubbleText("已结束小游戏，五口之家回到草地休息啦~ ♥");
      }
    }

    function stepMinigame(dt) {
      if (!minigame.active) return false;
      minigame.timeLeftSec = Math.max(0, minigame.timeLeftSec - dt / 60);
      if (minigame.boostTimer > 0) minigame.boostTimer -= dt;

      var timeEl = document.getElementById("mg-time");
      var scoreEl = document.getElementById("mg-score");
      if (timeEl) timeEl.textContent = String(Math.ceil(minigame.timeLeftSec));
      if (scoreEl) scoreEl.textContent = String(minigame.score);

      if (minigame.timeLeftSec <= 0) {
        endMinigame(true);
        return false;
      }

      var keySpd = (minigame.boostTimer > 0 ? 6.2 : 4.5) * dt;
      if (keyState.left) minigame.leaderX -= keySpd;
      if (keyState.right) minigame.leaderX += keySpd;
      minigame.leaderX = Math.max(58, Math.min(W - 150, minigame.leaderX));

      var herTarget = minigame.leaderX;
      var myTarget = minigame.leaderX + 46;
      actors.her.x += (herTarget - actors.her.x) * Math.min(1, 0.25 * dt);
      actors.my.x += (myTarget - actors.my.x) * Math.min(1, 0.25 * dt);

      var followCfg = [
        { key: "teddy", offset: 24, rate: 0.19 },
        { key: "ragdoll", offset: -54, rate: 0.14 },
        { key: "tabby", offset: 96, rate: 0.15 }
      ];
      followCfg.forEach(function (fc) {
        var act = actors[fc.key];
        var tx = Math.max(10, Math.min(W - act.w - 10, herTarget + fc.offset));
        var diff = tx - act.x;
        act.x += diff * Math.min(1, fc.rate * dt);
        act.hopPhase = Math.abs(diff) > 1.5 ? act.hopPhase + 0.4 * dt : 0;
        act.tailBoost = 1;
        if (Math.abs(diff) > 2) {
          act.facing = fc.key === "ragdoll" ? (diff > 0 ? 1 : -1) : (diff < 0 ? 1 : -1);
        } else {
          act.facing = 1;
        }
      });

      minigame.spawnTimer -= dt;
      if (minigame.spawnTimer <= 0) {
        minigame.spawnTimer = 20 + Math.random() * 14;
        var r = Math.random();
        var kind = r < 0.65 ? "heart" : r < 0.88 ? "star" : "treat";
        minigame.items.push({
          kind: kind,
          x: 40 + Math.random() * (W - 80),
          y: -12,
          vy: 1.65 + Math.random() * 1.25,
          sway: Math.random() * Math.PI * 2
        });
      }

      var teamKeys = ["her", "my", "teddy", "ragdoll", "tabby"];
      for (var i = minigame.items.length - 1; i >= 0; i--) {
        var it = minigame.items[i];
        it.y += it.vy * dt;
        it.sway += 0.07 * dt;
        it.x += Math.sin(it.sway) * 0.45 * dt;

        if (it.kind === "heart") {
          drawTinyHeart(Math.round(it.x), Math.round(it.y), 3, "#ff5c93");
        } else if (it.kind === "star") {
          drawMiniEmote("sparkle", it.x, it.y);
        } else {
          drawTreatSprite({ kind: "fish", x: it.x, y: it.y });
        }

        var catcher = null;
        for (var t = 0; t < teamKeys.length; t++) {
          var act = actors[teamKeys[t]];
          if (
            it.x >= act.x - 6 &&
            it.x <= act.x + act.w + 6 &&
            it.y >= act.baseY - 12 &&
            it.y <= act.baseY + act.h
          ) {
            catcher = teamKeys[t];
            break;
          }
        }

        if (catcher) {
          minigame.combo += 1;
          var pts = it.kind === "star" ? 25 : it.kind === "treat" ? 15 : 10;
          minigame.score += pts;
          if (it.kind === "treat") {
            minigame.boostTimer = 180;
            triggerActorJump(catcher, 16);
          }
          setActorEmote(catcher, it.kind === "star" ? "sparkle" : "heart", 32);
          PixelSound.play("catch", minigame.combo);
          spawnParticles(it.x, it.y, 6, ["#ff6b9d", "#ffd166", "#ffffff"]);
          addFloatingText(it.x, it.y - 8, "+" + pts, it.kind === "star" ? "#d98806" : "#ff478e");
          minigame.items.splice(i, 1);
          continue;
        }

        if (it.y > 205) {
          minigame.combo = 0;
          minigame.items.splice(i, 1);
        }
      }

      return true;
    }

    function advanceScript(dt) {
      if (minigame.active) return;

      var hasTreat = stepTreats(dt);
      var hasBall = stepToyBall(dt);
      if (hasTreat || hasBall) {
        activeScript = null;
        return;
      }

      if (!activeScript) {
        var anyAway = ["ragdoll", "her", "teddy", "my", "tabby"].some(function (k) {
          return Math.abs(actors[k].x - actors[k].homeX) > 0.5;
        });
        if (anyAway) {
          allReturnHome(dt);
          return;
        }

        autoCooldown -= dt;
        if (autoCooldown <= 0) {
          var nextName = autoQueue[autoQueueIdx % autoQueue.length];
          autoQueueIdx += 1;
          startScript(nextName, false, true);
        }
        return;
      }

      var s = activeScript;
      s.timer += dt;
      var moveSpd = 1.65 * dt;

      if (s.name === "ragdollNuzzleHer") {
        actors.ragdoll.tailBoost = 1;
        if (s.phase === 0) {
          if (moveToward(actors.ragdoll, 216, moveSpd, 1, true)) {
            actors.ragdoll.facing = 1;
            s.phase = 1;
            s.timer = 0;
          }
        } else if (s.phase === 1) {
          actors.ragdoll.nuzzlePhase += 0.25 * dt;
          if (onceFlag(s, "ragStart")) setActorEmote("ragdoll", "heart", 60);
          if (s.timer >= 12 && onceFlag(s, "herReact")) {
            triggerActorJump("her", 15);
            setActorEmote("her", "heart", 65);
            spawnParticles(272, 134, 8, ["#ff6b9d", "#ffd166", "#ffffff"]);
          }
          if (s.timer >= 36 && onceFlag(s, "ragHop")) {
            triggerActorJump("ragdoll", 16);
            setActorEmote("ragdoll", "note", 55);
          }
          if (s.timer >= 64) {
            actors.ragdoll.nuzzlePhase = 0;
            s.phase = 2;
            s.timer = 0;
          }
        } else if (movePetHome("ragdoll", moveSpd, "left")) {
          activeScript = null;
          autoCooldown = 300;
        }
      } else if (s.name === "teddyBegCouple") {
        actors.teddy.tailBoost = 1;
        if (s.phase === 0) {
          if (moveToward(actors.teddy, 322, 1.85 * dt, 1, false)) {
            actors.teddy.facing = -1;
            s.phase = 1;
            s.timer = 0;
          }
        } else if (s.phase === 1) {
          if (onceFlag(s, "tedMy1")) {
            triggerActorJump("teddy", 15);
            setActorEmote("teddy", "note", 45);
          }
          if (s.timer >= 14 && onceFlag(s, "myReact")) {
            triggerActorJump("my", 14);
            setActorEmote("my", "sparkle", 55);
            spawnParticles(368, 134, 8, ["#ffd166", "#4ecdc4", "#ffffff"]);
          }
          if (s.timer >= 24 && onceFlag(s, "tedMy2")) {
            triggerActorJump("teddy", 14);
          }
          if (s.timer >= 42) {
            s.phase = 2;
            s.timer = 0;
          }
        } else if (s.phase === 2) {
          if (moveToward(actors.teddy, 278, 1.95 * dt, 1, false)) {
            actors.teddy.facing = 1;
            s.phase = 3;
            s.timer = 0;
          }
        } else if (s.phase === 3) {
          if (onceFlag(s, "tedHer1")) {
            triggerActorJump("teddy", 16);
            setActorEmote("teddy", "heart", 48);
          }
          if (s.timer >= 12 && onceFlag(s, "herReact")) {
            triggerActorJump("her", 15);
            setActorEmote("her", "heart", 55);
            spawnParticles(272, 134, 8, ["#ff6b9d", "#ff9ebb", "#ffffff"]);
          }
          if (s.timer >= 42) {
            s.phase = 4;
            s.timer = 0;
          }
        } else if (movePetHome("teddy", 1.75 * dt, "right")) {
          activeScript = null;
          autoCooldown = 310;
        }
      } else if (s.name === "tabbyGuardMy") {
        actors.tabby.tailBoost = 1;
        if (s.phase === 0) {
          if (moveToward(actors.tabby, 368, moveSpd, 1, false)) {
            actors.tabby.facing = 1;
            s.phase = 1;
            s.timer = 0;
          }
        } else if (s.phase === 1) {
          actors.tabby.nuzzlePhase += 0.24 * dt;
          if (onceFlag(s, "tabHop")) {
            triggerActorJump("tabby", 17);
            setActorEmote("tabby", "paw", 58);
          }
          if (s.timer >= 15 && onceFlag(s, "myReact")) {
            triggerActorJump("my", 15);
            setActorEmote("my", "sparkle", 60);
            spawnParticles(368, 134, 8, ["#4ecdc4", "#ffd166", "#ffffff"]);
          }
          if (s.timer >= 38 && onceFlag(s, "tabGlow")) {
            setActorEmote("tabby", "sparkle", 45);
          }
          if (s.timer >= 62) {
            actors.tabby.nuzzlePhase = 0;
            s.phase = 2;
            s.timer = 0;
          }
        } else if (movePetHome("tabby", moveSpd, "right")) {
          activeScript = null;
          autoCooldown = 300;
        }
      } else if (s.name === "petsPlay") {
        actors.ragdoll.tailBoost = 1;
        actors.teddy.tailBoost = 1;
        actors.tabby.tailBoost = 1;
        if (s.phase === 0) {
          var rReady = moveToward(actors.ragdoll, 206, moveSpd, 1, true);
          var tReady = moveToward(actors.tabby, 376, moveSpd, 1, false);
          if (rReady && tReady) {
            actors.ragdoll.facing = 1;
            actors.tabby.facing = 1;
            s.phase = 1;
            s.timer = 0;
          }
        } else if (s.phase === 1) {
          if (onceFlag(s, "play1")) {
            triggerActorJump("teddy", 18);
            setActorEmote("teddy", "note", 60);
            setActorEmote("ragdoll", "heart", 60);
            setActorEmote("tabby", "paw", 60);
          }
          if (s.timer >= 16 && onceFlag(s, "playCouple")) {
            triggerActorJump("her", 12);
            triggerActorJump("my", 12);
            setActorEmote("her", "heart", 58);
            setActorEmote("my", "heart", 58);
            spawnParticles(320, 148, 12);
          }
          if (s.timer >= 34 && onceFlag(s, "play2")) {
            triggerActorJump("ragdoll", 14);
            triggerActorJump("tabby", 14);
          }
          if (s.timer >= 66) {
            s.phase = 2;
            s.timer = 0;
          }
        } else {
          var rHome = movePetHome("ragdoll", moveSpd, "left");
          var tHome = movePetHome("tabby", moveSpd, "right");
          if (rHome && tHome) {
            activeScript = null;
            autoCooldown = 340;
          }
        }
      } else if (s.name === "familyCheer") {
        actors.ragdoll.tailBoost = 1;
        actors.teddy.tailBoost = 1;
        actors.tabby.tailBoost = 1;
        if (s.phase === 0) {
          var rClose = moveToward(actors.ragdoll, 198, moveSpd, 1, true);
          var tClose = moveToward(actors.tabby, 384, moveSpd, 1, false);
          var dClose = movePetHome("teddy", moveSpd, "right");
          var hClose = movePetHome("her", moveSpd, "left");
          var mClose = movePetHome("my", moveSpd, "right");
          if (rClose && tClose && dClose && hClose && mClose) {
            actors.ragdoll.facing = 1;
            actors.tabby.facing = 1;
            s.phase = 1;
            s.timer = 0;
          }
        } else if (s.phase === 1) {
          var wave = [
            { at: 0, key: "ragdoll", emote: "heart" },
            { at: 7, key: "her", emote: "heart" },
            { at: 14, key: "teddy", emote: "note" },
            { at: 21, key: "my", emote: "sparkle" },
            { at: 28, key: "tabby", emote: "paw" }
          ];
          wave.forEach(function (w) {
            if (s.timer >= w.at && onceFlag(s, "w_" + w.key)) {
              triggerActorJump(w.key, 22);
              setActorEmote(w.key, w.emote, 58);
            }
          });
          if (s.timer >= 14 && onceFlag(s, "burst")) {
            spawnParticles(320, 128, 14);
          }
          if (s.timer >= 68) {
            s.phase = 2;
            s.timer = 0;
          }
        } else if (allReturnHome(dt)) {
          activeScript = null;
          autoCooldown = 340;
        }
      } else if (s.name === "herSummonPets") {
        actors.ragdoll.tailBoost = 1;
        actors.teddy.tailBoost = 1;
        if (s.phase === 0) {
          if (onceFlag(s, "herBigJump")) {
            triggerActorJump("her", 25);
            setActorEmote("her", "heart", 68);
          }
          var rOk = moveToward(actors.ragdoll, 214, 1.9 * dt, 1, true);
          var dOk = moveToward(actors.teddy, 278, 1.9 * dt, 1, false);
          var tabHome = movePetHome("tabby", moveSpd, "right");
          if (rOk && dOk && tabHome) {
            actors.ragdoll.facing = 1;
            actors.teddy.facing = 1;
            s.phase = 1;
            s.timer = 0;
          }
        } else if (s.phase === 1) {
          if (onceFlag(s, "cuddleHer")) {
            triggerActorJump("ragdoll", 16);
            triggerActorJump("teddy", 16);
            setActorEmote("ragdoll", "heart", 55);
            setActorEmote("teddy", "heart", 55);
            spawnParticles(272, 140, 12, ["#ff6b9d", "#ff9ebb", "#ffffff"]);
          }
          if (s.timer >= 52) {
            s.phase = 2;
            s.timer = 0;
          }
        } else if (allReturnHome(dt)) {
          activeScript = null;
          autoCooldown = 300;
        }
      } else if (s.name === "mySummonPets") {
        actors.tabby.tailBoost = 1;
        actors.teddy.tailBoost = 1;
        if (s.phase === 0) {
          if (onceFlag(s, "myBigJump")) {
            triggerActorJump("my", 25);
            setActorEmote("my", "sparkle", 68);
          }
          var tOk = moveToward(actors.tabby, 368, 1.9 * dt, 1, false);
          var tdOk = moveToward(actors.teddy, 322, 1.9 * dt, 1, false);
          var ragHome = movePetHome("ragdoll", moveSpd, "left");
          if (tOk && tdOk && ragHome) {
            actors.tabby.facing = 1;
            actors.teddy.facing = -1;
            s.phase = 1;
            s.timer = 0;
          }
        } else if (s.phase === 1) {
          if (onceFlag(s, "cuddleMy")) {
            triggerActorJump("tabby", 16);
            triggerActorJump("teddy", 16);
            setActorEmote("tabby", "paw", 55);
            setActorEmote("teddy", "note", 55);
            spawnParticles(364, 140, 12, ["#4ecdc4", "#ffd166", "#ffffff"]);
          }
          if (s.timer >= 52) {
            s.phase = 2;
            s.timer = 0;
          }
        } else if (allReturnHome(dt)) {
          activeScript = null;
          autoCooldown = 300;
        }
      }
    }

    function stepActors(dt) {
      ["ragdoll", "her", "teddy", "my", "tabby"].forEach(function (k) {
        var act = actors[k];
        if (act.jumpT > 0) {
          act.jumpT += 0.11 * dt;
          if (act.jumpT >= 1) {
            act.jumpT = 0;
            act.jumpH = 0;
          }
        }
        if (act.purrTimer > 0) {
          act.purrTimer = Math.max(0, act.purrTimer - dt);
        }
        if (act.emoteTimer > 0) {
          act.emoteTimer -= dt;
          if (act.emoteTimer <= 0) {
            act.emote = null;
            act.emoteTimer = 0;
          }
        }
      });
    }

    function hitTestActor(cx, cy) {
      var order = ["teddy", "ragdoll", "tabby", "her", "my"];
      for (var i = 0; i < order.length; i++) {
        var k = order[i];
        var a = actors[k];
        var pad = 8;
        if (cx >= a.x - pad && cx <= a.x + a.w + pad && cy >= a.baseY - pad && cy <= a.baseY + a.h + pad) {
          return k;
        }
      }
      return null;
    }

    function performPatRub(cx, cy) {
      var hit = hitTestActor(cx, cy);
      if (!hit) return false;
      idleSleepTicks = 0;
      var act = actors[hit];
      act.purrTimer = 28;
      act.tailBoost = 1;
      setActorEmote(hit, "heart", 35);
      lastManualAt = Date.now();
      spawnParticles(cx, cy - 8, 2, ["#ff6b9d", "#ff9ebb", "#ffffff"]);

      var nowMs = Date.now();
      if (nowMs - pointerState.lastPurrSoundAt > 260) {
        pointerState.lastPurrSoundAt = nowMs;
        PixelSound.play("purr");
        BondStore.addExp(2, "pet");
        addFloatingText(act.x + act.w / 2, act.baseY - 12, "♥ 舒服~", "#ff5c93");
        var names = {
          ragdoll: "雪球被顺毛摸得呼噜呼噜眯起眼~ ♥",
          teddy: "肉卷享受摸摸头，小尾巴摇成螺旋桨啦！",
          tabby: "咪咪舒服地低下头让你蹭蹭下巴~",
          her: "摸摸李昊淼的小脑袋，开心值＋100% ♥",
          my: "给胡佳乐揉揉肩，瞬间元气满格！"
        };
        setBubbleText(names[hit] || "");
      }
      return true;
    }

    function triggerManualClick(cx, cy, pageX, pageY) {
      idleSleepTicks = 0;
      if (minigame.active) {
        minigame.leaderX = Math.max(58, Math.min(W - 150, cx - 44));
        return;
      }

      if (toyBall && Math.hypot(cx - toyBall.x, cy - toyBall.y) <= 28) {
        toyBall.vx = (cx > toyBall.x ? -1 : 1) * 4.2;
        toyBall.vy = -5.6;
        toyBall.kicks += 1;
        PixelSound.play("bounce");
        spawnParticles(toyBall.x, toyBall.y, 10, ["#ff5c93", "#ffd166", "#ffffff"]);
        lastManualAt = Date.now();
        setBubbleText("哇！你亲自把毛线球拨飞，雪球、肉卷、咪咪立刻追去啦！🧶");
        return;
      }

      var hit = hitTestActor(cx, cy);
      var pb = CFG.petBubbles || {};
      var msg = "";

      if (hit === "ragdoll") {
        startScript("ragdollNuzzleHer", true, false);
        msg = pickBubble(pb.ragdollClick, "ragdoll") || "雪球蹭了蹭李昊淼：喵呜~ ♥";
        PixelSound.play("meowSoft");
        BondStore.addExp(1, "pet");
        spawnParticles(cx, cy, 12, ["#ff6b9d", "#faf7f2", "#58b4e8"]);
      } else if (hit === "teddy") {
        startScript("teddyBegCouple", true, false);
        msg = pickBubble(pb.teddyClick, "teddy") || "肉卷摇摇尾巴：汪汪！爸爸妈妈抱抱我~";
        PixelSound.play("woof");
        BondStore.addExp(1, "pet");
        spawnParticles(cx, cy, 12, ["#ffd166", "#ff7da4", "#ffffff"]);
      } else if (hit === "tabby") {
        startScript("tabbyGuardMy", true, false);
        msg = pickBubble(pb.tabbyClick, "tabby") || "咪咪傲娇地蹭向胡佳乐：快给小鱼干！";
        PixelSound.play("meowTabby");
        BondStore.addExp(1, "pet");
        spawnParticles(cx, cy, 12, ["#4ecdc4", "#ffd166", "#ffffff"]);
      } else if (hit === "her") {
        startScript("herSummonPets", true, false);
        msg = pickBubble(pb.herClick, "her") || "李昊淼招呼雪球、肉卷和咪咪一起来贴贴啦~ ♥";
        PixelSound.play("heart");
        spawnParticles(cx, cy, 12, ["#ff6b9d", "#ff9ebb", "#ffffff"]);
      } else if (hit === "my") {
        startScript("mySummonPets", true, false);
        msg = pickBubble(pb.myClick, "my") || "胡佳乐摸摸毛孩子们的脑袋，超开心！";
        PixelSound.play("heart");
        spawnParticles(cx, cy, 12, ["#4ecdc4", "#ffd166", "#ffffff"]);
      } else if (cx >= 68 && cx <= 160 && cy >= 116 && cy <= 182) {
        toggleRoom();
        return;
      } else {
        startScript("familyCheer", true, false);
        var list = CFG.speechBubbles && CFG.speechBubbles.length ? CFG.speechBubbles : ["爱你老婆大人~ ♥"];
        var daysNow = calcDiffParts(startDateObj, new Date()).days;
        msg = list[bubbleIdx % list.length].replace(/\{days\}/g, String(daysNow));
        bubbleIdx += 1;
        PixelSound.play("heart");
        spawnParticles(cx, cy, 14);
      }

      if (msg) setBubbleText(msg);
      if (typeof pageX === "number" && typeof pageY === "number") {
        Fireworks.burst(pageX, pageY, 14);
      }
    }

    function dropTreat(kind) {
      if (minigame.active) return;
      idleSleepTicks = 0;
      var k = kind === "bone" || kind === "cake" ? kind : "fish";
      var tx = k === "fish" ? 130 + Math.random() * 360 : k === "bone" ? 180 + Math.random() * 260 : 230 + Math.random() * 170;
      activeScript = null;
      lastManualAt = Date.now();
      activeTreats.push({
        kind: k,
        x: tx,
        y: 38,
        vx: (Math.random() - 0.5) * 1.4,
        vy: 0.8
      });
      PixelSound.play("click");
      if (k === "fish") {
        setActorEmote("ragdoll", "alert", 35);
        setActorEmote("tabby", "alert", 35);
        setBubbleText("🐟 丢下了一条香喷喷的小鱼干！雪球和咪咪冲去抢啦！");
      } else if (k === "bone") {
        setActorEmote("teddy", "alert", 35);
        setBubbleText("🦴 扔出了一块酥脆骨头饼干！肉卷起飞扑过去！");
      } else {
        setActorEmote("her", "heart", 40);
        setActorEmote("my", "heart", 40);
        setBubbleText("🍰 一块甜甜草莓蛋糕从天而降~ 快来一起吃！");
      }
    }

    function throwToy() {
      if (minigame.active) return;
      idleSleepTicks = 0;
      activeScript = null;
      lastManualAt = Date.now();
      var startOnLeft = Math.random() > 0.5;
      toyBall = {
        x: startOnLeft ? 130 : 490,
        y: 66,
        vx: startOnLeft ? 3.5 : -3.5,
        vy: -1.2,
        kicks: 0,
        kickCooldown: 10,
        idleTicks: 0
      };
      PixelSound.play("bounce");
      setBubbleText("🧶 抛出一颗弹跳毛线球！雪球、肉卷和咪咪全速追过去（你也可以点球弹飞）~");
    }

    function toggleMinigame() {
      if (minigame.active) {
        endMinigame(false);
        return false;
      }
      activeScript = null;
      activeTreats = [];
      toyBall = null;
      minigame.active = true;
      minigame.timeLeftSec = 20;
      minigame.score = 0;
      minigame.combo = 0;
      minigame.spawnTimer = 6;
      minigame.boostTimer = 0;
      minigame.leaderX = 290;
      minigame.items = [];
      lastManualAt = Date.now();

      var btn = document.getElementById("btn-minigame");
      var btnLabel = document.getElementById("btn-minigame-label");
      var island = document.getElementById("minigame-island");
      if (btn) btn.classList.add("is-active");
      if (btnLabel) btnLabel.textContent = "退出游戏";
      if (island) island.hidden = false;
      if (canvas) canvas.classList.add("is-playing-game");
      PixelSound.play("open");
      setBubbleText("🎮 20 秒接爱心大作战开始！左右移动鼠标或手指带领全家接住掉落的爱心和星星~");
      return true;
    }

    function setWeather(w) {
      var valid = ["sunny", "sakura", "meteor", "snow"];
      currentWeather = valid.indexOf(w) >= 0 ? w : "sunny";
      weatherParticles = [];
      BondStore.setWeather(currentWeather);
      document.querySelectorAll(".weather-pill").forEach(function (el) {
        el.classList.toggle("is-active", el.getAttribute("data-weather") === currentWeather);
      });
    }

    function drawActorShadow(act, jumpY) {
      var shrink = Math.round(jumpY * 0.35);
      var w = Math.max(14, act.shadowW - shrink);
      var sx = Math.round(act.x + (act.w - w) / 2);
      ctx.fillStyle = "rgba(0, 0, 0, 0.2)";
      ctx.fillRect(sx, 194, w, 6);
    }

    function drawIndoorRoom(isNight, para) {
      // 1. 温馨室内墙面与木护墙板
      ctx.fillStyle = isNight ? "#2d223b" : "#fff3e2";
      ctx.fillRect(0, 0, W, 180);
      ctx.fillStyle = isNight ? "#231a30" : "#f3dec3";
      ctx.fillRect(0, 138, W, 42);
      ctx.fillStyle = isNight ? "#46355c" : "#d9b99b";
      ctx.fillRect(0, 136, W, 3);

      // 顶部暖光串灯
      for (var li = 0; li < 12; li++) {
        var lx = 26 + li * 52;
        var ly = 14 + (li % 2) * 4;
        ctx.fillStyle = "#7a5c48";
        ctx.fillRect(lx - 18, 12, 36, 2);
        var glow = (Math.floor(tick / 16) + li) % 2 === 0;
        ctx.fillStyle = glow ? "#ffd166" : "#ff9ebb";
        ctx.fillRect(lx, ly, 5, 5);
      }

      // 2. 左侧复古砖砌壁炉与跳动篝火（x=68..144, y=122..180）
      var fx = 72 + Math.round(para * 0.2);
      ctx.fillStyle = "#8d5548";
      ctx.fillRect(fx, 126, 70, 54);
      ctx.fillStyle = "#5c3830";
      ctx.fillRect(fx - 4, 120, 78, 7);
      ctx.fillStyle = "#221619";
      ctx.fillRect(fx + 12, 140, 46, 40);
      // 跳动火焰像素
      var fFlick = Math.floor(tick / 6) % 3;
      ctx.fillStyle = "#ff5a36";
      ctx.fillRect(fx + 20, 158 - fFlick * 2, 30, 20);
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(fx + 25, 162 - ((fFlick + 1) % 3) * 2, 20, 16);
      ctx.fillStyle = "#fff8cc";
      ctx.fillRect(fx + 31, 168, 8, 10);
      // 壁炉台上的小相框与绿植
      ctx.fillStyle = "#ff6b9d";
      ctx.fillRect(fx + 10, 110, 14, 10);
      ctx.fillStyle = "#6ed47c";
      ctx.fillRect(fx + 50, 110, 10, 10);

      // 3. 中央墙面双人爱心相框（x=292, y=38）
      var px = 292 + Math.round(para * 0.25);
      ctx.fillStyle = "#8a5a44";
      ctx.fillRect(px, 38, 56, 38);
      ctx.fillStyle = "#fff8f0";
      ctx.fillRect(px + 4, 42, 48, 30);
      drawTinyHeart(px + 28, 55, 2, "#ff5c93");

      // 4. 右侧观景窗（透出昼夜天空）与猫爬架
      var wx = 474 + Math.round(para * 0.3);
      ctx.fillStyle = "#7a523e";
      ctx.fillRect(wx, 40, 72, 56);
      ctx.fillStyle = isNight ? "#191336" : "#9fe3ff";
      ctx.fillRect(wx + 5, 45, 62, 46);
      ctx.fillStyle = "#ffe066";
      ctx.fillRect(wx + 46, 52, 12, 12);
      ctx.fillStyle = "#7a523e";
      ctx.fillRect(wx + 34, 45, 4, 46);
      ctx.fillRect(wx + 5, 66, 62, 4);
      // 猫爬架（x=566, y=116）
      ctx.fillStyle = "#d4a373";
      ctx.fillRect(574, 124, 10, 56);
      ctx.fillStyle = "#faedcd";
      ctx.fillRect(558, 118, 40, 8);
      ctx.fillRect(562, 146, 32, 7);

      // 5. 暖色实木地板与大客厅软绒地毯
      ctx.fillStyle = isNight ? "#5e4031" : "#c88d5d";
      ctx.fillRect(0, 180, W, 60);
      ctx.fillStyle = isNight ? "#4d3326" : "#b3794b";
      ctx.fillRect(0, 192, W, 48);
      // 柔和客厅地毯（垫在五口之家脚下）
      ctx.fillStyle = isNight ? "#7a3e65" : "#ffb5cc";
      ctx.fillRect(166, 188, 306, 20);
      ctx.fillStyle = isNight ? "#9e5484" : "#ffe3ec";
      ctx.fillRect(174, 191, 290, 14);
    }

    function toggleRoom(forceState) {
      indoorMode = typeof forceState === "boolean" ? forceState : !indoorMode;
      idleSleepTicks = 0;
      lastManualAt = Date.now();
      var btn = document.getElementById("btn-toggle-room");
      var lbl = document.getElementById("btn-room-label");
      if (btn) btn.classList.toggle("is-active", indoorMode);
      if (lbl) lbl.textContent = indoorMode ? "去户外" : "进屋";
      PixelSound.play("open");
      startScript("familyCheer", true, false);
      setBubbleText(
        indoorMode
          ? "🏡 推门走进温馨暖炉客厅！雪球、肉卷和咪咪在地毯上烤火贴贴啦 ♥"
          : "🌤️ 来到户外阳光草地！呼吸新鲜空气，还能点小房子随时回屋里~"
      );
      return indoorMode;
    }

    function render(now) {
      if (!ctx) return;
      var dt = 1;
      if (typeof now === "number") {
        if (lastFrameTime > 0) {
          dt = Math.min(2.5, Math.max(0.4, (now - lastFrameTime) / 16.667));
        }
        lastFrameTime = now;
      }
      tick += dt;
      var isNight = document.documentElement.getAttribute("data-theme") === "night";
      var para = Math.round(pointerState.parallaxOffset || 0);

      ctx.imageSmoothingEnabled = false;

      if (indoorMode) {
        drawIndoorRoom(isNight, para);
      } else {
        // 1. 天空背景
        ctx.fillStyle = isNight ? "#1b1438" : "#9fe3ff";
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = isNight ? "#2a1f52" : "#c7efff";
        ctx.fillRect(0, 80, W, 100);

        // 2. 太阳 / 月亮 & 星星
        if (isNight || currentWeather === "meteor") {
          stars.forEach(function (st) {
            var alpha = 0.4 + 0.6 * Math.abs(Math.sin(tick * 0.05 + st.phase));
            ctx.fillStyle = "rgba(255, 240, 170, " + alpha.toFixed(2) + ")";
            ctx.fillRect(st.x + Math.round(para * 0.3), st.y, 4, 4);
          });
        }
        if (isNight) {
          ctx.fillStyle = "#ffe066";
          ctx.fillRect(540 + Math.round(para * 0.4), 26, 28, 28);
          ctx.fillStyle = "#1b1438";
          ctx.fillRect(548 + Math.round(para * 0.4), 26, 20, 20);
        } else {
          ctx.fillStyle = "#ffe066";
          ctx.fillRect(536 + Math.round(para * 0.4), 24, 32, 32);
          ctx.fillStyle = "#ffd166";
          ctx.fillRect(540 + Math.round(para * 0.4), 28, 24, 24);
        }

        // 3. 飘动的云朵
        clouds.forEach(function (c, i) {
          c.x += (0.22 + i * 0.06) * dt;
          if (c.x > W + 40) c.x = -c.w - 20;
          drawCloud(Math.round(c.x + para * 0.6), c.y, c.w, isNight);
        });

        // 4. 远景小山丘
        ctx.fillStyle = isNight ? "#2e2459" : currentWeather === "snow" ? "#c2e4dc" : "#9be5aa";
        ctx.fillRect(0, 152, 220, 40);
        ctx.fillRect(40, 136, 130, 16);
        ctx.fillRect(390, 148, 250, 44);
        ctx.fillRect(440, 132, 140, 16);

        // 5. 温馨像素小屋 & 节日限定装饰
        drawHouse(96, 140, isNight);
        var effFest = festivalTheme !== "auto" ? festivalTheme : currentAutoFestivalTheme;
        drawFestivalDecor(effFest, isNight);

        // 6. 前景草地
        ctx.fillStyle = isNight ? "#294d4a" : currentWeather === "snow" ? "#a6e0ca" : "#6ed47c";
        ctx.fillRect(0, 180, W, 60);
        ctx.fillStyle = isNight ? "#1f3c3a" : currentWeather === "snow" ? "#8acbb2" : "#56bd64";
        ctx.fillRect(0, 192, W, 48);

        var flowerSpots = [52, 162, 236, 468, 542, 598];
        flowerSpots.forEach(function (fx, idx) {
          var fy = 198 + (idx % 3) * 8;
          ctx.fillStyle = currentWeather === "snow" ? "#ffffff" : idx % 2 === 0 ? "#ff6b9d" : "#ffd166";
          ctx.fillRect(fx, fy, 6, 6);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(fx + 2, fy + 2, 2, 2);
        });
      }

      // 7. 推进主动剧本、小游戏与角色状态
      advanceScript(dt);
      stepActors(dt);

      var idleBob = Math.floor(tick / 24) % 2 === 0 ? 0 : -2;
      var tickInt = Math.floor(tick);
      var blinkHuman = tickInt % 160 > 152;
      var blinkPet = tickInt % 190 > 183;
      var hrNow = new Date().getHours();
      var isLateSleepTime = isNight || hrNow >= 23 || hrNow < 6;
      if (!activeScript && !minigame.active && !activeTreats.length && !toyBall && isLateSleepTime) {
        idleSleepTicks += dt;
      } else {
        idleSleepTicks = 0;
      }
      var isPetsNapping = idleSleepTicks > 180;

      var drawQueue = [
        { key: "her", grid: HER_SPRITE, pal: HER_PAL, blink: blinkHuman, bobOffset: idleBob },
        { key: "my", grid: MY_SPRITE, pal: MY_PAL, blink: blinkHuman, bobOffset: idleBob },
        {
          key: "ragdoll",
          grid: RAGDOLL_FRAMES[Math.floor(tick / (actors.ragdoll.tailBoost || actors.ragdoll.purrTimer > 0 ? 8 : 22)) % 2],
          pal: RAGDOLL_PAL,
          blink: blinkPet || isPetsNapping,
          bobOffset: 0
        },
        {
          key: "tabby",
          grid: TABBY_FRAMES[Math.floor(tick / (actors.tabby.tailBoost || actors.tabby.purrTimer > 0 ? 8 : 20)) % 2],
          pal: TABBY_PAL,
          blink: blinkPet || isPetsNapping,
          bobOffset: 0
        },
        {
          key: "teddy",
          grid: TEDDY_FRAMES[Math.floor(tick / (actors.teddy.tailBoost || actors.teddy.purrTimer > 0 ? 7 : 18)) % 2],
          pal: TEDDY_PAL,
          blink: blinkPet || isPetsNapping,
          bobOffset: 0
        }
      ];

      drawQueue.forEach(function (item) {
        var act = actors[item.key];
        var jumpY = act.jumpT > 0 ? Math.round(Math.sin(act.jumpT * Math.PI) * act.jumpH) : 0;
        var walkHop = act.hopPhase > 0 ? Math.abs(Math.round(Math.sin(act.hopPhase) * 3)) : 0;
        var nuzzleX = act.nuzzlePhase > 0 ? Math.round(Math.sin(act.nuzzlePhase) * 2) : 0;
        var purrSway = act.purrTimer > 0 ? Math.round(Math.sin(tick * 0.45) * 1.4) : 0;
        drawActorShadow(act, jumpY + walkHop);
        act._drawX = Math.round(act.x) + nuzzleX + purrSway;
        act._drawY = act.baseY + item.bobOffset - jumpY - walkHop;
      });

      drawQueue.forEach(function (item) {
        var act = actors[item.key];
        var isHappyBlink = item.blink || act.purrTimer > 0;
        drawSprite(item.grid, item.pal, act._drawX, act._drawY, act.scale, isHappyBlink, act.facing < 0, item.pal.S);
        drawOutfitOverlay(item.key, act);
      });

      // 8. 两人中间的像素爱心
      var herMid = actors.her.x + actors.her.w / 2;
      var myMid = actors.my.x + actors.my.w / 2;
      var heartX = Math.round((herMid + myMid) / 2);
      var herJump = actors.her.jumpT > 0 ? Math.sin(actors.her.jumpT * Math.PI) * actors.her.jumpH : 0;
      var myJump = actors.my.jumpT > 0 ? Math.sin(actors.my.jumpT * Math.PI) * actors.my.jumpH : 0;
      var heartFloat = Math.round(Math.sin(tick * 0.08) * 5);
      drawTinyHeart(heartX, 126 + heartFloat - Math.round((herJump + myJump) * 0.3), 3, "#ff5c93");

      // 9. 零食、玩具球与节日红包渲染
      activeTreats.forEach(drawTreatSprite);
      for (var rp = redPackets.length - 1; rp >= 0; rp--) {
        var pkt = redPackets[rp];
        if (pkt.y < 184) {
          pkt.y = Math.min(184, pkt.y + pkt.vy * dt);
          pkt.vy += 0.14 * dt;
        } else {
          pkt.life -= dt;
        }
        if (pkt.life <= 0) {
          redPackets.splice(rp, 1);
          continue;
        }
        var px = Math.round(pkt.x);
        var py = Math.round(pkt.y);
        ctx.fillStyle = "#b81d2a";
        ctx.fillRect(px - 7, py - 9, 14, 18);
        ctx.fillStyle = "#e63946";
        ctx.fillRect(px - 6, py - 8, 12, 16);
        ctx.fillStyle = "#ffd166";
        ctx.fillRect(px - 6, py - 2, 12, 2);
        ctx.fillRect(px - 2, py - 3, 4, 4);
      }
      if (toyBall) drawToyBall(toyBall);

      // 10. 接爱心小游戏掉落物与逻辑
      stepMinigame(dt);

      // 11. 头顶迷你互动表情气泡（或深夜小打盹 Zzz）
      ["ragdoll", "her", "teddy", "my", "tabby"].forEach(function (k) {
        var act = actors[k];
        var emoteType = act.emote || (isPetsNapping && k !== "her" && k !== "my" ? "zzz" : null);
        if (!emoteType) return;
        var eFloat = Math.round(Math.sin(tick * 0.22) * 2);
        drawMiniEmote(emoteType, act._drawX + act.w / 2, act._drawY - 10 + eFloat);
      });

      // 12. 天气氛围粒子
      stepWeather(dt, isNight);

      // 13. 舞台像素粒子 & 漂浮加分提示
      for (var p = stageParticles.length - 1; p >= 0; p--) {
        var sp = stageParticles[p];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 0.16 * dt;
        sp.life -= 0.03 * dt;
        if (sp.life <= 0) {
          stageParticles.splice(p, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, sp.life);
        ctx.fillStyle = sp.color;
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y), sp.size, sp.size);
      }
      ctx.globalAlpha = 1;

      for (var ft = floatingTexts.length - 1; ft >= 0; ft--) {
        var fItem = floatingTexts[ft];
        fItem.y -= 0.75 * dt;
        fItem.life -= 0.024 * dt;
        if (fItem.life <= 0) {
          floatingTexts.splice(ft, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, fItem.life);
        ctx.fillStyle = fItem.color;
        ctx.font = "bold 12px sans-serif";
        ctx.fillText(fItem.text, Math.round(fItem.x - 18), Math.round(fItem.y));
      }
      ctx.globalAlpha = 1;

      requestAnimationFrame(render);
    }

    function getCanvasPos(ev) {
      var rect = canvas.getBoundingClientRect();
      return {
        x: ((ev.clientX - rect.left) / Math.max(1, rect.width)) * W,
        y: ((ev.clientY - rect.top) / Math.max(1, rect.height)) * H
      };
    }

    if (canvas) {
      canvas.addEventListener("pointerdown", function (ev) {
        var pos = getCanvasPos(ev);
        pointerState.down = true;
        pointerState.dragMoved = false;
        pointerState.startX = pos.x;
        pointerState.startY = pos.y;
        pointerState.lastX = pos.x;
        pointerState.lastY = pos.y;
        pointerState.rubAccum = 0;
        if (minigame.active) {
          minigame.leaderX = Math.max(58, Math.min(W - 150, pos.x - 44));
        }
      });

      canvas.addEventListener("pointermove", function (ev) {
        var pos = getCanvasPos(ev);
        pointerState.parallaxOffset = ((pos.x / W) - 0.5) * 10;

        if (minigame.active) {
          minigame.leaderX = Math.max(58, Math.min(W - 150, pos.x - 44));
          return;
        }
        if (!pointerState.down) return;

        var stepDist = Math.hypot(pos.x - pointerState.lastX, pos.y - pointerState.lastY);
        var totalDist = Math.hypot(pos.x - pointerState.startX, pos.y - pointerState.startY);
        pointerState.lastX = pos.x;
        pointerState.lastY = pos.y;

        if (totalDist > 14) {
          pointerState.dragMoved = true;
        }
        if (pointerState.dragMoved) {
          pointerState.rubAccum += stepDist;
          if (pointerState.rubAccum >= 10) {
            pointerState.rubAccum = 0;
            if (!performPatRub(pos.x, pos.y)) {
              spawnParticles(pos.x, pos.y, 1, ["#ffe066", "#ff9ebb", "#ffffff"]);
            }
          }
        }
      });

      var endPointer = function (ev) {
        if (!pointerState.down) return;
        var wasDrag = pointerState.dragMoved;
        pointerState.down = false;
        pointerState.dragMoved = false;
        if (!wasDrag) {
          var pos = getCanvasPos(ev);
          triggerManualClick(pos.x, pos.y, ev.clientX, ev.clientY);
        }
      };

      canvas.addEventListener("pointerup", endPointer);
      canvas.addEventListener("pointercancel", function () {
        pointerState.down = false;
        pointerState.dragMoved = false;
      });
      canvas.addEventListener("pointerleave", function () {
        pointerState.parallaxOffset = 0;
        pointerState.down = false;
      });

      window.addEventListener("keydown", function (ev) {
        if (ev.key === "ArrowLeft" || ev.key === "a" || ev.key === "A") keyState.left = true;
        if (ev.key === "ArrowRight" || ev.key === "d" || ev.key === "D") keyState.right = true;
      });
      window.addEventListener("keyup", function (ev) {
        if (ev.key === "ArrowLeft" || ev.key === "a" || ev.key === "A") keyState.left = false;
        if (ev.key === "ArrowRight" || ev.key === "d" || ev.key === "D") keyState.right = false;
      });

      setWeather(currentWeather);
      requestAnimationFrame(render);
    }

    function captureStageDataUrl() {
      if (!canvas) return "";
      var snap = document.createElement("canvas");
      snap.width = W * 2;
      snap.height = H * 2;
      var sctx = snap.getContext("2d");
      if (sctx) {
        sctx.imageSmoothingEnabled = false;
        sctx.drawImage(canvas, 0, 0, snap.width, snap.height);
        if (typeof snap.toDataURL === "function") return snap.toDataURL("image/png");
      }
      return typeof canvas.toDataURL === "function" ? canvas.toDataURL("image/png") : "";
    }

    function cycleDressup() {
      dressupMode = (dressupMode + 1) % DRESSUP_NAMES.length;
      idleSleepTicks = 0;
      lastManualAt = Date.now();
      var label = DRESSUP_NAMES[dressupMode];
      var lblEl = document.getElementById("btn-dressup-label");
      var btnEl = document.getElementById("btn-dressup");
      if (lblEl) lblEl.textContent = dressupMode === 0 ? "装扮" : label;
      if (btnEl) btnEl.classList.toggle("is-active", dressupMode !== 0);
      PixelSound.play("heart");
      startScript("familyCheer", true, false);
      setBubbleText(
        dressupMode === 0
          ? "五口之家换回日常清爽造型啦~"
          : "🎀 叮！李昊淼、胡佳乐和雪球肉卷咪咪一起戴上了「" + label + "」装扮 ♥"
      );
      return label;
    }

    function callPet(key) {
      var a = actors[key];
      if (!a) return;
      idleSleepTicks = 0;
      triggerManualClick(a.x + a.w / 2, a.baseY + a.h / 2);
    }

    return {
      jump: function () {
        startScript("familyCheer", true, false);
        spawnParticles(W / 2, 130, 14);
      },
      celebrateCoupon: function (title) {
        startScript("familyCheer", true, false);
        setBubbleText("🎫 兑换券生效：「" + title + "」五口之家全员见证！♥");
      },
      notifyExternalBubble: function () {
        lastManualAt = Date.now();
      },
      dropTreat: dropTreat,
      throwToy: throwToy,
      toggleMinigame: toggleMinigame,
      setWeather: setWeather,
      setFestivalTheme: function (themeKey) {
        festivalTheme = themeKey || "auto";
      },
      getFestivalTheme: function () {
        return festivalTheme !== "auto" ? festivalTheme : currentAutoFestivalTheme;
      },
      dropRedPacket: dropRedPacket,
      toggleRoom: toggleRoom,
      isIndoor: function () {
        return indoorMode;
      },
      cycleDressup: cycleDressup,
      callPet: callPet,
      gatherAndHug: function () {
        if (minigame.active) return;
        idleSleepTicks = 0;
        lastManualAt = Date.now();
        activeScript = null;
        ["ragdoll", "her", "teddy", "my", "tabby"].forEach(function (k, idx) {
          var a = actors[k];
          a.x = a.homeX;
          a.facing = 1;
          a.emote = "heart";
          a.emoteTimer = 95;
          a.purrTimer = 55;
          a.jumpT = 1;
          a.jumpH = idx % 2 === 0 ? 11 : 9;
        });
        spawnParticles(W / 2, 136, 22, ["#ff5c93", "#ff8fab", "#ffd166", "#ffffff"]);
        addFloatingText(320, 118, "♥ 五口之家大合影！", "#ff5c93");
        setBubbleText(
          "📸 " +
            (CFG.herName || "李昊淼") +
            "、" +
            (CFG.myName || "胡佳乐") +
            " 带着雪球、肉卷、咪咪整整齐齐排排坐贴贴，现在最适合按「拍立得」合影啦 ♥"
        );
      },
      missYouBurst: function (totalCount) {
        idleSleepTicks = 0;
        lastManualAt = Date.now();
        ["her", "my", "teddy", "ragdoll", "tabby"].forEach(function (k) {
          var a = actors[k];
          a.emote = "heart";
          a.emoteTimer = 65;
          a.jumpT = 1;
          a.jumpH = 9;
          a.tailBoost = 40;
        });
        spawnParticles(W / 2, 128, 16, ["#ff5c93", "#ffb3c6", "#ffe066"]);
        addFloatingText(320, 122, "💗 想你 +1（第 " + totalCount + " 次）", "#ff477e");
        setBubbleText(
          "💗 第 " +
            totalCount +
            " 次按下「好想你」！无论隔多远，" +
            (CFG.myName || "胡佳乐") +
            " 和毛孩子们的心跳都永远向着 " +
            (CFG.herName || "李昊淼") +
            "~"
        );
      },
      captureStageDataUrl: captureStageDataUrl,
      _debug: function () {
        return {
          actors: actors,
          sprites: {
            her: { grid: HER_SPRITE, pal: HER_PAL },
            my: { grid: MY_SPRITE, pal: MY_PAL },
            ragdoll0: { grid: RAGDOLL_FRAMES[0], pal: RAGDOLL_PAL },
            ragdoll1: { grid: RAGDOLL_FRAMES[1], pal: RAGDOLL_PAL },
            teddy0: { grid: TEDDY_FRAMES[0], pal: TEDDY_PAL },
            teddy1: { grid: TEDDY_FRAMES[1], pal: TEDDY_PAL },
            tabby0: { grid: TABBY_FRAMES[0], pal: TABBY_PAL },
            tabby1: { grid: TABBY_FRAMES[1], pal: TABBY_PAL }
          },
          stepFrames: function (n) {
            for (var i = 0; i < n; i++) render();
          },
          clickAt: function (cx, cy) {
            triggerManualClick(cx, cy);
          },
          rubActor: function (key) {
            var a = actors[key];
            if (!a) return false;
            pointerState.lastPurrSoundAt = 0;
            return performPatRub(a.x + a.w / 2, a.baseY + a.h / 2);
          },
          dropTreat: dropTreat,
          throwToy: throwToy,
          setWeather: setWeather,
          cycleDressup: cycleDressup,
          callPet: callPet,
          toggleMinigame: toggleMinigame,
          getState: function () {
            return {
              weather: currentWeather,
              dressupMode: dressupMode,
              minigameActive: minigame.active,
              mgScore: minigame.score,
              mgTimeLeft: minigame.timeLeftSec,
              treatsCount: activeTreats.length,
              hasBall: Boolean(toyBall),
              weatherParticles: weatherParticles.length
            };
          }
        };
      }
    };
  })();

  // ============================================================
  // 6. 页面交互与数据渲染控制器
  // ============================================================
  var state = {
    filter: "all",
    charge: 0,
    typewriterTimer: null,
    activeDialogueFullText: ""
  };

  function iconSvgHtml(iconName, size) {
    var allowed = ["heart", "train", "star", "trophy", "cake", "gift"];
    var safeIcon = allowed.indexOf(iconName) >= 0 ? iconName : "heart";
    var s = size || 22;
    return '<svg width="' + s + '" height="' + s + '"><use href="#icon-' + safeIcon + '"></use></svg>';
  }

  function applyBaseText() {
    var her = CFG.herName || "李昊淼";
    var my = CFG.myName || "胡佳乐";
    document.getElementById("hud-her-name").textContent = her;
    document.getElementById("hud-my-name").textContent = my;
    document.getElementById("footer-her-name").textContent = her;
    document.getElementById("footer-my-name").textContent = my;
    document.getElementById("hero-title").textContent = CFG.heroTitle || "爱你老婆大人~";
    document.getElementById("hero-subtitle").textContent = CFG.heroSubtitle || her + " ♥ " + my;
    document.getElementById("start-date-pill").textContent = "SINCE " + (CFG.startDate || "2024-03-04");
  }

  function applyTheme(theme) {
    var t = theme === "night" ? "night" : "day";
    document.documentElement.setAttribute("data-theme", t);
    var iconUse = document.getElementById("theme-icon-use");
    var labelEl = document.getElementById("theme-label");
    if (iconUse) iconUse.setAttribute("href", t === "night" ? "#icon-sun" : "#icon-moon");
    if (labelEl) labelEl.textContent = t === "night" ? "白昼" : "星夜";
  }

  function updateTimersAndQuest() {
    var now = new Date();
    var diff = calcDiffParts(startDateObj, now);

    document.getElementById("days-together").textContent = formatNumberComma(diff.days);
    document.getElementById("hms-together").textContent =
      pad2(diff.hours) + " 时 " + pad2(diff.minutes) + " 分 " + pad2(diff.seconds) + " 秒";
    document.getElementById("stat-ym").textContent = calcYearMonthString(startDateObj, now);
    document.getElementById("stat-hours").textContent = formatNumberComma(diff.totalHours) + " 小时";
    document.getElementById("hud-level").textContent = String(Math.max(1, Math.floor(diff.days / 30) + 1));

    var all = buildAllMilestones(now);
    var nextItem = null;
    var prevDate = startDateObj;

    for (var i = 0; i < all.length; i++) {
      if (all[i].status === "upcoming") {
        nextItem = all[i];
        if (i > 0) prevDate = all[i - 1].dateObj;
        break;
      }
    }

    var todaySpecial = all.find(function (m) {
      return m.status === "today";
    });

    if (todaySpecial) {
      document.getElementById("next-quest-badge").textContent = "TODAY!";
      document.getElementById("next-quest-title").textContent = "今天就是：" + todaySpecial.title;
      document.getElementById("next-quest-date").textContent = todaySpecial.date + " · 纪念日快乐！";
      document.getElementById("next-quest-countdown").textContent = "🎉 达成中！祝老婆大人天天开心";
      document.getElementById("next-quest-percent").textContent = "100%";
      document.getElementById("next-quest-fill").style.width = "100%";
    } else if (nextItem) {
      var qDiff = calcDiffParts(now, nextItem.dateObj);
      var spanTotal = Math.max(1, nextItem.dateObj.getTime() - prevDate.getTime());
      var spanDone = Math.max(0, now.getTime() - prevDate.getTime());
      var pct = Math.min(99.9, Math.max(1, (spanDone / spanTotal) * 100));

      document.getElementById("next-quest-badge").textContent =
        nextItem.dayDelta <= 7 ? "⚡ 只剩 " + nextItem.dayDelta + " 天！" : "还剩 " + nextItem.dayDelta + " 天";
      document.getElementById("next-quest-title").textContent = nextItem.title;
      document.getElementById("next-quest-date").textContent = "目标日期：" + nextItem.date;
      document.getElementById("next-quest-countdown").textContent =
        qDiff.days + " 天 " + pad2(qDiff.hours) + " 时 " + pad2(qDiff.minutes) + " 分 " + pad2(qDiff.seconds) + " 秒";
      document.getElementById("next-quest-percent").textContent = pct.toFixed(1) + "%";
      document.getElementById("next-quest-fill").style.width = pct.toFixed(1) + "%";
    }

    // 下一周年预览
    var nextAnniv = all.find(function (m) {
      return m.id.indexOf("auto-year-") === 0 && m.dayDelta >= 0;
    });
    var previewEl = document.getElementById("next-anniv-preview");
    if (previewEl && nextAnniv) {
      previewEl.textContent =
        nextAnniv.dayDelta === 0
          ? "🎂 今天正是 " + nextAnniv.title + "！"
          : "🎂 下一个周年：" + nextAnniv.title + "（" + nextAnniv.date + "，还有 " + nextAnniv.dayDelta + " 天）";
    }

    // 实时更新顶部时段问候 & 1000天冲刺状态
    var greetingEl = document.getElementById("hero-greeting-pill");
    if (greetingEl) {
      var hr = now.getHours();
      var her = CFG.herName || "李昊淼";
      var timeMsg =
        hr < 6
          ? "🌙 夜深啦，和毛孩子们一起乖乖早点睡哦"
          : hr < 11
            ? "☀️ 早安 " + her + " · 今天也要被爱意包围~"
            : hr < 14
              ? "🌤️ 午安 " + her + " · 记得好好吃饭摸摸肉卷"
              : hr < 19
                ? "☕ 下午茶时光 · 撸撸雪球和咪咪吧"
                : "✨ 晚安小世界 · 今晚的星星也很温柔";
      var isSoon = false;
      if (diff.days >= 1000 && diff.days <= 1010) {
        timeMsg = "🎉 相恋 1000 天里程碑达成（第 " + diff.days + " 天）· 永远热恋 ♥";
        isSoon = true;
      } else if (todaySpecial && todaySpecial.id === "auto-day-1000") {
        timeMsg = "🎉 今天是相恋 1000 天超级纪念日！永远快乐 ♥";
        isSoon = true;
      } else if (nextItem && nextItem.id === "auto-day-1000" && nextItem.dayDelta <= 10) {
        timeMsg = "⏳ 距离相恋 1000 天仅剩 " + nextItem.dayDelta + " 天 · 心动冲刺！";
        isSoon = true;
      }
      greetingEl.textContent = timeMsg;
      greetingEl.classList.toggle("is-anniv-soon", isSoon);
    }

    currentAutoFestivalTheme = refreshAutoFestivalTheme(now);
    if (typeof updateCapsuleCountdowns === "function") updateCapsuleCountdowns(now);
  }

  function renderMilestones() {
    var now = new Date();
    var all = buildAllMilestones(now);
    var container = document.getElementById("milestone-list");
    if (!container) return;

    var filtered = all.filter(function (m) {
      if (state.filter === "special") return m.category === "special" || m.category === "story";
      if (state.filter === "anniversary") return m.category === "anniversary";
      if (state.filter === "upcoming") return m.status === "upcoming" || m.status === "today";
      return true;
    });

    container.innerHTML = "";
    if (filtered.length === 0) {
      var empty = document.createElement("div");
      empty.className = "empty-filter-tip";
      empty.textContent = "这个分类下暂时没有关卡，试试切换其他筛选或添加新回忆吧~";
      container.appendChild(empty);
      return;
    }

    filtered.forEach(function (item) {
      var card = document.createElement("article");
      var cls = ["milestone-card"];
      if (item.category === "special") cls.push("is-special");
      if (item.status === "upcoming") cls.push("is-upcoming");
      if (item.isNext) cls.push("is-next");
      if (item.status === "today") cls.push("is-today");
      card.className = cls.join(" ");
      card.setAttribute("tabindex", "0");
      card.setAttribute("role", "button");

      var dateLabel = item.endDate ? item.date + " ~ " + item.endDate : item.date;
      var badgeClass = "status-locked";
      var badgeText = "LOCKED";
      var deltaText = "还有 " + item.dayDelta + " 天";

      if (item.status === "passed") {
        badgeClass = "status-clear";
        badgeText = "CLEAR!";
        deltaText = item.dayDelta === 0 ? "就是今天" : "已过去 " + Math.abs(item.dayDelta) + " 天";
      } else if (item.status === "today") {
        badgeClass = "status-today";
        badgeText = "TODAY!";
        deltaText = "纪念日快乐 ♥";
      } else if (item.isNext) {
        badgeClass = "status-next";
        badgeText = "NEXT!";
        deltaText = "倒数 " + item.dayDelta + " 天";
      }

      var specialBadge =
        item.category === "special" ? '<span class="special-pill">⭐ 特别回忆</span>' : "";
      var delBtnHtml = item.isCustomLocal
        ? '<button type="button" class="milestone-del-btn" data-del-custom="' +
          escapeHtml(item.id) +
          '" title="删除这条本地暂存回忆">✕ 删除</button>'
        : "";

      card.innerHTML =
        '<div class="milestone-left">' +
        '  <div class="milestone-icon-box">' +
        iconSvgHtml(item.icon, 22) +
        "  </div>" +
        '  <div class="milestone-info">' +
        '    <div class="milestone-top-row">' +
        '      <span class="stage-code">STAGE ' +
        pad2(item.stageNumber) +
        "</span>" +
        '      <span class="milestone-date-text">' +
        escapeHtml(dateLabel) +
        "</span>" +
        specialBadge +
        delBtnHtml +
        "    </div>" +
        '    <h3 class="milestone-card-title">' +
        escapeHtml(item.title) +
        "</h3>" +
        (item.subtitle
          ? '<p class="milestone-card-sub">' + escapeHtml(item.subtitle) + "</p>"
          : "") +
        "  </div>" +
        "</div>" +
        '<div class="milestone-right">' +
        '  <span class="status-badge ' +
        badgeClass +
        '">' +
        badgeText +
        "</span>" +
        '  <span class="delta-label">' +
        escapeHtml(deltaText) +
        "</span>" +
        "</div>";

      var delBtn = card.querySelector("[data-del-custom]");
      if (delBtn) {
        delBtn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          var delId = delBtn.getAttribute("data-del-custom");
          customExtraMilestones = customExtraMilestones.filter(function (c) {
            return String(c.id || "") !== String(delId);
          });
          saveCustomMemories();
          if (typeof CloudSync !== "undefined") CloudSync.push("delMemory", { id: delId });
          PixelSound.play("click");
          renderMilestones();
          updateTimersAndQuest();
        });
      }

      card.addEventListener("click", function () {
        openMilestoneModal(item);
      });
      card.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          openMilestoneModal(item);
        }
      });

      container.appendChild(card);
    });
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // ============================================================
  // 7. 弹窗控制与 RPG 打字机效果
  // ============================================================
  function stopTypewriter() {
    if (state.typewriterTimer) {
      clearInterval(state.typewriterTimer);
      state.typewriterTimer = null;
    }
  }

  function runTypewriter(el, text, cursorEl) {
    stopTypewriter();
    state.activeDialogueFullText = text || "";
    el.textContent = "";
    if (cursorEl) cursorEl.style.visibility = "hidden";
    var idx = 0;
    state.typewriterTimer = setInterval(function () {
      idx += 1;
      el.textContent = state.activeDialogueFullText.slice(0, idx);
      if (idx >= state.activeDialogueFullText.length) {
        stopTypewriter();
        if (cursorEl) cursorEl.style.visibility = "visible";
      }
    }, 22);
  }

  function openModal(id) {
    var modal = document.getElementById(id);
    if (modal) modal.hidden = false;
  }

  function closeModal(id) {
    var modal = document.getElementById(id);
    if (modal) modal.hidden = true;
    if (id === "modal-milestone") stopTypewriter();
  }

  function openMilestoneModal(item) {
    PixelSound.play("open");
    document.getElementById("modal-m-stage").textContent = "STAGE " + pad2(item.stageNumber);
    document.getElementById("modal-m-date").textContent = item.endDate
      ? item.date + " 至 " + item.endDate
      : item.date;

    var statusText = "已通关 · 已过去 " + Math.abs(item.dayDelta) + " 天";
    if (item.status === "today") statusText = "就是今天！纪念日快乐 ♥";
    if (item.status === "upcoming") statusText = "未解锁 · 还剩 " + item.dayDelta + " 天";
    document.getElementById("modal-m-status").textContent = statusText;

    document.getElementById("modal-m-title").textContent = item.title;
    var subEl = document.getElementById("modal-m-subtitle");
    subEl.textContent = item.subtitle || "";
    subEl.hidden = !item.subtitle;

    var quoteEl = document.getElementById("modal-m-quote");
    if (item.quote) {
      quoteEl.textContent = item.quote;
      quoteEl.hidden = false;
    } else {
      quoteEl.hidden = true;
    }

    var photoWrap = document.getElementById("modal-m-photo-wrap");
    var photoImg = document.getElementById("modal-m-photo");
    if (item.photo) {
      photoWrap.hidden = false;
      photoImg.onerror = function () {
        photoWrap.hidden = true;
      };
      photoImg.src = item.photo;
    } else {
      photoWrap.hidden = true;
      photoImg.removeAttribute("src");
    }

    openModal("modal-milestone");
    runTypewriter(
      document.getElementById("modal-m-desc"),
      item.description || "属于李昊淼和胡佳乐的珍贵一页。",
      document.getElementById("modal-m-cursor")
    );
  }

  function openSecretLetter() {
    PixelSound.play("open");
    var letter = CFG.secretLetter || {};
    document.getElementById("letter-title").textContent = letter.title || "致最爱的你：";
    var bodyEl = document.getElementById("letter-body");
    bodyEl.innerHTML = "";
    (letter.paragraphs || []).forEach(function (p) {
      var pEl = document.createElement("p");
      pEl.textContent = p;
      bodyEl.appendChild(pEl);
    });
    document.getElementById("letter-signature").textContent = letter.signature || "永远爱你的胡佳乐 ♥";
    openModal("modal-letter");
  }

  // ============================================================
  // 8. 今日心动盲盒 & 拍立得快照 & 事件绑定
  // ============================================================
  var DEFAULT_COUPONS = [
    {
      tag: "SWEET PASS · 01",
      title: "30 秒超紧公主抱体验券",
      desc: "凭本券可随时召唤胡佳乐，立刻兑现一次用力抱紧＋贴脸贴贴！",
      badge: "随时有效"
    },
    {
      tag: "MILK TEA · 02",
      title: "老婆大人专属奶茶免单券",
      desc: "李昊淼点单任意口味奶茶加满小料，胡佳乐秒速负责买单与配送！",
      badge: "不限甜度"
    }
  ];

  var couponState = { currentIdx: -1, drawCount: 0, flipped: false, redeemed: false };

  function drawNextCoupon() {
    var list = CFG.loveCoupons && CFG.loveCoupons.length ? CFG.loveCoupons : DEFAULT_COUPONS;
    var nextIdx = Math.floor(Math.random() * list.length);
    if (list.length > 1 && nextIdx === couponState.currentIdx) {
      nextIdx = (nextIdx + 1) % list.length;
    }
    couponState.currentIdx = nextIdx;
    couponState.drawCount += 1;
    couponState.redeemed = false;

    var item = list[nextIdx];
    var cardEl = document.getElementById("coupon-card");
    var redeemBtn = document.getElementById("btn-redeem-coupon");
    var saveWalletBtn = document.getElementById("btn-save-wallet");
    var stampEl = document.getElementById("coupon-stamp");
    var countEl = document.getElementById("coupon-counter");

    document.getElementById("coupon-tag").textContent = item.tag || "LOVE PASS";
    document.getElementById("coupon-badge").textContent = item.badge || "专属有效";
    document.getElementById("coupon-title").textContent = item.title || "专属宠爱券";
    document.getElementById("coupon-desc").textContent = item.desc || "";
    if (stampEl) stampEl.hidden = true;
    if (redeemBtn) redeemBtn.hidden = false;
    if (saveWalletBtn) saveWalletBtn.hidden = false;
    if (countEl) countEl.textContent = "已抽 " + couponState.drawCount + " 张";

    if (couponState.flipped && cardEl) {
      cardEl.classList.remove("is-flipped");
      setTimeout(function () {
        cardEl.classList.add("is-flipped");
      }, 90);
    } else if (cardEl) {
      couponState.flipped = true;
      cardEl.classList.add("is-flipped");
    }

    PixelSound.play("flip");
    BondStore.addExp(3, "coupon");
  }

  var POLAROID_THEMES = {
    classic: { bg: "#ffffff", border: "rgba(45, 28, 65, 0.14)", meta: "#8a7c9b", text: "#241b2f", footer: "#ff5d92", tag: "♥ LOVE PIXEL ARCHIVE ♥" },
    sakura: { bg: "#fff1f6", border: "#f59cc0", meta: "#b0557c", text: "#701a3f", footer: "#e84a85", tag: "🌸 SAKURA LOVE ARCHIVE 🌸" },
    night: { bg: "#1c1836", border: "rgba(255, 212, 82, 0.55)", meta: "#c5bbe8", text: "#ffe38e", footer: "#ff9ebb", tag: "✨ STARRY NIGHT ARCHIVE ✨" },
    gold1000: { bg: "#fff8e1", border: "#e6a800", meta: "#9e6a00", text: "#5c3400", footer: "#d97706", tag: "🏆 1000 DAYS ANNIVERSARY 🏆" }
  };
  var currentPolaroidTheme = "classic";

  function applyPolaroidTheme(themeKey) {
    currentPolaroidTheme = POLAROID_THEMES[themeKey] ? themeKey : "classic";
    var sheet = document.getElementById("polaroid-sheet");
    if (sheet) {
      sheet.classList.remove("theme-sakura", "theme-night", "theme-gold1000");
      if (currentPolaroidTheme !== "classic") sheet.classList.add("theme-" + currentPolaroidTheme);
    }
    document.querySelectorAll("[data-polaroid-theme]").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-polaroid-theme") === currentPolaroidTheme);
    });
  }

  function exportPolaroidPng(photoUrl, dateStr, daysStr, captionText) {
    var out = document.createElement("canvas");
    out.width = 1040;
    out.height = 610;
    var octx = out.getContext("2d");
    if (!octx) return;

    var pal = POLAROID_THEMES[currentPolaroidTheme] || POLAROID_THEMES.classic;
    octx.fillStyle = pal.bg;
    octx.fillRect(0, 0, out.width, out.height);
    if (currentPolaroidTheme !== "classic") {
      octx.strokeStyle = pal.border;
      octx.lineWidth = 8;
      octx.strokeRect(10, 10, out.width - 20, out.height - 20);
    }

    var img = new Image();
    img.onload = function () {
      octx.imageSmoothingEnabled = false;
      octx.drawImage(img, 40, 40, 960, 360);
      octx.strokeStyle = pal.border;
      octx.lineWidth = 2;
      octx.strokeRect(40, 40, 960, 360);

      octx.fillStyle = pal.meta;
      octx.font = "bold 20px sans-serif";
      octx.fillText(dateStr, 44, 442);
      octx.textAlign = "right";
      octx.fillText(daysStr, 996, 442);

      octx.textAlign = "center";
      octx.fillStyle = pal.text;
      octx.font = "bold 30px sans-serif";
      octx.fillText(captionText || "李昊淼 ♥ 胡佳乐 · 五口之家纪念照", 520, 520);

      octx.fillStyle = pal.footer;
      octx.font = "bold 18px sans-serif";
      octx.fillText(pal.tag, 520, 572);

      if (typeof out.toDataURL === "function") {
        var link = document.createElement("a");
        link.download = "love-family-" + currentPolaroidTheme + "-" + dateStr + ".png";
        link.href = out.toDataURL("image/png");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    };
    img.src = photoUrl;
  }

  function openPolaroidSnapshot() {
    var flashEl = document.getElementById("camera-flash");
    if (flashEl) {
      flashEl.classList.remove("is-flashing");
      void flashEl.offsetWidth;
      flashEl.classList.add("is-flashing");
    }
    PixelSound.play("camera");

    var dataUrl = PixelStage.captureStageDataUrl();
    var now = new Date();
    var diff = calcDiffParts(startDateObj, now);
    var dateStr = formatDateYMD(now);
    var daysStr = "LOVE DAY " + diff.days;
    var defaultCap = (CFG.herName || "李昊淼") + " ♥ " + (CFG.myName || "胡佳乐") + " 与三只毛孩子的第 " + diff.days + " 天";

    var previewImg = document.getElementById("polaroid-preview-img");
    if (previewImg && dataUrl) previewImg.src = dataUrl;
    document.getElementById("polaroid-date-badge").textContent = dateStr;
    document.getElementById("polaroid-days-badge").textContent = daysStr;
    document.getElementById("inp-polaroid-caption").value = defaultCap;
    document.getElementById("polaroid-caption-preview").textContent = defaultCap;
    applyPolaroidTheme(currentPolaroidTheme);

    openModal("modal-polaroid");
  }

  function buildMemoryPayloadFromForm() {
    var dateVal = document.getElementById("inp-date").value;
    var endDateVal = document.getElementById("inp-end-date").value;
    var titleVal = document.getElementById("inp-title").value.trim();
    var subVal = document.getElementById("inp-subtitle").value.trim();
    var catVal = document.getElementById("inp-category").value;
    var iconVal = document.getElementById("inp-icon").value;
    var quoteVal = document.getElementById("inp-quote").value.trim();
    var descVal = document.getElementById("inp-desc").value.trim();
    var photoVal = document.getElementById("inp-photo").value.trim();

    var obj = {
      id: "memory-" + Date.now(),
      date: dateVal,
      title: titleVal,
      subtitle: subVal,
      category: catVal,
      icon: iconVal,
      quote: quoteVal,
      description: descVal,
      photo: photoVal
    };
    if (endDateVal) obj.endDate = endDateVal;
    return obj;
  }

  // ============================================================
  // 8.5 恋爱决定小轮盘 · 幸福小事清单 · 1000天秘密暗号宝箱
  // ============================================================
  var wheelState = { mode: "food", angle: 0, spinning: false };

  function getWheelPool() {
    var dw = CFG.decisionWheel || {};
    if (Array.isArray(dw[wheelState.mode]) && dw[wheelState.mode].length) return dw[wheelState.mode];
    return ["🍲 热气腾腾小火锅", "💋 立刻给对方一个大大亲亲", "🐾 陪雪球咪咪肉卷玩耍"];
  }

  function spinDecisionWheel() {
    if (wheelState.spinning) return;
    wheelState.spinning = true;
    var pool = getWheelPool();
    var pick = pool[Math.floor(Math.random() * pool.length)];
    wheelState.angle += 720 + Math.floor(Math.random() * 360);

    var disc = document.getElementById("wheel-disc");
    var resBox = document.getElementById("wheel-result");
    if (disc) disc.style.transform = "rotate(" + wheelState.angle + "deg)";
    if (resBox) resBox.textContent = "小轮盘飞速转动中...";
    PixelSound.play("flip");

    setTimeout(function () {
      wheelState.spinning = false;
      if (resBox) resBox.textContent = "✨ 就决定是：" + pick;
      PixelSound.play("levelUp");
      BondStore.addExp(4, "coupon");
    }, 650);
  }

  var BUCKET_KEY = "love_pixel_bucket_v1";
  var bucketDoneMap = {};
  try {
    var savedBucket = window.localStorage ? window.localStorage.getItem(BUCKET_KEY) : null;
    if (savedBucket) bucketDoneMap = JSON.parse(savedBucket) || {};
  } catch (e) {}

  function renderBucketList() {
    var list = CFG.bucketList && CFG.bucketList.length ? CFG.bucketList : [];
    var box = document.getElementById("bucket-list-box");
    if (!box) return;

    var doneCount = 0;
    box.innerHTML = "";
    list.forEach(function (item) {
      var isDone = item.id in bucketDoneMap ? Boolean(bucketDoneMap[item.id]) : Boolean(item.defaultDone);
      if (isDone) doneCount += 1;

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "bucket-item" + (isDone ? " is-done" : "");
      btn.innerHTML =
        '<span class="bucket-check">' +
        (isDone ? "✓" : "") +
        '</span><span class="bucket-text">' +
        escapeHtml(item.text) +
        "</span>";

      btn.addEventListener("click", function () {
        var nextState = !isDone;
        bucketDoneMap[item.id] = nextState;
        try {
          if (window.localStorage) window.localStorage.setItem(BUCKET_KEY, JSON.stringify(bucketDoneMap));
        } catch (e) {}
        if (typeof CloudSync !== "undefined") CloudSync.push("setBucket", { id: item.id, done: nextState });
        if (nextState) {
          PixelSound.play("heart");
          Fireworks.celebrate();
          BondStore.addExp(10, "coupon");
        } else {
          PixelSound.play("click");
        }
        renderBucketList();
      });
      box.appendChild(btn);
    });

    var total = Math.max(1, list.length);
    var pct = Math.round((doneCount / total) * 100);
    var badgeEl = document.getElementById("bucket-progress-badge");
    var fillEl = document.getElementById("bucket-progress-fill");
    if (badgeEl) badgeEl.textContent = "已完成 " + doneCount + " / " + list.length;
    if (fillEl) fillEl.style.width = pct + "%";
  }

  var SECRET_UNLOCKED_KEY = "love_pixel_1000_unlocked_v1";
  var secretState = { pin: "", unlocked: false };
  try {
    if (window.localStorage && window.localStorage.getItem(SECRET_UNLOCKED_KEY) === "1") {
      secretState.unlocked = true;
    }
  } catch (e) {}

  function renderPinDots() {
    var dots = document.querySelectorAll("#pin-dots .pin-dot");
    dots.forEach(function (dot, idx) {
      dot.classList.toggle("is-filled", idx < secretState.pin.length);
    });
  }

  function showSecretUnlockedView() {
    var sec = CFG.thousandDaySecret || {};
    document.getElementById("secret-lock-view").hidden = true;
    document.getElementById("secret-unlocked-view").hidden = false;
    document.getElementById("secret-letter-title").textContent = sec.title || "致最爱的你 · 1000 天密信";
    var bodyEl = document.getElementById("secret-letter-body");
    bodyEl.innerHTML = "";
    (sec.paragraphs || ["爱你老婆大人~"]).forEach(function (p) {
      var pEl = document.createElement("p");
      pEl.textContent = p;
      bodyEl.appendChild(pEl);
    });
    document.getElementById("secret-letter-signature").textContent = sec.signature || "永远爱你的胡佳乐 ♥";
  }

  function openSecretVaultModal() {
    PixelSound.play("open");
    var sec = CFG.thousandDaySecret || {};
    var hintEl = document.getElementById("secret-hint-text");
    if (hintEl && sec.hint) hintEl.textContent = sec.hint;
    if (secretState.unlocked) {
      showSecretUnlockedView();
    } else {
      secretState.pin = "";
      document.getElementById("pin-error").textContent = "";
      document.getElementById("secret-lock-view").hidden = false;
      document.getElementById("secret-unlocked-view").hidden = true;
      renderPinDots();
    }
    openModal("modal-secret-1000");
  }

  function handlePinKey(keyVal) {
    if (secretState.unlocked) return;
    var errEl = document.getElementById("pin-error");
    if (errEl) errEl.textContent = "";

    if (keyVal === "clear") {
      secretState.pin = "";
      PixelSound.play("click");
      renderPinDots();
      return;
    }
    if (keyVal === "del") {
      secretState.pin = secretState.pin.slice(0, -1);
      PixelSound.play("click");
      renderPinDots();
      return;
    }
    if (!/^\d$/.test(keyVal) || secretState.pin.length >= 4) return;

    secretState.pin += keyVal;
    PixelSound.play("click");
    renderPinDots();

    if (secretState.pin.length === 4) {
      var validCodes = (CFG.thousandDaySecret && CFG.thousandDaySecret.passcodes) || ["0304", "0809"];
      if (validCodes.indexOf(secretState.pin) >= 0) {
        secretState.unlocked = true;
        try {
          if (window.localStorage) window.localStorage.setItem(SECRET_UNLOCKED_KEY, "1");
        } catch (e) {}
        PixelSound.play("levelUp");
        Fireworks.celebrate();
        BondStore.addExp(20, "coupon");
        showSecretUnlockedView();
        PixelStage.celebrateCoupon("1000天秘密暗号宝箱解锁");
      } else {
        if (errEl) errEl.textContent = "暗号不太对哦，想想在一起那天或广东初见日~";
        var dotsBox = document.getElementById("pin-dots");
        if (dotsBox) {
          dotsBox.classList.remove("is-shaking");
          void dotsBox.offsetWidth;
          dotsBox.classList.add("is-shaking");
        }
        secretState.pin = "";
        renderPinDots();
      }
    }
  }

  function initEvents() {
    // 主题切换
    document.getElementById("btn-theme").addEventListener("click", function () {
      var current = document.documentElement.getAttribute("data-theme");
      applyTheme(current === "night" ? "day" : "night");
      PixelSound.play("click");
    });

    // 音效开关
    document.getElementById("btn-sound").addEventListener("click", function () {
      var on = PixelSound.toggle();
      document.getElementById("sound-icon-use").setAttribute("href", on ? "#icon-sound-on" : "#icon-sound-off");
      document.getElementById("sound-label").textContent = on ? "音效" : "静音";
    });

    // 八音盒背景音乐开关 & 切歌
    function syncBgmUi() {
      var on = PixelMusic.isPlaying();
      var btn = document.getElementById("btn-bgm");
      var lbl = document.getElementById("bgm-label");
      if (btn) btn.classList.toggle("is-active", on);
      if (lbl) lbl.textContent = on ? "♪ " + PixelMusic.getTrackName() : "八音盒";
    }

    document.getElementById("btn-bgm").addEventListener("click", function () {
      PixelMusic.toggle();
      syncBgmUi();
    });

    var bgmNextBtn = document.getElementById("btn-bgm-next");
    if (bgmNextBtn) {
      bgmNextBtn.addEventListener("click", function () {
        var name = PixelMusic.nextTrack();
        syncBgmUi();
        PixelSound.play("click");
        var bubble = document.getElementById("stage-bubble");
        if (bubble) bubble.textContent = "🎵 八音盒已切换曲目：「" + name + "」" + (PixelMusic.isPlaying() ? "（正在播放）" : "（点左侧八音盒即可播放）");
        PixelStage.notifyExternalBubble();
      });
    }

    // 顶部烟花按钮
    document.getElementById("btn-firework").addEventListener("click", function () {
      PixelSound.play("levelUp");
      Fireworks.celebrate();
      PixelStage.jump();
    });

    // 舞台天气切换胶囊
    document.querySelectorAll(".weather-pill").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var w = btn.getAttribute("data-weather") || "sunny";
        PixelStage.setWeather(w);
        PixelSound.play("click");
      });
    });

    // Dock 互动玩具条：投喂、毛线球、装扮衣橱、接爱心小游戏、拍立得
    document.getElementById("btn-feed-fish").addEventListener("click", function () {
      PixelStage.dropTreat("fish");
    });
    document.getElementById("btn-feed-bone").addEventListener("click", function () {
      PixelStage.dropTreat("bone");
    });
    document.getElementById("btn-feed-cake").addEventListener("click", function () {
      PixelStage.dropTreat("cake");
    });
    var redPacketBtn = document.getElementById("btn-red-packet");
    if (redPacketBtn) {
      redPacketBtn.addEventListener("click", function () {
        PixelStage.dropRedPacket();
      });
    }
    document.getElementById("btn-throw-toy").addEventListener("click", function () {
      PixelStage.throwToy();
    });
    document.getElementById("btn-dressup").addEventListener("click", function () {
      PixelStage.cycleDressup();
    });
    var roomBtn = document.getElementById("btn-toggle-room");
    if (roomBtn) {
      roomBtn.addEventListener("click", function () {
        PixelStage.toggleRoom();
      });
    }
    document.getElementById("btn-minigame").addEventListener("click", function () {
      PixelStage.toggleMinigame();
    });
    document.getElementById("btn-snapshot").addEventListener("click", openPolaroidSnapshot);

    // 宠物档案名片点选召唤
    document.querySelectorAll(".pet-chip").forEach(function (chip) {
      chip.addEventListener("click", function () {
        var key = chip.getAttribute("data-pet");
        document.querySelectorAll(".pet-chip").forEach(function (c) {
          c.classList.remove("is-active");
        });
        chip.classList.add("is-active");
        var profiles = CFG.petsProfile || [];
        var found = profiles.find(function (p) {
          return p.key === key;
        });
        var strip = document.getElementById("pet-bio-strip");
        if (strip && found) {
          strip.textContent = "【" + found.name + " · " + found.badge + "】" + found.bio;
        }
        PixelStage.callPet(key);
      });
    });

    // 恋爱决定小轮盘
    document.querySelectorAll(".wheel-mode-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        PixelSound.play("click");
        document.querySelectorAll(".wheel-mode-btn").forEach(function (b) {
          b.classList.remove("is-active");
        });
        btn.classList.add("is-active");
        wheelState.mode = btn.getAttribute("data-wheel-mode") || "food";
        document.getElementById("wheel-result").textContent = "已切换到「" + btn.textContent + "」模式，快来转一下！";
      });
    });
    document.getElementById("btn-spin-wheel").addEventListener("click", spinDecisionWheel);

    // 1000天秘密暗号宝箱
    document.getElementById("btn-secret-box").addEventListener("click", openSecretVaultModal);
    document.querySelectorAll(".pin-key").forEach(function (kBtn) {
      kBtn.addEventListener("click", function () {
        handlePinKey(kBtn.getAttribute("data-pin-key"));
      });
    });
    document.getElementById("btn-secret-celebrate").addEventListener("click", function () {
      PixelSound.play("levelUp");
      Fireworks.celebrate();
      PixelStage.jump();
    });

    // 拍立得文案编辑与保存
    document.getElementById("inp-polaroid-caption").addEventListener("input", function (ev) {
      document.getElementById("polaroid-caption-preview").textContent = ev.target.value || " ";
    });
    document.getElementById("btn-polaroid-quote").addEventListener("click", function () {
      var pool = (CFG.speechBubbles || []).concat([
        "有李昊淼、胡佳乐、雪球、肉卷和咪咪的家最幸福 ♥",
        "雪球肉卷咪咪今天也很黏人~"
      ]);
      var daysNow = calcDiffParts(startDateObj, new Date()).days;
      var txt = pool[Math.floor(Math.random() * pool.length)].replace(/\{days\}/g, String(daysNow));
      document.getElementById("inp-polaroid-caption").value = txt;
      document.getElementById("polaroid-caption-preview").textContent = txt;
      PixelSound.play("click");
    });
    document.getElementById("btn-save-polaroid").addEventListener("click", function () {
      PixelSound.play("heart");
      exportPolaroidPng(
        document.getElementById("polaroid-preview-img").src,
        document.getElementById("polaroid-date-badge").textContent,
        document.getElementById("polaroid-days-badge").textContent,
        document.getElementById("inp-polaroid-caption").value.trim()
      );
    });
    document.querySelectorAll("[data-polaroid-theme]").forEach(function (tBtn) {
      tBtn.addEventListener("click", function () {
        PixelSound.play("click");
        applyPolaroidTheme(tBtn.getAttribute("data-polaroid-theme"));
      });
    });

    // 心动盲盒 3D 翻牌与兑现盖章
    document.getElementById("coupon-card").addEventListener("click", drawNextCoupon);
    document.getElementById("coupon-card").addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        drawNextCoupon();
      }
    });
    document.getElementById("btn-draw-coupon").addEventListener("click", drawNextCoupon);
    document.getElementById("btn-redeem-coupon").addEventListener("click", function () {
      if (couponState.redeemed) return;
      couponState.redeemed = true;
      var stampEl = document.getElementById("coupon-stamp");
      if (stampEl) stampEl.hidden = false;
      PixelSound.play("levelUp");
      Fireworks.celebrate();
      BondStore.addExp(12, "coupon");
      PixelStage.celebrateCoupon(document.getElementById("coupon-title").textContent);
    });

    // 给老婆充能
    document.getElementById("btn-charge").addEventListener("click", function (ev) {
      state.charge += 20;
      if (state.charge >= 100) {
        state.charge = 100;
        PixelSound.play("levelUp");
        Fireworks.celebrate();
        PixelStage.jump();
        BondStore.addExp(10, "coupon");
        document.getElementById("stage-bubble").textContent =
          "⚡ 老婆大人充能 100%！爱你指数突破天际啦 ♥";
        setTimeout(function () {
          state.charge = 0;
          document.getElementById("charge-fill").style.width = "0%";
          document.getElementById("charge-text").textContent = "LOVE 0%";
        }, 2000);
      } else {
        PixelSound.play("heart");
        Fireworks.burst(ev.clientX, ev.clientY, 12);
      }
      document.getElementById("charge-fill").style.width = state.charge + "%";
      document.getElementById("charge-text").textContent = "LOVE " + state.charge + "%";
    });

    // 打开隐藏情书
    document.getElementById("btn-letter").addEventListener("click", openSecretLetter);
    document.getElementById("btn-accept-love").addEventListener("click", function () {
      PixelSound.play("levelUp");
      Fireworks.celebrate();
      closeModal("modal-letter");
      document.getElementById("stage-bubble").textContent = "♥ 李昊淼已收下来自胡佳乐的满格爱意！";
      PixelStage.notifyExternalBubble();
    });

    // 关卡详情放烟花
    document.getElementById("modal-m-celebrate").addEventListener("click", function () {
      PixelSound.play("levelUp");
      Fireworks.celebrate();
    });

    // 点击对话框跳过打字机直接显示全文
    document.getElementById("modal-m-dialogue").addEventListener("click", function () {
      if (state.typewriterTimer) {
        stopTypewriter();
        document.getElementById("modal-m-desc").textContent = state.activeDialogueFullText;
        document.getElementById("modal-m-cursor").style.visibility = "visible";
      }
    });

    // 筛选按钮
    document.querySelectorAll(".filter-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        PixelSound.play("click");
        document.querySelectorAll(".filter-btn").forEach(function (b) {
          b.classList.remove("is-active");
        });
        btn.classList.add("is-active");
        state.filter = btn.getAttribute("data-filter") || "all";
        renderMilestones();
      });
    });

    // 打开新增回忆弹窗
    document.getElementById("btn-add-memory").addEventListener("click", function () {
      PixelSound.play("open");
      document.getElementById("inp-date").value = formatDateYMD(new Date());
      document.getElementById("code-output-wrap").hidden = true;
      openModal("modal-add");
    });

    // 表单：添加并本地持久化到页面时间轴
    document.getElementById("add-memory-form").addEventListener("submit", function (ev) {
      ev.preventDefault();
      var item = buildMemoryPayloadFromForm();
      customExtraMilestones.push(item);
      saveCustomMemories();
      if (typeof CloudSync !== "undefined") CloudSync.push("addMemory", item);
      PixelSound.play("levelUp");
      Fireworks.celebrate();
      renderMilestones();
      updateTimersAndQuest();
      closeModal("modal-add");
      var bubble = document.getElementById("stage-bubble");
      if (bubble) bubble.textContent = "✨ 新回忆「" + item.title + "」已存入当前浏览器冒险时间轴啦！";
      PixelStage.notifyExternalBubble();
    });

    // 表单：生成并复制 config.js 配置代码
    document.getElementById("btn-gen-code").addEventListener("click", function () {
      var form = document.getElementById("add-memory-form");
      if (!form.reportValidity()) return;
      var item = buildMemoryPayloadFromForm();
      var snippet = JSON.stringify(item, null, 2);
      var codeOut = document.getElementById("generated-code");
      var wrap = document.getElementById("code-output-wrap");
      var statusEl = document.getElementById("copy-status");
      codeOut.value = snippet + ",";
      wrap.hidden = false;
      codeOut.select();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(codeOut.value)
          .then(function () {
            statusEl.textContent = "已复制到剪贴板！";
          })
          .catch(function () {
            statusEl.textContent = "请按 Ctrl+C 复制上方代码";
          });
      } else {
        try {
          document.execCommand("copy");
          statusEl.textContent = "已复制到剪贴板！";
        } catch (e) {
          statusEl.textContent = "请按 Ctrl+C 复制上方代码";
        }
      }
      PixelSound.play("heart");
    });

    // 通用关闭弹窗（按钮、遮罩与 ESC 键）
    document.querySelectorAll("[data-close-modal]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        PixelSound.play("click");
        closeModal(btn.getAttribute("data-close-modal"));
      });
    });

    document.querySelectorAll(".modal-overlay").forEach(function (overlay) {
      overlay.addEventListener("click", function (ev) {
        if (ev.target === overlay) closeModal(overlay.id);
      });
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") {
        [
          "modal-milestone",
          "modal-letter",
          "modal-add",
          "modal-polaroid",
          "modal-secret-1000",
          "modal-capsule",
          "modal-photo-view"
        ].forEach(closeModal);
      }
    });
  }

  // ============================================================
  // 9. 新增：想你连击、全家合影、碎碎念便利贴墙、双人默契大挑战
  // ============================================================
  var NOTES_KEY = "love_pixel_notes_v1";
  var notesList = [];
  try {
    var savedNotesRaw = window.localStorage ? window.localStorage.getItem(NOTES_KEY) : null;
    if (savedNotesRaw) {
      var parsedNotes = JSON.parse(savedNotesRaw);
      if (Array.isArray(parsedNotes)) notesList = parsedNotes;
    }
  } catch (e) {}
  if (!notesList.length) {
    notesList = (Array.isArray(CFG.initialLoveNotes) ? CFG.initialLoveNotes : []).map(function (n) {
      return Object.assign({}, n);
    });
  }

  function saveNotes() {
    try {
      if (window.localStorage) window.localStorage.setItem(NOTES_KEY, JSON.stringify(notesList));
    } catch (e) {}
  }

  function renderNotesWall() {
    var listEl = document.getElementById("notes-wall-list");
    if (!listEl) return;
    listEl.innerHTML = "";
    if (!notesList.length) {
      listEl.innerHTML = '<p class="empty-filter-tip">还没有便利贴呢，快写第一句甜言蜜语贴上去吧~</p>';
      return;
    }
    notesList.forEach(function (note) {
      var card = document.createElement("div");
      card.className = "note-item";
      card.innerHTML =
        '<div class="note-item-head">' +
        '  <span class="note-author-pill">' +
        escapeHtml(note.author || "李昊淼") +
        "</span>" +
        '  <span class="note-mood-pill">' +
        escapeHtml(note.mood || "💕 想你") +
        "</span>" +
        "</div>" +
        '<p class="note-item-text">' +
        escapeHtml(note.text) +
        "</p>" +
        '<div class="note-item-foot">' +
        "  <span>" +
        escapeHtml(note.date || "") +
        "</span>" +
        '  <div class="note-item-actions">' +
        '    <button type="button" class="note-action-btn" data-like-note="' +
        escapeHtml(note.id) +
        '">♥ ' +
        (Number(note.likes) || 0) +
        "</button>" +
        '    <button type="button" class="note-action-btn" data-del-note="' +
        escapeHtml(note.id) +
        '" title="移除这条便签">×</button>' +
        "  </div>" +
        "</div>";

      var likeBtn = card.querySelector("[data-like-note]");
      if (likeBtn) {
        likeBtn.addEventListener("click", function () {
          note.likes = (Number(note.likes) || 0) + 1;
          saveNotes();
          if (typeof CloudSync !== "undefined") CloudSync.push("likeNote", { id: note.id, likes: note.likes });
          PixelSound.play("heart");
          BondStore.addExp(1, "coupon");
          renderNotesWall();
        });
      }
      var delBtn = card.querySelector("[data-del-note]");
      if (delBtn) {
        delBtn.addEventListener("click", function () {
          notesList = notesList.filter(function (x) {
            return x.id !== note.id;
          });
          saveNotes();
          if (typeof CloudSync !== "undefined") CloudSync.push("delNote", { id: note.id });
          PixelSound.play("click");
          renderNotesWall();
        });
      }
      listEl.appendChild(card);
    });
  }

  var quizState = { index: 0, score: 0, answered: false, pickedIdx: -1, finished: false };

  function getQuizItems() {
    if (Array.isArray(CFG.loveQuiz) && CFG.loveQuiz.length) return CFG.loveQuiz;
    return [
      {
        q: "李昊淼 ♥ 胡佳乐 是从哪天开始在一起的？",
        options: ["2024 年 3 月 4 日", "2024 年 5 月 20 日"],
        answerIdx: 0,
        fact: "2024-03-04 正式开启双人冒险~"
      }
    ];
  }

  function renderCoupleQuiz() {
    var bodyEl = document.getElementById("quiz-body");
    var stepEl = document.getElementById("quiz-step-label");
    var scoreEl = document.getElementById("quiz-score-label");
    var fillEl = document.getElementById("quiz-progress-fill");
    if (!bodyEl) return;

    var items = getQuizItems();
    var total = items.length;
    if (quizState.finished) {
      if (stepEl) stepEl.textContent = "挑战完成！";
      if (scoreEl) scoreEl.textContent = "最终 " + quizState.score + " / " + total + " 题";
      if (fillEl) fillEl.style.width = "100%";

      var isPerfect = quizState.score >= total;
      var rankTitle =
        isPerfect
          ? "💯 满分灵魂伴侣 · 官方认证！"
          : quizState.score >= Math.ceil(total * 0.6)
            ? "💖 超高默契搭档！"
            : "🐾 再刷一次更懂彼此哦~";
      bodyEl.innerHTML =
        '<div class="quiz-result-box">' +
        '  <div class="quiz-result-rank">' +
        escapeHtml(rankTitle) +
        "</div>" +
        '  <p class="quiz-feedback">本次共答对 <strong>' +
        quizState.score +
        " / " +
        total +
        "</strong> 题，五口之家已为你们鼓掌欢呼啦~</p>" +
        '  <button type="button" class="pixel-btn btn-pink" id="btn-quiz-restart">🔄 再玩一轮默契测试</button>' +
        "</div>";
      var restartBtn = document.getElementById("btn-quiz-restart");
      if (restartBtn) {
        restartBtn.addEventListener("click", function () {
          quizState = { index: 0, score: 0, answered: false, pickedIdx: -1, finished: false };
          PixelSound.play("click");
          renderCoupleQuiz();
        });
      }
      return;
    }

    var cur = items[quizState.index];
    if (stepEl) stepEl.textContent = "第 " + (quizState.index + 1) + " / " + total + " 题";
    if (scoreEl) scoreEl.textContent = "本轮答对 " + quizState.score + " 题";
    if (fillEl) fillEl.style.width = Math.round(((quizState.index + (quizState.answered ? 1 : 0)) / total) * 100) + "%";

    bodyEl.innerHTML = "";
    var qEl = document.createElement("p");
    qEl.className = "quiz-question";
    qEl.textContent = cur.q;
    bodyEl.appendChild(qEl);

    var optsBox = document.createElement("div");
    optsBox.className = "quiz-options";
    (cur.options || []).forEach(function (optText, idx) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quiz-option-btn";
      if (quizState.answered) {
        btn.disabled = true;
        if (idx === cur.answerIdx) btn.classList.add("is-correct");
        else if (idx === quizState.pickedIdx) btn.classList.add("is-wrong");
      }
      btn.textContent = optText;
      btn.addEventListener("click", function () {
        if (quizState.answered) return;
        quizState.answered = true;
        quizState.pickedIdx = idx;
        if (idx === cur.answerIdx) {
          quizState.score += 1;
          PixelSound.play("heart");
          BondStore.addExp(6, "coupon");
        } else {
          PixelSound.play("click");
        }
        renderCoupleQuiz();
      });
      optsBox.appendChild(btn);
    });
    bodyEl.appendChild(optsBox);

    if (quizState.answered) {
      var fb = document.createElement("div");
      fb.className = "quiz-feedback";
      fb.textContent = (quizState.pickedIdx === cur.answerIdx ? "✔ 答对啦！" : "✖ 差一点点~ ") + (cur.fact || "");
      bodyEl.appendChild(fb);

      var nextBtn = document.createElement("button");
      nextBtn.type = "button";
      nextBtn.className = "pixel-btn btn-gold";
      nextBtn.textContent = quizState.index + 1 >= total ? "🏆 查看默契评分" : "下一题 →";
      nextBtn.addEventListener("click", function () {
        if (quizState.index + 1 >= total) {
          quizState.finished = true;
          BondStore.recordQuizBest(quizState.score);
          if (quizState.score >= total) {
            PixelSound.play("levelUp");
            Fireworks.celebrate();
            BondStore.addExp(15, "coupon");
            PixelStage.celebrateCoupon("双人默契挑战满分认证");
          } else {
            PixelSound.play("heart");
          }
        } else {
          quizState.index += 1;
          quizState.answered = false;
          quizState.pickedIdx = -1;
          PixelSound.play("click");
        }
        renderCoupleQuiz();
      });
      bodyEl.appendChild(nextBtn);
    }
  }

  // ============================================================
  // 10. V6 扩展：跨设备云同步、节日雷达、双人心情、时光胶囊、上上签、胶片相册与备份
  // ============================================================
  var MOODS_KEY = "love_pixel_moods_v1";
  var CAPSULES_KEY = "love_pixel_capsules_v1";
  var FORTUNE_KEY = "love_pixel_fortune_v1";
  var FILM_CUSTOM_KEY = "love_pixel_film_custom_v1";

  var moodState = {
    selectedWho: "her",
    her: { text: "✨ 元气满格", updatedAt: 0 },
    my: { text: "💗 在想李昊淼", updatedAt: 0 }
  };
  try {
    var savedMoods = window.localStorage ? window.localStorage.getItem(MOODS_KEY) : null;
    if (savedMoods) {
      var mp = JSON.parse(savedMoods);
      if (mp && mp.her) moodState.her = mp.her;
      if (mp && mp.my) moodState.my = mp.my;
    }
  } catch (e) {}

  function saveMoods() {
    try {
      if (window.localStorage) {
        window.localStorage.setItem(MOODS_KEY, JSON.stringify({ her: moodState.her, my: moodState.my }));
      }
    } catch (e) {}
  }

  function formatShortTime(ts) {
    if (!ts) return "刚刚初始化";
    var d = new Date(Number(ts));
    if (isNaN(d.getTime())) return "已更新";
    return pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }

  function renderMoodBoard() {
    var herVal = document.getElementById("mood-val-her");
    var myVal = document.getElementById("mood-val-my");
    var herTime = document.getElementById("mood-time-her");
    var myTime = document.getElementById("mood-time-my");
    if (herVal) herVal.textContent = moodState.her.text || "✨ 元气满格";
    if (myVal) myVal.textContent = moodState.my.text || "💗 在想李昊淼";
    if (herTime) herTime.textContent = formatShortTime(moodState.her.updatedAt);
    if (myTime) myTime.textContent = formatShortTime(moodState.my.updatedAt);
    document.querySelectorAll(".mood-who-btn").forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-mood-who") === moodState.selectedWho);
    });
  }

  var capsulesList = [];
  function loadCapsulesFromLocal() {
    var preset = (Array.isArray(CFG.initialTimeCapsules) ? CFG.initialTimeCapsules : []).map(function (c) {
      return Object.assign({}, c, { isPreset: true });
    });
    var localAdded = [];
    try {
      var rawCaps = window.localStorage ? window.localStorage.getItem(CAPSULES_KEY) : null;
      if (rawCaps) {
        var parsedCaps = JSON.parse(rawCaps);
        if (Array.isArray(parsedCaps)) localAdded = parsedCaps;
      }
    } catch (e) {}
    var seen = new Set();
    var merged = [];
    preset.concat(localAdded).forEach(function (item) {
      if (!item || !item.id || seen.has(item.id)) return;
      seen.add(item.id);
      merged.push(item);
    });
    return merged;
  }
  capsulesList = loadCapsulesFromLocal();

  function saveUserCapsules() {
    try {
      if (!window.localStorage) return;
      var userOnly = capsulesList.filter(function (c) {
        return !c.isPreset;
      });
      window.localStorage.setItem(CAPSULES_KEY, JSON.stringify(userOnly));
    } catch (e) {}
  }

  function formatCapsuleLeft(unlockMs, nowMs) {
    var diff = Math.max(0, unlockMs - nowMs);
    if (diff <= 0) return "🔓 已到时间 · 点击拆封";
    var sec = Math.floor(diff / 1000);
    var d = Math.floor(sec / 86400);
    var h = Math.floor((sec % 86400) / 3600);
    var m = Math.floor((sec % 3600) / 60);
    if (d > 0) return "🔒 还剩 " + d + " 天 " + h + " 时";
    return "🔒 还剩 " + h + " 时 " + m + " 分";
  }

  function updateCapsuleCountdowns(now) {
    var cur = now || new Date();
    var nowMs = cur.getTime();
    document.querySelectorAll("[data-capsule-timer]").forEach(function (el) {
      var ms = Number(el.getAttribute("data-capsule-timer")) || 0;
      el.textContent = formatCapsuleLeft(ms, nowMs);
    });
  }

  function renderCapsules() {
    var listEl = document.getElementById("capsule-list");
    if (!listEl) return;
    listEl.innerHTML = "";
    var nowMs = Date.now();
    capsulesList.forEach(function (cap) {
      var unlockDate = new Date(cap.unlockAt);
      var unlockMs = isNaN(unlockDate.getTime()) ? 0 : unlockDate.getTime();
      var unlocked = nowMs >= unlockMs;
      var row = document.createElement("div");
      row.className = "capsule-item" + (unlocked ? " is-unlocked" : "");
      var sub = (cap.author || "胡佳乐") + " · 解锁时间 " + String(cap.unlockAt || "").replace("T", " ").slice(0, 16);
      row.innerHTML =
        '<div class="capsule-meta">' +
        '  <span class="capsule-title">' +
        escapeHtml(cap.title || "时光胶囊") +
        "</span>" +
        '  <span class="capsule-sub">' +
        escapeHtml(sub) +
        "</span>" +
        '  <span class="capsule-sub" data-capsule-timer="' +
        unlockMs +
        '">' +
        escapeHtml(formatCapsuleLeft(unlockMs, nowMs)) +
        "</span>" +
        "</div>" +
        '<div class="note-item-actions">' +
        '  <button type="button" class="pixel-btn ' +
        (unlocked ? "btn-gold" : "") +
        ' capsule-open-btn">' +
        (unlocked ? "💌 拆封阅读" : "🔒 未到期") +
        "</button>" +
        (!cap.isPreset
          ? '<button type="button" class="note-action-btn" data-del-cap="' + escapeHtml(cap.id) + '" title="移除胶囊">×</button>'
          : "") +
        "</div>";

      var openBtn = row.querySelector(".capsule-open-btn");
      if (openBtn) {
        openBtn.addEventListener("click", function () {
          if (Date.now() < unlockMs) {
            PixelSound.play("click");
            var bubble = document.getElementById("stage-bubble");
            if (bubble) bubble.textContent = "🔒 「" + cap.title + "」还处于火漆封印中，" + formatCapsuleLeft(unlockMs, Date.now()) + "才能拆封哦~";
            PixelStage.notifyExternalBubble();
            return;
          }
          PixelSound.play("levelUp");
          Fireworks.celebrate();
          document.getElementById("capsule-modal-tag").textContent = "TIME CAPSULE · 已抵达约定时刻";
          document.getElementById("capsule-modal-title").textContent = cap.title || "时光胶囊信件";
          document.getElementById("capsule-modal-meta").textContent = "寄信人：" + (cap.author || "胡佳乐") + " · 解锁：" + String(cap.unlockAt || "").replace("T", " ");
          var bodyBox = document.getElementById("capsule-modal-body");
          bodyBox.innerHTML = "";
          String(cap.body || "")
            .split(/\n+/)
            .forEach(function (para) {
              var pEl = document.createElement("p");
              pEl.textContent = para;
              bodyBox.appendChild(pEl);
            });
          openModal("modal-capsule");
        });
      }

      var delBtn = row.querySelector("[data-del-cap]");
      if (delBtn) {
        delBtn.addEventListener("click", function () {
          capsulesList = capsulesList.filter(function (c) {
            return c.id !== cap.id;
          });
          saveUserCapsules();
          if (typeof CloudSync !== "undefined") CloudSync.push("delCapsule", { id: cap.id });
          PixelSound.play("click");
          renderCapsules();
        });
      }
      listEl.appendChild(row);
    });
  }

  var activeFestChip = "auto";
  function renderFestivalRadar() {
    var listEl = document.getElementById("festival-radar-list");
    if (!listEl) return;
    var items = getUpcomingFestivals(new Date(), 5);
    listEl.innerHTML = "";
    items.forEach(function (it) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "festival-item" + (activeFestChip === it.theme ? " is-active" : "");
      var deltaStr = it.dayDelta === 0 ? "就是今天!" : "还有 " + it.dayDelta + " 天";
      btn.innerHTML =
        '<div class="festival-item-left">' +
        '  <span class="festival-name">' +
        escapeHtml(it.name) +
        "</span>" +
        '  <span class="festival-date">' +
        escapeHtml(it.date) +
        "</span>" +
        "</div>" +
        '<span class="festival-countdown-pill' +
        (it.dayDelta === 0 ? " is-today" : "") +
        '">' +
        escapeHtml(deltaStr) +
        "</span>";
      btn.addEventListener("click", function () {
        activeFestChip = it.theme;
        PixelStage.setFestivalTheme(it.theme);
        PixelSound.play("click");
        var bubble = document.getElementById("stage-bubble");
        if (bubble) bubble.textContent = "✨ 已切换舞台节日预览：「" + it.name + "」装饰已挂好啦！";
        PixelStage.notifyExternalBubble();
        renderFestivalRadar();
      });
      listEl.appendChild(btn);
    });
  }

  function renderFortuneCard(idx, shouldSave) {
    var pool = Array.isArray(CFG.loveFortunes) && CFG.loveFortunes.length
      ? CFG.loveFortunes
      : [{ level: "上上签", title: "超级甜", poem: "每天都要喜欢老婆大人更多一点！", yi: "贴贴抱抱", ji: "不开心" }];
    var chosen = pool[idx % pool.length];
    document.getElementById("fortune-level").textContent = chosen.level || "上上签";
    document.getElementById("fortune-title").textContent = chosen.title || "每日好运";
    document.getElementById("fortune-poem").textContent = chosen.poem || "";
    document.getElementById("fortune-yi").textContent = "宜：" + (chosen.yi || "想你");
    document.getElementById("fortune-ji").textContent = "忌：" + (chosen.ji || "熬夜");
    document.getElementById("fortune-yiji").hidden = false;
    var todayStr = formatDateYMD(new Date());
    document.getElementById("fortune-date-pill").textContent = todayStr;
    if (shouldSave) {
      try {
        if (window.localStorage) {
          window.localStorage.setItem(FORTUNE_KEY, JSON.stringify({ date: todayStr, idx: idx % pool.length }));
        }
      } catch (e) {}
    }
  }

  function loadTodayFortune() {
    var todayStr = formatDateYMD(new Date());
    try {
      var raw = window.localStorage ? window.localStorage.getItem(FORTUNE_KEY) : null;
      if (raw) {
        var p = JSON.parse(raw);
        if (p && p.date === todayStr && typeof p.idx === "number") {
          renderFortuneCard(p.idx, false);
          return;
        }
      }
    } catch (e) {}
  }

  function buildOfflineFilmSvgDataUrl(theme, title) {
    var palMap = {
      pink: ["#ffd6e8", "#ff8fab"],
      sky: ["#cceeff", "#7dd3fc"],
      cream: ["#fff5e6", "#ffd4a3"],
      amber: ["#ffedc2", "#ffb703"],
      mint: ["#d8f8e8", "#4ecdc4"],
      gold: ["#fff6cc", "#ffd166"]
    };
    var cols = palMap[theme] || palMap.pink;
    var safeTitle = String(title || "LOVE").replace(/[<>&"']/g, "");
    var svg =
      "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 168 102' shape-rendering='crispEdges'>" +
      "<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0%' stop-color='" +
      cols[0] +
      "'/><stop offset='100%' stop-color='" +
      cols[1] +
      "'/></linearGradient></defs>" +
      "<rect width='168' height='102' fill='url(#g)'/>" +
      "<path fill='#ffffff' opacity='0.85' d='M72 28h10v4h4v4h4v-4h4v-4h10v10h-4v8h-6v6h-8v6h-4v-6h-8v-6h-6v-8h-4V28z'/>" +
      "<text x='84' y='82' text-anchor='middle' font-size='12' font-weight='bold' fill='#3b2242'>" +
      safeTitle +
      "</text></svg>";
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  var customFilmPhotos = [];
  try {
    var rawFilm = window.localStorage ? window.localStorage.getItem(FILM_CUSTOM_KEY) : null;
    if (rawFilm) {
      var parsedFilm = JSON.parse(rawFilm);
      if (Array.isArray(parsedFilm)) customFilmPhotos = parsedFilm;
    }
  } catch (e) {}

  function saveCustomFilmPhotos() {
    try {
      if (window.localStorage) window.localStorage.setItem(FILM_CUSTOM_KEY, JSON.stringify(customFilmPhotos));
    } catch (e) {}
  }

  function renderFilmGallery() {
    var trackEl = document.getElementById("film-strip-track");
    if (!trackEl) return;
    trackEl.innerHTML = "";
    var baseFrames = Array.isArray(CFG.filmGallery) ? CFG.filmGallery : [];
    var allFrames = customFilmPhotos.concat(baseFrames);
    allFrames.forEach(function (frame) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "film-frame";
      var imgSrc = frame.photo || buildOfflineFilmSvgDataUrl(frame.theme, frame.title);
      btn.innerHTML =
        '<div class="film-frame-art"><img src="' +
        escapeHtml(imgSrc) +
        '" alt="' +
        escapeHtml(frame.title || "胶片相册") +
        '" /></div>' +
        '<span class="film-frame-date">' +
        escapeHtml(frame.date || "") +
        "</span>" +
        '<span class="film-frame-title">' +
        escapeHtml(frame.title || "甜蜜一帧") +
        "</span>";
      btn.addEventListener("click", function () {
        PixelSound.play("click");
        document.getElementById("photo-view-date").textContent = "35MM · " + (frame.date || "");
        document.getElementById("photo-view-title").textContent = frame.title || "胶片一帧";
        document.getElementById("photo-view-caption").textContent = frame.caption || "";
        var box = document.getElementById("photo-view-frame");
        box.innerHTML = "";
        var imgEl = document.createElement("img");
        imgEl.src = imgSrc;
        imgEl.alt = frame.title || "胶片照片";
        box.appendChild(imgEl);
        openModal("modal-photo-view");
      });
      trackEl.appendChild(btn);
    });
  }

  // 跨设备 Netlify Blobs 云同步客户端（离线 file:// 下自动静默跳过）
  var CloudSync = (function () {
    var isHttp = typeof window !== "undefined" && window.location && /^https?:$/i.test(window.location.protocol);
    var hasFetch = typeof fetch === "function";

    function setPillStatus(text, online) {
      var el = document.getElementById("sync-status-pill");
      if (!el) return;
      el.textContent = text;
      el.classList.toggle("is-online", Boolean(online));
    }

    function applyRemoteState(remote) {
      if (!remote || typeof remote !== "object") return;
      if (typeof remote.missCount === "number") {
        BondStore.setMissCount(remote.missCount);
      }
      if (remote.moods && typeof remote.moods === "object") {
        if (remote.moods.her && Number(remote.moods.her.updatedAt || 0) >= Number(moodState.her.updatedAt || 0)) {
          moodState.her = remote.moods.her;
        }
        if (remote.moods.my && Number(remote.moods.my.updatedAt || 0) >= Number(moodState.my.updatedAt || 0)) {
          moodState.my = remote.moods.my;
        }
        saveMoods();
        renderMoodBoard();
      }
      if (Array.isArray(remote.notes)) {
        var noteMap = new Map();
        notesList.forEach(function (n) { if (n && n.id) noteMap.set(n.id, n); });
        remote.notes.forEach(function (rn) {
          if (!rn || !rn.id) return;
          var ex = noteMap.get(rn.id);
          if (!ex || Number(rn.likes || 0) > Number(ex.likes || 0)) noteMap.set(rn.id, rn);
        });
        notesList = Array.from(noteMap.values()).slice(0, 120);
        saveNotes();
        renderNotesWall();
      }
      if (remote.bucket && typeof remote.bucket === "object") {
        Object.keys(remote.bucket).forEach(function (k) {
          if (!(k in bucketDoneMap)) bucketDoneMap[k] = Boolean(remote.bucket[k]);
        });
        try {
          if (window.localStorage) window.localStorage.setItem(BUCKET_KEY, JSON.stringify(bucketDoneMap));
        } catch (e) {}
        renderBucketList();
      }
      if (Array.isArray(remote.capsules)) {
        var capMap = new Map();
        capsulesList.forEach(function (c) { if (c && c.id) capMap.set(c.id, c); });
        remote.capsules.forEach(function (rc) {
          if (rc && rc.id && !capMap.has(rc.id)) capMap.set(rc.id, Object.assign({}, rc, { isPreset: false }));
        });
        capsulesList = Array.from(capMap.values());
        saveUserCapsules();
        renderCapsules();
      }
      if (Array.isArray(remote.customMemories)) {
        var memMap = new Map();
        customExtraMilestones.forEach(function (m) { if (m && m.id) memMap.set(m.id, m); });
        remote.customMemories.forEach(function (rm) {
          if (rm && rm.id && !memMap.has(rm.id)) memMap.set(rm.id, rm);
        });
        customExtraMilestones = Array.from(memMap.values());
        saveCustomMemories();
        renderMilestones();
        updateTimersAndQuest();
      }
      if (remote.footprintStates && typeof remote.footprintStates === "object") {
        Object.keys(remote.footprintStates).forEach(function (k) {
          footprintStates[k] = remote.footprintStates[k];
        });
        saveFootprintsLocal();
        renderFootprints();
      }
      if (Array.isArray(remote.customFootprints)) {
        var fpMap = new Map();
        customFootprints.forEach(function (f) { if (f && f.id) fpMap.set(f.id, f); });
        remote.customFootprints.forEach(function (rf) {
          if (rf && rf.id) fpMap.set(rf.id, rf);
        });
        customFootprints = Array.from(fpMap.values());
        saveFootprintsLocal();
        renderFootprints();
      }
      if (Array.isArray(remote.couponWallet)) {
        var cwMap = new Map();
        couponWallet.forEach(function (c) { if (c && c.id) cwMap.set(c.id, c); });
        remote.couponWallet.forEach(function (rc) {
          if (!rc || !rc.id) return;
          var ex = cwMap.get(rc.id);
          if (!ex || rc.redeemed) cwMap.set(rc.id, rc);
        });
        couponWallet = Array.from(cwMap.values()).slice(0, 40);
        saveWalletLocal();
        renderCouponWallet();
      }
      if (Array.isArray(remote.voiceNotes)) {
        var vnMap = new Map();
        voiceNotes.forEach(function (v) { if (v && v.id) vnMap.set(v.id, v); });
        remote.voiceNotes.forEach(function (rv) {
          if (rv && rv.id && !vnMap.has(rv.id)) vnMap.set(rv.id, Object.assign({}, rv, { isPreset: false }));
        });
        voiceNotes = Array.from(vnMap.values()).slice(0, 10);
        saveVoicesLocal();
        renderVoiceNotes();
      }
    }

    var syncUrl = (location.hostname === "love-miao-le.netlify.app" || location.hostname === "localhost" || location.hostname === "127.0.0.1")
      ? "/api/love-sync"
      : "https://love-miao-le.netlify.app/api/love-sync";

    function pull() {
      if (!isHttp || !hasFetch) {
        setPillStatus("💾 本地离线存档", false);
        return;
      }
      setPillStatus("☁️ 同步中...", true);
      fetch(syncUrl, { cache: "no-store" })
        .then(function (res) {
          if (!res.ok) throw new Error("HTTP " + res.status);
          return res.json();
        })
        .then(function (json) {
          if (json && json.ok && json.state) {
            applyRemoteState(json.state);
            setPillStatus("☁️ 云端已同步", true);
          }
        })
        .catch(function () {
          setPillStatus("💾 本地暂存", false);
        });
    }

    function push(action, payload) {
      if (!isHttp || !hasFetch) return;
      fetch(syncUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: action, payload: payload })
      })
        .then(function (res) {
          if (!res.ok) throw new Error("HTTP " + res.status);
          return res.json();
        })
        .then(function (json) {
          if (json && json.ok) setPillStatus("☁️ 云端已保存", true);
        })
        .catch(function () {
          setPillStatus("💾 本地暂存", false);
        });
    }

    return { pull: pull, push: push };
  })();

  function exportAllArchiveJson() {
    var backup = {
      version: 7,
      exportedAt: new Date().toISOString(),
      bond: BondStore.getData(),
      bucket: bucketDoneMap,
      notes: notesList,
      moods: { her: moodState.her, my: moodState.my },
      capsules: capsulesList.filter(function (c) { return !c.isPreset; }),
      customMemories: customExtraMilestones,
      footprintStates: footprintStates,
      customFootprints: customFootprints,
      couponWallet: couponWallet,
      voiceNotes: voiceNotes.filter(function (v) { return !v.isPreset; }),
      secretUnlocked: secretState.unlocked
    };
    var blobStr = "data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backup, null, 2));
    var a = document.createElement("a");
    a.download = "love-miao-le-backup-" + formatDateYMD(new Date()) + ".json";
    a.href = blobStr;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function importAllArchiveJson(parsed) {
    if (!parsed || typeof parsed !== "object") return;
    if (parsed.bond && typeof parsed.bond.missCount === "number") BondStore.setMissCount(parsed.bond.missCount);
    if (parsed.bucket && typeof parsed.bucket === "object") {
      bucketDoneMap = parsed.bucket;
      try { if (window.localStorage) window.localStorage.setItem(BUCKET_KEY, JSON.stringify(bucketDoneMap)); } catch (e) {}
      renderBucketList();
    }
    if (Array.isArray(parsed.notes)) {
      notesList = parsed.notes;
      saveNotes();
      renderNotesWall();
    }
    if (parsed.moods && typeof parsed.moods === "object") {
      if (parsed.moods.her) moodState.her = parsed.moods.her;
      if (parsed.moods.my) moodState.my = parsed.moods.my;
      saveMoods();
      renderMoodBoard();
    }
    if (Array.isArray(parsed.capsules)) {
      capsulesList = loadCapsulesFromLocal();
      var ids = new Set(capsulesList.map(function (c) { return c.id; }));
      parsed.capsules.forEach(function (c) {
        if (c && c.id && !ids.has(c.id)) capsulesList.push(Object.assign({}, c, { isPreset: false }));
      });
      saveUserCapsules();
      renderCapsules();
    }
    if (Array.isArray(parsed.customMemories)) {
      customExtraMilestones = parsed.customMemories;
      saveCustomMemories();
      renderMilestones();
      updateTimersAndQuest();
    }
    if (parsed.footprintStates && typeof parsed.footprintStates === "object") {
      footprintStates = parsed.footprintStates;
    }
    if (Array.isArray(parsed.customFootprints)) {
      customFootprints = parsed.customFootprints;
    }
    saveFootprintsLocal();
    renderFootprints();
    if (Array.isArray(parsed.couponWallet)) {
      couponWallet = parsed.couponWallet;
      saveWalletLocal();
      renderCouponWallet();
    }
    if (Array.isArray(parsed.voiceNotes)) {
      voiceNotes = loadVoicesFromLocal();
      var vIds = new Set(voiceNotes.map(function (v) { return v.id; }));
      parsed.voiceNotes.forEach(function (v) {
        if (v && v.id && !vIds.has(v.id)) voiceNotes.unshift(Object.assign({}, v, { isPreset: false }));
      });
      saveVoicesLocal();
      renderVoiceNotes();
    }
    CloudSync.push("importFull", {
      missCount: BondStore.getData().missCount,
      bucket: bucketDoneMap,
      notes: notesList,
      moods: { her: moodState.her, my: moodState.my },
      capsules: capsulesList.filter(function (c) { return !c.isPreset; }),
      customMemories: customExtraMilestones,
      footprintStates: footprintStates,
      customFootprints: customFootprints,
      couponWallet: couponWallet,
      voiceNotes: voiceNotes.filter(function (v) { return !v.isPreset; })
    });
  }

  // ============================================================
  // 11. V7 扩展：双人云端卡包、黑胶语音留声机、恋爱足迹车票墙
  // ============================================================
  var WALLET_KEY = "love_pixel_wallet_v1";
  var VOICE_KEY = "love_pixel_voices_v1";
  var FP_STATE_KEY = "love_pixel_fp_states_v1";
  var FP_CUSTOM_KEY = "love_pixel_fp_custom_v1";

  var couponWallet = [];
  try {
    var rawW = window.localStorage ? window.localStorage.getItem(WALLET_KEY) : null;
    if (rawW) {
      var pw = JSON.parse(rawW);
      if (Array.isArray(pw)) couponWallet = pw;
    }
  } catch (e) {}
  if (!couponWallet.length) {
    couponWallet = [
      {
        id: "cw-init-1000",
        tag: "1000 DAYS · VIP",
        title: "1000 天纪念日任选心愿兑现券",
        desc: "胡佳乐签发给李昊淼的专属特权券：无条件满足一个第 1000 天纪念日愿望！",
        badge: "长期有效",
        from: "胡佳乐",
        to: "李昊淼",
        redeemed: false,
        createdAt: "2026-11-27",
        redeemedAt: ""
      }
    ];
  }

  function saveWalletLocal() {
    try {
      if (window.localStorage) window.localStorage.setItem(WALLET_KEY, JSON.stringify(couponWallet));
    } catch (e) {}
  }

  function renderCouponWallet() {
    var listEl = document.getElementById("coupon-wallet-list");
    if (!listEl) return;
    listEl.innerHTML = "";
    if (!couponWallet.length) {
      listEl.innerHTML = '<p class="empty-filter-tip">卡包还是空的，抽一张盲盒存入或亲手写张新券吧~</p>';
      return;
    }
    couponWallet.forEach(function (cp) {
      var item = document.createElement("div");
      item.className = "wallet-item" + (cp.redeemed ? " is-redeemed" : "");
      var subText = (cp.from || "胡佳乐") + " 签发 · " + (cp.redeemed ? "已于 " + (cp.redeemedAt || "今日") + " 核销 ♥" : cp.desc || cp.badge || "随时可兑现");
      item.innerHTML =
        '<div class="wallet-item-info">' +
        '  <span class="wallet-item-title">' +
        escapeHtml(cp.title) +
        "</span>" +
        '  <span class="wallet-item-sub">' +
        escapeHtml(subText) +
        "</span>" +
        "</div>" +
        '<div class="note-item-actions">' +
        (cp.redeemed
          ? '<span class="note-mood-pill">已兑现 ♥</span>'
          : '<button type="button" class="note-action-btn" data-redeem-wallet="' + escapeHtml(cp.id) + '">♥ 核销</button>') +
        '  <button type="button" class="note-action-btn" data-del-wallet="' +
        escapeHtml(cp.id) +
        '" title="移除此券">×</button>' +
        "</div>";

      var rBtn = item.querySelector("[data-redeem-wallet]");
      if (rBtn) {
        rBtn.addEventListener("click", function () {
          cp.redeemed = true;
          cp.redeemedAt = formatDateYMD(new Date());
          saveWalletLocal();
          CloudSync.push("redeemWalletCoupon", { id: cp.id, redeemedAt: cp.redeemedAt });
          PixelSound.play("levelUp");
          Fireworks.celebrate();
          BondStore.addExp(12, "coupon");
          PixelStage.celebrateCoupon(cp.title);
          renderCouponWallet();
        });
      }
      var dBtn = item.querySelector("[data-del-wallet]");
      if (dBtn) {
        dBtn.addEventListener("click", function () {
          couponWallet = couponWallet.filter(function (x) { return x.id !== cp.id; });
          saveWalletLocal();
          CloudSync.push("delWalletCoupon", { id: cp.id });
          PixelSound.play("click");
          renderCouponWallet();
        });
      }
      listEl.appendChild(item);
    });
  }

  // 黑胶留声机
  var voiceNotes = [];
  function loadVoicesFromLocal() {
    var preset = (Array.isArray(CFG.initialVoiceNotes) ? CFG.initialVoiceNotes : []).map(function (v) {
      return Object.assign({}, v, { isPreset: true });
    });
    var localAdded = [];
    try {
      var rawV = window.localStorage ? window.localStorage.getItem(VOICE_KEY) : null;
      if (rawV) {
        var pv = JSON.parse(rawV);
        if (Array.isArray(pv)) localAdded = pv;
      }
    } catch (e) {}
    var seen = new Set();
    var out = [];
    localAdded.concat(preset).forEach(function (v) {
      if (!v || !v.id || seen.has(v.id)) return;
      seen.add(v.id);
      out.push(v);
    });
    return out;
  }
  voiceNotes = loadVoicesFromLocal();

  function saveVoicesLocal() {
    try {
      if (!window.localStorage) return;
      var customOnly = voiceNotes.filter(function (v) { return !v.isPreset; }).slice(0, 8);
      window.localStorage.setItem(VOICE_KEY, JSON.stringify(customOnly));
    } catch (e) {}
  }

  var vinylState = { activeId: voiceNotes[0] ? voiceNotes[0].id : "", playing: false, timer: null, audioEl: null };

  function stopVinylPlayback() {
    vinylState.playing = false;
    if (vinylState.timer) {
      clearInterval(vinylState.timer);
      vinylState.timer = null;
    }
    if (vinylState.audioEl) {
      try { vinylState.audioEl.pause(); } catch (e) {}
      vinylState.audioEl = null;
    }
    var disc = document.getElementById("vinyl-disc");
    var btn = document.getElementById("btn-vinyl-toggle");
    var tag = document.getElementById("vinyl-status-tag");
    if (disc) disc.classList.remove("is-playing");
    if (btn) btn.textContent = "▶️ 播放当前留声";
    if (tag) tag.textContent = "已暂停 · 点击播放试听";
  }

  function playVinylNote(vn) {
    if (!vn) return;
    stopVinylPlayback();
    vinylState.activeId = vn.id;
    vinylState.playing = true;

    var disc = document.getElementById("vinyl-disc");
    var btn = document.getElementById("btn-vinyl-toggle");
    var tag = document.getElementById("vinyl-status-tag");
    var titleEl = document.getElementById("vinyl-now-title");
    var textEl = document.getElementById("vinyl-now-text");
    if (disc) disc.classList.add("is-playing");
    if (btn) btn.textContent = "⏸️ 停止播放";
    if (tag) tag.textContent = "🎶 正在旋转播放 · " + (vn.author || "胡佳乐") + " (" + (vn.duration || "留声") + ")";
    if (titleEl) titleEl.textContent = vn.title || "语音留声";
    if (textEl) textEl.textContent = "“" + (vn.text || "") + "”";

    var bubble = document.getElementById("stage-bubble");
    if (bubble) bubble.textContent = "🎙️ 留声机正在播放 " + (vn.author || "胡佳乐") + " 的声音：「" + (vn.text || vn.title) + "」";
    PixelStage.notifyExternalBubble();

    if (vn.audioData && vn.audioData.indexOf("data:audio/") === 0 && typeof Audio !== "undefined") {
      try {
        var aud = new Audio(vn.audioData);
        vinylState.audioEl = aud;
        aud.onended = function () { stopVinylPlayback(); };
        aud.onerror = function () { stopVinylPlayback(); };
        aud.play().catch(function () {});
        renderVoiceNotes();
        return;
      } catch (e) {}
    }

    // 合成温暖八音盒伴奏（8 秒自动结束）
    var notesSeq = [523.25, 659.25, 783.99, 880.0, 783.99, 659.25, 698.46, 587.33, 523.25, 659.25, 783.99, 1046.5];
    var step = 0;
    PixelSound.playMusicNote(notesSeq[0], 0.36, 0.024);
    vinylState.timer = setInterval(function () {
      step += 1;
      if (step >= notesSeq.length) {
        stopVinylPlayback();
        return;
      }
      PixelSound.playMusicNote(notesSeq[step % notesSeq.length], 0.36, 0.024);
    }, 420);
    renderVoiceNotes();
  }

  function renderVoiceNotes() {
    var listEl = document.getElementById("voice-notes-list");
    if (!listEl) return;
    listEl.innerHTML = "";
    voiceNotes.forEach(function (vn) {
      var row = document.createElement("div");
      row.className = "voice-item" + (vinylState.activeId === vn.id ? " is-active" : "");
      var hasMic = vn.audioData && vn.audioData.indexOf("data:audio/") === 0;
      row.innerHTML =
        '<div class="voice-item-meta">' +
        '  <span class="voice-item-title">' +
        (hasMic ? "🎙️ " : "💿 ") +
        escapeHtml(vn.title) +
        "</span>" +
        '  <span class="voice-item-sub">' +
        escapeHtml((vn.author || "胡佳乐") + " · " + (vn.date || "") + " · " + (hasMic ? "真人原声" : "八音盒伴奏留声")) +
        "</span>" +
        "</div>" +
        '<div class="note-item-actions">' +
        '  <span class="note-mood-pill">' +
        (vinylState.activeId === vn.id && vinylState.playing ? "播放中 ♪" : "点击播放") +
        "</span>" +
        (!vn.isPreset
          ? '<button type="button" class="note-action-btn" data-del-vn="' + escapeHtml(vn.id) + '" title="删除此唱片">×</button>'
          : "") +
        "</div>";

      row.addEventListener("click", function (ev) {
        if (ev.target && ev.target.getAttribute && ev.target.getAttribute("data-del-vn")) return;
        playVinylNote(vn);
      });

      var dBtn = row.querySelector("[data-del-vn]");
      if (dBtn) {
        dBtn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          if (vinylState.activeId === vn.id) stopVinylPlayback();
          voiceNotes = voiceNotes.filter(function (x) { return x.id !== vn.id; });
          saveVoicesLocal();
          CloudSync.push("delVoiceNote", { id: vn.id });
          PixelSound.play("click");
          renderVoiceNotes();
        });
      }
      listEl.appendChild(row);
    });
  }

  // 恋爱足迹 · 城市点亮车票墙
  var footprintStates = {};
  var customFootprints = [];
  try {
    var rawFps = window.localStorage ? window.localStorage.getItem(FP_STATE_KEY) : null;
    if (rawFps) footprintStates = JSON.parse(rawFps) || {};
    var rawCfp = window.localStorage ? window.localStorage.getItem(FP_CUSTOM_KEY) : null;
    if (rawCfp) {
      var pcf = JSON.parse(rawCfp);
      if (Array.isArray(pcf)) customFootprints = pcf;
    }
  } catch (e) {}

  function saveFootprintsLocal() {
    try {
      if (!window.localStorage) return;
      window.localStorage.setItem(FP_STATE_KEY, JSON.stringify(footprintStates));
      window.localStorage.setItem(FP_CUSTOM_KEY, JSON.stringify(customFootprints));
    } catch (e) {}
  }

  function getMergedFootprints() {
    var base = (Array.isArray(CFG.footprints) ? CFG.footprints : []).map(function (fp) {
      var st = footprintStates[fp.id];
      return Object.assign({}, fp, {
        visited: st && typeof st.visited === "boolean" ? st.visited : Boolean(fp.visited),
        date: st && st.date ? st.date : fp.date,
        isCustom: false
      });
    });
    var extra = customFootprints.map(function (fp) {
      var st = footprintStates[fp.id];
      return Object.assign({}, fp, {
        visited: st && typeof st.visited === "boolean" ? st.visited : Boolean(fp.visited),
        date: st && st.date ? st.date : fp.date,
        isCustom: true
      });
    });
    return base.concat(extra);
  }

  function renderFootprints() {
    var listEl = document.getElementById("footprints-list");
    var badgeEl = document.getElementById("footprints-progress-pill");
    if (!listEl) return;
    var all = getMergedFootprints();
    var litCount = 0;
    listEl.innerHTML = "";

    all.forEach(function (fp) {
      if (fp.visited) litCount += 1;
      var card = document.createElement("div");
      card.className = "footprint-ticket" + (fp.visited ? " is-visited" : "");
      card.innerHTML =
        '<div class="footprint-top">' +
        '  <span class="footprint-city">' +
        (fp.visited ? "🌟 " : "🎫 ") +
        escapeHtml(fp.city) +
        "</span>" +
        '  <span class="footprint-tag">' +
        escapeHtml(fp.tag || "LOVE PASS") +
        "</span>" +
        "</div>" +
        '<p class="footprint-note">' +
        escapeHtml(fp.note || "") +
        "</p>" +
        '<div class="footprint-foot">' +
        "  <span>📅 " +
        escapeHtml(fp.date || "待携手点亮") +
        (fp.food ? " · 🍜 " + escapeHtml(fp.food) : "") +
        "</span>" +
        '  <div class="note-item-actions">' +
        '    <button type="button" class="note-action-btn" data-toggle-fp="' +
        escapeHtml(fp.id) +
        '">' +
        (fp.visited ? "✔ 已点亮" : "✨ 点亮打卡") +
        "</button>" +
        (fp.isCustom
          ? '<button type="button" class="note-action-btn" data-del-fp="' + escapeHtml(fp.id) + '" title="删除目的地">×</button>'
          : "") +
        "  </div>" +
        "</div>";

      var tBtn = card.querySelector("[data-toggle-fp]");
      if (tBtn) {
        tBtn.addEventListener("click", function () {
          var nextVisited = !fp.visited;
          var nextDate = nextVisited && (fp.date === "待携手点亮" || !fp.date) ? formatDateYMD(new Date()) + " 点亮" : fp.date;
          footprintStates[fp.id] = { visited: nextVisited, date: nextDate };
          saveFootprintsLocal();
          CloudSync.push("toggleFootprint", { id: fp.id, visited: nextVisited, date: nextDate });
          if (nextVisited) {
            PixelSound.play("levelUp");
            Fireworks.celebrate();
            BondStore.addExp(10, "coupon");
            var bubble = document.getElementById("stage-bubble");
            if (bubble) bubble.textContent = "🗺️ 恋爱足迹新点亮：「" + fp.city + "」！下一站继续牵手出发 ♥";
            PixelStage.notifyExternalBubble();
          } else {
            PixelSound.play("click");
          }
          renderFootprints();
        });
      }

      var dBtn = card.querySelector("[data-del-fp]");
      if (dBtn) {
        dBtn.addEventListener("click", function () {
          customFootprints = customFootprints.filter(function (x) { return x.id !== fp.id; });
          saveFootprintsLocal();
          CloudSync.push("delFootprint", { id: fp.id });
          PixelSound.play("click");
          renderFootprints();
        });
      }
      listEl.appendChild(card);
    });

    if (badgeEl) badgeEl.textContent = "已点亮 " + litCount + " / " + all.length + " 站";
  }

  function initExtraWidgets() {
    var missBtn = document.getElementById("btn-miss-you");
    if (missBtn) {
      missBtn.addEventListener("click", function (ev) {
        var total = BondStore.addMiss();
        CloudSync.push("miss", { missCount: total });
        PixelStage.missYouBurst(total);
        if (total % 10 === 0 || total === 520 || total === 1000) {
          PixelSound.play("levelUp");
          Fireworks.celebrate();
        } else {
          PixelSound.play("heart");
          Fireworks.burst(ev.clientX || 320, ev.clientY || 220, 14);
        }
      });
    }

    var gatherBtn = document.getElementById("btn-gather-hug");
    if (gatherBtn) {
      gatherBtn.addEventListener("click", function () {
        PixelSound.play("levelUp");
        Fireworks.celebrate();
        PixelStage.gatherAndHug();
      });
    }

    var noteForm = document.getElementById("note-compose-form");
    if (noteForm) {
      noteForm.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var authorEl = document.getElementById("note-author");
        var moodEl = document.getElementById("note-mood");
        var inputEl = document.getElementById("note-text-input");
        var txt = inputEl ? inputEl.value.trim() : "";
        if (!txt) return;
        var newNote = {
          id: "note-" + Date.now(),
          author: authorEl ? authorEl.value : "李昊淼",
          mood: moodEl ? moodEl.value : "💕 超级想你",
          date: formatDateYMD(new Date()),
          text: txt,
          likes: 1
        };
        notesList.unshift(newNote);
        saveNotes();
        CloudSync.push("addNote", newNote);
        if (inputEl) inputEl.value = "";
        PixelSound.play("heart");
        BondStore.addExp(5, "coupon");
        renderNotesWall();
        var bubble = document.getElementById("stage-bubble");
        if (bubble) bubble.textContent = "📌 收到新便签：「" + txt.slice(0, 22) + (txt.length > 22 ? "..." : "") + "」";
        PixelStage.notifyExternalBubble();
      });
    }

    var exportNotesBtn = document.getElementById("btn-export-notes");
    if (exportNotesBtn) {
      exportNotesBtn.addEventListener("click", function () {
        var dump = notesList
          .map(function (n) {
            return "[" + (n.date || "") + "] " + n.author + " (" + n.mood + "): " + n.text + " ♥" + (n.likes || 0);
          })
          .join("\n");
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(dump).catch(function () {});
        }
        exportNotesBtn.textContent = "✔ 已复制";
        PixelSound.play("click");
        setTimeout(function () {
          exportNotesBtn.textContent = "📋 导出";
        }, 1600);
      });
    }

    // 节日预览重置
    var festResetBtn = document.getElementById("btn-festival-reset");
    if (festResetBtn) {
      festResetBtn.addEventListener("click", function () {
        activeFestChip = "auto";
        PixelStage.setFestivalTheme("auto");
        PixelSound.play("click");
        renderFestivalRadar();
      });
    }

    // 云同步与双人状态切换
    var syncBtn = document.getElementById("sync-status-pill");
    if (syncBtn) syncBtn.addEventListener("click", CloudSync.pull);

    document.querySelectorAll(".mood-who-btn").forEach(function (wBtn) {
      wBtn.addEventListener("click", function () {
        moodState.selectedWho = wBtn.getAttribute("data-mood-who") || "her";
        PixelSound.play("click");
        renderMoodBoard();
      });
    });

    document.querySelectorAll(".mood-chip").forEach(function (mBtn) {
      mBtn.addEventListener("click", function () {
        var who = moodState.selectedWho === "my" ? "my" : "her";
        var text = mBtn.getAttribute("data-mood-text") || "💗 超级想你";
        var nowTs = Date.now();
        moodState[who] = { text: text, updatedAt: nowTs };
        saveMoods();
        renderMoodBoard();
        CloudSync.push("setMood", { who: who, text: text, updatedAt: nowTs });
        PixelSound.play("heart");
        BondStore.addExp(3, "coupon");
        var name = who === "my" ? CFG.myName || "胡佳乐" : CFG.herName || "李昊淼";
        var bubble = document.getElementById("stage-bubble");
        if (bubble) bubble.textContent = "☁️ " + name + " 更新了今日心情：「" + text + "」";
        PixelStage.notifyExternalBubble();
      });
    });

    // 时光胶囊折叠表单与封存提交
    var capToggleBtn = document.getElementById("btn-toggle-capsule-form");
    var capForm = document.getElementById("capsule-form");
    if (capToggleBtn && capForm) {
      capToggleBtn.addEventListener("click", function () {
        capForm.hidden = !capForm.hidden;
        PixelSound.play("click");
        var dtInp = document.getElementById("cap-unlock-at");
        if (dtInp && !dtInp.value) {
          var nextWeek = addDaysLocal(new Date(), 7);
          dtInp.value = formatDateYMD(nextWeek) + "T00:00";
        }
      });
      capForm.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var tEl = document.getElementById("cap-title");
        var aEl = document.getElementById("cap-author");
        var uEl = document.getElementById("cap-unlock-at");
        var bEl = document.getElementById("cap-body");
        if (!tEl || !bEl || !uEl || !tEl.value.trim() || !bEl.value.trim()) return;
        var capObj = {
          id: "cap-" + Date.now(),
          title: tEl.value.trim(),
          author: aEl ? aEl.value : "胡佳乐",
          unlockAt: uEl.value,
          body: bEl.value.trim(),
          isPreset: false
        };
        capsulesList.unshift(capObj);
        saveUserCapsules();
        CloudSync.push("addCapsule", capObj);
        tEl.value = "";
        bEl.value = "";
        capForm.hidden = true;
        PixelSound.play("levelUp");
        BondStore.addExp(8, "coupon");
        renderCapsules();
      });
    }

    // 每日恋爱上上签摇签
    var fortuneBtn = document.getElementById("btn-draw-fortune");
    if (fortuneBtn) {
      fortuneBtn.addEventListener("click", function () {
        var stick = document.getElementById("fortune-stick-visual");
        if (stick) {
          stick.classList.remove("is-shaking");
          void stick.offsetWidth;
          stick.classList.add("is-shaking");
        }
        var pool = Array.isArray(CFG.loveFortunes) && CFG.loveFortunes.length ? CFG.loveFortunes : [{}];
        var nextIdx = Math.floor(Math.random() * pool.length);
        renderFortuneCard(nextIdx, true);
        PixelSound.play("heart");
        BondStore.addExp(3, "coupon");
      });
    }

    // 胶片相册本地选图试放
    var filmBtn = document.getElementById("btn-add-film-preview");
    var filmInp = document.getElementById("inp-film-photo");
    if (filmBtn && filmInp) {
      filmBtn.addEventListener("click", function () {
        filmInp.click();
      });
      filmInp.addEventListener("change", function () {
        var file = filmInp.files && filmInp.files[0];
        if (!file || typeof FileReader === "undefined") return;
        var reader = new FileReader();
        reader.onload = function () {
          var dataUrl = String(reader.result || "");
          if (!dataUrl) return;
          customFilmPhotos.unshift({
            id: "local-film-" + Date.now(),
            date: formatDateYMD(new Date()),
            title: file.name.replace(/\.[^.]+$/, "").slice(0, 12) || "专属合照",
            caption: "刚刚放入复古胶片墙的甜蜜瞬间 ♥",
            theme: "pink",
            photo: dataUrl
          });
          customFilmPhotos = customFilmPhotos.slice(0, 6);
          saveCustomFilmPhotos();
          renderFilmGallery();
          PixelSound.play("camera");
        };
        reader.readAsDataURL(file);
        filmInp.value = "";
      });
    }

    // 存档导出 / 导入
    var bExport = document.getElementById("btn-backup-export");
    var bImport = document.getElementById("btn-backup-import");
    var bFile = document.getElementById("inp-backup-file");
    if (bExport) bExport.addEventListener("click", exportAllArchiveJson);
    if (bImport && bFile) {
      bImport.addEventListener("click", function () {
        bFile.click();
      });
      bFile.addEventListener("change", function () {
        var f = bFile.files && bFile.files[0];
        if (!f || typeof FileReader === "undefined") return;
        var r = new FileReader();
        r.onload = function () {
          try {
            var obj = JSON.parse(String(r.result || ""));
            importAllArchiveJson(obj);
            PixelSound.play("levelUp");
            Fireworks.celebrate();
            var bubble = document.getElementById("stage-bubble");
            if (bubble) bubble.textContent = "🎉 存档恢复成功！你们的所有回忆、便签和打卡都回来啦~";
            PixelStage.notifyExternalBubble();
          } catch (e) {}
        };
        r.readAsText(f);
        bFile.value = "";
      });
    }

    // V7：存入云卡包 & 自定义发券
    var saveWalletBtn = document.getElementById("btn-save-wallet");
    if (saveWalletBtn) {
      saveWalletBtn.addEventListener("click", function () {
        var title = document.getElementById("coupon-title").textContent || "专属宠爱券";
        var desc = document.getElementById("coupon-desc").textContent || "";
        var badge = document.getElementById("coupon-badge").textContent || "随时有效";
        var tag = document.getElementById("coupon-tag").textContent || "LOVE PASS";
        var cpObj = {
          id: "cw-" + Date.now(),
          tag: tag,
          title: title,
          desc: desc,
          badge: badge,
          from: "盲盒抽取",
          to: "李昊淼",
          redeemed: Boolean(couponState.redeemed),
          createdAt: formatDateYMD(new Date()),
          redeemedAt: couponState.redeemed ? formatDateYMD(new Date()) : ""
        };
        couponWallet.unshift(cpObj);
        saveWalletLocal();
        CloudSync.push("addWalletCoupon", cpObj);
        PixelSound.play("heart");
        BondStore.addExp(4, "coupon");
        renderCouponWallet();
        saveWalletBtn.hidden = true;
      });
    }

    var cwToggle = document.getElementById("btn-toggle-coupon-form");
    var cwForm = document.getElementById("coupon-create-form");
    if (cwToggle && cwForm) {
      cwToggle.addEventListener("click", function () {
        cwForm.hidden = !cwForm.hidden;
        PixelSound.play("click");
      });
      cwForm.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var tEl = document.getElementById("cw-title");
        var fEl = document.getElementById("cw-from");
        var bEl = document.getElementById("cw-badge");
        var dEl = document.getElementById("cw-desc");
        if (!tEl || !dEl || !tEl.value.trim() || !dEl.value.trim()) return;
        var cpObj = {
          id: "cw-" + Date.now(),
          tag: "CUSTOM PASS",
          title: tEl.value.trim(),
          desc: dEl.value.trim(),
          badge: bEl && bEl.value.trim() ? bEl.value.trim() : "随时有效",
          from: fEl ? fEl.value : "胡佳乐",
          to: fEl && fEl.value === "李昊淼" ? "胡佳乐" : "李昊淼",
          redeemed: false,
          createdAt: formatDateYMD(new Date()),
          redeemedAt: ""
        };
        couponWallet.unshift(cpObj);
        saveWalletLocal();
        CloudSync.push("addWalletCoupon", cpObj);
        tEl.value = "";
        dEl.value = "";
        if (bEl) bEl.value = "";
        cwForm.hidden = true;
        PixelSound.play("levelUp");
        BondStore.addExp(6, "coupon");
        renderCouponWallet();
      });
    }

    // V7：黑胶留声机播放与麦克风真人录音
    var vinylToggleBtn = document.getElementById("btn-vinyl-toggle");
    if (vinylToggleBtn) {
      vinylToggleBtn.addEventListener("click", function () {
        if (vinylState.playing) {
          stopVinylPlayback();
          renderVoiceNotes();
        } else {
          var target = voiceNotes.find(function (v) { return v.id === vinylState.activeId; }) || voiceNotes[0];
          if (target) playVinylNote(target);
        }
      });
    }

    var vnToggle = document.getElementById("btn-toggle-voice-form");
    var vnForm = document.getElementById("voice-record-form");
    var micBtn = document.getElementById("btn-mic-record");
    var micStatus = document.getElementById("mic-status-text");
    var pendingAudioData = "";
    var mediaRecorder = null;
    var audioChunks = [];

    if (vnToggle && vnForm) {
      vnToggle.addEventListener("click", function () {
        vnForm.hidden = !vnForm.hidden;
        PixelSound.play("click");
      });

      if (micBtn) {
        micBtn.addEventListener("click", function () {
          if (mediaRecorder && mediaRecorder.state === "recording") {
            mediaRecorder.stop();
            return;
          }
          if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
            if (micStatus) micStatus.textContent = "当前设备不支持直接录音，提交后将自动配八音盒曲~";
            return;
          }
          navigator.mediaDevices
            .getUserMedia({ audio: true })
            .then(function (stream) {
              audioChunks = [];
              mediaRecorder = new MediaRecorder(stream);
              mediaRecorder.ondataavailable = function (e) {
                if (e.data && e.data.size > 0) audioChunks.push(e.data);
              };
              mediaRecorder.onstop = function () {
                stream.getTracks().forEach(function (t) { t.stop(); });
                var blob = new Blob(audioChunks, { type: mediaRecorder.mimeType || "audio/webm" });
                var reader = new FileReader();
                reader.onload = function () {
                  pendingAudioData = String(reader.result || "");
                  if (micStatus) micStatus.textContent = "✔ 真人语音已录好！点击下方刻录即可保存";
                  micBtn.textContent = "🎙️ 重新录声音";
                };
                reader.readAsDataURL(blob);
              };
              mediaRecorder.start();
              micBtn.textContent = "⏹️ 正在录音... 点击结束";
              if (micStatus) micStatus.textContent = "正在收录你的声音（最长 12 秒）...";
              setTimeout(function () {
                if (mediaRecorder && mediaRecorder.state === "recording") mediaRecorder.stop();
              }, 12000);
            })
            .catch(function () {
              if (micStatus) micStatus.textContent = "未开启麦克风权限，提交后将自动配八音盒伴奏~";
            });
        });
      }

      vnForm.addEventListener("submit", function (ev) {
        ev.preventDefault();
        if (mediaRecorder && mediaRecorder.state === "recording") {
          mediaRecorder.stop();
        }
        var aEl = document.getElementById("vn-author");
        var tEl = document.getElementById("vn-title");
        var txtEl = document.getElementById("vn-text");
        if (!tEl || !txtEl || !tEl.value.trim() || !txtEl.value.trim()) return;
        var vnObj = {
          id: "vn-" + Date.now(),
          author: aEl ? aEl.value : "胡佳乐",
          date: formatDateYMD(new Date()),
          duration: pendingAudioData ? "真人原声" : "08s · 留声",
          title: tEl.value.trim(),
          text: txtEl.value.trim(),
          melodyId: 0,
          audioData: pendingAudioData.slice(0, 180000),
          isPreset: false
        };
        voiceNotes.unshift(vnObj);
        saveVoicesLocal();
        CloudSync.push("addVoiceNote", vnObj);
        pendingAudioData = "";
        tEl.value = "";
        txtEl.value = "";
        if (micBtn) micBtn.textContent = "🎙️ 按下录真人声音 (最长12秒)";
        if (micStatus) micStatus.textContent = "可选：未录音则自动配八音盒曲";
        vnForm.hidden = true;
        PixelSound.play("levelUp");
        BondStore.addExp(8, "coupon");
        playVinylNote(vnObj);
      });
    }

    // V7：恋爱足迹新增目的地
    var fpToggle = document.getElementById("btn-toggle-fp-form");
    var fpForm = document.getElementById("footprint-form");
    if (fpToggle && fpForm) {
      fpToggle.addEventListener("click", function () {
        fpForm.hidden = !fpForm.hidden;
        PixelSound.play("click");
      });
      fpForm.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var cEl = document.getElementById("fp-city");
        var dEl = document.getElementById("fp-date");
        var nEl = document.getElementById("fp-note");
        var fEl = document.getElementById("fp-food");
        if (!cEl || !nEl || !cEl.value.trim() || !nEl.value.trim()) return;
        var fpObj = {
          id: "fp-" + Date.now(),
          city: cEl.value.trim(),
          tag: "NEW TRIP",
          date: dEl && dEl.value.trim() ? dEl.value.trim() : "待携手点亮",
          visited: false,
          note: nEl.value.trim(),
          food: fEl ? fEl.value.trim() : "",
          isCustom: true
        };
        customFootprints.push(fpObj);
        saveFootprintsLocal();
        CloudSync.push("addFootprint", fpObj);
        cEl.value = "";
        if (dEl) dEl.value = "";
        nEl.value = "";
        if (fEl) fEl.value = "";
        fpForm.hidden = true;
        PixelSound.play("heart");
        BondStore.addExp(6, "coupon");
        renderFootprints();
      });
    }

    // V8：Apple 悬浮分区灵动导航栏切换 & 回到舞台悬浮按钮
    var navPills = document.querySelectorAll("[data-sec-tab]");
    var secGroups = document.querySelectorAll("[data-sec-group]");
    navPills.forEach(function (pill) {
      pill.addEventListener("click", function () {
        var tab = pill.getAttribute("data-sec-tab") || "all";
        navPills.forEach(function (p) {
          p.classList.toggle("is-active", p === pill);
        });
        secGroups.forEach(function (sec) {
          var g = sec.getAttribute("data-sec-group");
          sec.hidden = tab !== "all" && g !== tab;
        });
        PixelSound.play("click");
      });
    });

    var backTopBtn = document.getElementById("btn-back-top");
    if (backTopBtn && typeof window !== "undefined") {
      window.addEventListener("scroll", function () {
        var y = window.scrollY || window.pageYOffset || 0;
        backTopBtn.classList.toggle("is-visible", y > 380);
      });
      backTopBtn.addEventListener("click", function () {
        PixelSound.play("click");
        if (window.scrollTo) window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }
  }

  // 注册离线 PWA Service Worker（仅在 https / localhost 环境下启用）
  try {
    if (
      typeof navigator !== "undefined" &&
      "serviceWorker" in navigator &&
      window.location &&
      (window.location.protocol === "https:" ||
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1")
    ) {
      navigator.serviceWorker.register("./sw.js").catch(function () {});
    }
  } catch (e) {}

  // 初始化入口
  applyBaseText();
  applyTheme(CFG.themeDefault || "day");
  BondStore.renderUI();
  renderBucketList();
  renderNotesWall();
  renderCoupleQuiz();
  renderFestivalRadar();
  renderMoodBoard();
  renderCapsules();
  loadTodayFortune();
  renderFilmGallery();
  renderCouponWallet();
  renderVoiceNotes();
  renderFootprints();
  updateTimersAndQuest();
  renderMilestones();
  initEvents();
  initExtraWidgets();
  CloudSync.pull();
  setInterval(updateTimersAndQuest, 1000);
  if (typeof window !== "undefined" && window.setInterval) {
    setInterval(function () {
      if (!document.hidden) CloudSync.pull();
    }, 25000);
  }
})();
