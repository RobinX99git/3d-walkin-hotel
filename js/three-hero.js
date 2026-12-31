/* Linden Court Budapest — realistic dusk 3D hero.
   A 19th-century Budapest apartment house in Three.js: procedural
   aged-plaster / rusticated-stone / clay-tile / wet-cobble textures
   (canvas-generated, grain + streaks + bump), recessed lit windows
   with varied curtains, cornices, quoins, pilasters, balconies,
   mansard roof with dormers, arched entrance with lanterns,
   neighbouring facades in fog, dusk sky, stars, soft shadows,
   ACES tone mapping, antialiasing. Scroll/mouse camera move.
   Restart-safe: scrolling back to the hero always revives the
   canvas. Falls back to the Budapest photo if WebGL unavailable. */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

(function () {
  "use strict";
  var container = document.getElementById("hero3d");
  var stage = document.getElementById("hero3dStage");
  var section = document.getElementById("heroStop");
  if (!container || !stage || !section) return;
  function fallBack() {
    container.classList.remove("is-live");
    container.classList.add("is-fallback");
  }
  var renderer;
  try {
    if (!window.WebGLRenderingContext) throw new Error("WebGL unavailable");
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    if (!renderer.getContext()) throw new Error("WebGL context unavailable");
  } catch (err) { fallBack(); return; }
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute("aria-hidden", "true");
  renderer.domElement.addEventListener("webglcontextlost", function (e) {
    e.preventDefault(); stop(); fallBack();
  });
  stage.appendChild(renderer.domElement);
  var scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x1a2733, 26, 58);
  var camera = new THREE.PerspectiveCamera(38, 1, 0.1, 140);
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

  function canvasTex(w, h, draw, rx, ry) {
    var c = document.createElement("canvas"); c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx || 1, ry || 1); t.anisotropy = 8;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  function grain(ctx, w, h, n, alpha) {
    for (var i = 0; i < n; i++) {
      var v = Math.floor(rnd() * 255);
      ctx.fillStyle = "rgba(" + v + "," + v + "," + v + "," + (alpha * rnd()) + ")";
      ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
    }
  }
  var plasterTex = canvasTex(1024, 1024, function (ctx, w, h) {
    var g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#e6d9bd"); g.addColorStop(0.6, "#dccdaa"); g.addColorStop(1, "#cbb98f");
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (var i = 0; i < 90; i++) {
      ctx.fillStyle = "rgba(" + (150 + rnd() * 60) + "," + (130 + rnd() * 45) + "," + (90 + rnd() * 35) + "," + (0.05 + rnd() * 0.09) + ")";
      ctx.beginPath(); ctx.ellipse(rnd() * w, rnd() * h, 40 + rnd() * 180, 25 + rnd() * 90, rnd() * 3, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = "rgba(105,90,64,.28)"; ctx.lineWidth = 2;
    for (var y = 0; y <= h; y += 128) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    for (var r = 0; r < 8; r++) for (var x = (r % 2) * 128; x <= w; x += 256) {
      ctx.beginPath(); ctx.moveTo(x, r * 128); ctx.lineTo(x, r * 128 + 128); ctx.stroke();
    }
    for (var s = 0; s < 46; s++) {
      var sx = rnd() * w, sy = rnd() * h * 0.7, len = 60 + rnd() * 260;
      var sg = ctx.createLinearGradient(0, sy, 0, sy + len);
      sg.addColorStop(0, "rgba(80,70,52,.20)"); sg.addColorStop(1, "rgba(80,70,52,0)");
      ctx.fillStyle = sg; ctx.fillRect(sx, sy, 3 + rnd() * 9, len);
    }
    grain(ctx, w, h, 26000, 0.16);
  }, 2, 2);
  var bumpTex = canvasTex(512, 512, function (ctx, w, h) {
    ctx.fillStyle = "#808080"; ctx.fillRect(0, 0, w, h); grain(ctx, w, h, 30000, 0.5);
  }, 2, 2);
  bumpTex.colorSpace = THREE.NoColorSpace;
  var stoneTex = canvasTex(1024, 512, function (ctx, w, h) {
    ctx.fillStyle = "#8d7c5e"; ctx.fillRect(0, 0, w, h);
    for (var r = 0; r < 4; r++) for (var cix = 0; cix < 6; cix++) {
      var x = cix * (w / 6) + (r % 2) * 40 - 40, y = r * (h / 4);
      ctx.fillStyle = "rgb(" + (128 + rnd() * 34) + "," + (110 + rnd() * 26) + "," + (82 + rnd() * 20) + ")";
      ctx.fillRect(x + 4, y + 4, w / 6 - 8, h / 4 - 8);
      ctx.fillStyle = "rgba(255,240,210,.13)"; ctx.fillRect(x + 4, y + 4, w / 6 - 8, 7);
      ctx.fillStyle = "rgba(40,32,20,.30)"; ctx.fillRect(x + 4, y + h / 4 - 12, w / 6 - 8, 8);
    }
    grain(ctx, w, h, 22000, 0.22);
  }, 2, 1);
  var roofTex = canvasTex(1024, 1024, function (ctx, w, h) {
    ctx.fillStyle = "#4c3428"; ctx.fillRect(0, 0, w, h);
    var tw = 64, th = 84;
    for (var r = 0; r < h / th + 1; r++) for (var cix = -1; cix < w / tw + 1; cix++) {
      var x = cix * tw + (r % 2) * tw / 2, y = r * th, red = 96 + rnd() * 52;
      var g = ctx.createLinearGradient(x, y, x + tw, y);
      g.addColorStop(0, "rgb(" + (red * 0.55) + "," + (red * 0.34) + "," + (red * 0.26) + ")");
      g.addColorStop(0.5, "rgb(" + red + "," + (red * 0.52) + "," + (red * 0.38) + ")");
      g.addColorStop(1, "rgb(" + (red * 0.5) + "," + (red * 0.3) + "," + (red * 0.24) + ")");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.roundRect(x + 2, y, tw - 4, th + 14, 14); ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(x, y + th - 3, tw, 5);
    }
    grain(ctx, w, h, 16000, 0.18);
  }, 5, 3);
  var cobbleTex = canvasTex(1024, 1024, function (ctx, w, h) {
    ctx.fillStyle = "#23272b"; ctx.fillRect(0, 0, w, h);
    var s = 92;
    for (var r = 0; r < h / s + 1; r++) for (var cix = -1; cix < w / s + 1; cix++) {
      var x = cix * s + (r % 2) * s / 2, y = r * s, v = 52 + rnd() * 34;
      var g = ctx.createRadialGradient(x + s / 2, y + s / 2, 6, x + s / 2, y + s / 2, s / 1.5);
      g.addColorStop(0, "rgb(" + (v + 26) + "," + (v + 28) + "," + (v + 30) + ")");
      g.addColorStop(1, "rgb(" + (v * 0.55) + "," + (v * 0.58) + "," + (v * 0.62) + ")");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.roundRect(x + 5, y + 5, s - 10, s - 10, 20); ctx.fill();
    }
    grain(ctx, w, h, 20000, 0.2);
  }, 14, 14);
  function windowTex(variant) {
    return canvasTex(256, 384, function (ctx, w, h) {
      if (variant === 3) {
        var dg = ctx.createLinearGradient(0, 0, w, h);
        dg.addColorStop(0, "#2c3e4c"); dg.addColorStop(0.5, "#16222c"); dg.addColorStop(1, "#24333f");
        ctx.fillStyle = dg; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "rgba(190,215,235,.16)";
        ctx.beginPath(); ctx.moveTo(30, h); ctx.lineTo(150, 0); ctx.lineTo(210, 0); ctx.lineTo(90, h); ctx.fill();
        return;
      }
      var warm = ["#ffca7a", "#ffb45e", "#ffd9a0"][variant];
      var g = ctx.createRadialGradient(w / 2, h * 0.42, 20, w / 2, h / 2, h * 0.85);
      g.addColorStop(0, "#fff3d6"); g.addColorStop(0.45, warm); g.addColorStop(1, "#9a5a24");
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "rgba(90,50,20,.35)"; ctx.fillRect(w * 0.36, h * 0.16, w * 0.28, h * 0.2);
      ctx.fillStyle = "rgba(255,240,210,.25)"; ctx.fillRect(w * 0.39, h * 0.19, w * 0.22, h * 0.14);
      if (variant === 0) {
        [0, w * 0.72].forEach(function (x) {
          for (var i = 0; i < 7; i++) {
            ctx.fillStyle = "rgba(255,248,232," + (0.34 + (i % 2) * 0.22) + ")";
            ctx.fillRect(x + i * w * 0.04, 0, w * 0.035, h);
          }
        });
      } else if (variant === 1) {
        ctx.fillStyle = "rgba(70,38,14,.85)";
        ctx.beginPath(); ctx.moveTo(w * 0.62, h * 0.52); ctx.lineTo(w * 0.82, h * 0.52);
        ctx.lineTo(w * 0.77, h * 0.36); ctx.lineTo(w * 0.67, h * 0.36); ctx.fill();
        ctx.fillRect(w * 0.71, h * 0.52, 5, h * 0.34);
        ctx.fillStyle = "rgba(255,246,220,.9)"; ctx.fillRect(w * 0.06, 0, w * 0.16, h);
      } else {
        ctx.fillStyle = "rgba(240,230,205,.92)"; ctx.fillRect(0, 0, w, h * 0.3);
        ctx.fillStyle = "rgba(60,44,24,.5)"; ctx.fillRect(0, h * 0.3, w, 5);
        ctx.strokeStyle = "rgba(38,58,34,.9)"; ctx.lineWidth = 5;
        for (var i = 0; i < 9; i++) {
          ctx.beginPath(); ctx.moveTo(w * 0.24, h);
          ctx.quadraticCurveTo(w * (0.05 + i * 0.05), h * 0.72, w * (0.02 + i * 0.07), h * (0.5 + rnd() * 0.16)); ctx.stroke();
        }
      }
      grain(ctx, w, h, 2600, 0.08);
    });
  }
  var winTex = [windowTex(0), windowTex(1), windowTex(2), windowTex(3)];
  var doorTex = canvasTex(512, 768, function (ctx, w, h) {
    ctx.fillStyle = "#3a2a1c"; ctx.fillRect(0, 0, w, h);
    for (var p = 0; p < 2; p++) for (var r = 0; r < 3; r++) {
      var x = 34 + p * (w / 2), y = 40 + r * (h / 3.15);
      ctx.fillStyle = "#4a3624"; ctx.fillRect(x, y, w / 2 - 62, h / 3.6);
      ctx.strokeStyle = "rgba(214,178,120,.4)"; ctx.lineWidth = 4;
      ctx.strokeRect(x + 12, y + 12, w / 2 - 86, h / 3.6 - 24);
    }
    ctx.fillStyle = "rgba(255,205,130,.85)"; ctx.fillRect(w / 2 - 7, 0, 14, h);
    grain(ctx, w, h, 9000, 0.14);
  });

  var matPlaster = new THREE.MeshStandardMaterial({ map: plasterTex, bumpMap: bumpTex, bumpScale: 0.6, roughness: 0.92 });
  var matPlasterSide = matPlaster.clone(); matPlasterSide.color = new THREE.Color(0xcfc2a6);
  var matStone = new THREE.MeshStandardMaterial({ map: stoneTex, bumpMap: bumpTex, bumpScale: 0.9, roughness: 0.95 });
  var matRoof = new THREE.MeshStandardMaterial({ map: roofTex, bumpMap: bumpTex, bumpScale: 0.8, roughness: 0.9 });
  var matTrim = new THREE.MeshStandardMaterial({ color: 0xe9dfc8, roughness: 0.85 });
  var matTrimDim = new THREE.MeshStandardMaterial({ color: 0xcbbd9c, roughness: 0.9 });
  var matIron = new THREE.MeshStandardMaterial({ color: 0x1e2422, roughness: 0.55, metalness: 0.75 });
  var matDark = new THREE.MeshStandardMaterial({ color: 0x14181a, roughness: 0.9 });

  var sky = new THREE.Mesh(new THREE.SphereGeometry(70, 32, 18), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: {},
    vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "varying vec3 vP; void main(){ float h = normalize(vP).y;" +
      " vec3 top = vec3(0.05,0.10,0.18); vec3 mid = vec3(0.16,0.24,0.34); vec3 hor = vec3(0.85,0.52,0.30);" +
      " vec3 c = h > 0.22 ? mix(mid, top, smoothstep(0.22,0.75,h)) : mix(hor, mid, smoothstep(-0.06,0.22,h));" +
      " gl_FragColor = vec4(c,1.0); }"
  }));
  scene.add(sky);
  var starGeo = new THREE.BufferGeometry(), starPos = [];
  for (var i = 0; i < 420; i++) {
    var a = rnd() * Math.PI * 2, e = 0.25 + rnd() * 1.2, r = 62;
    starPos.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r - 14);
  }
  starGeo.setAttribute("position", new THREE.Float32BufferAttribute(starPos, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({
    color: 0xdfe9f5, size: 0.14, transparent: true, opacity: 0.75, fog: false, toneMapped: false
  })));

  scene.add(new THREE.HemisphereLight(0x8fa8c4, 0x2a2f28, 0.75));
  var moonLight = new THREE.DirectionalLight(0xbdd2ea, 1.15);
  moonLight.position.set(-14, 18, 10); moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(2048, 2048);
  moonLight.shadow.camera.left = -16; moonLight.shadow.camera.right = 16;
  moonLight.shadow.camera.top = 18; moonLight.shadow.camera.bottom = -4;
  moonLight.shadow.camera.far = 55; moonLight.shadow.bias = -0.0004; moonLight.shadow.radius = 4;
  scene.add(moonLight);
  var duskGlow = new THREE.DirectionalLight(0xff9a52, 0.85);
  duskGlow.position.set(16, 5, -12); scene.add(duskGlow);

  var world = new THREE.Group(); scene.add(world);
  function box(parent, w, h, d, x, y, z, mat, cast) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = cast !== false; m.receiveShadow = true;
    parent.add(m); return m;
  }

  var house = new THREE.Group(); world.add(house);
  var W = 15, H = 11.4, D = 8.4;
  var main = new THREE.Mesh(new THREE.BoxGeometry(W, H, D),
    [matPlasterSide, matPlasterSide, matTrimDim, matDark, matPlaster, matPlasterSide]);
  main.position.y = H / 2; main.castShadow = true; main.receiveShadow = true; house.add(main);
  box(house, W + 0.24, 2.9, D + 0.24, 0, 1.45, 0, matStone);
  box(house, W + 0.5, 0.5, D + 0.5, 0, 0.25, 0, matStone);
  [2.95, 5.75, 8.55].forEach(function (y) {
    box(house, W + 0.34, 0.2, D + 0.34, 0, y, 0, matTrim, false);
    box(house, W + 0.2, 0.12, D + 0.2, 0, y - 0.18, 0, matTrimDim, false);
  });
  box(house, W + 0.7, 0.34, D + 0.7, 0, H + 0.1, 0, matTrim);
  box(house, W + 0.45, 0.22, D + 0.45, 0, H - 0.22, 0, matTrimDim, false);
  [-W / 2 + 0.3, W / 2 - 0.3].forEach(function (x) {
    for (var q = 0; q < 7; q++) box(house, 0.62, 0.62, 0.16, x, 3.6 + q * 1.12, D / 2 + 0.05, q % 2 ? matTrim : matTrimDim, false);
  });
  for (var px = -5; px <= 5; px += 2.5) {
    if (Math.abs(px) < 0.1) continue;
    box(house, 0.34, H - 3.1, 0.14, px, 2.95 + (H - 3.1) / 2, D / 2 + 0.04, matTrimDim, false);
  }
  function mansard(w, d, y0, h1, h2, inset) {
    var g = new THREE.Group();
    function slope(ww, dd, y, hh, ins) {
      var shape = new THREE.Shape();
      shape.moveTo(-ww / 2, 0); shape.lineTo(ww / 2, 0);
      shape.lineTo(ww / 2 - ins, hh); shape.lineTo(-ww / 2 + ins, hh); shape.closePath();
      var geo = new THREE.ExtrudeGeometry(shape, { depth: dd, bevelEnabled: false });
      geo.translate(0, 0, -dd / 2);
      var pos = geo.attributes.position;
      for (var i = 0; i < pos.count; i++) {
        var t = pos.getY(i) / hh;
        pos.setZ(i, pos.getZ(i) * (1 - t * (ins * 2 / dd)));
      }
      geo.computeVertexNormals();
      var m = new THREE.Mesh(geo, matRoof);
      m.position.y = y; m.castShadow = true; m.receiveShadow = true; g.add(m);
    }
    slope(w, d, y0, h1, inset);
    slope(w - inset * 2, d - inset * 2, y0 + h1, h2, (w - inset * 2) / 2 - 0.9);
    box(g, 2.0, 0.18, d - inset * 2 - 1.2, 0, y0 + h1 + h2 + 0.05, 0, matRoof);
    return g;
  }
  house.add(mansard(W + 0.6, D + 0.6, H + 0.24, 1.7, 1.25, 1.15));
  [[-4.6, -1.4], [3.9, 1.2], [5.6, -1.8]].forEach(function (p) {
    box(house, 0.7, 1.5, 0.7, p[0], H + 2.5, p[1], matStone);
    box(house, 0.9, 0.18, 0.9, p[0], H + 3.3, p[1], matTrimDim);
  });

  var frameGeo = new THREE.BoxGeometry(1.14, 1.94, 0.14);
  var paneGeo = new THREE.PlaneGeometry(0.94, 1.74);
  var sillGeo = new THREE.BoxGeometry(1.34, 0.13, 0.3);
  var pedGeo = new THREE.BoxGeometry(1.36, 0.2, 0.24);
  var mullV = new THREE.BoxGeometry(0.055, 1.74, 0.05);
  var mullH = new THREE.BoxGeometry(0.94, 0.055, 0.05);
  function addWindow(parent, x, y, z, rotY, litChance, scale) {
    var g = new THREE.Group();
    g.position.set(x, y, z); g.rotation.y = rotY || 0; g.scale.setScalar(scale || 1);
    var frame = new THREE.Mesh(frameGeo, matTrim); frame.receiveShadow = true; g.add(frame);
    var lit = rnd() < litChance;
    var tex = lit ? winTex[Math.floor(rnd() * 3)] : winTex[3];
    var pane = new THREE.Mesh(paneGeo, new THREE.MeshStandardMaterial({
      map: tex, emissive: 0xffffff, emissiveMap: tex,
      emissiveIntensity: lit ? 0.95 + rnd() * 0.5 : 0.06, roughness: 0.25, metalness: 0.1
    }));
    pane.position.z = 0.085; g.add(pane);
    var mv = new THREE.Mesh(mullV, matIron); mv.position.z = 0.11; g.add(mv);
    [-0.44, 0.3].forEach(function (my) {
      var mh = new THREE.Mesh(mullH, matIron); mh.position.set(0, my, 0.11); g.add(mh);
    });
    var sill = new THREE.Mesh(sillGeo, matTrim); sill.position.set(0, -1.04, 0.1); sill.castShadow = true; g.add(sill);
    var ped = new THREE.Mesh(pedGeo, matTrimDim); ped.position.set(0, 1.08, 0.06); g.add(ped);
    parent.add(g); return g;
  }
  var bays = [-6.25, -3.75, -1.25, 1.25, 3.75, 6.25];
  [4.35, 7.15, 9.95].forEach(function (fy, fi) {
    bays.forEach(function (bx) { addWindow(house, bx, fy, D / 2 + 0.02, 0, fi === 2 ? 0.55 : 0.78); });
    [-2.4, 0.4].forEach(function (bz) {
      addWindow(house, W / 2 + 0.02, fy, bz, Math.PI / 2, 0.5, 0.92);
      addWindow(house, -W / 2 - 0.02, fy, bz, -Math.PI / 2, 0.5, 0.92);
    });
  });
  bays.forEach(function (bx) {
    if (Math.abs(bx) < 1.6) return;
    addWindow(house, bx, 1.62, D / 2 + 0.14, 0, 0.9, 0.92);
  });
  [-5, -2.5, 0, 2.5, 5].forEach(function (dx) {
    var dormer = new THREE.Group();
    dormer.position.set(dx, H + 1.05, D / 2 - 0.28);
    box(dormer, 1.05, 1.35, 0.85, 0, 0, 0, matPlasterSide);
    var cap = new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.62, 4), matRoof);
    cap.rotation.y = Math.PI / 4; cap.scale.z = 0.8; cap.position.y = 0.95; cap.castShadow = true;
    dormer.add(cap);
    addWindow(dormer, 0, -0.02, 0.44, 0, 0.65, 0.62);
    house.add(dormer);
  });
  [-1.25, 1.25].forEach(function (bx) {
    var bal = new THREE.Group(); bal.position.set(bx, 6.02, D / 2);
    box(bal, 1.9, 0.14, 0.78, 0, 0, 0.39, matTrim);
    for (var i = 0; i < 13; i++) {
      var bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.78, 6), matIron);
      bar.position.set(-0.86 + i * 0.143, 0.45, 0.74); bal.add(bar);
    }
    box(bal, 1.9, 0.06, 0.06, 0, 0.86, 0.74, matIron, false);
    [-0.92, 0.92].forEach(function (sx) { box(bal, 0.06, 0.06, 0.78, sx, 0.86, 0.39, matIron, false); });
    box(bal, 1.6, 0.24, 0.3, 0, 0.2, 0.66, matDark, false);
    for (var f = 0; f < 7; f++) {
      var blob = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17 + rnd() * 0.09, 1),
        new THREE.MeshStandardMaterial({ color: 0x24382a, roughness: 1, flatShading: true }));
      blob.position.set(-0.7 + f * 0.23, 0.42 + rnd() * 0.08, 0.66); blob.scale.y = 0.75; bal.add(blob);
    }
    house.add(bal);
  });

  var entry = new THREE.Group(); entry.position.set(0, 0, D / 2 + 0.12); house.add(entry);
  var archShape = new THREE.Shape();
  archShape.moveTo(-1.35, 0); archShape.lineTo(-1.35, 2.2);
  archShape.absarc(0, 2.2, 1.35, Math.PI, 0, true);
  archShape.lineTo(1.35, 0); archShape.closePath();
  var archHole = new THREE.Path();
  archHole.moveTo(-1.02, 0); archHole.lineTo(-1.02, 2.2);
  archHole.absarc(0, 2.2, 1.02, Math.PI, 0, true);
  archHole.lineTo(1.02, 0); archHole.closePath();
  archShape.holes.push(archHole);
  var arch = new THREE.Mesh(new THREE.ExtrudeGeometry(archShape, { depth: 0.42, bevelEnabled: false }), matTrim);
  arch.castShadow = true; arch.receiveShadow = true; entry.add(arch);
  var door = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 3.1),
    new THREE.MeshStandardMaterial({ map: doorTex, emissive: 0xffb45e, emissiveMap: doorTex, emissiveIntensity: 0.28, roughness: 0.7 }));
  door.position.set(0, 1.55, 0.06); entry.add(door);
  var fan = new THREE.Mesh(new THREE.CircleGeometry(0.98, 24, 0, Math.PI),
    new THREE.MeshStandardMaterial({ map: winTex[0], emissive: 0xffffff, emissiveMap: winTex[0], emissiveIntensity: 0.9 }));
  fan.position.set(0, 2.2, 0.1); entry.add(fan);
  box(entry, 3.4, 0.18, 1.1, 0, 0.09, 0.75, matStone);
  box(entry, 2.9, 0.18, 0.8, 0, 0.27, 0.55, matStone);
  var lanternLights = [];
  [-1.85, 1.85].forEach(function (lx) {
    var post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 2.5, 8), matIron);
    post.position.set(lx, 1.25, 1.15); post.castShadow = true; entry.add(post);
    var globe = new THREE.Mesh(new THREE.SphereGeometry(0.21, 18, 14),
      new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffc478, emissiveIntensity: 2.6, roughness: 0.4 }));
    globe.position.set(lx, 2.68, 1.15); entry.add(globe);
    var capTop = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.26, 8), matIron);
    capTop.position.set(lx, 2.98, 1.15); entry.add(capTop);
    var pl = new THREE.PointLight(0xffbe78, 14, 9, 2);
    pl.position.set(lx, 2.68, 1.3); entry.add(pl); lanternLights.push(pl);
    var streak = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 4.6),
      new THREE.MeshBasicMaterial({ color: 0xffb45e, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false }));
    streak.rotation.x = -Math.PI / 2; streak.position.set(lx, 0.03, 3.4); entry.add(streak);
  });
  var doorGlow = new THREE.PointLight(0xffc478, 18, 11, 2);
  doorGlow.position.set(0, 2.4, 2.2); entry.add(doorGlow);

  function neighbour(x, z, w, h, d, tone) {
    var g = new THREE.Group(); g.position.set(x, 0, z);
    var mat = matPlasterSide.clone(); mat.color = new THREE.Color(tone);
    var body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    body.position.y = h / 2; body.receiveShadow = true; g.add(body);
    var roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, 2.1, 4), matRoof);
    roof.rotation.y = Math.PI / 4; roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
    roof.position.y = h + 1.05; g.add(roof);
    for (var fy = 2.2; fy < h - 1; fy += 2.8)
      for (var fx = -w / 2 + 1.4; fx < w / 2 - 0.8; fx += 2.5)
        addWindow(g, fx, fy, d / 2 + 0.02, 0, 0.42, 0.9);
    world.add(g);
  }
  neighbour(-13.5, -3.5, 10, 13.5, 8, 0x9d927c);
  neighbour(14.2, -4.5, 11, 12, 8, 0x8f8672);
  neighbour(-20, -13, 12, 16, 9, 0x7d7666);
  neighbour(21, -14, 13, 15, 9, 0x857d6c);

  var ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 70),
    new THREE.MeshStandardMaterial({ map: cobbleTex, bumpMap: bumpTex, bumpScale: 0.5, roughness: 0.38, metalness: 0.22 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, 8);
  ground.receiveShadow = true; world.add(ground);
  var pavement = box(world, 34, 0.16, 5.2, 0, 0.08, D / 2 + 2.6,
    new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.55, metalness: 0.12 }));
  pavement.castShadow = false;
  [-11, 11.5].forEach(function (lx) {
    var post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 4.6, 8), matIron);
    post.position.set(lx, 2.3, 9.5); post.castShadow = true; world.add(post);
    var globe = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 14),
      new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffc478, emissiveIntensity: 2.4 }));
    globe.position.set(lx, 4.85, 9.5); world.add(globe);
    var pl = new THREE.PointLight(0xffbe78, 16, 13, 2);
    pl.position.set(lx, 4.85, 9.5); world.add(pl);
    var streak = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 6),
      new THREE.MeshBasicMaterial({ color: 0xffb45e, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false }));
    streak.rotation.x = -Math.PI / 2; streak.position.set(lx, 0.03, 13); world.add(streak);
  });
  function tree(x, z, s) {
    var g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s);
    var bark = new THREE.MeshStandardMaterial({ color: 0x2b241c, roughness: 1 });
    function branch(parent, len, rad, depth) {
      var m = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.62, rad, len, 6), bark);
      m.position.y = len / 2; m.castShadow = true; parent.add(m);
      if (depth === 0) return;
      var n = 2 + Math.floor(rnd() * 2);
      for (var i = 0; i < n; i++) {
        var child = new THREE.Group();
        child.position.y = len * (0.72 + rnd() * 0.28);
        child.rotation.set((rnd() - 0.5) * 1.15, rnd() * Math.PI * 2, (rnd() - 0.5) * 1.15);
        parent.add(child);
        branch(child, len * (0.58 + rnd() * 0.16), rad * 0.62, depth - 1);
      }
    }
    branch(g, 2.6, 0.17, 4);
    world.add(g);
  }
  tree(-8.6, 7.6, 1.15); tree(9.2, 7.2, 1.0); tree(-12.5, 5.5, 0.9);

  var dustGeo = new THREE.BufferGeometry(), dustBase = [], dustPos = [];
  for (var di = 0; di < 130; di++) {
    var p = [(rnd() - 0.5) * 26, 0.4 + rnd() * 7, 2 + rnd() * 10];
    dustBase.push(p); dustPos.push(p[0], p[1], p[2]);
  }
  dustGeo.setAttribute("position", new THREE.Float32BufferAttribute(dustPos, 3));
  var dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    color: 0xffd9a0, size: 0.07, transparent: true, opacity: 0.55, toneMapped: false,
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  world.add(dust);

  var framing = { houseX: 3.6, camY: 4.6, camZ: 24.5 };
  function layout() {
    var w = container.clientWidth || 1, h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    if (camera.aspect < 0.75) framing = { houseX: 0, camY: 6.4, camZ: 34 };
    else if (camera.aspect < 1.15) framing = { houseX: 1.4, camY: 5.4, camZ: 29 };
    else framing = { houseX: 3.6, camY: 4.6, camZ: 24.5 };
    world.position.x = framing.houseX;
  }
  var mouseTarget = { x: 0, y: 0 }, mouse = { x: 0, y: 0 }, scrollSmooth = 0;
  if (finePointer && !reduced) {
    section.addEventListener("pointermove", function (e) {
      mouseTarget.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouseTarget.y = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });
    section.addEventListener("pointerleave", function () { mouseTarget.x = 0; mouseTarget.y = 0; });
  }
  function scrollProgress() {
    var rect = section.getBoundingClientRect();
    if (!rect.height) return 0;
    return Math.min(1, Math.max(0, -rect.top / rect.height));
  }
  function renderFrame(elapsed) {
    var idle = reduced ? 0 : Math.sin(elapsed * 0.1) * 0.045;
    world.rotation.y = -0.16 + idle + scrollSmooth * 0.34 + mouse.x * 0.05;
    camera.position.set(
      framing.houseX * 0.42 + mouse.x * 1.1,
      framing.camY + scrollSmooth * 2.6 - mouse.y * 0.7,
      framing.camZ - scrollSmooth * 3.2
    );
    camera.lookAt(framing.houseX * 0.78, 5.6 + scrollSmooth * 0.9, 0);
    if (!reduced) {
      doorGlow.intensity = 18 + Math.sin(elapsed * 6.7) * 1.2;
      lanternLights.forEach(function (pl, i) { pl.intensity = 14 + Math.sin(elapsed * 8.3 + i * 2.1) * 1.4; });
      var pos = dust.geometry.attributes.position;
      for (var i = 0; i < dustBase.length; i++) {
        pos.setY(i, dustBase[i][1] + Math.sin(elapsed * 0.5 + i * 1.7) * 0.35);
        pos.setX(i, dustBase[i][0] + Math.sin(elapsed * 0.22 + i) * 0.5);
      }
      pos.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }
  var rafId = null, lastTime = 0, startTime = performance.now(), inView = true;
  function tick(now) {
    rafId = requestAnimationFrame(tick);
    var dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
    lastTime = now;
    var ease = 1 - Math.exp(-dt * 4.5);
    mouse.x += (mouseTarget.x - mouse.x) * ease;
    mouse.y += (mouseTarget.y - mouse.y) * ease;
    var target = scrollProgress();
    if (target === 0 && scrollSmooth < 0.02) scrollSmooth = 0;
    else scrollSmooth += (target - scrollSmooth) * ease;
    renderFrame((now - startTime) / 1000);
  }
  function start() {
    if (rafId !== null) return;
    lastTime = performance.now();
    if (reduced) { scrollSmooth = scrollProgress(); renderFrame(0); return; }
    rafId = requestAnimationFrame(tick);
  }
  function stop() {
    if (rafId !== null) cancelAnimationFrame(rafId);
    rafId = null;
  }
  function heroVisible() {
    var r = section.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight;
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
      if (inView && !document.hidden) { layout(); start(); }
      else stop();
    }, { threshold: 0, rootMargin: "120px 0px" }).observe(container);
  }
  window.addEventListener("scroll", function () {
    if (heroVisible() && !document.hidden) {
      if (rafId === null) layout();
      start();
    }
  }, { passive: true });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop();
    else if (heroVisible()) start();
  });
  if ("ResizeObserver" in window) {
    new ResizeObserver(function () { layout(); if (rafId === null) renderFrame(0); }).observe(container);
  } else {
    window.addEventListener("resize", function () { layout(); if (rafId === null) renderFrame(0); });
  }
  layout();
  renderFrame(0);
  container.classList.add("is-live");
  start();
})();
