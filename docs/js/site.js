/* Squarespace'e yapıştırılmış eski sayfa gövdeleri için: "İstanbul'dan …" → "Türkiye'den …". En başta çalışmalı (rehber ve asistan cümleleri buradan okur). */
(function () {
  var C = ["Brüksel'e", "giden proje", "Avrupa'ya"];
  function cevir(v) { C.forEach(function (c) { v = v.split("İstanbul'dan " + c).join("Türkiye'den " + c); }); return v; }
  document.querySelectorAll("[data-rehber],[data-cumleler],.lead,.as-balon,canvas[aria-label]").forEach(function (e) {
    ["data-rehber", "data-cumleler", "aria-label"].forEach(function (n) { var v = e.getAttribute(n); if (v && cevir(v) !== v) e.setAttribute(n, cevir(v)); });
    if (!e.children.length && cevir(e.textContent) !== e.textContent) e.textContent = cevir(e.textContent);
  });
})();

/* Aynı köprü: Squarespace'e yapışık gövdelerde eski Google yorum sayısı (105) → 114. Sayfalar gercek/'ten yeniden yapıştırılınca kaldırılabilir. */
(function () {
  function cevir(v) { return v.replace(/105(?= Google yorumu)/g, "114"); }
  document.querySelectorAll("[data-rehber]").forEach(function (e) { var v = e.getAttribute("data-rehber"); if (cevir(v) !== v) e.setAttribute("data-rehber", cevir(v)); });
  var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n;
  while ((n = w.nextNode())) if (n.nodeValue.indexOf("105 Google yorumu") > -1) n.nodeValue = cevir(n.nodeValue);
  document.querySelectorAll('script[type="application/ld+json"]').forEach(function (s) { var v = s.textContent, y = v.replace('"reviewCount": "105"', '"reviewCount": "114"'); if (y !== v) s.textContent = y; });
})();

/* Aynı köprü (03.12): ana sayfa "Eğitimler" bölümünde webinar kartı kalktı, başlık "İki yol"; bu bölümde fotoğraflı WhatsApp düğmesi yok. */
(function () {
  var y = document.getElementById("yollar"); if (!y) return;
  y.querySelectorAll('article a[href*="webinar-ab-proje-yazma"]').forEach(function (a) { var k = a.closest("article"); if (k) k.remove(); });
  y.querySelectorAll(".wa-mini").forEach(function (w) { w.remove(); });
  var h = y.querySelector("h2"), l = y.querySelector(".lead");
  if (h && h.textContent.indexOf("Üç yol") === 0) h.textContent = h.textContent.replace("Üç yol", "İki yol");
  if (l && l.textContent.indexOf("önce dinlemek") > -1) l.textContent = "Kendi projenle birebir çalışmak ya da ekibini eğitmek. Nereden başlayacağını sen seç.";
})();

/* AB Etkinlik: ortak arayüz davranışı (her sayfa).
   HUD saatleri · komut paleti (⌘K / Ctrl+K / "/") · sistem açılışı · kinetik başlıklar · sayaçlar · hologram kart eğimi ·
   kaydırmayla çizilen program akışı · kayan fon adları · imleç devre izi · ambient ses (kapalı başlar) · rehber · geri sayım radarı.
   Adres parametreleri (yalnız önizleme): ?boot=0 açılışı atlar · ?kp=1 komut paletini açık getirir. */
(function () {
  "use strict";
  var D = document, R = D.documentElement, B = D.body;
  R.classList.add("rv-ok");
  var KOK = B.getAttribute("data-kok") || "./";
  var reduce = R.classList.contains("reduce");
  var coarse = window.matchMedia && matchMedia("(pointer: coarse)").matches;
  if (coarse) R.classList.add("touch");
  var Q = new URLSearchParams(location.search);
  var home = !!D.getElementById("yolculuk");
  function $(s, c) { return (c || D).querySelector(s); }
  function $$(s, c) { return [].slice.call((c || D).querySelectorAll(s)); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function el(tag, cls, txt) { var e = D.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }


  /* ---------- yıldız halkaları: <svg data-ring> ve <g data-yildizlar="cx cy r"> ---------- */
  (function () {
    var NS = "http://www.w3.org/2000/svg";
    function starPath(cx, cy, Rr) {
      var d = ""; for (var k = 0; k < 10; k++) { var r = k % 2 ? Rr * 0.42 : Rr, a = -Math.PI / 2 + k * Math.PI / 5; d += (k ? "L" : "M") + (cx + Math.cos(a) * r).toFixed(2) + " " + (cy + Math.sin(a) * r).toFixed(2); }
      return d + "Z";
    }
    function ringStars(g, cx, cy, rad, size) {
      for (var i = 0; i < 12; i++) { var a = -Math.PI / 2 + i * Math.PI / 6, p = D.createElementNS(NS, "path"); p.setAttribute("d", starPath(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, size)); p.setAttribute("class", "st"); g.appendChild(p); }
    }
    $$("svg[data-ring]").forEach(function (svg) {
      svg.setAttribute("viewBox", "0 0 200 200");
      var orbit = D.createElementNS(NS, "circle"); orbit.setAttribute("cx", 100); orbit.setAttribute("cy", 100); orbit.setAttribute("r", 92); orbit.setAttribute("class", "orbit"); svg.appendChild(orbit);
      var g = D.createElementNS(NS, "g"); g.setAttribute("class", "spin-slow"); ringStars(g, 100, 100, 72, 9); svg.appendChild(g);
    });
    $$("[data-yildizlar]").forEach(function (g) { var v = g.getAttribute("data-yildizlar").split(" ").map(Number); ringStars(g, v[0], v[1], v[2], 5.5); });
  })();

  /* ---------- HUD: İstanbul / Brüksel saatleri ---------- */
  var clocks = $$("[data-saat]").map(function (n) {
    var tz = n.getAttribute("data-saat"), pre = tz.indexOf("Istanbul") > -1 ? "İST" : "BRÜ";
    var f; try { f = new Intl.DateTimeFormat("tr-TR", { timeZone: tz, hour: "2-digit", minute: "2-digit", hour12: false }); } catch (e) { f = null; }
    return { n: n, f: f, pre: pre };
  });
  function tick() { clocks.forEach(function (c) { if (c.f) c.n.textContent = c.pre + " " + c.f.format(new Date()); }); }
  tick(); setInterval(function () { if (!D.hidden) tick(); }, 1000);

  /* ---------- kaydırma değişkeni + devre hattı ---------- */
  var secs = $$("[data-rail]"), rail = $(".rail"), list = rail && $("ol", rail), fill = rail && $(".rail-fill"), items = [];
  if (rail && secs.length > 1) {
    items = secs.map(function (s, i) {
      var li = el("li"); li.style.top = (i / (secs.length - 1)) * 100 + "%"; li.style.marginTop = "-6px";
      var a = el("a"); a.href = "#" + s.id; var sp = el("span", "", s.getAttribute("data-rail")); a.appendChild(sp);
      a.setAttribute("aria-label", s.getAttribute("data-rail")); li.appendChild(a); list.appendChild(li); return li;
    });
    rail.classList.add("ready");
  }
  var tk = false, hudEl = $(".hud");
  function onScroll() {
    tk = false;
    var h = Math.max(1, D.documentElement.scrollHeight - innerHeight);
    if (hudEl) hudEl.style.setProperty("--sp", clamp(scrollY / h, 0, 1).toFixed(4));
    if (items.length) {
      var mid = innerHeight * 0.35, cur = 0;
      secs.forEach(function (s, i) { if (s.getBoundingClientRect().top < mid) cur = i; });
      var a = secs[cur].getBoundingClientRect(), nxt = secs[cur + 1], k = 0;
      if (nxt) { var b = nxt.getBoundingClientRect(); k = clamp((mid - a.top) / Math.max(1, b.top - a.top), 0, 1); }
      if (innerHeight + scrollY >= D.documentElement.scrollHeight - 4) { cur = secs.length - 1; k = 0; }
      fill.style.height = ((cur + k) / (secs.length - 1)) * 100 + "%";
      items.forEach(function (li, i) { li.classList.toggle("is-on", i === cur); li.classList.toggle("is-past", i < cur); });
      secs.forEach(function (s, i) { var hd = $(".sec-head", s); if (hd) hd.classList.toggle("is-on", i === cur || i < cur); });
    }
    flows(); marquee(); rehberGuncelle();
  }
  window.addEventListener("scroll", function () { if (!tk) { tk = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener("resize", onScroll);

  /* ---------- kinetik başlıklar (harf harf çözülür) ---------- */
  var GLYPH = "01<>/_#+=ABCDEFXZ$%";
  var decoding = [], dRun = false;
  function hazirla(elm) {
    if (elm._dc) return elm._dc;
    var chars = [];
    function walk(node) {
      [].slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = D.createDocumentFragment(), words = n.nodeValue.split(/(\s+)/);
          words.forEach(function (w) {
            if (!w) return;
            if (/^\s+$/.test(w)) { frag.appendChild(D.createTextNode(w)); return; }
            var ws = el("span", "dw");
            for (var i = 0; i < w.length; i++) {
              var c = el("span", "dch"); c.appendChild(D.createTextNode(w[i])); c.setAttribute("data-r", "·");
              ws.appendChild(c); chars.push(c);
            }
            frag.appendChild(ws);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && !/^(BR|SVG|IMG)$/i.test(n.tagName)) walk(n);
      });
    }
    walk(elm);
    elm._dc = chars;
    return chars;
  }
  function decode(elm, delay) {
    if (reduce || !elm || elm._dDone) return;
    elm._dDone = true;
    var chars = hazirla(elm), n = chars.length, step = Math.min(30, 800 / Math.max(1, n)), t0 = performance.now() + (delay || 0);
    chars.forEach(function (c, i) { c._t = t0 + i * step + Math.random() * 140; c.classList.add("pend"); });
    decoding.push({ chars: chars, last: 0 });
    if (!dRun) { dRun = true; requestAnimationFrame(dFrame); }
  }
  function dFrame(now) {
    for (var k = decoding.length - 1; k >= 0; k--) {
      var d = decoding[k], left = 0;
      d.chars.forEach(function (c) {
        if (c._ok) return;
        if (now >= c._t) { c._ok = true; c.classList.remove("pend"); return; }
        left++;
        if (now - (c._last || 0) > 55) { c._last = now; c.setAttribute("data-r", GLYPH[Math.floor(Math.random() * GLYPH.length)]); }
      });
      if (!left) decoding.splice(k, 1);
    }
    if (decoding.length) requestAnimationFrame(dFrame); else dRun = false;
  }
  var bootBekle = [];
  function decodeChapter(elm) {
    if (!elm) return;
    var run = function () { $$("h1, h2, .yb-no", elm).forEach(function (h, i) { decode(h, i * 120); }); };
    if (R.classList.contains("boot-done") || !D.getElementById("boot")) run(); else bootBekle.push(run);
  }
  window.addEventListener("ab:durak", function (e) { decodeChapter(e.detail && e.detail.el); rehberDurak(e.detail && e.detail.el); sesDurak(e.detail ? e.detail.i : 0); });

  /* ---------- belirme, sayaç, kinetik başlık: görünür olunca ---------- */
  var REV = ".sec-head, .panel, .split-list li, .fund-index > *, .faq details, .stars li, .contact-list li, .quotes figure, .chips li, .radar, .holo, .legal, .article > h3, .article > p, .article li, .windows li, .ka-table tr, .layer-title, .wa-buyuk";
  var ioRev;
  function revInit() {
    if (reduce || !("IntersectionObserver" in window)) return;
    ioRev = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return;
        var t = e.target; ioRev.unobserve(t);
        t.classList.add("in");
        if (t.hasAttribute("data-sayac") || $("[data-sayac]", t)) $$("[data-sayac]", t).concat(t.hasAttribute("data-sayac") ? [t] : []).forEach(sayac);
        var dh = t.matches("h1, h2, .kicker") ? t : null;
        if (dh) decode(dh);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    $$(REV).forEach(function (n) {
      if (n.closest(".yb")) return;
      n.classList.add("rv");
      var sib = n.parentNode ? [].slice.call(n.parentNode.children).indexOf(n) : 0;
      n.style.setProperty("--d", Math.min(sib, 6) * 0.07 + "s");
      ioRev.observe(n);
    });
    // fon kaynakları: adlar da başlıklar gibi harf harf çözülür
    $$(".fund-index > *").forEach(function (o) {
      var n = o.firstChild; if (!n || n.nodeType !== 3) return;
      var b = el("span", "fi-ad"); b.textContent = n.nodeValue.trim(); o.replaceChild(b, n);
    });
    // başlık ve kicker ayrıca çözülür
    var ioDec = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) { ioDec.unobserve(e.target); decode(e.target); } });
    }, { threshold: 0.4 });
    $$(".sec-head h2, .fi-ad, .layer-title, .article > h3, .windows h4, .kicker, .page-hero h1, .hero h1").forEach(function (h) { if (!h.closest(".yb")) ioDec.observe(h); });
    var ioSay = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) { ioSay.unobserve(e.target); sayac(e.target); } });
    }, { threshold: 0.5 });
    $$("[data-sayac]").forEach(function (n) { if (!n.closest(".yb")) ioSay.observe(n); });
  }
  function sayacYaz(n, v) {
    var dec = parseInt(n.getAttribute("data-ondalik") || "0", 10), grup = n.getAttribute("data-grup") !== "0", son = n.getAttribute("data-son") || "";
    n.textContent = v.toLocaleString("tr-TR", { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: grup }) + son;
  }
  function sayac(n) {
    if (n._say || reduce) return; n._say = true;
    var hedef = parseFloat(n.getAttribute("data-sayac")), t0 = performance.now(), dur = 1300;
    (function f(now) {
      var k = clamp((now - t0) / dur, 0, 1), e = 1 - Math.pow(1 - k, 3);
      sayacYaz(n, hedef * e);
      if (k < 1) requestAnimationFrame(f); else sayacYaz(n, hedef);
    })(t0);
  }
  window.ABUI = { decode: decode, sayac: sayac };
  // yolculukta sayaçlar (hero rakamları): bölüm etkinleşince
  window.addEventListener("ab:durak", function (e) { if (e.detail && e.detail.el) $$("[data-sayac]", e.detail.el).forEach(sayac); });
  revInit();

  /* ---------- hologram kartlar: imleçle eğilir, kenarında ışık gezinir ---------- */
  function tiltInit() {
    if (reduce || coarse) return;
    $$(".panel").forEach(function (p) {
      if (p.closest(".kmd, .yb")) return;
      var g = el("span", "glint"); g.setAttribute("aria-hidden", "true"); p.insertBefore(g, p.firstChild);
      var raf = 0, ex, ey;
      p.addEventListener("pointermove", function (e) {
        ex = e.clientX; ey = e.clientY;
        if (raf) return;
        raf = requestAnimationFrame(function () {
          raf = 0; var r = p.getBoundingClientRect(), x = (ex - r.left) / r.width, y = (ey - r.top) / r.height;
          p.style.setProperty("--ry", ((x - 0.5) * 7).toFixed(2) + "deg"); p.style.setProperty("--rx", ((0.5 - y) * 6).toFixed(2) + "deg");
          p.style.setProperty("--mx", (x * 100).toFixed(1) + "%"); p.style.setProperty("--my", (y * 100).toFixed(1) + "%");
        });
      });
      p.addEventListener("pointerleave", function () { p.style.setProperty("--rx", "0deg"); p.style.setProperty("--ry", "0deg"); });
    });
    // rehber sahnesi paralaksı
    $$(".holo").forEach(function (h) {
      h.addEventListener("pointermove", function (e) { var r = h.getBoundingClientRect(); h.style.setProperty("--hx", ((e.clientX - r.left) / r.width - 0.5).toFixed(2)); h.style.setProperty("--hy", ((e.clientY - r.top) / r.height - 0.5).toFixed(2)); });
      h.addEventListener("pointerleave", function () { h.style.setProperty("--hx", 0); h.style.setProperty("--hy", 0); });
    });
  }
  tiltInit();

  /* ---------- kaydırmayla çizilen akışlar + kayan fon adları ---------- */
  var flowEls = $$(".steps, .trace-steps");
  function flows() {
    flowEls.forEach(function (f) {
      var r = f.getBoundingClientRect(); if (r.bottom < -200 || r.top > innerHeight + 200) return;
      var horiz = f.classList.contains("trace-steps") && innerWidth > 900;
      var p = horiz ? clamp((innerHeight * 0.92 - r.top) / (innerHeight * 0.45), 0, 1) : clamp((innerHeight * 0.7 - r.top) / (r.height + innerHeight * 0.1), 0, 1);
      if (reduce) p = 1;
      f.style.setProperty(f.classList.contains("steps") ? "--sp" : "--tp", p.toFixed(3));
      var lis = $$(":scope > li", f);
      lis.forEach(function (li, i) { li.classList.toggle("on", p >= (i + 0.35) / lis.length); });
    });
  }
  var kayanlar = $$(".fund-names");
  function marquee() {
    if (reduce) return;
    kayanlar.forEach(function (u, i) {
      var box = u.parentNode, r = box.getBoundingClientRect(); if (r.bottom < -100 || r.top > innerHeight + 100) return;
      var over = Math.max(0, u.scrollWidth - box.clientWidth), pr = clamp(1 - (r.top + r.height) / (innerHeight + r.height), 0, 1);
      u.style.setProperty("--kx", (-(i % 2 ? 1 - pr : pr) * over).toFixed(1) + "px");
    });
  }

  /* ---------- imleç devre izi ---------- */
  (function iz() {
    var cv = $("#iz"); if (!cv || reduce) return;
    var ctx = cv.getContext("2d"); if (!ctx) return;
    var dpr = Math.min(devicePixelRatio || 1, 2), segs = [], rip = [], GRID = 34, last = null, run = false;
    function size() { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size(); window.addEventListener("resize", size);
    var flip = false;
    function add(x, y) {
      var gx = Math.round(x / GRID) * GRID, gy = Math.round(y / GRID) * GRID;
      if (!last) { last = { x: gx, y: gy }; return; }
      if (gx === last.x && gy === last.y) return;
      var pts = [];
      if (gx !== last.x && gy !== last.y) { flip = !flip; pts.push(flip ? { x: gx, y: last.y } : { x: last.x, y: gy }); }
      pts.push({ x: gx, y: gy });
      var prev = last, now = performance.now();
      pts.forEach(function (p) { segs.push({ a: prev, b: p, t: now }); prev = p; });
      last = { x: gx, y: gy };
      if (segs.length > 70) segs.splice(0, segs.length - 70);
      start();
    }
    function start() { if (!run) { run = true; requestAnimationFrame(draw); } }
    function draw(now) {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (var i = segs.length - 1; i >= 0; i--) {
        var s = segs[i], age = (now - s.t) / 1500;
        if (age >= 1) { segs.splice(i, 1); continue; }
        var a = 1 - age;
        ctx.strokeStyle = age < 0.12 ? "rgba(255,204,0," + a + ")" : "rgba(95,160,255," + a * 0.8 + ")";
        ctx.lineWidth = age < 0.12 ? 2 : 1.4; ctx.shadowColor = age < 0.12 ? "rgba(255,204,0,.9)" : "rgba(61,139,255,.8)"; ctx.shadowBlur = 8;
        ctx.beginPath(); ctx.moveTo(s.a.x, s.a.y); ctx.lineTo(s.b.x, s.b.y); ctx.stroke();
        ctx.fillStyle = "rgba(191,216,255," + a + ")"; ctx.beginPath(); ctx.arc(s.b.x, s.b.y, 2.2, 0, 6.3); ctx.fill();
      }
      for (var j = rip.length - 1; j >= 0; j--) {
        var r = rip[j], k = (now - r.t) / 900;
        if (k >= 1) { rip.splice(j, 1); continue; }
        ctx.shadowBlur = 0; ctx.strokeStyle = "rgba(255,204,0," + (1 - k) * 0.8 + ")"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(r.x, r.y, 6 + k * 46, 0, 6.3); ctx.stroke();
      }
      if (segs.length || rip.length) requestAnimationFrame(draw); else { run = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
    }
    window.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") add(e.clientX, e.clientY); }, { passive: true });
    window.addEventListener("pointerdown", function (e) { rip.push({ x: e.clientX, y: e.clientY, t: performance.now() }); last = null; start(); sesBlip(660); }, { passive: true });
    window.addEventListener("pointerleave", function () { last = null; });
  })();

  /* ---------- ambient ses (kapalı başlar, otomatik çalmaz) ---------- */
  var Ses = { ac: null, on: false };
  function sesKur() {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    var ac = Ses.ac = new AC();
    Ses.master = ac.createGain(); Ses.master.gain.value = 0;
    var comp = ac.createDynamicsCompressor(); Ses.master.connect(comp); comp.connect(ac.destination);
    var len = ac.sampleRate * 2.6, buf = ac.createBuffer(2, len, ac.sampleRate);
    for (var c = 0; c < 2; c++) { var d = buf.getChannelData(c); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8); }
    Ses.rev = ac.createConvolver(); Ses.rev.buffer = buf; var wet = ac.createGain(); wet.gain.value = 0.55; Ses.rev.connect(wet); wet.connect(Ses.master);
    Ses.filter = ac.createBiquadFilter(); Ses.filter.type = "lowpass"; Ses.filter.frequency.value = 520; Ses.filter.Q.value = 0.8;
    var pg = ac.createGain(); pg.gain.value = 0.07; Ses.filter.connect(pg); pg.connect(Ses.master); pg.connect(Ses.rev);
    [73.42, 110, 146.83, 185, 220].forEach(function (f, i) {
      [-7, 7].forEach(function (de) {
        var o = ac.createOscillator(); o.type = i % 2 ? "triangle" : "sawtooth"; o.frequency.value = f; o.detune.value = de;
        var g = ac.createGain(); g.gain.value = i < 2 ? 0.5 : 0.25; o.connect(g); g.connect(Ses.filter); o.start();
      });
    });
    var lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 180; lfo.connect(lg); lg.connect(Ses.filter.frequency); lfo.start();
    Ses.scale = [293.66, 329.63, 369.99, 440, 493.88, 587.33];
    Ses.timer = setInterval(function () { if (Ses.on && !D.hidden) pluck(Ses.scale[Math.floor(Math.random() * Ses.scale.length)] * (Ses.oct || 1), 0.1); }, 2800);
    return true;
  }
  function pluck(f, g) {
    var ac = Ses.ac; if (!ac) return;
    var t = ac.currentTime, o = ac.createOscillator(), e = ac.createGain(); o.type = "sine"; o.frequency.value = f;
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + 0.012); e.gain.exponentialRampToValueAtTime(0.0008, t + 1.8);
    o.connect(e); e.connect(Ses.master); e.connect(Ses.rev); o.start(t); o.stop(t + 1.9);
  }
  function sesBlip(f) { if (Ses.on) pluck(f, 0.06); }
  function sesDurak(i) { if (!Ses.on || !Ses.filter) return; Ses.filter.frequency.setTargetAtTime(420 + i * 170, Ses.ac.currentTime, 0.8); Ses.oct = 1 + i * 0.06; pluck(Ses.scale[i % Ses.scale.length] * 1.5, 0.09); }
  function sesToggle(force) {
    var open = force != null ? force : !Ses.on;
    if (open) {
      if (!Ses.ac && !sesKur()) return;
      Ses.ac.resume(); Ses.on = true; Ses.master.gain.setTargetAtTime(0.6, Ses.ac.currentTime, 0.35); pluck(440, 0.1);
    } else if (Ses.ac) {
      Ses.on = false; Ses.master.gain.setTargetAtTime(0, Ses.ac.currentTime, 0.2);
    }
    var b = $(".ses-btn"); if (b) { b.setAttribute("aria-pressed", Ses.on ? "true" : "false"); b.setAttribute("aria-label", Ses.on ? "Ambient sesi kapat" : "Ambient sesi aç"); }
  }
  var sb = $(".ses-btn"); if (sb) sb.addEventListener("click", function () { sesToggle(); });
  D.addEventListener("visibilitychange", function () { if (Ses.ac) { if (D.hidden) Ses.ac.suspend(); else if (Ses.on) Ses.ac.resume(); } });

  /* ---------- komut paleti ---------- */
  var kmd = $("#kmd"), kin = kmd && $(".kmd-input", kmd), klist = kmd && $(".kmd-liste", kmd), ksay = kmd && $(".kmd-say", kmd);
  var TRMAP = { "ı": "i", "ş": "s", "ğ": "g", "ü": "u", "ö": "o", "ç": "c", "â": "a", "î": "i", "û": "u" };
  function norm(s) { return String(s || "").toLocaleLowerCase("tr").replace(/[ışğüöçâîû]/g, function (c) { return TRMAP[c]; }); }
  var GRUP = ["Sayfalar", "Eğitimler", "Fonlar", "Eylemler"], kOge = [], kSel = 0, kOnceki = null, kAcik = false;
  function komutHazirla() {
    kOge = (window.KOMUTLAR || []).map(function (o, i) { return { o: o, i: i, h: norm([o.ad, o.ip, o.k, o.g, o.d].join(" ")) }; });
  }
  function dis(u) { return /^(https?:|mailto:)/.test(u || ""); }
  /* Squarespace'te KOK = GitHub (yalnız görsel/css/js için); sayfa adresleri sitenin kendi alan adında kalır. */
  function kUrl(o) { var u = o.url || ""; return dis(u) ? u : /^https?:/.test(KOK) ? "/" + u.replace(/\/(?=#|\?|$)/, "") : KOK + u; }
  var IK = {
    sayfa: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M9.5 12h6M9.5 16h6"/>',
    egitim: '<path d="M3 9l9-4 9 4-9 4z"/><path d="M7 11.5V16c2.5 2 7.5 2 10 0v-4.5"/>',
    fon: '<circle cx="12" cy="12" r="8"/><path d="M12 7l1.6 3.6 3.9.4-2.9 2.6.8 3.8L12 15.4 8.6 17.4l.8-3.8-2.9-2.6 3.9-.4z"/>',
    eylem: '<path d="M13 3L5 13h6l-1 8 8-10h-6z"/>',
    wa: '<path d="M4 20l1.3-4.2A8 8 0 1 1 8.4 18.7z"/><path d="M9.3 9.2c.3 2.4 2.1 4.2 4.5 4.6l1.1-1.1-1.8-1-.8.7c-.8-.4-1.4-1-1.7-1.8l.7-.8-1-1.8z"/>',
    mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="1.5"/><path d="M4 7l8 6 8-6"/>',
    ses: '<path d="M4 10v4h3l5 4V6L7 10z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
    ana: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>'
  };
  /* Menü satırları: her sayfanın küçük renkli dünyasında bir ülke aydınlanır (yalnız süs, yazı yok). url → [enlem, boylam, renk] */
  var ROTA = { "": [50.85, 4.35, [61, 139, 255]], "ab-proje-yazma-egitimi/": [46.6, 2.4, [255, 204, 0]], "ai-agent-nedir/": [58.8, 25.5, [45, 212, 207]], "kurumsal-ab-proje-egitimi/": [51.2, 10.4, [199, 125, 255]], "webinar-ab-proje-yazma/": [39.6, -8, [255, 111, 181]], "haberler/": [47.6, 14.1, [74, 222, 128]], "hakkimizda/": [42.8, 12.5, [255, 146, 72]], "iletisim/": [39, 35, [255, 92, 92]], "testimonials/": [40.2, -3.6, [120, 200, 255]] };
  var KARA = ["............####....................", "......#####.####....#.....###.......", ".#########.#.#..#..#################", ".....#######.....################.#.", "......######.....################...", "......####.......###.#########.#....", ".......##.......##############......", "........##......#######..##.#.#.....", "..........###....######.....##......", "..........####.....###......#####...", "...........###.....####........##...", "...........##......##........####...", "...........#........#...........#..#", "...........#.......................#", "...........#........................", "....................................", "####################################", "####################################"];
  var KR = Math.PI / 180, karaN = [], kureler = [], kureRaf = 0;
  KARA.forEach(function (sat, r) { for (var c = 0; c < 36; c++) if (sat.charAt(c) === "#") for (var k = 0; k < 2; k++) { var la = (85 - r * 10 + (k ? -2.5 : 2.5)) * KR, lo = (-175 + c * 10 + (k ? 2.5 : -2.5)) * KR; karaN.push([Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)]); } });
  function kureCiz(k, t) {
    var cv = k.cv, S = cv.width, ctx = cv.getContext("2d"), r = S * 0.44, cx = S / 2, cy = S / 2, sec = k.a.getAttribute("aria-selected") === "true", c = k.c.join(",");
    k.g += ((sec ? 1 : 0) - k.g) * 0.14;
    var lo0 = (k.lon + (1 - k.g) * Math.sin(t * 0.45 + k.i * 1.3) * 34) * KR, la0 = (k.lat * 0.6 + 6) * KR, cl = Math.cos(la0), sl = Math.sin(la0), co = Math.cos(lo0), so = Math.sin(lo0);
    function pr(x, y, z) { var x1 = x * co - z * so, z1 = x * so + z * co; return [cx + x1 * r, cy - (y * cl - z1 * sl) * r, y * sl + z1 * cl]; }
    ctx.clearRect(0, 0, S, S);
    var gr = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r); gr.addColorStop(0, "rgba(" + c + "," + (0.55 + 0.3 * k.g) + ")"); gr.addColorStop(1, "rgba(" + c + ",.14)");
    ctx.fillStyle = "#04123a"; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.2832); ctx.fill(); ctx.fillStyle = gr; ctx.fill();
    var d = Math.max(1, S / 30), la = k.lat * KR, lo = k.lon * KR, ux = Math.cos(la) * Math.sin(lo), uy = Math.sin(la), uz = Math.cos(la) * Math.cos(lo), nb = 0.75 + 0.25 * Math.sin(t * 3 + k.i);
    for (var i = 0; i < karaN.length; i++) {
      var n = karaN[i], p = pr(n[0], n[1], n[2]); if (p[2] <= 0.05) continue;
      ctx.fillStyle = "rgba(255,255,255," + (0.16 + 0.34 * p[2]) + ")"; ctx.fillRect(p[0] - d / 2, p[1] - d / 2, d, d);
    }
    /* seçili ülke: parlak, yumuşak nefes alan leke */
    var q = pr(ux, uy, uz);
    if (q[2] > 0) {
      var rr = S * (0.15 + 0.03 * k.g), lg = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], rr * 1.9); lg.addColorStop(0, "rgba(255,255,255," + 0.95 * nb + ")"); lg.addColorStop(0.35, "rgba(255,244,190," + 0.8 * nb + ")"); lg.addColorStop(1, "rgba(255,244,190,0)");
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.2832); ctx.clip(); ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(q[0], q[1], rr * 1.9, 0, 6.2832); ctx.fill(); ctx.restore();
    }
    ctx.strokeStyle = "rgba(" + c + "," + (0.75 + 0.25 * k.g) + ")"; ctx.lineWidth = Math.max(1, S / 40); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.2832); ctx.stroke();
  }
  function kureDon(ts) {
    kureRaf = 0; if (!kAcik || !kureler.length) return;
    if (!coarse || !kureDon.s || ts - kureDon.s > 30) { kureDon.s = ts; kureler.forEach(function (k) { kureCiz(k, ts / 1000); }); }
    if (!reduce) kureRaf = requestAnimationFrame(kureDon);
  }
  function rozet(o) {
    var t = o.g === "Eğitimler" ? "egitim" : o.g === "Fonlar" ? "fon" : o.g === "Sayfalar" ? (o.url === "" ? "ana" : "sayfa") : /wa\.me/.test(o.url || "") ? "wa" : /^mailto:/.test(o.url || "") ? "mail" : o.eylem === "ses" ? "ses" : "eylem";
    var b = el("span", "kmd-r kmd-r-" + (o.eylem === "asistan" ? "asistan" : t)); b.setAttribute("aria-hidden", "true");
    if (o.eylem === "asistan") { var im = D.createElement("img"); im.src = KOK + "assets/img/hilal-yari-robot.webp"; im.alt = ""; im.width = 30; im.height = 30; b.appendChild(im); }
    else if (t === "wa") { b.innerHTML = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + IK.wa + '</svg>'; }
    else b.innerHTML = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + IK[t] + '</svg>';
    return b;
  }
  function kRender(q) {
    var toks = norm(q).split(/\s+/).filter(Boolean), res = [];
    kOge.forEach(function (x) {
      var sc = 0, ok = true;
      toks.forEach(function (t) { var p = x.h.indexOf(t); if (p < 0) ok = false; else sc += p === 0 ? 3 : (x.h.charAt(p - 1) === " " ? 2 : 1); });
      if (ok) res.push({ x: x, sc: toks.length ? sc : 0 });
    });
    var secili = [], frag = D.createDocumentFragment(), n = 0;
    kureler = [];
    GRUP.forEach(function (g) {
      var rows = res.filter(function (r) { return r.x.o.g === g; });
      if (toks.length) rows.sort(function (a, b) { return b.sc - a.sc || a.x.i - b.x.i; });
      if (!rows.length) return;
      var gh = el("div", "kmd-g kmd-g-" + GRUP.indexOf(g), g); gh.setAttribute("role", "presentation"); frag.appendChild(gh);
      rows.forEach(function (r) {
        var o = r.x.o, a = el(o.eylem ? "button" : "a", "kmd-o");
        a.setAttribute("role", "option"); a.id = "kmd-o" + n; a.setAttribute("aria-selected", "false");
        if (!o.eylem) { a.href = kUrl(o); if (/^https?:/.test(o.url)) { a.target = "_blank"; a.rel = "noopener"; } } else a.type = "button";
        a._o = o;
        var ro = g === "Sayfalar" && !o.eylem && ROTA[o.url];
        if (ro) {
          a.classList.add("kmd-d"); a.style.setProperty("--rc", ro[2].join(","));
          var kk = el("span", "kmd-kure"); kk.setAttribute("aria-hidden", "true");
          var cv = D.createElement("canvas"), px = Math.round(40 * Math.min(2, window.devicePixelRatio || 1)); cv.width = cv.height = px; kk.appendChild(cv); a.appendChild(kk);
          kureler.push({ cv: cv, a: a, lat: ro[0], lon: ro[1], c: ro[2], i: n, g: 0 });
        } else a.appendChild(rozet(o));
        a.appendChild(el("b", "", o.ad));
        if (o.d) a.appendChild(el("em", o.d === "Rehber hazır" ? "" : "h", o.d));
        if (o.ip) a.appendChild(el("small", "", o.ip));
        a.addEventListener("mousemove", function () { kSec(secili.indexOf(a), false); });
        a.addEventListener("touchstart", function () { kSec(secili.indexOf(a), false); }, { passive: true });
        a.addEventListener("click", function (e) { e.preventDefault(); kGit(a); });
        frag.appendChild(a); secili.push(a); n++;
      });
    });
    klist.innerHTML = "";
    if (!secili.length) klist.appendChild(el("div", "kmd-bos", "Eşleşen sonuç yok. Sayfa, eğitim ya da fon adı dene."));
    klist.appendChild(frag); klist._sec = secili; ksay.textContent = secili.length + " sonuç";
    kSel = 0; kSec(0, true);
    if (kureler.length) { if (reduce) kureler.forEach(function (k) { k.g = 1; kureCiz(k, 0); k.g = 0; }); else if (!kureRaf) kureRaf = requestAnimationFrame(kureDon); }
  }
  function kSec(i, scroll) {
    var s = klist._sec || []; if (!s.length) { kin.removeAttribute("aria-activedescendant"); return; }
    i = (i + s.length) % s.length; s.forEach(function (a, j) { a.setAttribute("aria-selected", j === i ? "true" : "false"); });
    kSel = i; kin.setAttribute("aria-activedescendant", s[i].id);
    if (scroll) s[i].scrollIntoView({ block: "nearest" });
  }
  function kGit(a) {
    var o = a._o; sesBlip(520);
    if (o.eylem === "ses") { kapat(); sesToggle(); return; }
    if (o.eylem === "asistan") { kapat(); hibeAc(null); return; }
    if (/^https?:/.test(o.url)) { kapat(); window.open(o.url, "_blank", "noopener"); return; }
    if (reduce || /^mailto:/.test(o.url || "")) { kapat(); location.href = kUrl(o); return; }
    a.classList.add("gidiyor"); setTimeout(function () { kapat(); location.href = kUrl(o); }, 140);
  }
  function ac(q) {
    if (!kmd || kAcik) return;
    if (!kOge.length) komutHazirla();
    kAcik = true; kOnceki = D.activeElement; kmd.hidden = false; R.style.overflow = "hidden";
    kin.value = q || ""; kRender(kin.value); kin.focus();
    $$(".kmd-btn").forEach(function (b) { b.setAttribute("aria-expanded", "true"); }); sesBlip(740);
  }
  function kapat() {
    if (!kAcik) return; kAcik = false; kmd.hidden = true; R.style.overflow = "";
    $$(".kmd-btn").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
    if (kOnceki && kOnceki.focus) kOnceki.focus();
  }
  if (kmd) {
    kin.addEventListener("input", function () { kRender(kin.value); });
    kmd.addEventListener("click", function (e) { if (e.target.hasAttribute("data-kapat")) kapat(); });
    kmd.addEventListener("keydown", function (e) {
      var s = klist._sec || [];
      if (e.key === "ArrowDown") { e.preventDefault(); kSec(kSel + 1, true); }
      else if (e.key === "ArrowUp") { e.preventDefault(); kSec(kSel - 1, true); }
      else if (e.key === "Home" && e.target === kin && !kin.value) { e.preventDefault(); kSec(0, true); }
      else if (e.key === "Enter" && s[kSel] && e.target === kin) { e.preventDefault(); kGit(s[kSel]); }
      else if (e.key === "Tab") { // odak tuzağı: yalnız giriş kutusu ve kapat düğmesi
        var f = [kin, $(".kmd-x", kmd)], i = f.indexOf(D.activeElement);
        e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });
    $$(".kmd-btn").forEach(function (b) { b.addEventListener("click", function () { ac(); }); });
  }
  D.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName) || "", yaz = /^(INPUT|TEXTAREA|SELECT)$/.test(tag) || (e.target && e.target.isContentEditable);
    if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) { e.preventDefault(); kAcik ? kapat() : ac(); }
    else if (e.key === "/" && !yaz && !kAcik && !e.metaKey && !e.ctrlKey) { e.preventDefault(); ac(); }
    else if (e.key === "Escape") { if (kAcik) kapat(); else rehberKapat(); }
  });
  if (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) { /* ⌘K varsayılan */ } else { $$(".kmd-btn kbd").forEach(function (k) { k.textContent = "Ctrl K"; }); }

  /* ---------- rehber (yüzen): sayfadaki bölüme göre site içeriğinden bir cümle ---------- */
  var rbtn = $(".rehber-dugme"), rbox = $("#hibe-panel"), rtxt = $(".rehber-metin"), rSon = "";
  var RH = window.REHBER || {};
  var rSecs = $$("[data-rehber]");
  function rehberYaz(t) { if (rtxt && t && t !== rSon) { rSon = t; rtxt.textContent = t; } }
  function rehberGuncelle() {
    if (!rtxt) return;
    var yol = D.getElementById("yolculuk");
    if (yol && !reduce && !R.classList.contains("no-webgl") && yol.getBoundingClientRect().bottom > innerHeight * 0.5) return;   // yolculukta metni bölüm olayı yazar
    var mid = innerHeight * 0.45, t = RH.genel || "";
    rSecs.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top < mid && r.bottom > mid && !s.classList.contains("yb")) t = s.getAttribute("data-rehber"); });
    rehberYaz(t);
  }
  function rehberDurak(elm) { if (elm) rehberYaz(elm.getAttribute("data-rehber") || RH.genel); }
  function rehberKapat() { hibeKapat(); }
  if (rbtn) {
    rehberYaz(RH.genel);
    rbtn.addEventListener("click", function () { if (rbox.hidden) hibeAc(rbtn); else hibeKapat(); sesBlip(600); });
  }


  /* ---------- HiBe AI Asistanı paneli: iframe yalnız ilk açılışta oluşur ---------- */
  var hOnce = null, hIframe = null, hZaman = 0;
  function hibeAc(tetik) {
    if (!rbox) return;
    hOnce = tetik || D.activeElement; rbox.hidden = false; if (rbtn) rbtn.setAttribute("aria-expanded", "true");
    if (innerWidth <= 700) R.style.overflow = "hidden";
    requestAnimationFrame(function () { rbox.classList.add("acik"); });
    if (!hIframe) {
      var govde = $(".hibe-govde", rbox), yukle = $(".hibe-yukle", rbox), hata = $(".hibe-hata", rbox);
      hIframe = D.createElement("iframe"); hIframe.title = "HiBe AI Asistanı"; hIframe.loading = "lazy"; hIframe.setAttribute("allow", "clipboard-write"); hIframe.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
      hIframe.addEventListener("load", function () { clearTimeout(hZaman); yukle.hidden = true; hIframe.classList.add("hazir"); });
      hZaman = setTimeout(function () { if (!hIframe.classList.contains("hazir")) { yukle.hidden = true; hata.hidden = false; } }, 12000);
      hIframe.src = (window.SITE || {}).hibeAsistan || $(".hibe-yeni", rbox).href;
      govde.appendChild(hIframe);
    }
    setTimeout(function () { var x = $(".hibe-x", rbox); if (x) x.focus(); }, 60);
  }
  function hibeKapat() {
    if (!rbox || rbox.hidden) return;
    rbox.classList.remove("acik"); rbox.hidden = true; R.style.overflow = "";
    if (rbtn) rbtn.setAttribute("aria-expanded", "false");
    if (hOnce && hOnce.focus) hOnce.focus();
  }
  window.ABUI.hibeAc = hibeAc;
  if (rbox) {
    $(".hibe-x", rbox).addEventListener("click", hibeKapat);
    rbox.addEventListener("keydown", function (e) {
      if (e.key === "Tab") {
        var f = [$(".hibe-yeni", rbox), $(".hibe-x", rbox)].concat(hIframe ? [hIframe] : []), i = f.indexOf(D.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
  }
  $$("[data-asistan-panel]").forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); hibeAc(a); }); });

  /* ---------- çağrı radarı: yalnız kaynaklı son tarih; geçen tarih gizlenir ---------- */
  (function radar() {
    var kutular = $$("[data-radar]"); if (!kutular.length) return;
    var veri = (window.CAGRILAR || []).filter(function (c) { return Date.parse(c.tarih) > Date.now(); }).sort(function (a, b) { return Date.parse(a.tarih) - Date.parse(b.tarih); });
    if (!veri.length) return;                     // kaynaklı tarih yoksa hiçbir şey gösterilmez
    var fmt; try { fmt = new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }); } catch (e) { fmt = null; }
    var hepsi = [];
    kutular.forEach(function (k) {
      var adet = parseInt(k.getAttribute("data-radar"), 10) || 3;
      k.hidden = false; k.innerHTML = "";
      k.appendChild(el("div", "radar-bas", "Yaklaşan son başvuru tarihleri"));
      var ul = el("ul", "radar-liste");
      veri.slice(0, adet).forEach(function (c) {
        var li = el("li"), b = el("b", "", c.ad), s = el("div", "radar-say"), d = c.tarih, parts = {};
        ["gün", "saat", "dk", "sn"].forEach(function (u) { var sp = el("span"); sp.appendChild(el("i", "", "0")); sp.appendChild(el("small", "", u)); s.appendChild(sp); parts[u] = sp.firstChild; });
        li.appendChild(b); li.appendChild(s);
        li.appendChild(el("p", "radar-not", (fmt ? fmt.format(new Date(d)) : d) + " (İstanbul saati)"));
        ul.appendChild(li); hepsi.push({ d: Date.parse(d), p: parts, li: li });
      });
      k.appendChild(ul);
      var not = el("p", "radar-not"); not.appendChild(D.createTextNode("Kaynak: "));
      var a = el("a", "", veri[0].kaynak.ad); a.href = veri[0].kaynak.url; a.rel = "noopener"; not.appendChild(a);
      not.appendChild(D.createTextNode(". Bu tarihler ikincil bir kaynaktan alındı; başvurmadan önce "));
      var a2 = el("a", "", "Erasmus+ Programme Guide 2027'de"); a2.href = window.CAGRI_REHBER_URL || "#"; a2.rel = "noopener"; not.appendChild(a2);
      not.appendChild(D.createTextNode(" doğrula."));
      k.appendChild(not);
    });
    function say() {
      var now = Date.now();
      hepsi.forEach(function (h) {
        var ms = Math.max(0, h.d - now), s = Math.floor(ms / 1000);
        h.p["gün"].textContent = Math.floor(s / 86400); h.p["saat"].textContent = ("0" + Math.floor(s % 86400 / 3600)).slice(-2);
        h.p["dk"].textContent = ("0" + Math.floor(s % 3600 / 60)).slice(-2); h.p["sn"].textContent = ("0" + (s % 60)).slice(-2);
        h.li.style.setProperty("--k", (1 - clamp(ms / (150 * 864e5), 0, 1)).toFixed(3));
      });
    }
    say(); setInterval(function () { if (!D.hidden) say(); }, 1000);
  })();

  /* ---------- rehber videosu katmanı (ileride): yeşil ekran ya da alfa; Dinle ile başlar ---------- */
  (function rehberVideo() {
    var v = RH.video, btn = $(".rehber-dinle"); if (!v || !btn) return;
    btn.disabled = false; btn.textContent = "Dinle"; btn.removeAttribute("title");
    var katman = $(".holo-katman"), vid = null;
    btn.addEventListener("click", function () {
      if (!katman) return;
      if (!vid) {
        vid = D.createElement("video"); vid.playsInline = true; vid.preload = "auto"; vid.setAttribute("aria-hidden", "true");
        vid.src = KOK + (v.mp4 || v.webm);
        if (v.alfa === "yesil") {
          var cv = D.createElement("canvas"), cx = cv.getContext("2d"); katman.appendChild(cv);
          vid.addEventListener("play", function paint() {
            if (vid.paused || vid.ended) return;
            cv.width = vid.videoWidth; cv.height = vid.videoHeight; cx.drawImage(vid, 0, 0);
            var im = cx.getImageData(0, 0, cv.width, cv.height), d = im.data;
            for (var i = 0; i < d.length; i += 4) { if (d[i + 1] > 120 && d[i + 1] > d[i] * 1.35 && d[i + 1] > d[i + 2] * 1.35) d[i + 3] = 0; }
            cx.putImageData(im, 0, 0); requestAnimationFrame(paint);
          });
        } else katman.appendChild(vid);
        vid.addEventListener("ended", function () { btn.textContent = "Dinle"; });
      }
      vid.currentTime = 0; vid.play(); btn.textContent = "Oynuyor…";
    });
  })();

  /* ---------- sistem açılışı (yalnız ana sayfa, oturumda bir kez) ---------- */
  function bootBitti() {
    R.classList.add("boot-done");
    var run; while ((run = bootBekle.shift())) run();
  }
  (function boot() {
    var atla = Q.get("boot") === "0";
    var goruldu = false; try { goruldu = !!sessionStorage.getItem("ab_boot"); } catch (e) { }
    if (B.getAttribute("data-sayfa") !== "index" || reduce || atla || goruldu) { bootBitti(); return; }
    var b = el("div", "boot"); b.id = "boot"; b.setAttribute("aria-hidden", "true");
    b.innerHTML = '<div class="boot-kutu"><div class="boot-baslik">AB ETKİNLİK <span>//</span> GÖREV KONTROL</div>' +
      '<div class="boot-s"><span>Uydu bağlantısı</span><b>TAMAM</b></div>' +
      '<div class="boot-s"><span>Harita: Türkiye → Brüksel</span><b>TAMAM</b></div>' +
      '<div class="boot-s"><span>12 yıldız hizalandı</span><b>TAMAM</b></div>' +
      '<div class="boot-s"><span>Fon kanalı</span><b>AÇIK</b></div>' +
      '<div class="boot-bar"><i></i></div><div class="boot-atla">Geçmek için dokun ya da bir tuşa bas</div></div>';
    B.appendChild(b);
    var rows = $$(".boot-s", b), bar = $(".boot-bar i", b), i = 0, done = false;
    function bit() {
      if (done) return; done = true; try { sessionStorage.setItem("ab_boot", "1"); } catch (e) { }
      b.classList.add("bitti"); setTimeout(function () { b.remove(); }, 700); bootBitti();
    }
    (function step() {
      if (done) return;
      if (i < rows.length) { rows[i].classList.add("on"); bar.style.width = ((i + 1) / rows.length) * 100 + "%"; i++; setTimeout(step, 330); } else setTimeout(bit, 380);
    })();
    b.addEventListener("click", bit); D.addEventListener("keydown", bit, { once: true });
  })();

  /* ---------- kenetlenme: veri yolu, ilk durum ---------- */
  onScroll();
  // sahne.js yüklenemezse (ağ hatası) yolculuk yığılmış düzene geçer
  setTimeout(function () { if (!window.__ABSAHNE && home) R.classList.add("no-webgl"); }, 5000);
  if (Q.get("kp") === "1") setTimeout(function () { ac(); }, 400);
})();

/* ---------- Hibe AI Asistanı sahnesi + yorum duvarı ---------- */
(function () {
  "use strict";
  var D = document, reduce = D.documentElement.classList.contains("reduce");
  function $$(s, c) { return [].slice.call((c || D).querySelectorAll(s)); }

  // asistan balonu: site içeriğinden cümleler sırayla yazılır
  var bal = D.querySelector(".as-balon");
  if (bal && !reduce) {
    var c = (bal.getAttribute("data-cumleler") || "").split("|"), i = 0;
    setInterval(function () {
      if (D.hidden) return;
      bal.classList.add("sol");
      setTimeout(function () { i = (i + 1) % c.length; bal.textContent = c[i]; bal.classList.remove("sol"); }, 350);
    }, 5200);
  }
  $$("[data-asistan-ac]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (window.ABUI && ABUI.hibeAc) ABUI.hibeAc(b);
    });
  });

  // yorum duvarı: baş harfli hologram avatar (fotoğraf yalnız izin:"var" ise), yatay kayan duvar, tıklayınca büyür
  var Y = window.YORUMLAR || {};
  function basHarf(ad) { var p = ad.trim().split(/\s+/); return (p[0][0] + (p.length > 1 ? p[p.length - 1][0] : "")).toLocaleUpperCase("tr"); }
  function ton(ad) { var h = 0; for (var k = 0; k < ad.length; k++) h = (h * 31 + ad.charCodeAt(k)) % 360; return 190 + (h % 70); }
  function avatar(ad) {
    var v = Y[ad] || {}, a = D.createElement("span"); a.className = "yo-av"; a.setAttribute("aria-hidden", "true");
    a.style.setProperty("--h", ton(ad));
    if (v.gorsel && v.izin === "var") { var im = D.createElement("img"); im.src = (D.body.getAttribute("data-kok") || "") + v.gorsel; im.alt = ""; im.loading = "lazy"; a.appendChild(im); a.classList.add("foto"); }
    else a.textContent = basHarf(ad);
    return a;
  }
  var modal = null;
  function ac(card) {
    if (!modal) {
      modal = D.createElement("div"); modal.className = "yo-modal"; modal.setAttribute("role", "dialog"); modal.setAttribute("aria-modal", "true"); modal.setAttribute("aria-label", "Katılımcı yorumu"); modal.hidden = true;
      modal.innerHTML = '<div class="yo-ort"></div><div class="yo-kutu panel"><button type="button" class="yo-x" aria-label="Kapat">Esc</button><div class="yo-ic"></div></div>';
      D.body.appendChild(modal);
      var kapat = function () { modal.hidden = true; D.documentElement.style.overflow = ""; if (modal._o && modal._o.focus) modal._o.focus(); };
      modal.addEventListener("click", function (e) { if (e.target.classList.contains("yo-ort") || e.target.classList.contains("yo-x")) kapat(); });
      D.addEventListener("keydown", function (e) { if (e.key === "Escape" && !modal.hidden) { e.stopPropagation(); kapat(); } }, true);
    }
    modal._o = card; var ic = modal.querySelector(".yo-ic"); ic.innerHTML = "";
    var cl = card.cloneNode(true); cl.removeAttribute("tabindex"); cl.classList.add("buyuk"); ic.appendChild(cl);
    modal.hidden = false; D.documentElement.style.overflow = "hidden"; modal.querySelector(".yo-x").focus();
  }
  $$("[data-duvar]").forEach(function (kutu) {
    var figs = $$("figure", kutu); if (!figs.length) return;
    var duvar = D.createElement("div"); duvar.className = "duvar"; var iz = D.createElement("div"); iz.className = "duvar-iz"; duvar.appendChild(iz);
    function kart(f, kopya) {
      var ad = f.querySelector("figcaption b").textContent, rol = f.querySelector("figcaption span").textContent, q = f.querySelector("blockquote").textContent;
      var c = D.createElement("article"); c.className = "yo-kart";
      if (kopya) c.setAttribute("aria-hidden", "true"); else { c.tabIndex = 0; c.setAttribute("role", "button"); c.setAttribute("aria-label", ad + ": yorumu büyüt"); }
      var ust = D.createElement("div"); ust.className = "yo-ust"; ust.appendChild(avatar(ad));
      var kim = D.createElement("div"), b = D.createElement("b"), sp = D.createElement("span"); b.textContent = ad; sp.textContent = rol; kim.appendChild(b); kim.appendChild(sp); ust.appendChild(kim);
      var bq = D.createElement("blockquote"); bq.textContent = q;
      c.appendChild(ust); c.appendChild(bq);
      var t = D.createElement("i"); t.className = "yo-tara"; c.appendChild(t);
      if (!kopya) { c.addEventListener("click", function () { ac(c); }); c.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ac(c); } }); }
      return c;
    }
    figs.forEach(function (f) { iz.appendChild(kart(f, false)); });
    if (!reduce) figs.forEach(function (f) { iz.appendChild(kart(f, true)); });
    kutu.parentNode.insertBefore(duvar, kutu); kutu.classList.add("sr"); kutu.setAttribute("aria-hidden", "true");
    var g = (window.SITE || {}).googleYorumUrl;
    if (g) { var a = D.createElement("a"); a.href = g; a.rel = "noopener"; a.target = "_blank"; a.className = "yo-google"; a.textContent = "★ Google'daki yorumlarımızı gör"; duvar.parentNode.insertBefore(a, duvar.nextSibling); }
  });
})();

/* hafif paralaks: [data-paralaks] elemanları imleçle kayar */
(function () {
  var els = [].slice.call(document.querySelectorAll("[data-paralaks]"));
  if (!els.length || document.documentElement.classList.contains("reduce")) return;
  window.addEventListener("pointermove", function (e) {
    var x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
    els.forEach(function (el) { el.style.setProperty("--ox", x.toFixed(2)); el.style.setProperty("--oy", y.toFixed(2)); });
  }, { passive: true });
})();

/* yolculukta bağlamsal WhatsApp kartı: yalnız "Ortaklar" ve "Fon" duraklarında, kapatılabilir; ilk gösterim oturumda bir kez büyür */
(function () {
  var kart = document.getElementById("wa-gelen"); if (!kart) return;
  var R = document.documentElement, reduce = R.classList.contains("reduce");
  var kapali = false, goruldu = false;
  try { kapali = sessionStorage.getItem("ab_wa_kapali") === "1"; goruldu = sessionStorage.getItem("ab_wa_pop") === "1"; } catch (e) { }
  if (reduce) { kart.hidden = false; kart.classList.add("goster"); }
  kart.querySelector(".wa-kapat").addEventListener("click", function () { kart.classList.remove("goster"); kapali = true; try { sessionStorage.setItem("ab_wa_kapali", "1"); } catch (e) { } setTimeout(function () { kart.hidden = true; }, 500); });
  if (reduce) return;
  window.addEventListener("ab:durak", function (e) {
    var i = e.detail ? e.detail.i : -1;
    if (kapali) return;
    if (i === 4 || i === 6) {
      kart.hidden = false;
      void kart.offsetWidth; kart.classList.add("goster"); if (!goruldu) { kart.classList.add("pop"); goruldu = true; try { sessionStorage.setItem("ab_wa_pop", "1"); } catch (e2) { } }
    } else { kart.classList.remove("goster"); setTimeout(function () { if (!kart.classList.contains("goster")) kart.hidden = true; }, 500); }
  });
})();

/* 5 haftalık çizelge: kaydırınca hafta düğümleri sırayla yanar */
(function () {
  var z = document.querySelector(".zaman5"); if (!z) return;
  var hs = [].slice.call(z.querySelectorAll(".hafta")), reduce = document.documentElement.classList.contains("reduce");
  function g() { var r = z.getBoundingClientRect(), p = reduce ? 1 : Math.max(0, Math.min(1, (innerHeight * 0.85 - r.top) / (r.height * 0.9 + innerHeight * 0.1))); z.style.setProperty("--zp", p.toFixed(3)); hs.forEach(function (h, i) { h.classList.toggle("on", p >= (i + 0.4) / hs.length); }); }
  window.addEventListener("scroll", g, { passive: true }); window.addEventListener("resize", g); g();
})();

/* ---------- Kimler için: büyük kartlar + katman ---------- */
(function () {
  var D = document, kartlar = [].slice.call(D.querySelectorAll(".kt-kart")), karolar = [].slice.call(D.querySelectorAll(".nd-karo"));
  karolar.forEach(function (k) { k.addEventListener("click", function () { var a = k.getAttribute("aria-expanded") === "true"; k.setAttribute("aria-expanded", a ? "false" : "true"); }); });
  if (!kartlar.length) return;
  var KOK = D.body.getAttribute("data-kok") || "", WA = (window.SITE || {}).whatsapp || "#";
  function sv(inner) { return '<svg viewBox="0 0 320 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + inner + '</svg>'; }
  var SAHNE = {
    akademisyen: sv('<path class="sl" d="M60 112h200M80 112V64M110 112V64M140 112V64M180 112V64M210 112V64M240 112V64M70 64h180L160 28z"/><path class="sl sg" d="M120 40h40M120 48h24"/><circle class="sd" cx="52" cy="40" r="4"/><circle class="sd" cx="270" cy="52" r="4" style="animation-delay:.8s"/><path class="sl" d="M52 40l60-12M270 52l-60-14"/>'),
    kamu: sv('<path class="sl" d="M50 112h220M70 112V60M110 112V60M150 112V60M190 112V60M230 112V60M60 60h200L160 24z"/><path class="sl sg" d="M60 120h200"/><circle class="sd" cx="160" cy="44" r="4"/><path class="sl" d="M270 40l20 8-20 8z"/>'),
    girisimci: sv('<path class="sl" d="M40 112h240M60 100l50-30 40 18 60-48 50 22"/><path class="sl sg" d="M60 100l50-30 40 18 60-48"/><circle class="sd" cx="210" cy="40" r="4"/><path class="sl" d="M84 112V90h30v22M200 112V92h40v20"/>'),
    yerel: sv('<path class="sl" d="M30 112h260M40 112V70h24v42M70 112V40h30v72M106 112V60h24v42M136 112V30h30v82M172 112V66h26v46M204 112V50h28v62M238 112V76h30v36"/><path class="sl sg" d="M78 52h14M78 62h14M144 42h14M144 52h14"/><circle class="sd" cx="151" cy="22" r="4"/>'),
    danisman: sv('<circle class="sl" cx="160" cy="70" r="12"/><path class="sl" d="M136 112c0-14 10-20 24-20s24 6 24 20"/><circle class="sl sg" cx="70" cy="50" r="7"/><circle class="sl sg" cx="250" cy="56" r="7"/><circle class="sl" cx="90" cy="100" r="7"/><circle class="sl" cx="236" cy="104" r="7"/><path class="sl" d="M77 52l70 16M243 58l-70 12M96 98l50-18M229 102l-48-20"/><circle class="sd" cx="160" cy="30" r="4"/>'),
    kisisel: sv('<path class="sl" d="M60 100h200M60 100V40h200v60"/><path class="sl sg" d="M80 80l30-20 30 12 40-30 40 18"/><circle class="sd" cx="190" cy="42" r="4"/><path class="sl" d="M100 112h120"/>')
  };
  SAHNE.girisimci = SAHNE.girisimci;
  var VERI = {
    akademisyen: { b: ["Kendi araştırma ya da proje fikrini mantıksal çerçeveden başvuru formuna taşırsın.", "AB'ye sunulmuş proje örnekleri üzerinde çalışırsın.", "İstersen kendi AI agent ekibini kurarsın."], f: ["Horizon Europe", "Erasmus+", "TÜBİTAK"] },
    kamu: { b: ["Kurumunun proje birimi için çağrıya uygun taslak hazırlarsın.", "Ortakları belirlemeyi ve AB sistemlerine kaydı öğrenirsin.", "Eğitim sırasında ve sonrasında mentörlük alırsın."], f: ["IPA", "Sivil Düşün", "Kalkınma Ajansları"] },
    girisimci: { b: ["Hibe başvurusunu iş fikrine göre kurarsın.", "Bütçe ve iş planını faaliyetlerle tutarlı yapmayı öğrenirsin.", "Kendi projen üzerinde birebir çalışırsın."], f: ["KOSGEB", "COSME / KOBİ hattı", "TÜBİTAK"] },
    yerel: { b: ["Belediye projeleri için problem ve amaç ağacını kurarsın.", "Başvuru formunu adım adım doldurursun.", "Kurumuna özel eğitim seçeneği de var."], f: ["IPA", "Kalkınma Ajansları", "Erasmus+"] },
    danisman: { b: ["PCM yöntemini baştan sona uygulayarak öğrenirsin.", "Yapay zekayı proje yazımında kullanmayı ve agent ekibi kurmayı görürsün.", "Ders kayıtlarına süresiz erişirsin."], f: ["Erasmus+", "Horizon Europe", "IPA"] },
    kisisel: { b: ["Hiç proje deneyimi olmadan da başlayabilirsin.", "Yalın ve adım adım ilerlersin.", "Kendi projen üzerinde çalışırsın."], f: ["Erasmus+", "Kalkınma Ajansları"] }
  };
  var modal = D.createElement("div"); modal.className = "kt-modal"; modal.hidden = true; modal.setAttribute("role", "dialog"); modal.setAttribute("aria-modal", "true"); modal.setAttribute("aria-label", "Kimler için: ayrıntı");
  modal.innerHTML = '<div class="kt-ort"></div><div class="kt-isin" aria-hidden="true"></div><div class="kt-kutu"><span class="kt-kose k1" aria-hidden="true"></span><span class="kt-kose k2" aria-hidden="true"></span><span class="kt-kose k3" aria-hidden="true"></span><span class="kt-kose k4" aria-hidden="true"></span><button type="button" class="kt-x" aria-label="Kapat">Esc</button><div class="kt-sahne"></div><div class="kt-ic"></div></div>';
  D.body.appendChild(modal);
  var onceki = null;
  function kapat() { modal.hidden = true; D.documentElement.style.overflow = ""; if (onceki && onceki.focus) onceki.focus(); }
  modal.addEventListener("click", function (e) { if (e.target.classList.contains("kt-ort") || e.target.classList.contains("kt-x")) kapat(); });
  D.addEventListener("keydown", function (e) {
    if (modal.hidden) return;
    if (e.key === "Escape") { e.stopPropagation(); kapat(); }
    else if (e.key === "Tab") { var f = [].slice.call(modal.querySelectorAll("button, a")), i = f.indexOf(D.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
  }, true);
  function ac(k) {
    var id = k.getAttribute("data-kitle"), v = VERI[id], ad = k.querySelector("h3").textContent, alt = k.querySelector("p").textContent;
    onceki = k; var sah = modal.querySelector(".kt-sahne"); sah.innerHTML = SAHNE[id] || ""; sah.classList.remove("gorsel");
    if (((window.SITE || {}).kitleGorsel || []).indexOf(id) > -1) { var im = new Image(); im.alt = ""; im.onload = function () { sah.innerHTML = ""; sah.appendChild(im); }; var pic = D.createElement("picture"), so = D.createElement("source"); so.type = "image/webp"; so.srcset = KOK + "assets/img/codex/kitle-" + id + ".webp"; pic.appendChild(so); im.src = KOK + "assets/img/codex/kitle-" + id + ".jpg"; pic.appendChild(im); im.onload = function () { var s = sah.querySelector("svg"); if (s) s.parentNode.removeChild(s); sah.insertBefore(pic, sah.firstChild); sah.classList.remove("gorsel"); void sah.offsetWidth; sah.classList.add("gorsel"); }; }   // Codex görseli gelince kod sahnenin yerine geçer
    var ic = modal.querySelector(".kt-ic"); ic.innerHTML = "";
    var h = D.createElement("h3"); h.textContent = ad; ic.appendChild(h);
    var p = D.createElement("p"); p.className = "dim"; p.textContent = alt; ic.appendChild(p);
    var ul = D.createElement("ul"); v.b.forEach(function (t, i) { var li = D.createElement("li"); li.textContent = t; li.style.setProperty("--i", i); ul.appendChild(li); }); ic.appendChild(ul);
    var fu = D.createElement("ul"); fu.className = "kt-fon"; v.f.forEach(function (t, i) { var li = D.createElement("li"); li.textContent = t; li.style.setProperty("--i", i + 3); fu.appendChild(li); }); ic.appendChild(fu);
    // Işık kaynağı = tıklanan kart; HUD okuması; açılış animasyonu her açılışta baştan
    var r = k.getBoundingClientRect(); modal.style.setProperty("--ox", (r.left + r.width / 2) + "px"); modal.style.setProperty("--oy", (r.top + r.height / 2) + "px");
    var hud = D.createElement("div"); hud.className = "kt-hud"; hud.setAttribute("aria-hidden", "true"); hud.textContent = "KİTLE " + ("0" + (kartlar.indexOf(k) + 1)).slice(-2) + " / " + ("0" + kartlar.length).slice(-2) + " · PROFİL YÜKLENDİ"; sah.appendChild(hud);
    k.classList.remove("kt-flas"); void k.offsetWidth; k.classList.add("kt-flas");
    modal.classList.remove("acil");
    var ey = D.createElement("div"); ey.className = "kt-eylem";
    ey.innerHTML = '<a class="btn btn-gold" href="' + (/^https?:/.test(KOK) ? '/ab-proje-yazma-egitimi' : KOK + 'ab-proje-yazma-egitimi/') + '">Birebir özel ders</a><a class="wa-mini" href="' + WA + '" target="_blank" rel="noopener" aria-label="Hilal\'e WhatsApp\'tan yaz"><span class="wa-halka" aria-hidden="true"></span><img src="' + KOK + 'assets/img/hilal-whatsapp-240.webp" alt="" width="48" height="48"><span class="wa-etiket">WhatsApp\'tan yaz</span></a>';
    ic.appendChild(ey);
    modal.hidden = false; void modal.offsetWidth; modal.classList.add("acil"); D.documentElement.style.overflow = "hidden"; modal.querySelector(".kt-x").focus();
  }
  kartlar.forEach(function (k) { var id = k.getAttribute("data-kitle"); if (((window.SITE || {}).kitleGorsel || []).indexOf(id) > -1) { k.classList.add("kg"); k.style.setProperty("--kg", "url(" + new URL(KOK + "assets/img/codex/kitle-" + id + ".webp", location.href).href + ")"); } k.addEventListener("click", function () { ac(k); }); });
})();

/* UP-HB Academy: her sayfada alt bilginin üstünde hareketli şerit + sağ kenar sekmesi (telefonda ince) (site.js'ten; sayfa kodu değişmeden çalışır) */
(function () {
  var D = document, foot = D.querySelector(".foot"), URL_ = "https://uphbacademy.com.tr";
  if (!foot) return;
  var LOGO = '<img class="uphb-logo" src="' + new URL((D.body.getAttribute("data-kok") || "") + "assets/uphb-logo-beyaz.webp", location.href).href + '" alt="" width="229" height="300">';
  var s = D.createElement("section"); s.className = "uphb-serit"; s.setAttribute("aria-label", "UP-HB Academy");
  s.innerHTML = '<div class="wrap"><a class="uphb-kart" href="' + URL_ + '" target="_blank" rel="noopener"><span class="uphb-yazi"><small>Kardeş marka</small><b>UP-HB Academy</b><span>Üretken yapay zeka ve AI agent eğitimleri</span></span><span class="uphb-sag">' + LOGO + '<span class="uphb-git">Siteye git <i aria-hidden="true">→</i></span></span></a></div>';
  foot.parentNode.insertBefore(s, foot);
  var t = D.createElement("a"); t.className = "uphb-sekme"; t.href = URL_; t.target = "_blank"; t.rel = "noopener"; t.setAttribute("aria-label", "UP-HB Academy sitesine git"); t.innerHTML = LOGO + '<span>UP-HB Academy</span>';
  D.body.appendChild(t);

  /* Eğitmen bölümü (ana sayfa, birebir, hakkımızda): ünvan, slogan, eğitim, düğmenin üstünde logo */
  D.querySelectorAll(".person .role").forEach(function (rol) {
    if (rol.textContent.indexOf("AI Agent Sistem") < 0) rol.textContent = rol.textContent.replace("UP-HB Academy kurucusu,", "UP-HB Academy kurucusu, AI Agent Sistem Tasarımcısı,");
    rol.insertAdjacentHTML("afterend", '<p class="slogan">Felsefi Düşün, Teknoloji ile Dönüştür, Projelerle İz Bırak.</p>');
    var kutu = rol.parentNode, ig = kutu.querySelector(".ig-satir"); if (!ig) return;
    ig.insertAdjacentHTML("beforebegin", '<ul class="okul" aria-label="Eğitim"><li><b>Kocaeli Üniversitesi · Felsefe</b><span>Albert Camus, Yaşamın Anlamı</span></li><li><b>Yeditepe Üniversitesi · Felsefe Yüksek Lisans</b><span>Feminist Perspektiften Schopenhauer</span></li><li><b>Anadolu Üniversitesi</b><span>Yapay Zeka ve Kodlama (sürüyor)</span></li></ul>');
    var hap = ig.querySelector(".uphb-hap"); if (!hap) return;
    var sar = D.createElement("span"); sar.className = "uphb-ust"; ig.insertBefore(sar, hap); sar.innerHTML = LOGO; sar.appendChild(hap);
  });
})();

/* 05.12: (1) dokunma dalgası (telefon), (2) telefonda kartlar ekrana girince bir kez ışıklanır, (3) "Kimler için" ve "Neden AB Etkinlik" ikonları HUD çerçeveli, renkli, çizilerek belirir */
(function () {
  var D = document, R = D.documentElement, reduce = R.classList.contains("reduce");
  var coarse = window.matchMedia && matchMedia("(pointer: coarse)").matches;

  /* (3) ikonlar */
  var NS = "http://www.w3.org/2000/svg", RENK = [["#3D8BFF", "#7FE7FF"], ["#FFCC00", "#FF8A3D"], ["#2DD4CF", "#7CF29A"], ["#C77DFF", "#FF6FB5"], ["#FF8CC6", "#FFCC00"], ["#7FE7FF", "#C77DFF"]];
  function sv(tag, at) { var e = D.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); return e; }
  var ikonlar = [].slice.call(D.querySelectorAll(".kt-kart > svg.kt-ik, .nd-karo > svg.kt-ik"));
  ikonlar.forEach(function (svg, i) {
    var c = RENK[i % 6], id = "fxg" + i, kart = svg.parentNode;
    kart.style.setProperty("--fx", c[0]); kart.style.setProperty("--fx2", c[1]);
    var ciz = sv("g", { "class": "fx-cizim", transform: "translate(14 14)", stroke: "url(#" + id + ")" });
    while (svg.firstChild) { var n = svg.firstChild; if (n.nodeType === 1) n.setAttribute("pathLength", "1"); ciz.appendChild(n); }
    svg.setAttribute("viewBox", "0 0 92 92");
    var defs = sv("defs", {}), lg = sv("linearGradient", { id: id, gradientUnits: "userSpaceOnUse", x1: "0", y1: "0", x2: "64", y2: "64" });
    lg.appendChild(sv("stop", { offset: "0", "stop-color": c[1] })); lg.appendChild(sv("stop", { offset: "1", "stop-color": c[0] })); defs.appendChild(lg); svg.appendChild(defs);
    var orta = sv("g", { transform: "translate(46 46)" });
    var h1 = sv("g", { "class": "fx-don fx-d1" }); h1.appendChild(sv("circle", { r: "43", "stroke-dasharray": "1.5 6.5", "stroke-width": "1" })); orta.appendChild(h1);
    var h2 = sv("g", { "class": "fx-don fx-d2" }); h2.appendChild(sv("circle", { r: "38", "stroke-dasharray": "46 73.4", "stroke-width": "1.5" })); orta.appendChild(h2);
    var h3 = sv("g", { "class": "fx-don fx-d3" }); h3.appendChild(sv("circle", { cx: "0", cy: "-43", r: "2.4", fill: "#fff", stroke: "none" })); orta.appendChild(h3);
    svg.appendChild(orta);
    svg.appendChild(sv("path", { "class": "fx-kose", d: "M3 14V3h11M78 3h11v11M89 78v11H78M14 89H3V78", "stroke-width": "1.4" }));
    svg.appendChild(ciz); svg.classList.add("fx");
  });

  /* (2) + ikon çizimi: ekrana girince */
  var kartlar = [].slice.call(D.querySelectorAll(".kt-kart, .nd-karo")), paneller = coarse && !reduce ? [].slice.call(D.querySelectorAll("main .panel")).filter(function (p) { return !p.closest(".yb, .kmd"); }) : [];
  if (reduce || !("IntersectionObserver" in window)) { ikonlar.forEach(function (s) { s.classList.add("gor"); }); }
  else {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return; io.unobserve(e.target);
        var s = e.target.querySelector("svg.fx"); if (s) s.classList.add("gor");
        if (paneller.indexOf(e.target) > -1) { e.target.classList.add("gir-isik"); setTimeout(function () { e.target.classList.remove("gir-isik"); }, 1500); }
      });
    }, { threshold: 0.55 });
    kartlar.concat(paneller.filter(function (p) { return kartlar.indexOf(p) < 0; })).forEach(function (k) { io.observe(k); });
  }

  /* (1) dokunma dalgası */
  if (!reduce) {
    var son = 0;
    window.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse") return;
      var t = Date.now(); if (t - son < 120) return; son = t;
      var d = D.createElement("span"); d.className = "dok-dalga"; d.setAttribute("aria-hidden", "true"); d.style.left = e.clientX + "px"; d.style.top = e.clientY + "px";
      D.body.appendChild(d); setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 700);
    }, { passive: true });
  }
})();

/* Squarespace sayfayı İngilizce işaretliyor: Türkçe büyük harf (i → İ) için dili düzelt */
document.documentElement.lang = "tr";
/* Squarespace köprüsü. Yeni site yüklendiğinde gizli eski şablondaki kamp duyurusunu temizle. */
(function () {
  function duzenle() {
    var eski = document.getElementById("site"), ana = document.querySelector("main#icerik");
    if (!document.getElementById("ab-sq") || !eski || !ana || eski.contains(ana) ||
        getComputedStyle(eski).display !== "none" || document.body.isContentEditable ||
        document.querySelector(".sqs-edit-mode, .sqs-edit-mode-active")) return;
    eski.setAttribute("data-nosnippet", "");
    var kamp = eski.querySelector("#block-yui_3_17_2_1_1681637706165_51510 blockquote");
    if (kamp && /2\s+gün süren 21\s+saat/.test(kamp.textContent)) kamp.remove();
    eski.querySelectorAll(".author-profile-image img:not([alt])").forEach(function (img) {
      img.alt = "";
    });
    var adres = location.pathname.replace(/\/$/, "");
    // Yalnız eski Squarespace alanlarını güncelle. Sonradan girilen içerikleri koru.
    var alanlar = {
      "/": [
        [
          "AB ve Erasmus+ Proje Yazma Eğitimi | AB Etkinlik",
          "Erasmus+, IPA ve Horizon için proje yazma eğitimi: birebir ve kurumsal programlar, yapay zekâ (AI agent) destekli PCM. 2008'den bu yana, eğitmen Hilal Baktaş."
        ],
        [
          "AB ve Erasmus+ Proje Yazma Eğitimi | AB Etkinlik",
          "Hilal Baktaş ile birebir veya kurumsal proje yazma eğitimi. Erasmus+, IPA ve Horizon Europe hibe çağrılarını incele, kendi başvurunu hazırla."
        ]
      ],
      "/ai-agent-nedir": [
        [
          "AI Agent Nedir? Subagent Nedir? Hibe Projesi İçin Agent Ekibi — AB Etkinlik",
          "AI agent ve subagent nedir, nasıl çalışır? Koordinatör agent işi böler, uzman agent'lar çalışır, kritik adımda karar sende. Hibe ve AB projesi yazımından örnek, birebir özel derste kendi agent ekibini kur."
        ],
        [
          "Hibe Projelerinde AI Agent ve Subagent Nedir? | AB Etkinlik",
          "Bir hibe projesi örneğinde koordinatör agent ile alt agentların görevlerini, iş bölümünü ve hangi adımlarda insan onayı gerektiğini incele."
        ]
      ],
      "/ab-proje-yazma-egitimi": [
        [
          "AB Proje Yazma ve PCM Eğitimi: Birebir, 5 Hafta — AB Etkinlik",
          "Birebir PCM eğitimi: kendi projen üzerinde mantıksal çerçeve, başvuru formu ve ortaklık; yapay zekâ (AI agent) desteğiyle 5 haftada. 25.000 TL + KDV."
        ],
        [
          "AB Proje Yazma Eğitimi | 5 Hafta Birebir | AB Etkinlik",
          "5 haftalık birebir online AB proje yazma eğitiminde kendi hibe çağrını seç, PCM ile mantıksal çerçeveni kur ve başvuru formunu Hilal Baktaş ile doldur."
        ]
      ]
    };
    var alan = alanlar[adres === "/new-index-1" ? "/" : adres || "/"];
    if (alan) {
      if (document.title === alan[0][0]) document.title = alan[1][0];
      var meta = document.querySelector('meta[name="description"]');
      if (meta && meta.content === alan[0][1]) meta.content = alan[1][1];
    }
    // Squarespace gövdesi yenilendiğinde aynı soruyu iki kez ekleme.
    if (adres === "/ab-proje-yazma-egitimi") {
      var first = ana.querySelector("#sorular .wrap > details");
      if (first) {
        var questions = [
          [
                    "PCM eğitiminde kendi projem için ne hazırlayacağım?",
                    "Proje döngüsü yönetimi (PCM) yöntemini kendi fikrine uygulayacaksın. Önce sorunu ve etkilenen grupları belirleyecek, ardından faaliyetleri, beklenen sonuçları ve başarı göstergelerini mantıksal çerçeveye yerleştireceksin. Son hafta bu çalışmayı başvuru formuna aktaracaksın."
          ],
          [
                    "Erasmus+ projem için ortakları nasıl seçeceğim?",
                    "Önce seçtiğin çağrının ortaklık koşullarını inceleyeceğiz. Ardından her faaliyet için hangi uzmanlığa ihtiyaç olduğunu belirleyip olası ortakların görevlerini yazacağız."
          ],
          [
                    "Hangi hibe çağrısının fikrime uygun olduğunu bilmiyorsam ne yapabilirim?",
                    "İlk derse çözmek istediğin sorunu ve çalışacağın grubu anlatan kısa bir notla gelebilirsin. Erasmus+, Horizon Europe, IPA ve kalkınma ajansı çağrılarındaki başvuru koşullarını ve değerlendirme ölçütlerini birlikte inceleyeceğiz."
          ]
];
        var existing = Array.from(first.parentNode.querySelectorAll("summary"), function (el) { return el.textContent.trim(); });
        questions.forEach(function (pair) {
          if (existing.includes(pair[0])) return;
          var item = document.createElement("details");
          var heading = document.createElement("summary");
          var answer = document.createElement("p");
          heading.textContent = pair[0];
          answer.textContent = pair[1];
          item.append(heading, answer);
          first.before(item);
        });
      }
    }
    if (adres === "/gizlilik" && !document.querySelector('meta[name="description"]')) {
      var aciklama = document.createElement("meta");
      aciklama.name = "description";
      aciklama.content = "AB Etkinlik sitesinde kişisel bilgilerin nasıl kullanıldığını, çerez tercihlerini ve iletişim seçeneklerini inceleyin.";
      document.head.appendChild(aciklama);
    }
    if (!adres.startsWith("/testimonials/2017/")) return;
    var basliklar = {
      "ps74duif6rghl31bj5z9i717nyeejn": "Beş günlük PCM kampında proje yazma deneyimi",
      "90motz8dvrh3dku2sk4hf2ysf086rh": "Proje yazımını adım adım öğrenmek",
      "cawtagrzvzrevil219z0dgk5aifi8x": "KA1 ve KA2 proje yazma eğitimi deneyimi",
      "omsbgsq9xdfhi9rvxzwjxz3kodo7dp": "Uygulamalı Erasmus+ eğitiminde iki gün",
      "ddod96khq1tspomld40tywjzsyrrr5": "Proje eğitiminde ekip desteği",
      "hx246b60itbhccuamqn4wfe67r2bl6": "Proje üretmek isteyenlere katılımcı önerisi"
    };
    var ad = basliklar[adres.split("/").pop()];
    if (typeof ad === "string" && /^\s*\| AB Etkinlik/.test(document.title)) {
      document.title = ad + " | AB Etkinlik";
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", duzenle, {once:true});
  else duzenle();
})();
