/* Konsorsiyum haritası (kurumsal sayfa): Avrupa + Türkiye nokta ağı üzerinde,
   İstanbul'daki kurumdan ortaklara ışıklı oklar uzanır, ortaklar birbirine bağlanır, konsorsiyum kurulur.
   Her kare yalnız zamana bağlıdır: draw(ctx, t, w, h) → cinecode ile MP4'e çevrilebilir. ?mt=8 → o karede durur. */
(function () {
  "use strict";
  var DUR = 16;
  var GOLD = "#FFCC00", SIG = "#3D8BFF", WHITE = "#FFFFFF";
  var BODY = '"Instrument Sans", Arial, sans-serif';
  var B = { lon0: -12, lon1: 46, lat0: 33, lat1: 63.5 };
  var HUB = { ad: "İstanbul", lat: 41.01, lon: 28.98 };
  var SETS = [
    [{ ad: "Brüksel", lat: 50.85, lon: 4.35 }, { ad: "Madrid", lat: 40.42, lon: -3.7 }, { ad: "Berlin", lat: 52.52, lon: 13.4 }, { ad: "Varşova", lat: 52.23, lon: 21.01 }],
    [{ ad: "Lizbon", lat: 38.72, lon: -9.14 }, { ad: "Roma", lat: 41.9, lon: 12.5 }, { ad: "Helsinki", lat: 60.17, lon: 24.94 }, { ad: "Dublin", lat: 53.35, lon: -6.26 }, { ad: "Atina", lat: 37.98, lon: 23.73 }]
  ];
  var CAPS = ["Kurumun", "Ortak arayışı", "Konsorsiyum", "Başvuru"];

  function proj(lat, lon, w, h) {
    var x = (lon - B.lon0) / (B.lon1 - B.lon0);
    var y = 1 - (lat - B.lat0) / (B.lat1 - B.lat0);
    return { x: x * w, y: y * h };
  }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function seg(t, a, b) { return clamp((t - a) / (b - a)); }
  function ease(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function curve(a, b, k) {                    // yukarı kavisli yay üzerinde nokta
    var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 - Math.hypot(b.x - a.x, b.y - a.y) * 0.28;
    var u = 1 - k;
    return { x: u * u * a.x + 2 * u * k * mx + k * k * b.x, y: u * u * a.y + 2 * u * k * my + k * k * b.y };
  }
  function arrow(ctx, a, b, k, color, wdt) {
    if (k <= 0) return;
    ctx.strokeStyle = color; ctx.lineWidth = wdt; ctx.beginPath();
    var p0 = curve(a, b, 0); ctx.moveTo(p0.x, p0.y);
    var n = 40, last = p0, prev = p0;
    for (var i = 1; i <= n * k; i++) { prev = last; last = curve(a, b, i / n); ctx.lineTo(last.x, last.y); }
    ctx.stroke();
    var ang = Math.atan2(last.y - prev.y, last.x - prev.x), s = 7 + wdt * 2;
    ctx.fillStyle = color; ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(last.x - Math.cos(ang - 0.45) * s, last.y - Math.sin(ang - 0.45) * s);
    ctx.lineTo(last.x - Math.cos(ang + 0.45) * s, last.y - Math.sin(ang + 0.45) * s);
    ctx.closePath(); ctx.fill();
  }
  function glow(ctx, x, y, r, color, a) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = a; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
  }

  function draw(ctx, t, w, h) {
    t = ((t % DUR) + DUR) % DUR;
    ctx.clearRect(0, 0, w, h);
    var u = w / 800;
    // nokta ağı
    var D = window.AVRUPA || [];
    ctx.fillStyle = "rgba(141,184,255,.42)";
    for (var i = 0; i < D.length; i += 2) {
      var p = proj(D[i + 1], D[i], w, h);
      ctx.fillRect(p.x - 1.3 * u, p.y - 1.3 * u, 2.6 * u, 2.6 * u);
    }
    var hub = proj(HUB.lat, HUB.lon, w, h);
    var setI = t < DUR / 2 ? 0 : 1, lt = t % (DUR / 2);        // her konsorsiyum 8 sn
    var set = SETS[setI].map(function (c) { var q = proj(c.lat, c.lon, w, h); q.ad = c.ad; return q; });
    var fade = 1 - seg(lt, 7.2, 8);

    ctx.save(); ctx.globalAlpha = fade;
    // 1) kurumdan ortaklara oklar
    set.forEach(function (c, n) {
      var k = ease(seg(lt, 0.6 + n * 0.35, 1.8 + n * 0.35));
      ctx.globalAlpha = fade;
      arrow(ctx, hub, c, k, "rgba(255,255,255,.85)", 1.6 * u);
      if (k >= 1) glow(ctx, c.x, c.y, 16 * u, "rgba(61,139,255,.9)", fade);
    });
    // 2) ortaklar arası ağ
    var net = ease(seg(lt, 3.4, 4.8));
    if (net > 0) {
      ctx.strokeStyle = "rgba(61,139,255,.7)"; ctx.lineWidth = 1.2 * u; ctx.setLineDash([4 * u, 5 * u]);
      for (var a = 0; a < set.length; a++) {
        var b = set[(a + 1) % set.length];
        ctx.globalAlpha = fade * net;
        ctx.beginPath(); ctx.moveTo(set[a].x, set[a].y); ctx.lineTo(set[a].x + (b.x - set[a].x) * net, set[a].y + (b.y - set[a].y) * net); ctx.stroke();
      }
      ctx.setLineDash([]);
    }
    // 3) konsorsiyum kuruldu: altın geri dönüş okları (fon)
    var back = ease(seg(lt, 5.0, 6.4));
    set.forEach(function (c) { ctx.globalAlpha = fade; arrow(ctx, c, hub, back, "rgba(255,204,0,.9)", 1.3 * u); });
    // şehir noktaları ve adları
    ctx.font = "500 " + Math.round(13 * u) + "px " + BODY; ctx.textAlign = "center";
    set.forEach(function (c, n) {
      var on = seg(lt, 1.6 + n * 0.35, 1.9 + n * 0.35);
      ctx.globalAlpha = fade * on;
      ctx.fillStyle = back > 0.95 ? GOLD : WHITE;
      ctx.beginPath(); ctx.arc(c.x, c.y, 4 * u, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(234,240,255,.9)"; ctx.fillText(c.ad, c.x, c.y - 12 * u);
    });
    ctx.restore();

    // merkez: İstanbul
    glow(ctx, hub.x, hub.y, 26 * u, "rgba(255,204,0,.8)", 0.6 + 0.3 * Math.sin(t * 3));
    ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(hub.x, hub.y, 5.5 * u, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = WHITE; ctx.font = "600 " + Math.round(14 * u) + "px " + BODY; ctx.textAlign = "left";
    ctx.fillText("Kurumun · İstanbul", hub.x + 12 * u, hub.y + 22 * u);
  }
  function phaseAt(t) { var lt = (((t % DUR) + DUR) % DUR) % (DUR / 2); return lt < 0.6 ? 0 : lt < 3.4 ? 1 : lt < 5.0 ? 2 : 3; }
  window.KonsorsiyumFilm = { draw: draw, duration: DUR };

  var cv = document.getElementById("konsorsiyum");
  if (!cv) return;
  var ctx = cv.getContext("2d"), caps = document.querySelectorAll("#konsorsiyum-adim li");
  var q = new URLSearchParams(location.search), frozen = q.has("mt") ? parseFloat(q.get("mt")) : null;
  if (frozen === null && matchMedia("(prefers-reduced-motion: reduce)").matches) frozen = 6.8;
  var W = 0, H = 0, start = performance.now(), running = false, visible = true, lastPh = -1;
  function resize() { var dpr = Math.min(devicePixelRatio || 1, 2); W = Math.round(cv.clientWidth * dpr); H = Math.round(W * 0.75); cv.width = W; cv.height = H; }
  function frame(now) {
    var t = frozen !== null ? frozen : (now - start) / 1000;
    draw(ctx, t, W, H);
    var ph = phaseAt(t);
    if (ph !== lastPh) { lastPh = ph; for (var i = 0; i < caps.length; i++) caps[i].classList.toggle("is-on", i === ph); }
    if (frozen === null && visible && !document.hidden) requestAnimationFrame(frame); else running = false;
  }
  function play() { if (running) return; running = true; requestAnimationFrame(frame); }
  resize(); window.addEventListener("resize", function () { resize(); play(); });
  if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) play(); }).observe(cv);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) play(); });
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(play);
})();
