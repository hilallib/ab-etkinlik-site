/* PCM filmi: problem ağacı → amaç ağacı → mantıksal çerçeve → 12 yıldızlı AB çemberi.
   Her kare yalnız zamana (t, saniye) bağlıdır: draw(ctx, t, size).
   Bu sayede aynı kod cinecode ile kare kare MP4'e çevrilebilir.
   Adres parametreleri: ?t=12.5 → o karede durur. */
(function () {
  "use strict";

  var DUR = 22;            // döngü süresi (sn)
  var S = 720;             // çizim uzayı
  var GOLD = "#FFCC00";
  var WHITE = "#FFFFFF";
  var BLUE = "#020A24";   // içi boş düğümün dolgusu = sayfa zemini
  var DISPLAY = '"Unbounded", "Arial Black", sans-serif';
  var BODY = '"Instrument Sans", "Helvetica Neue", Arial, sans-serif';

  // Aşama sınırları
  var P = { tree: 0, flip: 4.6, grid: 8.6, ring: 13.0, fold: 16.2, stars: 17.4, fade: 21.2 };

  // 12 düğüm: 3 sonuç, 1 ana problem, 3 neden, 5 alt neden
  var nodes = [
    { x: 170, y: 140, kind: "effect", parent: 3 },
    { x: 360, y: 112, kind: "effect", parent: 3 },
    { x: 550, y: 140, kind: "effect", parent: 3 },
    { x: 360, y: 300, kind: "core", parent: -1 },
    { x: 170, y: 460, kind: "cause", parent: 3 },
    { x: 360, y: 482, kind: "cause", parent: 3 },
    { x: 550, y: 460, kind: "cause", parent: 3 },
    { x: 100, y: 612, kind: "sub", parent: 4 },
    { x: 232, y: 628, kind: "sub", parent: 4 },
    { x: 360, y: 640, kind: "sub", parent: 5 },
    { x: 488, y: 628, kind: "sub", parent: 6 },
    { x: 620, y: 612, kind: "sub", parent: 6 }
  ];
  var appear = [0.9, 1.1, 1.3, 0.3, 1.6, 1.8, 2.0, 2.5, 2.65, 2.8, 2.95, 3.1];

  var Z = [-60, -60, -60, 0, 40, 40, 40, 90, 90, 90, 90, 90];
  var labels = {
    effect: ["Sonuç", "Genel amaç"],
    core: ["Ana problem", "Özel amaç"],
    cause: ["Neden", "Beklenen sonuç"],
    sub: ["", ""]
  };

  // Mantıksal çerçeve ızgarası: 4 satır × 4 sütun; düğümler sağdaki 3 sütuna yerleşir
  var G = { x: 70, y: 150, w: 580, h: 440, col0: 160 };
  var rows = ["Genel amaç", "Özel amaç", "Sonuçlar", "Faaliyetler"];
  var cols = ["Gösterge", "Doğrulama", "Varsayım"];
  function cell(i) {
    var r = Math.floor(i / 3), c = i % 3;
    var cw = (G.w - G.col0) / 3, rh = G.h / 4;
    return { x: G.x + G.col0 + cw * c + cw / 2, y: G.y + rh * r + rh / 2 };
  }
  function ringPos(i) {
    var a = -Math.PI / 2 + i * Math.PI / 6;
    return { x: 360 + Math.cos(a) * 220, y: 360 + Math.sin(a) * 220 };
  }

  // yardımcılar
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function seg(t, a, b) { return clamp((t - a) / (b - a)); }
  function ease(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function lerp(a, b, k) { return a + (b - a) * k; }

  function star(ctx, x, y, R, rot) {
    ctx.beginPath();
    for (var k = 0; k < 10; k++) {
      var r = k % 2 ? R * 0.42 : R;
      var a = rot - Math.PI / 2 + k * Math.PI / 5;
      ctx[k ? "lineTo" : "moveTo"](x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.closePath();
  }

  // --- yeni: derinlikli problem/amaç ağacı ve başvuru formu sayfaları ---
  var WARN = [255, 106, 77], GOLDC = [255, 204, 0], MONO = '"IBM Plex Mono", ui-monospace, Menlo, monospace';
  function mixc(k, a) { var c = [lerp(WARN[0], GOLDC[0], k), lerp(WARN[1], GOLDC[1], k), lerp(WARN[2], GOLDC[2], k)]; return "rgba(" + Math.round(c[0]) + "," + Math.round(c[1]) + "," + Math.round(c[2]) + "," + a + ")"; }
  var LITE = window.innerWidth < 760 || (window.matchMedia && matchMedia("(pointer: coarse)").matches);
  function proj(x, y, z, a) {   // dikey eksen etrafında hafif dönüş; a=0 iken kimlik dönüşümü
    var dx = x - 360, ca = Math.cos(a), sa = Math.sin(a), zr = z * ca - dx * sa, f = 1 / (1 + (zr - z) / 900);
    return { x: 360 + dx * ca * f + z * sa * 0.25 * f + (z * sa) * 0 , y: 360 + (y - 360) * f, f: f };
  }
  function vein(a, b, side) {  // organik eğri kontrol noktası
    return { x: lerp(a.x, b.x, side ? 0.12 : 0.5), y: lerp(a.y, b.y, side ? 0.6 : 0.2) };
  }
  function qpt(a, c, b, k) { var u = 1 - k; return { x: u * u * a.x + 2 * u * k * c.x + k * k * b.x, y: u * u * a.y + 2 * u * k * c.y + k * k * b.y }; }
  function plate(ctx, x, y, text, k, alpha) {
    if (alpha <= 0.01 || !text) return;
    ctx.save(); ctx.globalAlpha *= alpha; ctx.font = "600 12px " + MONO; var w = ctx.measureText(text).width + 18, h = 22, x0 = x - w / 2, y0 = y - h / 2, c = 7;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + w - c, y0); ctx.lineTo(x0 + w, y0 + c); ctx.lineTo(x0 + w, y0 + h); ctx.lineTo(x0, y0 + h); ctx.closePath();
    ctx.fillStyle = "rgba(2,10,36,.82)"; ctx.fill(); ctx.strokeStyle = mixc(k, 0.9); ctx.lineWidth = 1.3; ctx.stroke();
    ctx.fillStyle = mixc(k, 1); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(text, x, y + 1); ctx.restore();
  }
  function glow2(ctx, x, y, r, col, a) { var g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)"); ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); ctx.restore(); }
  var PAGES = ["Gerekçe", "Faaliyetler", "Bütçe", "Etki"];
  function tick(ctx, x, y, k) { if (k <= 0) return; ctx.save(); ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.beginPath(); var p = [[x - 8, y], [x - 2, y + 7], [x + 10, y - 8]], tot = 2, d = k * tot; ctx.moveTo(p[0][0], p[0][1]);
    var s1 = Math.min(1, d); ctx.lineTo(lerp(p[0][0], p[1][0], s1), lerp(p[0][1], p[1][1], s1)); if (d > 1) { var s2 = Math.min(1, d - 1); ctx.lineTo(lerp(p[1][0], p[2][0], s2), lerp(p[1][1], p[2][1], s2)); } ctx.stroke(); ctx.restore(); }
  function page(ctx, i, t, alpha, pos, sc) {
    var w = 200 * sc, h = 270 * sc, x0 = pos.x - w / 2, y0 = pos.y - h / 2, c = 22 * sc;
    ctx.save(); ctx.globalAlpha *= alpha;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + w - c, y0); ctx.lineTo(x0 + w, y0 + c); ctx.lineTo(x0 + w, y0 + h); ctx.lineTo(x0, y0 + h); ctx.closePath();
    var g = ctx.createLinearGradient(x0, y0, x0 + w, y0 + h); g.addColorStop(0, "rgba(61,139,255,.28)"); g.addColorStop(1, "rgba(6,26,82,.86)"); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = "rgba(95,160,255,.95)"; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = GOLD; ctx.font = "600 " + Math.round(14 * sc) + "px " + MONO; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(PAGES[i].toUpperCase(), x0 + 16 * sc, y0 + 26 * sc);
    ctx.fillStyle = "rgba(191,216,255,.55)"; for (var r = 0; r < 6; r++) ctx.fillRect(x0 + 16 * sc, y0 + (58 + r * 26) * sc, (r % 3 === 2 ? 90 : 160 - (r % 2) * 22) * sc, 5 * sc);
    ctx.strokeStyle = "rgba(255,204,0,.5)"; ctx.lineWidth = 1.2; ctx.strokeRect(x0 + (w - 34 * sc) - 14 * sc, y0 + h - 38 * sc, 34 * sc, 22 * sc);
    ctx.restore();
  }

  function draw(ctx, t, size) {
    t = ((t % DUR) + DUR) % DUR;
    var s = size / S;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.clearRect(0, 0, S, S);
    ctx.lineCap = "round";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    var gridIn = ease(seg(t, P.grid, P.grid + 1.6));
    var gridOut = ease(seg(t, P.ring, P.ring + 1.2));
    var treeOut = gridIn;
    var fadeAll = 1 - seg(t, P.fade, DUR - 0.1);
    var rot = Math.sin(t * 0.55) * 0.24 * (1 - gridIn);   // hafif 3B eğim (ızgaraya geçerken düzleşir)

    ctx.globalAlpha = fadeAll;

    // altın tarama dalgası (problem -> amaç dönüşümü)
    var sweepK = ease(seg(t, P.flip, P.flip + 3.2));
    var sweepY = lerp(700, 60, sweepK);
    if (sweepK > 0 && sweepK < 1) {
      ctx.save();
      ctx.globalAlpha = fadeAll * 0.9 * Math.sin(sweepK * Math.PI);
      var gr = ctx.createLinearGradient(0, sweepY - 70, 0, sweepY + 4);
      gr.addColorStop(0, "rgba(255,204,0,0)");
      gr.addColorStop(1, "rgba(255,204,0,0.30)");
      ctx.fillStyle = gr;
      ctx.fillRect(20, sweepY - 70, 680, 74);
      ctx.fillStyle = GOLD;
      ctx.fillRect(20, sweepY, 680, 2);
      ctx.restore();
    }
    var flipK = function (n) { return t >= P.grid ? 1 : ease(seg(sweepY, n.y + 2, n.y - 40)); };

    // zemin: kök gölgesi (problem ağacı)
    if (treeOut < 1) {
      ctx.save(); var kk0 = flipK({ y: 640 });
      glow2(ctx, 360, 520, 260, mixc(kk0, 0.22), (1 - treeOut) * ease(seg(t, 0.2, 1.8)) * fadeAll);
      ctx.restore();
    }

    // damarlar (kenarlar): organik eğriler, nabız
    if (treeOut < 1) {
      ctx.save(); ctx.globalAlpha = fadeAll * (1 - treeOut);
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i]; if (n.parent < 0) continue;
        var pn = nodes[n.parent], pa = proj(pn.x, pn.y, Z[n.parent], rot), na = proj(n.x, n.y, Z[i], rot);
        var g = ease(seg(t, appear[i] - 0.55, appear[i])); if (g <= 0) continue;
        var up = n.y < pn.y, c = vein(pa, na, !up), kf = flipK({ y: Math.max(n.y, pn.y) });
        var steps = 22, last = pa;
        ctx.strokeStyle = mixc(kf, up ? 0.7 : 0.9); ctx.lineWidth = (up ? 2 : 2.8) * pa.f;
        if (!LITE) { ctx.shadowColor = mixc(kf, 0.9); ctx.shadowBlur = 8; }
        ctx.beginPath(); ctx.moveTo(pa.x, pa.y);
        for (var q = 1; q <= steps * g; q++) { last = qpt(pa, c, na, q / steps); ctx.lineTo(last.x, last.y); }
        ctx.stroke(); ctx.shadowBlur = 0;
        // ışık nabzı: problemde yukarıdan aşağı (kökler), amaçta aşağıdan yukarı
        if (g >= 1) {
          var ph = ((t * 0.55 + i * 0.37) % 1), pk = kf > 0.5 ? 1 - ph : ph, pp = qpt(pa, c, na, pk);
          glow2(ctx, pp.x, pp.y, 11 * pa.f, mixc(kf, 0.95), 0.85);
        }
      }
      ctx.restore();
    }

    // mantıksal çerçeve ızgarası (DEĞİŞMEDİ)
    var gridA = gridIn * (1 - gridOut);
    if (gridA > 0) {
      ctx.save();
      ctx.globalAlpha = fadeAll * gridA;
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 1.5;
      var rh = G.h / 4, cw = (G.w - G.col0) / 3;
      var draw1 = ease(seg(t, P.grid + 0.2, P.grid + 1.8));
      for (var r = 0; r <= 4; r++) {
        ctx.beginPath();
        ctx.moveTo(G.x, G.y + rh * r);
        ctx.lineTo(G.x + G.w * draw1, G.y + rh * r);
        ctx.stroke();
      }
      var xs = [G.x, G.x + G.col0, G.x + G.col0 + cw, G.x + G.col0 + cw * 2, G.x + G.w];
      for (var c = 0; c < xs.length; c++) {
        ctx.beginPath();
        ctx.moveTo(xs[c], G.y);
        ctx.lineTo(xs[c], G.y + G.h * draw1);
        ctx.stroke();
      }
      var txt = ease(seg(t, P.grid + 1.0, P.grid + 2.0));
      ctx.globalAlpha = fadeAll * gridA * txt;
      ctx.fillStyle = WHITE;
      ctx.font = "600 17px " + BODY;
      ctx.textAlign = "left";
      for (r = 0; r < 4; r++) ctx.fillText(rows[r], G.x + 14, G.y + rh * r + rh / 2);
      ctx.textAlign = "center";
      ctx.fillStyle = GOLD;
      ctx.font = "600 16px " + BODY;
      for (c = 0; c < 3; c++) ctx.fillText(cols[c], G.x + G.col0 + cw * c + cw / 2, G.y - 22);
      ctx.restore();
    }

    // düğümler
    for (i = 0; i < nodes.length; i++) {
      var n2 = nodes[i];
      var a = ease(seg(t, appear[i] - 0.25, appear[i] + 0.15));
      if (a <= 0) continue;
      var stg = i * 0.07;
      var kG = ease(seg(t, P.grid + stg, P.grid + 1.5 + stg));
      var kR = ease(seg(t, P.ring + stg * 0.5, P.ring + 1.2 + stg * 0.5));
      var c1 = cell(i), pj = proj(n2.x, n2.y, Z[i], rot);
      var x = lerp(pj.x, c1.x, kG), y = lerp(pj.y, c1.y, kG);
      var fill = flipK(n2);
      var baseR = n2.kind === "core" ? 17 : n2.kind === "sub" ? 8 : 12;
      var rad = lerp(baseR * pj.f, 7, kG) * a;

      if (kG <= 0) {
        // problem / amaç düğümü: derinlikli, ince nabızlı
        ctx.save(); ctx.globalAlpha = fadeAll;
        var pul = 1 + 0.12 * Math.sin(t * 2.4 + i);
        glow2(ctx, x, y, rad * 3.2 * pul, mixc(fill, 0.55), a);
        ctx.fillStyle = BLUE; ctx.strokeStyle = mixc(fill, 1); ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(x, y, rad, 0, 6.2832); ctx.fill(); ctx.stroke();
        ctx.fillStyle = mixc(fill, 1); ctx.beginPath(); ctx.arc(x, y, rad * (0.35 + 0.65 * fill), 0, 6.2832); ctx.fill();
        // çiçeklenme: dönüşürken ışık huzmeleri
        if (fill > 0.04 && fill < 0.98) { ctx.strokeStyle = "rgba(255,204,0," + (0.8 * Math.sin(fill * Math.PI)) + ")"; ctx.lineWidth = 1.6; for (var rr = 0; rr < 8; rr++) { var ang = rr * 0.7854 + 0.3; ctx.beginPath(); ctx.moveTo(x + Math.cos(ang) * rad * 1.4, y + Math.sin(ang) * rad * 1.4); ctx.lineTo(x + Math.cos(ang) * rad * (1.4 + 2.2 * Math.sin(fill * Math.PI)), y + Math.sin(ang) * rad * (1.4 + 2.2 * Math.sin(fill * Math.PI))); ctx.stroke(); } }
        ctx.restore();
        var L = labels[n2.kind];
        if (L[0]) {
          var ly = n2.kind === "effect" ? y - 30 : y + (n2.kind === "core" ? 40 : 28);
          ctx.save(); ctx.globalAlpha = fadeAll * a;
          plate(ctx, x, ly, fill > 0.5 ? L[1] : L[0], fill, 1);
          ctx.restore();
        }
      } else {
        ctx.save();
        ctx.globalAlpha = fadeAll * (1 - kR);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = GOLD; ctx.fillStyle = BLUE;
        ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = fadeAll * kG * (1 - kR);
        ctx.fillStyle = "rgba(255,255,255,0.75)";
        var lw = 70 * ease(seg(t, P.grid + 1.2 + stg, P.grid + 2.2 + stg));
        ctx.fillRect(x + 14, y - 2, lw, 3);
        ctx.fillRect(x + 14, y + 8, lw * 0.6, 3);
        ctx.restore();
        var L2 = labels[n2.kind], labA = a * (1 - kG);
        if (L2[0] && labA > 0.02) { ctx.save(); ctx.globalAlpha = fadeAll; plate(ctx, x, n2.kind === "effect" ? y - 30 : y + (n2.kind === "core" ? 40 : 28), L2[1], 1, labA); ctx.restore(); }
      }
    }

    // ---- BAŞVURU: hologram form sayfaları -> zarf -> 12 yıldız halkası ----
    if (t >= P.ring) {
      var fold = ease(seg(t, P.fold, P.fold + 1.1)), env = ease(seg(t, P.fold + 0.5, P.fold + 1.4)), fly = ease(seg(t, P.stars, P.stars + 1.2));
      ctx.save(); ctx.globalAlpha = fadeAll;
      for (var pi = 0; pi < 4; pi++) {
        var appearK = ease(seg(t, P.ring + 0.4 + pi * 0.55, P.ring + 1.2 + pi * 0.55)), tickK = ease(seg(t, P.ring + 1.3 + pi * 0.55, P.ring + 2.0 + pi * 0.55));
        if (appearK <= 0) continue;
        var bx = 360 + (pi - 1.5) * 52, by = 360 + (pi - 1.5) * -12 + (1 - appearK) * 60;
        var pos = { x: lerp(bx, 360, fold), y: lerp(by, 360, fold) }, sc = lerp(0.92 - (3 - pi) * 0.04, 0.34, fold);
        var al = appearK * (1 - env);
        page(ctx, pi, t, al, pos, sc);
        if (fold < 0.3) { ctx.save(); ctx.globalAlpha *= al; tick(ctx, pos.x + 100 * sc - 34 * sc + 0, pos.y + 135 * sc - 27 * sc, tickK); ctx.restore(); }
      }
      // ışık zarfı
      if (env > 0) {
        var ey = 360 - fly * 8, ew = 150, eh = 100;
        glow2(ctx, 360, ey, 140, "rgba(255,204,0,.5)", env * (1 - fly * 0.6));
        ctx.globalAlpha = fadeAll * env * (1 - fly * 0.9); ctx.strokeStyle = GOLD; ctx.fillStyle = "rgba(6,26,82,.85)"; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.rect(360 - ew / 2, ey - eh / 2, ew, eh); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(360 - ew / 2, ey - eh / 2); ctx.lineTo(360, ey + 8); ctx.lineTo(360 + ew / 2, ey - eh / 2); ctx.stroke();
      }
      ctx.restore();
      // 12 yıldız: zarftan çıkıp halkaya
      var ringK = ease(seg(t, P.stars, P.stars + 2.6));
      for (var si = 0; si < 12; si++) {
        var sk = ease(clamp(ringK * 1.5 - si * 0.045, 0, 1)); if (sk <= 0) continue;
        var rp = ringPos(si), sx = lerp(360, rp.x, sk), sy = lerp(360, rp.y, sk), tw = 1 + 0.05 * Math.sin(t * 2.2 + si);
        ctx.save(); ctx.globalAlpha = fadeAll * Math.min(1, sk * 2); glow2(ctx, sx, sy, 26, "rgba(255,204,0,.5)", 1);
        ctx.fillStyle = GOLD; star(ctx, sx, sy, 15 * tw * (0.5 + 0.5 * sk), (1 - sk) * Math.PI); ctx.fill(); ctx.restore();
      }
      var close = ease(seg(t, P.stars + 2.2, P.stars + 3.4));
      if (close > 0 && close < 1) { ctx.save(); ctx.globalAlpha = fadeAll * Math.sin(close * Math.PI) * 0.5; glow2(ctx, 360, 360, 250, "rgba(255,204,0,.55)", 1); ctx.restore(); }
      // ortada: senin projen
      var cA = ease(seg(t, P.stars + 1.8, P.stars + 2.9));
      if (cA > 0) {
        ctx.save(); ctx.globalAlpha = fadeAll * cA; ctx.fillStyle = WHITE; ctx.font = "800 34px " + DISPLAY; ctx.fillText("Senin", 360, 336); ctx.fillText("projen", 360, 380);
        ctx.fillStyle = GOLD; ctx.font = "500 17px " + BODY; ctx.fillText("başvuruya hazır", 360, 424); ctx.restore();
      }
    }
  }

  function phaseAt(t) {
    t = ((t % DUR) + DUR) % DUR;
    return t < P.flip ? 0 : t < P.grid ? 1 : t < P.ring ? 2 : 3;
  }

  window.PCMFilm = { draw: draw, duration: DUR, phaseAt: phaseAt };

  // sayfada oynatma
  var canvas = document.getElementById("pcm-film");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");
  var items = document.querySelectorAll("#phases li");
  var params = new URLSearchParams(location.search);
  var frozen = params.has("t") ? parseFloat(params.get("t")) : null;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FAZ_SON = [4.4, 8.4, 12.9, 20.4], FAZ_BAS = [0.2, P.flip, P.grid, P.ring];
  if (frozen === null && reduce) frozen = FAZ_SON[3];

  var size = 0, visible = true, start = performance.now(), lastPhase = -1;
  function atla(i) {
    if (reduce || frozen !== null) { frozen = FAZ_SON[i]; draw(ctx, frozen, size); setPhase(phaseAt(frozen)); }
    else { start = performance.now() - FAZ_BAS[i] * 1000; play(); }
  }
  [].forEach.call(items, function (li, i) {
    li.tabIndex = 0; li.setAttribute("role", "button"); li.style.cursor = "pointer";
    li.addEventListener("click", function () { atla(i); });
    li.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); atla(i); } });
  });

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    size = Math.round(canvas.clientWidth * dpr);
    canvas.width = canvas.height = size;
  }
  function setPhase(ph) {
    if (ph === lastPhase) return;
    lastPhase = ph;
    for (var i = 0; i < items.length; i++) items[i].classList.toggle("is-on", i === ph);
  }
  var running = false;
  function frame(now) {
    var t = frozen !== null ? frozen : (now - start) / 1000;
    draw(ctx, t, size);
    setPhase(phaseAt(t));
    if (frozen === null && visible && !document.hidden) requestAnimationFrame(frame);
    else running = false;
  }
  function play() { if (running) return; running = true; requestAnimationFrame(frame); }

  resize();
  window.addEventListener("resize", function () { resize(); if (frozen !== null || !visible) draw(ctx, frozen || 0, size); });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (e) {
      var was = visible; visible = e[0].isIntersecting;
      if (visible && !was && frozen === null) play();
    }).observe(canvas);
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden && frozen === null) play(); });
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(play);
})();
