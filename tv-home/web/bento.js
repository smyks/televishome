/**
 * Bento Theme: Ambient Dynamic Celestial Sky & 3-Row Glass Console
 * Adheres strictly to STANDARDS_performance.md:
 * - 60 FPS GPU animations (transform, opacity)
 * - Zero layout reflows or CPU blocking
 * - Automatic Day/Night solar & lunar tracking with human breathing pulsation
 */

(function () {
  var bentoActive = false;
  var mockTimeParam = null;
  var bentoInputsEls = [];
  var activeInputIdx = 0;
  var diffusionEngine = null;
  var koiEngine = null;
  var currentTheme = "gradients";

  function resolveTheme() {
    var qTheme = (location.search.match(/[?&]theme=([a-z0-9_-]+)/i) || [])[1];
    if (qTheme) {
      if (qTheme === "koi" || qTheme === "fish" || qTheme === "koi-pond") return "koi";
      if (qTheme === "gradients" || qTheme === "diffusion" || qTheme === "bento") return "gradients";
    }
    if (window.COUCH_THEME) {
      if (window.COUCH_THEME === "koi" || window.COUCH_THEME === "fish") return "koi";
      return "gradients";
    }
    try {
      var keys = ["tvhome.theme", "couch.tvhome.theme", "mock:tvhome.theme"];
      for (var i = 0; i < keys.length; i++) {
        var raw = localStorage.getItem(keys[i]);
        if (raw) {
          try { raw = JSON.parse(raw); } catch (e) {}
          if (typeof raw === "string") {
            raw = raw.replace(/^["']|["']$/g, "").toLowerCase();
            if (raw === "koi" || raw === "fish") return "koi";
            if (raw === "gradients" || raw === "diffusion" || raw === "bento") return "gradients";
          }
        }
      }
      var sKeys = ["tvhome.settings", "couch.tvhome.settings", "mock:tvhome.settings"];
      for (var j = 0; j < sKeys.length; j++) {
        var sRaw = localStorage.getItem(sKeys[j]);
        if (sRaw) {
          try {
            var parsed = JSON.parse(sRaw);
            var s = (parsed && parsed.s) ? parsed.s : parsed;
            if (s && s.theme) {
              var sth = String(s.theme).toLowerCase();
              if (sth === "koi" || sth === "fish") return "koi";
              if (sth === "gradients" || sth === "diffusion" || sth === "bento") return "gradients";
            }
          } catch (e) {}
        }
      }
    } catch (e) {}
    if (window.COUCH_CONFIG && window.COUCH_CONFIG.home && window.COUCH_CONFIG.home.theme) {
      var cfgTheme = String(window.COUCH_CONFIG.home.theme).toLowerCase();
      if (cfgTheme === "koi" || cfgTheme === "fish") return "koi";
    }
    return "gradients";
  }

  // Check URL params for mock testing: ?time=15:00 or ?phase=sunset or ?hour=15
  var q = location.search;
  var mTime = q.match(/[?&]time=([0-9]{1,2}:[0-9]{2})/);
  var mHour = q.match(/[?&]hour=([0-9]{1,2})/);
  var mPhase = (q.match(/[?&]phase=([a-z]+)/) || [])[1];

  if (mTime) mockTimeParam = mTime[1];
  else if (mHour) mockTimeParam = mHour[1] + ":00";
  else if (mPhase) {
    if (mPhase === "dawn" || mPhase === "morning") mockTimeParam = "07:30";
    else if (mPhase === "day" || mPhase === "noon") mockTimeParam = "12:00";
    else if (mPhase === "sunset" || mPhase === "golden") mockTimeParam = "17:45";
    else if (mPhase === "night") mockTimeParam = "22:30";
  }

  function getDecimalHour() {
    if (mockTimeParam) {
      var parts = mockTimeParam.split(":");
      return parseInt(parts[0], 10) + parseInt(parts[1], 10) / 60;
    }
    var d = new Date();
    return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
  }

  /* --------------------------------------------------------------------------
     Dynamic Celestial Day/Night Arc Engine
     -------------------------------------------------------------------------- */
  function updateCelestialState() {
    if (!bentoActive) return;

    var h = getDecimalHour();
    if (currentTheme === "koi") {
      if (koiEngine) koiEngine.setByHour(h);
    } else {
      var mPal = location.search.match(/[?&](?:palette|preset|variant)=([^&]+)/);
      if (diffusionEngine) {
        if (mPal && window.BentoDiffusion && window.BentoDiffusion.PRESETS[mPal[1].toLowerCase()]) {
          diffusionEngine.setPreset(mPal[1].toLowerCase(), true);
        } else {
          diffusionEngine.setByHour(h, false);
        }
      }
    }
  }

  /* --------------------------------------------------------------------------
     Ambient Stage (Top 2/3 Display)
     -------------------------------------------------------------------------- */
  function rollDigit(slot, newChar) {
    var oldVals = slot.querySelectorAll(".bento-digit-val");
    if (oldVals.length > 1) {
      for (var k = 0; k < oldVals.length - 1; k++) {
        if (oldVals[k].parentNode === slot) slot.removeChild(oldVals[k]);
      }
      oldVals[oldVals.length - 1].className = "bento-digit-val";
      slot.classList.remove("rolling");
    }

    var oldVal = slot.querySelector(".bento-digit-val");
    slot.setAttribute("data-val", newChar);

    if (!oldVal) {
      slot.innerHTML = '<span class="bento-digit-val">' + newChar + '</span>';
      return;
    }

    var nextVal = document.createElement("span");
    nextVal.className = "bento-digit-val bento-digit-next";
    nextVal.textContent = newChar;
    slot.appendChild(nextVal);

    void nextVal.offsetHeight;
    slot.classList.add("rolling");

    var done = false;
    function finish() {
      if (done) return;
      done = true;
      slot.classList.remove("rolling");
      if (oldVal.parentNode === slot) slot.removeChild(oldVal);
      nextVal.classList.remove("bento-digit-next");
    }

    var timer = setTimeout(finish, 650);
    nextVal.addEventListener("transitionend", function onEnd(e) {
      if (e.target === nextVal) {
        clearTimeout(timer);
        nextVal.removeEventListener("transitionend", onEnd);
        finish();
      }
    });
  }

  function updateTimeDigits(elTime, timeStr, amChar) {
    var chars = timeStr.split("");
    var slots = elTime.querySelectorAll(".bento-digit, .bento-colon");
    var ampmEl = elTime.querySelector(".bento-ampm");

    if (slots.length !== chars.length) {
      var html = "";
      for (var i = 0; i < chars.length; i++) {
        var ch = chars[i];
        html += ch === ":" ?
          '<span class="bento-colon">:</span>' :
          '<span class="bento-digit" data-val="' + ch + '"><span class="bento-digit-val">' + ch + '</span></span>';
      }
      if (amChar) {
        html += '<span class="bento-ampm"><span>' + amChar + '</span><span>M</span></span>';
      }
      elTime.innerHTML = html;
      return;
    }

    for (var j = 0; j < slots.length; j++) {
      var slot = slots[j];
      var ch = chars[j];
      if (ch === ":") continue;
      if (slot.getAttribute("data-val") !== ch) rollDigit(slot, ch);
    }

    if (amChar) {
      if (!ampmEl) {
        var span = document.createElement("span");
        span.className = "bento-ampm";
        span.innerHTML = '<span>' + amChar + '</span><span>M</span>';
        elTime.appendChild(span);
      } else {
        var fSpan = ampmEl.firstElementChild;
        if (fSpan && fSpan.textContent !== amChar) fSpan.textContent = amChar;
      }
    } else if (ampmEl && ampmEl.parentNode) {
      ampmEl.parentNode.removeChild(ampmEl);
    }
  }

  function updateAmbientStage() {
    if (!bentoActive) return;

    var d = new Date();
    if (mockTimeParam) {
      var parts = mockTimeParam.split(":");
      d.setHours(parseInt(parts[0], 10), parseInt(parts[1], 10), 0);
    }

    // Time: 08:42 PM with PM shoulder
    var h = d.getHours(), m = d.getMinutes();
    var mm = (m < 10 ? "0" : "") + m;
    var is24h = (typeof window.COUCH_CLOCK24 === "boolean") ? window.COUCH_CLOCK24 :
      (window.COUCH_CONFIG && window.COUCH_CONFIG.home && window.COUCH_CONFIG.home.clock === "24h");
    var timeStr, amChar = "";
    if (is24h) {
      timeStr = (h < 10 ? "0" : "") + h + ":" + mm;
    } else {
      var h12 = h % 12 || 12;
      var hhStr = (h12 < 10 ? "0" : "") + h12;
      timeStr = hhStr + ":" + mm;
      amChar = (h < 12 ? "A" : "P");
    }
    var elTime = document.getElementById("bento-time");
    if (elTime) updateTimeDigits(elTime, timeStr, amChar);

    // Date: WED, NOV 18
    var elDate = document.getElementById("bento-date");
    if (elDate) {
      var loc = (window.I18N && window.I18N.locale) ? window.I18N.locale() : "en-US";
      var dayName = d.toLocaleDateString(loc, { weekday: "short" }).replace(/\./g, "").slice(0, 3).toUpperCase();
      var monName = d.toLocaleDateString(loc, { month: "short" }).replace(/\./g, "").slice(0, 3).toUpperCase();
      var dayNum = d.getDate();
      elDate.textContent = dayName + ", " + monName + " " + dayNum;
    }

    // Weather: City · 21°, Sunny (below clock)
    var elWx = document.getElementById("bento-weather");
    if (elWx) {
      var wxShow = (typeof window.COUCH_WX_SHOW === "boolean") ? window.COUCH_WX_SHOW : true;
      if (!wxShow) {
        elWx.textContent = "";
        return;
      }
      var w = (window.COUCH_DATA && window.COUCH_DATA.weather) || null;
      var cfg = window.COUCH_CONFIG || {};
      var wxCfg = cfg.weather || {};
      var qMatch = location.search.match(/[?&]place=([^&]+)/);
      var placeName = qMatch ? decodeURIComponent(qMatch[1]) :
        (window.COUCH_WX_PLACE || (w && w.place) || wxCfg.place || "");

      var isF = (typeof window.COUCH_WX_F === "boolean") ? window.COUCH_WX_F :
        (cfg.home && cfg.home.wx_unit === "f");
      var tempVal = "";
      var cond = "";
      if (w && w.temp != null) {
        tempVal = isF ? Math.round(w.temp * 9 / 5 + 32) + "°" : Math.round(w.temp) + "°";
        if (w.text) {
          cond = w.text;
        } else if (w.code != null && window.I18N && window.I18N.t) {
          var WMO_KEY = { 0: "wx_clear", 1: "wx_mostly_clear", 2: "wx_partly", 3: "wx_cloudy", 45: "wx_fog", 48: "wx_fog",
            51: "wx_drizzle", 53: "wx_drizzle", 55: "wx_drizzle", 56: "wx_drizzle", 57: "wx_drizzle", 61: "wx_light_rain",
            63: "wx_rain", 65: "wx_heavy_rain", 66: "wx_rain", 67: "wx_rain", 80: "wx_showers", 81: "wx_showers",
            82: "wx_heavy_showers", 95: "wx_storms", 96: "wx_storms", 99: "wx_storms" };
          var k = WMO_KEY[w.code];
          cond = (k && window.I18N.t(k)) || "";
        }
      }
      if (placeName && tempVal && cond) {
        elWx.textContent = placeName + " · " + tempVal + ", " + cond;
      } else if (placeName && tempVal) {
        elWx.textContent = placeName + " · " + tempVal;
      } else if (placeName) {
        elWx.textContent = placeName;
      } else {
        elWx.textContent = tempVal ? (tempVal + (cond ? ", " + cond : "")) : "";
      }
    }
  }

  /* --------------------------------------------------------------------------
     Clock Positioning Engine: Center relative to top controls and shelf/dock
     -------------------------------------------------------------------------- */
  function updateClockPosition() {
    if (!bentoActive || !document.documentElement) return;
    if (document.documentElement.classList && document.documentElement.classList.contains("bento-ambient")) return;
    var shelf = document.getElementById("shelf-section");
    var apps = document.getElementById("apps-section");
    var isOff = (document.documentElement.classList && document.documentElement.classList.contains("kw-off")) ||
                (shelf && (shelf.classList && shelf.classList.contains("empty") || shelf.style && shelf.style.display === "none"));

    if (document.documentElement.classList) {
      if (typeof document.documentElement.classList.toggle === "function") {
        document.documentElement.classList.toggle("shelf-empty", !!isOff);
      } else if (isOff) {
        document.documentElement.classList.add("shelf-empty");
      } else {
        document.documentElement.classList.remove("shelf-empty");
      }
    }

    var topControls = document.getElementById("bento-top-controls");
    if (topControls && topControls.getBoundingClientRect && document.documentElement.style && document.documentElement.style.setProperty) {
      var tRect = topControls.getBoundingClientRect();
      if (tRect && tRect.bottom > 0) {
        document.documentElement.style.setProperty("--bento-clock-top", tRect.bottom + "px");
      }
    }

    var targetEl = (!isOff && shelf && shelf.offsetHeight > 0) ? shelf : apps;
    if (targetEl && targetEl.getBoundingClientRect && document.documentElement.style && document.documentElement.style.setProperty) {
      var rect = targetEl.getBoundingClientRect();
      var bDist = Math.max(0, (window.innerHeight || 1080) - rect.top);
      if (bDist > 0) {
        document.documentElement.style.setProperty("--bento-clock-bottom", bDist + "px");
      }
    }
  }

  var shelfObserver = null;
  var htmlObserver = null;
  function initShelfObserver() {
    var shelf = document.getElementById("shelf-section");
    if (window.MutationObserver && !shelfObserver) {
      if (shelf) {
        shelfObserver = new MutationObserver(function () {
          updateClockPosition();
        });
        shelfObserver.observe(shelf, { attributes: true, attributeFilter: ["class", "style"] });
      }
      htmlObserver = new MutationObserver(function () {
        updateClockPosition();
      });
      htmlObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
      window.addEventListener("resize", updateClockPosition);
    }
  }

  /* --------------------------------------------------------------------------
     Row 2: Input Controls Bento Row
     -------------------------------------------------------------------------- */
  var INPUT_ICONS = {
    hdmi: '<svg viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="12" rx="3"/><path d="M7 14v-4M10 14v-4M14 14v-4M17 14v-4"/></svg>',
    ps5: '<svg viewBox="0 0 24 24" class="solid"><path d="M8.984 2.596v17.547l3.915 1.261V6.688c0-.69.304-1.151.794-.991.636.18.76.814.76 1.505v5.875c2.441 1.193 4.362-.002 4.362-3.152 0-3.237-1.126-4.675-4.438-5.827-1.307-.448-3.728-1.186-5.39-1.502zm4.656 16.241l6.296-2.275c.715-.258.826-.625.246-.818-.586-.192-1.637-.139-2.357.123l-4.205 1.5V14.98l.24-.085s1.201-.42 2.913-.615c1.696-.18 3.785.03 5.437.661 1.848.601 2.04 1.472 1.576 2.072-.465.6-1.622 1.036-1.622 1.036l-8.544 3.107V18.86zM1.807 18.6c-1.9-.545-2.214-1.668-1.352-2.32.801-.586 2.16-1.052 2.16-1.052l5.615-2.013v2.313L4.205 17c-.705.271-.825.632-.239.826.586.195 1.637.15 2.343-.12L8.247 17v2.074c-.12.03-.256.044-.39.073-1.939.331-3.996.196-6.038-.479z"/></svg>',
    settings: '<svg viewBox="0 0 24 24"><path fill-rule="evenodd" clip-rule="evenodd" d="M21.44 15.04a9.92 9.92 0 0 1-2.09 3.62 3.9 3.9 0 0 0-5.26 3.04 9.92 9.92 0 0 1-4.18 0 3.9 3.9 0 0 0-5.26-3.04 9.92 9.92 0 0 1-2.09-3.62 3.9 3.9 0 0 0 0-6.08 9.92 9.92 0 0 1 2.09-3.62 3.9 3.9 0 0 0 5.26-3.04 9.92 9.92 0 0 1 4.18 0 3.9 3.9 0 0 0 5.26 3.04 9.92 9.92 0 0 1 2.09 3.62 3.9 3.9 0 0 0 0 6.08zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><path fill-rule="evenodd" clip-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16zm0 2.5a1 1 0 0 0-1 1V12a1 1 0 0 0 .293.707l3 3a1 1 0 0 0 1.414-1.414L13 11.586V7.5a1 1 0 0 0-1-1z"/></svg>',
    timer: '<svg viewBox="0 0 24 24"><path d="M9 1.5h6v2H9z"/><path d="M11 3.5h2v2h-2z"/><path d="M19.03 5.51l1.42 1.42-1.42 1.42-1.42-1.42 1.42-1.42z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M12 5.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zm0 2.2a6.3 6.3 0 1 1 0 12.6 6.3 6.3 0 0 1 0-12.6zm0 1.8a1 1 0 0 0-1 1v3.5a1 1 0 0 0 .29.71l2.5 2.5a1 1 0 0 0 1.42-1.42L13 13.09V10.5a1 1 0 0 0-1-1z"/></svg>'
  };

  var lastInputsSig = "";
  function renderBentoInputs() {
    var container = document.getElementById("bento-inputs-track");
    if (!container) return;

    var tv = window.TVOS || window.TV;
    var raw = [];
    try {
      if (typeof window.inputList === "function") {
        raw = window.inputList();
      } else if (tv && tv.tvInputs) {
        raw = JSON.parse(tv.tvInputs()) || [];
      } else if (window.MOCK_INPUTS && window.MOCK_INPUTS.length) {
        raw = window.MOCK_INPUTS;
      }
    } catch (e) {
      raw = [];
    }

    var list = [];
    if (Array.isArray(raw)) {
      raw.forEach(function (x) {
        if (!x) return;
        var isHdmi = x.type ? (x.type === "hdmi") : /hdmi/i.test(x.label || x.id || "");
        if (!isHdmi) return;
        var cleanLabel = (x.label || "HDMI").replace(/\binput\b/gi, "").replace(/\s+/g, " ").trim();
        if (!/hdmi/i.test(cleanLabel)) cleanLabel = "HDMI " + cleanLabel;
        var dev = (Array.isArray(x.devices) && x.devices.length > 0 && x.devices[0]) ? x.devices[0].trim() : "";
        var icon = INPUT_ICONS.hdmi;
        if (dev) {
          if (/playstation|ps[45]/i.test(dev)) {
            cleanLabel = /ps4/i.test(dev) ? "PS4" : "PS5";
            icon = INPUT_ICONS.ps5;
          } else {
            cleanLabel = dev;
          }
        }
        var isConn = (x.connected !== undefined) ? !!x.connected : (x.state === "connected" || !!dev);
        list.push({ id: x.id, label: cleanLabel.trim() || "HDMI", act: "input", connected: isConn, icon: icon });
      });
    }

    if (typeof window.resolveInputs === "function") {
      try {
        var configured = window.resolveInputs() || [];
        configured.forEach(function (cfg) {
          var isPs = /playstation|ps[45]/i.test((cfg.name || "") + " " + (cfg.label || "") + " " + (cfg.icon || ""));
          var icon = (cfg.icon && INPUT_ICONS[cfg.icon]) ? INPUT_ICONS[cfg.icon] : (isPs ? INPUT_ICONS.ps5 : INPUT_ICONS.hdmi);
          var existing = list.find(function (it) { return it.id === cfg.id; });
          if (!existing) {
            list.push({ id: cfg.id, label: cfg.name || (isPs ? "PS5" : "HDMI"), act: "input", connected: true, icon: icon });
          } else if (isPs) {
            existing.label = cfg.name || "PS5";
            existing.icon = INPUT_ICONS.ps5;
          }
        });
      } catch (e) {}
    }

    if (!list.length) {
      var canOpen = false;
      try { canOpen = !!(tv && tv.canOpenInputs && tv.canOpenInputs()); } catch (e) {}
      if (canOpen) {
        list.push({ id: "all_inputs", label: "Inputs", act: "open_inputs", connected: true, icon: INPUT_ICONS.hdmi });
      }
    }

    var sig = list.map(function (it) { return it.id + ":" + it.label + ":" + (it.connected ? "1" : "0"); }).join("|");
    if (sig === lastInputsSig && bentoInputsEls.length === list.length) return;
    lastInputsSig = sig;

    container.innerHTML = list.map(function (it, i) {
      var connCls = it.connected ? " connected" : "";
      return '<button class="bento-input-btn' + connCls + '" id="binput-' + i + '" data-act="' + it.act + '" data-id="' + it.id + '" title="' + it.label + '" aria-label="' + it.label + '">' +
        (it.icon || "") + '<span>' + it.label + '</span></button>';
    }).join("");

    bentoInputsEls = Array.prototype.slice.call(container.children);
    activeInputIdx = Math.max(0, Math.min(bentoInputsEls.length - 1, activeInputIdx));

    bentoInputsEls.forEach(function (btn, idx) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        if (window.BentoTheme) window.BentoTheme.activateInput(idx);
      });
      btn.addEventListener("mouseenter", function () {
        if (window.BentoTheme) window.BentoTheme.focusInput(idx);
        if (typeof window.setBentoZone === "function") window.setBentoZone("binputs", idx);
      });
    });
  }

  /* --------------------------------------------------------------------------
     Top Right Action Buttons: Settings
     -------------------------------------------------------------------------- */
  var bentoActionEls = [];
  var activeActionIdx = 0;

  function renderBentoTopActions() {
    var container = document.getElementById("bento-top-actions");
    if (!container) return;

    var list = [
      { id: "settings", label: "Settings", icon: INPUT_ICONS.settings, act: "settings" }
    ];

    container.innerHTML = list.map(function (it) {
      return '<button class="bento-action-btn" id="baction-' + it.id + '" data-act="' + it.act + '" data-id="' + it.id + '" title="' + it.label + '" aria-label="' + it.label + '">' +
        it.icon + '</button>';
    }).join("");

    bentoActionEls = Array.prototype.slice.call(container.children);

    bentoActionEls.forEach(function (btn, idx) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        activateAction(idx);
      });
      btn.addEventListener("mouseenter", function () {
        focusAction(idx);
        if (typeof window.setBentoZone === "function") window.setBentoZone("bactions", idx);
      });
    });
  }

  function focusAction(i) {
    activeActionIdx = Math.max(0, Math.min(bentoActionEls.length - 1, i));
    bentoActionEls.forEach(function (el, idx) {
      el.classList.toggle("focus", idx === activeActionIdx);
    });
  }

  function clearActionFocus() {
    bentoActionEls.forEach(function (el) { el.classList.remove("focus"); });
  }

  function activateAction(i) {
    var el = bentoActionEls[i];
    if (!el) return;
    var act = el.getAttribute("data-act");
    if (act === "settings") {
      var pop = document.getElementById("gear-pop");
      if (pop && pop.classList.contains("on")) {
        if (typeof window.closeGear === "function") window.closeGear();
        return;
      }
      if (typeof window.openGear === "function") window.openGear();
      else if (typeof window.openSettings === "function") window.openSettings();
    }
  }

  /* --------------------------------------------------------------------------
     Initialization & Lifecycle
     -------------------------------------------------------------------------- */
  function switchTheme(themeName) {
    var canvas = document.getElementById("bento-diffusion-canvas");
    if (!canvas) return;
    currentTheme = (themeName === "koi" || themeName === "fish") ? "koi" : "gradients";
    try {
      localStorage.setItem("tvhome.theme", JSON.stringify(currentTheme));
      localStorage.setItem("couch.tvhome.theme", JSON.stringify(currentTheme));
      localStorage.setItem("mock:tvhome.theme", JSON.stringify(currentTheme));
    } catch (e) {}
    window.COUCH_THEME = currentTheme;

    var deferStart = function (fn) {
      if (typeof window.requestIdleCallback === "function") {
        window.requestIdleCallback(fn);
      } else if (typeof setTimeout === "function") {
        setTimeout(fn, 120);
      } else {
        fn();
      }
    };

    if (currentTheme === "koi") {
      if (diffusionEngine) diffusionEngine.stop();
      if (!koiEngine && window.BentoKoi) {
        koiEngine = BentoKoi.create(canvas, { targetTileSize: 13, gap: 1.6, radius: 2.8, fps: 30 });
      }
      if (koiEngine) {
        koiEngine.setByHour(getDecimalHour());
        if (koiEngine.render) koiEngine.render(typeof performance !== "undefined" ? performance.now() : Date.now());
        deferStart(function () {
          if (koiEngine && currentTheme === "koi") koiEngine.start();
        });
      }
    } else {
      if (koiEngine) koiEngine.stop();
      if (!diffusionEngine && window.BentoDiffusion) {
        diffusionEngine = BentoDiffusion.create(canvas, { preset: "night", fps: 12, tileBlur: 0 });
      }
      if (diffusionEngine) {
        updateCelestialState();
        if (diffusionEngine.render) diffusionEngine.render(typeof performance !== "undefined" ? performance.now() : Date.now());
        deferStart(function () {
          if (diffusionEngine && currentTheme === "gradients") diffusionEngine.start();
        });
      }
    }
  }

  function initBackground() {
    var canvas = document.getElementById("bento-diffusion-canvas");
    if (!canvas) return;
    currentTheme = resolveTheme();
    switchTheme(currentTheme);
  }

  var bentoInitialized = false;
  function init() {
    if (bentoInitialized) return;
    bentoActive = document.documentElement.classList.contains("theme-bento") ||
                  document.documentElement.className.indexOf("theme-bento") >= 0;
    if (!bentoActive) return;
    bentoInitialized = true;

    initBackground();
    renderBentoInputs();
    renderBentoTopActions();
    var sm = document.getElementById("sleep-menu");
    if (sm && sm.closest && sm.closest("header.top")) {
      document.body.appendChild(sm);
    }
    updateCelestialState();
    updateAmbientStage();
    updateClockPosition();
    initShelfObserver();

    if (!window._bentoTimer) {
      window._bentoTimer = setInterval(function () {
        if (bentoActive) {
          updateCelestialState();
          updateAmbientStage();
          renderBentoInputs();
          updateClockPosition();
        }
      }, 15000);
    }
  }

  // Public theme interface for app.js
  window.BentoTheme = {
    init: init,
    updateCelestial: updateCelestialState,
    updateStage: updateAmbientStage,
    updateClockPosition: updateClockPosition,
    renderInputs: renderBentoInputs,
    getInputs: function () { return bentoInputsEls; },
    getInputIdx: function () { return activeInputIdx; },
    setInputIdx: function (i) { activeInputIdx = i; },
    focusInput: function (i) {
      activeInputIdx = Math.max(0, Math.min(bentoInputsEls.length - 1, i));
      bentoInputsEls.forEach(function (el, idx) {
        el.classList.toggle("focus", idx === activeInputIdx);
      });
    },
    clearInputFocus: function () {
      bentoInputsEls.forEach(function (el) { el.classList.remove("focus"); });
    },
    activateInput: function (i) {
      var el = bentoInputsEls[i];
      if (!el) return;
      var act = el.getAttribute("data-act");
      var inputId = el.getAttribute("data-id");
      var tv = window.TVOS || window.TV;
      if (act === "open_inputs") {
        if (typeof window.openInputs === "function") {
          window.openInputs();
        } else if (tv && tv.openInputs) {
          try { tv.openInputs(); } catch (e) {}
        }
        return;
      }
      var done = false;
      if (tv && tv.openInput && inputId) {
        try { done = !!tv.openInput(inputId); } catch (e) {}
      }
      if (!done && typeof window.openInputs === "function") {
        window.openInputs();
      }
      if (typeof window.note === "function") window.note("Switching to " + el.textContent.trim());
    },
    getActions: function () { return bentoActionEls; },
    getActionIdx: function () { return activeActionIdx; },
    setActionIdx: function (i) { activeActionIdx = i; },
    focusAction: focusAction,
    clearActionFocus: clearActionFocus,
    activateAction: activateAction,
    pause: function () {
      if (currentTheme === "koi" && koiEngine) koiEngine.stop();
      else if (diffusionEngine) diffusionEngine.stop();
    },
    resume: function () {
      if (currentTheme === "koi" && koiEngine) koiEngine.start();
      else if (diffusionEngine) diffusionEngine.start();
    },
    getTheme: function () { return currentTheme; },
    setTheme: switchTheme,
    emitRipple: function (x, y) {
      if (koiEngine && currentTheme === "koi") koiEngine.emitRipple(x, y);
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
