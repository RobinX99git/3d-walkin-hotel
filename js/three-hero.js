/* Linden Court Budapest — real-time Three.js hero.
   A dusk-lit apartment house built from boxes: ivory plaster volumes,
   forest-green hip roofs, brass details and instanced emissive windows.
   Slow idle rotation, scroll-linked turn/rise, mouse parallax.
   Pauses off-screen, caps pixel ratio, and leaves the photograph in
   place if WebGL or the CDN module is unavailable. */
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
  } catch (err) {
    fallBack();
    return;
  }

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute("aria-hidden", "true");
  renderer.domElement.addEventListener("webglcontextlost", function (e) {
    e.preventDefault();
    stop();
    fallBack();
  });
  stage.appendChild(renderer.domElement);

  /* ---------- palette ---------- */
  var IVORY = 0xe9ddc6;
  var IVORY_DIM = 0xd8c8a9;
  var FOREST = 0x2e3d33;
  var FOREST_DEEP = 0x1d2822;
  var BRASS = 0xb08245;
  var STONE = 0x4a4a42;

  var scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x18241e, 20, 42);

  var camera = new THREE.PerspectiveCamera(40, 1, 0.1, 90);

  /* Dusk sky dome: deep forest overhead, a brass glow at the horizon. */
  var sky = new THREE.Mesh(
    new THREE.SphereGeometry(46, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        top: { value: new THREE.Color(0x101b16) },
        horizon: { value: new THREE.Color(0x5c4a30) },
        low: { value: new THREE.Color(0x24352b) }
      },
      vertexShader:
        "varying vec3 vPos; void main(){ vPos = position;" +
        " gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader:
        "uniform vec3 top; uniform vec3 horizon; uniform vec3 low; varying vec3 vPos;" +
        " void main(){ float h = normalize(vPos).y;" +
        " vec3 c = h > 0.12 ? mix(horizon, top, smoothstep(0.12, 0.65, h))" +
        "                    : mix(low, horizon, smoothstep(-0.25, 0.12, h));" +
        " gl_FragColor = vec4(c, 1.0); }"
    })
  );
  scene.add(sky);

  /* Moon, upper left, clear of the headline. */
  var moon = new THREE.Mesh(
    new THREE.CircleGeometry(1.05, 40),
    new THREE.MeshBasicMaterial({ color: 0xf3e5c3, fog: false, toneMapped: false })
  );
  moon.position.set(-13.5, 12.5, -26);
  scene.add(moon);
  var moonHalo = new THREE.Mesh(
    new THREE.CircleGeometry(1.85, 40),
    new THREE.MeshBasicMaterial({
      color: 0xe8c48d, transparent: true, opacity: 0.16, fog: false, toneMapped: false
    })
  );
  moonHalo.position.copy(moon.position).z -= 0.1;
  scene.add(moonHalo);

  /* ---------- lights ---------- */
  scene.add(new THREE.HemisphereLight(0x9db8a6, 0x24352b, 0.85));

  var sun = new THREE.DirectionalLight(0xffb36b, 2.1);
  sun.position.set(-9, 10, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -10;
  sun.shadow.camera.right = 10;
  sun.shadow.camera.top = 12;
  sun.shadow.camera.bottom = -4;
  sun.shadow.camera.far = 36;
  sun.shadow.bias = -0.0006;
  scene.add(sun);

  var rim = new THREE.DirectionalLight(0xe8c48d, 0.75);
  rim.position.set(9, 6, -8);
  scene.add(rim);

  var doorGlow = new THREE.PointLight(0xffc478, 20, 10, 2);
  doorGlow.position.set(0, 2, 3.4);
  scene.add(doorGlow);

  /* ---------- materials ---------- */
  function plaster(color) {
    return new THREE.MeshStandardMaterial({ color: color, roughness: 0.88, metalness: 0.02 });
  }
  var matIvory = plaster(IVORY);
  var matIvoryDim = plaster(IVORY_DIM);
  var matForest = new THREE.MeshStandardMaterial({
    color: FOREST, roughness: 0.8, metalness: 0.05, flatShading: true
  });
  var matForestDeep = plaster(FOREST_DEEP);
  var matBrass = new THREE.MeshStandardMaterial({
    color: BRASS, roughness: 0.38, metalness: 0.72
  });
  var matStone = plaster(STONE);
  var matGlow = new THREE.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false });

  function box(parent, w, h, d, x, y, z, material, cast) {
    var mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast !== false;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  /* ---------- the house ---------- */
  /* One world group holds the house and its grounds, so the slow turn
     reads as the camera orbiting the property, path and trees included. */
  var world = new THREE.Group();
  scene.add(world);
  world.add(doorGlow);
  doorGlow.position.set(0, 2, 3.4);
  var house = new THREE.Group();
  world.add(house);

  /* Three plaster volumes: tall centre, lower wings either side. */
  box(house, 4.8, 6.6, 3.8, 0, 3.3, 0, matIvory);            // main tower
  box(house, 2.7, 4.6, 3.3, -3.55, 2.3, -0.2, matIvoryDim); // left wing
  box(house, 2.4, 3.8, 3.1, 3.45, 1.9, -0.35, matIvoryDim); // right wing

  /* Stone plinths. */
  box(house, 5.0, 0.55, 4.0, 0, 0.27, 0, matStone);
  box(house, 2.9, 0.55, 3.5, -3.55, 0.27, -0.2, matStone);
  box(house, 2.6, 0.55, 3.3, 3.45, 0.27, -0.35, matStone);

  /* Cornice lines between floors, and a wider crown under the roof. */
  [1.82, 3.0, 4.18, 5.36].forEach(function (y) {
    box(house, 4.94, 0.1, 3.94, 0, y, 0, matIvoryDim, false);
  });
  box(house, 5.15, 0.22, 4.15, 0, 6.62, 0, matBrass, false);
  box(house, 2.92, 0.16, 3.52, -3.55, 4.62, -0.2, matBrass, false);
  box(house, 2.62, 0.16, 3.32, 3.45, 3.82, -0.35, matBrass, false);

  /* Forest-green hip roofs (four-sided cones, squashed to each volume). */
  function hipRoof(x, baseY, z, radius, height, scaleZ) {
    var roof = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 4), matForest);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1, 1, scaleZ);
    roof.position.set(x, baseY + height / 2, z);
    roof.castShadow = true;
    roof.receiveShadow = true;
    house.add(roof);
    return roof;
  }
  hipRoof(0, 6.7, 0, 3.55, 1.55, 0.84);
  hipRoof(-3.55, 4.68, -0.2, 2.08, 1.2, 1.18);
  hipRoof(3.45, 3.88, -0.35, 1.86, 1.05, 1.16);

  /* Brass finial and spire on the main roof. */
  var spire = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.05, 10), matBrass);
  spire.position.set(0, 8.65, 0);
  house.add(spire);
  var finial = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 14), matGlow);
  finial.position.set(0, 9.28, 0);
  house.add(finial);

  /* Dormers with lit windows on the front slope. */
  [-1.45, 0, 1.45].forEach(function (x) {
    box(house, 0.56, 0.72, 0.5, x, 7.12, 1.42, matIvory);
    var cap = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.42, 4), matForest);
    cap.rotation.y = Math.PI / 4;
    cap.position.set(x, 7.68, 1.42);
    cap.castShadow = true;
    house.add(cap);
    var pane = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.48), matGlow);
    pane.position.set(x, 7.12, 1.68);
    house.add(pane);
  });

  /* ---------- windows: instanced frames, panes and mullions ---------- */
  var windows = []; // {x, y, z, rotY}
  function addWindow(x, y, z, rotY) { windows.push({ x: x, y: y, z: z, rotY: rotY }); }

  var mainRows = [1.15, 2.33, 3.51, 4.69, 5.77];
  var mainCols = [-1.8, -0.9, 0, 0.9, 1.8];
  mainRows.forEach(function (y, row) {
    mainCols.forEach(function (x) {
      if (x === 0 && row < 2) return; // entrance and house sign live here
      addWindow(x, y, 1.93, 0);       // front
      addWindow(x, y, -1.93, Math.PI); // back, for the turn
    });
    if (row >= 3) { // upper side walls, clear of the wings
      [-1.1, 0, 1.1].forEach(function (z) {
        addWindow(2.43, y, z, Math.PI / 2);
        addWindow(-2.43, y, z, -Math.PI / 2);
      });
    }
  });
  [1.15, 2.33, 3.51].forEach(function (y) {
    [-4.35, -3.55, -2.75].forEach(function (x) { addWindow(x, y, 1.48, 0); });
    [-1.1, 0, 0.9].forEach(function (z) { addWindow(-4.93, y, z, -Math.PI / 2); });
  });
  [1.15, 2.33].forEach(function (y) {
    [2.8, 3.55, 4.3].forEach(function (x) { addWindow(x, y, 1.23, 0); });
    [-1.2, -0.2, 0.7].forEach(function (z) { addWindow(4.68, y, z, Math.PI / 2); });
  });

  /* Balconies under a few front windows: slab plus brass rail. */
  [[-0.9, 3.51], [0.9, 3.51], [-1.8, 4.69], [1.8, 4.69], [0, 5.77]].forEach(function (spot) {
    var x = spot[0], y = spot[1];
    box(house, 0.95, 0.09, 0.5, x, y - 0.48, 2.12, matStone, false);
    box(house, 0.95, 0.05, 0.05, x, y - 0.08, 2.35, matBrass, false);
    box(house, 0.05, 0.4, 0.05, x - 0.45, y - 0.28, 2.35, matBrass, false);
    box(house, 0.05, 0.4, 0.05, x + 0.45, y - 0.28, 2.35, matBrass, false);
  });

  /* Deterministic lit pattern so the house looks the same every visit. */
  function seeded(i) {
    var n = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return n - Math.floor(n);
  }
  var litPalette = [0xffd9a0, 0xffc478, 0xfff0cf, 0xffd9a0, 0xb7d3c8];
  var darkPalette = [0x24352e, 0x1c2a33];

  var frameMesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.64, 0.9),
    new THREE.MeshStandardMaterial({ color: FOREST_DEEP, roughness: 0.85 }),
    windows.length
  );
  var paneMesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.52, 0.78),
    new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
    windows.length
  );
  var mullionMesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.045, 0.78),
    new THREE.MeshBasicMaterial({ color: 0x2a2118, toneMapped: false }),
    windows.length
  );

  var dummy = new THREE.Object3D();
  var colour = new THREE.Color();
  windows.forEach(function (win, i) {
    var outX = Math.sin(win.rotY);
    var outZ = Math.cos(win.rotY);

    dummy.rotation.set(0, win.rotY, 0);
    dummy.position.set(win.x, win.y, win.z);
    dummy.updateMatrix();
    frameMesh.setMatrixAt(i, dummy.matrix);

    dummy.position.set(win.x + outX * 0.015, win.y, win.z + outZ * 0.015);
    dummy.updateMatrix();
    paneMesh.setMatrixAt(i, dummy.matrix);

    var r = seeded(i);
    if (r < 0.62) colour.setHex(litPalette[Math.floor(seeded(i + 500) * litPalette.length)]);
    else colour.setHex(darkPalette[Math.floor(seeded(i + 900) * darkPalette.length)]);
    paneMesh.setColorAt(i, colour);

    dummy.position.set(win.x + outX * 0.03, win.y, win.z + outZ * 0.03);
    dummy.updateMatrix();
    mullionMesh.setMatrixAt(i, dummy.matrix);
  });
  house.add(frameMesh, paneMesh, mullionMesh);

  /* ---------- entrance ---------- */
  box(house, 1.56, 2.2, 0.2, 0, 1.1, 1.94, matForestDeep);
  box(house, 1.28, 1.98, 0.08, 0, 1.02, 2.03, matBrass, false);
  box(house, 0.55, 1.84, 0.06, -0.29, 0.95, 2.08, matForest);
  box(house, 0.55, 1.84, 0.06, 0.29, 0.95, 2.08, matForest);
  [-0.29, 0.29].forEach(function (x) {
    var glass = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.85), matGlow);
    glass.position.set(x, 1.32, 2.12);
    house.add(glass);
    var knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), matBrass);
    knob.position.set(x > 0 ? 0.08 : -0.08, 0.92, 2.14);
    house.add(knob);
  });
  var transom = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.26), matGlow);
  transom.position.set(0, 2.02, 2.05);
  house.add(transom);

  /* Canopy with a brass edge, and the house sign above it. */
  box(house, 2.0, 0.12, 0.9, 0, 2.32, 2.28, matForest);
  box(house, 2.0, 0.05, 0.05, 0, 2.28, 2.72, matBrass, false);

  var signCanvas = document.createElement("canvas");
  signCanvas.width = 1024;
  signCanvas.height = 144;
  var ctx = signCanvas.getContext("2d");
  ctx.fillStyle = "#1d2822";
  ctx.fillRect(0, 0, 1024, 144);
  ctx.strokeStyle = "#b08245";
  ctx.lineWidth = 5;
  ctx.strokeRect(12, 12, 1000, 120);
  ctx.fillStyle = "#e8c48d";
  ctx.font = "600 62px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("L I N D E N   C O U R T", 512, 76);
  var signTexture = new THREE.CanvasTexture(signCanvas);
  signTexture.colorSpace = THREE.SRGBColorSpace;
  signTexture.anisotropy = 4;
  var sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.35, 0.33),
    new THREE.MeshBasicMaterial({ map: signTexture, toneMapped: false })
  );
  sign.position.set(0, 2.72, 1.95);
  house.add(sign);

  /* Lanterns flanking the door, and stone steps down to the path. */
  [-1.08, 1.08].forEach(function (x) {
    box(house, 0.07, 0.34, 0.07, x, 2.05, 2.02, matBrass, false);
    var lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), matGlow);
    lamp.position.set(x, 1.82, 2.08);
    house.add(lamp);
  });
  box(house, 2.3, 0.14, 0.55, 0, 0.21, 2.3, matStone, false);
  box(house, 2.6, 0.14, 0.55, 0, 0.07, 2.62, matStone, false);

  /* ---------- grounds, trees, lamps, skyline ---------- */
  var ground = new THREE.Mesh(
    new THREE.CircleGeometry(20, 48),
    new THREE.MeshStandardMaterial({ color: 0x1a251f, roughness: 1 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  world.add(ground);

  var plaza = new THREE.Mesh(
    new THREE.CircleGeometry(7.4, 48),
    new THREE.MeshStandardMaterial({ color: 0x2c3a32, roughness: 1 })
  );
  plaza.rotation.x = -Math.PI / 2;
  plaza.scale.set(1, 0.62, 1);
  plaza.position.set(0, 0.015, 1.4);
  plaza.receiveShadow = true;
  world.add(plaza);

  var path = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 6.5),
    new THREE.MeshStandardMaterial({ color: 0x6f6049, roughness: 1 })
  );
  path.rotation.x = -Math.PI / 2;
  path.position.set(0, 0.03, 5.6);
  path.receiveShadow = true;
  world.add(path);

  var trees = [];
  function linden(x, z, scale) {
    var tree = new THREE.Group();
    var trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.17, 1.9, 8),
      new THREE.MeshStandardMaterial({ color: 0x4a3826, roughness: 1 })
    );
    trunk.position.y = 0.95;
    trunk.castShadow = true;
    tree.add(trunk);
    var greens = [0x2e3d33, 0x3a5240, 0x24352b];
    [[0, 2.75, 0, 1.25], [-0.75, 2.25, 0.25, 0.9], [0.75, 2.35, -0.2, 0.95]].forEach(
      function (blob, i) {
        var crown = new THREE.Mesh(
          new THREE.IcosahedronGeometry(blob[3], 1),
          new THREE.MeshStandardMaterial({
            color: greens[i], roughness: 0.95, flatShading: true
          })
        );
        crown.position.set(blob[0], blob[1], blob[2]);
        crown.castShadow = true;
        tree.add(crown);
      }
    );
    tree.position.set(x, 0, z);
    tree.scale.setScalar(scale);
    world.add(tree);
    trees.push(tree);
    return tree;
  }
  linden(-5.9, 2.7, 1.15);
  linden(5.9, 2.5, 1.05);
  linden(-6.8, -1.6, 0.9);
  linden(6.7, -1.2, 0.85);

  [-3.5, 3.5].forEach(function (x) {
    var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.5, 8), matForestDeep);
    pole.position.set(x, 1.25, 4.1);
    pole.castShadow = true;
    world.add(pole);
    var globe = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), matGlow);
    globe.position.set(x, 2.62, 4.1);
    world.add(globe);
  });

  /* Neighbouring rooftops as dark silhouettes with a few lit windows. */
  var skyline = new THREE.Group();
  var matSilhouette = new THREE.MeshStandardMaterial({ color: 0x141f1a, roughness: 1 });
  var skylineWindows = [];
  for (var b = 0; b < 14; b++) {
    var bx = -16 + b * 2.45 + seeded(b + 40) * 0.8;
    var bh = 3 + seeded(b + 80) * 4.6;
    var bw = 1.7 + seeded(b + 120) * 1.1;
    var bz = -10.5 - seeded(b + 160) * 2.5;
    box(skyline, bw, bh, 2, bx, bh / 2, bz, matSilhouette, false);
    for (var wnd = 0; wnd < 7; wnd++) {
      if (seeded(b * 31 + wnd) < 0.45) continue;
      skylineWindows.push(
        bx + (seeded(b * 47 + wnd) - 0.5) * (bw - 0.5),
        0.7 + seeded(b * 59 + wnd) * (bh - 1.2),
        bz + 1.02
      );
    }
  }
  scene.add(skyline);
  var skylineGeo = new THREE.BufferGeometry();
  skylineGeo.setAttribute("position", new THREE.Float32BufferAttribute(skylineWindows, 3));
  scene.add(new THREE.Points(skylineGeo, new THREE.PointsMaterial({
    color: 0xffc478, size: 0.11, transparent: true, opacity: 0.85, toneMapped: false
  })));

  /* Stars above, fireflies around the lindens. */
  function makePoints(count, placer, material, parent) {
    var positions = new Float32Array(count * 3);
    for (var i = 0; i < count; i++) {
      var p = placer(i);
      positions[i * 3] = p[0];
      positions[i * 3 + 1] = p[1];
      positions[i * 3 + 2] = p[2];
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    var points = new THREE.Points(geo, material);
    (parent || scene).add(points);
    return points;
  }
  makePoints(220, function (i) {
    return [(seeded(i + 2000) - 0.5) * 52, 7 + seeded(i + 3000) * 15, -18 - seeded(i + 4000) * 10];
  }, new THREE.PointsMaterial({
    color: 0xf6f0e4, size: 0.09, transparent: true, opacity: 0.6, fog: false, toneMapped: false
  }));

  var fireflyBase = [];
  var fireflies = makePoints(54, function (i) {
    var p = [(seeded(i + 5000) - 0.5) * 15, 0.6 + seeded(i + 6000) * 3.4, 1 + seeded(i + 7000) * 6];
    fireflyBase.push(p);
    return p;
  }, new THREE.PointsMaterial({
    color: 0xe8c48d, size: 0.1, transparent: true, opacity: 0.9, toneMapped: false
  }), world);

  /* ---------- framing, scroll and pointer state ---------- */
  var framing = { houseX: 2.1, houseY: 0, camY: 4.7, camZ: 14.6 };
  function layout() {
    var width = container.clientWidth || 1;
    var height = container.clientHeight || 1;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (camera.aspect < 0.75) {        // phones: centre the house, lift it over the copy
      framing = { houseX: 0, houseY: 1.15, camY: 5.4, camZ: 20.5 };
    } else if (camera.aspect < 1.15) {  // tablets / narrow windows
      framing = { houseX: 0.7, houseY: 0.45, camY: 5.0, camZ: 16.5 };
    } else {                            // wide screens: house right, headline left
      framing = { houseX: 2.1, houseY: 0, camY: 4.7, camZ: 14.6 };
    }
    world.position.set(framing.houseX, framing.houseY, 0);
  }

  var mouseTarget = { x: 0, y: 0 };
  var mouse = { x: 0, y: 0 };
  var scrollSmooth = 0;

  if (finePointer && !reduced) {
    section.addEventListener("pointermove", function (e) {
      mouseTarget.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouseTarget.y = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });
    section.addEventListener("pointerleave", function () {
      mouseTarget.x = 0;
      mouseTarget.y = 0;
    });
  }

  function scrollProgress() {
    var rect = section.getBoundingClientRect();
    if (rect.height === 0) return 0;
    return Math.min(1, Math.max(0, -rect.top / rect.height));
  }

  function renderFrame(elapsed) {
    var idle = reduced ? 0 : Math.sin(elapsed * 0.14) * 0.3;
    world.rotation.y = -0.4 + idle + scrollSmooth * 0.85 + mouse.x * 0.16;

    camera.position.set(
      framing.houseX * 0.35 + mouse.x * 0.9,
      framing.camY + scrollSmooth * 1.7 - mouse.y * 0.55,
      framing.camZ - scrollSmooth * 2.3
    );
    camera.lookAt(framing.houseX * 0.72, 3.8 + framing.houseY * 0.6 + scrollSmooth * 0.7, 0);

    if (!reduced) {
      trees.forEach(function (tree, i) {
        tree.rotation.z = Math.sin(elapsed * 0.7 + i * 1.7) * 0.012;
      });
      doorGlow.intensity = 20 + Math.sin(elapsed * 7.3) * 1.1 + Math.sin(elapsed * 13.7) * 0.6;
      var pos = fireflies.geometry.attributes.position;
      for (var i = 0; i < fireflyBase.length; i++) {
        pos.setY(i, fireflyBase[i][1] + Math.sin(elapsed * 0.9 + i * 2.3) * 0.22);
        pos.setX(i, fireflyBase[i][0] + Math.sin(elapsed * 0.35 + i * 1.4) * 0.3);
      }
      pos.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }

  /* ---------- run loop: only while the hero is on screen ---------- */
  var rafId = null;
  var lastTime = 0;
  var startTime = performance.now();

  function tick(now) {
    rafId = requestAnimationFrame(tick);
    var dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
    lastTime = now;
    var ease = 1 - Math.exp(-dt * 4);
    mouse.x += (mouseTarget.x - mouse.x) * ease;
    mouse.y += (mouseTarget.y - mouse.y) * ease;
    scrollSmooth += (scrollProgress() - scrollSmooth) * ease;
    renderFrame((now - startTime) / 1000);
  }
  function start() {
    if (rafId !== null || reduced) return;
    lastTime = performance.now();
    rafId = requestAnimationFrame(tick);
  }
  function stop() {
    if (rafId !== null) cancelAnimationFrame(rafId);
    rafId = null;
  }

  var inView = true;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
      if (inView && !document.hidden) start();
      else stop();
    }, { threshold: 0.02 }).observe(container);
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop();
    else if (inView) start();
  });

  if ("ResizeObserver" in window) {
    new ResizeObserver(function () {
      layout();
      if (reduced || rafId === null) renderFrame(0);
    }).observe(container);
  } else {
    window.addEventListener("resize", function () {
      layout();
      if (reduced || rafId === null) renderFrame(0);
    });
  }

  layout();
  renderFrame(0); // first frame proves WebGL works before the photo fades
  container.classList.add("is-live");
  start();
})();
