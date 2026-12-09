/* Ferley Surten — shared three.js fly-throughs (IPFS folder version).
   three.js r128 UMD is vendored locally at assets/three.min.js so the
   site works offline / on IPFS. If it fails to load, we try the CDN
   once; if that also fails, each fly section shows a static fallback
   panel instead of a blank box. Reduced-motion visitors get one still
   frame instead of a scroll-driven flight. */
(function () {
  "use strict";
  var CYAN = 0x22d3ee, MAG = 0xf472b6, VIO = 0x8b5cf6, LIME = 0xa3e635;
  var FLAVOURS = {
    "Viking Berry": { c: "#7c3aed", c2: "#22d3ee", label: "VIKING BERRY" },
    "Ultra Vice Guava": { c: "#ec4899", c2: "#facc15", label: "ULTRA VICE GUAVA" },
    "Lando Norris Edition": { c: "#f97316", c2: "#22d3ee", label: "LANDO NORRIS" },
    "Aussie Lemonade": { c: "#facc15", c2: "#22d3ee", label: "AUSSIE LEMONADE" },
    "Mango Loco": { c: "#f59e0b", c2: "#ec4899", label: "MANGO LOCO" }
  };
  var currentFlavour = "Viking Berry";
  var reduced = false;
  try { reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  function isMobile() { return window.innerWidth <= 700; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function smooth(p) { return p * p * (3 - 2 * p); }

  /* ---- CDN fallback for three.js ---- */
  var threeQueue = [], threeLoading = false, threeFailed = false;
  function whenThree(fn) {
    if (window.THREE) { fn(); return; }
    threeQueue.push(fn);
    if (threeLoading || threeFailed) return;
    threeLoading = true;
    var s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
    s.onload = function () { threeLoading = false; var q = threeQueue; threeQueue = []; q.forEach(function (f) { try { f(); } catch (e) {} }); };
    s.onerror = function () { threeLoading = false; threeFailed = true; showAllFallbacks(); };
    document.head.appendChild(s);
  }
  function showAllFallbacks() {
    Array.prototype.forEach.call(document.querySelectorAll(".fly-fallback"), function (el) { el.classList.add("show"); });
    Array.prototype.forEach.call(document.querySelectorAll(".fly-sticky canvas"), function (cv) { cv.style.display = "none"; });
  }

  /* ---- 3D object builders (procedural, no external models) ---- */
  function canTexture(flavourName) {
    var f = FLAVOURS[flavourName] || FLAVOURS["Viking Berry"];
    var c = document.createElement("canvas"); c.width = 512; c.height = 512;
    var x = c.getContext("2d");
    var g = x.createLinearGradient(0, 0, 512, 0);
    g.addColorStop(0, "#1a1a2e"); g.addColorStop(0.25, f.c); g.addColorStop(0.55, "#e8ecff");
    g.addColorStop(0.8, f.c2); g.addColorStop(1, "#1a1a2e");
    x.fillStyle = g; x.fillRect(0, 0, 512, 512);
    x.fillStyle = "#0a0d20"; x.textAlign = "center";
    x.font = "bold 64px Orbitron, sans-serif"; x.fillText("MONSTER", 256, 180);
    x.fillStyle = f.c; x.font = "bold 44px Orbitron, sans-serif";
    x.fillText(f.label, 256, 260, 460);
    x.fillStyle = "rgba(10,13,32,.9)"; x.font = "28px sans-serif";
    x.fillText("12 x 500ml  •  SEALED CASE", 256, 340);
    x.fillStyle = "rgba(255,255,255,.85)"; x.font = "bold 30px sans-serif";
    x.fillText("£14.00 PER CASE", 256, 400);
    return c;
  }
  function makeCan(flavourName) {
    var group = new THREE.Group();
    var tex = new THREE.CanvasTexture(canTexture(flavourName));
    tex.anisotropy = 4;
    var bodyMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.55 });
    var body = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 2.6, 48, 1, true), bodyMat);
    group.add(body);
    var silver = new THREE.MeshStandardMaterial({ color: 0xd7dce8, roughness: 0.25, metalness: 0.9 });
    var top = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.08, 48), silver);
    top.position.y = 1.32; group.add(top);
    var bottom = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.08, 48), silver);
    bottom.position.y = -1.32; group.add(bottom);
    var rim = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.05, 12, 48), silver);
    rim.rotation.x = Math.PI / 2; rim.position.y = 1.36; group.add(rim);
    group.userData.setFlavour = function (name) {
      var t = new THREE.CanvasTexture(canTexture(name));
      t.anisotropy = 4; bodyMat.map = t; bodyMat.needsUpdate = true;
    };
    return group;
  }
  function makeCore() {
    var group = new THREE.Group();
    var wire = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.15, 1),
      new THREE.MeshBasicMaterial({ color: CYAN, wireframe: true, transparent: true, opacity: 0.85 })
    );
    group.add(wire);
    var centre = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xffffff }));
    group.add(centre);
    var nodes = [];
    for (var i = 0; i < 9; i++) {
      var a = i * (Math.PI * 2 / 9);
      var node = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12),
        new THREE.MeshBasicMaterial({ color: i % 2 ? CYAN : MAG }));
      node.position.set(Math.cos(a) * 1.9, Math.sin(a * 1.7) * 0.7, Math.sin(a) * 1.9);
      group.add(node); nodes.push(node);
      var lineGeo = new THREE.BufferGeometry().setFromPoints(
        [new THREE.Vector3(0, 0, 0), node.position.clone()]);
      group.add(new THREE.Line(lineGeo,
        new THREE.LineBasicMaterial({ color: VIO, transparent: true, opacity: 0.5 })));
    }
    group.userData.wire = wire; group.userData.nodes = nodes;
    return group;
  }
  function makePortalRing(radius, colour, showCubes) {
    var group = new THREE.Group();
    if (showCubes === false) { /* emblem rings: no orbiting cubes */ }
    var ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.07, 16, 72),
      new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.9 }));
    group.add(ring);
    var ring2 = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.82, 0.04, 12, 64),
      new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.6 }));
    group.add(ring2);
    var cubes = [];
    if (showCubes !== false) {
      for (var j = 0; j < 5; j++) {
        var cube = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16),
          new THREE.MeshBasicMaterial({ color: CYAN }));
        group.add(cube); cubes.push(cube);
      }
    }
    group.userData.cubes = cubes;
    return group;
  }
  function makeStars(scene, count, spread, zCentre) {
    var geo = new THREE.BufferGeometry(), pos = [];
    for (var i = 0; i < count; i++) {
      pos.push((Math.random() - 0.5) * spread, (Math.random() - 0.5) * spread * 0.6,
        zCentre + (Math.random() - 0.5) * spread);
    }
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0x9aa3c7, size: 0.07, transparent: true, opacity: 0.8 })));
  }

  /* ---- Generic scroll fly-through ---- */
  function FlyThrough(opts) {
    this.scrollEl = document.getElementById(opts.scrollId);
    this.canvas = document.getElementById(opts.canvasId);
    this.fallback = document.getElementById(opts.fallbackId);
    this.caps = Array.prototype.slice.call(document.querySelectorAll("#" + opts.scrollId + " .fly-cap"));
    this.dots = Array.prototype.slice.call(document.querySelectorAll("#" + opts.scrollId + " .fly-dot"));
    this.bar = document.getElementById(opts.barId);
    this.camPts = opts.camPts; this.tgtPts = opts.tgtPts;
    this.build = opts.build; this.onProgress = opts.onProgress || function () {};
    this.progress = 0; this.target = 0; this.running = false; this.smooth = opts.smooth || 0.12;
    this.camCurve = null; this.tgtCurve = null; this.captionOffset = opts.captionOffset || 0; this.ringZ = opts.ringZ || null;
  }
  FlyThrough.prototype.start = function () {
    var self = this;
    if (!self.scrollEl || !self.canvas) return;
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: self.canvas, antialias: true, alpha: true });
    } catch (e) { self.showFallback(); return; }
    if (!renderer.getContext()) { self.showFallback(); return; }
    self.renderer = renderer;
    var scene = new THREE.Scene();
    self.scene = scene;
    var cam = new THREE.PerspectiveCamera(isMobile() ? 70 : 58, 1, 0.1, 220);
    self.camera = cam;
    scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    var pt = new THREE.PointLight(CYAN, 1.1, 60); pt.position.set(4, 6, 6); scene.add(pt);
    var pt2 = new THREE.PointLight(MAG, 0.9, 60); pt2.position.set(-5, -3, 4); scene.add(pt2);
    makeStars(scene, 220, 34, -12);
    self.camCurve = new THREE.CatmullRomCurve3(self.camPts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
    self.tgtCurve = new THREE.CatmullRomCurve3(self.tgtPts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
    self.animators = self.build(scene) || [];
    self.resize();
    window.addEventListener("resize", function () { self.resize(); });
    self.updateTarget();
    window.addEventListener("scroll", function () { self.updateTarget(); }, { passive: true });
    if (reduced) { self.progress = self.target = 0.3; self.renderFrame(0); self.applyCaptions(); return; }
    self.running = true;
    var last = 0;
    (function loop(t) {
      if (!self.running) return;
      requestAnimationFrame(loop);
      self.progress += (self.target - self.progress) * self.smooth;
      if (Math.abs(self.target - self.progress) < 0.0005) self.progress = self.target;
      self.renderFrame(t || 0);
      self.applyCaptions();
      last = t || 0;
    })(0);
    void last;
  };
  FlyThrough.prototype.showFallback = function () {
    if (this.fallback) this.fallback.classList.add("show");
    if (this.canvas) this.canvas.style.display = "none";
  };
  FlyThrough.prototype.resize = function () {
    var w = this.canvas.clientWidth || window.innerWidth;
    var h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.fov = isMobile() ? 70 : 58;
    this.camera.updateProjectionMatrix();
  };
  FlyThrough.prototype.updateTarget = function () {
    var r = this.scrollEl.getBoundingClientRect();
    var total = Math.max(1, r.height - window.innerHeight);
    this.target = clamp(-r.top / total, 0, 1);
  };
  FlyThrough.prototype.renderFrame = function (t) {
    var p = smooth(this.progress);
    var pos = this.camCurve.getPointAt(clamp(p, 0, 1));
    var tgt = this.tgtCurve.getPointAt(clamp(p, 0, 1));
    if (isMobile()) pos.z += 4;
    this.camera.position.copy(pos);
    this.camera.lookAt(tgt);
    var self = this;
    this.animators.forEach(function (fn) { try { fn(t, self.progress); } catch (e) {} });
    this.renderer.render(this.scene, this.camera);
    if (this.bar) this.bar.style.width = (this.progress * 100).toFixed(1) + "%";
  };
  FlyThrough.prototype.applyCaptions = function () {
    var n = this.caps.length;
    if (!n) return;
    var idx;
    if (this.ringZ && this.camera) {
      var passed = 0;
      for (var k = 0; k < this.ringZ.length; k++) { if (this.camera.position.z < this.ringZ[k]) passed++; }
      idx = Math.min(n - 1, passed);
    } else {
      idx = Math.min(n - 1, Math.floor(this.progress * n + this.captionOffset));
    }
    if (this.progress > 0.97) idx = n - 1;
    for (var i = 0; i < n; i++) {
      var on = i === idx;
      this.caps[i].classList.toggle("active", on);
      if (this.dots[i]) this.dots[i].classList.toggle("active", on);
    }
    try { this.onProgress(this.progress, idx); } catch (e) {}
  };

  /* ---- Page inits ---- */
  function initHome() {
    whenThree(function () {
      var can = makeCan(currentFlavour), core = makeCore(), portal = makePortalRing(1.5, VIO);
      can.position.set(-5.2, 0.4, 0); core.position.set(0, 0.2, -2); portal.position.set(5.2, 0.4, -4);
      var fly = new FlyThrough({
        scrollId: "home-fly-scroll", canvasId: "home-fly-canvas", fallbackId: "home-fly-fallback", barId: "home-fly-bar",
        camPts: [[0, 0.6, 13], [-4.6, 0.6, 4.2], [0, 0.5, 3.4], [5.2, 0.5, 0.5], [5.2, 0.4, -1.5]],
        tgtPts: [[0, 0.3, 0], [-5.2, 0.4, 0], [0, 0.2, -2], [5.2, 0.4, -4], [5.2, 0.4, -6]],
        build: function (scene) {
          scene.add(can); scene.add(core); scene.add(portal);
          return [function (t, p) {
            can.rotation.y = t * 0.0004 + p * Math.PI * 2;
            can.rotation.z = Math.sin(t * 0.0006) * 0.08;
            core.rotation.y = t * 0.0005; core.rotation.x = Math.sin(t * 0.0003) * 0.2;
            portal.rotation.z = t * 0.0003;
            portal.userData.cubes.forEach(function (c, j) {
              var a = t * 0.0006 + j * (Math.PI * 2 / 5);
              c.position.set(Math.cos(a) * 2.1, Math.sin(a) * 1.3, 0.3);
            });
          }];
        }
      });
      fly.start();
      window.__ferleyCan = can;
    });
  }

  /* ---- Portal emblems (Domains fly-through) ---- */
  var PORTAL_EMBLEMS = [
    { kind: "portal", label: "The Portal — Ferley Surten", colour: "#8b5cf6" },
    { kind: "nft", label: "ferleysurten.nft", colour: "#22d3ee" },
    { kind: "dao", label: "ferleysurten.dao", colour: "#f472b6" },
    { kind: "swl", label: "Shift Work Labs", colour: "#a3e635" },
    { kind: "fc", label: "Fridge Cigs UK", colour: "#f97316" },
    { kind: "ai", label: "AI Automation", colour: "#22d3ee" },
    { kind: "aurum", label: "Aurum — CryoCanopy", colour: "#facc15" }
  ];
  function emblemTexture(kind) {
    var c = document.createElement("canvas"); c.width = 256; c.height = 256;
    var x = c.getContext("2d");
    x.clearRect(0, 0, 256, 256);
    x.textAlign = "center"; x.textBaseline = "middle";
    function ring(colour, lw) {
      x.strokeStyle = colour; x.lineWidth = lw || 10;
      x.beginPath(); x.arc(128, 128, 104, 0, Math.PI * 2); x.stroke();
    }
    function word(txt, size, colour, y) {
      x.fillStyle = colour || "#ffffff"; x.font = "bold " + size + "px Orbitron, sans-serif";
      x.fillText(txt, 128, y || 128);
    }
    if (kind === "portal") { ring("#8b5cf6"); word("FS", 92, "#e8ecff"); }
    else if (kind === "nft") {
      // chain-link symbol: two interlocked links, cyan
      ring("#22d3ee", 8);
      x.strokeStyle = "#22d3ee"; x.lineWidth = 20; x.lineCap = "round";
      x.save(); x.translate(102, 118); x.rotate(-Math.PI / 4); x.beginPath(); x.ellipse(0, 0, 52, 32, 0, 0, Math.PI * 2); x.stroke(); x.restore();
      x.save(); x.translate(154, 138); x.rotate(-Math.PI / 4); x.beginPath(); x.ellipse(0, 0, 52, 32, 0, 0, Math.PI * 2); x.stroke(); x.restore();
      x.fillStyle = "#05060f";
      x.beginPath(); x.arc(128, 128, 16, 0, Math.PI * 2); x.fill();
      word(".nft", 34, "#e8ecff", 208);
    }
    else if (kind === "dao") {
      x.strokeStyle = "#f472b6"; x.lineWidth = 10; x.fillStyle = "rgba(244,114,182,.15)";
      x.beginPath(); x.moveTo(128, 34); x.lineTo(212, 66); x.lineTo(212, 140); x.quadraticCurveTo(212, 200, 128, 228); x.quadraticCurveTo(44, 200, 44, 140); x.lineTo(44, 66); x.closePath(); x.fill(); x.stroke();
      word("DAO", 52, "#ffffff", 132);
    }
    else if (kind === "swl") {
      ring("#a3e635");
      word("SWL", 46, "#e8ecff");
    }
    else if (kind === "fc") {
      var g = x.createLinearGradient(30, 30, 226, 226);
      g.addColorStop(0, "#f97316"); g.addColorStop(1, "#22d3ee");
      x.strokeStyle = g; x.lineWidth = 12;
      x.beginPath(); x.arc(128, 128, 104, 0, Math.PI * 2); x.stroke();
      x.strokeStyle = "#22d3ee"; x.lineWidth = 26; x.lineCap = "round"; x.lineJoin = "round";
      x.beginPath(); x.moveTo(96, 186); x.lineTo(96, 84); x.lineTo(158, 84); x.moveTo(96, 136); x.lineTo(146, 136); x.stroke();
      x.strokeStyle = "#f97316";
      x.beginPath(); x.arc(158, 152, 40, Math.PI * 0.35, Math.PI * 1.65); x.stroke();
    }
    else if (kind === "ai") {
      ring("#22d3ee");
      x.fillStyle = "#22d3ee";
      [[128, 78], [88, 158], [168, 158]].forEach(function (pt) { x.beginPath(); x.arc(pt[0], pt[1], 16, 0, Math.PI * 2); x.fill(); });
      x.strokeStyle = "#8b5cf6"; x.lineWidth = 8;
      x.beginPath(); x.moveTo(128, 78); x.lineTo(88, 158); x.lineTo(168, 158); x.closePath(); x.stroke();
      word("AI", 34, "#04121a", 138);
    }
    else { /* aurum */
      ring("#facc15");
      x.fillStyle = "#facc15";
      x.beginPath(); x.ellipse(108, 82, 12, 34, -0.25, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.ellipse(148, 82, 12, 34, 0.25, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.arc(128, 148, 42, 0, Math.PI * 2); x.fill();
      word("A", 40, "#04121a", 150);
    }
    return c;
  }
  function initDomains() {
    whenThree(function () {
      var colours = [VIO, CYAN, MAG, LIME, 0xf97316, CYAN, 0xfacc15];
      var rings = [], emblems = [];
      var fly = new FlyThrough({
        scrollId: "portal-fly-scroll", canvasId: "portal-fly-canvas", fallbackId: "portal-fly-fallback", barId: "portal-fly-bar", smooth: 0.06, captionOffset: 0.5, ringZ: [0, -13, -26, -39, -52, -65, -78],
        camPts: [[0, 0, 9], [0.4, 0.2, 0], [0, 0, -13], [-0.4, -0.2, -26], [0, 0, -39], [0, 0, -52], [0, 0, -65], [0, 0, -78]],
        tgtPts: [[0, 0, 0], [0, 0, -13], [0, 0, -26], [0, 0, -39], [0, 0, -52], [0, 0, -65], [0, 0, -74], [0, 0, -84]],
        build: function (scene) {
          for (var i = 0; i < 7; i++) {
            var r = makePortalRing(2.2, colours[i], false);
            r.position.set(0, 0, -i * 13);
            scene.add(r); rings.push(r);
            var em = PORTAL_EMBLEMS[i] || PORTAL_EMBLEMS[0];
            var tex = new THREE.CanvasTexture(emblemTexture(em.kind));
            tex.anisotropy = 4;
            var disc = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4),
              new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
            disc.position.set(0, 0, -i * 13);
            disc.userData.label = em.label;
            scene.add(disc); emblems.push(disc);
          }
          var glow = new THREE.Mesh(new THREE.CircleGeometry(3.2, 48),
            new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.35 }));
          glow.position.set(0, 0, -84); scene.add(glow);
          makeStars(scene, 120, 26, -22);
          return [function (t) {
            rings.forEach(function (r, i) { r.rotation.z = t * 0.0002 * (i + 1); });
            emblems.forEach(function (d, i) {
              if (fly.camera) d.lookAt(fly.camera.position);
              var s = 1 + Math.sin(t * 0.001 + i) * 0.06;
              d.scale.setScalar(s);
            });
            glow.material.opacity = 0.28 + Math.sin(t * 0.001) * 0.1;
          }];
        }
      });
      fly.start();
    });
  }
  function initCan() {
    whenThree(function () {
      var can = makeCan(currentFlavour);
      can.position.set(0, 0, 0);
      var spinBoost = { v: 0 };
      var fly = new FlyThrough({
        scrollId: "can-fly-scroll", canvasId: "can-fly-canvas", fallbackId: "can-fly-fallback", barId: "can-fly-bar",
        camPts: [[0, 0.8, 9], [0, 0.4, 5.2], [0.6, 0.2, 3.4], [0, 0, 3.0]],
        tgtPts: [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]],
        build: function (scene) {
          scene.add(can);
          var ground = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.04, 12, 64),
            new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.5 }));
          ground.rotation.x = Math.PI / 2; ground.position.y = -1.6; scene.add(ground);
          return [function (t, p) {
            spinBoost.v *= 0.96;
            can.rotation.y = t * 0.0005 + p * Math.PI * 4 + spinBoost.v;
            can.rotation.z = Math.sin(p * Math.PI) * 0.22;
            can.position.y = Math.sin(t * 0.0008) * 0.12;
            ground.rotation.z = t * 0.0002;
          }];
        }
      });
      fly.start();
      window.__ferleyCan = can;
      // Flavour chips re-skin the fly-through can, with a spin.
      Array.prototype.forEach.call(document.querySelectorAll(".chip"), function (ch) {
        ch.addEventListener("click", function () {
          var name = ch.getAttribute("data-flavour") || currentFlavour;
          currentFlavour = name;
          if (can.userData.setFlavour) can.userData.setFlavour(name);
          spinBoost.v += Math.PI * 2;
        });
      });
    });
  }

  /* ---- 3D FC logo (Fridge Cigs) ---- */
  function fcLogoTexture() {
    var c = document.createElement("canvas"); c.width = 1024; c.height = 1024;
    var x = c.getContext("2d");
    // black rounded-square face
    x.fillStyle = "#05060f"; x.fillRect(0, 0, 1024, 1024);
    function rr(ctx, px, py, w, h, r) { ctx.beginPath(); ctx.moveTo(px + r, py); ctx.arcTo(px + w, py, px + w, py + h, r); ctx.arcTo(px + w, py + h, px, py + h, r); ctx.arcTo(px, py + h, px, py, r); ctx.arcTo(px, py, px + w, py, r); ctx.closePath(); }
    // gradient border ring
    var g = x.createLinearGradient(60, 60, 964, 964);
    g.addColorStop(0, "#f97316"); g.addColorStop(0.5, "#facc15"); g.addColorStop(1, "#22d3ee");
    x.fillStyle = g; rr(x, 60, 60, 904, 904, 180); x.fill();
    x.fillStyle = "#05060f"; rr(x, 92, 92, 840, 840, 150); x.fill();
    // cyan F
    x.strokeStyle = "#22d3ee"; x.lineCap = "round"; x.lineJoin = "round"; x.lineWidth = 62;
    x.beginPath(); x.moveTo(330, 700); x.lineTo(330, 330); x.lineTo(620, 330); x.moveTo(330, 520); x.lineTo(570, 520); x.stroke();
    // orange C overlapping the F
    x.strokeStyle = "#f97316"; x.lineWidth = 62;
    x.beginPath(); x.arc(560, 560, 150, Math.PI * 0.35, Math.PI * 1.65); x.stroke();
    // two small orange slashes above the C
    x.lineWidth = 34;
    x.beginPath(); x.moveTo(640, 300); x.lineTo(690, 220); x.moveTo(720, 300); x.lineTo(770, 220); x.stroke();
    return c;
  }
  function glowTexture(colour) {
    var c = document.createElement("canvas"); c.width = 256; c.height = 256;
    var x = c.getContext("2d");
    var g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, colour); g.addColorStop(0.4, colour.replace(")", ",0.45)").replace("rgb", "rgba")); g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    return c;
  }
  function makeFCLogo() {
    var group = new THREE.Group();
    var tex = new THREE.CanvasTexture(fcLogoTexture());
    tex.anisotropy = 4;
    var face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3, metalness: 0.4, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35 });
    var edge = new THREE.MeshStandardMaterial({ color: 0x0a0d20, roughness: 0.4, metalness: 0.6 });
    var box = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 0.35), [edge, edge, edge, edge, face, face]);
    group.add(box);
    var glowMat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(glowTexture("rgb(34,211,238)")), transparent: true, opacity: 0.55, depthWrite: false });
    var glow = new THREE.Sprite(glowMat); glow.scale.set(6.5, 6.5, 1); glow.position.z = -0.8; group.add(glow);
    var ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.045, 12, 80),
      new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.85 }));
    group.add(ring1);
    var ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.03, 12, 80),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.7 }));
    ring2.rotation.x = Math.PI / 2.4; group.add(ring2);
    group.userData.box = box; group.userData.glow = glow; group.userData.glowMat = glowMat;
    group.userData.ring1 = ring1; group.userData.ring2 = ring2;
    group.userData.setFlavour = function (name) {
      var f = FLAVOURS[name] || FLAVOURS["Viking Berry"];
      var col = new THREE.Color(f.c);
      ring1.material.color.set(f.c2); ring2.material.color.set(f.c);
      glowMat.map = new THREE.CanvasTexture(glowTexture("rgb(" + Math.round(col.r * 255) + "," + Math.round(col.g * 255) + "," + Math.round(col.b * 255) + ")"));
      glowMat.needsUpdate = true;
    };
    return group;
  }
  function initFCLogo() {
    whenThree(function () {
      var logo = makeFCLogo();
      logo.position.set(0, 0, 0);
      var spinBoost = { v: 0 };
      var tilt = { x: 0, y: 0 };
      window.addEventListener("pointermove", function (ev) {
        tilt.x = (ev.clientY / window.innerHeight - 0.5) * 0.5;
        tilt.y = (ev.clientX / window.innerWidth - 0.5) * 0.6;
      }, { passive: true });
      var fly = new FlyThrough({
        scrollId: "fc-logo-scroll", canvasId: "fc-logo-canvas", fallbackId: "fc-logo-fallback", barId: "fc-logo-bar",
        camPts: [[0, 0.8, 9], [0, 0.4, 5.2], [0.6, 0.2, 3.4], [0, 0, 3.0]],
        tgtPts: [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]],
        build: function (scene) {
          scene.add(logo);
          var pt = new THREE.PointLight(CYAN, 1.2, 30); pt.position.set(3, 4, 5); scene.add(pt);
          var pt2 = new THREE.PointLight(0xf97316, 1.0, 30); pt2.position.set(-4, -2, 4); scene.add(pt2);
          return [function (t, p) {
            spinBoost.v *= 0.96;
            logo.rotation.y = t * 0.00045 + p * Math.PI * 4 + spinBoost.v + tilt.y;
            logo.rotation.x = Math.sin(t * 0.0006) * 0.1 + tilt.x;
            logo.position.y = Math.sin(t * 0.0008) * 0.14;
            logo.userData.ring1.rotation.z = t * 0.0004;
            logo.userData.ring1.rotation.x = Math.PI / 2 + Math.sin(t * 0.0005) * 0.3;
            logo.userData.ring2.rotation.z = -t * 0.0003;
            logo.userData.glowMat.opacity = 0.45 + Math.sin(t * 0.0012) * 0.15;
          }];
        }
      });
      fly.start();
      window.__ferleyFC = logo;
      Array.prototype.forEach.call(document.querySelectorAll(".chip"), function (ch) {
        ch.addEventListener("click", function () {
          var name = ch.getAttribute("data-flavour") || currentFlavour;
          currentFlavour = name;
          if (logo.userData.setFlavour) logo.userData.setFlavour(name);
          spinBoost.v += Math.PI * 2;
        });
      });
    });
  }
  function initCore() {
    whenThree(function () {
      var core = makeCore();
      core.position.set(0, 0, 0);
      var stepEls = Array.prototype.slice.call(document.querySelectorAll(".step"));
      var fly = new FlyThrough({
        scrollId: "core-fly-scroll", canvasId: "core-fly-canvas", fallbackId: "core-fly-fallback", barId: "core-fly-bar",
        camPts: [[0, 0.6, 10], [0, 0.4, 5.5], [1.2, 0.3, 3.6], [0, 0.2, 3.0]],
        tgtPts: [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]],
        build: function (scene) {
          scene.add(core);
          return [function (t, p) {
            core.rotation.y = t * 0.0005 + p * Math.PI * 2;
            core.rotation.x = Math.sin(t * 0.0003) * 0.25;
            var s = 1 + p * 0.35;
            core.userData.nodes.forEach(function (n, i) {
              var k = clamp((p * 4 - i / 9 * 2), 0, 1);
              n.scale.setScalar(0.6 + k * 0.9);
              void s;
            });
          }];
        },
        onProgress: function (p) {
          var lit = p < 0.25 ? 0 : p < 0.5 ? 1 : p < 0.75 ? 2 : 3;
          stepEls.forEach(function (el, i) { el.classList.toggle("lit", i <= lit); });
        }
      });
      fly.start();
    });
  }
  function initEvoThumbs() {
    whenThree(function () {
      var thumbs = Array.prototype.slice.call(document.querySelectorAll(".evo-thumb"));
      if (!thumbs.length) return;
      thumbs.forEach(function (cv) {
        var kind = cv.getAttribute("data-thumb");
        var renderer;
        try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); }
        catch (e) { cv.style.display = "none"; return; }
        var scene = new THREE.Scene();
        var cam = new THREE.PerspectiveCamera(55, 1, 0.1, 50);
        cam.position.set(0, 0.6, 6); cam.lookAt(0, 0, 0);
        scene.add(new THREE.AmbientLight(0xffffff, 0.8));
        var pt = new THREE.PointLight(CYAN, 1, 30); pt.position.set(3, 4, 4); scene.add(pt);
        makeStars(scene, 60, 14, 0);
        var objs = [];
        if (kind === "v1") {
          var c1 = makeCan("Viking Berry"); c1.scale.setScalar(0.85); scene.add(c1); objs.push(c1);
        } else if (kind === "v2") {
          var c2 = makeCan("Mango Loco"); scene.add(c2); objs.push(c2);
        } else {
          var c3 = makeCan("Ultra Vice Guava"); c3.position.set(-1.9, 0, 0); c3.scale.setScalar(0.7); scene.add(c3);
          var co = makeCore(); co.position.set(0, 0, -0.5); co.scale.setScalar(0.7); scene.add(co);
          var po = makePortalRing(0.9, VIO); po.position.set(1.9, 0, 0); scene.add(po);
          objs.push(c3, co, po);
        }
        var visible = true;
        if ("IntersectionObserver" in window) {
          new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }, { threshold: 0.05 }).observe(cv);
        }
        function size() {
          var w = cv.clientWidth || 300, h = cv.clientHeight || 180;
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
          renderer.setSize(w, h, false);
          cam.aspect = w / Math.max(1, h); cam.updateProjectionMatrix();
        }
        size(); window.addEventListener("resize", size);
        if (reduced) { renderer.render(scene, cam); return; }
        (function loop(t) {
          requestAnimationFrame(loop);
          if (!visible) return;
          objs.forEach(function (o, i) { o.rotation.y = (t || 0) * 0.0004 + i; });
          renderer.render(scene, cam);
        })(0);
      });
    });
  }

  window.FerleyFly = {
    initHome: initHome, initDomains: initDomains, initCan: initCan, initFCLogo: initFCLogo, initCore: initCore,
    initEvoThumbs: initEvoThumbs,
    setFlavour: function (name) { currentFlavour = name; if (window.__ferleyCan && window.__ferleyCan.userData.setFlavour) window.__ferleyCan.userData.setFlavour(name); }
  };
})();
