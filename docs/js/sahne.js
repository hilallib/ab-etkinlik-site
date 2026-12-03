/* AB Etkinlik: canlı zemin + "Fikirden fona" yolculuğu (three.js r149).
   Her sayfada tam ekran sabit bir WebGL tuvali çalışır: parçacık alanı, akan veri ışıkları, bölüme göre renk/yoğunluk.
   Ana sayfada (#yolculuk var) kamera kaydırmayla 3B uzayda ilerler:
   kıvılcım → problem ağacı → amaç ağacı → mantıksal çerçeve → konsorsiyum ağı → başvuru (İstanbul → Brüksel) → 12 yıldız + altın fon.
   Adres parametreleri (yalnız önizleme): ?j=0.55 yolculuğu o ilerlemede durdurur · ?ft=12 zaman saatini dondurur.
   Gerekenler: THREE, (ana sayfada) KARA, KIYI, FONLAR, AVRUPA. */
(function () {
  "use strict";
  var D = document, R = D.documentElement;
  var canvas = D.getElementById("sahne");
  if (!canvas) return;
  window.__ABSAHNE = true;

  function webglVar() {
    try { var c = D.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl"))); } catch (e) { return false; }
  }
  if (!window.THREE || !webglVar()) { R.classList.add("no-webgl"); return; }

  var T = window.THREE;
  var Q = new URLSearchParams(location.search);
  var reduce = R.classList.contains("reduce");
  var FT = Q.has("ft") ? parseFloat(Q.get("ft")) : null;
  var JQ = Q.has("j") ? parseFloat(Q.get("j")) : null;
  var IT = Q.has("it") ? parseFloat(Q.get("it")) : null;   // ?it=2 açılışı o saniyede dondurur (önizleme)
  var yolEl = D.getElementById("yolculuk");
  var home = !!yolEl;
  var mode = yolEl ? (yolEl.getAttribute("data-yol") || "ana") : null;
  var coarse = window.matchMedia && matchMedia("(pointer: coarse)").matches;
  var LITE = innerWidth < 760 || coarse || (navigator.deviceMemory && navigator.deviceMemory <= 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
  var DEG = Math.PI / 180;
  var GOLD = 0xFFCC00, SIGNAL = 0x3D8BFF, ICE = 0xBFD8FF, VOID = 0x020A24;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function seg(v, a, b) { return clamp((v - a) / (b - a), 0, 1); }
  function smooth(v) { return v * v * (3 - 2 * v); }
  function ease(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  var seed = 11;
  function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }

  /* ---------- renderer, sahne, kamera ---------- */
  var renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas: canvas, antialias: !LITE, alpha: false, powerPreference: "high-performance" });
  } catch (e) { R.classList.add("no-webgl"); return; }
  var PR = Math.min(window.devicePixelRatio || 1, LITE ? 2 : 1.75); /* 03.12: telefonda 1.25 bulanıktı; yavaş cihazda aşağıdaki "degraded" 1e düşürür */
  renderer.setPixelRatio(PR);
  renderer.setClearColor(VOID, 1);
  var scene = new T.Scene();
  scene.fog = new T.FogExp2(VOID, home ? 0.011 : 0.016);
  var camera = new T.PerspectiveCamera(50, 1, 0.1, 420);
  scene.add(camera);
  var W = 1, H = 1, ASPECT = 1;

  /* ---------- doku yardımcıları ---------- */
  var cache = {};
  function glowTex(inner, outer) {
    var k = inner + "|" + outer;
    if (cache[k]) return cache[k];
    var c = D.createElement("canvas"); c.width = c.height = 64;
    var g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, inner); gr.addColorStop(0.22, inner); gr.addColorStop(0.5, outer); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return (cache[k] = new T.CanvasTexture(c));
  }
  var GLOW_GOLD = function () { return glowTex("#FFE066", "rgba(255,204,0,.42)"); };
  var GLOW_ICE = function () { return glowTex("#FFFFFF", "rgba(95,160,255,.40)"); };
  var GLOW_BLUE = function () { return glowTex("#7FB2FF", "rgba(61,139,255,.35)"); };
  function starTex() {
    if (cache.star) return cache.star;
    var c = D.createElement("canvas"); c.width = c.height = 128;
    var g = c.getContext("2d"), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,204,0,.55)"); gr.addColorStop(1, "rgba(255,204,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    g.beginPath();
    for (var k = 0; k < 10; k++) { var r = k % 2 ? 15 : 36, a = -Math.PI / 2 + k * Math.PI / 5; g[k ? "lineTo" : "moveTo"](64 + Math.cos(a) * r, 64 + Math.sin(a) * r); }
    g.closePath(); g.fillStyle = "#FFCC00"; g.fill();
    return (cache.star = new T.CanvasTexture(c));
  }
  function dotTex() {
    if (cache.dot) return cache.dot;
    var c = D.createElement("canvas"); c.width = c.height = 32; var g = c.getContext("2d");
    g.fillStyle = "#fff"; g.beginPath(); g.arc(16, 16, 14, 0, 6.2832); g.fill();
    return (cache.dot = new T.CanvasTexture(c));
  }
  function sprite(tex, size, opacity, additive) {
    var s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: opacity == null ? 1 : opacity, blending: additive ? T.AdditiveBlending : T.NormalBlending }));
    s.scale.set(size, size, 1);
    return s;
  }
  function label(text, h, color, weight) {
    var fs = 72, c = D.createElement("canvas"), g = c.getContext("2d");
    var font = (weight || 600) + " " + fs + "px 'Instrument Sans', 'Helvetica Neue', Arial, sans-serif";
    g.font = font;
    var w = Math.ceil(g.measureText(text).width) + 24;
    c.width = w; c.height = fs + 28;
    g = c.getContext("2d"); g.font = font; g.textAlign = "center"; g.textBaseline = "middle";
    g.shadowColor = "rgba(2,10,36,.9)"; g.shadowBlur = 10;
    g.fillStyle = color || "#EAF0FF"; g.fillText(text, w / 2, c.height / 2 + 2);
    var tex = new T.CanvasTexture(c); tex.minFilter = T.LinearFilter; tex.generateMipmaps = false;
    var s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 }));
    s.scale.set(h * c.width / c.height, h, 1);
    s.userData.h = h;
    return s;
  }
  function circlePts(r, n) { var p = []; for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2; p.push(new T.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0)); } return p; }

  /* büyüyen ışık çizgisi: iki uç arasında g (0..1) kadar uzanır, ucunda parlak baş */
  function growLine(a, b, color, opacity) {
    var geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(new Float32Array([a.x, a.y, a.z, a.x, a.y, a.z]), 3));
    var mat = new T.LineBasicMaterial({ color: color, transparent: true, opacity: 0 });
    var line = new T.Line(geo, mat);
    var head = sprite(GLOW_ICE(), 0.5, 0, true);
    line.frustumCulled = false;
    var o = { line: line, head: head, a: a, b: b, base: opacity == null ? 0.8 : opacity, mat: mat };
    o.set = function (g, vis) {
      var arr = geo.attributes.position.array;
      arr[3] = a.x + (b.x - a.x) * g; arr[4] = a.y + (b.y - a.y) * g; arr[5] = a.z + (b.z - a.z) * g;
      geo.attributes.position.needsUpdate = true;
      mat.opacity = o.base * (g > 0 ? vis : 0);
      head.position.set(arr[3], arr[4], arr[5]);
      head.material.opacity = g > 0 && g < 0.999 ? 0.95 * vis : 0;
    };
    return o;
  }
  function v3ll(lat, lon, r) {
    var phi = (90 - lat) * DEG, th = (lon + 180) * DEG;
    return new T.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th));
  }

  /* ---------- sürekli canlı zemin: parçacık tüneli ---------- */
  var tube = home ? { z0: 30, z1: -300 } : { z0: 40, z1: -150 };
  var PN = Math.round((LITE ? 900 : 2400) * (tube.z0 - tube.z1) / 330);
  var pg = new T.BufferGeometry(), ppos = new Float32Array(PN * 3), pseed = new Float32Array(PN), psize = new Float32Array(PN);
  for (var i = 0; i < PN; i++) {
    ppos[i * 3] = (rnd() - 0.5) * 120; ppos[i * 3 + 1] = (rnd() - 0.5) * 70; ppos[i * 3 + 2] = lerp(tube.z1, tube.z0, rnd());
    pseed[i] = rnd(); psize[i] = 0.9 + rnd() * 1.9;
  }
  pg.setAttribute("position", new T.BufferAttribute(ppos, 3));
  pg.setAttribute("aSeed", new T.BufferAttribute(pseed, 1));
  pg.setAttribute("aSize", new T.BufferAttribute(psize, 1));
  var U = {
    uTime: { value: 0 }, uPx: { value: PR }, uMouse: { value: new T.Vector2(9, 9) }, uAspect: { value: 1 },
    uFog: { value: scene.fog.density }, uMix: { value: 0 },
    uC1: { value: new T.Color(0x7FB2FF) }, uC2: { value: new T.Color(GOLD) }
  };
  var pmat = new T.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: [
      "uniform float uTime,uPx,uAspect,uFog,uMix; uniform vec2 uMouse; attribute float aSeed; attribute float aSize; varying float vA; varying float vG;",
      "void main(){ vec3 p=position; p.x+=cos(uTime*.22+aSeed*40.)*.7; p.y+=sin(uTime*.27+aSeed*31.)*.7;",
      " vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; float depth=max(.5,-mv.z);",
      " vec2 nd=gl_Position.xy/gl_Position.w; vec2 d=nd-uMouse; d.x*=uAspect; float f=exp(-dot(d,d)*14.);",
      " gl_Position.xy+=normalize(d+vec2(1e-4))*f*.09*gl_Position.w;",
      " float tw=.55+.45*sin(uTime*(.8+aSeed*2.)+aSeed*60.); vA=exp(-depth*uFog)*tw*(1.+f*1.6);",
      " vG=step(.93,aSeed)*(1.-uMix)+uMix*step(.5,aSeed);",
      " gl_PointSize=clamp(aSize*uPx*(46./depth)*(1.+f*1.2),1.,7.*uPx); }"
    ].join("\n"),
    fragmentShader: [
      "precision mediump float; uniform vec3 uC1; uniform vec3 uC2; varying float vA; varying float vG;",
      "void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard; float a=smoothstep(.5,.05,d); gl_FragColor=vec4(mix(uC1,uC2,vG),a*vA*.9); }"
    ].join("\n")
  });
  var particles = new T.Points(pg, pmat); particles.frustumCulled = false; scene.add(particles);

  /* akan veri ışıkları: dik açılı devre izleri, üzerlerinde koşan ışık nabızları */
  var streams = [], SN = LITE ? 18 : 44;
  var streamMat = new T.LineBasicMaterial({ color: 0x4F86E8, transparent: true, opacity: 0.13 });
  for (var s = 0; s < SN; s++) {
    var z = lerp(tube.z1 + 10, tube.z0 - 12, rnd()), x = (rnd() - 0.5) * 70, y = (rnd() - 0.5) * 40;
    if (Math.abs(x) < 8 && Math.abs(y) < 7) x += x < 0 ? -12 : 12;
    var pts = [new T.Vector3(x, y, z)], horiz = rnd() < 0.5, len = 0, lens = [0];
    for (var k = 0; k < 4 + Math.floor(rnd() * 3); k++) {
      var d = (2 + rnd() * 6) * (rnd() < 0.5 ? -1 : 1);
      if (horiz) x += d; else y += d;
      horiz = !horiz;
      var np = new T.Vector3(x, y, z + (rnd() - 0.5) * 3);
      len += np.distanceTo(pts[pts.length - 1]); lens.push(len); pts.push(np);
    }
    var line = new T.Line(new T.BufferGeometry().setFromPoints(pts), streamMat); line.frustumCulled = false; scene.add(line);
    var pulse = sprite(s % 3 === 0 ? GLOW_GOLD() : GLOW_ICE(), 0.9, 0.9, true); scene.add(pulse);
    streams.push({ pts: pts, lens: lens, len: len, pulse: pulse, speed: 3 + rnd() * 5, off: rnd() * 40 });
  }
  function streamAt(st, dist) {
    var d = dist % st.len, i = 1;
    while (i < st.lens.length - 1 && st.lens[i] < d) i++;
    var k = (d - st.lens[i - 1]) / Math.max(0.001, st.lens[i] - st.lens[i - 1]);
    return st.pts[i - 1].clone().lerp(st.pts[i], k);
  }

  /* altın fon yağmuru: kameraya bağlı, hep önünde */
  var RN = LITE ? 260 : 620, rpos = new Float32Array(RN * 3), rvel = new Float32Array(RN);
  for (var r = 0; r < RN; r++) { rpos[r * 3] = (rnd() - 0.5) * 34; rpos[r * 3 + 1] = (rnd() - 0.5) * 20; rpos[r * 3 + 2] = -6 - rnd() * 26; rvel[r] = 1.6 + rnd() * 3.2; }
  var rgeo = new T.BufferGeometry(); rgeo.setAttribute("position", new T.BufferAttribute(rpos, 3));
  var rmat = new T.PointsMaterial({ map: GLOW_GOLD(), color: 0xFFD84A, size: 0.42, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending });
  var rain = new T.Points(rgeo, rmat); rain.frustumCulled = false; camera.add(rain); rgeo.setDrawRange(0, 0);

  /* 12 yıldız halkası */
  function yildizHalka(rad) {
    var pivot = new T.Group(), ring = new T.Group(), stars = [];
    pivot.add(ring);
    var tex = starTex();
    for (var i = 0; i < 12; i++) {
      var a = i * Math.PI / 6, st = sprite(tex, 0.2 * rad / 1.42, 1, false);
      st.userData = { end: new T.Vector3(Math.cos(a) * rad, 0, Math.sin(a) * rad), start: new T.Vector3((rnd() - 0.5) * rad * 7, (rnd() - 0.5) * rad * 4, (rnd() - 0.5) * rad * 7) };
      st.position.copy(st.userData.end); ring.add(st); stars.push(st);
    }
    var orbit = new T.LineLoop(new T.BufferGeometry().setFromPoints((function () { var p = []; for (var i = 0; i <= 128; i++) { var b = i / 128 * Math.PI * 2; p.push(new T.Vector3(Math.cos(b) * rad, 0, Math.sin(b) * rad)); } return p; })()),
      new T.LineBasicMaterial({ color: GOLD, transparent: true, opacity: 0.18 }));
    pivot.add(orbit);
    return { pivot: pivot, ring: ring, stars: stars, orbit: orbit };
  }

  /* ---------- ana sayfa yolculuğu ---------- */
  var N = 7, stops = [], J = null;
  var GLOBE_Z = -258, GR = 7;
  var P = null;   // kamera durakları
  var globeObj = null, finale = null, sparkObj = null;

  function posesKur() {
    function pz(x, y, z, lx, ly, lz, off) { return { p: new T.Vector3(x, y, z), l: new T.Vector3(lx, ly, lz), off: off }; }
    P = [
      pz(0, 0, 10, 0, 0, 0, 0.17),
      pz(0, 0, -29, 0, 0, -46, 0.17),
      pz(0, 0, -75, 0, 0, -92, 0.17),
      pz(-1.6, 0.8, -121, 0, 0, -138, 0.17),
      pz(0, 12.5, -165, 0, -0.5, -186, 0.1),
      pz(0, 1.8, GLOBE_Z + 22, 0, 0, GLOBE_Z, 0.17),
      pz(0, 3.5, GLOBE_Z + 34, 0, 0, GLOBE_Z, 0.14)
    ];
  }

  function agacKur(goal) {
    var g = new T.Group(), S = 14 / 720 * 1.0;
    var nd = [
      { x: 170, y: 140, k: "effect", p: 3 }, { x: 360, y: 112, k: "effect", p: 3 }, { x: 550, y: 140, k: "effect", p: 3 },
      { x: 360, y: 300, k: "core", p: -1 },
      { x: 170, y: 460, k: "cause", p: 3 }, { x: 360, y: 482, k: "cause", p: 3 }, { x: 550, y: 460, k: "cause", p: 3 },
      { x: 100, y: 612, k: "sub", p: 4 }, { x: 232, y: 628, k: "sub", p: 4 }, { x: 360, y: 640, k: "sub", p: 5 }, { x: 488, y: 628, k: "sub", p: 6 }, { x: 620, y: 612, k: "sub", p: 6 }
    ];
    var appear = goal ? [0.82, 0.88, 0.94, 0.7, 0.42, 0.5, 0.58, 0.08, 0.14, 0.2, 0.26, 0.32] : [0.27, 0.33, 0.39, 0.09, 0.48, 0.54, 0.6, 0.76, 0.8, 0.85, 0.89, 0.94];
    var col = goal ? GOLD : ICE;
    var txt = goal ? { effect: "Genel amaç", core: "Özel amaç", cause: "Beklenen sonuç" } : { effect: "Sonuç", core: "Ana problem", cause: "Neden" };
    nd.forEach(function (n) { n.wx = (n.x - 360) * S * 1.02; n.wy = -(n.y - 360) * S * 1.02 - 0.2; });
    var items = [];
    nd.forEach(function (n, i) {
      var rr = n.k === "core" ? 0.66 : n.k === "sub" ? 0.3 : 0.46;
      var ringM = new T.LineBasicMaterial({ color: col, transparent: true, opacity: 0 });
      var ring = new T.LineLoop(new T.BufferGeometry().setFromPoints(circlePts(rr, 36)), ringM);
      ring.position.set(n.wx, n.wy, 0); g.add(ring);
      var glow = sprite(goal ? GLOW_GOLD() : GLOW_ICE(), rr * 3.4, 0, true); glow.position.set(n.wx, n.wy, 0.02); g.add(glow);
      var dot = sprite(goal ? GLOW_GOLD() : GLOW_BLUE(), rr * 1.5, 0, true); dot.position.copy(glow.position); g.add(dot);
      var lab = null;
      if (txt[n.k]) {
        lab = label(txt[n.k], n.k === "core" ? 0.78 : 0.6, goal ? "#FFCC00" : "#EAF0FF", 600);
        lab.position.set(n.wx, n.wy + (n.k === "effect" ? 1.0 : -(rr + 0.65)), 0.02); g.add(lab);
      }
      var e = null;
      if (n.p >= 0) {
        var par = nd[n.p], from = new T.Vector3(par.wx, par.wy, 0), to = new T.Vector3(n.wx, n.wy, 0);
        if (goal && n.k !== "effect") { var tmp = from; from = to; to = tmp; }       // amaç ağacı alttan yukarı büyür
        e = growLine(from, to, col, 0.85); g.add(e.line); g.add(e.head);
      }
      items.push({ n: n, t: appear[i], ring: ring, glow: glow, dot: dot, lab: lab, e: e, rr: rr });
    });
    var sweep = null;
    if (!goal) {
      sweep = new T.Mesh(new T.PlaneGeometry(17, 0.09), new T.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }));
      g.add(sweep);
    }
    var tmpC = new T.Color();
    function upd(ci, clock, vis, flip) {
      var swY = lerp(-9.5, 9.5, flip);
      if (sweep) { sweep.position.y = swY; sweep.material.opacity = flip > 0 && flip < 1 ? 0.9 * Math.sin(flip * Math.PI) * vis : 0; }
      items.forEach(function (it, i) {
        var a = ease(seg(ci, it.t - 0.05, it.t + 0.07));
        var pulse = 1 + 0.12 * Math.sin(clock * 2.2 + i);
        var gold = !goal && flip > 0 && it.n.wy < swY ? 1 : 0;
        it.ring.material.opacity = 0.95 * a * vis;
        it.ring.scale.setScalar(0.4 + 0.6 * a);
        tmpC.setHex(goal || gold ? GOLD : ICE); it.ring.material.color.copy(tmpC);
        it.glow.material.opacity = 0.55 * a * vis; it.glow.material.map = (goal || gold) ? GLOW_GOLD() : GLOW_ICE();
        it.glow.scale.setScalar(it.rr * 3.4 * pulse * (0.3 + 0.7 * a));
        it.dot.material.opacity = (goal ? 0.95 : 0.55) * a * vis; it.dot.material.map = (goal || gold) ? GLOW_GOLD() : GLOW_BLUE();
        if (it.lab) it.lab.material.opacity = a * vis * (goal ? 1 : 1 - flip);
        if (it.e) {
          var gg = ease(seg(ci, it.t - 0.17, it.t));
          if (!goal && gold) { it.e.mat.color.setHex(GOLD); } else it.e.mat.color.setHex(goal ? GOLD : ICE);
          it.e.set(gg, vis);
        }
      });
    }
    return { g: g, upd: upd };
  }

  function cerceveKur() {
    var g = new T.Group(), Wd = 17, Hd = 11, col0 = 4.2, cw = (Wd - col0) / 3, rh = Hd / 4, x0 = -Wd / 2, y0 = Hd / 2;
    var xs = [x0, x0 + col0, x0 + col0 + cw, x0 + col0 + cw * 2, x0 + Wd];
    var lines = [];
    for (var r = 0; r <= 4; r++) { var l = growLine(new T.Vector3(x0, y0 - rh * r, 0), new T.Vector3(x0 + Wd, y0 - rh * r, 0), ICE, 0.7); lines.push(l); g.add(l.line); g.add(l.head); }
    for (var c = 0; c < xs.length; c++) { var l2 = growLine(new T.Vector3(xs[c], y0, 0), new T.Vector3(xs[c], y0 - Hd, 0), ICE, 0.7); lines.push(l2); g.add(l2.line); g.add(l2.head); }
    var plane = new T.Mesh(new T.PlaneGeometry(Wd + 1.6, Hd + 2.6), new T.MeshBasicMaterial({ color: SIGNAL, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide }));
    plane.position.z = -0.05; g.add(plane);
    var scan = new T.Mesh(new T.PlaneGeometry(Wd + 1.6, 0.5), new T.MeshBasicMaterial({ map: glowTex("rgba(255,255,255,.9)", "rgba(95,176,255,.35)"), transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }));
    g.add(scan);
    var rows = ["Genel amaç", "Özel amaç", "Sonuçlar", "Faaliyetler"], cols = ["Gösterge", "Doğrulama", "Varsayım"], labs = [], bars = [];
    rows.forEach(function (t, i) { var lb = label(t, 0.62, "#EAF0FF", 600); lb.position.set(x0 + 0.35 + lb.scale.x / 2, y0 - rh * i - rh / 2, 0.02); g.add(lb); labs.push({ s: lb, t: 0.22 + i * 0.05 }); });
    cols.forEach(function (t, i) { var lb = label(t, 0.58, "#FFCC00", 600); lb.position.set(xs[i + 1] + cw / 2, y0 + 0.75, 0.02); g.add(lb); labs.push({ s: lb, t: 0.3 + i * 0.05 }); });
    for (var rr = 0; rr < 4; rr++) for (var cc = 0; cc < 3; cc++) {
      for (var b = 0; b < 2; b++) {
        var bar = new T.Mesh(new T.PlaneGeometry(1, 0.14), new T.MeshBasicMaterial({ color: b ? ICE : GOLD, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }));
        var bx = xs[cc + 1] + 0.4, by = y0 - rh * rr - rh / 2 + (b ? -0.28 : 0.1);
        bar.position.set(bx, by, 0.02); bar.userData = { bx: bx, w: (b ? 0.55 : 0.85) * (cw - 0.8), t: 0.5 + (rr * 3 + cc) * 0.035 }; g.add(bar); bars.push(bar);
      }
    }
    var frame = new T.LineLoop(new T.BufferGeometry().setFromPoints([new T.Vector3(x0 - 0.8, y0 + 1.4, 0), new T.Vector3(x0 + Wd + 0.8, y0 + 1.4, 0), new T.Vector3(x0 + Wd + 0.8, y0 - Hd - 0.8, 0), new T.Vector3(x0 - 0.8, y0 - Hd - 0.8, 0)]), new T.LineBasicMaterial({ color: SIGNAL, transparent: true, opacity: 0 }));
    g.add(frame);
    function upd(ci, clock, vis) {
      var gl = ease(seg(ci, 0.04, 0.5));
      lines.forEach(function (l, i) { l.set(clamp(gl * 1.25 - (i % 5) * 0.04, 0, 1), vis); });
      plane.material.opacity = 0.07 * ease(seg(ci, 0.1, 0.5)) * vis;
      frame.material.opacity = 0.5 * ease(seg(ci, 0.05, 0.4)) * vis;
      scan.position.y = lerp(y0 + 1.4, y0 - Hd - 0.8, (clock * 0.22) % 1);
      scan.material.opacity = 0.5 * ease(seg(ci, 0.3, 0.6)) * vis;
      labs.forEach(function (o) { o.s.material.opacity = ease(seg(ci, o.t, o.t + 0.1)) * vis; });
      bars.forEach(function (b) {
        var k = ease(seg(ci, b.userData.t, b.userData.t + 0.12)), w = Math.max(0.001, b.userData.w * k);
        b.scale.x = w; b.position.x = b.userData.bx + w / 2; b.material.opacity = 0.85 * k * vis;
      });
    }
    return { g: g, upd: upd };
  }

  var MAPB = { lon0: -12, lon1: 46, lat0: 33, lat1: 63.5 }, MAPW = 34, MAPH = MAPW * (MAPB.lat1 - MAPB.lat0) / (MAPB.lon1 - MAPB.lon0) * 1.5;
  function mapXY(lat, lon) { return new T.Vector3(((lon - MAPB.lon0) / (MAPB.lon1 - MAPB.lon0) - 0.5) * MAPW, ((lat - MAPB.lat0) / (MAPB.lat1 - MAPB.lat0) - 0.5) * MAPH, 0); }

  function avrupaKur() {
    var g = new T.Group(); g.rotation.x = -0.86;
    var A = window.AVRUPA || [], pos = new Float32Array(A.length / 2 * 3);
    for (var i = 0, j = 0; i < A.length; i += 2, j += 3) { var p = mapXY(A[i + 1], A[i]); pos[j] = p.x; pos[j + 1] = p.y; pos[j + 2] = 0; }
    var pgm = new T.BufferGeometry(); pgm.setAttribute("position", new T.BufferAttribute(pos, 3));
    var pts = new T.Points(pgm, new T.PointsMaterial({ color: 0x8DB8FF, size: 0.2, map: dotTex(), alphaTest: 0.35, transparent: true, opacity: 0, depthWrite: false })); g.add(pts);
    var HUB = { ad: "İstanbul", lat: 41.01, lon: 28.98 };
    var CITIES = [["Brüksel", 50.85, 4.35], ["Madrid", 40.42, -3.7], ["Berlin", 52.52, 13.4], ["Varşova", 52.23, 21.01], ["Lizbon", 38.72, -9.14], ["Roma", 41.9, 12.5], ["Helsinki", 60.17, 24.94], ["Dublin", 53.35, -6.26], ["Atina", 37.98, 23.73]];
    var hub = mapXY(HUB.lat, HUB.lon);
    var hubGlow = sprite(GLOW_GOLD(), 2.4, 0, true); hubGlow.position.copy(hub); g.add(hubGlow);
    var hubLab = label("İstanbul", 0.8, "#FFCC00", 600); hubLab.position.set(hub.x, hub.y - 1.1, 0.3); g.add(hubLab);
    var cs = CITIES.map(function (c, n) {
      var q = mapXY(c[1], c[2]), d = hub.distanceTo(q);
      var arcPts = []; for (var u = 0; u <= 40; u++) { var k = u / 40; arcPts.push(new T.Vector3(lerp(hub.x, q.x, k), lerp(hub.y, q.y, k), Math.sin(Math.PI * k) * d * 0.3)); }
      var geo = new T.BufferGeometry().setFromPoints(arcPts); geo.setDrawRange(0, 0);
      var line = new T.Line(geo, new T.LineBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0 })); g.add(line);
      var glow = sprite(GLOW_BLUE(), 1.5, 0, true); glow.position.copy(q); g.add(glow);
      var dotS = sprite(GLOW_ICE(), 0.55, 0, true); dotS.position.copy(q); g.add(dotS);
      var lb = label(c[0], 0.62, "#EAF0FF", 500); lb.position.set(q.x, q.y + 0.95, 0.3); g.add(lb);
      var com = []; for (var m = 0; m < 5; m++) { var cm = sprite(GLOW_GOLD(), 0.5 * (1 - m * 0.14), 0, true); g.add(cm); com.push(cm); }
      return { q: q, arc: arcPts, line: line, geo: geo, glow: glow, dot: dotS, lb: lb, com: com, t: 0.04 + n * 0.045, n: n };
    });
    var meshLines = [];
    for (var a = 0; a < cs.length; a++) {
      var b = (a + 1) % cs.length;
      var mg = new T.BufferGeometry().setFromPoints([cs[a].q, cs[b].q]);
      var ml = new T.Line(mg, new T.LineDashedMaterial({ color: SIGNAL, dashSize: 0.5, gapSize: 0.4, transparent: true, opacity: 0 }));
      ml.computeLineDistances(); g.add(ml); meshLines.push(ml);
    }
    function upd(ci, clock, vis) {
      pts.material.opacity = 0.55 * ease(seg(ci, 0.0, 0.25)) * vis;
      hubGlow.material.opacity = 0.9 * ease(seg(ci, 0, 0.1)) * vis; hubGlow.scale.setScalar(2.4 * (1 + 0.12 * Math.sin(clock * 3)));
      hubLab.material.opacity = ease(seg(ci, 0.02, 0.12)) * vis;
      var ret = ease(seg(ci, 0.72, 0.95));
      cs.forEach(function (c) {
        var k = ease(seg(ci, c.t, c.t + 0.2));
        c.geo.setDrawRange(0, Math.max(0, Math.round(k * 41)));
        c.line.material.opacity = 0.8 * (k > 0 ? 1 : 0) * vis * (1 - ret * 0.5);
        var on = seg(k, 0.85, 1);
        c.glow.material.opacity = 0.8 * on * vis; c.dot.material.opacity = on * vis; c.lb.material.opacity = on * vis;
        c.glow.scale.setScalar(1.5 * (1 + 0.15 * Math.sin(clock * 2 + c.n)));
        c.dot.material.map = ret > 0.6 ? GLOW_GOLD() : GLOW_ICE();
        c.com.forEach(function (cm, m) {
          if (ret < 0.02) { cm.material.opacity = 0; return; }
          var kk = ((clock * 0.28 + c.n * 0.31) % 1.4) - m * 0.04;
          if (kk < 0 || kk > 1) { cm.material.opacity = 0; return; }
          var idx = Math.round((1 - kk) * 40); cm.position.copy(c.arc[idx]);
          cm.material.opacity = Math.sin(kk * Math.PI) * (1 - m * 0.16) * ret * vis;
        });
      });
      var net = ease(seg(ci, 0.5, 0.72));
      meshLines.forEach(function (ml) { ml.material.opacity = 0.6 * net * vis; });
    }
    return { g: g, upd: upd };
  }

  function kureKur() {
    var G = new T.Group(), world = new T.Group(); G.add(world);
    world.rotation.y = -(17 + 90) * DEG; world.rotation.x = 0.8;
    var body = new T.Mesh(new T.SphereGeometry(GR, 64, 48), new T.MeshBasicMaterial({ color: 0x061A52, fog: true, transparent: true, opacity: 0 }));
    world.add(body);
    var haloU = { uA: { value: 0 } };
    var halo = new T.Mesh(new T.SphereGeometry(GR * 1.16, 48, 32), new T.ShaderMaterial({
      uniforms: haloU, side: T.BackSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: "varying vec3 n; void main(){ n = normalize(normalMatrix*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader: "uniform float uA; varying vec3 n; void main(){ float i = pow(0.62 - dot(n, vec3(0.0,0.0,1.0)), 3.0); gl_FragColor = vec4(0.24,0.55,1.0,1.0)*i*uA; }"
    }));
    G.add(halo);
    var gridMat = new T.LineBasicMaterial({ color: SIGNAL, transparent: true, opacity: 0.12 });
    for (var la = -60; la <= 60; la += 30) { var pp = []; for (var lo = -180; lo <= 180; lo += 4) pp.push(v3ll(la, lo, GR * 1.001)); world.add(new T.Line(new T.BufferGeometry().setFromPoints(pp), gridMat)); }
    for (var lo2 = -180; lo2 < 180; lo2 += 30) { var pm = []; for (var la2 = -88; la2 <= 88; la2 += 4) pm.push(v3ll(la2, lo2, GR * 1.001)); world.add(new T.Line(new T.BufferGeometry().setFromPoints(pm), gridMat)); }
    var K = window.KARA || [], pos = new Float32Array(K.length / 2 * 3);
    for (var i = 0, j = 0; i < K.length; i += 2, j += 3) { var p = v3ll(K[i + 1], K[i], GR * 1.004); pos[j] = p.x; pos[j + 1] = p.y; pos[j + 2] = p.z; }
    var dg = new T.BufferGeometry(); dg.setAttribute("position", new T.BufferAttribute(pos, 3));
    var dotMat = new T.PointsMaterial({ color: 0xA9CBFF, size: 0.11, map: dotTex(), alphaTest: 0.4, transparent: true, opacity: 0.95, depthWrite: false });
    var fade = []; fade.push([dotMat, 0.95]); world.add(new T.Points(dg, dotMat));
    var coastMat = new T.LineBasicMaterial({ color: 0x5C9DFF, transparent: true, opacity: 0.85 });
    fade.push([coastMat, 0.85], [gridMat, 0.12]);
    if (!LITE) (window.KIYI || []).forEach(function (a) { if (a.length < 12) return; var cp = []; for (var q = 0; q < a.length; q += 2) cp.push(v3ll(a[q + 1], a[q], GR * 1.003)); world.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(cp), coastMat)); });
    // devre izleri
    var traceMat = new T.LineBasicMaterial({ color: 0x6FA8FF, transparent: true, opacity: 0.5 }), padPos = [];
    fade.push([traceMat, 0.5]);
    for (var t = 0; t < (LITE ? 30 : 70) && K.length; t++) {
      var s = Math.floor(rnd() * K.length / 2) * 2, lon = K[s], lat = K[s + 1], path = [v3ll(lat, lon, GR * 1.006)];
      for (var sg = 0; sg < 3 + Math.floor(rnd() * 3); sg++) {
        var d = (2 + rnd() * 4) * (rnd() < 0.5 ? -1 : 1), steps = 6;
        for (var k = 1; k <= steps; k++) path.push(sg % 2 ? v3ll(lat + d * k / steps, lon, GR * 1.006) : v3ll(lat, lon + d * k / steps, GR * 1.006));
        if (sg % 2) lat += d; else lon += d;
      }
      world.add(new T.Line(new T.BufferGeometry().setFromPoints(path), traceMat));
      var end = path[path.length - 1]; padPos.push(end.x, end.y, end.z);
    }
    var padG = new T.BufferGeometry(); padG.setAttribute("position", new T.BufferAttribute(new Float32Array(padPos), 3));
    var padMat = new T.PointsMaterial({ color: 0xBFD8FF, size: 0.16, map: dotTex(), alphaTest: 0.4, transparent: true, opacity: 0.9, depthWrite: false });
    fade.push([padMat, 0.9]); world.add(new T.Points(padG, padMat));
    // fon merkezleri ve yaylar
    var hubV = v3ll(41.01, 28.98, GR * 1.01), COL = { avrupa: 0xFFCC00, turkiye: 0xFFFFFF, dunya: 0x5FB0FF };
    var hubS = sprite(GLOW_ICE(), GR * 0.13, 1, true); hubS.position.copy(hubV); world.add(hubS);
    var nodes = [], arcs = [];
    (window.FONLAR || []).forEach(function (f, n) {
      var c = new T.Color(COL[f.katman]), css = "#" + c.getHexString();
      var sp = sprite(glowTex(css, "rgba(" + Math.round(c.r * 255) + "," + Math.round(c.g * 255) + "," + Math.round(c.b * 255) + ",.35)"), GR * 0.06, 1, true);
      var pv = v3ll(f.lat, f.lon, GR * 1.012); sp.position.copy(pv); sp.userData = { f: f, base: GR * 0.06 }; world.add(sp); nodes.push(sp);
      var a0 = hubV.clone().normalize(), a1 = pv.clone().normalize(), ang = a0.angleTo(a1);
      if (ang < 0.01) { arcs.push(null); return; }
      var lift = 0.05 + ang * 0.32, apts = [];
      for (var u = 0; u <= 48; u++) {
        var tt = u / 48, v = a0.clone().multiplyScalar(Math.sin((1 - tt) * ang) / Math.sin(ang)).add(a1.clone().multiplyScalar(Math.sin(tt * ang) / Math.sin(ang)));
        apts.push(v.multiplyScalar(GR * (1.01 + Math.sin(Math.PI * tt) * lift)));
      }
      var near = f.katman !== "dunya";
      var line = new T.Line(new T.BufferGeometry().setFromPoints(apts), new T.LineBasicMaterial({ color: c, transparent: true, opacity: 0 })); world.add(line);
      var head = new T.Mesh(new T.ConeGeometry(GR * 0.018, GR * 0.05, 10), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0 }));
      var endP = apts[apts.length - 1], preP = apts[apts.length - 4];
      head.position.copy(endP); head.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), endP.clone().sub(preP).normalize()); world.add(head);
      function comet(color, dir) {
        var parts = [];
        for (var q = 0; q < 6; q++) { var m = sprite(glowTex(color, color === "#FFFFFF" ? "rgba(140,190,255,.5)" : "rgba(255,204,0,.45)"), GR * (near ? 0.062 : 0.045) * (1 - q * 0.12), 0, true); world.add(m); parts.push(m); }
        return { parts: parts, dir: dir };
      }
      var comets = [comet("#FFFFFF", 1)]; if (near) comets.push(comet("#FFCC00", -1));
      arcs.push({ line: line, head: head, pts: apts, comets: comets, off: n * 0.41, near: near });
    });
    // başvuru paketi: İstanbul → Brüksel
    var bru = v3ll(50.85, 4.35, GR * 1.012), a0 = hubV.clone().normalize(), a1 = bru.clone().normalize(), angB = a0.angleTo(a1), bpts = [];
    for (var u2 = 0; u2 <= 60; u2++) {
      var t2 = u2 / 60, vv = a0.clone().multiplyScalar(Math.sin((1 - t2) * angB) / Math.sin(angB)).add(a1.clone().multiplyScalar(Math.sin(t2 * angB) / Math.sin(angB)));
      bpts.push(vv.multiplyScalar(GR * (1.012 + Math.sin(Math.PI * t2) * (0.06 + angB * 0.3))));
    }
    var bline = new T.Line(new T.BufferGeometry().setFromPoints(bpts), new T.LineBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0 })); world.add(bline);
    var pack = []; for (var pq = 0; pq < 8; pq++) { var pm2 = sprite(glowTex("#FFFFFF", "rgba(160,200,255,.55)"), GR * 0.1 * (1 - pq * 0.1), 0, true); world.add(pm2); pack.push(pm2); }
    var bruRing = sprite(glowTex("rgba(255,204,0,0)", "rgba(255,204,0,.55)"), GR * 0.1, 0, true); bruRing.position.copy(bru); world.add(bruRing);
    var bruLab = label("BRÜKSEL", GR * 0.085, "#FFCC00", 600); bruLab.position.copy(bru.clone().multiplyScalar(1.1)); world.add(bruLab);
    var vurguId = null;
    function placeComet(a, c, k) {
      var L = a.pts.length - 1;
      c.parts.forEach(function (m, q) {
        var kk = k - q * 0.035;
        if (kk < 0 || kk > 1) { m.material.opacity = 0; return; }
        var u = c.dir > 0 ? kk : 1 - kk; m.position.copy(a.pts[Math.round(u * L)]);
        m.material.opacity = Math.sin(Math.min(1, k) * Math.PI) * (1 - q * 0.15);
      });
    }
    function upd(ci, clock, vis, ci6) {
      var on = ease(seg(ci, 0.0, 0.35)), send = ease(seg(ci, 0.45, 0.8));
      body.material.opacity = vis; haloU.uA.value = vis;
      fade.forEach(function (f) { f[0].opacity = f[1] * vis; });
      arcs.forEach(function (a) {
        if (!a) return;
        a.line.material.opacity = (a.near ? 0.55 : 0.28) * on * vis; a.head.material.opacity = 0.9 * on * vis;
        a.comets.forEach(function (c, ci2) { var k = (clock * (a.near ? 0.32 : 0.22) + a.off + ci2 * 0.7) % 1.5; if (on < 0.4) k = 2; placeComet(a, c, k); });
      });
      nodes.forEach(function (sp, n) {
        var s = sp.userData.base * (1 + 0.18 * Math.sin(clock * 2 + n)) * (sp.userData.f.id === vurguId ? 2.6 : 1);
        sp.scale.set(s, s, 1); sp.material.opacity = on;
      });
      hubS.material.opacity = on;
      bline.material.opacity = 0.9 * send * vis;
      var kp = (clock * 0.42) % 1.35;
      pack.forEach(function (m, q) {
        var kk = kp - q * 0.04;
        if (send < 0.2 || kk < 0 || kk > 1) { m.material.opacity = 0; return; }
        m.position.copy(bpts[Math.round(kk * 60)]); m.material.opacity = Math.min(1, send * 1.4) * (1 - q * 0.11) * vis;
      });
      var hit = kp > 1 ? seg(kp, 1.0, 1.35) : 0;      // paket Brüksel'e ulaşınca altın halka yayılır
      bruRing.material.opacity = send * (1 - hit) * (kp > 1 ? 0.9 : 0) * vis; bruRing.scale.setScalar(GR * (0.1 + hit * 0.5));
      bruLab.material.opacity = ease(seg(ci, 0.55, 0.8)) * vis;
    }
    G.userData = { world: world, upd: upd, nodes: nodes, setVurgu: function (id) { vurguId = id; } };
    return G;
  }

  /* ---------- 1. durak: "hologram ağ kürenin inşası" (flaşsız, hep canlı) ---------- */
  function acilisKur() {
    var g = new T.Group(), world = new T.Group(), R0 = 2.45, DY = -(17 + 90) * DEG, DX = 0.62, mats = [];
    g.add(world);
    function reg(m, base) { mats.push([m, base]); return m; }
    var body = new T.Mesh(new T.SphereGeometry(R0 * 0.995, 40, 30), reg(new T.MeshBasicMaterial({ color: 0x020a2a, transparent: true, opacity: 0 }), 1)); world.add(body);
    var haloU = { uA: { value: 0 } };
    g.add(new T.Mesh(new T.SphereGeometry(R0 * 1.12, 36, 26), new T.ShaderMaterial({ uniforms: haloU, side: T.BackSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: "varying vec3 n; void main(){ n = normalize(normalMatrix*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader: "uniform float uA; varying vec3 n; void main(){ float i = pow(0.62 - dot(n, vec3(0.0,0.0,1.0)), 3.0); gl_FragColor = vec4(0.24,0.55,1.0,1.0)*i*uA*0.7; }" })));
    // veri parçacıkları: dışarıdan akıp kıta noktalarını örer
    var K = window.KARA || [], stepK = LITE ? 3 : 2, tgt = [], st = [], dl = [];
    for (var i = 0; i < K.length; i += 2 * stepK) { var p = v3ll(K[i + 1], K[i], R0 * 1.004); tgt.push(p); var d = p.clone().normalize(), o = new T.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(0.9); st.push(d.clone().multiplyScalar(R0 * (3.2 + rnd() * 2.4)).add(o.multiplyScalar(R0))); dl.push(rnd()); }
    var PN = tgt.length, ppos = new Float32Array(PN * 3), pgeo = new T.BufferGeometry(); pgeo.setAttribute("position", new T.BufferAttribute(ppos, 3));
    var pmat = reg(new T.PointsMaterial({ color: 0xA9CBFF, size: 0.075, map: dotTex(), alphaTest: 0.4, transparent: true, opacity: 0, depthWrite: false }), 0.95);
    var pts = new T.Points(pgeo, pmat); pts.frustumCulled = false; world.add(pts);
    var built = false;
    function placeP(k) { for (var q = 0; q < PN; q++) { var kk = ease(clamp(k * 1.45 - dl[q] * 0.45, 0, 1)), a = st[q], b = tgt[q]; ppos[q * 3] = a.x + (b.x - a.x) * kk; ppos[q * 3 + 1] = a.y + (b.y - a.y) * kk; ppos[q * 3 + 2] = a.z + (b.z - a.z) * kk; } pgeo.attributes.position.needsUpdate = true; }
    // enlem/boylam teli + kilitlenen ekvator/meridyen halkaları
    var gridMat = reg(new T.LineBasicMaterial({ color: 0x3D8BFF, transparent: true, opacity: 0 }), 0.16), wire = new T.Group(); world.add(wire);
    for (var la = -60; la <= 60; la += 30) { var pp = []; for (var lo = -180; lo <= 180; lo += 5) pp.push(v3ll(la, lo, R0 * 1.001)); wire.add(new T.Line(new T.BufferGeometry().setFromPoints(pp), gridMat)); }
    for (var lo2 = -180; lo2 < 180; lo2 += 30) { var pm = []; for (var la2 = -88; la2 <= 88; la2 += 5) pm.push(v3ll(la2, lo2, R0 * 1.001)); wire.add(new T.Line(new T.BufferGeometry().setFromPoints(pm), gridMat)); }
    var locks = [], lockMat = reg(new T.LineBasicMaterial({ color: 0x6FA8FF, transparent: true, opacity: 0 }), 0.8);
    [[0, 0, 0], [Math.PI / 2, 0, 0], [0, 0, Math.PI / 2]].forEach(function (r, i) { var l = new T.LineLoop(new T.BufferGeometry().setFromPoints(circlePts(R0 * 1.012, 96)), lockMat); l.rotation.set(r[0], r[1], r[2]); if (i === 1) l.rotation.y = 0.5; world.add(l); locks.push(l); });
    // İstanbul çekirdeği ve PCB tarzı devre izleri
    var ist = { lat: 41.01, lon: 28.98 }, ISTV = v3ll(ist.lat, ist.lon, R0 * 1.012);
    var core = sprite(GLOW_GOLD(), R0 * 0.1, 0, true); core.position.copy(ISTV); world.add(core);
    var CIT = [["Brüksel", 50.85, 4.35], ["Berlin", 52.52, 13.4], ["Varşova", 52.23, 21.01], ["Roma", 41.9, 12.5], ["Atina", 37.98, 23.73], ["Madrid", 40.42, -3.7], ["Helsinki", 60.17, 24.94], ["Lizbon", 38.72, -9.14], ["Dublin", 53.35, -6.26]];
    var traces = CIT.map(function (c, n) {
      var mid = [ist.lat, c[2]], seqs = [], S = 14, path = [];
      function seg2(la0, lo0, la1, lo1) { for (var s = 0; s <= S; s++) path.push(v3ll(lerp(la0, la1, s / S), lerp(lo0, lo1, s / S), R0 * 1.008)); }
      var knee = n % 2 ? [c[1], ist.lon] : [ist.lat, c[2]];
      seg2(ist.lat, ist.lon, knee[0], knee[1]); seg2(knee[0], knee[1], c[1], c[2]);
      var geo = new T.BufferGeometry().setFromPoints(path); geo.setDrawRange(0, 0);
      var line = new T.Line(geo, reg(new T.LineBasicMaterial({ color: 0xFFCC00, transparent: true, opacity: 0 }), 0.8)); world.add(line);
      var node = sprite(GLOW_GOLD(), R0 * 0.065, 0, true); node.position.copy(path[path.length - 1]); world.add(node);
      var pu = sprite(GLOW_ICE(), R0 * 0.05, 0, true); world.add(pu);
      return { path: path, geo: geo, line: line, node: node, pu: pu, t: 2.0 + n * 0.22, n: n };
    });
    // yörünge halkaları
    function tilt(rx, rz) { var pv = new T.Group(); pv.rotation.set(rx, 0, rz); var rg = new T.Group(); pv.add(rg); g.add(pv); return { pv: pv, rg: rg }; }
    var A = tilt(1.18, 0.22), Bq = tilt(0.62, -0.5), C = tilt(1.5, 0.9);
    [[A, 1.42, 0xFFCC00], [Bq, 1.78, SIGNAL], [C, 2.15, SIGNAL]].forEach(function (a) { a[0].orb = new T.LineLoop(new T.BufferGeometry().setFromPoints((function () { var q = []; for (var i = 0; i <= 120; i++) { var b = i / 120 * Math.PI * 2; q.push(new T.Vector3(Math.cos(b) * R0 * a[1], 0, Math.sin(b) * R0 * a[1])); } return q; })()), reg(new T.LineBasicMaterial({ color: a[2], transparent: true, opacity: 0 }), a[2] === 0xFFCC00 ? 0.3 : 0.28)); a[0].pv.add(a[0].orb); a[0].R = R0 * a[1]; });
    var tex = starTex(), stars = []; for (var si = 0; si < 12; si++) { var ang = si * Math.PI / 6, s2 = sprite(tex, R0 * 0.1, 0, false); s2.position.set(Math.cos(ang) * A.R, 0, Math.sin(ang) * A.R); A.rg.add(s2); stars.push(s2); }
    var agents = [], NAG = LITE ? 3 : 5, aLines = [];
    for (var ai = 0; ai < NAG; ai++) { var an = sprite(ai === 0 ? GLOW_GOLD() : GLOW_ICE(), R0 * (ai === 0 ? 0.14 : 0.1), 0, true); Bq.rg.add(an); agents.push(an); if (ai > 0) { var al = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]), reg(new T.LineBasicMaterial({ color: 0x6FA8FF, transparent: true, opacity: 0 }), 0.35)); al.frustumCulled = false; Bq.rg.add(al); aLines.push(al); } }
    var dpuls = aLines.map(function () { var d = sprite(GLOW_GOLD(), R0 * 0.045, 0, true); Bq.rg.add(d); return d; });
    var cdots = []; for (var ci = 0; ci < (LITE ? 3 : 6); ci++) { var cd = sprite(GLOW_BLUE(), R0 * 0.05, 0, true); C.rg.add(cd); cdots.push(cd); }
    world.rotation.set(DX, DY, 0);
    var b0 = null;
    return {
      g: g,
      upd: function (clock, vis, ign) {
        g.visible = vis > 0.01; if (!g.visible) return;
        var tI;
        if (reduce || JQ != null || IT != null) tI = IT != null ? IT : 99; else { if (b0 == null && ign > 0.5) b0 = clock; tI = b0 == null ? 0 : clock - b0; }
        var ap = ease(seg(tI, 0, 1.2)) * vis;
        mats.forEach(function (m) { var base = m[1]; m[0].opacity = base * ap * (m[0] === gridMat ? ease(seg(tI, 1.2, 2.6)) : m[0] === lockMat ? ease(seg(tI, 1.4, 2.8)) : 1); });
        haloU.uA.value = ap * (0.88 + 0.12 * Math.sin(clock * 0.8));
        // inşa: parçacıklar akar
        var kb = ease(seg(tI, 0.2, 3.2));
        if (kb < 1 || !built) { placeP(kb); built = kb >= 1; }
        pmat.opacity = 0.95 * ap * (0.85 + 0.15 * Math.sin(clock * 0.6));
        // sallanma + imleç eğimi (sürekli canlı)
        var swayY = Math.sin(clock * 0.11) * 0.45, intro = (1 - ease(seg(tI, 0, 3.4)));
        world.rotation.y = DY + intro * 1.4 + swayY + px * 0.25; world.rotation.x = DX + Math.sin(clock * 0.17) * 0.04 + py * 0.14 - intro * 0.15;
        // kilitlenen halkalar
        var lk = ease(seg(tI, 1.4, 2.8)); locks.forEach(function (l, i) { l.scale.setScalar(1 + (1 - lk) * (0.3 + i * 0.1)); l.rotation.z += i === 0 ? 0.0006 : 0; });
        // İstanbul çekirdeği
        var cr = ease(seg(tI, 1.6, 2.3)); core.material.opacity = 0.9 * cr * vis; core.scale.setScalar(R0 * 0.1 * (1 + 0.15 * Math.sin(clock * 1.2)));
        // devre izleri büyür, düğümler sırayla yanar, sonra veri ışığı akar
        traces.forEach(function (tr) {
          var k = ease(seg(tI, tr.t, tr.t + 1.1)), n = Math.round(k * tr.path.length);
          tr.geo.setDrawRange(0, n); tr.line.material.opacity = 0.8 * ap * (0.7 + 0.3 * (n > 0 ? 1 : 0));
          var on = seg(k, 0.92, 1); tr.node.material.opacity = 0.9 * on * vis; tr.node.scale.setScalar(R0 * 0.065 * (1 + 0.2 * Math.sin(clock * 1.3 + tr.n)));
          var pk = ((clock * 0.16 + tr.n * 0.29) % 1.6), pi = Math.round(Math.min(1, pk) * (tr.path.length - 1));
          if (on > 0.9 && pk < 1) { tr.pu.position.copy(tr.path[pi]); tr.pu.material.opacity = 0.85 * Math.sin(pk * Math.PI) * vis; } else tr.pu.material.opacity = 0;
        });
        // halkalar
        var ro = ease(seg(tI, 2.4, 4.0)); [A, Bq, C].forEach(function (r, i) { r.orb.material.opacity = r.orb.material.opacity; });
        A.rg.rotation.y = -clock * 0.06; Bq.rg.rotation.y = clock * 0.09; C.rg.rotation.y = clock * 0.05; A.pv.rotation.z = 0.22 + Math.sin(clock * 0.2) * 0.03;
        stars.forEach(function (s2, i) { s2.material.opacity = clamp(ro * 1.6 - i * 0.04, 0, 1) * vis; });
        agents.forEach(function (an, i) { var a2 = i * (Math.PI * 2 / NAG) + 0.4; an.position.set(Math.cos(a2) * Bq.R, 0, Math.sin(a2) * Bq.R); an.material.opacity = ro * vis * 0.95; an.scale.setScalar(R0 * (i === 0 ? 0.14 : 0.1) * (1 + 0.14 * Math.sin(clock * 1.4 + i))); });
        aLines.forEach(function (l, i) { var a0 = agents[0].position, a1 = agents[i + 1].position, arr = l.geometry.attributes.position.array; arr[0] = a0.x; arr[1] = a0.y; arr[2] = a0.z; arr[3] = a1.x; arr[4] = a1.y; arr[5] = a1.z; l.geometry.attributes.position.needsUpdate = true; l.material.opacity = 0.35 * ro * vis;
          var kk = ((clock * 0.3 + i * 0.37) % 1.4), kc = Math.min(1, kk), fwd = kk < 1; dpuls[i].position.set(lerp(a0.x, a1.x, kc), lerp(a0.y, a1.y, kc), lerp(a0.z, a1.z, kc)); dpuls[i].material.opacity = fwd ? 0.9 * Math.sin(kc * Math.PI) * ro * vis : 0; });
        cdots.forEach(function (cd, i) { var a3 = i * (Math.PI * 2 / cdots.length) + clock * 0.0; cd.position.set(Math.cos(a3) * C.R, 0, Math.sin(a3) * C.R); cd.material.opacity = 0.6 * ro * vis * (0.6 + 0.4 * Math.sin(clock * 1.1 + i * 1.7)); });
        // sonraki durağa: küre küçülüp uzaklaşır
        var away = 1 - vis; g.scale.setScalar(1 - 0.4 * away);
      }
    };
  }

  function sparkKur() { return acilisKur(); }

  /* ---------- /ai-agent-nedir/ yolculuğu: agent ve subagent ---------- */
  var AJ = null;
  function agentKur() {
    var V = T.Vector3;
    function mk(g, x, y, r, col, text, dy) {
      var gold = col === GOLD, dyy = dy == null ? -(r + 0.7) : dy;
      var ringM = new T.LineBasicMaterial({ color: col, transparent: true, opacity: 0 });
      var ring = new T.LineLoop(new T.BufferGeometry().setFromPoints(circlePts(r, 36)), ringM); ring.position.set(x, y, 0); g.add(ring);
      var glow = sprite(gold ? GLOW_GOLD() : GLOW_ICE(), r * 3.4, 0, true); glow.position.set(x, y, 0.02); g.add(glow);
      var lab = null;
      if (text) { lab = label(text, 0.6, gold ? "#FFCC00" : "#EAF0FF", 600); lab.position.set(x, y + dyy, 0.02); g.add(lab); }
      return {
        x: x, y: y, r: r, lab: lab,
        move: function (nx, ny) { ring.position.set(nx, ny, 0); glow.position.set(nx, ny, 0.02); if (lab) lab.position.set(nx, ny + dyy, 0.02); this.x = nx; this.y = ny; },
        set: function (a, vis, pulse) { ringM.opacity = 0.95 * a * vis; ring.scale.setScalar(0.4 + 0.6 * a); glow.material.opacity = 0.55 * a * vis; glow.scale.setScalar(r * 3.4 * (pulse || 1) * (0.3 + 0.7 * a)); if (lab) lab.material.opacity = a * vis; }
      };
    }
    function rect(g, x, y, w, h, col) {
      var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }));
      m.position.set(x, y, 0.02); g.add(m);
      var o = new T.LineLoop(new T.BufferGeometry().setFromPoints([new V(-w / 2, -h / 2, 0), new V(w / 2, -h / 2, 0), new V(w / 2, h / 2, 0), new V(-w / 2, h / 2, 0)]), new T.LineBasicMaterial({ color: col, transparent: true, opacity: 0 }));
      o.position.copy(m.position); g.add(o);
      return { m: m, set: function (a, vis) { m.material.opacity = 0.22 * a * vis; o.material.opacity = 0.9 * a * vis; m.scale.setScalar(0.5 + 0.5 * a); o.scale.setScalar(0.5 + 0.5 * a); }, move: function (x2, y2) { m.position.x = o.position.x = x2; m.position.y = o.position.y = y2; } };
    }
    function pulse(col) { return sprite(col === GOLD ? GLOW_GOLD() : GLOW_ICE(), 0.8, 0, true); }
    function line(g, a, b, col, op) { var l = growLine(a, b, col, op); g.add(l.line); g.add(l.head); return l; }
    function txt(g, text, x, y, h, color) { var s = label(text, h || 0.55, color || "#A3B3D9", 500); s.position.set(x, y, 0.02); g.add(s); return s; }

    /* 1) sohbet ve agent döngüsü */
    var A = (function () {
      var g = new T.Group(), soru = mk(g, -4.4, 0, 0.7, ICE, "Soru"), cev = mk(g, 4.4, 0, 0.7, ICE, "Cevap");
      var cl = line(g, new V(-3.6, 0, 0), new V(3.6, 0, 0), ICE, 0.7), cp = pulse(ICE); g.add(cp);
      var chatLab = txt(g, "Sohbet: tek soru, tek cevap", 0, -2.4, 0.6, "#A3B3D9");
      var R3 = 3.4, hedef = mk(g, 0, 0, 0.85, GOLD, "Hedef", -1.5), names = ["Düşün", "Yap", "Kontrol et"], angs = [90, -30, 210];
      var loopRing = new T.LineLoop(new T.BufferGeometry().setFromPoints(circlePts(R3, 72)), new T.LineBasicMaterial({ color: ICE, transparent: true, opacity: 0 })); g.add(loopRing);
      var ns = angs.map(function (a, i) { return mk(g, Math.cos(a * DEG) * R3, Math.sin(a * DEG) * R3, 0.6, ICE, names[i], i === 0 ? 1.35 : -1.35); });
      var lp = pulse(GOLD); lp.scale.set(1, 1, 1); g.add(lp);
      var tools = [[6.2, -0.4], [6.9, -2.4], [5.6, -4.2]].map(function (p) { var n = mk(g, p[0], p[1], 0.3, GOLD, null); var l = line(g, new V(ns[1].x, ns[1].y, 0), new V(p[0], p[1], 0), GOLD, 0.6); return { n: n, l: l }; });
      var toolLab = txt(g, "Araçlar", 6.4, -5.3, 0.55, "#FFCC00");
      var agentLab = txt(g, "Agent: hedef + araçlar + döngü", 0, -5.6, 0.6, "#FFCC00");
      return {
        g: g, z: 0,
        upd: function (ci, clock, vis) {
          var chat = 1 - ease(seg(ci, 0.38, 0.6)), lp2 = ease(seg(ci, 0.42, 0.78));
          soru.set(chat, vis); cev.set(chat, vis, 1 + 0.1 * Math.sin(clock * 3)); cl.set(chat, vis);
          var k = (clock * 0.5) % 2; cp.position.set(-3.6 + 7.2 * (k < 1 ? k : 2 - k), 0, 0.03); cp.material.opacity = chat * vis;
          chatLab.material.opacity = chat * vis;
          hedef.set(lp2, vis, 1 + 0.1 * Math.sin(clock * 2.4)); loopRing.material.opacity = 0.5 * lp2 * vis;
          ns.forEach(function (n, i) { n.set(lp2 * ease(seg(ci, 0.5 + i * 0.06, 0.7 + i * 0.06)), vis); });
          var a = (90 - clock * 55) * DEG; lp.position.set(Math.cos(a) * R3, Math.sin(a) * R3, 0.03); lp.material.opacity = lp2 * vis;
          tools.forEach(function (t, i) { var tt = ease(seg(ci, 0.7 + i * 0.07, 0.95)); t.n.set(tt, vis); t.l.set(tt, vis); });
          toolLab.material.opacity = ease(seg(ci, 0.8, 1)) * vis; agentLab.material.opacity = lp2 * vis;
        }
      };
    })();

    /* 2) koordinatör işi böler */
    var B = (function () {
      var g = new T.Group(), co = mk(g, 0, 0, 1.0, GOLD, "Koordinatör (merkez agent)", -1.9), bar = rect(g, -6.4, 0, 2.6, 1.3, ICE), barLab = txt(g, "İş", -6.4, 1.3, 0.62, "#EAF0FF");
      var ys = [3.6, 1.2, -1.2, -3.6], parts = ys.map(function (y, i) { var r = rect(g, 6.2, y, 1.9, 0.8, GOLD), l = line(g, new V(0, 0, 0), new V(5.2, y, 0), GOLD, 0.7), t = txt(g, "Parça " + (i + 1), 6.2, y + 0.85, 0.5, "#EAF0FF"); return { r: r, l: l, t: t }; });
      return {
        g: g, z: -40,
        upd: function (ci, clock, vis) {
          co.set(ease(seg(ci, 0, 0.2)), vis, 1 + 0.1 * Math.sin(clock * 2.6));
          var m = ease(seg(ci, 0.05, 0.4)); bar.move(lerp(-6.4, -1.5, m), 0); bar.set(1 - seg(ci, 0.34, 0.44), vis); barLab.position.x = lerp(-6.4, -1.5, m); barLab.material.opacity = (1 - seg(ci, 0.34, 0.44)) * vis;
          parts.forEach(function (p, i) { var k = ease(seg(ci, 0.4 + i * 0.07, 0.72 + i * 0.05)); p.l.set(k, vis); var on = seg(k, 0.85, 1); p.r.set(on, vis); p.t.material.opacity = on * vis; });
        }
      };
    })();

    /* 3) subagent'lar yörüngede doğar */
    var C = (function () {
      var g = new T.Group(), co = mk(g, 0, 0, 0.8, GOLD, "Koordinatör", -1.5), RO = 5.2, names = ["Proje yazarı", "Bütçe", "Rapor", "Sunum"];
      var orbit = new T.LineLoop(new T.BufferGeometry().setFromPoints(circlePts(RO, 96)), new T.LineBasicMaterial({ color: SIGNAL, transparent: true, opacity: 0 })); g.add(orbit);
      var subs = names.map(function (nm, i) {
        var n = mk(g, 0, 0, 0.62, ICE, nm, -1.3), l = line(g, new V(0, 0, 0), new V(0, 0, 0), SIGNAL, 0.45);
        var arc = new T.Line(new T.BufferGeometry().setFromPoints(circlePts(0.95, 24).slice(0, 9)), new T.LineBasicMaterial({ color: GOLD, transparent: true, opacity: 0 })); g.add(arc);
        var com = []; for (var m = 0; m < 4; m++) { var c = sprite(GLOW_GOLD(), 0.55 * (1 - m * 0.18), 0, true); g.add(c); com.push(c); }
        return { n: n, l: l, arc: arc, com: com, a0: (45 + i * 90) * DEG };
      });
      return {
        g: g, z: -80,
        upd: function (ci, clock, vis) {
          co.set(1, vis, 1 + 0.08 * Math.sin(clock * 2.2)); orbit.material.opacity = 0.3 * ease(seg(ci, 0, 0.2)) * vis;
          subs.forEach(function (s, i) {
            var born = ease(seg(ci, 0.12 + i * 0.12, 0.34 + i * 0.12)), a = s.a0 + clock * 0.12, x = Math.cos(a) * RO, y = Math.sin(a) * RO * 0.78;
            s.n.move(x, y); s.n.set(born, vis, 1 + 0.12 * Math.sin(clock * 3 + i * 1.7));
            s.l.b.set(x, y, 0); s.l.set(born, vis);
            s.arc.position.set(x, y, 0.03); s.arc.rotation.z = -clock * 2.2 + i; s.arc.material.opacity = 0.9 * born * vis;
            s.com.forEach(function (c, m) { var kk = ((clock * 0.55 + i * 0.25) % 1.3) - m * 0.05; if (born < 0.6 || kk < 0 || kk > 1) { c.material.opacity = 0; return; } c.position.set(x * kk, y * kk, 0.03); c.material.opacity = Math.sin(kk * Math.PI) * (1 - m * 0.2) * vis; });
          });
        }
      };
    })();

    /* 4) temiz bağlam: imports -> bağlam -> outputs */
    var Dd = (function () {
      var g = new T.Group(), ims = [1.6, 0, -1.6].map(function (y) { return rect(g, -5.4, y, 1.7, 0.8, ICE); }), imLab = txt(g, "imports", -5.4, 2.7, 0.58, "#EAF0FF");
      var bub = new T.LineLoop(new T.BufferGeometry().setFromPoints(circlePts(3.0, 72)), new T.LineDashedMaterial({ color: ICE, dashSize: 0.35, gapSize: 0.25, transparent: true, opacity: 0 })); bub.computeLineDistances(); g.add(bub);
      var core = mk(g, 0, 0, 0.7, GOLD, "Subagent", -1.4), bubLab = txt(g, "Temiz bağlam", 0, 3.7, 0.62, "#FFCC00");
      var ghosts = [[-4.2, -4.4], [4.2, -4.4]].map(function (p) { var b = new T.LineLoop(new T.BufferGeometry().setFromPoints(circlePts(1.5, 48)), new T.LineBasicMaterial({ color: SIGNAL, transparent: true, opacity: 0 })); b.position.set(p[0], p[1], 0); g.add(b); var n = mk(g, p[0], p[1], 0.3, ICE, null); return { b: b, n: n }; });
      var gLab = txt(g, "her uzmanın bağlamı ayrı", 0, -6.4, 0.5, "#A3B3D9");
      var out = rect(g, 5.6, 0, 1.7, 0.8, GOLD), outLab = txt(g, "outputs", 5.6, 1.2, 0.58, "#FFCC00");
      var coord = mk(g, 5.6, 4.2, 0.5, GOLD, "Koordinatör", 1.0);
      var l1 = line(g, new V(-4.4, 0, 0), new V(-3.0, 0, 0), ICE, 0.7), l2 = line(g, new V(3.0, 0, 0), new V(4.6, 0, 0), GOLD, 0.8), l3 = line(g, new V(5.6, 0.7, 0), new V(5.6, 3.6, 0), GOLD, 0.7);
      var p = pulse(GOLD); g.add(p);
      return {
        g: g, z: -120,
        upd: function (ci, clock, vis) {
          ims.forEach(function (r, i) { r.set(ease(seg(ci, i * 0.05, 0.2 + i * 0.05)), vis); }); imLab.material.opacity = ease(seg(ci, 0, 0.2)) * vis;
          var b = ease(seg(ci, 0.15, 0.45)); bub.material.opacity = 0.8 * b * vis; bub.scale.setScalar(0.6 + 0.4 * b); core.set(b, vis, 1 + 0.1 * Math.sin(clock * 2.8)); bubLab.material.opacity = b * vis;
          l1.set(ease(seg(ci, 0.25, 0.5)), vis);
          var o = ease(seg(ci, 0.55, 0.8)); l2.set(o, vis); out.set(o, vis); outLab.material.opacity = o * vis;
          var c = ease(seg(ci, 0.8, 1)); l3.set(c, vis); coord.set(c, vis);
          var g2 = ease(seg(ci, 0.45, 0.7)); ghosts.forEach(function (gh) { gh.b.material.opacity = 0.5 * g2 * vis; gh.n.set(g2, vis); }); gLab.material.opacity = g2 * vis;
          var k = (clock * 0.45) % 1.6, px2 = k < 0.5 ? lerp(-4.4, -3.0, k / 0.5) : k < 1 ? NaN : lerp(3.0, 4.6, (k - 1) / 0.6);
          if (isNaN(px2) || b < 0.7) { p.material.opacity = 0; } else { p.position.set(px2, 0, 0.03); p.material.opacity = vis * (k < 1 ? ease(seg(ci, 0.25, 0.5)) : o); }
        }
      };
    })();

    /* 5) insan onayı kapısı */
    var E = (function () {
      var g = new T.Group(), left = mk(g, -7.2, 0, 0.6, GOLD, "Koordinatör", -1.3), next = mk(g, 7.2, 0, 0.6, ICE, "Sıradaki uzman", -1.3);
      var pl = rect(g, -1.7, 0, 0.5, 7, GOLD), pr = rect(g, 1.7, 0, 0.5, 7, GOLD);
      var arch = line(g, new V(-1.7, 3.5, 0), new V(1.7, 3.5, 0), GOLD, 0.9), gateLab = txt(g, "İnsan onayı", 0, -4.4, 0.7, "#FFCC00");
      var btn = rect(g, 0, 5.1, 2.8, 0.9, GOLD), btnLab = txt(g, "devret", 0, 5.1, 0.6, "#FFCC00");
      var pth = line(g, new V(-6.5, 0, 0), new V(6.5, 0, 0), SIGNAL, 0.35), p = pulse(GOLD); g.add(p);
      return {
        g: g, z: -160,
        upd: function (ci, clock, vis) {
          left.set(ease(seg(ci, 0, 0.15)), vis); next.set(ease(seg(ci, 0, 0.15)), vis, 1 + 0.08 * Math.sin(clock * 3)); pth.set(ease(seg(ci, 0, 0.25)), vis);
          var gt = ease(seg(ci, 0.1, 0.3)); pl.set(gt, vis); pr.set(gt, vis); arch.set(gt, vis); gateLab.material.opacity = gt * vis;
          var ap = ease(seg(ci, 0.55, 0.72)); btn.set(ease(seg(ci, 0.4, 0.55)), vis); btnLab.material.opacity = (0.35 + 0.65 * ap) * ease(seg(ci, 0.4, 0.55)) * vis; btn.m.scale.setScalar((0.5 + 0.5 * ease(seg(ci, 0.4, 0.55))) * (1 + 0.1 * ap * Math.sin(clock * 6)));
          var open = ease(seg(ci, 0.6, 0.85)); pl.move(-1.7 - open * 2.2, 0); pr.move(1.7 + open * 2.2, 0); arch.b.set(1.7 + 0, 3.5, 0); arch.a.set(-1.7, 3.5, 0);
          var k = (clock * 0.4) % 1.2, x = -6.5 + 13 * Math.min(1, k), lim = open > 0.7 ? 13 : 3.6;
          x = Math.min(x, -6.5 + lim); p.position.set(x, 0, 0.03); p.material.opacity = ease(seg(ci, 0.2, 0.3)) * vis * (k > 1 ? 0 : 1) * (open > 0.7 || x < -2.4 ? 1 : 0.6);
        }
      };
    })();

    /* 6) hibe başvurusu: tutarlılık ve birleşme */
    var F = (function () {
      var g = new T.Group(), cs = [[-4.6, 3], [4.6, 3], [-4.6, -3], [4.6, -3]], names = ["Anlatı", "Bütçe", "Rapor", "Sunum"];
      var ns = cs.map(function (c, i) { return mk(g, c[0], c[1], 0.62, ICE, names[i], i < 2 ? 1.3 : -1.3); });
      var pairs = [[0, 1], [1, 3], [3, 2], [2, 0], [0, 3], [1, 2]], ls = pairs.map(function (p) { return line(g, new V(cs[p[0]][0], cs[p[0]][1], 0), new V(cs[p[1]][0], cs[p[1]][1], 0), GOLD, 0.5); });
      var tut = txt(g, "tutarlılık: aynı iş paketleri, aynı rakamlar, aynı hedefler", 0, -5.4, 0.55, "#FFCC00");
      var pk = new T.LineLoop(new T.BufferGeometry().setFromPoints([new V(-1.5, -1.1, 0), new V(1.5, -1.1, 0), new V(1.5, 1.1, 0), new V(-1.5, 1.1, 0)]), new T.LineBasicMaterial({ color: GOLD, transparent: true, opacity: 0 })); g.add(pk);
      var pkGlow = sprite(GLOW_GOLD(), 6, 0, true); g.add(pkGlow); var pkLab = txt(g, "Başvuru paketi", 0, -2.2, 0.7, "#FFCC00");
      return {
        g: g, z: -200,
        upd: function (ci, clock, vis) {
          var gr = ease(seg(ci, 0.05, 0.4)), cv = ease(seg(ci, 0.5, 0.85)), pa = ease(seg(ci, 0.6, 0.9));
          ns.forEach(function (n, i) { n.move(lerp(cs[i][0], 0, cv * 0.85), lerp(cs[i][1], 0, cv * 0.85)); n.set(ease(seg(ci, i * 0.06, 0.2 + i * 0.06)) * (1 - cv), vis); });
          ls.forEach(function (l, i) { var a = pairs[i][0], b = pairs[i][1]; l.a.set(ns[a].x, ns[a].y, 0); l.b.set(ns[b].x, ns[b].y, 0); l.set(gr * (1 - cv * 0.8), vis); });
          tut.material.opacity = gr * (1 - cv) * vis;
          pk.material.opacity = 0.95 * pa * vis; pk.scale.setScalar(0.9 + 0.9 * pa); pk.rotation.z = Math.sin(clock * 0.5) * 0.03;
          pkGlow.material.opacity = 0.7 * pa * vis; pkGlow.scale.setScalar(6 * (1 + 0.06 * Math.sin(clock * 2))); pkLab.material.opacity = pa * vis;
        }
      };
    })();

    var scenes = [A, B, C, Dd, E, F];
    scenes.forEach(function (s) { s.g.position.set(1.1, 0, s.z); s.g.scale.setScalar(0.84); scene.add(s.g); s.g.visible = false; });
    function pz(x, y, z, lx, ly, lz, off) { return { p: new T.Vector3(x, y, z), l: new T.Vector3(lx, ly, lz), off: off }; }
    P = [pz(0, 0, 15, 0, 0, 0, 0.17), pz(0, 0, -24, 0, 0, -40, 0.17), pz(0, 0, -63, 0, 0, -80, 0.17), pz(0, 0, -104, 0, 0, -120, 0.17), pz(0, 0, -144, 0, 0, -160, 0.17), pz(0, 0, -184, 0, 0, -200, 0.17), pz(0, 1.5, -170, 0, 0, -200, 0.14)];
    var fin = yildizHalka(9); fin.pivot.position.set(0, 0, -200); fin.pivot.rotation.set(1.18, 0, 0.22); scene.add(fin.pivot); fin.pivot.visible = false;
    var flash = sprite(glowTex("rgba(255,204,0,0)", "rgba(255,204,0,.6)"), 1, 0, true); flash.position.set(0, 0, -200); scene.add(flash);
    function cz() { return camera.position.z; }
    AJ = {
      upd: function (u, clock, dt) {
        var ci = function (i) { return clamp((u - (i - 0.15)) / 0.8, 0, 1); };
        scenes.forEach(function (s, i) {
          var d = Math.abs(cz() - s.z), vis = clamp(1 - (d - 30) / 20, 0, 1);
          s.g.visible = d < 52 && !(i < 5 && cz() < s.z - 26);
          if (s.g.visible) s.upd(i === 0 ? clamp(u / 0.8, 0, 1) : ci(i), clock, vis);
        });
        var c6 = ci(6), close = ease(seg(c6, 0.1, 0.8)), near = Math.abs(cz() + 200) < 60;
        fin.pivot.visible = near;
        if (near) {
          fin.stars.forEach(function (st, i) { var k = ease(clamp(close * 1.6 - i * 0.045, 0, 1)); st.position.copy(st.userData.start).lerp(st.userData.end, k); st.material.opacity = clamp(k * 3, 0, 1); });
          fin.ring.rotation.y -= dt * 0.12 * (0.3 + close); fin.orbit.material.opacity = 0.05 + 0.35 * close;
        }
        var fl = seg(c6, 0.82, 1); flash.material.opacity = fl > 0 ? 0.55 * Math.sin(Math.min(1, fl) * Math.PI) : 0; flash.scale.setScalar(30 * (0.6 + fl * 0.6));
      },
      rain: function (u) { return ease(seg(clamp((u - 5.85) / 0.8, 0, 1), 0.55, 1)); }
    };
  }

  function yolculukKur() {
    posesKur();
    sparkObj = sparkKur(); sparkObj.g.position.set(0, 0, 0); scene.add(sparkObj.g);
    var prob = agacKur(false), goal = agacKur(true), grid = cerceveKur(), eu = avrupaKur();
    prob.g.position.set(0, 0, -46); goal.g.position.set(0, 0, -92);
    grid.g.position.set(1.2, 0, -138); grid.g.rotation.y = 0.2; grid.g.scale.setScalar(0.84); eu.g.position.set(0, 0, -186);
    [prob, goal, grid, eu].forEach(function (o) { scene.add(o.g); o.g.visible = false; });
    globeObj = kureKur(); globeObj.position.set(0, 0, GLOBE_Z); scene.add(globeObj); globeObj.visible = false;
    finale = yildizHalka(GR * 1.42);
    finale.pivot.position.set(0, 0, GLOBE_Z); finale.pivot.rotation.set(1.18, 0, 0.22); scene.add(finale.pivot); finale.pivot.visible = false;
    var flash = sprite(glowTex("rgba(255,204,0,0)", "rgba(255,204,0,.6)"), 1, 0, true); flash.position.set(0, 0, GLOBE_Z); scene.add(flash);
    J = { prob: prob, goal: goal, grid: grid, eu: eu, flash: flash };
    eu.g.scale.setScalar(mobil ? 0.6 : 1);
  }

  /* kamera yolu */
  var tmpP = new T.Vector3(), tmpL = new T.Vector3();
  var mobil = false;
  function poseAt(u) {
    var f = u - 0.5, i = Math.floor(f), s = 0, a, b;
    if (f <= 0) { a = b = P[0]; } else if (i >= N - 1) { a = b = P[N - 1]; } else { a = P[i]; b = P[i + 1]; s = smooth(seg(f - i, 0.25, 0.75)); }
    var bend = Math.sin(s * Math.PI);
    tmpP.copy(a.p).lerp(b.p, s); tmpL.copy(a.l).lerp(b.l, s);
    tmpP.x += bend * 3.2 * (i % 2 ? -1 : 1); tmpP.y += bend * 1.2;
    var k = mobil ? clamp(0.95 / ASPECT, 1, 2.2) : 1;
    if (k !== 1) { var dv = tmpP.clone().sub(tmpL).multiplyScalar(k); tmpP.copy(tmpL).add(dv); }
    return { p: tmpP, l: tmpL, off: lerp(a.off, b.off, s), bend: bend, flight: s > 0 && s < 1 ? 1 : 0 };
  }

  /* ---------- boyut ---------- */
  var viewOff = { x: 0, y: 0 };
  function boyut() {
    W = innerWidth; H = innerHeight; ASPECT = W / H;
    mobil = W <= 900;
    renderer.setSize(W, H, false);
    camera.aspect = ASPECT; camera.updateProjectionMatrix();
    U.uAspect.value = ASPECT;
    if (J) J.eu.g.scale.setScalar(mobil ? 0.6 : 1);
  }
  boyut();
  var rzT = 0;
  window.addEventListener("resize", function () { clearTimeout(rzT); rzT = setTimeout(function () { boyut(); kick(); }, 120); });

  /* ---------- imleç ve ruh hâli ---------- */
  var px = 0, py = 0, tpx = 0, tpy = 0;
  window.addEventListener("pointermove", function (e) {
    tpx = (e.clientX / innerWidth) * 2 - 1; tpy = -((e.clientY / innerHeight) * 2 - 1);
  }, { passive: true });
  var MOODS = {
    mavi: { mix: 0, rain: 0, c1: 0x7FB2FF },
    altin: { mix: 0.7, rain: 0.6, c1: 0xBFD8FF },
    yolculuk: { mix: 0, rain: 0, c1: 0x7FB2FF }
  };
  var moodEls = [].slice.call(D.querySelectorAll("[data-mood]")).filter(function (e) { return e !== D.body; });
  var moodNow = { mix: 0, rain: 0 }, moodTarget = MOODS[D.body.getAttribute("data-mood")] || MOODS.mavi;
  function moodSec() {
    var mid = innerHeight * 0.5, key = D.body.getAttribute("data-mood") || "mavi";
    for (var i = 0; i < moodEls.length; i++) { var r = moodEls[i].getBoundingClientRect(); if (r.top < mid && r.bottom > mid) { key = moodEls[i].getAttribute("data-mood"); break; } }
    moodTarget = MOODS[key] || MOODS.mavi;
  }

  /* ---------- yolculuk arayüzü bağları ---------- */
  var ybs = [], wps = [], yhNo, yhAd, yhYuz, lastActive = -1;
  function yolBagla() {
    ybs = [].slice.call(yolEl.querySelectorAll(".yb"));
    wps = [].slice.call(yolEl.querySelectorAll(".yol-wp button"));
    yhNo = yolEl.querySelector("[data-yh-no]"); yhAd = yolEl.querySelector("[data-yh-ad]"); yhYuz = yolEl.querySelector("[data-yh-yuz]");
    wps.forEach(function (b, i) { b.addEventListener("click", function () { scrollDurak(i); }); });
    var fl = yolEl.querySelector(".yb-fon");
    if (fl) (window.FONLAR || []).filter(function (f) { return f.katman !== "dunya"; }).forEach(function (f) {
      var li = D.createElement("li"), b = D.createElement("button");
      b.type = "button"; b.textContent = f.ad.split(" — ")[0]; b.title = f.kim;
      b.addEventListener("mouseenter", function () { window.ABSahne.vurgu(f.id); }); b.addEventListener("focus", function () { window.ABSahne.vurgu(f.id); });
      b.addEventListener("mouseleave", function () { window.ABSahne.vurgu(null); }); b.addEventListener("blur", function () { window.ABSahne.vurgu(null); });
      li.appendChild(b); fl.appendChild(li);
    });
    window.ABSahne = window.ABSahne || {};
    window.ABSahne.git = scrollDurak;
    window.ABSahne.vurgu = function (id) { if (globeObj) globeObj.userData.setVurgu(id); };
  }
  function yolBilgi() {
    var r = yolEl.getBoundingClientRect(), top = r.top + scrollY, tot = Math.max(1, r.height - innerHeight);
    return { top: top, tot: tot };
  }
  function scrollDurak(i) {
    var b = yolBilgi(), u = i + 0.5, p = u / N;
    scrollTo({ top: b.top + b.tot * p, behavior: reduce ? "auto" : "smooth" });
  }

  /* ---------- döngü ---------- */
  var clock = FT != null ? FT : 0, last = performance.now(), running = false;
  var pCur = JQ != null ? JQ : 0, pTarget = pCur, rainAmt = 0, frames = 0, tAcc = 0, degraded = false;
  var scrollProg = 0;
  function scrollOku() {
    if (home) {
      var b = yolBilgi();
      pTarget = JQ != null ? JQ : reduce ? 1 : clamp((scrollY - b.top) / b.tot, 0, 1);
      var endY = b.top + b.tot;
      scrollProg = scrollY > endY ? scrollY - endY : 0;
    } else {
      var h = Math.max(1, D.documentElement.scrollHeight - innerHeight);
      scrollProg = clamp(scrollY / h, 0, 1);
    }
    moodSec();
    var post = home ? clamp(scrollProg / (innerHeight * 0.7), 0, 1) : 0;
    canvas.parentNode.style.setProperty("--post", (reduce && home ? 0.55 : post * 0.78).toFixed(3));
  }
  var sT = false;
  window.addEventListener("scroll", function () { if (!sT) { sT = true; requestAnimationFrame(function () { sT = false; scrollOku(); }); } }, { passive: true });
  window.addEventListener("resize", scrollOku);

  // pasif bölümün düğme/bağlantıları klavye sırasından çıkar (metin ekran okuyucuya açık kalır)
  function tabAyarla(b, on) {
    if (!b._f) b._f = [].slice.call(b.querySelectorAll("a, button"));
    b._f.forEach(function (f) { if (on) f.removeAttribute("tabindex"); else f.setAttribute("tabindex", "-1"); });
  }
  function chapterUI(u) {
    var act = clamp(Math.floor(u), 0, N - 1), ws = [];
    for (var i = 0; i < ybs.length; i++) {
      var local = u - i, w = 1;
      if (i > 0) w *= smooth(seg(local, 0.12, 0.3));
      if (i < N - 1) w *= 1 - smooth(seg(local, 0.72, 0.9));
      if (local < 0) w = 0;
      var v = Math.round(w * 100) / 100;
      if (ybs[i]._w !== v) { ybs[i]._w = v; ybs[i].style.setProperty("--w", v); ybs[i].classList.toggle("is-on", v > 0.5); tabAyarla(ybs[i], v > 0.5); }
    }
    if (act !== lastActive) {
      lastActive = act;
      wps.forEach(function (b, i) { b.parentNode.classList.toggle("is-on", i === act); b.parentNode.classList.toggle("is-past", i < act); b.setAttribute("aria-current", i === act ? "step" : "false"); });
      if (yhNo) yhNo.textContent = ("0" + (act + 1)).slice(-2) + " / 0" + N;
      if (yhAd && ybs[act]) yhAd.textContent = ybs[act].getAttribute("data-ad") || "";
      window.dispatchEvent(new CustomEvent("ab:durak", { detail: { i: act, el: ybs[act] } }));
    }
    if (yhYuz) yhYuz.textContent = Math.round(clamp(u / N, 0, 1) * 100) + "%";
    yolEl.style.setProperty("--p", clamp(u / N, 0, 1).toFixed(4));
  }

  var vec = new T.Vector3();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (FT == null) clock += dt;
    // uyarlanır kalite: ilk ~100 karede yavaşsa piksel yoğunluğu ve parçacık azalır
    if (!degraded && frames < 100) { frames++; tAcc += dt; if (frames === 100 && tAcc / frames > 0.03) { degraded = true; renderer.setPixelRatio(1); U.uPx.value = 1; pg.setDrawRange(0, Math.round(PN * 0.55)); } }
    px += (tpx - px) * Math.min(1, dt * 3); py += (tpy - py) * Math.min(1, dt * 3);
    U.uTime.value = clock; U.uMouse.value.set(tpx, tpy);
    if (JQ != null) pCur = JQ; else pCur += (pTarget - pCur) * Math.min(1, dt * 5);
    var u = pCur * N;

    // zemin ruh hâli
    var mt = moodTarget;
    moodNow.mix += (mt.mix - moodNow.mix) * Math.min(1, dt * 1.6); moodNow.rain += (mt.rain - moodNow.rain) * Math.min(1, dt * 1.6);
    U.uMix.value = moodNow.mix;
    var rainTarget = moodNow.rain;

    var camOff = 0;
    if (home && (J || AJ)) {
      var po = poseAt(u);
      var drift = reduce ? 0 : 1;
      camera.position.copy(po.p); camera.position.x += px * 0.9 * drift + Math.sin(clock * 0.2) * 0.35 * drift; camera.position.y += py * 0.6 * drift + Math.cos(clock * 0.17) * 0.25 * drift;
      // bitişten sonra: küre çevresinde yavaş süzülme
      if (scrollProg > 0 && !reduce) { var ang = scrollProg * 0.0005; camera.position.x += Math.sin(ang) * 6; camera.position.y += Math.min(scrollProg * 0.006, 9); }
      camera.lookAt(po.l);
      camera.fov = 50 + po.bend * 11; camera.rotation.z += po.bend * 0.045 * (Math.floor(u - 0.5) % 2 ? -1 : 1); camera.updateProjectionMatrix();
      camOff = po.off;
      viewOff.x = mobil ? 0 : -camOff * W; viewOff.y = mobil ? Math.round(H * 0.12) : 0;
      camera.setViewOffset(W, H, viewOff.x, viewOff.y, W, H);
      if (!reduce) chapterUI(u);

      if (J) {
      var ign = ease(clamp((performance.now() - t0Real) / 1500, 0, 1)) * (R.classList.contains("boot-done") || !D.getElementById("boot") ? 1 : 0.15);
      var dz = function (z) { return Math.abs(camera.position.z - z); };
      // durak görünürlükleri: yalnız yakınken çizilir
      sparkObj.g.visible = camera.position.z > -40; if (sparkObj.g.visible) sparkObj.upd(clock, 1 - seg(u, 0.75, 1.3), Math.max(ign, JQ != null ? 1 : 0));
      var ci = function (i) { return clamp((u - (i - 0.15)) / 0.8, 0, 1); };
      var pvis = function (z) { return clamp(1 - (dz(z) - 40) / 30, 0, 1); };
      var c1 = ci(1), c2 = ci(2), c3 = ci(3), c4 = ci(4), c5 = ci(5), c6 = ci(6);
      J.prob.g.visible = dz(-46) < 70; if (J.prob.g.visible) J.prob.upd(c1, clock, pvis(-46), seg(u, 1.55, 1.95));
      J.goal.g.visible = dz(-92) < 70; if (J.goal.g.visible) J.goal.upd(c2, clock, pvis(-92), 0);
      J.grid.g.visible = dz(-138) < 70; if (J.grid.g.visible) J.grid.upd(c3, clock, pvis(-138));
      J.eu.g.visible = dz(-186) < 80 && camera.position.z > -222; if (J.eu.g.visible) J.eu.upd(c4, clock, pvis(-186));
      var gz = camera.position.z - GLOBE_Z;
      globeObj.visible = gz < 112; finale.pivot.visible = gz < 112;
      if (globeObj.visible) {
        globeObj.userData.upd(c5, clock, clamp(1 - (gz - 62) / 48, 0, 1), c6);
        globeObj.userData.world.rotation.y = -(17 + 90) * DEG + Math.sin(clock * 0.22) * 0.1 + scrollProg * 0.0003;
        // yıldızlar halkaya uçar
        var close = ease(seg(c6, 0.1, 0.8));
        finale.stars.forEach(function (st, i) {
          var k = ease(clamp(close * 1.6 - i * 0.045, 0, 1));
          st.position.copy(st.userData.start).lerp(st.userData.end, k);
          st.material.opacity = clamp(k * 3, 0, 1) * clamp(1 - (gz - 62) / 48, 0, 1);
        });
        finale.ring.rotation.y -= dt * 0.12 * (0.3 + close);
        finale.orbit.material.opacity = 0.05 + 0.35 * close;
        var fl = seg(c6, 0.82, 1) ; J.flash.material.opacity = (fl > 0 ? 0.65 * Math.sin(Math.min(1, fl) * Math.PI) : 0) * 1; J.flash.scale.setScalar(GR * 6 * (0.6 + fl * 0.6));
        rainTarget = Math.max(rainTarget, ease(seg(c6, 0.55, 1)));
      } else J.flash.material.opacity = 0;
      } else { AJ.upd(u, clock, dt); rainTarget = Math.max(rainTarget, AJ.rain(u)); }
    } else if (!home) {
      var zz = lerp(14, -60, scrollProg);
      camera.position.set(px * 1.2, py * 0.8, zz); camera.lookAt(px * 1.2 * 0.2, py * 0.3, zz - 20);
      camera.rotation.z += px * 0.02;
      if (bgRing) { bgRing.pivot.visible = true; bgRing.ring.rotation.y -= dt * 0.1; }
      streamsOn();
    }
    // yağmur
    rainAmt += (rainTarget - rainAmt) * Math.min(1, dt * 2.5);
    var rc = Math.round(RN * clamp(rainAmt, 0, 1)); rgeo.setDrawRange(0, rc); rmat.opacity = 0.85 * clamp(rainAmt * 1.5, 0, 1);
    if (rc > 0) {
      var ra = rgeo.attributes.position.array;
      for (var r = 0; r < rc; r++) { ra[r * 3 + 1] -= rvel[r] * dt; ra[r * 3] += Math.sin(clock * 0.9 + r) * dt * 0.35; if (ra[r * 3 + 1] < -11) ra[r * 3 + 1] = 11; }
      rgeo.attributes.position.needsUpdate = true;
    }
    // akan ışıklar
    for (var s = 0; s < streams.length; s++) { var st2 = streams[s]; st2.pulse.position.copy(streamAt(st2, clock * st2.speed + st2.off)); st2.pulse.material.opacity = 0.9 * clamp((camera.position.distanceTo(st2.pulse.position) - 5) / 12, 0, 1); }
    renderer.render(scene, camera);
    if (!D.hidden && !(reduce && clock > stillT)) requestAnimationFrame(frame); else running = false;
  }
  var stillT = 0.5;
  function streamsOn() { }
  var bgRing = null;
  if (!home && !D.querySelector("[data-hero]")) {
    bgRing = yildizHalka(9); bgRing.pivot.position.set(15, 3, -34); bgRing.pivot.rotation.set(1.05, 0, -0.3); scene.add(bgRing.pivot);
    bgRing.stars.forEach(function (s) { s.position.copy(s.userData.end); s.material.opacity = 0.9; });
  }
  function kick() { stillT = clock + 0.5; if (running) return; running = true; last = performance.now(); requestAnimationFrame(frame); }
  D.addEventListener("visibilitychange", function () { if (!D.hidden) kick(); });

  var t0Real = performance.now();
  function basla() {
    t0Real = performance.now();
    if (home) { if (mode === "agent") agentKur(); else yolculukKur(); yolBagla(); }
    scrollOku();
    if (home) { pCur = pTarget; }
    R.classList.add("sahne-hazir");
    kick();
  }
  var fontOk = D.fonts && D.fonts.ready ? Promise.race([D.fonts.ready, new Promise(function (r) { setTimeout(r, 2500); })]) : Promise.resolve();
  fontOk.then(basla);
})();
