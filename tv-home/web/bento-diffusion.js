/**
 * Procedural Ambient Atmospheric Diffusion Engine — Native HTML Canvas 2D
 * Renders organic diffusion fields across a frosted rounded glass tile matrix.
 * Implements 10 precisely calibrated atmospheric presets with smooth perceptual transitions.
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.BentoDiffusion = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpArr(a, b, t) {
    var out = new Array(a.length);
    for (var i = 0; i < a.length; i++) {
      out[i] = lerp(a[i], b[i], t);
    }
    return out;
  }

  function hexToRgb(hex) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var num = parseInt(h, 16);
    return [
      (num >> 16 & 255) / 255,
      (num >> 8 & 255) / 255,
      (num & 255) / 255
    ];
  }

  function rgbToHex(rgb) {
    var r = Math.round(clamp(rgb[0], 0, 1) * 255).toString(16).padStart(2, '0');
    var g = Math.round(clamp(rgb[1], 0, 1) * 255).toString(16).padStart(2, '0');
    var b = Math.round(clamp(rgb[2], 0, 1) * 255).toString(16).padStart(2, '0');
    return '#' + r + g + b;
  }

  function srgbToLinear(c) {
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }

  function linearToSrgb(c) {
    return c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(Math.max(0, c), 1.0 / 2.4) - 0.055;
  }

  // Perceptual linear-gamma color interpolation (prevents muddy intermediate bands)
  function lerpColorLinear(c1, c2, t) {
    var r1 = srgbToLinear(c1[0]), g1 = srgbToLinear(c1[1]), b1 = srgbToLinear(c1[2]);
    var r2 = srgbToLinear(c2[0]), g2 = srgbToLinear(c2[1]), b2 = srgbToLinear(c2[2]);
    var r = lerp(r1, r2, t);
    var g = lerp(g1, g2, t);
    var b = lerp(b1, b2, t);
    return [
      clamp(linearToSrgb(r), 0, 1),
      clamp(linearToSrgb(g), 0, 1),
      clamp(linearToSrgb(b), 0, 1)
    ];
  }

  function rgbStr(c, a) {
    var r = Math.round(clamp(c[0], 0, 1) * 255);
    var g = Math.round(clamp(c[1], 0, 1) * 255);
    var b = Math.round(clamp(c[2], 0, 1) * 255);
    if (a !== undefined) {
      return 'rgba(' + r + ',' + g + ',' + b + ',' + clamp(a, 0, 1).toFixed(3) + ')';
    }
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  function drawRoundRect(ctx, x, y, w, h, r) {
    if (ctx.roundRect) {
      ctx.roundRect(x, y, w, h, r);
      return;
    }
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  function createNoiseCanvas() {
    if (typeof document === 'undefined') return null;
    var nc = document.createElement('canvas');
    nc.width = 128;
    nc.height = 128;
    var nctx = nc.getContext('2d');
    if (!nctx) return null;
    var imgData = nctx.createImageData(128, 128);
    var d = imgData.data;
    for (var i = 0; i < d.length; i += 4) {
      var n = (Math.random() * 120 + 60) | 0; // Muted grey noise, no pure white
      d[i] = n;
      d[i + 1] = n;
      d[i + 2] = n;
      d[i + 3] = (Math.random() * 6 + 3) | 0; // subtle tactile frosted grain
    }
    nctx.putImageData(imgData, 0, 0);
    return nc;
  }

  // 10 Detailed Ambient Diffusion Background Presets
  var PRESETS = {
    // 01. PRE-DAWN — Quiet, deep, mysterious
    predawn: {
      name: "PRE-DAWN",
      hours: [4.0, 5.5],
      palette: {
        base: "#050B1F",
        mid: "#0A1B3F",
        accent: "#152B66",
        highlight: "#2A4E8F",
        glow: "#6C8BFF"
      },
      colourDistribution: {
        base: 0.55,
        mid: 0.25,
        accent: 0.14,
        highlight: 0.05,
        glow: 0.01
      },
      diffusionSources: [
        { id: "indigo_cloud", desc: "Large subtle indigo cloud across upper-middle" },
        { id: "blue_formation", desc: "Concentrated blue formation in upper-right" },
        { id: "subdued_lower_left", desc: "Faint secondary illumination near lower-left" }
      ],
      sourcePositions: [
        [0.48, 0.34],
        [0.78, 0.26],
        [0.22, 0.78]
      ],
      sourceRadii: [
        [0.42, 0.26, -0.15],
        [0.24, 0.17, -0.35],
        [0.24, 0.18, 0.20]
      ],
      sourceIntensities: [0.55, 0.90, 0.22],
      movementPaths: [
        { type: "horizontal_drift", ampX: 0.06, ampY: 0.015 },
        { type: "diagonal_drift", ampX: -0.03, ampY: 0.03 },
        { type: "pulsing_expand", ampScale: 0.12, ampX: 0.015, ampY: 0.015 }
      ],
      movementSpeeds: [0.08, 0.09, 0.12],
      brightnessVariation: 0.06,
      highlightIntensity: 0.75,
      glowIntensity: 0.85,
      animationPhase: [0.0, 1.8, 3.5]
    },

    // 02. SUNRISE — Soft, warm, dreamy
    sunrise: {
      name: "SUNRISE",
      hours: [5.5, 7.0],
      palette: {
        base: "#2A1636",
        mid: "#5A2F6F",
        accent: "#8A4F97",
        highlight: "#D885A8",
        glow: "#FFC6A3"
      },
      colourDistribution: {
        base: 0.35,
        mid: 0.27,
        accent: 0.23,
        highlight: 0.12,
        glow: 0.03
      },
      diffusionSources: [
        { id: "lavender_upper", desc: "Broad lavender cloud covering upper half" },
        { id: "pink_horizontal", desc: "Pink diffusion source spreading horizontally across centre" },
        { id: "peach_hotspot", desc: "Warm peach hotspot towards lower-right" }
      ],
      sourcePositions: [
        [0.50, 0.30],
        [0.48, 0.52],
        [0.76, 0.70]
      ],
      sourceRadii: [
        [0.46, 0.28, 0.0],
        [0.44, 0.18, -0.08],
        [0.24, 0.16, -0.25]
      ],
      sourceIntensities: [0.55, 0.78, 0.96],
      movementPaths: [
        { type: "subtle_drift", ampX: 0.02, ampY: 0.015 },
        { type: "horizontal_expand", ampScale: 0.14, ampX: 0.03, ampY: 0.02 },
        { type: "horizontal_drift", ampX: -0.08, ampY: 0.02 }
      ],
      movementSpeeds: [0.07, 0.14, 0.12],
      brightnessVariation: 0.08,
      highlightIntensity: 0.88,
      glowIntensity: 0.95,
      animationPhase: [0.5, 2.2, 4.0]
    },

    // 03. EARLY MORNING — Fresh, calm, slightly warm
    early_morning: {
      name: "EARLY MORNING",
      hours: [7.0, 9.0],
      palette: {
        base: "#0E264E",
        mid: "#2B558B",
        accent: "#5F8FC6",
        highlight: "#A8D4F5",
        glow: "#FFE6C9"
      },
      colourDistribution: {
        base: 0.38,
        mid: 0.27,
        accent: 0.21,
        highlight: 0.11,
        glow: 0.03
      },
      diffusionSources: [
        { id: "pale_blue_diag", desc: "Broad pale-blue cloud across centre running diagonal" },
        { id: "cream_hotspot", desc: "Warm cream source around centre-right" },
        { id: "cool_blue_upper_left", desc: "Subtle cool-blue secondary source near upper-left" }
      ],
      sourcePositions: [
        [0.46, 0.50],
        [0.68, 0.52],
        [0.24, 0.26]
      ],
      sourceRadii: [
        [0.45, 0.25, -0.42],
        [0.25, 0.18, -0.15],
        [0.22, 0.16, 0.25]
      ],
      sourceIntensities: [0.65, 0.84, 0.42],
      movementPaths: [
        { type: "vertical_drift", ampX: 0.02, ampY: -0.05 },
        { type: "horizontal_drift", ampX: 0.05, ampY: 0.02 },
        { type: "circular_orbit", radius: 0.04 }
      ],
      movementSpeeds: [0.10, 0.12, 0.15],
      brightnessVariation: 0.07,
      highlightIntensity: 0.85,
      glowIntensity: 0.92,
      animationPhase: [1.0, 3.1, 0.2]
    },

    // 04. LATE MORNING — Bright, clear, energetic
    late_morning: {
      name: "LATE MORNING",
      hours: [9.0, 12.0],
      palette: {
        base: "#1A6FCB",
        mid: "#3E9BF0",
        accent: "#6FC3FF",
        highlight: "#BEE5FF",
        glow: "#DCE5F2"
      },
      colourDistribution: {
        base: 0.35,
        mid: 0.30,
        accent: 0.22,
        highlight: 0.11,
        glow: 0.02
      },
      diffusionSources: [
        { id: "white_cyan_hotspot", desc: "Concentrated white-cyan source in upper-right spreading diagonally" },
        { id: "cyan_centre_left", desc: "Secondary broad cyan source near centre-left" },
        { id: "azure_ambient", desc: "Broad ambient sky-blue base" }
      ],
      sourcePositions: [
        [0.76, 0.26],
        [0.32, 0.55],
        [0.50, 0.50]
      ],
      sourceRadii: [
        [0.32, 0.22, -0.38],
        [0.36, 0.24, 0.12],
        [0.55, 0.35, 0.0]
      ],
      sourceIntensities: [0.98, 0.60, 0.35],
      movementPaths: [
        { type: "diagonal_drift", ampX: -0.06, ampY: 0.04 },
        { type: "horizontal_drift", ampX: 0.05, ampY: 0.015 },
        { type: "subtle_drift", ampX: 0.01, ampY: 0.01 }
      ],
      movementSpeeds: [0.11, 0.13, 0.06],
      brightnessVariation: 0.06,
      highlightIntensity: 0.90,
      glowIntensity: 0.96,
      animationPhase: [0.2, 2.5, 4.1]
    },

    // 05. AFTERNOON — Vibrant, luminous, saturated
    afternoon: {
      name: "AFTERNOON",
      hours: [12.0, 15.0],
      palette: {
        base: "#0673B9",
        mid: "#0EA5E9",
        accent: "#22D3EE",
        highlight: "#7EE3FF",
        glow: "#E0FBFF"
      },
      colourDistribution: {
        base: 0.30,
        mid: 0.29,
        accent: 0.24,
        highlight: 0.14,
        glow: 0.03
      },
      diffusionSources: [
        { id: "cyan_central", desc: "Large cyan cloud across central region" },
        { id: "turquoise_upper_right", desc: "Brighter turquoise formation towards upper-right" },
        { id: "blue_lower_left", desc: "Secondary blue formation near lower-left" }
      ],
      sourcePositions: [
        [0.50, 0.48],
        [0.75, 0.28],
        [0.26, 0.72]
      ],
      sourceRadii: [
        [0.44, 0.28, -0.10],
        [0.28, 0.20, -0.32],
        [0.34, 0.22, 0.24]
      ],
      sourceIntensities: [0.75, 0.95, 0.55],
      movementPaths: [
        { type: "pulsing_expand", ampScale: 0.14, ampX: 0.02, ampY: 0.02 },
        { type: "diagonal_drift", ampX: -0.05, ampY: 0.04 },
        { type: "diagonal_drift", ampX: 0.05, ampY: -0.04 }
      ],
      movementSpeeds: [0.14, 0.16, 0.15],
      brightnessVariation: 0.08,
      highlightIntensity: 0.92,
      glowIntensity: 0.98,
      animationPhase: [0.8, 2.7, 4.6]
    },

    // 06. LATE AFTERNOON — Warm, golden, relaxed
    late_afternoon: {
      name: "LATE AFTERNOON",
      hours: [15.0, 17.0],
      palette: {
        base: "#27446F",
        mid: "#5378A7",
        accent: "#8FAFCD",
        highlight: "#F6C27A",
        glow: "#FFE9C4"
      },
      colourDistribution: {
        base: 0.35,
        mid: 0.28,
        accent: 0.22,
        highlight: 0.12,
        glow: 0.03
      },
      diffusionSources: [
        { id: "amber_gold_cloud", desc: "Broad warm amber-gold cloud across centre-right" },
        { id: "cool_blue_cloud", desc: "Cooler pale-blue cloud covering left and upper portions" },
        { id: "warm_diagonal_extension", desc: "Warm horizontal-diagonal extension centre towards right" }
      ],
      sourcePositions: [
        [0.68, 0.54],
        [0.34, 0.36],
        [0.55, 0.58]
      ],
      sourceRadii: [
        [0.36, 0.22, -0.22],
        [0.45, 0.28, 0.10],
        [0.38, 0.16, -0.28]
      ],
      sourceIntensities: [0.95, 0.60, 0.70],
      movementPaths: [
        { type: "horizontal_drift", ampX: -0.06, ampY: 0.02 },
        { type: "horizontal_drift", ampX: 0.06, ampY: -0.02 },
        { type: "pulsing_expand", ampScale: 0.10, ampX: 0.02, ampY: 0.015 }
      ],
      movementSpeeds: [0.09, 0.09, 0.11],
      brightnessVariation: 0.09,
      highlightIntensity: 0.88,
      glowIntensity: 0.94,
      animationPhase: [1.2, 3.8, 5.0]
    },

    // 07. SUNSET — Dramatic, warm, expressive
    sunset: {
      name: "SUNSET",
      hours: [17.0, 18.5],
      palette: {
        base: "#4A1B3A",
        mid: "#8A2E5D",
        accent: "#D14F67",
        highlight: "#FF8A65",
        glow: "#FFD3A6"
      },
      colourDistribution: {
        base: 0.25,
        mid: 0.27,
        accent: 0.25,
        highlight: 0.18,
        glow: 0.05
      },
      diffusionSources: [
        { id: "coral_pink_cloud", desc: "Broad coral-pink cloud across central area" },
        { id: "orange_hotspot", desc: "Concentrated orange hotspot near lower-middle" },
        { id: "pink_magenta_upper_right", desc: "Secondary pink-magenta cloud towards upper-right" }
      ],
      sourcePositions: [
        [0.50, 0.46],
        [0.52, 0.74],
        [0.78, 0.30]
      ],
      sourceRadii: [
        [0.44, 0.25, -0.10],
        [0.28, 0.16, -0.18],
        [0.34, 0.20, 0.22]
      ],
      sourceIntensities: [0.78, 0.98, 0.65],
      movementPaths: [
        { type: "expand_upward", ampScale: 0.15, ampX: 0.02, ampY: -0.04 },
        { type: "horizontal_drift", ampX: 0.07, ampY: 0.015 },
        { type: "diagonal_drift", ampX: 0.04, ampY: -0.03 }
      ],
      movementSpeeds: [0.15, 0.14, 0.13],
      brightnessVariation: 0.10,
      highlightIntensity: 0.95,
      glowIntensity: 0.98,
      animationPhase: [0.4, 2.1, 4.3]
    },

    // 08. TWILIGHT — Ethereal, atmospheric, poetic
    twilight: {
      name: "TWILIGHT",
      hours: [18.5, 19.5],
      palette: {
        base: "#2B1B57",
        mid: "#4E2F87",
        accent: "#7A4FB1",
        highlight: "#B18BD6",
        glow: "#F2B6D8"
      },
      colourDistribution: {
        base: 0.32,
        mid: 0.26,
        accent: 0.23,
        highlight: 0.15,
        glow: 0.04
      },
      diffusionSources: [
        { id: "indigo_violet_canvas", desc: "Broad indigo-violet source covering most of canvas" },
        { id: "pink_magenta_diagonal", desc: "Pink-magenta diagonal source lower-left towards upper-right" },
        { id: "lavender_upper_middle", desc: "Secondary lavender source near upper-middle" }
      ],
      sourcePositions: [
        [0.48, 0.50],
        [0.42, 0.58],
        [0.58, 0.26]
      ],
      sourceRadii: [
        [0.52, 0.34, 0.0],
        [0.45, 0.18, -0.48],
        [0.26, 0.18, 0.15]
      ],
      sourceIntensities: [0.50, 0.92, 0.65],
      movementPaths: [
        { type: "subtle_drift", ampX: 0.02, ampY: 0.015 },
        { type: "diagonal_drift", ampX: 0.05, ampY: -0.05 },
        { type: "horizontal_drift", ampX: -0.04, ampY: 0.02 }
      ],
      movementSpeeds: [0.08, 0.12, 0.11],
      brightnessVariation: 0.07,
      highlightIntensity: 0.88,
      glowIntensity: 0.94,
      animationPhase: [1.5, 3.4, 5.2]
    },

    // 09. EVENING — Deep blue, modern, quietly electric
    evening: {
      name: "EVENING",
      hours: [19.5, 22.0],
      palette: {
        base: "#0B1A4A",
        mid: "#123A8C",
        accent: "#2E5BBD",
        highlight: "#5E85FF",
        glow: "#9DB9FF"
      },
      colourDistribution: {
        base: 0.42,
        mid: 0.27,
        accent: 0.19,
        highlight: 0.10,
        glow: 0.02
      },
      diffusionSources: [
        { id: "dark_blue_central", desc: "Broad dark-blue source spanning central area" },
        { id: "electric_blue_hotspot", desc: "Brighter electric-blue source near centre-right" },
        { id: "subtle_indigo_lower_left", desc: "Subtle secondary indigo formation near lower-left" }
      ],
      sourcePositions: [
        [0.48, 0.50],
        [0.72, 0.48],
        [0.22, 0.76]
      ],
      sourceRadii: [
        [0.48, 0.30, 0.0],
        [0.26, 0.18, -0.28],
        [0.24, 0.16, 0.25]
      ],
      sourceIntensities: [0.50, 0.92, 0.30],
      movementPaths: [
        { type: "subtle_drift", ampX: 0.02, ampY: 0.015 },
        { type: "horizontal_drift", ampX: -0.05, ampY: 0.015 },
        { type: "vertical_drift", ampX: 0.01, ampY: -0.04 }
      ],
      movementSpeeds: [0.07, 0.10, 0.09],
      brightnessVariation: 0.06,
      highlightIntensity: 0.86,
      glowIntensity: 0.92,
      animationPhase: [0.6, 2.8, 4.5]
    },

    // 10. NIGHT — Deep, peaceful, moonlit
    night: {
      name: "NIGHT",
      hours: [22.0, 28.0],
      palette: {
        base: "#060B1F",
        mid: "#0E1E4D",
        accent: "#23407A",
        highlight: "#4F76B8",
        glow: "#C5D8F7"
      },
      colourDistribution: {
        base: 0.58,
        mid: 0.24,
        accent: 0.12,
        highlight: 0.05,
        glow: 0.01
      },
      diffusionSources: [
        { id: "deep_blue_ambient", desc: "Broad barely visible deep-blue cloud across background" },
        { id: "cool_blue_beneath_moon", desc: "Concentrated cool-blue source beneath slate-grey hotspot" },
        { id: "slate_grey_hotspot", desc: "Soft cool slate-grey diffusion hotspot in upper-right quadrant" },
        { id: "subtle_indigo_lower_left", desc: "Very subtle secondary indigo source near lower-left" }
      ],
      sourcePositions: [
        [0.50, 0.50],
        [0.74, 0.34],
        [0.77, 0.32],
        [0.20, 0.76]
      ],
      sourceRadii: [
        [0.55, 0.35, 0.0],
        [0.26, 0.18, -0.32],
        [0.15, 0.12, -0.36],
        [0.20, 0.14, 0.20]
      ],
      sourceIntensities: [0.35, 0.62, 0.78, 0.18],
      movementPaths: [
        { type: "subtle_drift", ampX: 0.01, ampY: 0.01 },
        { type: "pulsing_expand", ampScale: 0.08, ampX: 0.01, ampY: 0.01 },
        { type: "subtle_drift", ampX: 0.015, ampY: 0.01 },
        { type: "horizontal_drift", ampX: 0.025, ampY: 0.01 }
      ],
      movementSpeeds: [0.04, 0.06, 0.05, 0.05],
      brightnessVariation: 0.035,
      highlightIntensity: 0.75,
      glowIntensity: 0.85,
      animationPhase: [0.1, 1.4, 2.9, 4.8]
    }
  };

  // Backwards compatibility aliases
  Object.keys(PRESETS).forEach(function (k) {
    var p = PRESETS[k];
    p.baseTop = hexToRgb(p.palette.base);
    p.baseBottom = hexToRgb(p.palette.mid);
    p.sources = p.diffusionSources;
    p.ribbons = p.diffusionSources;
  });

  function BentoDiffusionEngine(canvas, options) {
    options = options || {};
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    if (!this.ctx) {
      console.warn('Canvas 2D context not available');
      return;
    }

    this.cols = options.cols || null;
    this.rows = options.rows || null;
    this.speed = options.speed || 1.0;
    this.targetFps = options.fps || 12;
    this.tileBlur = options.tileBlur !== undefined ? options.tileBlur : 12;

    this.currentPresetKey = options.preset || 'night';
    this.currentPreset = this.clonePreset(PRESETS[this.currentPresetKey] || PRESETS.night);
    this.targetPreset = null;
    this.transitionStart = 0;
    this.transitionDuration = 1800; // ms

    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.startTime = performance.now();
    this.lastTime = this.startTime;
    this.animId = null;

    // Smoothed quantile thresholds: [T0 (min), T1 (base), T2 (mid), T3 (accent), T4 (highlight), T5 (max)]
    this.smoothedT = [0, 0.25, 0.50, 0.75, 0.90, 1.0];
    this.activeSources = [];

    // Pre-allocated scratch buffers to eliminate per-frame allocations
    this.cCenter = [0, 0, 0];
    this.cTL = [0, 0, 0];
    this.cBR = [0, 0, 0];
    this.tmpColor = [0, 0, 0];
    this.tileScalars = null;
    this.tileColors = null;
    this.tileColorsInitialized = false;
    this.sortBuffer = null;
    this.grainPattern = null;
    this.tileChromeCanvas = null;
    this.tileChromeW = 0;
    this.tileChromeH = 0;

    // Offscreen buffer for continuous background field (+70% optical blur spread)
    this.bgW = 28;
    this.bgH = 16;
    this.bgCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    if (this.bgCanvas) {
      this.bgCanvas.width = this.bgW;
      this.bgCanvas.height = this.bgH;
      this.bgCtx = this.bgCanvas.getContext('2d');
      this.bgImageData = this.bgCtx ? this.bgCtx.createImageData(this.bgW, this.bgH) : null;
    } else {
      this.bgCtx = null;
      this.bgImageData = null;
    }

    this.resize();
  }

  BentoDiffusionEngine.prototype.clonePreset = function (p) {
    return {
      name: p.name,
      hours: p.hours ? p.hours.slice() : [0, 24],
      palette: {
        base: p.palette.base,
        mid: p.palette.mid,
        accent: p.palette.accent,
        highlight: p.palette.highlight,
        glow: p.palette.glow
      },
      paletteRgb: {
        base: hexToRgb(p.palette.base),
        mid: hexToRgb(p.palette.mid),
        accent: hexToRgb(p.palette.accent),
        highlight: hexToRgb(p.palette.highlight),
        glow: hexToRgb(p.palette.glow)
      },
      colourDistribution: {
        base: p.colourDistribution.base,
        mid: p.colourDistribution.mid,
        accent: p.colourDistribution.accent,
        highlight: p.colourDistribution.highlight,
        glow: p.colourDistribution.glow
      },
      diffusionSources: p.diffusionSources ? JSON.parse(JSON.stringify(p.diffusionSources)) : [],
      sourcePositions: p.sourcePositions.map(function (pos) { return pos.slice(); }),
      sourceRadii: p.sourceRadii.map(function (rad) { return rad.slice(); }),
      sourceIntensities: p.sourceIntensities.slice(),
      movementPaths: JSON.parse(JSON.stringify(p.movementPaths)),
      movementSpeeds: p.movementSpeeds.slice(),
      brightnessVariation: p.brightnessVariation,
      highlightIntensity: p.highlightIntensity,
      glowIntensity: p.glowIntensity,
      animationPhase: p.animationPhase.slice(),
      baseTop: hexToRgb(p.palette.base),
      baseBottom: hexToRgb(p.palette.mid)
    };
  };

  BentoDiffusionEngine.prototype.resize = function () {
    var rect = this.canvas.getBoundingClientRect();
    var displayW = rect.width > 0 ? rect.width : (this.canvas.width || 1920);
    var displayH = rect.height > 0 ? rect.height : (this.canvas.height || 1080);

    var dpr = Math.min((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 1.5);
    this.dpr = dpr;
    this.width = Math.round(displayW * dpr);
    this.height = Math.round(displayH * dpr);

    if (this.canvas.width !== this.width || this.canvas.height !== this.height) {
      this.canvas.width = this.width;
      this.canvas.height = this.height;
      this.tileColors = null;
      this.tileColorsInitialized = false;
      this.tileChromeW = 0;
      this.tileChromeH = 0;
    }
  };

  BentoDiffusionEngine.prototype.setPreset = function (key, immediate) {
    if (!PRESETS[key]) return;
    if (this.currentPresetKey === key && !this.targetPreset) return;
    this.currentPresetKey = key;
    if (immediate) {
      this.currentPreset = this.clonePreset(PRESETS[key]);
      this.targetPreset = null;
    } else {
      this.targetPreset = this.clonePreset(PRESETS[key]);
      this.transitionStart = performance.now();
    }
  };

  BentoDiffusionEngine.prototype.setByHour = function (hour, immediate) {
    var h = hour;
    if (h < 4.0) h += 24.0;
    var matched = 'night';
    var keys = Object.keys(PRESETS);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var bounds = PRESETS[k].hours;
      var b0 = bounds[0];
      var b1 = bounds[1];
      if (b0 > b1) b1 += 24.0;
      if (h >= b0 && h < b1) {
        matched = k;
        break;
      }
    }
    this.setPreset(matched, immediate);
  };

  BentoDiffusionEngine.prototype.updateInterpolation = function (now) {
    if (!this.targetPreset) return;
    var elapsed = now - this.transitionStart;
    var t = clamp(elapsed / this.transitionDuration, 0, 1);
    var ease = 0.5 - 0.5 * Math.cos(t * Math.PI);

    var cur = this.currentPreset;
    var tar = this.targetPreset;

    // Perceptually smooth palette interpolation
    cur.paletteRgb.base = lerpColorLinear(cur.paletteRgb.base, tar.paletteRgb.base, ease);
    cur.paletteRgb.mid = lerpColorLinear(cur.paletteRgb.mid, tar.paletteRgb.mid, ease);
    cur.paletteRgb.accent = lerpColorLinear(cur.paletteRgb.accent, tar.paletteRgb.accent, ease);
    cur.paletteRgb.highlight = lerpColorLinear(cur.paletteRgb.highlight, tar.paletteRgb.highlight, ease);
    cur.paletteRgb.glow = lerpColorLinear(cur.paletteRgb.glow, tar.paletteRgb.glow, ease);

    cur.palette.base = rgbToHex(cur.paletteRgb.base);
    cur.palette.mid = rgbToHex(cur.paletteRgb.mid);
    cur.palette.accent = rgbToHex(cur.paletteRgb.accent);
    cur.palette.highlight = rgbToHex(cur.paletteRgb.highlight);
    cur.palette.glow = rgbToHex(cur.paletteRgb.glow);

    cur.baseTop = cur.paletteRgb.base;
    cur.baseBottom = cur.paletteRgb.mid;

    // Colour distribution interpolation
    cur.colourDistribution.base = lerp(cur.colourDistribution.base, tar.colourDistribution.base, ease);
    cur.colourDistribution.mid = lerp(cur.colourDistribution.mid, tar.colourDistribution.mid, ease);
    cur.colourDistribution.accent = lerp(cur.colourDistribution.accent, tar.colourDistribution.accent, ease);
    cur.colourDistribution.highlight = lerp(cur.colourDistribution.highlight, tar.colourDistribution.highlight, ease);
    cur.colourDistribution.glow = lerp(cur.colourDistribution.glow, tar.colourDistribution.glow, ease);

    // Global properties interpolation
    cur.brightnessVariation = lerp(cur.brightnessVariation, tar.brightnessVariation, ease);
    cur.highlightIntensity = lerp(cur.highlightIntensity, tar.highlightIntensity, ease);
    cur.glowIntensity = lerp(cur.glowIntensity, tar.glowIntensity, ease);

    // Interpolate sources
    var maxLen = Math.max(cur.sourcePositions.length, tar.sourcePositions.length);
    for (var i = 0; i < maxLen; i++) {
      if (i < cur.sourcePositions.length && i < tar.sourcePositions.length) {
        cur.sourcePositions[i] = lerpArr(cur.sourcePositions[i], tar.sourcePositions[i], ease);
        cur.sourceRadii[i] = lerpArr(cur.sourceRadii[i], tar.sourceRadii[i], ease);
        cur.sourceIntensities[i] = lerp(cur.sourceIntensities[i], tar.sourceIntensities[i], ease);
        cur.movementSpeeds[i] = lerp(cur.movementSpeeds[i], tar.movementSpeeds[i], ease);
        cur.animationPhase[i] = lerp(cur.animationPhase[i], tar.animationPhase[i], ease);
      } else if (i < cur.sourcePositions.length) {
        cur.sourceIntensities[i] = lerp(cur.sourceIntensities[i], 0, ease);
      } else {
        cur.sourcePositions.push(tar.sourcePositions[i].slice());
        cur.sourceRadii.push(tar.sourceRadii[i].slice());
        cur.sourceIntensities.push(lerp(0, tar.sourceIntensities[i], ease));
        cur.movementPaths.push(JSON.parse(JSON.stringify(tar.movementPaths[i])));
        cur.movementSpeeds.push(tar.movementSpeeds[i]);
        cur.animationPhase.push(tar.animationPhase[i]);
      }
    }

    if (t >= 1) {
      this.currentPreset = this.clonePreset(this.targetPreset);
      this.targetPreset = null;
    }
  };

  BentoDiffusionEngine.prototype.updateSources = function (timeSec) {
    this.timeSec = timeSec;
  };

  // Continuous atmospheric scalar field computation with organic domain warping and layered low-frequency flow
  BentoDiffusionEngine.prototype.sampleScalarField = function (u, v, aspect) {
    var t = (this.timeSec || 0) * (this.speed || 1.0);
    var asp = aspect || 1.777;

    // Aspect-balanced isotropic coordinate normalization
    var nx = (u - 0.5) * asp * 0.65;
    var ny = (v - 0.5) * 0.65;

    // Layer 1 domain warping: slow, broad spatial displacement
    var wU = nx + 0.045 * Math.sin(ny * 5.2 + t * 0.11) + 0.025 * Math.cos((nx + ny) * 3.8 - t * 0.07);
    var wV = ny + 0.040 * Math.sin(nx * 4.6 - t * 0.09) + 0.025 * Math.sin((nx - ny) * 3.4 + t * 0.08);

    // Layer 2 domain warping: subtle organic inflection preventing repetitive stripes
    var warpedU = wU + 0.030 * Math.sin(wV * 6.0 + t * 0.13);
    var warpedV = wV + 0.025 * Math.cos(wU * 5.4 - t * 0.10);

    // Continuous layered low-frequency field
    var f1 = 0.28 * Math.sin(warpedU * 4.2 + warpedV * 2.1 + t * 0.06);
    var f2 = 0.20 * Math.sin(warpedV * 4.8 - warpedU * 2.3 - t * 0.08);
    var f3 = 0.14 * Math.sin((warpedU + warpedV) * 3.2 + t * 0.05);
    var f4 = 0.08 * Math.cos(warpedU * 2.5 - warpedV * 3.6 + t * 0.07);

    var field = 0.50 + f1 + f2 + f3 + f4;

    // Subtle ambient breathing brightness variation
    var bVar = (this.currentPreset && this.currentPreset.brightnessVariation) || 0.05;
    var breath = 1.0 + bVar * Math.sin(t * 0.20);

    return clamp((field - 0.5) * breath + 0.5, 0, 1);
  };

  // Seamless C0/C1 Hermite interpolation mapping scalar field values through calibrated colourDistribution thresholds
  BentoDiffusionEngine.prototype.samplePalette = function (scalarVal, outColor) {
    var T = this.smoothedT;
    var pal = this.currentPreset.paletteRgb;
    var s = scalarVal;

    var c;
    if (s <= T[1]) {
      // Base region (continuous transition from base to mid)
      var t = Math.max(0, s - T[0]) / Math.max(0.001, T[1] - T[0]);
      t = clamp(t, 0, 1);
      t = t * t * (3 - 2 * t);
      c = lerpColorLinear(pal.base, pal.mid, t);
    } else if (s <= T[2]) {
      // Mid region (continuous transition from mid to accent)
      var t = (s - T[1]) / Math.max(0.001, T[2] - T[1]);
      t = clamp(t, 0, 1);
      t = t * t * (3 - 2 * t);
      c = lerpColorLinear(pal.mid, pal.accent, t);
    } else if (s <= T[3]) {
      // Accent region (continuous transition from accent to highlight)
      var t = (s - T[2]) / Math.max(0.001, T[3] - T[2]);
      t = clamp(t, 0, 1);
      t = t * t * (3 - 2 * t);
      c = lerpColorLinear(pal.accent, pal.highlight, t);
    } else if (s <= T[4]) {
      // Highlight region (continuous transition from highlight to glow)
      var t = (s - T[3]) / Math.max(0.001, T[4] - T[3]);
      t = clamp(t, 0, 1);
      t = t * t * (3 - 2 * t);
      c = lerpColorLinear(pal.highlight, pal.glow, t);
    } else {
      // Glow region (only at the brightest peaks)
      c = pal.glow;
    }

    outColor[0] = c[0];
    outColor[1] = c[1];
    outColor[2] = c[2];
  };

  BentoDiffusionEngine.prototype.sampleField = function (u, v, aspect, normResY, outColor) {
    var outCol = outColor || this.tmpColor;
    var scalar = this.sampleScalarField(u, v, aspect);
    this.samplePalette(scalar, outCol);
  };

  // Calibrate smooth thresholds matching the target area distributions with zero tile flickering
  BentoDiffusionEngine.prototype.updateDistributionThresholds = function (sampleValues) {
    if (!sampleValues || sampleValues.length === 0) return;
    var N = sampleValues.length;
    if (!this.sortBuffer || this.sortBuffer.length !== N) {
      this.sortBuffer = new Float32Array(N);
    }
    for (var i = 0; i < N; i++) {
      this.sortBuffer[i] = sampleValues[i];
    }
    this.sortBuffer.sort();

    var dist = this.currentPreset.colourDistribution;
    var idxBase = Math.floor(clamp(dist.base, 0.05, 0.85) * N);
    var idxMid = Math.floor(clamp(dist.base + dist.mid, 0.10, 0.92) * N);
    var idxAccent = Math.floor(clamp(dist.base + dist.mid + dist.accent, 0.20, 0.97) * N);
    var idxHigh = Math.floor(clamp(1.0 - dist.glow, 0.80, 0.99) * N);

    var targetT = [
      this.sortBuffer[0],
      this.sortBuffer[clamp(idxBase, 0, N - 1)],
      this.sortBuffer[clamp(idxMid, 0, N - 1)],
      this.sortBuffer[clamp(idxAccent, 0, N - 1)],
      this.sortBuffer[clamp(idxHigh, 0, N - 1)],
      this.sortBuffer[N - 1]
    ];

    // Smooth exponential moving average across frames (blocks threshold jitter)
    var smoothFactor = 0.025;
    for (var k = 0; k < 6; k++) {
      this.smoothedT[k] = lerp(this.smoothedT[k], targetT[k], smoothFactor);
    }
  };

  BentoDiffusionEngine.prototype.bakeTileChrome = function (w, h, cols, rows, tileW, tileH, gap, pad, rClamped) {
    if (!this.tileChromeCanvas) {
      this.tileChromeCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    }
    if (!this.tileChromeCanvas) return;
    this.tileChromeCanvas.width = w;
    this.tileChromeCanvas.height = h;
    var cctx = this.tileChromeCanvas.getContext('2d');
    if (!cctx) return;

    cctx.clearRect(0, 0, w, h);

    // Soft ambient grid gap tint for subtle tile separation
    cctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
    cctx.fillRect(0, 0, w, h);

    if (!this.grainPattern && cctx && typeof cctx.createPattern === 'function') {
      var nc = createNoiseCanvas();
      if (nc) {
        this.grainPattern = cctx.createPattern(nc, 'repeat');
        if (this.grainPattern && typeof this.grainPattern.setTransform === 'function') {
          var m = typeof DOMMatrix !== 'undefined' ? new DOMMatrix() : null;
          if (m) {
            m.scaleSelf(0.5, 0.5);
            this.grainPattern.setTransform(m);
          }
        }
      }
    }

    for (var r = 0; r < rows; r++) {
      var py = pad + r * (tileH + gap);
      for (var c = 0; c < cols; c++) {
        var px = pad + c * (tileW + gap);

        // Subtle outer drop shadow into gap
        cctx.save();
        cctx.shadowColor = 'rgba(0, 0, 0, 0.06)';
        cctx.shadowBlur = 1.0;
        cctx.shadowOffsetX = 0.5;
        cctx.shadowOffsetY = 1.0;
        cctx.beginPath();
        drawRoundRect(cctx, px, py, tileW, tileH, rClamped);
        cctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
        cctx.fill();
        cctx.restore();

        cctx.save();
        cctx.beginPath();
        drawRoundRect(cctx, px, py, tileW, tileH, rClamped);
        cctx.clip();

        // Clear interior gap darkening so background shows through cleanly
        cctx.clearRect(px, py, tileW, tileH);

        // 0. Base glass translucent wash
        cctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
        cctx.fillRect(px, py, tileW, tileH);

        // 1. Frosted translucent base sheen
        var frostGrad = cctx.createLinearGradient(px, py, px + tileW, py + tileH);
        frostGrad.addColorStop(0, 'rgba(255, 255, 255, 0.028)');
        frostGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.035)');
        frostGrad.addColorStop(1, 'rgba(255, 255, 255, 0.020)');
        cctx.fillStyle = frostGrad;
        cctx.fillRect(px, py, tileW, tileH);

        // 2. Inner diffused light scatter
        var diffGrad = cctx.createRadialGradient(
          px + tileW * 0.45, py + tileH * 0.40, 0,
          px + tileW * 0.50, py + tileH * 0.50, tileW * 0.85
        );
        diffGrad.addColorStop(0, 'rgba(255, 255, 255, 0.045)');
        diffGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0.015)');
        diffGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        cctx.fillStyle = diffGrad;
        cctx.fillRect(px, py, tileW, tileH);

        // 3. Tactile micro-grain
        if (this.grainPattern) {
          cctx.fillStyle = this.grainPattern;
          cctx.fillRect(px, py, tileW, tileH);
        }

        // 4. Subtle inner bottom & right bevel shadow
        var bottomShadow = cctx.createLinearGradient(px, py + tileH * 0.65, px, py + tileH);
        bottomShadow.addColorStop(0, 'rgba(0, 0, 0, 0)');
        bottomShadow.addColorStop(1, 'rgba(0, 0, 0, 0.03)');
        cctx.fillStyle = bottomShadow;
        cctx.fillRect(px, py, tileW, tileH);

        var rightShadow = cctx.createLinearGradient(px + tileW * 0.65, py, px + tileW, py);
        rightShadow.addColorStop(0, 'rgba(0, 0, 0, 0)');
        rightShadow.addColorStop(1, 'rgba(0, 0, 0, 0.02)');
        cctx.fillStyle = rightShadow;
        cctx.fillRect(px, py, tileW, tileH);

        // 5. Soft top light catch
        var topHighlight = cctx.createLinearGradient(px, py, px, py + tileH * 0.45);
        topHighlight.addColorStop(0, 'rgba(255, 255, 255, 0.03)');
        topHighlight.addColorStop(0.30, 'rgba(255, 255, 255, 0.01)');
        topHighlight.addColorStop(1, 'rgba(255, 255, 255, 0)');
        cctx.fillStyle = topHighlight;
        cctx.fillRect(px, py, tileW, tileH);

        // 6. Subtle diagonal gloss sheen
        var glossGrad = cctx.createLinearGradient(px, py, px + tileW * 0.70, py + tileH * 0.60);
        glossGrad.addColorStop(0, 'rgba(255, 255, 255, 0.055)');
        glossGrad.addColorStop(0.35, 'rgba(255, 255, 255, 0.015)');
        glossGrad.addColorStop(0.60, 'rgba(255, 255, 255, 0)');
        cctx.fillStyle = glossGrad;
        cctx.fillRect(px, py, tileW, tileH);

        // 7. Bottom-right specular sheen
        var sheenGrad = cctx.createLinearGradient(px + tileW * 0.40, py + tileH * 0.40, px + tileW, py + tileH);
        sheenGrad.addColorStop(0, 'rgba(240, 246, 255, 0)');
        sheenGrad.addColorStop(0.70, 'rgba(240, 246, 255, 0.02)');
        sheenGrad.addColorStop(1, 'rgba(240, 246, 255, 0.045)');
        cctx.fillStyle = sheenGrad;
        cctx.fillRect(px, py, tileW, tileH);

        cctx.restore();

        // 8. Refractive glass rim stroke
        cctx.beginPath();
        drawRoundRect(cctx, px, py, tileW, tileH, rClamped);
        var rimGrad = cctx.createLinearGradient(px, py, px + tileW, py + tileH);
        rimGrad.addColorStop(0, 'rgba(255, 255, 255, 0.04)');
        rimGrad.addColorStop(0.35, 'rgba(255, 255, 255, 0.015)');
        rimGrad.addColorStop(0.70, 'rgba(255, 255, 255, 0.02)');
        rimGrad.addColorStop(1, 'rgba(255, 255, 255, 0.08)');
        cctx.lineWidth = 0.8;
        cctx.strokeStyle = rimGrad;
        cctx.stroke();
      }
    }

    this.tileChromeW = w;
    this.tileChromeH = h;
  };

  BentoDiffusionEngine.prototype.render = function (now) {
    if (this.width <= 0 || this.height <= 0) {
      this.resize();
      if (this.width <= 0 || this.height <= 0) return;
    }

    var timeSec = (now - this.startTime) * 0.001;
    this.updateInterpolation(now);
    this.updateSources(timeSec);

    var ctx = this.ctx;
    var w = this.width;
    var h = this.height;
    var aspect = w / h;

    // 1. Calculate Grid Geometry
    var pad = 2.0;
    var gap = 4.0;
    var radius = 8.0;

    var availW = Math.max(0, w - 2.0 * pad);
    var availH = Math.max(0, h - 2.0 * pad);

    var cols, rows, tileW, tileH;
    if (this.cols && this.rows) {
      cols = this.cols;
      rows = this.rows;
      tileW = (availW - (cols - 1) * gap) / cols;
      tileH = (availH - (rows - 1) * gap) / rows;
    } else if (this.cols) {
      cols = this.cols;
      tileW = (availW - (cols - 1) * gap) / cols;
      rows = Math.max(1, Math.round((availH + gap) / (tileW + gap)));
      tileH = (availH - (rows - 1) * gap) / rows;
    } else {
      var targetSize = 68.0;
      cols = Math.max(1, Math.round((availW + gap) / (targetSize + gap)));
      rows = Math.max(1, Math.round((availH + gap) / (targetSize + gap)));
      tileW = (availW - (cols - 1) * gap) / cols;
      tileH = (availH - (rows - 1) * gap) / rows;
    }

    var rClamped = Math.min(radius, tileW * 0.5, tileH * 0.5);

    // 2. Render Continuous Dynamic Atmospheric Diffusion Field across background
    if (this.bgCtx && this.bgImageData) {
      var data = this.bgImageData.data;
      var bgW = this.bgW;
      var bgH = this.bgH;
      var tmp = this.tmpColor;
      var totalBg = bgW * bgH;
      if (!this.tileScalars || this.tileScalars.length < totalBg) {
        this.tileScalars = new Float32Array(totalBg);
      }
      var sIdx = 0;
      for (var gy = 0; gy < bgH; gy++) {
        var gv = gy / (bgH - 1);
        for (var gx = 0; gx < bgW; gx++) {
          var gu = gx / (bgW - 1);
          var sVal = this.sampleScalarField(gu, gv, aspect);
          this.tileScalars[sIdx++] = sVal;
          this.samplePalette(sVal, tmp);
          var pIdx = (gy * bgW + gx) * 4;
          data[pIdx] = Math.round(tmp[0] * 255);
          data[pIdx + 1] = Math.round(tmp[1] * 255);
          data[pIdx + 2] = Math.round(tmp[2] * 255);
          data[pIdx + 3] = 255;
        }
      }
      this.updateDistributionThresholds(this.tileScalars);
      this.bgCtx.putImageData(this.bgImageData, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(this.bgCanvas, 0, 0, w, h);

      // 2.5. Draw single uniform color per tile (eliminates half-and-half diffraction)
      var totalTiles = cols * rows;
      if (!this.tileColors || this.tileColors.length !== totalTiles * 3) {
        this.tileColors = new Float32Array(totalTiles * 3);
        this.tileColorsInitialized = false;
      }

      var tIdx = 0;
      for (var r = 0; r < rows; r++) {
        var py = pad + r * (tileH + gap);
        var v = (py + tileH * 0.5) / h;
        for (var c = 0; c < cols; c++) {
          var px = pad + c * (tileW + gap);
          var u = (px + tileW * 0.5) / w;
          var sVal = this.sampleScalarField(u, v, aspect);
          this.samplePalette(sVal, tmp);
          var cIdx = tIdx * 3;
          if (!this.tileColorsInitialized) {
            this.tileColors[cIdx] = tmp[0];
            this.tileColors[cIdx + 1] = tmp[1];
            this.tileColors[cIdx + 2] = tmp[2];
          } else {
            this.tileColors[cIdx] = lerp(this.tileColors[cIdx], tmp[0], 0.08);
            this.tileColors[cIdx + 1] = lerp(this.tileColors[cIdx + 1], tmp[1], 0.08);
            this.tileColors[cIdx + 2] = lerp(this.tileColors[cIdx + 2], tmp[2], 0.08);
          }

          var cr = Math.round(clamp(this.tileColors[cIdx], 0, 1) * 255);
          var cg = Math.round(clamp(this.tileColors[cIdx + 1], 0, 1) * 255);
          var cb = Math.round(clamp(this.tileColors[cIdx + 2], 0, 1) * 255);

          ctx.fillStyle = 'rgb(' + cr + ',' + cg + ',' + cb + ')';
          ctx.beginPath();
          drawRoundRect(ctx, px, py, tileW, tileH, rClamped);
          ctx.fill();

          tIdx++;
        }
      }
      this.tileColorsInitialized = true;
    } else {
      var pal = this.currentPreset.paletteRgb;
      var bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, rgbStr(pal.base, 1.0));
      bgGrad.addColorStop(1, rgbStr(pal.mid, 1.0));
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);
    }

    // 3. Composite Frosted Glass Stencil Layer (Single Hardware Blit)
    if (!this.tileChromeCanvas || this.tileChromeW !== w || this.tileChromeH !== h) {
      this.bakeTileChrome(w, h, cols, rows, tileW, tileH, gap, pad, rClamped);
    }
    if (this.tileChromeCanvas) {
      ctx.drawImage(this.tileChromeCanvas, 0, 0);
    }
  };

  BentoDiffusionEngine.prototype.start = function () {
    if (this.animId) return;
    var self = this;
    var frameInterval = 1000 / (self.targetFps || 12);
    var lastFrameTime = performance.now();

    function loop(now) {
      self.animId = requestAnimationFrame(loop);
      var delta = now - lastFrameTime;
      if (delta >= frameInterval) {
        lastFrameTime = now - (delta % frameInterval);
        self.render(now);
      }
    }
    this.animId = requestAnimationFrame(loop);
  };

  BentoDiffusionEngine.prototype.stop = function () {
    if (this.animId) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
  };

  BentoDiffusionEngine.prototype.destroy = function () {
    this.stop();
    this.canvas = null;
    this.ctx = null;
    this.tileChromeCanvas = null;
    this.bgCanvas = null;
    this.bgCtx = null;
  };

  return {
    PRESETS: PRESETS,
    create: function (canvas, options) {
      return new BentoDiffusionEngine(canvas, options);
    }
  };
}));
