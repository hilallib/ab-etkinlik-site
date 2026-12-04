/* PCM filmi v2 (04.12.2026): Samanyolu → gezegenler yörüngede → mantıksal çerçeve → hepsi Dünya'da toplanır.
   Hikâye: dağınık fikirler (yıldız tozu) → her fikir yörüngesini bulur (12 gezegen, 4 yörünge = çerçevenin 4 satırı)
   → mantıksal çerçeve (DEĞİŞMEDİ) → 12 nokta Dünya'ya iner, 12 yıldız halkası, "Senin projen".
   Her kare yalnız zamana (t, saniye) bağlıdır: draw(ctx, t, size) → cinecode ile MP4'e çevrilebilir.
   Adres parametreleri: ?t=12.5 → o karede durur. Önceki sürüm (ağaçlar): _eski/pcm-film-2026-12-04/. */
(function () {
  "use strict";

  var KOK = (function () { var s = document.currentScript; return s && s.src ? s.src.replace(/[^\/]*$/, "") : ""; })();
  var DUR = 22;            // döngü süresi (sn)
  var S = 720;             // çizim uzayı
  var GOLD = "#FFCC00";
  var WHITE = "#FFFFFF";
  var DISPLAY = '"Unbounded", "Arial Black", sans-serif';
  var BODY = '"Instrument Sans", "Helvetica Neue", Arial, sans-serif';
  var MONO = '"IBM Plex Mono", ui-monospace, Menlo, monospace';
  var LITE = window.innerWidth < 760 || (window.matchMedia && matchMedia("(pointer: coarse)").matches);

  // Aşama sınırları
  var P = { tree: 0, flip: 4.6, grid: 8.6, ring: 13.0, stars: 17.0, fade: 21.2 };

  // Mantıksal çerçeve ızgarası: 4 satır × 4 sütun; noktalar sağdaki 3 sütuna yerleşir
  var G = { x: 70, y: 150, w: 580, h: 440, col0: 160 };
  var rows = ["Genel amaç", "Özel amaç", "Sonuçlar", "Faaliyetler"];
  var cols = ["Gösterge", "Doğrulama", "Varsayım"];
  function cell(i) {
    var r = Math.floor(i / 3), c = i % 3;
    var cw = (G.w - G.col0) / 3, rh = G.h / 4;
    return { x: G.x + G.col0 + cw * c + cw / 2, y: G.y + rh * r + rh / 2 };
  }

  // yardımcılar
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function seg(t, a, b) { return clamp((t - a) / (b - a)); }
  function ease(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function star(ctx, x, y, R, rot) {
    ctx.beginPath();
    for (var k = 0; k < 10; k++) {
      var r = k % 2 ? R * 0.42 : R;
      var a = rot - Math.PI / 2 + k * Math.PI / 5;
      ctx[k ? "lineTo" : "moveTo"](x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.closePath();
  }
  function glow2(ctx, x, y, r, col, a) { if (a <= 0 || r <= 0) return; var g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)"); ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); ctx.restore(); }
  function altyazi(ctx, text, a) {
    if (a <= 0.01) return;
    ctx.save(); ctx.globalAlpha *= a; ctx.font = "600 15px " + MONO; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    var w = ctx.measureText(text).width + 30, h = 30, x0 = 360 - w / 2, y0 = 672 - h / 2, c = 9;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + w - c, y0); ctx.lineTo(x0 + w, y0 + c); ctx.lineTo(x0 + w, y0 + h); ctx.lineTo(x0, y0 + h); ctx.closePath();
    ctx.fillStyle = "rgba(2,10,36,.78)"; ctx.fill(); ctx.strokeStyle = "rgba(95,160,255,.8)"; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = "#BFD8FF"; ctx.fillText(text, 360, 673); ctx.restore();
  }

  // ---- gökyüzü düzlemi: eğik (0,5 basık, -0,42 rad dönük) ----
  var CX = 360, CY = 348, TILT = 0.6, ROT = -0.42, cR = Math.cos(ROT), sR = Math.sin(ROT);
  function duzlem(r, th) { var x = Math.cos(th) * r, y = Math.sin(th) * r * TILT; return { x: CX + x * cR - y * sR, y: CY + x * sR + y * cR, d: Math.sin(th) }; }

  // Samanyolu: iki kollu sarmal
  var NG = LITE ? 220 : 420;
  function galaksi(i, t) {
    var r = 12 + Math.pow(rnd(i), 0.62) * 320, arm = i % 2;
    var th = arm * Math.PI + r * 0.0165 + (rnd(i + 500) - 0.5) * 0.95 + t * (0.07 + 14 / (r + 50));
    return duzlem(r, th);
  }

  // 12 gezegen: 4 yörünge × 3 (yörünge o = çerçevenin o. satırı)
  var RO = [96, 158, 220, 282], HIZ = [0.55, 0.38, 0.27, 0.2];
  var GZ = [
    { r: 9,  a: "#EAF0FF", b: "#3D5FA8" }, { r: 11, a: "#FFE38A", b: "#8A5A00" }, { r: 8,  a: "#8FB8FF", b: "#12307A" },
    { r: 14, a: "#5FA0FF", b: "#0A2470", bant: 1 }, { r: 10, a: "#BFD8FF", b: "#274B9C" }, { r: 12, a: "#FFCC00", b: "#7A4E00" },
    { r: 17, a: "#DCE8FF", b: "#28468F", halka: 1 }, { r: 11, a: "#3D8BFF", b: "#061A52" }, { r: 13, a: "#B9A6FF", b: "#3A2A86" },
    { r: 12, a: "#9CC4FF", b: "#16357F", bant: 1 }, { r: 15, a: "#FFD84D", b: "#7A4E00" }, { r: 10, a: "#EAF0FF", b: "#30509E" }
  ];
  function yorunge(i, t) { var o = Math.floor(i / 3); return duzlem(RO[o], i * 2.094 + o * 0.7 + t * HIZ[o]); }
  function gezegen(ctx, x, y, r, st, alpha) {
    if (alpha <= 0.01 || r <= 0.3) return;
    var dx = CX - x, dy = CY - y, dl = Math.sqrt(dx * dx + dy * dy) || 1; dx /= dl; dy /= dl;   // ışık güneşten gelir
    ctx.save(); ctx.globalAlpha *= alpha;
    glow2(ctx, x, y, r * 2.4, st.a, 0.28);
    if (st.halka) { ctx.strokeStyle = "rgba(234,240,255,.55)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, r * 1.9, r * 0.55, ROT, Math.PI * 0.02, Math.PI * 0.98); ctx.stroke(); }
    var g = ctx.createRadialGradient(x + dx * r * 0.45, y + dy * r * 0.45, r * 0.1, x, y, r);
    g.addColorStop(0, st.a); g.addColorStop(0.55, st.a); g.addColorStop(1, st.b);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
    if (st.bant) { ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.clip(); ctx.strokeStyle = "rgba(255,255,255,.28)"; ctx.lineWidth = r * 0.22; for (var b = -1; b <= 1; b += 2) { ctx.beginPath(); ctx.ellipse(x, y + b * r * 0.38, r * 1.2, r * 0.28, ROT, 0, 6.2832); ctx.stroke(); } ctx.restore(); }
    if (st.halka) { ctx.strokeStyle = "rgba(234,240,255,.85)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, r * 1.9, r * 0.55, ROT, Math.PI * 1.02, Math.PI * 1.98, true); ctx.stroke(); }
    ctx.restore();
  }

  // ---- Dünya ----
  var EX = 360, EY = 306, ER = 150, RR = 226;
  function orto(lon, lat, lon0, lat0) {
    var l = (lon - lon0) * 0.0174533, p = lat * 0.0174533, p0 = lat0 * 0.0174533;
    var cp = Math.cos(p), sp = Math.sin(p), c0 = Math.cos(p0), s0 = Math.sin(p0), cl = Math.cos(l);
    var cc = s0 * sp + c0 * cp * cl; if (cc < 0) return null;
    return { x: cp * Math.sin(l), y: c0 * sp - s0 * cp * cl, c: cc };
  }
  function dunya(ctx, t, k, alpha) {
    if (alpha <= 0.01) return;
    var R = ER * (0.25 + 0.75 * k), lon0 = 20 + (t - P.ring) * 2.2, lat0 = 34;
    ctx.save(); ctx.globalAlpha *= alpha;
    glow2(ctx, EX, EY, R * 1.55, "rgba(95,160,255,.55)", 0.9);
    var g = ctx.createRadialGradient(EX - R * 0.38, EY - R * 0.42, R * 0.05, EX, EY, R);
    g.addColorStop(0, "#2F6FE6"); g.addColorStop(0.55, "#0D2C86"); g.addColorStop(1, "#040F3A");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(EX, EY, R, 0, 6.2832); ctx.fill();
    var K = window.KARA;
    if (K) {
      var adim = LITE ? 4 : 2;
      for (var i = 0; i < K.length; i += adim) {
        var q = orto(K[i], K[i + 1], lon0, lat0); if (!q) continue;
        var ds = (1.1 + 1.1 * q.c) * (R / ER);
        ctx.fillStyle = "rgba(234,240,255," + (0.3 + 0.6 * q.c).toFixed(2) + ")";
        ctx.fillRect(EX + q.x * R - ds / 2, EY - q.y * R - ds / 2, ds, ds);
      }
    }
    // Türkiye → Brüksel: proje gider
    var yol = ease(seg(t, P.ring + 2.6, P.ring + 4.4));
    var tr = orto(33, 39, lon0, lat0), br = orto(4.35, 50.85, lon0, lat0);
    if (tr && br && k > 0.9) {
      if (yol > 0) {
        ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.beginPath();
        for (var s = 0; s <= 24 * yol; s++) { var u = s / 24, q2 = orto(lerp(33, 4.35, u), lerp(39, 50.85, u), lon0, lat0); if (!q2) continue; var lift = 1 + 0.16 * Math.sin(u * Math.PI); ctx[s ? "lineTo" : "moveTo"](EX + q2.x * R * lift, EY - q2.y * R * lift); }
        ctx.stroke();
        glow2(ctx, EX + br.x * R, EY - br.y * R, 12, "rgba(255,204,0,.95)", seg(yol, 0.85, 1));
      }
      var nab = 1 + 0.3 * Math.sin(t * 3);
      glow2(ctx, EX + tr.x * R, EY - tr.y * R, 13 * nab, "rgba(255,204,0,.95)", 1);
      ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(EX + tr.x * R, EY - tr.y * R, 3.2, 0, 6.2832); ctx.fill();
    }
    // gece yüzü + kenar ışığı
    var sh = ctx.createRadialGradient(EX - R * 0.5, EY - R * 0.55, R * 0.6, EX, EY, R * 1.02);
    sh.addColorStop(0, "rgba(2,10,36,0)"); sh.addColorStop(1, "rgba(2,10,36,.62)");
    ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(EX, EY, R, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = "rgba(191,216,255,.7)"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(EX, EY, R, 0, 6.2832); ctx.stroke();
    ctx.restore();
  }
  function ringPos(i) { var a = -Math.PI / 2 + i * Math.PI / 6; return { x: EX + Math.cos(a) * RR, y: EY + Math.sin(a) * RR }; }

  function draw(ctx, t, size) {
    t = ((t % DUR) + DUR) % DUR;
    var s = size / S;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.clearRect(0, 0, S, S);
    ctx.lineCap = "round";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    var galIn = ease(seg(t, 0, 1.8));
    var gzK = ease(seg(t, P.flip, P.flip + 1.6));          // samanyolu → güneş sistemi
    var gridIn = ease(seg(t, P.grid, P.grid + 1.6));
    var gridOut = ease(seg(t, P.ring, P.ring + 1.2));
    var fadeAll = 1 - seg(t, P.fade, DUR - 0.1);
    var i;

    // 1) yıldız tozu (sonraki sahnelerde sönük arka plan olarak kalır)
    var tozA = galIn * lerp(1, 0.3, gzK) * lerp(1, 0.35, gridIn);
    ctx.save(); ctx.globalAlpha = fadeAll * tozA;
    glow2(ctx, CX, CY, 150, "rgba(120,170,255,.35)", 1 - gzK);
    for (i = 0; i < NG; i++) {
      var gp = galaksi(i, t), sc = lerp(0.35, 1, galIn);
      var gx = CX + (gp.x - CX) * sc, gy = CY + (gp.y - CY) * sc;
      var tw = 0.55 + 0.45 * Math.sin(t * 1.7 + i * 2.3), sz = 0.9 + rnd(i + 9) * 1.9;
      ctx.fillStyle = i % 9 === 0 ? "rgba(255,221,102," + tw.toFixed(2) + ")" : "rgba(214,230,255," + tw.toFixed(2) + ")";
      ctx.beginPath(); ctx.arc(gx, gy, sz, 0, 6.2832); ctx.fill();
    }
    ctx.restore();

    // 2) çekirdek → güneş, yörüngeler
    var gunA = galIn * (1 - gridIn);
    if (gunA > 0) {
      ctx.save(); ctx.globalAlpha = fadeAll * gunA;
      ctx.strokeStyle = "rgba(95,160,255,.38)"; ctx.lineWidth = 1.1;
      for (var o = 0; o < 4; o++) { var ok = ease(seg(t, P.flip + 0.2 + o * 0.2, P.flip + 1.5 + o * 0.2)); if (ok <= 0) continue; ctx.beginPath(); ctx.ellipse(CX, CY, RO[o], RO[o] * TILT, ROT, 0, 6.2832 * ok); ctx.stroke(); }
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
      for (var r = 0; r <= 4; r++) { ctx.beginPath(); ctx.moveTo(G.x, G.y + rh * r); ctx.lineTo(G.x + G.w * draw1, G.y + rh * r); ctx.stroke(); }
      var xs = [G.x, G.x + G.col0, G.x + G.col0 + cw, G.x + G.col0 + cw * 2, G.x + G.w];
      for (var c = 0; c < xs.length; c++) { ctx.beginPath(); ctx.moveTo(xs[c], G.y); ctx.lineTo(xs[c], G.y + G.h * draw1); ctx.stroke(); }
      var txt = ease(seg(t, P.grid + 1.0, P.grid + 2.0));
      ctx.globalAlpha = fadeAll * gridA * txt;
      ctx.fillStyle = WHITE; ctx.font = "600 17px " + BODY; ctx.textAlign = "left";
      for (r = 0; r < 4; r++) ctx.fillText(rows[r], G.x + 14, G.y + rh * r + rh / 2);
      ctx.textAlign = "center"; ctx.fillStyle = GOLD; ctx.font = "600 16px " + BODY;
      for (c = 0; c < 3; c++) ctx.fillText(cols[c], G.x + G.col0 + cw * c + cw / 2, G.y - 22);
      ctx.restore();
    }

    // Dünya (gelen noktaların arkasında büyür)
    var dunK = ease(seg(t, P.ring + 0.5, P.ring + 2.6));
    if (t >= P.ring) dunya(ctx, t, dunK, fadeAll * ease(seg(t, P.ring + 0.3, P.ring + 1.4)));

    // 3) gezegenler: tozdan doğar → yörünge → çerçeve hücresi → Dünya
    var sira = []; for (i = 0; i < 12; i++) sira.push(i);
    var poz = []; for (i = 0; i < 12; i++) poz.push(yorunge(i, t));
    sira.sort(function (a, b) { return poz[a].d - poz[b].d; });
    var gunCizildi = false;
    function gunes() {
      if (gunCizildi || gunA <= 0) return; gunCizildi = true;
      ctx.save(); ctx.globalAlpha = fadeAll * gunA; var gp2 = 1 + 0.06 * Math.sin(t * 2.1);
      glow2(ctx, CX, CY, lerp(70, 86, gzK) * gp2, "rgba(255,214,90,.85)", 1);
      ctx.fillStyle = "#FFE9A6"; ctx.beginPath(); ctx.arc(CX, CY, lerp(7, 21, gzK), 0, 6.2832); ctx.fill();
      ctx.restore();
    }
    for (var n = 0; n < 12; n++) {
      i = sira[n];
      if (poz[i].d >= 0) gunes();
      var st = GZ[i], stg = i * 0.07;
      var dog = ease(seg(t, P.flip + 0.3 + i * 0.09, P.flip + 1.7 + i * 0.09));
      if (dog <= 0) continue;
      var kG = ease(seg(t, P.grid + stg, P.grid + 1.5 + stg));
      var kR = ease(seg(t, P.ring + 0.6 + stg, P.ring + 2.4 + stg));
      var tohum = galaksi(i * 23 + 5, t), c1 = cell(i);
      var x = lerp(lerp(tohum.x, poz[i].x, dog), c1.x, kG), y = lerp(lerp(tohum.y, poz[i].y, dog), c1.y, kG);
      if (kG <= 0) {
        ctx.save(); ctx.globalAlpha = fadeAll; gezegen(ctx, x, y, st.r * 1.4 * dog, st, Math.min(1, dog * 1.6)); ctx.restore();
      } else {
        var rad = lerp(st.r * 1.4, 7, kG), al = 1 - seg(kR, 0.82, 1);
        if (kR > 0) {   // çerçeveden Dünya'ya sarmal iniş
          var ddx = c1.x - EX, ddy = c1.y - EY, an = Math.atan2(ddy, ddx) + kR * 1.9, di = Math.sqrt(ddx * ddx + ddy * ddy) * (1 - kR);
          x = EX + Math.cos(an) * di; y = EY + Math.sin(an) * di; rad = lerp(7, 3, kR);
        }
        ctx.save(); ctx.globalAlpha = fadeAll * al;
        if (kG < 1) gezegen(ctx, x, y, rad, st, 1 - kG);
        ctx.globalAlpha = fadeAll * al * kG;
        if (kR > 0) glow2(ctx, x, y, 16, "rgba(255,204,0,.7)", 1);
        ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(x, y, rad, 0, 6.2832); ctx.fill();
        ctx.globalAlpha = fadeAll * kG * (1 - gridOut);
        ctx.fillStyle = "rgba(255,255,255,0.75)";
        var lw = 70 * ease(seg(t, P.grid + 1.2 + stg, P.grid + 2.2 + stg));
        ctx.fillRect(c1.x + 14, c1.y - 2, lw, 3); ctx.fillRect(c1.x + 14, c1.y + 8, lw * 0.6, 3);
        ctx.restore();
      }
    }
    gunes();

    // alt yazılar
    ctx.save(); ctx.globalAlpha = fadeAll;
    altyazi(ctx, "Fikirler dağınık", seg(t, 1.0, 1.8) * (1 - seg(t, P.flip - 0.5, P.flip)));
    altyazi(ctx, "Her fikir yörüngesini buluyor", seg(t, P.flip + 0.9, P.flip + 1.6) * (1 - seg(t, P.grid - 0.5, P.grid)));
    ctx.restore();

    // 4) 12 yıldız: Dünya'dan çıkıp halkaya + "Senin projen"
    if (t >= P.stars) {
      var ringK = ease(seg(t, P.stars, P.stars + 2.4));
      for (var si = 0; si < 12; si++) {
        var sk = ease(clamp(ringK * 1.5 - si * 0.045)); if (sk <= 0) continue;
        var rp = ringPos(si), sx = lerp(EX, rp.x, sk), sy = lerp(EY, rp.y, sk), tw2 = 1 + 0.05 * Math.sin(t * 2.2 + si);
        ctx.save(); ctx.globalAlpha = fadeAll * Math.min(1, sk * 2); glow2(ctx, sx, sy, 24, "rgba(255,204,0,.5)", 1);
        ctx.fillStyle = GOLD; star(ctx, sx, sy, 13 * tw2 * (0.5 + 0.5 * sk), (1 - sk) * Math.PI); ctx.fill(); ctx.restore();
      }
      var cA = ease(seg(t, P.stars + 1.6, P.stars + 2.7));
      if (cA > 0) {
        ctx.save(); ctx.globalAlpha = fadeAll * cA; ctx.fillStyle = WHITE; ctx.font = "800 32px " + DISPLAY; ctx.fillText("Senin projen", 360, 612 + (1 - cA) * 10);
        ctx.fillStyle = GOLD; ctx.font = "500 18px " + BODY; ctx.fillText("başvuruya hazır", 360, 654 + (1 - cA) * 10); ctx.restore();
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
  var ADLAR = ["Samanyolu", "Gezegenler", "Mantıksal çerçeve", "Dünya"];
  [].forEach.call(items, function (li, i) { if (ADLAR[i]) li.textContent = ADLAR[i]; });
  var fig = canvas.closest ? canvas.closest("figure") : null; if (fig) fig.setAttribute("aria-label", "Samanyolundan Dünya'ya: dağınık fikirlerin projeye dönüşmesinin animasyonu");
  if (!window.KARA && KOK) { var ks = document.createElement("script"); ks.src = KOK + "../data/kara-noktalari.js"; ks.async = true; document.head.appendChild(ks); }
  var params = new URLSearchParams(location.search);
  var frozen = params.has("t") ? parseFloat(params.get("t")) : null;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FAZ_SON = [4.3, 8.3, 12.9, 20.4], FAZ_BAS = [0.2, P.flip, P.grid, P.ring];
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
