import * as THREE from 'three';

export interface DeskPropsResult {
  group: THREE.Group;
  disposables: Array<{ dispose: () => void }>;
}

interface DeskAnchor {
  deskX: number;
  deskTopY: number;
  deskZ: number;
}

/**
 * Builds lightweight procedural desk accessories:
 * wireless mouse, pen holder, 2-tier mini organizer shelf with trinkets, and coffee mug on coaster.
 */
export function createDeskProps({ deskX, deskTopY, deskZ }: DeskAnchor): DeskPropsResult {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const addShadowMesh = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    parent: THREE.Object3D,
    x = 0,
    y = 0,
    z = 0,
  ) => {
    track(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // Shared materials
  const charcoalMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1e222a, roughness: 0.48, metalness: 0.2 }),
  );
  const darkMetalMat = track(
    new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.42, metalness: 0.72 }),
  );
  const silverMat = track(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.85 }),
  );
  const walnutMat = track(
    new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.68, metalness: 0.05 }),
  );

  // 1. Ergonomic Wireless Mouse (on desk mat right of keyboard)
  const mouseGroup = new THREE.Group();
  mouseGroup.position.set(deskX + 0.12, deskTopY + 0.004, deskZ + 0.14);
  mouseGroup.rotation.y = -0.08;

  const mouseBodyGeo = track(new THREE.SphereGeometry(0.032, 20, 14));
  mouseBodyGeo.scale(0.95, 0.56, 1.75);
  const mouseBody = new THREE.Mesh(mouseBodyGeo, charcoalMat);
  mouseBody.position.set(0, 0.014, 0);
  mouseBody.castShadow = true;
  mouseBody.receiveShadow = true;
  mouseGroup.add(mouseBody);

  // Subtle button split groove + scroll wheel + DPI LED
  addShadowMesh(new THREE.BoxGeometry(0.002, 0.004, 0.044), darkMetalMat, mouseGroup, 0, 0.029, -0.022);
  const wheelMesh = addShadowMesh(
    new THREE.CylinderGeometry(0.007, 0.007, 0.008, 14),
    silverMat,
    mouseGroup,
    0,
    0.03,
    -0.024,
  );
  wheelMesh.rotation.z = Math.PI / 2;

  const dpiLedMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 2.0,
      toneMapped: false,
    }),
  );
  addShadowMesh(new THREE.BoxGeometry(0.005, 0.003, 0.007), dpiLedMat, mouseGroup, 0, 0.031, -0.005);
  group.add(mouseGroup);

  // 2. Pen Holder with Pens, Pencil & Ruler (back-right corner of desk)
  const penGroup = new THREE.Group();
  penGroup.position.set(deskX + 0.61, deskTopY, deskZ - 0.21);

  const cupMat = track(
    new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.52, metalness: 0.35 }),
  );
  addShadowMesh(new THREE.CylinderGeometry(0.041, 0.037, 0.105, 20), cupMat, penGroup, 0, 0.0525, 0);
  addShadowMesh(new THREE.CylinderGeometry(0.035, 0.035, 0.004, 18), darkMetalMat, penGroup, 0, 0.104, 0);
  const rimMesh = addShadowMesh(
    new THREE.TorusGeometry(0.04, 0.0025, 10, 24),
    silverMat,
    penGroup,
    0,
    0.105,
    0,
  );
  rimMesh.rotation.x = Math.PI / 2;

  const penConfigs = [
    { color: 0x2563eb, x: -0.014, z: -0.008, rx: -0.18, rz: 0.22, h: 0.145 },
    { color: 0xea580c, x: 0.014, z: 0.006, rx: 0.16, rz: -0.2, h: 0.15 },
    { color: 0x0f172a, x: -0.004, z: 0.015, rx: 0.22, rz: 0.08, h: 0.14 },
    { color: 0xfacc15, x: 0.01, z: -0.014, rx: -0.14, rz: -0.15, h: 0.155 },
  ];
  for (const p of penConfigs) {
    const pMat = track(new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.42 }));
    const pen = addShadowMesh(
      new THREE.CylinderGeometry(0.0042, 0.0042, p.h, 10),
      pMat,
      penGroup,
      p.x,
      0.08,
      p.z,
    );
    pen.rotation.set(p.rx, 0, p.rz);
    const tip = addShadowMesh(
      new THREE.ConeGeometry(0.0042, 0.014, 10),
      silverMat,
      penGroup,
      p.x,
      0.08,
      p.z,
    );
    tip.rotation.set(p.rx, 0, p.rz);
    tip.translateY(p.h / 2 + 0.007);
  }
  const ruler = addShadowMesh(
    new THREE.BoxGeometry(0.024, 0.165, 0.003),
    silverMat,
    penGroup,
    -0.016,
    0.09,
    0.008,
  );
  ruler.rotation.set(0.12, 0.35, 0.18);
  group.add(penGroup);

  // 3. 2-Tier Mini Desk Organizer Shelf with Small Items (front-left of desk)
  const shelfGroup = new THREE.Group();
  shelfGroup.position.set(deskX - 0.58, deskTopY, deskZ + 0.14);
  shelfGroup.rotation.y = 0.06;

  const sW = 0.21;
  const sD = 0.14;
  const sH = 0.165;
  // Side frames
  for (const sx of [-sW / 2 + 0.006, sW / 2 - 0.006]) {
    for (const sz of [-sD / 2 + 0.006, sD / 2 - 0.006]) {
      addShadowMesh(new THREE.BoxGeometry(0.01, sH, 0.01), darkMetalMat, shelfGroup, sx, sH / 2, sz);
    }
    addShadowMesh(new THREE.BoxGeometry(0.01, 0.01, sD), darkMetalMat, shelfGroup, sx, sH - 0.005, 0);
  }
  // Bottom & top wooden shelves
  addShadowMesh(new THREE.BoxGeometry(sW, 0.012, sD), walnutMat, shelfGroup, 0, 0.032, 0);
  addShadowMesh(new THREE.BoxGeometry(sW, 0.012, sD), walnutMat, shelfGroup, 0, sH - 0.018, 0);

  // Trinkets on bottom shelf: sticky notes stack + small black accessory box
  const stickyMat = track(new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.78 }));
  addShadowMesh(new THREE.BoxGeometry(0.068, 0.016, 0.068), stickyMat, shelfGroup, -0.045, 0.046, 0.01);
  addShadowMesh(new THREE.BoxGeometry(0.062, 0.022, 0.052), charcoalMat, shelfGroup, 0.045, 0.049, -0.005);

  // Trinkets on top shelf: mini Rubik's-style cube + small ceramic trinket dish + USB drive
  const cubeMat = track(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.35 }));
  const accentOrangeMat = track(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 }));
  const accentTealMat = track(new THREE.MeshStandardMaterial({ color: 0x14b8a6, roughness: 0.4 }));
  addShadowMesh(new THREE.BoxGeometry(0.042, 0.042, 0.042), cubeMat, shelfGroup, -0.055, sH - 0.012 + 0.021, 0.008);
  addShadowMesh(
    new THREE.BoxGeometry(0.038, 0.038, 0.002),
    accentOrangeMat,
    shelfGroup,
    -0.055,
    sH - 0.012 + 0.021,
    0.03,
  );
  addShadowMesh(new THREE.CylinderGeometry(0.034, 0.028, 0.012, 16), silverMat, shelfGroup, 0.038, sH - 0.012 + 0.006, 0);
  addShadowMesh(new THREE.BoxGeometry(0.014, 0.007, 0.034), accentTealMat, shelfGroup, 0.038, sH - 0.012 + 0.015, 0.004);
  group.add(shelfGroup);

  // 4. Ceramic Coffee Mug on Cork Coaster (front-right of desk)
  const mugGroup = new THREE.Group();
  mugGroup.position.set(deskX + 0.59, deskTopY, deskZ + 0.16);
  mugGroup.rotation.y = -0.45;

  const corkMat = track(new THREE.MeshStandardMaterial({ color: 0xb48356, roughness: 0.9 }));
  const ceramicMat = track(
    new THREE.MeshStandardMaterial({ color: 0xf5f0e6, roughness: 0.28, metalness: 0.04 }),
  );
  const coffeeMat = track(
    new THREE.MeshStandardMaterial({ color: 0x2c1608, roughness: 0.14, metalness: 0.05 }),
  );
  const cremaMat = track(new THREE.MeshStandardMaterial({ color: 0x9a6b42, roughness: 0.55 }));

  // Coaster
  addShadowMesh(new THREE.CylinderGeometry(0.052, 0.052, 0.006, 24), corkMat, mugGroup, 0, 0.003, 0);
  // Mug body
  addShadowMesh(new THREE.CylinderGeometry(0.039, 0.035, 0.088, 24), ceramicMat, mugGroup, 0, 0.05, 0);
  // Coffee liquid & subtle crema ring
  addShadowMesh(new THREE.CylinderGeometry(0.034, 0.034, 0.004, 20), coffeeMat, mugGroup, 0, 0.093, 0);
  const cremaRing = addShadowMesh(
    new THREE.TorusGeometry(0.025, 0.004, 8, 20),
    cremaMat,
    mugGroup,
    0,
    0.0945,
    0,
  );
  cremaRing.rotation.x = Math.PI / 2;

  // Mug handle
  const handle = addShadowMesh(
    new THREE.TorusGeometry(0.024, 0.0055, 10, 20, Math.PI),
    ceramicMat,
    mugGroup,
    0.036,
    0.052,
    0,
  );
  handle.rotation.z = -Math.PI / 2;
  group.add(mugGroup);

  // 5. Wall-Mounted Over-Ear Headphones (on right brick wall directly above laptop, facing chair)
  const hpWallGroup = new THREE.Group();
  hpWallGroup.position.set(deskX - 0.14, deskTopY + 0.62, -3.405);

  // Wall bracket plate + curved hook peg
  addShadowMesh(new THREE.BoxGeometry(0.052, 0.082, 0.01), darkMetalMat, hpWallGroup, 0, 0, 0.005);
  const peg = addShadowMesh(
    new THREE.CylinderGeometry(0.011, 0.011, 0.068, 14),
    silverMat,
    hpWallGroup,
    0,
    0.008,
    0.04,
  );
  peg.rotation.x = Math.PI / 2;
  addShadowMesh(new THREE.BoxGeometry(0.022, 0.024, 0.008), darkMetalMat, hpWallGroup, 0, 0.016, 0.074);

  // Hanging Over-Ear Headphones resting on the peg
  const hpGroup = new THREE.Group();
  hpGroup.position.set(0, -0.066, 0.048);

  const leatherMat = track(
    new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.65, metalness: 0.08 }),
  );
  const cupAccentMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 0.55,
      roughness: 0.3,
    }),
  );

  // Padded Headband arch
  const headband = addShadowMesh(
    new THREE.TorusGeometry(0.078, 0.012, 12, 28, Math.PI * 1.06),
    leatherMat,
    hpGroup,
    0,
    0.0,
    0,
  );
  headband.rotation.z = -0.03 * Math.PI;

  // Left & Right Yokes + Earcups + Plush Earpads
  for (const side of [-1, 1]) {
    // Metal slider arm
    addShadowMesh(new THREE.BoxGeometry(0.008, 0.045, 0.014), silverMat, hpGroup, side * 0.078, -0.018, 0);

    // Outer earcup shell
    const cup = addShadowMesh(
      new THREE.CylinderGeometry(0.043, 0.039, 0.026, 24),
      charcoalMat,
      hpGroup,
      side * 0.066,
      -0.062,
      0,
    );
    cup.rotation.z = side * (Math.PI / 2 - 0.12);

    // Subtle accent ring on outer shell
    const ring = addShadowMesh(
      new THREE.TorusGeometry(0.028, 0.0022, 8, 24),
      cupAccentMat,
      hpGroup,
      side * 0.08,
      -0.062,
      0,
    );
    ring.rotation.y = Math.PI / 2;

    // Soft inward-facing memory-foam earpad
    const pad = addShadowMesh(
      new THREE.TorusGeometry(0.032, 0.012, 12, 24),
      leatherMat,
      hpGroup,
      side * 0.048,
      -0.062,
      0,
    );
    pad.rotation.y = Math.PI / 2;
  }
  hpWallGroup.add(hpGroup);
  group.add(hpWallGroup);

  return { group, disposables };
}
