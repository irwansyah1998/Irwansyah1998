import * as THREE from "./vendor/three.module.min.js";

const root = document.documentElement;

const PALETTES = {
  dark: {
    bg: 0x111214,
    surface: 0x1a1e23,
    surfaceAlt: 0x252b32,
    surfaceGlass: 0x2b323b,
    accent: 0xc0f27c,
    violet: 0xc5b8ff,
    amber: 0xe7c786,
    ink: 0xf0efe9,
    gridLine: 0x454b54,
    keyLight: 0xfffdf2,
    ambientIntensity: 0.78,
    waveOpacity: 0.46,
    particleOpacity: 0.76,
    metalness: 0.68,
    roughness: 0.24,
  },
  light: {
    bg: 0xf5f5f0,
    surface: 0xe4e6de,
    surfaceAlt: 0xd2d6cc,
    surfaceGlass: 0xf7f8f3,
    accent: 0x4c741a,
    violet: 0x6149a7,
    amber: 0x8a6419,
    ink: 0x1b1d1b,
    gridLine: 0x8f948b,
    keyLight: 0xffffff,
    ambientIntensity: 1.12,
    waveOpacity: 0.34,
    particleOpacity: 0.6,
    metalness: 0.38,
    roughness: 0.34,
  },
};

const SECTION_MOODS = {
  home: { camY: 1.6, waveAmp: 1.0, tintBias: 0.22 },
  about: { camY: 1.1, waveAmp: 0.85, tintBias: 0.44 },
  experience: { camY: 0.65, waveAmp: 1.15, tintBias: 0.62 },
  expertise: { camY: 0.2, waveAmp: 1.25, tintBias: 0.16 },
  work: { camY: -0.25, waveAmp: 0.95, tintBias: 0.72 },
  architecture: { camY: -0.65, waveAmp: 1.32, tintBias: 0.12 },
  principles: { camY: -0.95, waveAmp: 0.78, tintBias: 0.5 },
  education: { camY: -1.2, waveAmp: 0.85, tintBias: 0.35 },
  contact: { camY: -1.45, waveAmp: 1.1, tintBias: 0.08 },
};

const getPalette = () => PALETTES[root.dataset.theme === "light" ? "light" : "dark"];
const is3DEnabled = () => root.dataset["3d"] !== "off";
const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
const getMotionScale = () => (reducedMotionQuery.matches ? 0.16 : 1.0);

function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  return renderer;
}

function createSoftParticleMaterial(colorHex, size, opacity) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uSize: { value: size * Math.min(window.devicePixelRatio || 1, 2) },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      uniform float uSize;
      attribute float aScale;
      varying float vAlpha;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = uSize * aScale * (18.0 / max(1.0, -mvPosition.z));
        vAlpha = clamp(1.25 - (-mvPosition.z / 38.0), 0.18, 1.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vAlpha;
      void main() {
        vec2 c = gl_PointCoord - vec2(0.5);
        float d = length(c);
        if (d > 0.5) discard;
        float glow = smoothstep(0.5, 0.04, d);
        gl_FragColor = vec4(uColor, glow * glow * uOpacity * vAlpha);
      }
    `,
  });
}

function paintCanvasLabel(title, subtitle, isLight, accentKind = "default") {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 144;
  const ctx = c.getContext("2d");
  if (!ctx) return c;
  ctx.clearRect(0, 0, c.width, c.height);

  const bgFill = isLight ? "rgba(255, 254, 250, 0.96)" : "rgba(17, 19, 24, 0.94)";
  const accentHex =
    accentKind === "violet"
      ? isLight
        ? "#6149a7"
        : "#c5b8ff"
      : accentKind === "accent"
        ? isLight
          ? "#4c741a"
          : "#c0f27c"
        : isLight
          ? "#9ca297"
          : "#5b626c";
  const titleCol = isLight ? "#1b1d1b" : "#f5f4ee";
  const subCol =
    accentKind === "default" ? (isLight ? "#4d524c" : "#b5bab4") : accentHex;

  ctx.fillStyle = bgFill;
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(12, 12, c.width - 24, c.height - 24, 20);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.arc(42, 54, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = titleCol;
  ctx.font = '700 36px "Segoe UI", Inter, Arial, sans-serif';
  ctx.fillText(title, c.width / 2 + 8, 54);
  ctx.fillStyle = subCol;
  ctx.font = '700 22px Consolas, "SFMono-Regular", monospace';
  ctx.fillText(subtitle, c.width / 2, 100);
  return c;
}

function createSpriteBadge(labelRegistry, title, subtitle, accentKind = "default", scaleX = 2.15, scaleY = 0.6) {
  const isLight = root.dataset.theme === "light";
  const tex = new THREE.CanvasTexture(paintCanvasLabel(title, subtitle, isLight, accentKind));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleX, scaleY, 1);
  labelRegistry.push({ sprite, title, subtitle, accentKind });
  return sprite;
}

function refreshSpriteRegistry(labelRegistry) {
  const isLight = root.dataset.theme === "light";
  labelRegistry.forEach(({ sprite, title, subtitle, accentKind }) => {
    const nextTex = new THREE.CanvasTexture(paintCanvasLabel(title, subtitle, isLight, accentKind));
    nextTex.colorSpace = THREE.SRGBColorSpace;
    sprite.material.map?.dispose();
    sprite.material.map = nextTex;
    sprite.material.needsUpdate = true;
  });
}

/* ==========================================================================
   1. Ambient Full-Viewport Architectural Blueprint Grid (#bg-canvas)
      - Dual-scale major/minor CAD drafting grid shader + pointer gravity well
      - Click shockwave ripples + section-reactive spatial camera glide
   ========================================================================== */
function initAmbientScene(canvas) {
  const renderer = createRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 1.6, 11.5);

  const palette = getPalette();

  const waveGeo = new THREE.PlaneGeometry(42, 32, 84, 60);
  const waveUniforms = {
    uTime: { value: 0 },
    uAmp: { value: 1.0 },
    uTintBias: { value: 0.22 },
    uPointerUv: { value: new THREE.Vector2(0.5, 0.5) },
    uPulseAge: { value: 10.0 },
    uPulseOrigin: { value: new THREE.Vector2(0.5, 0.5) },
    uGridColor: { value: new THREE.Color(palette.gridLine) },
    uAccentColor: { value: new THREE.Color(palette.accent) },
    uVioletColor: { value: new THREE.Color(palette.violet) },
    uOpacity: { value: palette.waveOpacity },
  };

  const waveMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: waveUniforms,
    vertexShader: `
      uniform float uTime;
      uniform float uAmp;
      uniform vec2 uPointerUv;
      uniform float uPulseAge;
      uniform vec2 uPulseOrigin;
      varying vec2 vUv;
      varying float vElev;
      varying float vRipple;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float w1 = sin(pos.x * 0.32 + uTime * 0.5) * cos(pos.y * 0.26 - uTime * 0.34) * 0.58 * uAmp;
        float w2 = sin((pos.x + pos.y) * 0.2 - uTime * 0.4) * 0.32 * uAmp;

        float ptrDist = length(uv - uPointerUv);
        float ptrLift = exp(-ptrDist * 7.5) * 0.65;

        float pDist = length(uv - uPulseOrigin);
        float waveFront = uPulseAge * 0.48;
        float ring = exp(-pow((pDist - waveFront) * 16.0, 2.0)) * exp(-uPulseAge * 1.45);
        float rippleZ = ring * 0.85;

        pos.z += w1 + w2 + ptrLift + rippleZ;
        vElev = (w1 + w2) * 0.5 + 0.5;
        vRipple = clamp(ring * 1.4 + ptrLift * 0.62, 0.0, 1.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uGridColor;
      uniform vec3 uAccentColor;
      uniform vec3 uVioletColor;
      uniform float uTintBias;
      uniform float uOpacity;
      varying vec2 vUv;
      varying float vElev;
      varying float vRipple;
      void main() {
        // Dual-scale CAD blueprint grid: fine subdivisions + emphasized major intersections
        vec2 minorCoord = vUv * vec2(44.0, 32.0);
        vec2 minorGrid = abs(fract(minorCoord - 0.5) - 0.5) / fwidth(minorCoord);
        float minorLine = 1.0 - min(min(minorGrid.x, minorGrid.y), 1.0);

        vec2 majorCoord = vUv * vec2(11.0, 8.0);
        vec2 majorGrid = abs(fract(majorCoord - 0.5) - 0.5) / fwidth(majorCoord);
        float majorLine = 1.0 - min(min(majorGrid.x, majorGrid.y), 1.0);

        float radialFade = smoothstep(0.64, 0.07, length(vUv - vec2(0.5)));
        vec3 moodColor = mix(uAccentColor, uVioletColor, clamp(uTintBias + (1.0 - vElev) * 0.38, 0.0, 1.0));
        vec3 baseTint = mix(uGridColor, moodColor, smoothstep(0.36, 0.9, vElev) * 0.68);
        vec3 tint = mix(baseTint, uAccentColor, max(majorLine * 0.38, vRipple * 0.86));

        float lineStrength = max(minorLine * 0.58, majorLine * 1.0);
        float alpha = lineStrength * radialFade * (uOpacity + vRipple * 0.44);
        if (alpha < 0.008) discard;
        gl_FragColor = vec4(tint, clamp(alpha, 0.0, 0.92));
      }
    `,
  });

  const waveMesh = new THREE.Mesh(waveGeo, waveMat);
  waveMesh.rotation.x = -Math.PI * 0.41;
  waveMesh.position.set(0, -4.15, -3.5);
  scene.add(waveMesh);

  const count = 155;
  const positions = new Float32Array(count * 3);
  const scales = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = (Math.random() - 0.5) * 28;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 16;
    positions[i * 3 + 2] = -Math.random() * 18 - 1;
    scales[i] = 0.6 + Math.random() * 1.35;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  starGeo.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));
  const starMat = createSoftParticleMaterial(palette.accent, 2.7, palette.particleOpacity);
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  const accentCount = 64;
  const accentPositions = new Float32Array(accentCount * 3);
  const accentScales = new Float32Array(accentCount);
  for (let i = 0; i < accentCount; i += 1) {
    accentPositions[i * 3] = (Math.random() - 0.5) * 24;
    accentPositions[i * 3 + 1] = (Math.random() - 0.5) * 14;
    accentPositions[i * 3 + 2] = -Math.random() * 14 - 2;
    accentScales[i] = 0.72 + Math.random() * 1.2;
  }
  const violetGeo = new THREE.BufferGeometry();
  violetGeo.setAttribute("position", new THREE.BufferAttribute(accentPositions, 3));
  violetGeo.setAttribute("aScale", new THREE.BufferAttribute(accentScales, 1));
  const violetMat = createSoftParticleMaterial(palette.violet, 3.0, palette.particleOpacity * 0.76);
  const violetStars = new THREE.Points(violetGeo, violetMat);
  scene.add(violetStars);

  const pointer = { x: 0, y: 0, tx: 0, ty: 0, ux: 0.5, uy: 0.5 };
  let scrollTarget = 0;
  let scrollCurrent = 0;
  let targetMood = SECTION_MOODS.home;

  const triggerRipple = (nx = 0.5, ny = 0.5) => {
    waveUniforms.uPulseOrigin.value.set(nx, ny);
    waveUniforms.uPulseAge.value = 0.0;
  };

  window.addEventListener(
    "pointermove",
    (e) => {
      const nx = e.clientX / Math.max(1, window.innerWidth);
      const ny = e.clientY / Math.max(1, window.innerHeight);
      pointer.tx = (nx - 0.5) * 2;
      pointer.ty = (ny - 0.5) * 2;
      pointer.ux = nx;
      pointer.uy = 1.0 - ny;
    },
    { passive: true },
  );

  window.addEventListener("portfolio:pulse", (e) => {
    const nx = typeof e.detail?.x === "number" ? e.detail.x : 0.5;
    const ny = typeof e.detail?.y === "number" ? e.detail.y : 0.5;
    triggerRipple(nx, ny);
  });

  window.addEventListener("portfolio:sectionchange", (e) => {
    const m = SECTION_MOODS[e.detail?.id];
    if (m) targetMood = m;
  });

  const onScroll = () => {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollTarget = Math.min(1, Math.max(0, window.scrollY / max));
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const resize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };
  window.addEventListener("resize", resize);
  resize();

  const targetColors = {
    grid: new THREE.Color(palette.gridLine),
    accent: new THREE.Color(palette.accent),
    violet: new THREE.Color(palette.violet),
    waveOpacity: palette.waveOpacity,
    particleOpacity: palette.particleOpacity,
  };

  const applyTheme = () => {
    const p = getPalette();
    targetColors.grid.setHex(p.gridLine);
    targetColors.accent.setHex(p.accent);
    targetColors.violet.setHex(p.violet);
    targetColors.waveOpacity = p.waveOpacity;
    targetColors.particleOpacity = p.particleOpacity;
    triggerRipple(0.5, 0.5);
  };

  return {
    applyTheme,
    render(elapsed, dt) {
      pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 3.8);
      pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 3.8);
      scrollCurrent += (scrollTarget - scrollCurrent) * Math.min(1, dt * 4.5);

      waveUniforms.uTime.value = elapsed;
      waveUniforms.uAmp.value += (targetMood.waveAmp - waveUniforms.uAmp.value) * Math.min(1, dt * 2.5);
      waveUniforms.uTintBias.value += (targetMood.tintBias - waveUniforms.uTintBias.value) * Math.min(1, dt * 2.2);
      waveUniforms.uPointerUv.value.x += (pointer.ux - waveUniforms.uPointerUv.value.x) * Math.min(1, dt * 5);
      waveUniforms.uPointerUv.value.y += (pointer.uy - waveUniforms.uPointerUv.value.y) * Math.min(1, dt * 5);
      if (waveUniforms.uPulseAge.value < 8.0) waveUniforms.uPulseAge.value += dt;

      waveUniforms.uGridColor.value.lerp(targetColors.grid, 0.08);
      waveUniforms.uAccentColor.value.lerp(targetColors.accent, 0.08);
      waveUniforms.uVioletColor.value.lerp(targetColors.violet, 0.08);
      waveUniforms.uOpacity.value += (targetColors.waveOpacity - waveUniforms.uOpacity.value) * 0.08;

      starMat.uniforms.uColor.value.lerp(targetColors.accent, 0.08);
      starMat.uniforms.uOpacity.value += (targetColors.particleOpacity - starMat.uniforms.uOpacity.value) * 0.08;
      violetMat.uniforms.uColor.value.lerp(targetColors.violet, 0.08);
      violetMat.uniforms.uOpacity.value +=
        (targetColors.particleOpacity * 0.76 - violetMat.uniforms.uOpacity.value) * 0.08;

      camera.position.x = pointer.x * 0.7 + Math.sin(scrollCurrent * Math.PI * 1.4) * 1.1;
      camera.position.y += (targetMood.camY - pointer.y * 0.4 - camera.position.y) * Math.min(1, dt * 2.6);
      camera.position.z = 11.5 - Math.sin(scrollCurrent * Math.PI) * 1.65;
      camera.lookAt(0, -1.2 - scrollCurrent * 1.1, -3.5);

      stars.rotation.y = elapsed * 0.02 + scrollCurrent * 0.35;
      violetStars.rotation.y = -elapsed * 0.016 - scrollCurrent * 0.28;
      waveMesh.rotation.z = Math.sin(elapsed * 0.08) * 0.04;

      renderer.render(scene, camera);
    },
  };
}

/* ==========================================================================
   2. Hero 3D Full-Stack Architectural Projection (#hero-canvas)
      - Accurate 3-layer sculpted system stack representing:
        [03 BUILD / TOP]    Interactive Web & Frontend Interface Layer
        [02 DESIGN / MID]   API Gateway, Sanctum Auth & Logic Core
        [01 OBSERVE / BASE] Relational Database + 8-Node Rotary Operations Ring
      - Vertical glowing data-bus streams connecting shop floor -> API -> UI
      - Perspective / Isometric CAD projection toggle + Zoom + Explode Layers
      - Direct Three.js Raycaster hover & click on every layer & phase satellite
   ========================================================================== */
function initHeroScene(canvas) {
  const wrap = canvas.parentElement;
  const renderer = createRenderer(canvas);
  const scene = new THREE.Scene();

  // Dual cameras: Perspective (cinematic 3D) & Orthographic (true Isometric CAD projection)
  const perspCam = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  perspCam.position.set(0, 1.35, 8.6);
  const orthoCam = new THREE.OrthographicCamera(-3.6, 3.6, 3.2, -3.2, 0.1, 100);
  orthoCam.position.set(0, 2.2, 10.5);
  let activeCam = perspCam;
  let projectionMode = "perspective"; // 'perspective' | 'isometric'

  const palette = getPalette();
  const telemetryEl = document.querySelector("#hero-telemetry");
  const hoverBadgeEl = document.querySelector("#hero-hover-badge");

  const ambient = new THREE.AmbientLight(0xffffff, palette.ambientIntensity + 0.08);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(palette.keyLight, 2.35);
  keyLight.position.set(5, 7, 7);
  scene.add(keyLight);

  const rimAccent = new THREE.PointLight(palette.accent, 6.2, 18, 1.45);
  rimAccent.position.set(-3.8, 1.2, 3.6);
  scene.add(rimAccent);

  const rimViolet = new THREE.PointLight(palette.violet, 5.4, 18, 1.45);
  rimViolet.position.set(3.8, -1.6, -2.8);
  scene.add(rimViolet);

  const underLight = new THREE.DirectionalLight(palette.accent, 0.75);
  underLight.position.set(0, -6, 2);
  scene.add(underLight);

  const pivot = new THREE.Group();
  scene.add(pivot);

  const surfaceMats = [];
  const accentMats = [];
  const violetMats = [];
  const gridMats = [];
  const inkMats = [];
  const labelRegistry = [];
  const interactiveMeshes = [];

  // Subtle calibration floor blueprint circle
  const createBlueprintBase = (p) => {
    const g = new THREE.Group();
    const outer = new THREE.Mesh(
      new THREE.RingGeometry(2.38, 2.41, 72),
      new THREE.MeshBasicMaterial({ color: p.gridLine, transparent: true, opacity: 0.42, side: THREE.DoubleSide }),
    );
    outer.rotation.x = -Math.PI / 2;
    const inner = new THREE.Mesh(
      new THREE.RingGeometry(1.52, 1.54, 64),
      new THREE.MeshBasicMaterial({ color: p.accent, transparent: true, opacity: 0.3, side: THREE.DoubleSide }),
    );
    inner.rotation.x = -Math.PI / 2;
    const crossMat = new THREE.LineBasicMaterial({ color: p.gridLine, transparent: true, opacity: 0.28 });
    const crossPts = [
      new THREE.Vector3(-2.55, 0, 0),
      new THREE.Vector3(2.55, 0, 0),
      new THREE.Vector3(0, 0, -2.55),
      new THREE.Vector3(0, 0, 2.55),
    ];
    const cross = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(crossPts), crossMat);
    gridMats.push(outer.material, crossMat);
    accentMats.push(inner.material);
    g.add(outer, inner, cross);
    g.position.y = -1.72;
    return g;
  };
  pivot.add(createBlueprintBase(palette));

  const makeBox = (w, h, d, accent = false, opacity = 0.94) => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: accent ? palette.surfaceAlt : palette.surface,
      emissive: accent ? palette.accent : palette.violet,
      emissiveIntensity: 0.0,
      metalness: palette.metalness * 0.72,
      roughness: palette.roughness + 0.05,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
      transparent: opacity < 1,
      opacity,
    });
    surfaceMats.push(mat);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    const edgeMat = new THREE.LineBasicMaterial({
      color: accent ? palette.accent : palette.gridLine,
      transparent: true,
      opacity: accent ? 0.88 : 0.58,
    });
    if (accent) accentMats.push(edgeMat);
    else gridMats.push(edgeMat);
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)), edgeMat));
    return { mesh, mat, edgeMat };
  };

  /* ---- LAYER 03 (TOP): Interface / Web & 3D Frontend Viewport ---- */
  const uiLayer = new THREE.Group();
  const uiBase = makeBox(2.2, 0.14, 1.48, false, 0.9);
  uiLayer.add(uiBase.mesh);

  // Sculpted floating Web UI browser screen frame + component cards
  const screenGlassMat = new THREE.MeshPhysicalMaterial({
    color: palette.surfaceGlass,
    emissive: palette.accent,
    emissiveIntensity: 0.04,
    metalness: 0.25,
    roughness: 0.15,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.74,
  });
  surfaceMats.push(screenGlassMat);
  const screenFrame = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.92, 0.06), screenGlassMat);
  screenFrame.position.set(0, 0.56, -0.18);
  screenFrame.rotation.x = -0.14;
  const screenEdge = new THREE.LineBasicMaterial({ color: palette.accent, transparent: true, opacity: 0.92 });
  accentMats.push(screenEdge);
  screenFrame.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.88, 0.92, 0.06)), screenEdge));
  uiLayer.add(screenFrame);

  // Floating miniature UI cards hovering in front of the screen (sidebar + 2 cards + header bar)
  const uiAccentMat = new THREE.MeshStandardMaterial({
    color: palette.accent,
    emissive: palette.accent,
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });
  accentMats.push(uiAccentMat);
  const uiVioletMat = new THREE.MeshStandardMaterial({
    color: palette.violet,
    emissive: palette.violet,
    emissiveIntensity: 0.5,
    roughness: 0.25,
  });
  violetMats.push(uiVioletMat);

  const topBar = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.08, 0.04), uiAccentMat);
  topBar.position.set(0, 0.88, -0.04);
  topBar.rotation.x = -0.14;
  const sideCard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.05), uiVioletMat);
  sideCard.position.set(-0.6, 0.5, 0.04);
  sideCard.rotation.x = -0.14;
  const mainCardA = makeBox(0.54, 0.26, 0.06, true, 0.96).mesh;
  mainCardA.position.set(0.02, 0.64, 0.08);
  mainCardA.rotation.x = -0.14;
  const mainCardB = makeBox(0.54, 0.26, 0.06, false, 0.96).mesh;
  mainCardB.position.set(0.62, 0.64, 0.08);
  mainCardB.rotation.x = -0.14;
  const chartCard = makeBox(1.14, 0.24, 0.05, false, 0.96).mesh;
  chartCard.position.set(0.32, 0.34, 0.06);
  chartCard.rotation.x = -0.14;
  uiLayer.add(topBar, sideCard, mainCardA, mainCardB, chartCard);

  const uiHit = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.2, 1.6), new THREE.MeshBasicMaterial({ visible: false }));
  uiHit.position.y = 0.48;
  uiHit.userData = { kind: "layer", mode: "build", label: "03 BUILD · WEB UI & THREE.JS LAYER (CLICK)" };
  uiLayer.add(uiHit);
  interactiveMeshes.push(uiHit);

  const uiBadge = createSpriteBadge(labelRegistry, "03 BUILD · UI", "VUE 3 · THREE.JS · HTML/CSS", "accent", 1.56, 0.42);
  uiBadge.position.set(1.88, 0.65, 0);
  uiLayer.add(uiBadge);
  uiLayer.position.y = 0.88;
  pivot.add(uiLayer);

  /* ---- LAYER 02 (MIDDLE): API Gateway, Auth Shield & Service Logic ---- */
  const apiLayer = new THREE.Group();
  const apiCore = new THREE.Mesh(
    new THREE.CylinderGeometry(1.06, 1.14, 0.34, 8),
    new THREE.MeshPhysicalMaterial({
      color: palette.surfaceAlt,
      emissive: palette.accent,
      emissiveIntensity: 0.05,
      metalness: palette.metalness,
      roughness: palette.roughness,
      clearcoat: 0.9,
    }),
  );
  surfaceMats.push(apiCore.material);
  const apiEdgeMat = new THREE.LineBasicMaterial({ color: palette.accent, transparent: true, opacity: 0.82 });
  accentMats.push(apiEdgeMat);
  apiCore.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(1.06, 1.14, 0.34, 8)), apiEdgeMat));
  apiLayer.add(apiCore);

  // Rotating hexagonal Sanctum / Auth shield ring around API Gateway
  const authShieldMat = new THREE.MeshBasicMaterial({ color: palette.violet, transparent: true, opacity: 0.72 });
  violetMats.push(authShieldMat);
  const authShield = new THREE.Mesh(new THREE.TorusGeometry(1.44, 0.018, 12, 6), authShieldMat);
  authShield.rotation.x = Math.PI / 2;
  apiLayer.add(authShield);

  // 4 Service logic blades mounted radially on API core
  for (let i = 0; i < 4; i += 1) {
    const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const blade = makeBox(0.36, 0.24, 0.16, i % 2 === 0, 0.96).mesh;
    blade.position.set(Math.cos(angle) * 0.85, 0.22, Math.sin(angle) * 0.85);
    blade.rotation.y = -angle;
    apiLayer.add(blade);
  }

  const apiHit = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.65, 16), new THREE.MeshBasicMaterial({ visible: false }));
  apiHit.userData = { kind: "layer", mode: "design", label: "02 DESIGN · LARAVEL / CI3 API & AUTH CORE (CLICK)" };
  apiLayer.add(apiHit);
  interactiveMeshes.push(apiHit);

  const apiBadge = createSpriteBadge(labelRegistry, "02 DESIGN · API", "LARAVEL · CI3 · SANCTUM", "violet", 1.56, 0.42);
  apiBadge.position.set(-1.95, 0.12, 0);
  apiLayer.add(apiBadge);
  apiLayer.position.y = -0.08;
  pivot.add(apiLayer);

  /* ---- LAYER 01 (BASE): Relational Database + 8-Rotary Operations Ring ---- */
  const opsLayer = new THREE.Group();

  // Central 3-platter Relational DB Cylinder
  const dbDiscMat = new THREE.MeshPhysicalMaterial({
    color: palette.surface,
    emissive: palette.violet,
    emissiveIntensity: 0.04,
    metalness: palette.metalness * 0.8,
    roughness: palette.roughness + 0.04,
    clearcoat: 0.8,
  });
  surfaceMats.push(dbDiscMat);
  const dbTrimMat = new THREE.MeshBasicMaterial({ color: palette.accent, transparent: true, opacity: 0.78 });
  accentMats.push(dbTrimMat);

  for (let i = 0; i < 3; i += 1) {
    const y = -0.26 + i * 0.24;
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.16, 28), dbDiscMat);
    disc.position.y = y;
    opsLayer.add(disc);
    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.73, 0.012, 10, 48), dbTrimMat);
    trim.rotation.x = Math.PI / 2;
    trim.position.y = y + 0.07;
    opsLayer.add(trim);
  }

  // 8 precision rotary drum nodes orbiting the base ring (representing 8 rotary machines / operational traceability!)
  const rotaryRing = new THREE.Group();
  const rotaryTrackMat = new THREE.MeshBasicMaterial({ color: palette.gridLine, transparent: true, opacity: 0.55 });
  gridMats.push(rotaryTrackMat);
  const rotaryTrack = new THREE.Mesh(new THREE.TorusGeometry(1.56, 0.014, 12, 64), rotaryTrackMat);
  rotaryTrack.rotation.x = Math.PI / 2;
  rotaryRing.add(rotaryTrack);

  const rotaryDrumMat = new THREE.MeshPhysicalMaterial({
    color: palette.surfaceAlt,
    metalness: 0.7,
    roughness: 0.24,
  });
  surfaceMats.push(rotaryDrumMat);
  const rotaryLedMat = new THREE.MeshBasicMaterial({ color: palette.accent });
  accentMats.push(rotaryLedMat);

  const rotaryDrums = [];
  for (let r = 0; r < 8; r += 1) {
    const a = (r / 8) * Math.PI * 2;
    const unit = new THREE.Group();
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.28, 16), rotaryDrumMat);
    drum.rotation.z = Math.PI / 2;
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 12), rotaryLedMat);
    led.position.y = 0.15;
    unit.add(drum, led);
    unit.position.set(Math.cos(a) * 1.56, 0, Math.sin(a) * 1.56);
    unit.rotation.y = -a;
    rotaryRing.add(unit);
    rotaryDrums.push(drum);
  }
  opsLayer.add(rotaryRing);

  const opsHit = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.75, 16), new THREE.MeshBasicMaterial({ visible: false }));
  opsHit.userData = { kind: "layer", mode: "observe", label: "01 OBSERVE · RELATIONAL DATA & 8-ROTARY OPS (CLICK)" };
  opsLayer.add(opsHit);
  interactiveMeshes.push(opsHit);

  const opsBadge = createSpriteBadge(labelRegistry, "01 OBSERVE · DATA", "SQL · 8 ROTARY OPS", "default", 1.56, 0.42);
  opsBadge.position.set(1.92, -0.18, 0);
  opsLayer.add(opsBadge);
  opsLayer.position.y = -1.04;
  pivot.add(opsLayer);

  /* ---- Vertical Full-Stack Data-Bus Columns & Animated Live Data Pulses ---- */
  const busRadius = 0.44;
  const busPulses = [];
  const busLineMat = new THREE.LineBasicMaterial({ color: palette.accent, transparent: true, opacity: 0.34 });
  accentMats.push(busLineMat);
  const pulseReqMat = new THREE.MeshBasicMaterial({ color: palette.accent });
  const pulseResMat = new THREE.MeshBasicMaterial({ color: palette.violet });
  accentMats.push(pulseReqMat);
  violetMats.push(pulseResMat);

  for (let b = 0; b < 4; b += 1) {
    const a = (b / 4) * Math.PI * 2;
    const x = Math.cos(a) * busRadius;
    const z = Math.sin(a) * busRadius;
    const rail = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, -1.2, z), new THREE.Vector3(x, 1.2, z)]),
      busLineMat,
    );
    pivot.add(rail);

    const isUp = b % 2 === 0;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 14), isUp ? pulseReqMat : pulseResMat);
    pivot.add(orb);
    busPulses.push({ orb, x, z, isUp, offset: b * 0.25 });
  }

  /* ---- Outer Calibrated Orbit Ring with 3 Clickable Phase Satellites ---- */
  const satOrbitGroup = new THREE.Group();
  const satRingMat = new THREE.MeshBasicMaterial({ color: palette.gridLine, transparent: true, opacity: 0.38 });
  gridMats.push(satRingMat);
  const satRing = new THREE.Mesh(new THREE.TorusGeometry(2.26, 0.01, 10, 96), satRingMat);
  satRing.rotation.x = Math.PI * 0.42;
  satRing.rotation.y = 0.28;
  satOrbitGroup.add(satRing);

  const satellites = [];
  const satConfigs = [
    { mode: "observe", angle: 0.4, color: "accent", label: "01 OBSERVE · WORKFLOW & DATA" },
    { mode: "design", angle: 2.5, color: "violet", label: "02 DESIGN · ARCHITECTURE" },
    { mode: "build", angle: 4.6, color: "ink", label: "03 BUILD · SYSTEMS & UI" },
  ];

  satConfigs.forEach((cfg) => {
    const colHex = cfg.color === "accent" ? palette.accent : cfg.color === "violet" ? palette.violet : palette.ink;
    const sMat = new THREE.MeshStandardMaterial({
      color: colHex,
      emissive: colHex,
      emissiveIntensity: 1.0,
      roughness: 0.2,
    });
    if (cfg.color === "accent") accentMats.push(sMat);
    else if (cfg.color === "violet") violetMats.push(sMat);
    else inkMats.push(sMat);

    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.095, 20, 20), sMat);
    mesh.userData = { kind: "satellite", mode: cfg.mode, label: cfg.label };
    const hit = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), new THREE.MeshBasicMaterial({ visible: false }));
    hit.userData = mesh.userData;
    mesh.add(hit);
    const haloMat = new THREE.MeshBasicMaterial({ color: colHex, transparent: true, opacity: 0.6 });
    if (cfg.color === "accent") accentMats.push(haloMat);
    else if (cfg.color === "violet") violetMats.push(haloMat);
    else inkMats.push(haloMat);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.009, 10, 32), haloMat);
    mesh.add(halo);

    satOrbitGroup.add(mesh);
    interactiveMeshes.push(mesh, hit);
    satellites.push({ mesh, halo, baseAngle: cfg.angle, mode: cfg.mode });
  });
  pivot.add(satOrbitGroup);

  // Kinetic shockwave ring on clicks/mode transitions
  const shockMat = new THREE.MeshBasicMaterial({
    color: palette.accent,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  });
  accentMats.push(shockMat);
  const shockRing = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.03, 64), shockMat);
  shockRing.rotation.x = -Math.PI / 2;
  pivot.add(shockRing);
  let shockProgress = 1.0;

  const triggerShock = () => {
    shockProgress = 0.0;
  };

  // Interactive Modes + Explode + Zoom + Projection
  const MODES = {
    observe: { key: "observe", rotX: 0.24, camY: 0.85, focusY: -0.35, speed: 0.34 },
    design: { key: "design", rotX: 0.14, camY: 1.25, focusY: -0.05, speed: 0.26 },
    build: { key: "build", rotX: 0.08, camY: 1.75, focusY: 0.3, speed: 0.42 },
  };
  let activeMode = MODES.observe;
  let exploded = false;
  let zoomFactor = 1.0;

  const setExploded = (nextState) => {
    exploded = nextState;
    triggerShock();
    window.dispatchEvent(new CustomEvent("portfolio:heroexplodechange", { detail: { exploded } }));
    window.dispatchEvent(new CustomEvent("portfolio:pulse", { detail: { x: 0.7, y: 0.55 } }));
  };

  window.addEventListener("portfolio:heromode", (e) => {
    const m = MODES[e.detail?.mode];
    if (m) {
      activeMode = m;
      triggerShock();
    }
  });

  window.addEventListener("portfolio:heroexplode", (e) => {
    const next = typeof e.detail?.exploded === "boolean" ? e.detail.exploded : !exploded;
    setExploded(next);
  });

  window.addEventListener("portfolio:heroprojection", (e) => {
    projectionMode = e.detail?.projection === "isometric" ? "isometric" : "perspective";
    activeCam = projectionMode === "isometric" ? orthoCam : perspCam;
    if (projectionMode === "isometric") {
      drag.rotX = 0.54;
      drag.rotY = 0.785;
    }
    triggerShock();
  });

  window.addEventListener("portfolio:herozoom", (e) => {
    const delta = Number(e.detail?.delta || 0);
    zoomFactor = Math.max(0.76, Math.min(1.38, zoomFactor + delta));
  });

  // Pointer drag + click Raycaster
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2(-9, -9);
  let hoveredHit = null;

  const drag = {
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    velX: 0,
    velY: 0,
    rotX: 0.22,
    rotY: 0.48,
  };
  const hover = { x: 0, y: 0, inside: false };

  const updatePointerNdc = (e) => {
    const rect = wrap.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ry = (e.clientY - rect.top) / Math.max(1, rect.height);
    hover.x = (rx - 0.5) * 2;
    hover.y = (ry - 0.5) * 2;
    pointerNdc.set(rx * 2 - 1, -(ry * 2 - 1));
  };

  wrap.addEventListener("pointerdown", (e) => {
    if (!is3DEnabled()) return;
    updatePointerNdc(e);
    drag.active = true;
    drag.moved = false;
    drag.startX = drag.lastX = e.clientX;
    drag.startY = drag.lastY = e.clientY;
    wrap.classList.add("is-dragging");
    wrap.setPointerCapture?.(e.pointerId);
  });

  wrap.addEventListener("pointermove", (e) => {
    hover.inside = true;
    updatePointerNdc(e);
    if (!drag.active) return;
    const dx = e.clientX - drag.lastX;
    const dy = e.clientY - drag.lastY;
    if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 5) drag.moved = true;
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    drag.velY = dx * 0.0085;
    drag.velX = dy * 0.0075;
    drag.rotY += drag.velY;
    drag.rotX = Math.max(-0.55, Math.min(1.1, drag.rotX + drag.velX));
  });

  wrap.addEventListener("pointerleave", () => {
    hover.inside = false;
    hoveredHit = null;
    wrap.classList.remove("is-hovering-node");
    if (hoverBadgeEl) hoverBadgeEl.hidden = true;
  });

  const endDrag = (e) => {
    if (drag.active && !drag.moved && is3DEnabled()) {
      updatePointerNdc(e);
      raycaster.setFromCamera(pointerNdc, activeCam);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      if (hits.length > 0) {
        const meta = hits[0].object.userData;
        if (meta?.mode) {
          window.dispatchEvent(new CustomEvent("portfolio:selectheromode", { detail: { mode: meta.mode } }));
        }
      }
    }
    drag.active = false;
    wrap.classList.remove("is-dragging");
  };
  wrap.addEventListener("pointerup", endDrag);
  wrap.addEventListener("pointercancel", () => {
    drag.active = false;
    wrap.classList.remove("is-dragging");
  });

  let aspect = 1;
  const updateProjectionBounds = () => {
    const frustumH = (exploded ? 6.4 : 5.75) / zoomFactor;
    const frustumW = frustumH * aspect;
    orthoCam.left = -frustumW / 2;
    orthoCam.right = frustumW / 2;
    orthoCam.top = frustumH / 2;
    orthoCam.bottom = -frustumH / 2;
    orthoCam.updateProjectionMatrix();
  };

  const resize = () => {
    const rect = wrap.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    aspect = w / h;
    perspCam.aspect = aspect;
    perspCam.updateProjectionMatrix();
    updateProjectionBounds();
    renderer.setSize(w, h, false);
  };
  new ResizeObserver(resize).observe(wrap);
  resize();

  let visible = true;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      (entries) => {
        visible = entries[0].isIntersecting;
      },
      { threshold: 0.02 },
    ).observe(wrap);
  }

  const applyTheme = () => {
    const p = getPalette();
    ambient.intensity = p.ambientIntensity + 0.08;
    keyLight.color.setHex(p.keyLight);
    rimAccent.color.setHex(p.accent);
    rimViolet.color.setHex(p.violet);
    underLight.color.setHex(p.accent);

    surfaceMats.forEach((m) => {
      m.color.setHex(p.surface);
      if ("metalness" in m) m.metalness = p.metalness * 0.72;
      if ("roughness" in m) m.roughness = p.roughness + 0.05;
    });
    accentMats.forEach((m) => {
      m.color?.setHex(p.accent);
      m.emissive?.setHex(p.accent);
    });
    violetMats.forEach((m) => {
      m.color?.setHex(p.violet);
      m.emissive?.setHex(p.violet);
    });
    gridMats.forEach((m) => m.color?.setHex(p.gridLine));
    inkMats.forEach((m) => {
      m.color?.setHex(p.ink);
      m.emissive?.setHex(p.ink);
    });
    refreshSpriteRegistry(labelRegistry);
  };

  let telemetryTimer = 0;

  return {
    applyTheme,
    render(elapsed, dt) {
      if (!visible) return;
      const mScale = getMotionScale();

      if (!drag.active) {
        drag.rotY += drag.velY + dt * activeMode.speed * 0.42 * mScale;
        drag.rotX += drag.velX;
        drag.velX *= 0.92;
        drag.velY *= 0.92;
        if (projectionMode === "perspective") {
          drag.rotX += (activeMode.rotX + hover.y * 0.1 - drag.rotX) * Math.min(1, dt * 2.4);
        }
      }

      pivot.rotation.y = drag.rotY;
      pivot.rotation.x = drag.rotX;

      // Explode / Assemble vertical layer choreography
      const targetUiY = exploded ? 1.48 : activeMode.key === "build" ? 1.04 : 0.88;
      const targetApiY = exploded ? 0.02 : -0.06;
      const targetOpsY = exploded ? -1.42 : activeMode.key === "observe" ? -1.16 : -1.04;

      uiLayer.position.y += (targetUiY - uiLayer.position.y) * Math.min(1, dt * 5.5);
      apiLayer.position.y += (targetApiY - apiLayer.position.y) * Math.min(1, dt * 5.5);
      opsLayer.position.y += (targetOpsY - opsLayer.position.y) * Math.min(1, dt * 5.5);

      // Show crisp 3D layer badges prominently when Exploded or matching active mode
      uiBadge.material.opacity += ((exploded || activeMode.key === "build" ? 0.96 : 0.34) - uiBadge.material.opacity) * Math.min(1, dt * 6);
      apiBadge.material.opacity += ((exploded || activeMode.key === "design" ? 0.96 : 0.34) - apiBadge.material.opacity) * Math.min(1, dt * 6);
      opsBadge.material.opacity += ((exploded || activeMode.key === "observe" ? 0.96 : 0.34) - opsBadge.material.opacity) * Math.min(1, dt * 6);

      // Highlight focused tier emissive
      screenGlassMat.emissiveIntensity += ((activeMode.key === "build" ? 0.24 : 0.04) - screenGlassMat.emissiveIntensity) * Math.min(1, dt * 5);
      apiCore.material.emissiveIntensity += ((activeMode.key === "design" ? 0.26 : 0.05) - apiCore.material.emissiveIntensity) * Math.min(1, dt * 5);
      dbDiscMat.emissiveIntensity += ((activeMode.key === "observe" ? 0.26 : 0.04) - dbDiscMat.emissiveIntensity) * Math.min(1, dt * 5);

      authShield.rotation.z = elapsed * 0.55;
      rotaryRing.rotation.y = elapsed * 0.22;
      rotaryDrums.forEach((d, idx) => {
        d.rotation.x = elapsed * (1.8 + (idx % 3) * 0.35);
      });

      // Vertical full-stack data bus pulses
      busPulses.forEach((bp) => {
        const t = (elapsed * 0.34 + bp.offset) % 1;
        const y = bp.isUp ? -1.15 + t * 2.25 : 1.1 - t * 2.25;
        bp.orb.position.set(bp.x, y, bp.z);
      });

      // Orbiting 3-phase satellites along tilted plane
      satellites.forEach((s) => {
        const a = s.baseAngle + elapsed * 0.28;
        const r = 2.26;
        const lx = Math.cos(a) * r;
        const ly = Math.sin(a) * r;
        // Map onto tilted ring plane
        const v = new THREE.Vector3(lx, ly, 0);
        v.applyEuler(satRing.rotation);
        s.mesh.position.copy(v);
        s.halo.lookAt(activeCam.position);
        const targetS = activeMode.key === s.mode ? 1.48 : 1.0;
        s.halo.scale.x += (targetS - s.halo.scale.x) * Math.min(1, dt * 6);
        s.halo.scale.y = s.halo.scale.x;
      });

      if (shockProgress < 1.0) {
        shockProgress = Math.min(1.0, shockProgress + dt * 1.6);
        const eased = 1 - Math.pow(1 - shockProgress, 3);
        shockRing.scale.setScalar(0.9 + eased * 2.1);
        shockMat.opacity = (1 - shockProgress) * 0.65;
      } else {
        shockMat.opacity = 0;
      }

      if (hover.inside && !drag.active) {
        raycaster.setFromCamera(pointerNdc, activeCam);
        const hits = raycaster.intersectObjects(interactiveMeshes, false);
        const nextHit = hits.length > 0 ? hits[0].object.userData : null;
        if (nextHit !== hoveredHit) {
          hoveredHit = nextHit;
          wrap.classList.toggle("is-hovering-node", Boolean(hoveredHit));
          if (hoverBadgeEl) {
            if (hoveredHit?.label) {
              hoverBadgeEl.textContent = hoveredHit.label;
              hoverBadgeEl.hidden = false;
            } else {
              hoverBadgeEl.hidden = true;
            }
          }
        }
      }

      const targetCamZ = (exploded ? 9.6 : 8.55) / zoomFactor;
      perspCam.position.z += (targetCamZ - perspCam.position.z) * Math.min(1, dt * 4);
      perspCam.position.y += (activeMode.camY - perspCam.position.y) * Math.min(1, dt * 3);
      perspCam.lookAt(0, activeMode.focusY * 0.45, 0);
      orthoCam.lookAt(0, 0, 0);
      updateProjectionBounds();

      telemetryTimer += dt;
      if (telemetryEl && telemetryTimer >= 0.12) {
        telemetryTimer = 0;
        const degY = (((Math.round((drag.rotY * 180) / Math.PI) % 360) + 360) % 360)
          .toString()
          .padStart(3, "0");
        const degX = Math.round((drag.rotX * 180) / Math.PI);
        const projTag = projectionMode === "isometric" ? "ISO" : "3D";
        telemetryEl.textContent = `${projTag} · ${exploded ? "EXPLODED" : "STACKED"} · θ ${degY}° · φ ${degX >= 0 ? "+" : ""}${degX}°`;
      }

      renderer.render(scene, activeCam);
    },
  };
}

/* ==========================================================================
   3. Visual & Accurate 3D Architecture + Operational Workflow Projection (#arch-canvas)
      - Pattern 01: Decoupled Vue 3 SPA + Axios + Laravel Sanctum + Services + Relational DB
      - Pattern 02: Operational Monolith CodeIgniter 3 MVC + Session/4 Roles + MySQL
      - Pattern 03: PT AKM Operational Workflow (Raw Wood -> 8 Rotary Machines -> Shift Log -> Spreadsheet)
      - Distinct sculpted 3D icons per component, directional 3D arrowheads,
        camera auto-focus on clicked node, Perspective / Isometric / Plan projections,
        zoom controls, live floating hover tooltip, and animated "Trace flow" traversal
   ========================================================================== */
function initArchScene(canvas) {
  const wrap = canvas.parentElement;
  const renderer = createRenderer(canvas);
  const scene = new THREE.Scene();

  const perspCam = new THREE.PerspectiveCamera(36, 2, 0.1, 120);
  perspCam.position.set(0, 3.6, 9.6);
  const orthoCam = new THREE.OrthographicCamera(-6.5, 6.5, 3.4, -3.4, 0.1, 120);
  orthoCam.position.set(0, 4.4, 11.5);
  let activeCam = perspCam;
  let projMode = "perspective"; // 'perspective' | 'isometric' | 'plan'
  let zoomFactor = 1.0;

  const palette = getPalette();
  const hoverTipEl = document.querySelector("#arch-hover-tooltip");

  const ambient = new THREE.AmbientLight(0xffffff, palette.ambientIntensity + 0.14);
  scene.add(ambient);

  const dirLight = new THREE.DirectionalLight(palette.keyLight, 2.15);
  dirLight.position.set(6, 10, 7);
  scene.add(dirLight);

  const accentLight = new THREE.PointLight(palette.accent, 4.8, 24, 1.35);
  accentLight.position.set(-4.5, 3.5, 4.5);
  scene.add(accentLight);

  const violetLight = new THREE.PointLight(palette.violet, 4.4, 24, 1.35);
  violetLight.position.set(4.5, 2.5, -3.5);
  scene.add(violetLight);

  const rootGroup = new THREE.Group();
  scene.add(rootGroup);

  const createGrid = (p) => {
    const g = new THREE.GridHelper(15, 30, p.accent, p.gridLine);
    g.position.y = -1.24;
    g.material.transparent = true;
    g.material.opacity = 0.25;
    return g;
  };
  let baseGrid = createGrid(palette);
  rootGroup.add(baseGrid);

  // Sliding selection ring below focused 3D node
  const focusRingMat = new THREE.MeshBasicMaterial({
    color: palette.accent,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
  });
  const focusRing = new THREE.Mesh(new THREE.RingGeometry(0.8, 0.92, 56), focusRingMat);
  focusRing.rotation.x = -Math.PI / 2;
  focusRing.position.set(0, -1.19, -0.2);
  rootGroup.add(focusRing);

  const labelRegistry = [];
  const themedEdgeMaterials = [];
  const themedSurfaceMaterials = [];
  const themedAccentMaterials = [focusRingMat];
  const themedVioletMaterials = [];
  const themedAmberMaterials = [];

  const nodesById = new Map();
  const interactiveMeshes = [];

  const registerNode = (id, pattern, title, sub, group, hitMesh, mat, basePos, ringRadius = 0.9) => {
    hitMesh.userData = { nodeId: id, pattern, title, sub };
    interactiveMeshes.push(hitMesh);
    nodesById.set(id, {
      id,
      pattern,
      title,
      sub,
      group,
      mat,
      baseY: basePos.y,
      basePos: basePos.clone(),
      ringRadius,
      pulse: 0,
    });
  };

  const makeMaterial = (isAlt = false, emissiveHex = palette.accent, opacity = 0.94) => {
    const m = new THREE.MeshPhysicalMaterial({
      color: isAlt ? palette.surfaceAlt : palette.surface,
      emissive: emissiveHex,
      emissiveIntensity: 0.0,
      metalness: palette.metalness * 0.68,
      roughness: palette.roughness + 0.06,
      clearcoat: 0.78,
      transparent: opacity < 1,
      opacity,
    });
    themedSurfaceMaterials.push(m);
    return m;
  };

  const addWireEdges = (mesh, geom, isAccent = false) => {
    const em = new THREE.LineBasicMaterial({
      color: isAccent ? palette.accent : palette.gridLine,
      transparent: true,
      opacity: isAccent ? 0.92 : 0.62,
    });
    if (isAccent) themedAccentMaterials.push(em);
    else themedEdgeMaterials.push(em);
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geom), em));
  };

  const addDirectionalConduit = (parent, curve, isReq = true) => {
    const mat = new THREE.MeshBasicMaterial({
      color: isReq ? palette.accent : palette.violet,
      transparent: true,
      opacity: isReq ? 0.34 : 0.28,
    });
    if (isReq) themedAccentMaterials.push(mat);
    else themedVioletMaterials.push(mat);
    parent.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 64, isReq ? 0.024 : 0.018, 8, false), mat));

    // Add 3 sculpted 3D directional arrowheads along the conduit
    const coneMat = new THREE.MeshBasicMaterial({
      color: isReq ? palette.accent : palette.violet,
      transparent: true,
      opacity: 0.72,
    });
    if (isReq) themedAccentMaterials.push(coneMat);
    else themedVioletMaterials.push(coneMat);
    [0.24, 0.52, 0.78].forEach((t) => {
      const pt = curve.getPointAt(t);
      const tan = curve.getTangentAt(t).normalize();
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 12), coneMat);
      cone.position.copy(pt);
      cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
      parent.add(cone);
    });
  };

  const buildDatabasePedestal = (platters = 3) => {
    const g = new THREE.Group();
    const mat = makeMaterial(true, palette.violet);
    const ringMat = new THREE.MeshBasicMaterial({ color: palette.violet, transparent: true, opacity: 0.88 });
    themedVioletMaterials.push(ringMat);
    const coreMat = new THREE.MeshBasicMaterial({ color: palette.accent, transparent: true, opacity: 0.5 });
    themedAccentMaterials.push(coreMat);

    // Central luminous relational key column
    const keyCol = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, platters * 0.36, 16), coreMat);
    g.add(keyCol);

    for (let i = 0; i < platters; i += 1) {
      const y = -((platters - 1) * 0.38) / 2 + i * 0.38;
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.24, 32), mat);
      cyl.position.y = y;
      g.add(cyl);
      const trim = new THREE.Mesh(new THREE.TorusGeometry(0.69, 0.015, 10, 48), ringMat);
      trim.rotation.x = Math.PI / 2;
      trim.position.y = y + 0.1;
      g.add(trim);
    }
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.5, 16), new THREE.MeshBasicMaterial({ visible: false }));
    g.add(hit);
    return { group: g, hit, mat };
  };

  /* ========================================================================
     PATTERN 01: OMNICHANNEL AI HUB (WHATSAPP AUTO-REPLY, MULTIMODAL GEMINI & MCP)
     Live production architecture deployed on apicustom.irwansyah-saja.id
     ======================================================================== */
  const omnichannelGroup = new THREE.Group();
  const oCoords = [
    new THREE.Vector3(-4.6, 0.08, 0.48),
    new THREE.Vector3(-2.3, -0.06, 0.14),
    new THREE.Vector3(0.0, 0.24, -0.24),
    new THREE.Vector3(2.3, 0.08, 0.14),
    new THREE.Vector3(4.6, 0.0, 0.48),
  ];

  const accentStripMat = new THREE.MeshBasicMaterial({ color: palette.accent });
  const violetStripMat = new THREE.MeshBasicMaterial({ color: palette.violet });
  themedAccentMaterials.push(accentStripMat);
  themedVioletMaterials.push(violetStripMat);

  // 1. WhatsApp & Social DM — Sculpted Mobile Chat Frame + Image & Voice Note Waveform Bars
  const waDmG = new THREE.Group();
  const waDmMat = makeMaterial(false, palette.accent, 0.94);
  const phoneGeo = new THREE.BoxGeometry(0.92, 1.44, 0.14);
  const phoneBody = new THREE.Mesh(phoneGeo, waDmMat);
  addWireEdges(phoneBody, phoneGeo, false);
  const msgBubble1 = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.22, 0.06), accentStripMat);
  msgBubble1.position.set(-0.06, 0.36, 0.11);
  const msgBubble2 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.3, 0.06), makeMaterial(true));
  msgBubble2.position.set(0.08, -0.02, 0.12);
  addWireEdges(msgBubble2, new THREE.BoxGeometry(0.56, 0.3, 0.06), true);
  // Voice Note equalizer bars (OGG/Opus audio)
  [-0.22, -0.11, 0, 0.11, 0.22].forEach((bx, idx) => {
    const bh = idx % 2 === 0 ? 0.14 : 0.26;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, bh, 0.05), violetStripMat);
    bar.position.set(bx, -0.4, 0.11);
    waDmG.add(bar);
  });
  waDmG.add(phoneBody, msgBubble1, msgBubble2);
  const waDmHit = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.65, 0.7), new THREE.MeshBasicMaterial({ visible: false }));
  waDmG.add(waDmHit);
  waDmG.position.copy(oCoords[0]);
  registerNode("wa_dm", "omnichannel", "WhatsApp & Social DM", "Text · Image · VN · @lid", waDmG, waDmHit, waDmMat, oCoords[0], 0.96);

  // 2. Baileys v7 QR Bridge / Meta Cloud Webhook — Dual-Method Connection Gateway + QR Matrix
  const waBridgeG = new THREE.Group();
  const waBridgeMat = makeMaterial(true, palette.accent);
  const bridgeSlabGeo = new THREE.BoxGeometry(1.16, 0.88, 0.56);
  const bridgeSlab = new THREE.Mesh(bridgeSlabGeo, waBridgeMat);
  addWireEdges(bridgeSlab, bridgeSlabGeo, true);
  waBridgeG.add(bridgeSlab);
  // 3x3 sculpted QR matrix tiles on front face representing Linked Devices QR pairing
  for (let qr = 0; qr < 3; qr += 1) {
    for (let qc = 0; qc < 3; qc += 1) {
      if ((qr + qc) % 2 === 0 || (qr === 1 && qc === 1)) {
        const tile = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.16, 0.05),
          qr === 1 && qc === 1 ? violetStripMat : accentStripMat,
        );
        tile.position.set(-0.26 + qc * 0.26, 0.22 - qr * 0.22, 0.31);
        waBridgeG.add(tile);
      }
    }
  }
  const hmacRail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.32, 14), violetStripMat);
  hmacRail.rotation.z = Math.PI / 2;
  hmacRail.position.set(0, -0.54, 0);
  waBridgeG.add(hmacRail);
  const waBridgeHit = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.25, 0.88), new THREE.MeshBasicMaterial({ visible: false }));
  waBridgeG.add(waBridgeHit);
  waBridgeG.position.copy(oCoords[1]);
  registerNode("wa_bridge", "omnichannel", "Baileys QR / Cloud API", "Linked Devices · HMAC · DM Filter", waBridgeG, waBridgeHit, waBridgeMat, oCoords[1], 0.92);

  // 3. FastAPI Hub + SQLite WAL — Fortified Octagonal Core + Dual Security Rings + WAL Platters
  const fastApiG = new THREE.Group();
  const fastApiMat = makeMaterial(true, palette.accent);
  const hubCoreGeo = new THREE.CylinderGeometry(0.76, 0.86, 1.28, 8);
  const hubCore = new THREE.Mesh(hubCoreGeo, fastApiMat);
  hubCore.position.y = 0.18;
  addWireEdges(hubCore, hubCoreGeo, true);
  fastApiG.add(hubCore);

  // Persistent SQLite WAL dual storage rings beneath FastAPI orchestrator
  for (let w = 0; w < 2; w += 1) {
    const walDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.16, 28), makeMaterial(false, palette.violet));
    walDisc.position.y = -0.62 - w * 0.22;
    const walTrim = new THREE.Mesh(new THREE.TorusGeometry(0.73, 0.015, 10, 44), violetStripMat);
    walTrim.rotation.x = Math.PI / 2;
    walTrim.position.y = -0.56 - w * 0.22;
    fastApiG.add(walDisc, walTrim);
  }

  const omniShieldOuter = new THREE.Mesh(
    new THREE.TorusGeometry(1.16, 0.02, 12, 6),
    new THREE.MeshBasicMaterial({ color: palette.accent, transparent: true, opacity: 0.8 }),
  );
  omniShieldOuter.rotation.x = Math.PI * 0.44;
  omniShieldOuter.position.y = 0.16;
  const omniShieldInner = new THREE.Mesh(
    new THREE.TorusGeometry(0.96, 0.016, 12, 6),
    new THREE.MeshBasicMaterial({ color: palette.violet, transparent: true, opacity: 0.72 }),
  );
  omniShieldInner.rotation.x = -Math.PI * 0.36;
  omniShieldInner.position.y = 0.16;
  themedAccentMaterials.push(omniShieldOuter.material);
  themedVioletMaterials.push(omniShieldInner.material);
  fastApiG.add(omniShieldOuter, omniShieldInner);

  const fastApiHit = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 2.0, 16), new THREE.MeshBasicMaterial({ visible: false }));
  fastApiG.add(fastApiHit);
  fastApiG.position.copy(oCoords[2]);
  registerNode("fastapi_hub", "omnichannel", "FastAPI + SQLite WAL", "Nginx HTTP/2 · 16-Turn Memory", fastApiG, fastApiHit, fastApiMat, oCoords[2], 1.22);

  // 4. Gemini Multimodal AI — Sculpted Octahedral Neural Core + Circuit Breaker Gyro Ring
  const geminiG = new THREE.Group();
  const geminiMat = makeMaterial(false, palette.violet, 0.94);
  const neuralGeo = new THREE.OctahedronGeometry(0.72, 0);
  const neuralCore = new THREE.Mesh(neuralGeo, geminiMat);
  addWireEdges(neuralCore, neuralGeo, true);
  const neuralGyro = new THREE.Mesh(
    new THREE.TorusGeometry(0.94, 0.018, 12, 48),
    new THREE.MeshBasicMaterial({ color: palette.violet, transparent: true, opacity: 0.78 }),
  );
  neuralGyro.rotation.x = Math.PI * 0.32;
  const neuralAccentRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.84, 0.014, 12, 48),
    new THREE.MeshBasicMaterial({ color: palette.accent, transparent: true, opacity: 0.7 }),
  );
  neuralAccentRing.rotation.y = Math.PI * 0.25;
  themedVioletMaterials.push(neuralGyro.material);
  themedAccentMaterials.push(neuralAccentRing.material);
  geminiG.add(neuralCore, neuralGyro, neuralAccentRing);
  const geminiHit = new THREE.Mesh(new THREE.SphereGeometry(1.05, 16, 16), new THREE.MeshBasicMaterial({ visible: false }));
  geminiG.add(geminiHit);
  geminiG.position.copy(oCoords[3]);
  registerNode("gemini_ai", "omnichannel", "Gemini Multimodal AI", "Image · OGG Audio · Circuit Breaker", geminiG, geminiHit, geminiMat, oCoords[3], 1.05);

  // 5. Live Reply, Web Control Center & 14-Tool MCP — Triple-Channel Operations Array
  const waOpsG = new THREE.Group();
  const waOpsMat = makeMaterial(true, palette.accent);
  for (let i = -1; i <= 1; i += 1) {
    const chGeo = new THREE.BoxGeometry(0.34, 1.12 - Math.abs(i) * 0.14, 0.84);
    const ch = new THREE.Mesh(chGeo, waOpsMat);
    ch.position.x = i * 0.44;
    addWireEdges(ch, chGeo, i === 0);
    const indicator = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.07, 0.05),
      i === 0 ? accentStripMat : violetStripMat,
    );
    indicator.position.set(i * 0.44, 0.34 - Math.abs(i) * 0.06, 0.44);
    waOpsG.add(ch, indicator);
  }
  const waOpsHit = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.32, 1.02), new THREE.MeshBasicMaterial({ visible: false }));
  waOpsG.add(waOpsHit);
  waOpsG.position.copy(oCoords[4]);
  registerNode("wa_ops", "omnichannel", "Reply, Web UI & MCP", "reply_jid · 14 MCP Tools · Traffic", waOpsG, waOpsHit, waOpsMat, oCoords[4], 1.02);

  omnichannelGroup.add(waDmG, waBridgeG, fastApiG, geminiG, waOpsG);

  [
    ["WhatsApp DM", "TEXT · IMAGE · VN · @LID", oCoords[0], 1.34, "default"],
    ["QR / Cloud API", "BAILEYS V7 · HMAC · FILTER", oCoords[1], 1.14, "default"],
    ["FastAPI + WAL", "NGINX HTTP/2 · 16-TURN MEM", oCoords[2], 1.62, "accent"],
    ["Gemini AI", "MULTIMODAL · FALLBACK", oCoords[3], 1.34, "violet"],
    ["Reply & MCP", "WEB UI · 14 TOOLS · OAUTH", oCoords[4], 1.28, "default"],
  ].forEach(([t, s, pos, yOff, kind]) => {
    const sp = createSpriteBadge(labelRegistry, t, s, kind, 2.08, 0.58);
    sp.position.set(pos.x, pos.y + yOff, pos.z);
    omnichannelGroup.add(sp);
  });

  const omniReqCurve = new THREE.CatmullRomCurve3(
    oCoords.map((v, i) => new THREE.Vector3(v.x, v.y + (i === 2 ? 0.34 : 0.16), v.z + 0.24)),
  );
  const omniResCurve = new THREE.CatmullRomCurve3(
    [...oCoords].reverse().map((v) => new THREE.Vector3(v.x, v.y - 0.36, v.z - 0.24)),
  );
  addDirectionalConduit(omnichannelGroup, omniReqCurve, true);
  addDirectionalConduit(omnichannelGroup, omniResCurve, false);

  const packetMatReq = new THREE.MeshBasicMaterial({ color: palette.accent });
  const packetMatRes = new THREE.MeshBasicMaterial({ color: palette.violet });
  themedAccentMaterials.push(packetMatReq);
  themedVioletMaterials.push(packetMatRes);

  const omniPackets = [];
  for (let i = 0; i < 6; i += 1) {
    const isReq = i < 3;
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 16), isReq ? packetMatReq : packetMatRes);
    omnichannelGroup.add(mesh);
    omniPackets.push({ mesh, curve: isReq ? omniReqCurve : omniResCurve, offset: (i % 3) / 3, speed: isReq ? 0.24 : 0.21 });
  }
  rootGroup.add(omnichannelGroup);

  /* ========================================================================
     PATTERN 02: DECOUPLED VUE 3 SPA + AXIOS + LARAVEL SANCTUM + SERVICES + DB
     ======================================================================== */
  const decoupledGroup = new THREE.Group();
  decoupledGroup.visible = false;
  const dCoords = [
    new THREE.Vector3(-4.5, 0.08, 0.5),
    new THREE.Vector3(-2.3, -0.1, 0.15),
    new THREE.Vector3(0.0, 0.24, -0.25),
    new THREE.Vector3(2.3, 0.05, 0.12),
    new THREE.Vector3(4.5, -0.02, 0.48),
  ];

  // 1. Vue 3 SPA — Sculpted 3D Browser Window + Floating Component Cards
  const vueG = new THREE.Group();
  const vueMat = makeMaterial(false, palette.accent, 0.92);
  const browserBody = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.02, 0.12), vueMat);
  addWireEdges(browserBody, new THREE.BoxGeometry(1.5, 1.02, 0.12), false);
  vueG.add(browserBody);
  // Top window bar + 3 floating Vue UI cards in front of window
  const winHeader = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.11, 0.05), accentStripMat);
  winHeader.position.set(0, 0.38, 0.09);
  const vueCard1 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.56, 0.06), violetStripMat);
  vueCard1.position.set(-0.46, -0.05, 0.14);
  const vueCard2 = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.07), makeMaterial(true));
  vueCard2.position.set(0.22, 0.1, 0.16);
  addWireEdges(vueCard2, new THREE.BoxGeometry(0.76, 0.24, 0.07), true);
  const vueCard3 = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.07), makeMaterial(true));
  vueCard3.position.set(0.22, -0.22, 0.14);
  addWireEdges(vueCard3, new THREE.BoxGeometry(0.76, 0.24, 0.07), false);
  const vueStand = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.55), vueMat);
  vueStand.position.set(0, -0.62, 0);
  vueG.add(winHeader, vueCard1, vueCard2, vueCard3, vueStand);
  const vueHit = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.4, 0.9), new THREE.MeshBasicMaterial({ visible: false }));
  vueG.add(vueHit);
  vueG.position.copy(dCoords[0]);
  registerNode("vue", "decoupled", "Vue 3 SPA", "Presentation tier", vueG, vueHit, vueMat, dCoords[0], 1.0);

  // 2. Axios HTTP — Sculpted Twin-Rail Transport Bridge + JSON Token Ring
  const axiosG = new THREE.Group();
  const axiosMat = makeMaterial(true, palette.accent);
  const bridgeCore = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.34, 0.62), axiosMat);
  addWireEdges(bridgeCore, new THREE.BoxGeometry(1.12, 0.34, 0.62), false);
  const railTop = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.24, 14), accentStripMat);
  railTop.rotation.z = Math.PI / 2;
  railTop.position.set(0, 0.24, 0.16);
  const railBot = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.24, 14), violetStripMat);
  railBot.rotation.z = Math.PI / 2;
  railBot.position.set(0, -0.24, -0.16);
  axiosG.add(bridgeCore, railTop, railBot);
  const axiosHit = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.85, 0.85), new THREE.MeshBasicMaterial({ visible: false }));
  axiosG.add(axiosHit);
  axiosG.position.copy(dCoords[1]);
  registerNode("axios", "decoupled", "Axios HTTP", "REST transport", axiosG, axiosHit, axiosMat, dCoords[1], 0.8);

  // 3. Laravel API + Sanctum — Fortified Octagonal Gateway Portal + Dual Rotating Auth Shields
  const laravelG = new THREE.Group();
  const laravelMat = makeMaterial(true, palette.accent);
  const pillarGeo = new THREE.CylinderGeometry(0.76, 0.88, 1.52, 8);
  const gatewayPillar = new THREE.Mesh(pillarGeo, laravelMat);
  addWireEdges(gatewayPillar, pillarGeo, true);
  laravelG.add(gatewayPillar);

  const sanctumOuter = new THREE.Mesh(
    new THREE.TorusGeometry(1.14, 0.02, 12, 6),
    new THREE.MeshBasicMaterial({ color: palette.accent, transparent: true, opacity: 0.78 }),
  );
  sanctumOuter.rotation.x = Math.PI * 0.44;
  const sanctumInner = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.016, 12, 6),
    new THREE.MeshBasicMaterial({ color: palette.violet, transparent: true, opacity: 0.72 }),
  );
  sanctumInner.rotation.x = -Math.PI * 0.36;
  themedAccentMaterials.push(sanctumOuter.material);
  themedVioletMaterials.push(sanctumInner.material);
  laravelG.add(sanctumOuter, sanctumInner);

  const laravelHit = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 1.75, 16), new THREE.MeshBasicMaterial({ visible: false }));
  laravelG.add(laravelHit);
  laravelG.position.copy(dCoords[2]);
  registerNode("laravel", "decoupled", "Laravel 10 API", "Sanctum Bearer Auth", laravelG, laravelHit, laravelMat, dCoords[2], 1.18);

  // 4. Backend Services + PHPUnit — Triple-Blade Vertical Application Compute Rack
  const svcG = new THREE.Group();
  const svcMat = makeMaterial(false, palette.accent);
  for (let i = -1; i <= 1; i += 1) {
    const bladeGeo = new THREE.BoxGeometry(0.32, 1.12, 0.88);
    const blade = new THREE.Mesh(bladeGeo, svcMat);
    blade.position.x = i * 0.42;
    addWireEdges(blade, bladeGeo, i === 0);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.05), i === 0 ? accentStripMat : violetStripMat);
    led.position.set(i * 0.42, 0.38, 0.46);
    svcG.add(blade, led);
  }
  const svcHit = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.3, 1.05), new THREE.MeshBasicMaterial({ visible: false }));
  svcG.add(svcHit);
  svcG.position.copy(dCoords[3]);
  registerNode("services", "decoupled", "PHP Services", "Logic & PHPUnit 10", svcG, svcHit, svcMat, dCoords[3], 0.96);

  // 5. Relational Database Pedestal
  const db1 = buildDatabasePedestal(3);
  db1.group.position.copy(dCoords[4]);
  registerNode("database", "decoupled", "Relational DB", "Normalized storage", db1.group, db1.hit, db1.mat, dCoords[4], 0.98);

  decoupledGroup.add(vueG, axiosG, laravelG, svcG, db1.group);

  [
    ["Vue 3 SPA", "PRESENTATION UI", dCoords[0], 1.24, "default"],
    ["Axios HTTP", "BEARER TRANSPORT", dCoords[1], 1.02, "default"],
    ["Laravel API", "SANCTUM · OPENAPI", dCoords[2], 1.56, "accent"],
    ["PHP Services", "LOGIC · PHPUNIT 10", dCoords[3], 1.26, "default"],
    ["Database", "RELATIONAL DATA", dCoords[4], 1.28, "violet"],
  ].forEach(([t, s, pos, yOff, kind]) => {
    const sp = createSpriteBadge(labelRegistry, t, s, kind, 2.02, 0.56);
    sp.position.set(pos.x, pos.y + yOff, pos.z);
    decoupledGroup.add(sp);
  });

  const reqCurve1 = new THREE.CatmullRomCurve3(
    dCoords.map((v, i) => new THREE.Vector3(v.x, v.y + (i === 2 ? 0.32 : 0.14), v.z + 0.22)),
  );
  const resCurve1 = new THREE.CatmullRomCurve3(
    [...dCoords].reverse().map((v) => new THREE.Vector3(v.x, v.y - 0.36, v.z - 0.24)),
  );
  addDirectionalConduit(decoupledGroup, reqCurve1, true);
  addDirectionalConduit(decoupledGroup, resCurve1, false);

  const decoupledPackets = [];
  for (let i = 0; i < 6; i += 1) {
    const isReq = i < 3;
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.078, 16, 16), isReq ? packetMatReq : packetMatRes);
    decoupledGroup.add(mesh);
    decoupledPackets.push({ mesh, curve: isReq ? reqCurve1 : resCurve1, offset: (i % 3) / 3, speed: isReq ? 0.22 : 0.19 });
  }
  rootGroup.add(decoupledGroup);

  /* ========================================================================
     PATTERN 02: CODEIGNITER 3 + MYSQL OPERATIONAL MONOLITH
     ======================================================================== */
  const monolithGroup = new THREE.Group();
  monolithGroup.visible = false;

  // Single deployable glass-wireframe monolith boundary enclosure
  const shellGeo = new THREE.BoxGeometry(3.85, 2.55, 2.25);
  const shellEdgeMat = new THREE.LineBasicMaterial({ color: palette.accent, transparent: true, opacity: 0.72 });
  themedAccentMaterials.push(shellEdgeMat);
  const shellWire = new THREE.LineSegments(new THREE.EdgesGeometry(shellGeo), shellEdgeMat);
  shellWire.position.set(-1.35, 0.16, 0);
  monolithGroup.add(shellWire);

  // Top Deck: AdminLTE / jQuery Server-Rendered UI Deck with sculpted monitor strip
  const uiDeckG = new THREE.Group();
  const uiDeckMat = makeMaterial(false, palette.accent);
  const uiSlabGeo = new THREE.BoxGeometry(3.25, 0.26, 1.72);
  const uiSlab = new THREE.Mesh(uiSlabGeo, uiDeckMat);
  addWireEdges(uiSlab, uiSlabGeo, false);
  const uiSidebar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.12, 1.48), violetStripMat);
  uiSidebar.position.set(-1.18, 0.18, 0);
  const uiGridA = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.1, 0.65), accentStripMat);
  uiGridA.position.set(-0.18, 0.17, -0.36);
  const uiGridB = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.1, 0.65), makeMaterial(true));
  uiGridB.position.set(0.95, 0.17, -0.36);
  const uiTable = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.08, 0.62), makeMaterial(true));
  uiTable.position.set(0.38, 0.16, 0.42);
  uiDeckG.add(uiSlab, uiSidebar, uiGridA, uiGridB, uiTable);
  const uiDeckHit = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.52, 1.8), new THREE.MeshBasicMaterial({ visible: false }));
  uiDeckG.add(uiDeckHit);
  const uiDeckPos = new THREE.Vector3(-1.35, 0.94, 0);
  uiDeckG.position.copy(uiDeckPos);
  registerNode("adminlte", "monolith", "AdminLTE + jQuery", "Server-rendered browser UI", uiDeckG, uiDeckHit, uiDeckMat, uiDeckPos, 1.9);

  // Middle Deck: CodeIgniter 3 MVC Core (3 distinct interlocking M · V · C modules!)
  const mvcDeckG = new THREE.Group();
  const mvcDeckMat = makeMaterial(true, palette.accent);
  [-1.02, 0, 1.02].forEach((xOff, idx) => {
    const modGeo = new THREE.BoxGeometry(0.9, 0.44, 1.56);
    const mod = new THREE.Mesh(modGeo, mvcDeckMat);
    mod.position.x = xOff;
    addWireEdges(mod, modGeo, idx === 1);
    const badgeBar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.07, 0.08), idx === 1 ? accentStripMat : violetStripMat);
    badgeBar.position.set(xOff, 0, 0.8);
    mvcDeckG.add(mod, badgeBar);
  });
  const mvcHit = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.56, 1.75), new THREE.MeshBasicMaterial({ visible: false }));
  mvcDeckG.add(mvcHit);
  const mvcPos = new THREE.Vector3(-1.35, 0.18, 0);
  mvcDeckG.position.copy(mvcPos);
  registerNode("codeigniter", "monolith", "CodeIgniter 3 MVC", "Models · Views · Controllers", mvcDeckG, mvcHit, mvcDeckMat, mvcPos, 1.9);

  // Bottom Deck: Session Auth + 4 Distinct Role Gate Portals (Admin, Promosi, Manager, Staff)
  const rolesDeckG = new THREE.Group();
  const rolesMat = makeMaterial(false, palette.accent);
  const rolesBaseGeo = new THREE.BoxGeometry(3.25, 0.24, 1.72);
  const rolesBase = new THREE.Mesh(rolesBaseGeo, rolesMat);
  addWireEdges(rolesBase, rolesBaseGeo, false);
  rolesDeckG.add(rolesBase);

  for (let r = 0; r < 4; r += 1) {
    const x = -1.14 + r * 0.76;
    const portal = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.38), r === 0 ? accentStripMat : violetStripMat);
    portal.position.set(x, 0.22, 0.44);
    rolesDeckG.add(portal);
  }
  const rolesHit = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.62, 1.8), new THREE.MeshBasicMaterial({ visible: false }));
  rolesDeckG.add(rolesHit);
  const rolesPos = new THREE.Vector3(-1.35, -0.62, 0);
  rolesDeckG.position.copy(rolesPos);
  registerNode("roles", "monolith", "Session + 4 Roles", "Admin · Promosi · Manager · Staff", rolesDeckG, rolesHit, rolesMat, rolesPos, 1.9);

  monolithGroup.add(uiDeckG, mvcDeckG, rolesDeckG);

  // MySQL 4-platter relational pedestal
  const db2 = buildDatabasePedestal(4);
  db2.group.scale.setScalar(1.16);
  const db2Pos = new THREE.Vector3(3.1, -0.02, 0);
  db2.group.position.copy(db2Pos);
  registerNode("mysql", "monolith", "MySQL Database", "Direct MVC persistence", db2.group, db2.hit, db2.mat, db2Pos, 1.2);
  monolithGroup.add(db2.group);

  const monoBoundaryLabel = createSpriteBadge(labelRegistry, "CodeIgniter 3 Monolith", "ADMINLTE · MVC · 4 ROLE GATES", "accent", 2.65, 0.68);
  monoBoundaryLabel.position.set(-1.35, 2.05, 0);
  monolithGroup.add(monoBoundaryLabel);

  const monoDbLabel = createSpriteBadge(labelRegistry, "MySQL", "RELATIONAL STORAGE", "violet", 2.05, 0.56);
  monoDbLabel.position.set(3.1, 1.65, 0);
  monolithGroup.add(monoDbLabel);

  const monoReqCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.35, 0.95, 0.35),
    new THREE.Vector3(-0.1, 0.24, 0.4),
    new THREE.Vector3(1.35, 0.32, 0.35),
    new THREE.Vector3(3.1, 0.25, 0.15),
  ]);
  const monoResCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(3.1, -0.35, -0.15),
    new THREE.Vector3(1.3, -0.46, -0.38),
    new THREE.Vector3(-0.35, -0.58, -0.28),
    new THREE.Vector3(-1.35, 0.85, -0.25),
  ]);
  addDirectionalConduit(monolithGroup, monoReqCurve, true);
  addDirectionalConduit(monolithGroup, monoResCurve, false);

  const monoPackets = [];
  for (let i = 0; i < 6; i += 1) {
    const isReq = i < 3;
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 16), isReq ? packetMatReq : packetMatRes);
    monolithGroup.add(mesh);
    monoPackets.push({ mesh, curve: isReq ? monoReqCurve : monoResCurve, offset: (i % 3) / 3, speed: 0.25 });
  }
  rootGroup.add(monolithGroup);

  /* ========================================================================
     PATTERN 03: PT AKM OPERATIONAL WORKFLOW (8 ROTARY MACHINES -> SPREADSHEET)
     Clearly modeled as an existing operational workflow (NOT completed software)
     ======================================================================== */
  const opsGroup = new THREE.Group();
  opsGroup.visible = false;

  const amberMat = new THREE.MeshStandardMaterial({
    color: palette.amber,
    emissive: palette.amber,
    emissiveIntensity: 0.28,
    roughness: 0.36,
    metalness: 0.35,
  });
  themedAmberMaterials.push(amberMat);

  // 1. Raw Material / Peeled Wood & Waiting Stock Intake Stack
  const intakeG = new THREE.Group();
  const intakeMat = makeMaterial(false, palette.amber);
  const intakeDeck = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.16, 1.56), intakeMat);
  addWireEdges(intakeDeck, new THREE.BoxGeometry(1.48, 0.16, 1.56), false);
  intakeG.add(intakeDeck);
  // Layered cylindrical wood logs awaiting rotary processing
  const logOffsets = [
    [-0.36, 0.22], [0, 0.22], [0.36, 0.22],
    [-0.18, 0.5], [0.18, 0.5],
    [0, 0.78],
  ];
  logOffsets.forEach(([lx, ly]) => {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.24, 16), amberMat);
    log.rotation.x = Math.PI / 2;
    log.position.set(lx, ly, 0);
    intakeG.add(log);
  });
  const intakeHit = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.2, 1.7), new THREE.MeshBasicMaterial({ visible: false }));
  intakeHit.position.y = 0.35;
  intakeG.add(intakeHit);
  const intakePos = new THREE.Vector3(-4.2, -0.25, 0.2);
  intakeG.position.copy(intakePos);
  registerNode("intake", "operations", "Wood Intake & Stock", "Peeled wood awaiting rotary", intakeG, intakeHit, intakeMat, intakePos, 1.15);

  // 2. Eight Rotary Machines (2 x 4 Industrial Shop-Floor Array!)
  const rotaryG = new THREE.Group();
  const rotaryFloorMat = makeMaterial(true, palette.accent);
  const floorPlateGeo = new THREE.BoxGeometry(3.45, 0.14, 2.35);
  const floorPlate = new THREE.Mesh(floorPlateGeo, rotaryFloorMat);
  addWireEdges(floorPlate, floorPlateGeo, true);
  rotaryG.add(floorPlate);

  const shopRotaryDrums = [];
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      const mx = -1.16 + col * 0.77;
      const mz = row === 0 ? -0.56 : 0.56;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.64), makeMaterial(false));
      frame.position.set(mx, 0.25, mz);
      addWireEdges(frame, new THREE.BoxGeometry(0.56, 0.36, 0.64), false);
      const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.52, 16), accentStripMat);
      roller.rotation.z = Math.PI / 2;
      roller.position.set(mx, 0.46, mz);
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), violetStripMat);
      led.position.set(mx + 0.2, 0.52, mz + 0.24);
      rotaryG.add(frame, roller, led);
      shopRotaryDrums.push(roller);
    }
  }
  const rotaryHit = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.0, 2.5), new THREE.MeshBasicMaterial({ visible: false }));
  rotaryHit.position.y = 0.35;
  rotaryG.add(rotaryHit);
  const rotaryPos = new THREE.Vector3(-0.35, -0.25, 0);
  rotaryG.position.copy(rotaryPos);
  registerNode("rotaries", "operations", "8 Rotary Machines", "Shift input/output & grades", rotaryG, rotaryHit, rotaryFloorMat, rotaryPos, 2.05);

  // 3. Shift Recording & Spreadsheet Reconciliation Matrix (Current Workflow — Not Completed Software)
  const sheetG = new THREE.Group();
  const sheetMat = makeMaterial(false, palette.violet, 0.92);
  const sheetBoardGeo = new THREE.BoxGeometry(1.92, 1.24, 0.1);
  const sheetBoard = new THREE.Mesh(sheetBoardGeo, sheetMat);
  sheetBoard.rotation.x = -0.22;
  addWireEdges(sheetBoard, sheetBoardGeo, false);
  sheetG.add(sheetBoard);

  // 3 x 4 sculpted glowing spreadsheet cells representing manual shift sheets & formula reconciliation
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      const cellMat = r === 0 ? accentStripMat : (r + c) % 3 === 0 ? violetStripMat : amberMat;
      const cell = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.06), cellMat);
      cell.position.set(-0.63 + c * 0.42, 0.34 - r * 0.32, 0.08 + r * 0.07);
      cell.rotation.x = -0.22;
      sheetG.add(cell);
    }
  }
  const sheetHit = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.45, 0.9), new THREE.MeshBasicMaterial({ visible: false }));
  sheetG.add(sheetHit);
  const sheetPos = new THREE.Vector3(3.85, 0.22, 0.18);
  sheetG.position.copy(sheetPos);
  registerNode("spreadsheet", "operations", "Shift & Spreadsheet", "Operational records & reconciliation", sheetG, sheetHit, sheetMat, sheetPos, 1.28);

  opsGroup.add(intakeG, rotaryG, sheetG);

  [
    ["Wood Intake", "STOCK WAITING ROTARY", intakePos, 1.68, "default"],
    ["8 Rotary Machines", "PT AKM PRODUCTION FLOOR", rotaryPos, 1.82, "accent"],
    ["Spreadsheet Log", "OPERATIONAL RECONCILIATION", sheetPos, 1.56, "violet"],
  ].forEach(([t, s, pos, yOff, kind]) => {
    const sp = createSpriteBadge(labelRegistry, t, s, kind, 2.38, 0.64);
    sp.position.set(pos.x, pos.y + yOff, pos.z);
    opsGroup.add(sp);
  });

  const opsFwdCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.2, 0.18, 0.2),
    new THREE.Vector3(-2.3, 0.22, 0.12),
    new THREE.Vector3(-0.35, 0.28, 0.08),
    new THREE.Vector3(1.75, 0.35, 0.16),
    new THREE.Vector3(3.85, 0.36, 0.22),
  ]);
  const opsAuditCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(3.85, -0.35, -0.22),
    new THREE.Vector3(1.7, -0.45, -0.32),
    new THREE.Vector3(-0.35, -0.42, -0.25),
    new THREE.Vector3(-4.2, -0.38, -0.18),
  ]);
  addDirectionalConduit(opsGroup, opsFwdCurve, true);
  addDirectionalConduit(opsGroup, opsAuditCurve, false);

  const opsPackets = [];
  for (let i = 0; i < 6; i += 1) {
    const isReq = i < 3;
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 16), isReq ? packetMatReq : packetMatRes);
    opsGroup.add(mesh);
    opsPackets.push({ mesh, curve: isReq ? opsFwdCurve : opsAuditCurve, offset: (i % 3) / 3, speed: 0.22 });
  }
  rootGroup.add(opsGroup);

  // User-triggered trace burst orb
  const traceOrbMat = new THREE.MeshBasicMaterial({ color: palette.accent });
  themedAccentMaterials.push(traceOrbMat);
  const traceOrb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 20), traceOrbMat);
  traceOrb.visible = false;
  rootGroup.add(traceOrb);

  let activePattern = "omnichannel";
  let selectedNodeId = "fastapi_hub";
  let hoveredNodeId = null;

  const trace = { running: false, progress: 0, phase: "req", lastStep: -1 };
  const camFocus = { x: 0, targetX: 0 };

  const selectNode = (id, notifyUI = true, focusCamera = true) => {
    if (!nodesById.has(id)) return;
    selectedNodeId = id;
    const n = nodesById.get(id);
    n.pulse = 1.0;
    if (focusCamera) {
      camFocus.targetX = n.basePos.x * 0.42;
    }
    if (notifyUI) {
      window.dispatchEvent(new CustomEvent("portfolio:archnodechange", { detail: { nodeId: id } }));
    }
  };

  window.addEventListener("portfolio:archpattern", (e) => {
    const next = e.detail?.pattern;
    activePattern =
      next === "decoupled" || next === "monolith" || next === "operations" ? next : "omnichannel";
    omnichannelGroup.visible = activePattern === "omnichannel";
    decoupledGroup.visible = activePattern === "decoupled";
    monolithGroup.visible = activePattern === "monolith";
    opsGroup.visible = activePattern === "operations";
    trace.running = false;
    traceOrb.visible = false;
    camFocus.targetX = 0;
    const defaultNode =
      activePattern === "omnichannel"
        ? "fastapi_hub"
        : activePattern === "decoupled"
          ? "laravel"
          : activePattern === "monolith"
            ? "codeigniter"
            : "rotaries";
    selectNode(defaultNode, true, false);
  });

  window.addEventListener("portfolio:archnodeselect", (e) => {
    if (e.detail?.nodeId) selectNode(e.detail.nodeId, false, true);
  });

  window.addEventListener("portfolio:archprojection", (e) => {
    const p = e.detail?.projection;
    projMode = p === "isometric" || p === "plan" ? p : "perspective";
    activeCam = projMode === "perspective" ? perspCam : orthoCam;
    if (projMode === "plan") {
      view.targetRotX = 1.08;
      view.targetRotY = 0;
      camFocus.targetX = 0;
    } else if (projMode === "isometric") {
      view.targetRotX = 0.42;
      view.targetRotY = -0.58;
    } else {
      view.targetRotX = 0.16;
      view.targetRotY = -0.22;
    }
  });

  window.addEventListener("portfolio:archzoom", (e) => {
    const delta = Number(e.detail?.delta || 0);
    zoomFactor = Math.max(0.75, Math.min(1.45, zoomFactor + delta));
  });

  window.addEventListener("portfolio:archtrace", () => {
    trace.running = true;
    trace.progress = 0;
    trace.phase = "req";
    trace.lastStep = -1;
    camFocus.targetX = 0;
    traceOrb.visible = true;
    window.dispatchEvent(new CustomEvent("portfolio:pulse", { detail: { x: 0.5, y: 0.5 } }));
  });

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2(-9, -9);
  const view = {
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    rotY: -0.22,
    targetRotY: -0.22,
    rotX: 0.16,
    targetRotX: 0.16,
    inside: false,
  };

  window.addEventListener("portfolio:archreset", () => {
    view.targetRotY = -0.22;
    view.targetRotX = 0.16;
    camFocus.targetX = 0;
    zoomFactor = 1.0;
    projMode = "perspective";
    activeCam = perspCam;
  });

  const updateNdc = (e) => {
    const rect = wrap.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ry = (e.clientY - rect.top) / Math.max(1, rect.height);
    pointerNdc.set(rx * 2 - 1, -(ry * 2 - 1));
    if (hoverTipEl && !hoverTipEl.hidden) {
      hoverTipEl.style.left = `${Math.min(rect.width - 140, Math.max(12, e.clientX - rect.left + 14))}px`;
      hoverTipEl.style.top = `${Math.max(12, e.clientY - rect.top - 42)}px`;
    }
  };

  const getActiveMeshes = () => interactiveMeshes.filter((m) => m.userData.pattern === activePattern);

  wrap.addEventListener("pointerdown", (e) => {
    if (!is3DEnabled()) return;
    updateNdc(e);
    view.active = true;
    view.moved = false;
    view.startX = view.lastX = e.clientX;
    view.startY = view.lastY = e.clientY;
    wrap.classList.add("is-dragging");
    wrap.setPointerCapture?.(e.pointerId);
  });

  wrap.addEventListener("pointermove", (e) => {
    view.inside = true;
    updateNdc(e);
    if (!view.active) return;
    const dx = e.clientX - view.lastX;
    const dy = e.clientY - view.lastY;
    if (Math.hypot(e.clientX - view.startX, e.clientY - view.startY) > 5) view.moved = true;
    view.lastX = e.clientX;
    view.lastY = e.clientY;
    view.targetRotY += dx * 0.008;
    view.targetRotX = Math.max(-0.35, Math.min(1.18, view.targetRotX + dy * 0.006));
  });

  wrap.addEventListener("pointerleave", () => {
    view.inside = false;
    hoveredNodeId = null;
    wrap.classList.remove("is-hovering-node");
    if (hoverTipEl) hoverTipEl.hidden = true;
  });

  const endDrag = (e) => {
    if (view.active && !view.moved && is3DEnabled()) {
      updateNdc(e);
      raycaster.setFromCamera(pointerNdc, activeCam);
      const hits = raycaster.intersectObjects(getActiveMeshes(), false);
      if (hits.length > 0 && hits[0].object.userData?.nodeId) {
        selectNode(hits[0].object.userData.nodeId, true, true);
      }
    }
    view.active = false;
    wrap.classList.remove("is-dragging");
  };
  wrap.addEventListener("pointerup", endDrag);
  wrap.addEventListener("pointercancel", () => {
    view.active = false;
    wrap.classList.remove("is-dragging");
  });

  let aspect = 2;
  const updateOrtho = () => {
    const h = 6.2 / zoomFactor;
    const w = h * aspect;
    orthoCam.left = -w / 2;
    orthoCam.right = w / 2;
    orthoCam.top = h / 2;
    orthoCam.bottom = -h / 2;
    orthoCam.updateProjectionMatrix();
  };

  const resize = () => {
    const rect = wrap.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    aspect = w / h;
    perspCam.aspect = aspect;
    perspCam.updateProjectionMatrix();
    updateOrtho();
    renderer.setSize(w, h, false);
  };
  new ResizeObserver(resize).observe(wrap);
  resize();

  let visible = false;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      (entries) => {
        visible = entries[0].isIntersecting;
      },
      { threshold: 0.02 },
    ).observe(wrap);
  } else {
    visible = true;
  }

  const applyTheme = () => {
    const p = getPalette();
    ambient.intensity = p.ambientIntensity + 0.14;
    dirLight.color.setHex(p.keyLight);
    accentLight.color.setHex(p.accent);
    violetLight.color.setHex(p.violet);
    themedSurfaceMaterials.forEach((m) => {
      m.color.setHex(p.surface);
      m.metalness = p.metalness * 0.68;
      m.roughness = p.roughness + 0.06;
    });
    themedEdgeMaterials.forEach((m) => m.color.setHex(p.gridLine));
    themedAccentMaterials.forEach((m) => m.color.setHex(p.accent));
    themedVioletMaterials.forEach((m) => m.color.setHex(p.violet));
    themedAmberMaterials.forEach((m) => {
      m.color.setHex(p.amber);
      m.emissive?.setHex(p.amber);
    });

    rootGroup.remove(baseGrid);
    baseGrid.geometry.dispose();
    baseGrid.material.dispose();
    baseGrid = createGrid(p);
    rootGroup.add(baseGrid);
    refreshSpriteRegistry(labelRegistry);
  };

  const orders = {
    omnichannel: ["wa_dm", "wa_bridge", "fastapi_hub", "gemini_ai", "wa_ops"],
    decoupled: ["vue", "axios", "laravel", "services", "database"],
    monolith: ["adminlte", "codeigniter", "roles", "mysql"],
    operations: ["intake", "rotaries", "spreadsheet"],
  };

  return {
    applyTheme,
    render(elapsed, dt) {
      if (!visible) return;
      const mScale = getMotionScale();

      if (!view.active && projMode === "perspective") {
        view.targetRotY += Math.sin(elapsed * 0.32) * dt * 0.024 * mScale;
      }
      view.rotY += (view.targetRotY - view.rotY) * Math.min(1, dt * 6);
      view.rotX += (view.targetRotX - view.rotX) * Math.min(1, dt * 6);
      rootGroup.rotation.y = view.rotY;
      rootGroup.rotation.x = view.rotX;

      // Smooth camera pan toward focused 3D component
      camFocus.x += (camFocus.targetX - camFocus.x) * Math.min(1, dt * 4.5);
      const targetZ = 9.8 / zoomFactor;
      perspCam.position.x = camFocus.x;
      perspCam.position.z += (targetZ - perspCam.position.z) * Math.min(1, dt * 4.5);
      perspCam.lookAt(camFocus.x * 0.65, 0.05, 0);
      orthoCam.position.x = camFocus.x;
      orthoCam.lookAt(camFocus.x * 0.65, 0.05, 0);
      updateOrtho();

      // Live raycast hover + floating tooltip
      if (view.inside && !view.active) {
        raycaster.setFromCamera(pointerNdc, activeCam);
        const hits = raycaster.intersectObjects(getActiveMeshes(), false);
        const hitMeta = hits.length > 0 ? hits[0].object.userData : null;
        const nextHover = hitMeta?.nodeId || null;
        if (nextHover !== hoveredNodeId) {
          hoveredNodeId = nextHover;
          wrap.classList.toggle("is-hovering-node", Boolean(hoveredNodeId));
          if (hoverTipEl) {
            if (hitMeta) {
              hoverTipEl.innerHTML = `<strong>${hitMeta.title}</strong><span>${hitMeta.sub} · Click to inspect</span>`;
              hoverTipEl.hidden = false;
            } else {
              hoverTipEl.hidden = true;
            }
          }
        }
      }

      // Live trace traversal simulation
      if (trace.running) {
        trace.progress += dt * (trace.phase === "req" ? 0.42 : 0.5);
        const curve =
          activePattern === "omnichannel"
            ? trace.phase === "req"
              ? omniReqCurve
              : omniResCurve
            : activePattern === "decoupled"
              ? trace.phase === "req"
                ? reqCurve1
                : resCurve1
              : activePattern === "monolith"
                ? trace.phase === "req"
                  ? monoReqCurve
                  : monoResCurve
                : trace.phase === "req"
                  ? opsFwdCurve
                  : opsAuditCurve;
        const p = Math.min(1, trace.progress);
        curve.getPointAt(p, traceOrb.position);
        const pal = getPalette();
        traceOrbMat.color.setHex(trace.phase === "req" ? pal.accent : pal.violet);

        const order = orders[activePattern];
        const idx = Math.min(order.length - 1, Math.floor(p * order.length));
        const stepId = trace.phase === "req" ? order[idx] : order[order.length - 1 - idx];
        if (trace.lastStep !== `${trace.phase}:${stepId}`) {
          trace.lastStep = `${trace.phase}:${stepId}`;
          const n = nodesById.get(stepId);
          if (n) n.pulse = 1.0;
          window.dispatchEvent(
            new CustomEvent("portfolio:archtracestep", {
              detail: { pattern: activePattern, phase: trace.phase, nodeId: stepId },
            }),
          );
        }

        if (trace.progress >= 1) {
          if (trace.phase === "req") {
            trace.phase = "res";
            trace.progress = 0;
          } else {
            trace.running = false;
            traceOrb.visible = false;
            window.dispatchEvent(
              new CustomEvent("portfolio:archtracestep", {
                detail: { pattern: activePattern, phase: "done", nodeId: selectedNodeId },
              }),
            );
          }
        }
      }

      // Sliding selection ring + hover/pulse emphasis
      const selNode = nodesById.get(selectedNodeId);
      if (selNode && selNode.pattern === activePattern) {
        focusRing.visible = true;
        focusRing.position.x += (selNode.group.position.x - focusRing.position.x) * Math.min(1, dt * 8);
        focusRing.position.z += (selNode.group.position.z - focusRing.position.z) * Math.min(1, dt * 8);
        const rs = selNode.ringRadius + Math.sin(elapsed * 3.0) * 0.04;
        focusRing.scale.set(rs, rs, 1);
      } else {
        focusRing.visible = false;
      }

      nodesById.forEach((n) => {
        if (n.pattern !== activePattern) return;
        n.pulse = Math.max(0, n.pulse - dt * 1.45);
        const isSel = n.id === selectedNodeId;
        const isHov = n.id === hoveredNodeId;
        const lift = (isHov ? 0.14 : 0) + (isSel ? 0.07 : 0) + Math.sin(elapsed * 1.35 + n.basePos.x) * 0.025 * mScale;
        n.group.position.y += (n.baseY + lift - n.group.position.y) * Math.min(1, dt * 7);
        const targetGlow = n.pulse * 0.92 + (isHov ? 0.36 : 0) + (isSel ? 0.22 : 0);
        n.mat.emissiveIntensity += (targetGlow - n.mat.emissiveIntensity) * Math.min(1, dt * 8);
      });

      if (activePattern === "omnichannel") {
        omniShieldOuter.rotation.z = elapsed * 0.65;
        omniShieldInner.rotation.z = -elapsed * 0.5;
        neuralCore.rotation.y = elapsed * 0.55;
        neuralGyro.rotation.z = elapsed * 0.72;
        neuralAccentRing.rotation.x = -elapsed * 0.48;
        omniPackets.forEach((pkt) => {
          const t = (elapsed * pkt.speed + pkt.offset) % 1;
          pkt.curve.getPointAt(t, pkt.mesh.position);
        });
      } else if (activePattern === "decoupled") {
        sanctumOuter.rotation.z = elapsed * 0.65;
        sanctumInner.rotation.z = -elapsed * 0.5;
        decoupledPackets.forEach((pkt) => {
          const t = (elapsed * pkt.speed + pkt.offset) % 1;
          pkt.curve.getPointAt(t, pkt.mesh.position);
        });
      } else if (activePattern === "monolith") {
        monoPackets.forEach((pkt) => {
          const t = (elapsed * pkt.speed + pkt.offset) % 1;
          pkt.curve.getPointAt(t, pkt.mesh.position);
        });
      } else {
        shopRotaryDrums.forEach((drum, idx) => {
          drum.rotation.x = elapsed * (2.0 + (idx % 4) * 0.35);
        });
        opsPackets.forEach((pkt) => {
          const t = (elapsed * pkt.speed + pkt.offset) % 1;
          pkt.curve.getPointAt(t, pkt.mesh.position);
        });
      }

      renderer.render(scene, activeCam);
    },
  };
}

/* ==========================================================================
   Bootstrap & Lifecycle Coordinator
   ========================================================================== */
function bootstrap() {
  const bgCanvas = document.querySelector("#bg-canvas");
  const heroCanvas = document.querySelector("#hero-canvas");
  const archCanvas = document.querySelector("#arch-canvas");

  if (!bgCanvas || !heroCanvas || !archCanvas) return;

  const scenes = [];
  try {
    scenes.push(initAmbientScene(bgCanvas));
    scenes.push(initHeroScene(heroCanvas));
    scenes.push(initArchScene(archCanvas));
  } catch {
    root.dataset.webgl = "unavailable";
    return;
  }

  let rafId = 0;
  let lastTime = performance.now();
  let elapsed = 0;

  const tick = (now) => {
    rafId = 0;
    if (!is3DEnabled() || document.hidden) return;
    const rawDt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    elapsed += rawDt * getMotionScale();
    for (let i = 0; i < scenes.length; i += 1) {
      scenes[i].render(elapsed, rawDt);
    }
    rafId = window.requestAnimationFrame(tick);
  };

  const start = () => {
    if (!is3DEnabled() || document.hidden || rafId) return;
    lastTime = performance.now();
    rafId = window.requestAnimationFrame(tick);
  };

  const stop = () => {
    if (!rafId) return;
    window.cancelAnimationFrame(rafId);
    rafId = 0;
  };

  window.addEventListener("portfolio:themechange", () => {
    scenes.forEach((s) => s.applyTheme());
  });

  window.addEventListener("portfolio:3dchange", (e) => {
    if (e.detail?.enabled) start();
    else stop();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });

  start();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
} else {
  bootstrap();
}
