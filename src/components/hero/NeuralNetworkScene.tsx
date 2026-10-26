'use client';

import * as React from 'react';
import * as THREE from 'three';

/* ════════════════════════════════════════════════════════════════
   Tuning table — adjust density / speed / parallax / colors here
   ════════════════════════════════════════════════════════════════ */
const CFG = {
  nodes: { desktop: 240, mobile: 92 },       // node count per device class
  maxEdges: { desktop: 520, mobile: 200 },   // connection line cap
  maxConnectionsPerNode: 5,                  // prevents clumping
  linkDistance: { landscape: 5.0, portrait: 4.6 },
  pulses: { desktop: 18, mobile: 8 },        // traveling light pulses
  pulseSpeed: 0.45,                          // units of edge-length per second
  waveSpeed: 0.5,                            // organic deformation speed
  waveAmp: 0.32,                             // organic deformation strength
  driftSpeed: 0.05,                          // idle camera drift speed
  driftRange: { x: 0.7, y: 0.55 },           // idle drift amplitude
  parallax: { x: 1.15, y: 0.85 },            // pointer parallax amplitude
  lerp: { camera: 0.05, pointer: 0.06 },     // smoothing factors
  dprCap: { desktop: 2, mobile: 1.5 },       // device pixel ratio cap
  lineOpacity: { desktop: 0.17, mobile: 0.13 },
  pulseAlpha: 0.95,
  cameraZ: { landscape: 19.5, portrait: 22.5 },
  fov: 55,
  pointScale: 110,                           // gl_PointSize perspective factor
  /* Calm zone — elliptical keep-out area anchored over the hero content,
     so the network's visual interest lives around the sides/edges.
     Landscape: text sits left of center. Portrait: text is centered. */
  calm: {
    landscape: { x: -5.0, y: -0.2, rx: 7.6, ry: 4.4 },
    portrait: { x: 0.0, y: -0.3, rx: 5.4, ry: 4.9 },
    push: 1.35, // how strongly nodes inside the zone are displaced outward
  },
  /* Depth layers — near/mid/far bands (fractions of the cloud depth)
     give the scene strong perspective and parallax separation. */
  layers: {
    landscape: [
      { z0: -10.0, z1: -4.0, size: [0.9, 1.6] as const, dim: 0.42 },  // far
      { z0: -4.5, z1: 2.0, size: [1.2, 2.1] as const, dim: 0.68 },    // mid
      { z0: 1.5, z1: 9.0, size: [1.5, 2.5] as const, dim: 0.95 },     // near
    ],
    portrait: [
      { z0: -7.5, z1: -3.0, size: [0.8, 1.4] as const, dim: 0.4 },
      { z0: -3.5, z1: 1.5, size: [1.0, 1.9] as const, dim: 0.66 },
      { z0: 1.0, z1: 5.5, size: [1.3, 2.2] as const, dim: 0.92 },
    ],
  },
  /* Node palette — brand-first: violet #8456FC, cyan #30C0F0,
     electric blue #6090F0, teal #2EF0C8, ice. (r,g,b 0..1) */
  palette: [
    { c: [0.518, 0.337, 0.988] as const, w: 0.3 },  // brand violet  #8456FC
    { c: [0.188, 0.753, 0.941] as const, w: 0.3 },  // brand cyan    #30C0F0
    { c: [0.376, 0.565, 0.941] as const, w: 0.16 }, // electric blue #6090F0
    { c: [0.18, 0.94, 0.785] as const, w: 0.14 },   // teal          #2EF0C8
    { c: [0.72, 0.86, 1.0] as const, w: 0.1 },      // ice highlight
  ],
};

const isTouch = () => window.matchMedia('(pointer: coarse)').matches;

const NODE_VERT = /* glsl */ `
  uniform float uPixelRatio;
  attribute float aSize;
  attribute vec3 aColor;
  varying vec3 vColor;
  void main() {
    vColor = aColor;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(aSize * uPixelRatio * (110.0 / max(0.1, -mv.z)), 1.0, 56.0 * uPixelRatio);
    gl_Position = projectionMatrix * mv;
  }
`;

const NODE_FRAG = /* glsl */ `
  varying vec3 vColor;
  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    float a = smoothstep(0.5, 0.02, d);
    a = a * a;
    if (a < 0.003) discard;
    gl_FragColor = vec4(vColor, a);
  }
`;

class NeuralField {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private group: THREE.Group;
  private clock = new THREE.Clock();
  private canvas: HTMLCanvasElement;
  private nodeCount = 0;
  private edgeCount = 0;
  private edgesA: Int32Array = new Int32Array(0);
  private edgesB: Int32Array = new Int32Array(0);
  private base!: Float32Array;   // rest positions
  private cur!: Float32Array;    // animated positions
  private phase!: Float32Array;  // per-node motion phase
  private speed!: Float32Array;  // per-node motion speed
  private points!: THREE.Points;
  private lines!: THREE.LineSegments;
  private pulses: number[] = []; // edge index per pulse
  private pulseT: number[] = [];
  private pulseDelay: number[] = [];
  private pulseSpeed: Float32Array = new Float32Array(0);
  private pulseBase: Float32Array = new Float32Array(0);
  private pulsePoints!: THREE.Points;
  private raf = 0;
  private active = false;
  private visible = true;
  private destroyed = false;
  private reduced = false;
  private px = 0;
  private py = 0;
  private portrait = false;
  private mobile = false;
  private ro: ResizeObserver | null = null;
  private io: IntersectionObserver | null = null;
  private removeFns: Array<() => void> = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const width = canvas.parentElement?.clientWidth || window.innerWidth;
    const height = canvas.parentElement?.clientHeight || window.innerHeight;
    this.mobile = width < 768 || isTouch();
    this.portrait = height / width >= 1;

    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const dprCap = this.mobile ? CFG.dprCap.mobile : CFG.dprCap.desktop;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(CFG.fov, width / height, 0.1, 60);
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.rebuild();
    this.applySize(width, height);

    this.renderer.render(this.scene, this.camera);
    if (this.reduced) return; // one static frame, motionless

    /* ── pointer parallax (fine pointers only) ── */
    if (!isTouch()) {
      const onMove = (e: PointerEvent) => {
        this.px = (e.clientX / window.innerWidth - 0.5) * 2;
        this.py = (e.clientY / window.innerHeight - 0.5) * 2;
      };
      window.addEventListener('pointermove', onMove, { passive: true });
      this.removeFns.push(() => window.removeEventListener('pointermove', onMove));
    }

    /* ── resize (rebuild only when the layout class flips) ── */
    const parent = canvas.parentElement;
    if (parent && typeof ResizeObserver !== 'undefined') {
      let timer = 0;
      this.ro = new ResizeObserver((entries) => {
        const r = entries[0]?.contentRect;
        if (!r) return;
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          if (this.destroyed) return;
          const rePortrait = r.height / r.width >= 1;
          const reMobile = r.width < 768 || isTouch();
          this.applySize(r.width, r.height);
          if (rePortrait !== this.portrait || reMobile !== this.mobile) {
            this.portrait = rePortrait;
            this.mobile = reMobile;
            this.rebuild();
          }
        }, 150);
      });
      this.ro.observe(parent);
      this.removeFns.push(() => this.ro?.disconnect());
    }

    /* ── pause when the hero is offscreen or the tab is hidden ── */
    if (typeof IntersectionObserver !== 'undefined') {
      this.io = new IntersectionObserver(
        (es) => this.setActive(!!es[0]?.isIntersecting && !document.hidden),
        { rootMargin: '64px' }
      );
      this.io.observe(canvas.parentElement!);
      this.removeFns.push(() => this.io?.disconnect());
    }
    const onVis = () => this.setActive(this.visible && !document.hidden);
    document.addEventListener('visibilitychange', onVis);
    this.removeFns.push(() => document.removeEventListener('visibilitychange', onVis));

    /* ── free GPU work when the canvas is lost ── */
    const onLost = (e: Event) => {
      e.preventDefault();
      this.setActive(false);
    };
    canvas.addEventListener('webglcontextlost', onLost);
    this.removeFns.push(() => canvas.removeEventListener('webglcontextlost', onLost));
  }

  start() {
    if (this.destroyed) return;
    const canvas = this.canvas;
    canvas.style.opacity = '1';
    if (this.reduced) return;
    // First paint already happened in the constructor; kick the loop when seen.
    if (typeof IntersectionObserver === 'undefined') this.setActive(true);
    // IO will call setActive on its first callback (~immediately on mount).
  }

  private setActive(active: boolean) {
    if (this.destroyed) return;
    if (this.reduced) return; // static scene never loops
    if (active && !this.active) {
      this.active = true;
      this.clock.getDelta();
      if (!this.raf) this.raf = requestAnimationFrame(this.tick);
    } else if (!active && this.active) {
      this.active = false;
      if (this.raf) {
        cancelAnimationFrame(this.raf);
        this.raf = 0;
      }
    }
  }

  private applySize(w: number, h: number) {
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    const nodeMat = this.points?.material as THREE.ShaderMaterial | undefined;
    const uPixelRatio = nodeMat?.uniforms.uPixelRatio;
    if (uPixelRatio) {
      uPixelRatio.value = this.renderer.getPixelRatio();
    }
  }

  /** Pick a palette color by configured weights. */
  private pickColor(): readonly [number, number, number] {
    const r = Math.random();
    let acc = 0;
    for (const entry of CFG.palette) {
      acc += entry.w;
      if (r < acc) return entry.c;
    }
    return CFG.palette[0]!.c;
  }

  /** (Re)build node cloud + connections, portrait/landscape aware. */
  private rebuild() {
    if (this.points) {
      this.group.remove(this.points, this.lines, this.pulsePoints);
      this.points.geometry.dispose();
      (this.points.material as THREE.ShaderMaterial).dispose();
      this.lines.geometry.dispose();
      (this.lines.material as THREE.Material).dispose();
      this.pulsePoints.geometry.dispose();
      (this.pulsePoints.material as THREE.ShaderMaterial).dispose();
    }

    const portrait = this.portrait;
    // Cloud extents — wider than the viewport in landscape so the network
    // reaches the screen edges; taller in portrait for the same reason.
    const X = portrait ? 6.5 : 16.0;
    const Y = portrait ? 13.5 : 9.5;
    const layers = portrait ? CFG.layers.portrait : CFG.layers.landscape;
    const calm = portrait ? CFG.calm.portrait : CFG.calm.landscape;
    const LINK_D = portrait ? CFG.linkDistance.portrait : CFG.linkDistance.landscape;
    this.nodeCount = this.mobile ? CFG.nodes.mobile : CFG.nodes.desktop;
    const maxEdges = this.mobile ? CFG.maxEdges.mobile : CFG.maxEdges.desktop;

    /* ── node cloud: layered depth + calm center ── */
    this.base = new Float32Array(this.nodeCount * 3);
    this.cur = new Float32Array(this.nodeCount * 3);
    this.phase = new Float32Array(this.nodeCount);
    this.speed = new Float32Array(this.nodeCount);
    const colors = new Float32Array(this.nodeCount * 3);
    const sizes = new Float32Array(this.nodeCount);

    for (let i = 0; i < this.nodeCount; i++) {
      // Layer determines the z band, size range and brightness
      const layer = layers[Math.floor(Math.random() * layers.length)]!;
      const z = layer.z0 + Math.random() * (layer.z1 - layer.z0);

      // Triangular-ish distribution for organic density falloff
      const rx = (Math.random() + Math.random() + Math.random()) / 1.5 - 1;
      const ry = (Math.random() + Math.random() + Math.random()) / 1.5 - 1;
      let x = rx * X;
      let y = ry * Y;

      // Calm zone: displace nodes out of the ellipse over the hero content,
      // smoothly (no visible hole boundary). z stays — depth is preserved.
      const cdx = (x - calm.x) / calm.rx;
      const cdy = (y - calm.y) / calm.ry;
      const cd2 = cdx * cdx + cdy * cdy;
      if (cd2 < 1) {
        const inside = Math.sqrt(1 - cd2); // 1 at center → 0 at the rim
        let nx = x - calm.x;
        let ny = y - calm.y;
        if (Math.abs(nx) < 1e-3 && Math.abs(ny) < 1e-3) {
          const ang = Math.random() * Math.PI * 2;
          nx = Math.cos(ang);
          ny = Math.sin(ang);
        }
        const k = 1 + inside * CFG.calm.push * (0.6 + Math.random() * 0.4);
        x = calm.x + nx * k;
        y = calm.y + ny * k;
      }

      this.base[i * 3] = x;
      this.base[i * 3 + 1] = y;
      this.base[i * 3 + 2] = z;
      this.phase[i] = Math.random() * Math.PI * 2;
      this.speed[i] = 0.6 + Math.random() * 0.9;

      // color pick weighted toward the brand gradient (violet → cyan)
      const [cr, cg, cb] = this.pickColor();
      const dim = layer.dim * (0.68 + Math.random() * 0.32);
      colors[i * 3] = cr * dim;
      colors[i * 3 + 1] = cg * dim;
      colors[i * 3 + 2] = cb * dim;

      // ~9% hub nodes, brighter & larger (network "processors")
      const hub = Math.random() < 0.09;
      sizes[i] = hub
        ? layer.size[1] * 1.9 + Math.random() * layer.size[1] * 0.5
        : layer.size[0] + Math.random() * (layer.size[1] - layer.size[0]);
      if (hub) {
        colors[i * 3] = Math.min(1, colors[i * 3]! + 0.3);
        colors[i * 3 + 1] = Math.min(1, colors[i * 3 + 1]! + 0.3);
        colors[i * 3 + 2] = Math.min(1, colors[i * 3 + 2]! + 0.3);
      }
    }

    const nodeGeom = new THREE.BufferGeometry();
    nodeGeom.setAttribute('position', new THREE.BufferAttribute(this.cur, 3));
    nodeGeom.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    nodeGeom.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    const nodeMat = new THREE.ShaderMaterial({
      vertexShader: NODE_VERT,
      fragmentShader: NODE_FRAG,
      uniforms: { uPixelRatio: { value: this.renderer.getPixelRatio() } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(nodeGeom, nodeMat);
    this.points.frustumCulled = false;
    this.group.add(this.points);

    /* ── organic connections (distance + degree capped) ── */
    const aList: number[] = [];
    const bList: number[] = [];
    const deg = new Uint8Array(this.nodeCount);
    const maxDeg = CFG.maxConnectionsPerNode;
    const d2Max = LINK_D * LINK_D;
    outer: for (let i = 0; i < this.nodeCount; i++) {
      for (let j = i + 1; j < this.nodeCount; j++) {
        if (deg[i]! >= maxDeg || deg[j]! >= maxDeg) continue;
        const dx = this.base[i * 3]! - this.base[j * 3]!;
        const dy = this.base[i * 3 + 1]! - this.base[j * 3 + 1]!;
        const dz = this.base[i * 3 + 2]! - this.base[j * 3 + 2]!;
        if (dx * dx + dy * dy + dz * dz > d2Max) continue;
        aList.push(i);
        bList.push(j);
        deg[i] = (deg[i] ?? 0) + 1;
        deg[j] = (deg[j] ?? 0) + 1;
        if (aList.length >= maxEdges) break outer;
      }
    }
    this.edgeCount = aList.length;
    this.edgesA = Int32Array.from(aList);
    this.edgesB = Int32Array.from(bList);

    const linePos = new Float32Array(maxEdges * 6);
    const lineCol = new Float32Array(maxEdges * 6);
    for (let e = 0; e < this.edgeCount; e++) {
      const a = this.edgesA[e]! * 3;
      const b = this.edgesB[e]! * 3;
      for (let k = 0; k < 3; k++) {
        lineCol[e * 6 + k] = colors[a + k]! * 0.62;
        lineCol[e * 6 + 3 + k] = colors[b + k]! * 0.62;
      }
    }
    const lineGeom = new THREE.BufferGeometry();
    lineGeom.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
    lineGeom.setAttribute('color', new THREE.BufferAttribute(lineCol, 3));
    lineGeom.setDrawRange(0, this.edgeCount * 2);
    const lineMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: this.mobile ? CFG.lineOpacity.mobile : CFG.lineOpacity.desktop,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.lines = new THREE.LineSegments(lineGeom, lineMat);
    this.lines.frustumCulled = false;
    this.group.add(this.lines);

    /* ── traveling pulses along selected edges ── */
    const pulseCount = this.mobile ? CFG.pulses.mobile : CFG.pulses.desktop;
    const pulsePos = new Float32Array(pulseCount * 3);
    const pulseCol = new Float32Array(pulseCount * 3);
    const pulseSizes = new Float32Array(pulseCount).fill(2.6);
    this.pulseBase = new Float32Array(pulseCount * 3);
    this.pulseSpeed = new Float32Array(pulseCount);
    this.pulses = [];
    this.pulseT = [];
    this.pulseDelay = [];
    for (let p = 0; p < pulseCount; p++) {
      this.pulses.push(Math.floor(Math.random() * Math.max(1, this.edgeCount)));
      this.pulseT.push(Math.random());
      this.pulseDelay.push(Math.random() * 0.8);
      this.pulseSpeed[p] = CFG.pulseSpeed * (0.75 + Math.random() * 0.5);
      const src = CFG.palette[Math.random() < 0.5 ? 1 : Math.random() < 0.7 ? 3 : 0]!.c;
      this.pulseBase[p * 3] = src[0];
      this.pulseBase[p * 3 + 1] = src[1];
      this.pulseBase[p * 3 + 2] = src[2];
    }
    const pulseGeom = new THREE.BufferGeometry();
    pulseGeom.setAttribute('position', new THREE.BufferAttribute(pulsePos, 3));
    pulseGeom.setAttribute('aColor', new THREE.BufferAttribute(pulseCol, 3));
    pulseGeom.setAttribute('aSize', new THREE.BufferAttribute(pulseSizes, 1));
    const pulseMat = new THREE.ShaderMaterial({
      vertexShader: NODE_VERT,
      fragmentShader: NODE_FRAG,
      uniforms: { uPixelRatio: { value: this.renderer.getPixelRatio() } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.pulsePoints = new THREE.Points(pulseGeom, pulseMat);
    this.pulsePoints.frustumCulled = false;
    this.group.add(this.pulsePoints);

    this.camera.position.set(
      0,
      1.0,
      portrait ? CFG.cameraZ.portrait : CFG.cameraZ.landscape
    );
    this.camera.lookAt(0, 0, 0);
    this.updateFrame(0);
  }

  private updateFrame(dt: number) {
    const t = this.clock.elapsedTime * CFG.waveSpeed;
    const amp = CFG.waveAmp;

    // organic wave across nodes
    for (let i = 0; i < this.nodeCount; i++) {
      const p = this.phase[i]!;
      const s = this.speed[i]!;
      this.cur[i * 3] = this.base[i * 3]! + Math.sin(t * s + p) * amp;
      this.cur[i * 3 + 1] = this.base[i * 3 + 1]! + Math.cos(t * s * 0.9 + p * 1.7) * amp;
      this.cur[i * 3 + 2] = this.base[i * 3 + 2]! + Math.sin(t * s * 0.7 + p * 2.3) * amp * 0.8;
    }
    (this.points.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    // lines follow their endpoints
    const lp = (this.lines.geometry.attributes.position as THREE.BufferAttribute)
      .array as Float32Array;
    let w = 0;
    for (let e = 0; e < this.edgeCount; e++) {
      const a = this.edgesA[e]! * 3;
      const b = this.edgesB[e]! * 3;
      lp[w++] = this.cur[a]!;
      lp[w++] = this.cur[a + 1]!;
      lp[w++] = this.cur[a + 2]!;
      lp[w++] = this.cur[b]!;
      lp[w++] = this.cur[b + 1]!;
      lp[w++] = this.cur[b + 2]!;
    }
    (this.lines.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    // pulses travel along edges (with idle gaps)
    const pp = (this.pulsePoints.geometry.attributes.position as THREE.BufferAttribute)
      .array as Float32Array;
    const pcol = (this.pulsePoints.geometry.attributes.aColor as THREE.BufferAttribute)
      .array as Float32Array;
    const pulseCount = this.pulses.length;
    for (let p = 0; p < pulseCount; p++) {
      const idle = (this.pulseDelay[p] ?? 0) > 0;
      if (idle) this.pulseDelay[p] = this.pulseDelay[p]! - dt;
      if (idle || this.edgeCount === 0) {
        pcol[p * 3] = 0; pcol[p * 3 + 1] = 0; pcol[p * 3 + 2] = 0;
        continue;
      }
      this.pulseT[p] = (this.pulseT[p] ?? 0) + dt * (this.pulseSpeed[p] ?? CFG.pulseSpeed);
      if (this.pulseT[p]! >= 1) {
        // respawn on a fresh random edge after a short idle delay
        this.pulseT[p] = 0;
        this.pulseDelay[p] = Math.random() * 2.2;
        this.pulseSpeed[p] = CFG.pulseSpeed * (0.75 + Math.random() * 0.5);
        if (this.edgeCount > 0) {
          this.pulses[p] = Math.floor(Math.random() * this.edgeCount);
          const src = CFG.palette[Math.random() < 0.5 ? 1 : Math.random() < 0.7 ? 3 : 0]!.c;
          this.pulseBase[p * 3] = src[0];
          this.pulseBase[p * 3 + 1] = src[1];
          this.pulseBase[p * 3 + 2] = src[2];
        }
        pcol[p * 3] = 0; pcol[p * 3 + 1] = 0; pcol[p * 3 + 2] = 0;
        continue;
      }
      const tv = this.pulseT[p]!;
      const edgeIdx = this.pulses[p] !== undefined ? this.pulses[p]! : 0;
      const e0 = this.edgesA[edgeIdx]! * 3;
      const e1 = this.edgesB[edgeIdx]! * 3;
      pp[p * 3] = this.cur[e0]! + (this.cur[e1]! - this.cur[e0]!) * tv;
      pp[p * 3 + 1] = this.cur[e0 + 1]! + (this.cur[e1 + 1]! - this.cur[e0 + 1]!) * tv;
      pp[p * 3 + 2] = this.cur[e0 + 2]! + (this.cur[e1 + 2]! - this.cur[e0 + 2]!) * tv;
      const life = Math.sin(tv * Math.PI);
      pcol[p * 3] = this.pulseBase[p * 3]! * life * CFG.pulseAlpha;
      pcol[p * 3 + 1] = this.pulseBase[p * 3 + 1]! * life * CFG.pulseAlpha;
      pcol[p * 3 + 2] = this.pulseBase[p * 3 + 2]! * life * CFG.pulseAlpha;
    }
    (this.pulsePoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.pulsePoints.geometry.attributes.aColor as THREE.BufferAttribute).needsUpdate = true;

    // slow organic rotation drift of the whole network
    this.group.rotation.y = Math.sin(t * CFG.driftSpeed * 0.8) * 0.085;
    this.group.rotation.x = Math.cos(t * CFG.driftSpeed * 0.6) * 0.05;

    // camera: idle drift + pointer parallax (lerped, no state churn)
    const dx = Math.sin(this.clock.elapsedTime * CFG.driftSpeed) * CFG.driftRange.x + this.px * CFG.parallax.x;
    const dy = Math.cos(this.clock.elapsedTime * CFG.driftSpeed * 0.8) * CFG.driftRange.y - this.py * CFG.parallax.y;
    this.camera.position.x += (dx - this.camera.position.x) * CFG.lerp.camera;
    this.camera.position.y += (dy + 1.0 - this.camera.position.y) * CFG.lerp.camera;
    this.camera.lookAt(0, 0, 0);
  }

  private tick = () => {
    this.raf = 0;
    if (this.destroyed) return;
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.updateFrame(dt);
    this.renderer.render(this.scene, this.camera);
    if (this.active && !this.raf) this.raf = requestAnimationFrame(this.tick);
  };

  dispose() {
    this.destroyed = true;
    this.active = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    for (const fn of this.removeFns) fn();
    this.removeFns = [];
    this.group.clear();
    this.points.geometry.dispose();
    (this.points.material as THREE.Material).dispose();
    this.lines.geometry.dispose();
    (this.lines.material as THREE.Material).dispose();
    this.pulsePoints.geometry.dispose();
    (this.pulsePoints.material as THREE.Material).dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}

export default function NeuralNetworkScene() {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let field: NeuralField | null = null;
    try {
      field = new NeuralField(canvas);
    } catch {
      setFailed(true);
      return;
    }
    field.start();
    return () => field?.dispose();
  }, []);

  if (failed) return null;

  return (
    <canvas
      ref={canvasRef}
      className="h-full w-full opacity-0 transition-opacity duration-[1200ms]"
      style={{ pointerEvents: 'none' }}
      aria-hidden="true"
    />
  );
}
