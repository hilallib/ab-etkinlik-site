/* Sayfa girişleri (hero): webinar = canlı yayın sahnesi, fon haritası = takımyıldız gökyüzü, hakkımızda = 2008'den bugüne zaman tüneli.
   Hepsi 2B tuval, zamana bağlı; hareket azaltmada tek durağan kare; mobilde hafif mod. Yazılar yalnız sitede yazan içerikten.
   Adres parametresi (yalnız önizleme): ?ft=6 zamanı dondurur. */
(function () {
  "use strict";
  var D = document, R = D.documentElement;
  var reduce = R.classList.contains("reduce");
  var coarse = window.matchMedia && matchMedia("(pointer: coarse)").matches;
  var LITE = innerWidth < 760 || coarse;
  var Q = new URLSearchParams(location.search), FT = Q.has("ft") ? parseFloat(Q.get("ft")) : null;
  var GOLD = "#FFCC00", SIG = "#3D8BFF", ICE = "#BFD8FF", BODY = '"Instrument Sans", "Helvetica Neue", Arial, sans-serif', MONO = '"IBM Plex Mono", ui-monospace, Menlo, monospace';
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function seg(v, a, b) { return clamp((v - a) / (b - a), 0, 1); }
  function ease(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  var sd = 5;
  function rnd() { sd = (sd * 9301 + 49297) % 233280; return sd / 233280; }

  /* ortak oynatıcı: görünürken çalışır, gizliyken durur, hareket azaltmada tek kare */
  function oynat(box, cv, ratio, kur) {
    var ctx = cv.getContext("2d"); if (!ctx) return;
    var W = 1, H = 1, dpr = 1, t0 = performance.now(), vis = true, run = false, ptr = { x: 0, y: 0, tx: 0, ty: 0, in: false }, M = kur(cv, ptr);
    function size() { dpr = Math.min(devicePixelRatio || 1, 2); W = box.clientWidth; H = Math.round(W * ratio); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.height = H + "px"; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); if (M.resize) M.resize(W, H); }
    function frame(now) {
      var t = FT != null ? FT : (now - t0) / 1000;
      ptr.x += (ptr.tx - ptr.x) * 0.08; ptr.y += (ptr.ty - ptr.y) * 0.08;
      ctx.clearRect(0, 0, W, H); M.draw(ctx, t, W, H, ptr);
      if (!reduce && FT == null && vis && !D.hidden) requestAnimationFrame(frame); else run = false;
    }
    function play() { if (run) return; run = true; requestAnimationFrame(frame); }
    size(); window.addEventListener("resize", function () { size(); play(); });
    cv.addEventListener("pointermove", function (e) { var r = cv.getBoundingClientRect(); ptr.tx = ((e.clientX - r.left) / r.width) * 2 - 1; ptr.ty = ((e.clientY - r.top) / r.height) * 2 - 1; ptr.in = true; ptr.px = e.clientX - r.left; ptr.py = e.clientY - r.top; if (M.move) M.move(ptr); if (reduce) play(); });
    cv.addEventListener("pointerleave", function () { ptr.tx = 0; ptr.ty = 0; ptr.in = false; if (M.leave) M.leave(); });
    if (M.click) cv.addEventListener("click", function (e) { M.click(ptr); });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { vis = e[0].isIntersecting; if (vis) play(); }).observe(cv);
    D.addEventListener("visibilitychange", function () { if (!D.hidden) play(); });
    (D.fonts ? D.fonts.ready : Promise.resolve()).then(function () { M.kare = reduce; play(); });
    return M;
  }
  function glow(ctx, x, y, r, c, a) { var g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c); g.addColorStop(1, "rgba(0,0,0,0)"); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 1; }

  /* ---------- WEBİNAR: canlı yayın sahnesi ---------- */
  function webinar(cv, ptr) {
    var N = LITE ? 26 : 46, dots = [];
    for (var i = 0; i < N; i++) dots.push({ a: rnd() * 6.2832, d: 0.58 + rnd() * 0.4, s: 1.4 + rnd() * 1.8 });
    var BARS = LITE ? 48 : 84, LIFE = 4.2, GAP = 1.7;
    return {
      draw: function (ctx, t, w, h, p) {
        var cx = w / 2, cy = h / 2, Rmax = Math.min(w, h) * 0.5, R0 = Rmax * 0.24;
        var sx = cx + p.x * w * 0.05, sy = cy + p.y * h * 0.05;
        glow(ctx, cx, cy, Rmax * 0.95, "rgba(61,139,255,.22)", 1);
        var pa = Math.atan2(p.y, p.x), pm = Math.min(1, Math.hypot(p.x, p.y));
        // ses dalgası çubukları
        for (var i = 0; i < BARS; i++) {
          var a = i / BARS * 6.2832, near = Math.max(0, Math.cos(a - pa)) * pm;
          var amp = 0.5 + 0.5 * Math.sin(t * 3.1 + i * 0.7) * Math.sin(t * 1.3 + i * 0.23 + 1), len = Rmax * (0.05 + 0.1 * amp + 0.12 * near * amp);
          var r1 = R0 * 1.32, x1 = cx + Math.cos(a) * r1, y1 = cy + Math.sin(a) * r1, x2 = cx + Math.cos(a) * (r1 + len), y2 = cy + Math.sin(a) * (r1 + len);
          ctx.strokeStyle = i % 7 === 0 ? GOLD : "rgba(95,160,255," + (0.55 + 0.4 * amp) + ")"; ctx.lineWidth = 2.2; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        }
        // yayın halkaları (İstanbul'dan dışarı) ve katılımcı noktaları
        var nR = Math.ceil((t + 0.01) / GAP);
        for (var k = Math.max(0, nR - 3); k <= nR; k++) {
          var age = t - k * GAP; if (age < 0 || age > LIFE) continue;
          var rr = lerp(R0 * 1.5, Rmax * 1.02, age / LIFE);
          ctx.strokeStyle = "rgba(255,204,0," + (0.55 * (1 - age / LIFE)) + ")"; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(sx, sy, rr, 0, 6.2832); ctx.stroke();
        }
        dots.forEach(function (d, i) {
          var dx = cx + Math.cos(d.a) * Rmax * d.d * 0.96, dy = cy + Math.sin(d.a) * Rmax * d.d * 0.96;
          var dist = Math.hypot(dx - sx, dy - sy), ageD = clamp((dist - R0 * 1.5) / (Rmax * 1.02 - R0 * 1.5), 0, 1) * LIFE;
          var since = t - ageD; since = since >= 0 ? ((since % GAP) + GAP) % GAP : -1;
          var lit = since >= 0 ? Math.exp(-since * 1.1) : 0;
          ctx.fillStyle = "rgba(141,184,255," + (0.28 + 0.1 * Math.sin(t + i)) + ")"; ctx.beginPath(); ctx.arc(dx, dy, d.s, 0, 6.2832); ctx.fill();
          if (lit > 0.02) {
            glow(ctx, dx, dy, 14 * lit + 6, GOLD, 0.8 * lit);
            ctx.strokeStyle = "rgba(255,204,0," + 0.4 * lit + ")"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(dx, dy); ctx.stroke();
            ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(dx, dy, d.s + 0.8 * lit, 0, 6.2832); ctx.fill();
          }
        });
        // mercek halkası
        ctx.strokeStyle = GOLD; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.arc(cx, cy, R0, 0, 6.2832); ctx.stroke();
        ctx.strokeStyle = "rgba(95,160,255,.8)"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(cx, cy, R0 * 0.8, 0, 6.2832); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, cy, R0 * 0.52, 0, 6.2832); ctx.stroke();
        for (var b = 0; b < 6; b++) { var ba = t * 0.25 + b * 1.0472; ctx.strokeStyle = "rgba(191,216,255,.45)"; ctx.beginPath(); ctx.moveTo(cx + Math.cos(ba) * R0 * 0.52, cy + Math.sin(ba) * R0 * 0.52); ctx.lineTo(cx + Math.cos(ba + 1.2) * R0 * 0.8, cy + Math.sin(ba + 1.2) * R0 * 0.8); ctx.stroke(); }
        glow(ctx, cx, cy, R0 * 0.5, "rgba(255,204,0,.9)", 0.5 + 0.2 * Math.sin(t * 2.4));
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(cx - R0 * 0.14, cy - R0 * 0.14, R0 * 0.07, 0, 6.2832); ctx.fill();
        // ON AIR
        var fs = Math.max(11, Rmax * 0.065); ctx.font = "600 " + fs + "px " + MONO; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        var bw = fs * 6.4, bh = fs * 1.9, bx = cx - bw / 2, by = cy - R0 - bh * 1.35;
        ctx.fillStyle = "rgba(2,10,36,.85)"; ctx.fillRect(bx, by, bw, bh); ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5; ctx.strokeRect(bx, by, bw, bh);
        ctx.fillStyle = GOLD; ctx.globalAlpha = 0.55 + 0.45 * (Math.sin(t * 4) > 0 ? 1 : 0.2); ctx.beginPath(); ctx.arc(bx + fs * 0.9, cy - R0 - bh * 0.4, fs * 0.28, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 1;
        ctx.fillText("ON AIR", cx + fs * 0.4, by + bh / 2 + 1);
        // yayın kaynağı: İstanbul
        ctx.font = "500 " + Math.max(9, fs * 0.8) + "px " + MONO; ctx.fillStyle = ICE; ctx.fillText("TÜRKİYE → AVRUPA", cx, cy + Rmax * 0.66);
      }
    };
  }

  /* ---------- FON HARİTASI: takımyıldız gökyüzü ---------- */
  function fon(cv, ptr) {
    var cl = [], hover = -1, W0 = 1, H0 = 1, rot = 0;
    var ogeler = [].slice.call(D.querySelectorAll(".fund-index > a, .fund-index > div"));
    var upc = (window.CAGRILAR || []).filter(function (c) { return Date.parse(c.tarih) > Date.now() && /Erasmus/.test(c.ad); }).sort(function (a, b) { return Date.parse(a.tarih) - Date.parse(b.tarih); })[0];
    ogeler.forEach(function (o, i) {
      var small = o.querySelector("small"), ad = o.textContent.replace(small ? small.textContent : "", "").trim(), hazir = o.tagName === "A" && !o.classList.contains("fi-sor"), href = hazir ? o.getAttribute("href") : "#dizin";
      var ang = i * 2.39996, rad = Math.sqrt((i + 0.6) / (ogeler.length + 0.6));
      var c = { ad: ad, hazir: hazir, href: href, x: Math.cos(ang) * rad * 0.9, y: Math.sin(ang) * rad * 0.86, stars: [], lines: [], seed: i * 3.7 };
      // program → eylem → çağrı hiyerarşisi (genel yapı; sayı veya iddia taşımaz)
      var head = { x: 0, y: 0, r: 5.2 }; c.stars.push(head);
      var ne = hazir ? 3 : 2;
      for (var e = 0; e < ne; e++) {
        var ea = ang + (e - (ne - 1) / 2) * 0.9 + 0.3, es = { x: Math.cos(ea) * 0.1, y: Math.sin(ea) * 0.1, r: 3.2 }; c.stars.push(es); c.lines.push([0, c.stars.length - 1]);
        var ni = e % 2 ? 1 : 2, ei = c.stars.length - 1;
        for (var k = 0; k < ni; k++) { var ca = ea + (k - (ni - 1) / 2) * 0.7 + 0.2, cs = { x: es.x + Math.cos(ca) * 0.075, y: es.y + Math.sin(ca) * 0.075, r: 2 }; c.stars.push(cs); c.lines.push([ei, c.stars.length - 1]); }
      }
      cl.push(c);
    });
    var bg = []; for (var b = 0; b < 90; b++) bg.push({ x: rnd() * 2 - 1, y: rnd() * 2 - 1, s: 0.6 + rnd() * 1.2, p: rnd() * 6 });
    var geo = {};
    /* v10 (04.12.2026): gökyüzü çizilerek kurulur, çizgilerde altın ışık akar, kayan yıldız bir fonu parlatır,
       imleç yaklaşınca takımyıldız öne çıkar ve komşu yıldızlar hafifçe kaçar. Yerler ve tıklama davranışı aynı. */
    cl.forEach(function (c, i) {
      c.t0 = 0.35 + i * 0.26; c.h = 0;
      c.stars.forEach(function (st, k) { var a = rnd() * 6.2832, d = 0.16 + rnd() * 0.3; st.sx = Math.cos(a) * d; st.sy = Math.sin(a) * d; st.d = k * 0.07; });
    });
    var BITIS = 0.35 + cl.length * 0.26 + 1.6, tPrev = null;
    function pos(c, st, w, h, t, px, py, kur, buyut) {
      var s = Math.min(w, h * 1.25) * 0.5, cx = w / 2, cy = h / 2;
      var k = 1 - ease(clamp(kur - st.d, 0, 1));
      var x = c.x + st.x * buyut + st.sx * k, y = c.y + st.y * buyut + st.sy * k, a = rot, xr = x * Math.cos(a) - y * Math.sin(a), yr = x * Math.sin(a) + y * Math.cos(a);
      return [cx + xr * s * 0.98 + px * 8 * (1 + c.seed % 1), cy + yr * s * 0.92 + py * 6 * (1 + c.seed % 1)];
    }
    function bul(ptr) {
      var best = -1, bd = 30;
      cl.forEach(function (c, i) { var g = geo[i]; if (!g) return; var d = Math.hypot(g[0] - ptr.px, g[1] - ptr.py); if (d < bd) { bd = d; best = i; } });
      return best;
    }
    return {
      resize: function (w, h) { W0 = w; H0 = h; },
      move: function (p) { hover = bul(p); cv.style.cursor = hover >= 0 ? "pointer" : ""; },
      leave: function () { hover = -1; cv.style.cursor = ""; },
      click: function (p) {
        var i = bul(p); if (i < 0) return; var hedef = D.querySelector(cl[i].href);
        if (hedef) hedef.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      },
      draw: function (ctx, t, w, h, p) {
        var T = reduce ? 999 : t, dt = tPrev == null ? 0.016 : clamp(t - tPrev, 0, 0.05); tPrev = t;
        rot = reduce ? 0 : Math.sin(t * 0.05) * 0.06 + (1 - ease(clamp(T / BITIS, 0, 1))) * 0.35;
        bg.forEach(function (s) { ctx.fillStyle = "rgba(191,216,255," + (0.25 + 0.25 * Math.sin(t * 1.2 + s.p)) + ")"; ctx.fillRect(w / 2 + s.x * w / 2, h / 2 + s.y * h / 2, s.s, s.s); });
        // meridyen çizgileri (yavaşça nefes alır)
        ctx.strokeStyle = "rgba(61,139,255,.1)"; ctx.lineWidth = 1;
        for (var q = 1; q < 4; q++) { var nf = 1 + 0.025 * Math.sin(t * 0.5 + q); ctx.beginPath(); ctx.ellipse(w / 2, h / 2, w * 0.15 * q * nf, h * 0.15 * q * nf, 0, 0, 6.2832); ctx.stroke(); }
        // kayan yıldız: her 5,5 sn'de bir fonun üstüne düşer
        var DON = 5.5, ks = T - BITIS, kn = Math.floor(ks / DON), kf = ks - kn * DON, hedefI = ks >= 0 && cl.length ? (kn * 7 + 3) % cl.length : -1, vurus = 0;
        if (hedefI >= 0 && kf > 0.9) vurus = clamp(1 - (kf - 0.9) / 1.6, 0, 1);
        var order = cl.map(function (_, i) { return i; }); if (hover >= 0) order.sort(function (a, b) { return (a === hover) - (b === hover); });
        var imx = p.in && !LITE ? p.px : -999, imy = p.in ? p.py : -999;
        order.forEach(function (i) {
          var c = cl[i], on = i === hover; c.h += ((on ? 1 : 0) - c.h) * Math.min(1, dt * 9);
          var kur = (T - c.t0) / 1.1, gor = clamp(kur * 2.2, 0, 1); if (gor <= 0) { geo[i] = null; return; }
          var parla = i === hedefI ? vurus : 0, dim = (hover >= 0 && !on ? 0.4 : 1) * gor, buyut = 1 + 0.75 * ease(c.h) + 0.25 * parla;
          var P = c.stars.map(function (st) { return pos(c, st, w, h, t, p.x, p.y, kur, buyut); });
          geo[i] = kur > 1 ? [P[0][0], P[0][1]] : null;
          // imleçten kaçış (üzerinde durulan takımyıldız hariç)
          if (!on && imx > -900) P.forEach(function (q) { var dx = q[0] - imx, dy = q[1] - imy, d = Math.hypot(dx, dy) || 1, f = Math.pow(clamp(1 - d / 110, 0, 1), 2) * 16; q[0] += dx / d * f; q[1] += dy / d * f; });
          var sicak = c.hazir || on || parla > 0.05;
          ctx.lineWidth = 1 + 0.8 * c.h + parla; ctx.strokeStyle = on || parla > 0.05 ? "rgba(255,204,0,.9)" : c.hazir ? "rgba(255,204,0,.45)" : "rgba(95,160,255,.5)";
          c.lines.forEach(function (l, li) {
            var lk = ease(clamp(kur - 0.75 - li * 0.14, 0, 1)); if (lk <= 0) return;
            var a = P[l[0]], b = P[l[1]];
            ctx.globalAlpha = dim; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(lerp(a[0], b[0], lk), lerp(a[1], b[1], lk)); ctx.stroke(); ctx.globalAlpha = 1;
            // çizgide akan altın ışık: programdan çağrıya
            if (lk >= 1 && !reduce && (!LITE || li % 2 === 0)) {
              var hz = 0.42 + 0.5 * c.h, f = (t * hz + c.seed * 0.37 + li * 0.29) % 1, fx = lerp(a[0], b[0], f), fy = lerp(a[1], b[1], f), fa = Math.sin(f * 3.1416) * dim;
              glow(ctx, fx, fy, 7 + 4 * c.h, GOLD, 0.75 * fa); ctx.globalAlpha = fa; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(fx, fy, 1.1, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 1;
            }
          });
          c.stars.forEach(function (st, k) {
            var tw = 0.75 + 0.25 * Math.sin(t * 2 + c.seed + k), rr = st.r * (1 + 0.45 * c.h + 0.6 * parla) * (LITE ? 0.9 : 1), dog = clamp((kur - st.d) * 3, 0, 1);
            var ilk = 1 + (1 - ease(clamp(kur - st.d, 0, 1))) * 1.4;   // yerine otururken parlar
            glow(ctx, P[k][0], P[k][1], rr * 3.4 * ilk, sicak ? GOLD : "#6FA8FF", clamp((k === 0 ? 0.7 : 0.4) * tw * dim * dog + parla * 0.5, 0, 1));
            ctx.fillStyle = k === 0 ? (sicak ? GOLD : "#fff") : ICE; ctx.globalAlpha = dim * dog; ctx.beginPath(); ctx.arc(P[k][0], P[k][1], rr * 0.55, 0, 6.2832); ctx.fill();
          });
          ctx.globalAlpha = 1;
          if (parla > 0) { var pr2 = 1 - parla; ctx.strokeStyle = "rgba(255,204,0," + parla * 0.8 + ")"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(P[0][0], P[0][1], 6 + pr2 * 46, 0, 6.2832); ctx.stroke(); }
          var ya = ease(clamp(kur - 1.1, 0, 1)); if (ya <= 0) return;
          var fs = lerp(Math.max(9, Math.min(11, w / 56)), LITE ? 18 : 22, c.h); ctx.font = (c.h > 0.5 ? "600 " : "500 ") + fs + "px " + (c.h > 0.5 ? BODY : MONO); ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
          ctx.fillStyle = c.h > 0.5 || parla > 0.3 ? "#fff" : "rgba(163,179,217," + (0.75 * dim * ya) + ")"; ctx.globalAlpha = ya; ctx.fillText(c.ad, P[0][0], P[0][1] - 11 - 22 * c.h);
          if (c.h > 0.5) { ctx.font = "600 13px " + MONO; ctx.fillStyle = c.hazir ? GOLD : ICE; ctx.globalAlpha = (c.h - 0.5) * 2; ctx.fillText(c.hazir ? "REHBER HAZIR · GİT" : "DİZİNDE GÖR", P[0][0], P[0][1] - 14); }
          ctx.globalAlpha = 1;
          // yaklaşan Erasmus+ çağrısı: kalp atışı (çift vuruş) + gün sayacı
          if (upc && /Erasmus/.test(c.ad)) {
            var kb = (t * 0.9) % 1, v1 = seg(kb, 0, 0.45), v2 = seg(kb, 0.18, 0.7);
            [v1, v2].forEach(function (v) { if (v <= 0 || v >= 1) return; ctx.strokeStyle = "rgba(255,204,0," + (1 - v) * 0.8 + ")"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(P[0][0], P[0][1], 8 + v * 28, 0, 6.2832); ctx.stroke(); });
            var gun = Math.ceil((Date.parse(upc.tarih) - Date.now()) / 864e5); ctx.font = "600 " + lerp(10, 13, c.h) + "px " + MONO; ctx.fillStyle = GOLD; ctx.textAlign = "center"; ctx.fillText("yaklaşan çağrı: " + gun + " gün", P[0][0], P[0][1] + (c.h > 0.5 ? 38 : 22));
          }
        });
        // kayan yıldızın kendisi (uçuş 0,9 sn)
        if (hedefI >= 0 && kf < 0.9 && geo[hedefI] && !reduce) {
          var g = geo[hedefI], u = ease(kf / 0.9), yon = kn % 2 ? 1 : -1, bx = g[0] + yon * w * 0.55, by = g[1] - h * 0.6;
          var x1 = lerp(bx, g[0], u), y1 = lerp(by, g[1], u), u0 = Math.max(0, u - 0.16), x0 = lerp(bx, g[0], u0), y0 = lerp(by, g[1], u0);
          var gr = ctx.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, "rgba(255,204,0,0)"); gr.addColorStop(1, "rgba(255,244,200,.95)");
          ctx.strokeStyle = gr; ctx.lineWidth = 2; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
          glow(ctx, x1, y1, 12, GOLD, 0.9);
        }
      }
    };
  }

  /* ---------- HAKKIMIZDA: 2008'den bugüne zaman tüneli ---------- */
  function zaman(cv, ptr) {
    var wrap = cv.closest(".zaman"), pts = [[0.07, 0.86], [0.07, 0.66], [0.38, 0.66], [0.38, 0.44], [0.69, 0.44], [0.69, 0.22], [0.94, 0.22]];
    var dugum = [
      { i: 0, yil: "2008", ad: "AB proje kampları", yer: [1, 0] },
      { i: 2, yil: "", ad: "Eğitimler, atölyeler, kamplar ve online programlar", yer: [1, 0] },
      { i: 4, yil: "2023", ad: "Yapay zekâyı proje yazımına entegre ediyoruz", yer: [1, 0] },
      { i: 6, yil: "Bugün", ad: "Birebir ve kuruma özel", yer: [-1, 0] }
    ];
    var len = [], tot = 0; for (var i = 1; i < pts.length; i++) { var d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); len.push(d); tot += d; }
    function at(k) { var d = k * tot, i = 0; while (i < len.length - 1 && d > len[i]) { d -= len[i]; i++; } var f = clamp(d / len[i], 0, 1); return [lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f)]; }
    function cum(idx) { var s = 0; for (var i = 0; i < idx; i++) s += len[i]; return s / tot; }
    function sarar(ctx, text, x, y, mw, lh) { var words = text.split(" "), line = "", yy = y; words.forEach(function (w) { var test = line ? line + " " + w : w; if (ctx.measureText(test).width > mw && line) { ctx.fillText(line, x, yy); line = w; yy += lh; } else line = test; }); ctx.fillText(line, x, yy); }
    var t1 = null;
    return {
      draw: function (ctx, t, w, h, p) {
        if (t1 == null) t1 = t;
        var pr = 1;
        if (!reduce) {
          var auto = clamp((t - t1) / 3.2, 0, 1), sc = 0;
          if (wrap) { var r = wrap.getBoundingClientRect(), tot2 = Math.max(1, (r.height - innerHeight) * 0.85); sc = clamp(-r.top / tot2, 0, 1); }
          pr = Math.max(wrap && wrap.classList.contains("sabit") ? sc : 0, wrap ? sc : auto);
          if (!wrap) pr = auto;
        }
        var bx = cv.closest(".hero-vis"); if (bx) bx.classList.toggle("bitti", pr > 0.97);
        var X = function (v) { return v * w; }, Y = function (v) { return v * h; };
        ctx.lineCap = "round"; ctx.lineJoin = "round";
        ctx.strokeStyle = "rgba(61,139,255,.35)"; ctx.lineWidth = 2; ctx.beginPath(); pts.forEach(function (q, i) { ctx[i ? "lineTo" : "moveTo"](X(q[0]), Y(q[1])); }); ctx.stroke();
        // ışık şeridi (ilerleme)
        var steps = Math.round(120 * pr); ctx.strokeStyle = GOLD; ctx.lineWidth = 3.4; ctx.shadowColor = GOLD; ctx.shadowBlur = 14; ctx.beginPath();
        for (var s = 0; s <= steps; s++) { var q = at(s / 120); ctx[s ? "lineTo" : "moveTo"](X(q[0]), Y(q[1])); } ctx.stroke(); ctx.shadowBlur = 0;
        var head = at(pr); glow(ctx, X(head[0]), Y(head[1]), 22, "#fff", 0.9); glow(ctx, X(head[0]), Y(head[1]), 40, GOLD, 0.5);
        // devre izlerinde koşan nabız
        if (!reduce) { var pk = (t * 0.18) % 1; if (pk <= pr) { var pp = at(pk); glow(ctx, X(pp[0]), Y(pp[1]), 12, ICE, 0.8); } }
        // dönüm noktaları
        var fs = Math.max(11, Math.min(15, w / 34));
        dugum.forEach(function (n, k) {
          var c = cum(n.i), q = pts[n.i], on = pr >= c - 0.001, a = on ? 1 : 0.35, x = X(q[0]), y = Y(q[1]);
          ctx.globalAlpha = a; ctx.fillStyle = "#020A24"; ctx.strokeStyle = on ? GOLD : SIG; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(x, y, 9, 0, 6.2832); ctx.fill(); ctx.stroke();
          if (on) glow(ctx, x, y, 26, GOLD, 0.45);
          var tx = x + n.yer[0] * 22; ctx.textAlign = n.yer[0] > 0 ? "left" : "right";
          if (k === 3) { tx = x - 20; ctx.textAlign = "right"; }
          if (n.yil) { ctx.font = "800 " + fs * 1.9 + "px Unbounded, " + BODY; ctx.fillStyle = on ? GOLD : ICE; ctx.fillText(n.yil, tx, y - fs * 0.5); }
          ctx.font = "500 " + fs + "px " + BODY; ctx.fillStyle = "#EAF0FF"; sarar(ctx, n.ad, tx, y + (n.yil ? fs * 1.5 : fs * 0.4), Math.min(w * 0.3, 230), fs * 1.3);
          ctx.globalAlpha = 1;
        });
      }
    };
  }

  var kur = { webinar: [webinar, 1], fon: [fon, 0.78], zaman: [zaman, 0.82] };
  [].slice.call(D.querySelectorAll("[data-hero]")).forEach(function (box) {
    var tip = box.getAttribute("data-hero"), cv = box.querySelector("canvas"), k = kur[tip]; if (!cv || !k) return;
    oynat(box, cv, k[1], k[0]);
  });
})();
