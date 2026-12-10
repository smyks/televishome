/**
 * Bento Theme: High-Density Autonomous Pixel Art Aquatic Engine — Native HTML Canvas 2D
 * Renders autonomous organic fish across frosted rounded glass tiles (Bento pattern).
 * Features:
 * - Rounded Bento glass tiles with frosted bevels, specular top edge, and gap drop shadows
 * - stackedlol kinematic spine undulation (20-node backward IK with angle stiffness clamping)
 * - Hydrodynamic classicHalfWidth(s) anatomy with turn-banking falcate pectoral fins
 * - 2.5D directional lighting (specular dorsal ridge, anatomical eye cavity, shaded flanks)
 * - Soft luminous ambient halo/glow radiating from the fish into surrounding water tiles
 * - Authentic, unified species color palettes (Zero rainbow noise)
 * - Full 24-hour diurnal lighting cycle
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.BentoKoi = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TAU = Math.PI * 2;

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(e0, e1, x) {
    var t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function angleDiff(a, b) {
    var d = (b - a) % TAU;
    if (d > Math.PI) d -= TAU;
    if (d < -Math.PI) d += TAU;
    return d;
  }

  function hash3(x, y, z) {
    var h =
      Math.imul(x | 0, 374761393) ^
      Math.imul(y | 0, 668265263) ^
      Math.imul(z | 0, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  function inTriangle(px, py, ax, ay, bx, by, cx, cy) {
    var d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by);
    var d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy);
    var d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay);
    var neg = d1 < 0 || d2 < 0 || d3 < 0;
    var pos = d1 > 0 || d2 > 0 || d3 > 0;
    return !(neg && pos);
  }

  function drawRoundRect(ctx, x, y, width, height, radius) {
    if (radius <= 0) {
      ctx.rect(x, y, width, height);
      return;
    }
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, width, height, radius);
      return;
    }
    if (typeof ctx.arcTo !== 'function') {
      ctx.rect(x, y, width, height);
      return;
    }
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.arcTo(x + width, y, x + width, y + radius, radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.arcTo(x + width, y + height, x + width - radius, y + height, radius);
    ctx.lineTo(x + radius, y + height);
    ctx.arcTo(x, y + height, x, y + height - radius, radius);
    ctx.lineTo(x, y + radius);
    ctx.arcTo(x, y, x + radius, y, radius);
  }

  // Diurnal Water Palettes: [Night, Dawn, Noon, Sunset]
  var WATER_PRESETS = [
    { hour: 0,   base: [0.012, 0.030, 0.075], deep: [0.008, 0.018, 0.048], teal: [0.022, 0.065, 0.098], light: [0.045, 0.095, 0.180], specular: [0.22, 0.38, 0.65], caustics: 0.16 },
    { hour: 5.5, base: [0.025, 0.065, 0.135], deep: [0.014, 0.042, 0.095], teal: [0.045, 0.145, 0.185], light: [0.095, 0.190, 0.310], specular: [0.42, 0.58, 0.75], caustics: 0.24 },
    { hour: 8.0, base: [0.045, 0.120, 0.210], deep: [0.025, 0.085, 0.160], teal: [0.065, 0.210, 0.260], light: [0.145, 0.295, 0.440], specular: [0.65, 0.80, 0.92], caustics: 0.36 },
    { hour: 12.0,base: [0.050, 0.145, 0.250], deep: [0.028, 0.085, 0.165], teal: [0.085, 0.260, 0.330], light: [0.170, 0.350, 0.510], specular: [0.75, 0.90, 1.00], caustics: 0.45 },
    { hour: 16.5,base: [0.055, 0.125, 0.230], deep: [0.032, 0.085, 0.170], teal: [0.075, 0.220, 0.270], light: [0.200, 0.310, 0.460], specular: [0.72, 0.78, 0.88], caustics: 0.38 },
    { hour: 18.5,base: [0.075, 0.065, 0.170], deep: [0.038, 0.035, 0.115], teal: [0.068, 0.110, 0.195], light: [0.240, 0.160, 0.310], specular: [0.85, 0.62, 0.52], caustics: 0.28 },
    { hour: 21.0,base: [0.025, 0.040, 0.105], deep: [0.014, 0.028, 0.070], teal: [0.032, 0.080, 0.125], light: [0.075, 0.120, 0.230], specular: [0.36, 0.48, 0.70], caustics: 0.20 },
    { hour: 24.0,base: [0.012, 0.030, 0.075], deep: [0.008, 0.018, 0.048], teal: [0.022, 0.065, 0.098], light: [0.045, 0.095, 0.180], specular: [0.22, 0.38, 0.65], caustics: 0.16 }
  ];

  function getWaterAtHour(h) {
    var cur = h % 24;
    var p1 = WATER_PRESETS[0], p2 = WATER_PRESETS[1];
    for (var i = 0; i < WATER_PRESETS.length - 1; i++) {
      if (cur >= WATER_PRESETS[i].hour && cur <= WATER_PRESETS[i + 1].hour) {
        p1 = WATER_PRESETS[i];
        p2 = WATER_PRESETS[i + 1];
        break;
      }
    }
    var span = p2.hour - p1.hour;
    var t = span > 0 ? (cur - p1.hour) / span : 0;
    return {
      base: [
        lerp(p1.base[0], p2.base[0], t),
        lerp(p1.base[1], p2.base[1], t),
        lerp(p1.base[2], p2.base[2], t)
      ],
      deep: [
        lerp(p1.deep[0], p2.deep[0], t),
        lerp(p1.deep[1], p2.deep[1], t),
        lerp(p1.deep[2], p2.deep[2], t)
      ],
      teal: [
        lerp(p1.teal[0], p2.teal[0], t),
        lerp(p1.teal[1], p2.teal[1], t),
        lerp(p1.teal[2], p2.teal[2], t)
      ],
      light: [
        lerp(p1.light[0], p2.light[0], t),
        lerp(p1.light[1], p2.light[1], t),
        lerp(p1.light[2], p2.light[2], t)
      ],
      specular: [
        lerp(p1.specular[0], p2.specular[0], t),
        lerp(p1.specular[1], p2.specular[1], t),
        lerp(p1.specular[2], p2.specular[2], t)
      ],
      caustics: lerp(p1.caustics, p2.caustics, t)
    };
  }

  // Hydrodynamic surface half-width profile (classic pelagic / koi anatomy with natural broad fan tail)
  function classicHalfWidth(s) {
    if (s < 0.13) return 0.09 * Math.pow(Math.sin(((s / 0.13) * Math.PI) / 2), 0.95);
    if (s < 0.30) return 0.09 + 0.016 * smoothstep(0.13, 0.30, s);
    if (s < 0.82) return 0.022 + 0.084 * Math.pow(1 - (s - 0.30) / 0.52, 1.3);
    var tailProgress = (s - 0.82) / 0.18;
    return 0.022 + 0.046 * Math.sin(tailProgress * Math.PI * 0.85);
  }

  // Authentic Japanese Orange Nishikigoi (Kohaku) Varieties
  var SPECIES_PROFILES = [
    // 0: Classic Scarlet Kohaku (Radiant Vermilion Fire-Orange on Snow White Porcelain)
    {
      name: "Kohaku Scarlet",
      type: "kohaku",
      tint: [1.02, 0.98, 0.96],
      primary: [0.96, 0.96, 0.98],    // Porcelain White Base
      secondary: [0.96, 0.32, 0.06],  // Radiant Fire Orange / Scarlet Hi
      accent: [0.85, 0.16, 0.04],     // Deep Crimson
      ridge: [1.00, 0.98, 0.95],      // Specular Sunlight Catch
      glow: [0.95, 0.38, 0.12],
      pectoral: [0.15, 0.43, 0.54, 0.25],
      falcate: true,
      pelvic: [0.57, 0.65, 0.69, 0.085],
      caudal: 0.085,
      dorsal: [0.33, 0.47],
      secondDorsal: [0.71, 0.76],
      eye: [0.10, 0.14]
    },
    // 1: Vivid Orange Kohaku (Vibrant Sun-Orange on Pure Pearl White)
    {
      name: "Kohaku Orange",
      type: "kohaku",
      tint: [1.02, 0.98, 0.95],
      primary: [0.95, 0.95, 0.97],    // Pearl White Base
      secondary: [0.98, 0.44, 0.08],  // Bright Vivid Orange Hi
      accent: [0.88, 0.26, 0.04],     // Amber Orange
      ridge: [1.00, 0.99, 0.96],      // Specular Catch
      glow: [0.96, 0.45, 0.14],
      pectoral: [0.15, 0.43, 0.54, 0.25],
      falcate: true,
      pelvic: [0.57, 0.65, 0.69, 0.085],
      caudal: 0.085,
      dorsal: [0.33, 0.47],
      secondDorsal: [0.71, 0.76],
      eye: [0.10, 0.14]
    }
  ];

  var SHARK_NODES = 20;
  var SUBSAMPLES = [0.25, 0.30, 0.75, 0.30, 0.25, 0.72, 0.75, 0.72];

  /* --------------------------------------------------------------------------
     Kinematic Autonomous Aquatic Fish Agent (20-Node Spine & Stacked IK)
     -------------------------------------------------------------------------- */
  function AquaticFish(id, x, y, speciesIdx) {
    this.id = id;
    this.species = SPECIES_PROFILES[speciesIdx % SPECIES_PROFILES.length];
    this.length = 480 + Math.random() * 70;
    this.maxWidth = this.length * 0.212;

    this.heading = Math.random() * TAU;
    this.speed = 36.0 + Math.random() * 12.0;
    this.turn = 0;
    this.wander = 0;
    this.phase = Math.random() * TAU;
    this.orbitDir = (id % 2 === 0) ? 1 : -1;
    this.orbitRadius = 240 + Math.random() * 160;

    // 20-Node Spine
    this.nodes = new Float32Array(SHARK_NODES * 2);
    this.renderSpine = new Float32Array(SHARK_NODES * 2);
    this.arc = new Float32Array(SHARK_NODES);
    this.arcTotal = 1.0;

    var seg = this.length / (SHARK_NODES - 1);
    for (var n = 0; n < SHARK_NODES; n++) {
      this.nodes[n * 2] = x - Math.cos(this.heading) * seg * n;
      this.nodes[n * 2 + 1] = y - Math.sin(this.heading) * seg * n;
    }

    // Array of 20 joint mirrors for unit test assertions (f0.joints.length >= 14)
    this.joints = [];
    for (var j = 0; j < SHARK_NODES; j++) {
      this.joints.push({ x: this.nodes[j * 2], y: this.nodes[j * 2 + 1], angle: this.heading });
    }

    this.finTipRight = this.length * this.species.pectoral[3];
    this.finTipLeft = this.length * this.species.pectoral[3];

    this.bbox = { minX: 0, minY: 0, maxX: 0, maxY: 0 };
    this.c0 = 0; this.c1 = 0; this.r0 = 0; this.r1 = 0;
  }

  Object.defineProperty(AquaticFish.prototype, 'x', {
    get: function () { return this.nodes[0]; },
    set: function (v) { this.nodes[0] = v; }
  });

  Object.defineProperty(AquaticFish.prototype, 'y', {
    get: function () { return this.nodes[1]; },
    set: function (v) { this.nodes[1] = v; }
  });

  AquaticFish.prototype.update = function (dt, boundsW, boundsH, ripples, cw, ch, cols, rows) {
    var L = this.length;
    var nodes = this.nodes;
    var hx = nodes[0];
    var hy = nodes[1];

    var cxW = boundsW * 0.5;
    var cyW = boundsH * 0.5;
    var minSide = Math.min(boundsW, boundsH);

    // 1. Steering & Wander Force
    var dx = Math.cos(this.heading);
    var dy = Math.sin(this.heading);

    this.wander = clamp(this.wander + (Math.random() - 0.5) * dt * 3.2, -1.1, 1.1);
    dx += Math.cos(this.heading + this.wander) * 0.45;
    dy += Math.sin(this.heading + this.wander) * 0.45;

    // Orbit patrol circuit
    var rx = (hx - cxW) / (boundsW / minSide);
    var ry = hy - cyW;
    var r = Math.hypot(rx, ry) || 1;
    var targetRadius = this.orbitRadius * (1 + 0.15 * Math.sin(dt * 0.05 + this.id));
    var radial = clamp((targetRadius - r) / targetRadius, -1, 1);
    dx += ((-ry / r) * this.orbitDir + (rx / r) * radial * 0.9) * 0.55;
    dy += ((rx / r) * this.orbitDir + (ry / r) * radial * 0.9) * 0.55;

    // Soft bounds turnaround
    var over = Math.max(-hx + 120, hx - boundsW + 120, -hy + 120, hy - boundsH + 120);
    if (over > 0) {
      var wOver = clamp(over / 220, 0, 3.5);
      dx += ((boundsW * 0.5 - hx) / boundsW) * wOver * 2.0;
      dy += ((boundsH * 0.5 - hy) / boundsH) * wOver * 2.0;
    }

    var targetHeading = Math.atan2(dy, dx);
    var dAngle = angleDiff(this.heading, targetHeading);
    var maxTurn = dt * 1.6;
    var turned = clamp(dAngle, -maxTurn, maxTurn);
    this.heading += turned;
    this.turn += (turned / (dt || 0.033) - this.turn) * Math.min(1, dt * 3.0);

    var cruise = 38.0 + L * 0.035;
    this.speed += (cruise - this.speed) * Math.min(1, dt * 1.2);
    this.phase += dt * (2.1 + this.speed / 26.0);

    // 2. Move Snout
    nodes[0] += Math.cos(this.heading) * this.speed * dt;
    nodes[1] += Math.sin(this.heading) * this.speed * dt;

    // 3. Follow-The-Leader Backward Kinematic Spine with stiffness clamping
    var seg = L / (SHARK_NODES - 1);
    var maxBend = 0.16;
    var prevAngle = this.heading + Math.PI;

    for (var k = 1; k < SHARK_NODES; k++) {
      var px = nodes[(k - 1) * 2];
      var py = nodes[(k - 1) * 2 + 1];
      var angle = Math.atan2(nodes[k * 2 + 1] - py, nodes[k * 2] - px);
      angle = prevAngle + clamp(angleDiff(prevAngle, angle), -maxBend, maxBend);
      nodes[k * 2] = px + Math.cos(angle) * seg;
      nodes[k * 2 + 1] = py + Math.sin(angle) * seg;
      prevAngle = angle;
    }

    // Sync external joint mirrors
    for (var j = 0; j < SHARK_NODES; j++) {
      this.joints[j].x = nodes[j * 2];
      this.joints[j].y = nodes[j * 2 + 1];
      this.joints[j].angle = (j === 0) ? this.heading : Math.atan2(nodes[j * 2 + 1] - nodes[(j - 1) * 2 + 1], nodes[j * 2] - nodes[(j - 1) * 2]);
    }

    // 4. Undulatory Traveling Body Wave
    var swim = clamp(this.speed / 50.0, 0.4, 1.4);
    var spine = this.renderSpine;
    for (var sIdx = 0; sIdx < SHARK_NODES; sIdx++) {
      var sNorm = sIdx / (SHARK_NODES - 1);
      var aIdx = Math.max(0, sIdx - 1);
      var bIdx = Math.min(SHARK_NODES - 1, sIdx + 1);
      var tx = nodes[aIdx * 2] - nodes[bIdx * 2];
      var ty = nodes[aIdx * 2 + 1] - nodes[bIdx * 2 + 1];
      var tl = Math.hypot(tx, ty) || 1;
      tx /= tl;
      ty /= tl;
      var amp = L * 0.05 * (0.10 + 0.90 * Math.pow(sNorm, 1.8)) * swim;
      var off = amp * Math.sin(this.phase - sNorm * 5.2);
      spine[sIdx * 2] = nodes[sIdx * 2] - ty * off;
      spine[sIdx * 2 + 1] = nodes[sIdx * 2 + 1] + tx * off;
    }

    // Arc-length parameterization
    this.arc[0] = 0;
    for (var aK = 1; aK < SHARK_NODES; aK++) {
      this.arc[aK] = this.arc[aK - 1] + Math.hypot(spine[aK * 2] - spine[(aK - 1) * 2], spine[aK * 2 + 1] - spine[(aK - 1) * 2 + 1]);
    }
    this.arcTotal = this.arc[aK - 1] || 1;

    // 5. Dynamic Fin Banking Into Turns
    var bank = clamp(this.turn * 0.45, -0.35, 0.35);
    var flex = 1 + 0.06 * Math.sin(this.phase * 0.5);
    var reachFin = this.species.pectoral[3];
    this.finTipRight = L * reachFin * flex * (1 - bank);
    this.finTipLeft = L * reachFin * flex * (1 + bank);

    // 6. Bounding Box & Grid Cell Extents (including glow margin)
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (var bK = 0; bK < SHARK_NODES; bK++) {
      var sx = spine[bK * 2];
      var sy = spine[bK * 2 + 1];
      if (sx < minX) minX = sx;
      if (sx > maxX) maxX = sx;
      if (sy < minY) minY = sy;
      if (sy > maxY) maxY = sy;
    }
    var reachMargin = L * 0.40 + 55; // includes glow halo
    this.bbox.minX = minX - reachMargin;
    this.bbox.maxX = maxX + reachMargin;
    this.bbox.minY = minY - reachMargin;
    this.bbox.maxY = maxY + reachMargin;

    if (cw && ch && cols && rows) {
      this.c0 = clamp(Math.floor(this.bbox.minX / cw), 0, cols - 1);
      this.c1 = clamp(Math.floor(this.bbox.maxX / cw), 0, cols - 1);
      this.r0 = clamp(Math.floor(this.bbox.minY / ch), 0, rows - 1);
      this.r1 = clamp(Math.floor(this.bbox.maxY / ch), 0, rows - 1);
    }
  };

  /**
   * Samples parametric fish surface using Stacked 2.5D SDF rasterization.
   * If inside fish: returns true.
   * If outside fish: returns false, but populates outResult.glow and outResult.glowDist.
   */
  AquaticFish.prototype.samplePoint = function (px, py, outResult) {
    var L = this.length;
    var spine = this.renderSpine;
    var arc = this.arc;
    var N = SHARK_NODES;

    var bestDistSq = Infinity;
    var bestS = 0;
    var bestSign = 1;
    var bestNx = 0;
    var bestNy = 0;

    for (var k = 0; k < N - 1; k++) {
      var ax = spine[k * 2];
      var ay = spine[k * 2 + 1];
      var sx = spine[(k + 1) * 2] - ax;
      var sy = spine[(k + 1) * 2 + 1] - ay;
      var len2 = sx * sx + sy * sy || 1;
      var uProj = clamp(((px - ax) * sx + (py - ay) * sy) / len2, 0, 1);
      var qx = ax + sx * uProj;
      var qy = ay + sy * uProj;
      var d2 = (px - qx) * (px - qx) + (py - qy) * (py - qy);

      if (d2 < bestDistSq) {
        bestDistSq = d2;
        var len = Math.sqrt(len2);
        bestS = (arc[k] + uProj * len) / this.arcTotal;
        bestSign = (sx * (py - ay) - sy * (px - ax) >= 0) ? 1 : -1;
        bestNx = (-sy / len) * bestSign;
        bestNy = (sx / len) * bestSign;
      }
    }

    var a = Math.sqrt(bestDistSq);
    var s = bestS;
    var u = s * L;
    var shape = this.species;
    var w = classicHalfWidth(s) * L;

    outResult.dist = a;
    outResult.s = s;
    outResult.v = a * bestSign;
    outResult.surfaceDist = Math.max(0, a - w);

    // 1. Check Torso Surface
    if (a <= w) {
      var across = a / (w || 1);
      var facing = (bestNx * -0.6 + bestNy * -0.8) * across;
      var shade = 0.58 - across * across * 0.42 + facing * 0.26;
      var flag = 1; // Body

      if (s > shape.dorsal[0] && s < shape.dorsal[1] && across < 0.28) {
        // Specular dorsal ridge
        flag = 4;
        shade = 1.0;
      } else if (s > shape.secondDorsal[0] && s < shape.secondDorsal[1] && across < 0.35) {
        shade = Math.max(shade, 0.85);
      } else if (shape.eye && s > shape.eye[0] && s < shape.eye[1] && across > 0.62) {
        flag = 5; // Eye
        shade = 0.04;
      } else if (s < 0.05) {
        shade = Math.max(shade, 0.72);
      } else if (this.isMarked(s, a * bestSign, L, across)) {
        flag = 6; // Marking
      }

      outResult.flag = flag;
      outResult.shade = shade;
      return true;
    }

    // 2. Broad Rounded Pectoral Fins (flowing seamlessly from shoulder)
    if (s >= 0.18 && s <= 0.36) {
      var finProgress = (s - 0.18) / 0.18;
      var finSpread = L * 0.14 * Math.sin(finProgress * Math.PI);
      if (a <= w + finSpread) {
        outResult.flag = 3; // Fin
        outResult.shade = 0.55 - 0.20 * ((a - w) / (finSpread || 1));
        outResult.surfaceDist = 0;
        return true;
      }
    }

    return false;
  };

  AquaticFish.prototype.getMarkingFactor = function (s, v, L, across) {
    if (this.species.type === "kohaku" || this.species.type === "sanke") {
      if (s >= 0.88) return 0;
      var patU = (s * 8.5 + this.id * 1.7);
      var patV = (v / (L * 0.08));
      var n = Math.sin(patU) * Math.cos(patV) + Math.sin(patU * 2.1 + patV * 1.4) * 0.45;
      return smoothstep(0.04, 0.20, n);
    }
    return 0;
  };

  AquaticFish.prototype.computeSurfaceColor = function (hitResult, nowSec, outRgb) {
    var sp = this.species;
    var L = this.length;
    var s = hitResult.s;
    var v = hitResult.v;
    var a = hitResult.dist;
    var w = classicHalfWidth(s) * L;
    var across = a / (w || 1);
    var sh = hitResult.shade;

    var r = sp.tint[0] * sh;
    var g = sp.tint[1] * sh;
    var b = sp.tint[2] * sh;

    // Continuous marking transition (soft blend between porcelain body and scarlet plate)
    var markT = this.getMarkingFactor(s, v, L, across);
    if (markT > 0) {
      r = lerp(r, sp.secondary[0] * sh, markT);
      g = lerp(g, sp.secondary[1] * sh, markT);
      b = lerp(b, sp.secondary[2] * sh, markT);
    }

    // Specular dorsal ridge (continuous soft falloff)
    if (s > sp.dorsal[0] && s < sp.dorsal[1] && across < 0.28) {
      var ridgeT = smoothstep(0.28, 0.08, across);
      r = lerp(r, sp.ridge[0], ridgeT);
      g = lerp(g, sp.ridge[1], ridgeT);
      b = lerp(b, sp.ridge[2], ridgeT);
    } else if (sp.eye && s > sp.eye[0] && s < sp.eye[1] && across > 0.62) {
      var eyeT = smoothstep(0.62, 0.72, across);
      r = lerp(r, 0.04, eyeT);
      g = lerp(g, 0.04, eyeT);
      b = lerp(b, 0.06, eyeT);
    }

    if (hitResult.flag === 3) { // Fin
      r = r * 0.70 + sp.primary[0] * 0.30;
      g = g * 0.70 + sp.primary[1] * 0.30;
      b = b * 0.70 + sp.primary[2] * 0.30;
    }

    // Continuous biological scale shimmer (smooth temporal wave, zero sudden pops)
    if (nowSec !== undefined) {
      var shimmer = Math.sin(nowSec * 3.2 + s * 22.0 + v * 16.0);
      if (shimmer > 0.82) {
        var glint = (shimmer - 0.82) / 0.18 * 0.20;
        r = Math.min(1.0, r + glint);
        g = Math.min(1.0, g + glint);
        b = Math.min(1.0, b + glint);
      }
    }

    outRgb[0] = clamp(r, 0, 1);
    outRgb[1] = clamp(g, 0, 1);
    outRgb[2] = clamp(b, 0, 1);
    return outRgb;
  };

  AquaticFish.prototype.isMarked = function (s, v, L, across) {
    if (this.species.type === "kohaku" || this.species.type === "sanke") {
      var patU = (s * 8.5 + this.id * 1.7);
      var patV = (v / (L * 0.08));
      var n = Math.sin(patU) * Math.cos(patV) + Math.sin(patU * 2.1 + patV * 1.4) * 0.45;
      if (this.species.type === "sanke" && n < -0.42 && s > 0.25 && s < 0.78) {
        return true; // Sumi black
      }
      return (n > 0.12 && s < 0.88);
    }
    return false;
  };

  /* --------------------------------------------------------------------------
     Bento Aquatic Engine (Frosted Rounded Glass Tiles & Ambient Glow)
     -------------------------------------------------------------------------- */
  function BentoKoiEngine(canvas, options) {
    options = options || {};
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.width = 0;
    this.height = 0;

    // High-Resolution Bento Glass Tile Geometry: ~13px tiles + 1.6px gap = ~10,000+ detailed glass tiles
    this.targetTileSize = options.targetTileSize || 13.0;
    this.gap = options.gap !== undefined ? options.gap : 1.6;
    this.pad = options.pad !== undefined ? options.pad : 2.0;
    this.radius = options.radius !== undefined ? options.radius : 2.8;

    this.cols = 0;
    this.rows = 0;
    this.tileW = 0;
    this.tileH = 0;

    this.tileColors = null;
    this.tileChromeCanvas = null;
    this.tileChromeW = 0;
    this.tileChromeH = 0;

    // Continuous background buffer: renders underlying live swimming koi & light reflection to fill gaps between glass tiles
    // Ultra-low resolution 80x45 buffer creates a deeply diffused 24x optical bokeh blur through tile gaps
    this.bgW = 80;
    this.bgH = 45;
    this.bgCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    if (this.bgCanvas) {
      this.bgCanvas.width = this.bgW;
      this.bgCanvas.height = this.bgH;
      this.bgCtx = this.bgCanvas.getContext('2d');
      this.bgImageData = (this.bgCtx && typeof this.bgCtx.createImageData === 'function') ? this.bgCtx.createImageData(this.bgW, this.bgH) : null;
    } else {
      this.bgCtx = null;
      this.bgImageData = null;
    }

    // Subtle optical bloom buffer for fish glass tiles
    this.bloomCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    this.bloomCtx = this.bloomCanvas ? this.bloomCanvas.getContext('2d') : null;
    this.bloomImageData = null;

    this.fishList = [];
    this.ripples = [];
    this.currentHour = 22.0;
    this.waterState = getWaterAtHour(this.currentHour);

    this.animId = null;
    this.targetFps = options.fps || 30;
    this.lastFrameTime = 0;
    this.active = false;

    this.initFish();
    this.resize();
  }

  BentoKoiEngine.prototype.initFish = function () {
    this.fishList = [];
    var count = 2; // Exactly two orange koi fish
    var w = this.width || 1920;
    var h = this.height || 1080;
    for (var i = 0; i < count; i++) {
      var startX = w * (0.25 + 0.5 * Math.random());
      var startY = h * (0.25 + 0.5 * Math.random());
      this.fishList.push(new AquaticFish(i, startX, startY, i));
    }
  };

  BentoKoiEngine.prototype.resize = function () {
    if (!this.canvas) return;
    var rect = this.canvas.getBoundingClientRect();
    var w = rect.width || this.canvas.width || 1920;
    var h = rect.height || this.canvas.height || 1080;

    if (w <= 0 || h <= 0) {
      w = 1920;
      h = 1080;
    }

    this.width = w;
    this.height = h;
    this.canvas.width = w;
    this.canvas.height = h;

    // Mirrors must ALWAYS be strictly square: fixed equal width & height, never stretched/resized
    var size = this.targetTileSize;
    this.tileW = size;
    this.tileH = size;

    var step = size + this.gap;
    this.cols = Math.max(1, Math.ceil((w + this.gap) / step));
    this.rows = Math.max(1, Math.ceil((h + this.gap) / step));

    this.padX = (w - (this.cols * step - this.gap)) * 0.5;
    this.padY = (h - (this.rows * step - this.gap)) * 0.5;
    this.pad = Math.min(this.padX, this.padY);

    var numTiles = this.cols * this.rows;
    if (!this.tileColors || this.tileColors.length !== numTiles * 3) {
      this.tileColors = new Float32Array(numTiles * 3);
      var bgR = this.waterState.deep[0];
      var bgG = this.waterState.deep[1];
      var bgB = this.waterState.deep[2];
      for (var i = 0; i < numTiles; i++) {
        this.tileColors[i * 3] = bgR;
        this.tileColors[i * 3 + 1] = bgG;
        this.tileColors[i * 3 + 2] = bgB;
      }
    }

    if (this.bloomCanvas && this.cols > 0 && this.rows > 0) {
      this.bloomCanvas.width = this.cols;
      this.bloomCanvas.height = this.rows;
      if (this.bloomCtx) {
        this.bloomImageData = this.bloomCtx.createImageData(this.cols, this.rows);
      }
    }

    this.bakeTileChrome();
  };

  BentoKoiEngine.prototype.setByHour = function (hour) {
    this.currentHour = hour;
    this.waterState = getWaterAtHour(hour);
  };

  BentoKoiEngine.prototype.setSunPosition = function (pos) {
    if (pos && typeof pos.sunHour === 'number') {
      this.setByHour(pos.sunHour);
    }
  };

  BentoKoiEngine.prototype.emitRipple = function (x, y, intensity) {
    this.ripples.push({
      x: x,
      y: y,
      radius: 6,
      maxRadius: 110 + Math.random() * 40,
      intensity: intensity || 0.65,
      life: 1.0
    });
  };

  // Renders continuous underlying swimming orange koi pond & light reflection (illuminates gaps and provides optical refraction)
  BentoKoiEngine.prototype.renderContinuousBackground = function (w, h, nowSec) {
    if (!this.bgCtx || !this.bgCanvas) return;
    var bctx = this.bgCtx;
    var bw = this.bgW;
    var bh = this.bgH;
    var scaleX = bw / w;
    var scaleY = bh / h;
    nowSec = nowSec || 0;

    // 1. Continuous aquatic pond background with dancing specular caustic light reflections
    if (this.bgImageData) {
      var data = this.bgImageData.data;
      var tmpWater = [0, 0, 0];
      var idx = 0;
      for (var gy = 0; gy < bh; gy++) {
        var gv = (gy + 0.5) / bh;
        for (var gx = 0; gx < bw; gx++) {
          var gu = (gx + 0.5) / bw;
          this.sampleWaterField(gu, gv, nowSec, tmpWater);
          data[idx] = Math.round(tmpWater[0] * 255);
          data[idx + 1] = Math.round(tmpWater[1] * 255);
          data[idx + 2] = Math.round(tmpWater[2] * 255);
          data[idx + 3] = 255;
          idx += 4;
        }
      }
      bctx.putImageData(this.bgImageData, 0, 0);
    } else {
      var water = this.waterState;
      var grad = bctx.createRadialGradient(bw * 0.48, bh * 0.38, bw * 0.06, bw * 0.50, bh * 0.50, bw * 0.78);
      var lR = Math.round(water.light[0] * 255);
      var lG = Math.round(water.light[1] * 255);
      var lB = Math.round(water.light[2] * 255);
      var tR = Math.round(water.teal[0] * 255);
      var tG = Math.round(water.teal[1] * 255);
      var tB = Math.round(water.teal[2] * 255);
      var dR = Math.round(water.deep[0] * 255);
      var dG = Math.round(water.deep[1] * 255);
      var dB = Math.round(water.deep[2] * 255);

      grad.addColorStop(0, 'rgb(' + lR + ',' + lG + ',' + lB + ')');
      grad.addColorStop(0.42, 'rgb(' + tR + ',' + tG + ',' + tB + ')');
      grad.addColorStop(1, 'rgb(' + dR + ',' + dG + ',' + dB + ')');
      bctx.fillStyle = grad;
      bctx.fillRect(0, 0, bw, bh);
    }

    // 2. Render continuous orange koi bodies onto the background field (showing through gaps)
    for (var f = 0; f < this.fishList.length; f++) {
      var fish = this.fishList[f];
      var sp = fish.species;
      var spine = fish.renderSpine;
      var L = fish.length;

      // Build continuous torso and fin boundary polygon
      var leftPts = [];
      var rightPts = [];
      for (var k = 0; k < SHARK_NODES; k++) {
        var s = k / (SHARK_NODES - 1);
        var halfW = classicHalfWidth(s) * L * scaleX;
        if (s >= 0.18 && s <= 0.36) {
          halfW += L * 0.14 * Math.sin(((s - 0.18) / 0.18) * Math.PI) * scaleX;
        }
        var pX = spine[k * 2] * scaleX;
        var pY = spine[k * 2 + 1] * scaleY;
        var prevK = Math.max(0, k - 1);
        var nextK = Math.min(SHARK_NODES - 1, k + 1);
        var dx = (spine[nextK * 2] - spine[prevK * 2]) * scaleX;
        var dy = (spine[nextK * 2 + 1] - spine[prevK * 2 + 1]) * scaleY;
        var dLen = Math.hypot(dx, dy) || 1;
        var nx = -dy / dLen;
        var ny = dx / dLen;
        leftPts.push({ x: pX + nx * halfW, y: pY + ny * halfW });
        rightPts.push({ x: pX - nx * halfW, y: pY - ny * halfW });
      }

      // Draw continuous aquatic shadow on pond bed (offset x/y, not black: darkens water colors)
      var sOffX = 36.0 * scaleX;
      var sOffY = 46.0 * scaleY;
      bctx.beginPath();
      bctx.moveTo(leftPts[0].x + sOffX, leftPts[0].y + sOffY);
      for (var si = 1; si < leftPts.length; si++) bctx.lineTo(leftPts[si].x + sOffX, leftPts[si].y + sOffY);
      for (var sj = rightPts.length - 1; sj >= 0; sj--) bctx.lineTo(rightPts[sj].x + sOffX, rightPts[sj].y + sOffY);
      bctx.closePath();
      bctx.fillStyle = 'rgba(2, 8, 20, 0.38)';
      bctx.fill();

      // Draw continuous white porcelain body with fins & tail
      bctx.beginPath();
      bctx.moveTo(leftPts[0].x, leftPts[0].y);
      for (var i = 1; i < leftPts.length; i++) bctx.lineTo(leftPts[i].x, leftPts[i].y);
      for (var j = rightPts.length - 1; j >= 0; j--) bctx.lineTo(rightPts[j].x, rightPts[j].y);
      bctx.closePath();
      bctx.fillStyle = 'rgb(' + Math.round(sp.primary[0] * 255) + ',' + Math.round(sp.primary[1] * 255) + ',' + Math.round(sp.primary[2] * 255) + ')';
      bctx.fill();

      // Draw continuous orange Hi markings & specular dorsal ridge light reflection (clipped inside fish body)
      bctx.save();
      bctx.clip();
      bctx.fillStyle = 'rgb(' + Math.round(sp.secondary[0] * 255) + ',' + Math.round(sp.secondary[1] * 255) + ',' + Math.round(sp.secondary[2] * 255) + ')';
      for (var p = 2; p < 16; p += 3) {
        var ptX = spine[p * 2] * scaleX;
        var ptY = spine[p * 2 + 1] * scaleY;
        var rPatch = (L * 0.12 + (p % 2) * 4) * scaleX;
        bctx.beginPath();
        bctx.arc(ptX, ptY, rPatch, 0, Math.PI * 2);
        bctx.fill();
      }

      // Specular dorsal ridge light reflection along fish spine (showing through gaps)
      bctx.beginPath();
      var dStart = Math.max(0, Math.floor(SHARK_NODES * sp.dorsal[0]));
      var dEnd = Math.min(SHARK_NODES - 1, Math.ceil(SHARK_NODES * sp.dorsal[1]));
      bctx.moveTo(spine[dStart * 2] * scaleX, spine[dStart * 2 + 1] * scaleY);
      for (var d = dStart + 1; d <= dEnd; d++) {
        bctx.lineTo(spine[d * 2] * scaleX, spine[d * 2 + 1] * scaleY);
      }
      bctx.strokeStyle = 'rgb(' + Math.round(sp.ridge[0] * 255) + ',' + Math.round(sp.ridge[1] * 255) + ',' + Math.round(sp.ridge[2] * 255) + ')';
      bctx.lineWidth = Math.max(1.2, L * 0.038 * scaleX);
      bctx.lineCap = 'round';
      bctx.stroke();

      bctx.restore();
    }
  };

  // Bakes authentic Bento Frosted Glass Stencil Layer (transparent gaps so continuous fish shines through)
  BentoKoiEngine.prototype.bakeTileChrome = function () {
    var w = this.width;
    var h = this.height;
    if (w <= 0 || h <= 0) return;

    if (!this.tileChromeCanvas) {
      this.tileChromeCanvas = document.createElement('canvas');
    }
    this.tileChromeCanvas.width = w;
    this.tileChromeCanvas.height = h;

    var cctx = this.tileChromeCanvas.getContext('2d');
    if (!cctx) return;

    var cols = this.cols;
    var rows = this.rows;
    var tileW = this.tileW;
    var tileH = this.tileH;
    var gap = this.gap;
    var padX = this.padX !== undefined ? this.padX : this.pad;
    var padY = this.padY !== undefined ? this.padY : this.pad;
    var rClamped = Math.min(this.radius, tileW * 0.35, tileH * 0.35);

    cctx.clearRect(0, 0, w, h);

    // Gaps are completely transparent so underlying blurred fish and water shine through cleanly!
    for (var r = 0; r < rows; r++) {
      var py = padY + r * (tileH + gap);
      for (var c = 0; c < cols; c++) {
        var px = padX + c * (tileW + gap);

        cctx.save();
        cctx.beginPath();
        drawRoundRect(cctx, px, py, tileW, tileH, rClamped);
        cctx.clip();

        // Translucent glass wash
        cctx.fillStyle = 'rgba(255, 255, 255, 0.030)';
        cctx.fillRect(px, py, tileW, tileH);

        // Frosted diagonal glass gradient
        var frostGrad = cctx.createLinearGradient(px, py, px + tileW, py + tileH);
        frostGrad.addColorStop(0, 'rgba(255, 255, 255, 0.065)');
        frostGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.020)');
        frostGrad.addColorStop(1, 'rgba(0, 0, 0, 0.040)');
        cctx.fillStyle = frostGrad;
        cctx.fillRect(px, py, tileW, tileH);

        // Top specular catch light
        cctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
        cctx.fillRect(px, py, tileW, 1);

        // Bottom right bevel shadow
        cctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
        cctx.fillRect(px, py + tileH - 1, tileW, 1);
        cctx.fillRect(px + tileW - 1, py, 1, tileH);

        cctx.restore();
      }
    }

    this.tileChromeW = w;
    this.tileChromeH = h;
  };

  BentoKoiEngine.prototype.sampleWaterField = function (u, v, nowSec, outRgb) {
    var water = this.waterState;

    // 1. Fluid current advection: slow swirling diagonal flow through the pond
    var drift = nowSec * 0.035;
    var cu1 = Math.sin(u * 5.2 + v * 3.8 + drift);
    var cu2 = Math.cos(u * 8.4 - v * 6.2 - drift * 1.25);
    var current = (cu1 * 0.58 + cu2 * 0.42); // -1.0 to 1.0

    // 2. High-definition dancing caustics (multi-scale sine interference)
    var q1 = Math.sin((u + v * 0.5) * 14.0 + nowSec * 0.40);
    var q2 = Math.cos((u * 0.7 - v) * 18.0 - nowSec * 0.35);
    var q3 = Math.sin((u - v) * 25.0 + nowSec * 0.55) * 0.5;
    var causticVal = Math.pow(Math.max(0, (q1 + q2 + q3 + 1.2) / 3.2), 2.0);

    // 3. Radial depth vignette & sunlit depth gradient
    var dx = (u - 0.5) * 1.15;
    var dy = (v - 0.42);
    var vignette = Math.sqrt(dx * dx + dy * dy);
    var depth = clamp(v * 0.52 + vignette * 0.48, 0, 1);

    // 4. Color blending: Deep Sapphire -> Emerald/Teal Current -> Sunlit Surface Azure
    var r = lerp(water.light[0], water.deep[0], depth);
    var g = lerp(water.light[1], water.deep[1], depth);
    var b = lerp(water.light[2], water.deep[2], depth);

    // Dynamic emerald/teal currents flowing diagonally
    var tealFactor = clamp((current + 0.35) * 0.45, 0, 0.70);
    r = lerp(r, water.teal[0], tealFactor);
    g = lerp(g, water.teal[1], tealFactor);
    b = lerp(b, water.teal[2], tealFactor);

    // Dancing sunlight/moonlight caustic reflections on water surface
    var cFactor = water.caustics * causticVal * 1.35;
    r += water.specular[0] * cFactor;
    g += water.specular[1] * cFactor;
    b += water.specular[2] * cFactor;

    outRgb[0] = clamp(r, 0, 1);
    outRgb[1] = clamp(g, 0, 1);
    outRgb[2] = clamp(b, 0, 1);
  };

  BentoKoiEngine.prototype.sampleFishPixel = function (centerX, centerY, outRgb) {
    var hitResult = { dist: 0, s: 0, v: 0, flag: 0, shade: 0, surfaceDist: 0 };
    for (var f = 0; f < this.fishList.length; f++) {
      var fish = this.fishList[f];
      if (centerX < fish.bbox.minX || centerX > fish.bbox.maxX || centerY < fish.bbox.minY || centerY > fish.bbox.maxY) {
        continue;
      }
      if (fish.samplePoint(centerX, centerY, hitResult)) {
        fish.computeSurfaceColor(hitResult, 0, outRgb);
        return true;
      }
    }
    return false;
  };

  BentoKoiEngine.prototype.render = function (now) {
    if (this.width <= 0 || this.height <= 0) {
      this.resize();
      if (this.width <= 0 || this.height <= 0) return;
    }

    var deltaSec = this.lastFrameTime > 0 ? (now - this.lastFrameTime) * 0.001 : 0.033;
    this.lastFrameTime = now;
    if (deltaSec > 0.1) deltaSec = 0.033;

    var ctx = this.ctx;
    var w = this.width;
    var h = this.height;

    // 1. Update Fish Simulations
    var cols = this.cols;
    var rows = this.rows;
    var tileW = this.tileW;
    var tileH = this.tileH;
    var gap = this.gap;
    var padX = this.padX !== undefined ? this.padX : this.pad;
    var padY = this.padY !== undefined ? this.padY : this.pad;
    var cw = tileW + gap;
    var ch = tileH + gap;
    var rClamped = Math.min(this.radius, tileW * 0.35, tileH * 0.35);

    for (var f = 0; f < this.fishList.length; f++) {
      this.fishList[f].update(deltaSec, w, h, this.ripples, cw, ch, cols, rows);
    }

    var nowSec = now * 0.001;

    // 2. Render Continuous Underlying Swimming Orange Koi Field & Light Reflection (shines through gaps between glass tiles)
    if (this.bgCtx) {
      this.renderContinuousBackground(w, h, nowSec);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(this.bgCanvas, 0, 0, w, h);
    } else {
      var bgR = Math.round(this.waterState.deep[0] * 255);
      var bgG = Math.round(this.waterState.deep[1] * 255);
      var bgB = Math.round(this.waterState.deep[2] * 255);
      ctx.fillStyle = 'rgb(' + bgR + ',' + bgG + ',' + bgB + ')';
      ctx.fillRect(0, 0, w, h);
    }

    // 4. Render Rounded Glass Tiles with 5-Point Sub-Cell Supersampling and Ambient Glow
    var tmpWater = [0, 0, 0];
    var hitResult = { dist: 0, s: 0, v: 0, flag: 0, shade: 0, surfaceDist: 0 };
    var tIdx = 0;
    var bloomPixels = (this.bloomImageData && this.bloomImageData.data) ? this.bloomImageData.data : null;
    var blendRate = 1.0 - Math.exp(-deltaSec * 2.8); // ~0.09 at 30 FPS for silky-smooth temporal color fading
    var shadowOffX = 36.0;
    var shadowOffY = 46.0;

    for (var r = 0; r < rows; r++) {
      var py = padY + r * (tileH + gap);
      var v = (py + tileH * 0.5) / h;

      for (var c = 0; c < cols; c++) {
        var px = padX + c * (tileW + gap);
        var u = (px + tileW * 0.5) / w;
        var centerX = px + tileW * 0.5;
        var centerY = py + tileH * 0.5;

        // Sample Water Field
        this.sampleWaterField(u, v, nowSec, tmpWater);

        // Check Fish intersection & compute ambient glow halo
        var hits = 0;
        var fishHit = null;
        var nearestGlowDist = Infinity;
        var nearestGlowColor = null;
        var sumR = 0, sumG = 0, sumB = 0;
        var sampleCol = [0, 0, 0];

        for (var fIdx = 0; fIdx < this.fishList.length; fIdx++) {
          var fishObj = this.fishList[fIdx];
          if (c < fishObj.c0 || c > fishObj.c1 || r < fishObj.r0 || r > fishObj.r1) {
            continue;
          }

          if (fishObj.samplePoint(centerX, centerY, hitResult)) {
            hits++;
            fishObj.computeSurfaceColor(hitResult, nowSec, sampleCol);
            sumR += sampleCol[0];
            sumG += sampleCol[1];
            sumB += sampleCol[2];
          } else if (hitResult.surfaceDist < nearestGlowDist) {
            nearestGlowDist = hitResult.surfaceDist;
            nearestGlowColor = fishObj.species.glow;
          }

          for (var sk = 0; sk < SUBSAMPLES.length; sk += 2) {
            var subX = px + SUBSAMPLES[sk] * tileW;
            var subY = py + SUBSAMPLES[sk + 1] * tileH;
            if (fishObj.samplePoint(subX, subY, hitResult)) {
              hits++;
              fishObj.computeSurfaceColor(hitResult, nowSec, sampleCol);
              sumR += sampleCol[0];
              sumG += sampleCol[1];
              sumB += sampleCol[2];
            } else if (hits === 0 && hitResult.surfaceDist < nearestGlowDist) {
              nearestGlowDist = hitResult.surfaceDist;
              nearestGlowColor = fishObj.species.glow;
            }
          }

          if (hits > 0) {
            fishHit = fishObj;
            break;
          }
        }

        var targetR = tmpWater[0];
        var targetG = tmpWater[1];
        var targetB = tmpWater[2];

        if (fishHit && hits > 0) {
          var invHits = 1.0 / hits;
          var fR = sumR * invHits;
          var fG = sumG * invHits;
          var fB = sumB * invHits;

          // Continuous anti-aliased edge blending based on sub-cell coverage
          var blendFactor = smoothstep(0.0, 1.0, hits / 5.0);
          targetR = lerp(tmpWater[0], fR, blendFactor);
          targetG = lerp(tmpWater[1], fG, blendFactor);
          targetB = lerp(tmpWater[2], fB, blendFactor);
        } else {
          // Cast shadow on pond bed (offset x/y, darkens background water without turning black)
          var shadowHit = false;
          for (var sF = 0; sF < this.fishList.length; sF++) {
            var sFish = this.fishList[sF];
            var testX = centerX - shadowOffX;
            var testY = centerY - shadowOffY;
            if (testX < sFish.bbox.minX || testX > sFish.bbox.maxX || testY < sFish.bbox.minY || testY > sFish.bbox.maxY) {
              continue;
            }
            if (sFish.samplePoint(testX, testY, hitResult)) {
              shadowHit = true;
              break;
            }
          }
          if (shadowHit) {
            // Not black: darkens local water (caustics and currents still shine through)
            var shadowMult = 0.62;
            targetR = tmpWater[0] * shadowMult;
            targetG = tmpWater[1] * shadowMult;
            targetB = tmpWater[2] * shadowMult;
          }
        }

        // Silky-smooth temporal color transition (fades organically between water and fish colors)
        var cIdx = tIdx * 3;
        this.tileColors[cIdx] = lerp(this.tileColors[cIdx], targetR, blendRate);
        this.tileColors[cIdx + 1] = lerp(this.tileColors[cIdx + 1], targetG, blendRate);
        this.tileColors[cIdx + 2] = lerp(this.tileColors[cIdx + 2], targetB, blendRate);

        var cr = Math.round(clamp(this.tileColors[cIdx], 0, 1) * 255);
        var cg = Math.round(clamp(this.tileColors[cIdx + 1], 0, 1) * 255);
        var cb = Math.round(clamp(this.tileColors[cIdx + 2], 0, 1) * 255);

        // Draw individual rounded glass tile with frosted refraction
        ctx.fillStyle = 'rgba(' + cr + ',' + cg + ',' + cb + ', 0.88)';
        ctx.beginPath();
        drawRoundRect(ctx, px, py, tileW, tileH, rClamped);
        ctx.fill();

        // Populate subtle bloom buffer for fish glass tiles
        if (bloomPixels) {
          var bOffset = tIdx * 4;
          if (fishHit) {
            bloomPixels[bOffset] = cr;
            bloomPixels[bOffset + 1] = cg;
            bloomPixels[bOffset + 2] = cb;
            bloomPixels[bOffset + 3] = 255;
          } else {
            bloomPixels[bOffset + 3] = 0;
          }
        }

        tIdx++;
      }
    }

    // 4. Composite Frosted Micro-Glass Stencil Layer (Single Blit)
    if (!this.tileChromeCanvas || this.tileChromeW !== w || this.tileChromeH !== h) {
      this.bakeTileChrome();
    }
    if (this.tileChromeCanvas) {
      ctx.drawImage(this.tileChromeCanvas, 0, 0);
    }

    // 5. Delicate Optical Bloom on Fish Glass Tiles
    if (this.bloomCtx && this.bloomImageData && bloomPixels) {
      this.bloomCtx.putImageData(this.bloomImageData, 0, 0);
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.264; // +20% luminous bloom to fish glass tiles
      ctx.imageSmoothingEnabled = true;
      var gridW = cols * (tileW + gap) - gap;
      var gridH = rows * (tileH + gap) - gap;
      ctx.drawImage(this.bloomCanvas, padX, padY, gridW, gridH);
      ctx.restore();
    }
  };

  BentoKoiEngine.prototype.start = function () {
    if (this.animId) return;
    this.active = true;
    var self = this;
    var frameInterval = 1000 / (self.targetFps || 30);

    function loop(now) {
      if (!self.active) return;
      self.animId = requestAnimationFrame(loop);
      var delta = now - self.lastFrameTime;
      if (delta >= frameInterval) {
        self.render(now);
      }
    }
    this.animId = requestAnimationFrame(loop);
  };

  BentoKoiEngine.prototype.stop = function () {
    this.active = false;
    if (this.animId) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
  };

  BentoKoiEngine.prototype.destroy = function () {
    this.stop();
    this.canvas = null;
    this.ctx = null;
    this.tileChromeCanvas = null;
  };

  return {
    create: function (canvas, options) {
      return new BentoKoiEngine(canvas, options);
    }
  };
}));
