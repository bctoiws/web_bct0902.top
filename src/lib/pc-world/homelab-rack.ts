import * as THREE from 'three';

export interface HomelabRackResult {
  group: THREE.Group;
  doorMeshes: THREE.Object3D[];
  toggleDoor: () => void;
  updateAnimation: (dt: number, elapsed: number, ceilingMix: number) => void;
  disposables: Array<{ dispose: () => void }>;
}

/**
 * Builds a 27U standing glass-door Homelab server rack with active
 * TX/RX port LEDs, Cat6 patch cables, Proxmox 2U node, 4-bay NAS, SBC tray, and UPS.
 */
export function createHomelabRack(): HomelabRackResult {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const W = 0.82;
  const H = 1.78;
  const D = 0.68;
  const T = 0.03;
  const FOOT_H = 0.05;

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x181a1f,
    roughness: 0.46,
    metalness: 0.72,
  });
  const darkInnerMat = new THREE.MeshStandardMaterial({
    color: 0x101216,
    roughness: 0.68,
    metalness: 0.35,
  });
  const faceplateMat = new THREE.MeshStandardMaterial({
    color: 0x22262e,
    roughness: 0.42,
    metalness: 0.6,
  });
  const railMat = new THREE.MeshStandardMaterial({
    color: 0x4b5563,
    roughness: 0.38,
    metalness: 0.8,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.25,
    metalness: 0.88,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    transparent: true,
    opacity: 0.12,
    roughness: 0.08,
    metalness: 0.2,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const cableCyanMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.55,
    metalness: 0.05,
  });
  const cableOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.55,
    metalness: 0.05,
  });
  const rackStripMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0xbae6fd,
    emissiveIntensity: 1.25,
    roughness: 0.2,
    toneMapped: false,
  });

  disposables.push(
    steelMat,
    darkInnerMat,
    faceplateMat,
    railMat,
    chromeMat,
    glassMat,
    cableCyanMat,
    cableOrangeMat,
    rackStripMat,
  );

  const addBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    parent: THREE.Object3D = group,
  ) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    disposables.push(geo);
    return mesh;
  };

  // 4 leveling feet
  for (const fx of [-W / 2 + 0.06, W / 2 - 0.06]) {
    for (const fz of [-D / 2 + 0.06, D / 2 - 0.06]) {
      addBox(0.055, FOOT_H, 0.055, fx, FOOT_H / 2, fz, darkInnerMat);
    }
  }

  // Cabinet outer shell
  addBox(W, T, D, 0, FOOT_H + T / 2, 0, steelMat);
  addBox(W, T, D, 0, H - T / 2, 0, steelMat);
  addBox(T, H - FOOT_H - T * 2, D, -W / 2 + T / 2, (H + FOOT_H) / 2, 0, steelMat);
  addBox(T, H - FOOT_H - T * 2, D, W / 2 - T / 2, (H + FOOT_H) / 2, 0, steelMat);
  addBox(W - T * 2, H - FOOT_H - T * 2, 0.02, 0, (H + FOOT_H) / 2, -D / 2 + 0.01, darkInnerMat);

  // Vertical 19-inch mounting rails inside front
  const railH = H - FOOT_H - T * 2 - 0.04;
  const railY = (H + FOOT_H) / 2;
  const frontZ = D / 2 - 0.085;
  addBox(0.026, railH, 0.02, -W / 2 + T + 0.026, railY, frontZ, railMat);
  addBox(0.026, railH, 0.02, W / 2 - T - 0.026, railY, frontZ, railMat);

  // Interior LED strip + light
  addBox(W - T * 2 - 0.09, 0.012, 0.02, 0, H - T - 0.008, D / 2 - 0.1, rackStripMat);
  const interiorLight = new THREE.PointLight(0xe0f2fe, 1.5, 2.6);
  interiorLight.position.set(0, H - 0.18, 0.08);
  group.add(interiorLight);

  // Active status & TX/RX activity LEDs (realistic small size + bright neon core + soft additive halo)
  const createLedGlowTexture = (): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
      grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
      grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.72)');
      grad.addColorStop(0.65, 'rgba(255, 255, 255, 0.18)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  };
  const ledGlowTex = createLedGlowTexture();
  disposables.push(ledGlowTex);

  const brightenLedHex = (hex: number): number => {
    if (hex === 0x22c55e) return 0x4ade80; // bright vivid green
    if (hex === 0xf59e0b) return 0xfacc15; // bright vivid amber-yellow
    if (hex === 0x38bdf8) return 0x67e8f9; // bright vivid cyan
    if (hex === 0xef4444) return 0xf87171; // bright vivid red
    return hex;
  };

  const blinkLeds: Array<{
    mat: THREE.MeshStandardMaterial;
    haloMat: THREE.SpriteMaterial;
    phase: number;
    speed: number;
    steady?: boolean;
  }> = [];
  const ledGeo = new THREE.BoxGeometry(0.011, 0.009, 0.008);
  const barLedGeo = new THREE.BoxGeometry(0.048, 0.01, 0.008);
  disposables.push(ledGeo, barLedGeo);

  const addLed = (
    x: number,
    y: number,
    z: number,
    colorHex: number,
    phase: number,
    speed: number,
    steady = false,
    isBar = false,
  ) => {
    const brightHex = brightenLedHex(colorHex);
    const mat = new THREE.MeshStandardMaterial({
      color: brightHex,
      emissive: brightHex,
      emissiveIntensity: 3.6,
      roughness: 0.2,
      toneMapped: false,
    });
    const m = new THREE.Mesh(isBar ? barLedGeo : ledGeo, mat);
    m.position.set(x, y, z);
    group.add(m);

    const haloMat = new THREE.SpriteMaterial({
      map: ledGlowTex,
      color: brightHex,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(x, y, z + 0.006);
    halo.scale.set(isBar ? 0.095 : 0.042, isBar ? 0.032 : 0.042, 1);
    group.add(halo);

    disposables.push(mat, haloMat);
    blinkLeds.push({ mat, haloMat, phase, speed, steady });
  };

  const innerW = W - T * 2 - 0.068;
  const unitZ = frontZ - 0.21;
  const unitFaceZ = frontZ + 0.014;

  // 1. Top 1U: 24-Port Managed Gigabit Switch (active green/amber TX/RX flicker)
  const swY = H - T - 0.12;
  addBox(innerW, 0.074, 0.38, 0, swY, unitZ, faceplateMat);
  addLed(-innerW / 2 + 0.04, swY + 0.012, unitFaceZ + 0.004, 0x22c55e, 0, 0, true); // steady PWR LED
  for (let p = 0; p < 16; p++) {
    const px = -0.24 + p * 0.032;
    addBox(0.02, 0.022, 0.008, px, swY - 0.005, unitFaceZ, darkInnerMat);
    addLed(
      px,
      swY + 0.016,
      unitFaceZ + 0.004,
      p % 4 === 0 ? 0xf59e0b : 0x22c55e,
      p * 1.13,
      5.5 + (p % 5) * 1.4,
    );
  }

  // 2. Patch Panel + curved Cat6 patch cables
  const ppY = swY - 0.11;
  addBox(innerW, 0.068, 0.2, 0, ppY, frontZ - 0.1, darkInnerMat);
  for (let c = 0; c < 7; c++) {
    const cx = -0.23 + c * 0.068;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx, swY - 0.006, unitFaceZ),
      new THREE.Vector3(cx + 0.01, (swY + ppY) / 2, unitFaceZ + 0.042),
      new THREE.Vector3(cx, ppY + 0.006, unitFaceZ),
    ]);
    const cGeo = new THREE.TubeGeometry(curve, 12, 0.0045, 6, false);
    const cMesh = new THREE.Mesh(cGeo, c % 2 === 0 ? cableCyanMat : cableOrangeMat);
    group.add(cMesh);
    disposables.push(cGeo);
  }

  // 3. 2U Proxmox / Home Server Node #1
  const srv1Y = ppY - 0.19;
  addBox(innerW, 0.16, 0.48, 0, srv1Y, unitZ - 0.04, faceplateMat);
  addBox(0.014, 0.095, 0.028, -innerW / 2 + 0.024, srv1Y, unitFaceZ + 0.012, chromeMat);
  addBox(0.014, 0.095, 0.028, innerW / 2 - 0.024, srv1Y, unitFaceZ + 0.012, chromeMat);
  addBox(0.18, 0.042, 0.008, 0.14, srv1Y, unitFaceZ + 0.005, darkInnerMat);
  addLed(0.09, srv1Y, unitFaceZ + 0.01, 0x38bdf8, 0, 0, true, true); // steady OLED cyan bar
  addLed(-0.24, srv1Y + 0.028, unitFaceZ + 0.006, 0x22c55e, 0, 0, true); // steady power
  addLed(-0.21, srv1Y + 0.028, unitFaceZ + 0.006, 0xf59e0b, 0.8, 7.5); // disk I/O

  // 4. 2U Proxmox / Compute Node #2
  const srv2Y = srv1Y - 0.19;
  addBox(innerW, 0.16, 0.48, 0, srv2Y, unitZ - 0.04, faceplateMat);
  addBox(0.014, 0.095, 0.028, -innerW / 2 + 0.024, srv2Y, unitFaceZ + 0.012, chromeMat);
  addBox(0.014, 0.095, 0.028, innerW / 2 - 0.024, srv2Y, unitFaceZ + 0.012, chromeMat);
  addBox(0.18, 0.042, 0.008, 0.14, srv2Y, unitFaceZ + 0.005, darkInnerMat);
  addLed(0.09, srv2Y, unitFaceZ + 0.01, 0x38bdf8, 0, 0, true, true);
  addLed(-0.24, srv2Y + 0.028, unitFaceZ + 0.006, 0x22c55e, 0, 0, true);
  addLed(-0.21, srv2Y + 0.028, unitFaceZ + 0.006, 0xf59e0b, 2.1, 6.8);

  // 5. 2U 4-Bay NAS Storage
  const nasY = srv2Y - 0.21;
  addBox(innerW, 0.17, 0.48, 0, nasY, unitZ - 0.04, darkInnerMat);
  for (let bay = 0; bay < 4; bay++) {
    const bx = -0.225 + bay * 0.15;
    addBox(0.132, 0.13, 0.018, bx, nasY, unitFaceZ + 0.005, faceplateMat);
    addBox(0.064, 0.016, 0.012, bx, nasY - 0.025, unitFaceZ + 0.014, chromeMat);
    addLed(bx - 0.036, nasY + 0.042, unitFaceZ + 0.016, 0x22c55e, 0, 0, true); // drive healthy LED
    addLed(bx + 0.036, nasY + 0.042, unitFaceZ + 0.016, 0x38bdf8, bay * 1.4, 5.2 + bay * 1.3); // R/W blink
  }

  // 6. 1U ESP32 / SBC Cluster Shelf
  const sbcY = nasY - 0.2;
  addBox(innerW, 0.018, 0.36, 0, sbcY - 0.024, frontZ - 0.18, railMat);
  for (let s = 0; s < 4; s++) {
    const sx = -0.21 + s * 0.14;
    addBox(0.105, 0.028, 0.14, sx, sbcY + 0.002, frontZ - 0.09, faceplateMat);
    addLed(sx - 0.025, sbcY + 0.02, frontZ - 0.02, 0x22c55e, s * 0.7, 6.2);
    addLed(sx + 0.015, sbcY + 0.02, frontZ - 0.02, 0xef4444, s * 1.9, 3.8);
  }

  // 7. Bottom 2U Rackmount UPS Battery Unit
  const upsY = FOOT_H + T + 0.14;
  addBox(innerW, 0.18, 0.48, 0, upsY, unitZ - 0.04, darkInnerMat);
  addBox(0.15, 0.054, 0.01, 0.14, upsY + 0.01, unitFaceZ + 0.005, faceplateMat);
  addLed(0.11, upsY + 0.01, unitFaceZ + 0.012, 0x22c55e, 0, 0, true, true); // steady online green LCD
  addLed(-0.22, upsY + 0.02, unitFaceZ + 0.008, 0x22c55e, 0, 0, true);

  // Smoked Tempered Glass Hinged Front Door
  const doorPivot = new THREE.Group();
  const doorW = W - 0.016;
  const doorH = H - FOOT_H - 0.024;
  const doorY = FOOT_H + doorH / 2 + 0.012;
  const stile = 0.04;
  doorPivot.position.set(-W / 2 + 0.008, doorY, D / 2 + 0.014);

  addBox(stile, doorH, 0.026, stile / 2, 0, 0, steelMat, doorPivot);
  addBox(stile, doorH, 0.026, doorW - stile / 2, 0, 0, steelMat, doorPivot);
  addBox(doorW - stile * 2, stile, 0.026, doorW / 2, doorH / 2 - stile / 2, 0, steelMat, doorPivot);
  addBox(doorW - stile * 2, stile, 0.026, doorW / 2, -doorH / 2 + stile / 2, 0, steelMat, doorPivot);
  addBox(0.016, 0.26, 0.024, doorW - stile - 0.024, 0, 0.022, chromeMat, doorPivot);

  const glassGeo = new THREE.PlaneGeometry(doorW - stile * 2, doorH - stile * 2);
  const glassMesh = new THREE.Mesh(glassGeo, glassMat);
  glassMesh.position.set(doorW / 2, 0, 0);
  doorPivot.add(glassMesh);
  disposables.push(glassGeo);
  group.add(doorPivot);

  let doorOpen = false;
  let openMix = 0;

  return {
    group,
    doorMeshes: [doorPivot],
    toggleDoor: () => {
      doorOpen = !doorOpen;
    },
    updateAnimation: (dt: number, elapsed: number, ceilingMix: number) => {
      const target = doorOpen ? 1 : 0;
      openMix += (target - openMix) * (1 - Math.exp(-8 * dt));
      doorPivot.rotation.y = -openMix * 1.45;
      interiorLight.intensity = 1.5 * ceilingMix;
      rackStripMat.emissiveIntensity = 1.25 * ceilingMix;

      for (const led of blinkLeds) {
        if (led.steady) {
          led.mat.emissiveIntensity = 3.8;
          led.haloMat.opacity = 0.55;
        } else {
          // High-contrast digital TX/RX & drive activity burst with crisp LED halo
          const wave = Math.sin(elapsed * led.speed + led.phase) + 0.55 * Math.sin(elapsed * led.speed * 2.3 + led.phase);
          const isOn = wave > 0.05;
          led.mat.emissiveIntensity = isOn ? 4.8 : 0.04;
          led.haloMat.opacity = isOn ? 0.78 : 0.0;
        }
      }
    },
    disposables,
  };
}
