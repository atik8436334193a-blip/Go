import * as THREE from 'three';
import { CharacterSpec, WeaponId } from './types';
import { ProceduralTextureSet } from './textures';

export interface CharacterRig {
  root: THREE.Group;
  hips: THREE.Group;
  spine: THREE.Group;
  chest: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  weaponMount: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  contactShadow: THREE.Mesh;
  activeWeapon: WeaponModel | null;
  hitMeshes: THREE.Mesh[];
  headHitMesh: THREE.Mesh;
  bodyMaterials: THREE.MeshStandardMaterial[];
  stridePhase: number;
  recoilAmount: number;
  landSquash: number;
  hitFlash: number;
  hitFlashHead: boolean;
  flinchAmount: number;
  flinchSide: number;
  reloadBlend: number;
  switchBlend: number;
  aimBlend: number;
  crouchBlend: number;
  throwBlend: number;
  victoryTime: number;
  defeatTime: number;
}

export interface WeaponModel {
  id: WeaponId;
  group: THREE.Group;
  muzzlePoint: THREE.Object3D;
  shellEjectPoint: THREE.Object3D;
  magMesh: THREE.Mesh;
  muzzleFlash: THREE.Sprite;
  flashTimer: number;
}

export interface AnimState {
  speed: number; // horizontal m/s
  maxSpeed: number;
  sprinting: boolean;
  crouching: boolean;
  aiming: boolean;
  grounded: boolean;
  verticalVel: number;
  reloading: boolean;
  reloadProgress: number;
  switching: boolean;
  victory: boolean;
  defeated: boolean;
  lookPitch: number;
  throwing?: boolean;
  throwCharge?: number; // 0..1 while holding pin
}

export function buildWeaponModel(
  id: WeaponId,
  textures: ProceduralTextureSet
): WeaponModel {
  const group = new THREE.Group();

  const gunmetal = new THREE.MeshStandardMaterial({
    color: 0x26292e,
    roughness: 0.34,
    metalness: 0.88,
  });
  const receiverMat = new THREE.MeshStandardMaterial({
    color: id === 'sr25' ? 0x5c5344 : id === 'm870' ? 0x2a2d32 : 0x2f3338,
    roughness: 0.42,
    metalness: 0.72,
  });
  const polymer = new THREE.MeshStandardMaterial({
    color: 0x1a1c1f,
    roughness: 0.78,
    metalness: 0.12,
  });
  const opticGlass = new THREE.MeshStandardMaterial({
    color: 0x23445e,
    roughness: 0.08,
    metalness: 0.9,
    emissive: 0x102838,
    emissiveIntensity: 0.4,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: id === 'vx9' ? 0x9b7e4c : 0x765a34,
    roughness: 0.55,
    metalness: 0.28,
  });

  // Forward direction in weapon local space is -Z (matches operator facing -Z)
  let magMesh: THREE.Mesh;
  const muzzlePoint = new THREE.Object3D();
  const shellEjectPoint = new THREE.Object3D();
  shellEjectPoint.position.set(0.045, 0.055, -0.02);
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a942,
    roughness: 0.25,
    metalness: 0.9,
  });
  const redShellMat = new THREE.MeshStandardMaterial({
    color: 0x9c2824,
    roughness: 0.55,
    metalness: 0.15,
  });
  const laserMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x16a34a,
    emissiveIntensity: 0.65,
    roughness: 0.2,
    metalness: 0.5,
  });

  if (id === 'mk18') {
    // Upper & lower receiver
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.11, 0.34), receiverMat);
    receiver.position.set(0, 0.03, 0);
    group.add(receiver);

    // Handguard rail
    const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.072, 0.28), gunmetal);
    handguard.position.set(0, 0.036, -0.3);
    group.add(handguard);

    // Top Picatinny rail
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.018, 0.58), gunmetal);
    rail.position.set(0, 0.09, -0.14);
    group.add(rail);

    // Barrel + muzzle brake
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.24, 10), gunmetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.038, -0.52);
    group.add(barrel);

    const brake = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.017, 0.06, 10), gunmetal);
    brake.rotation.x = Math.PI / 2;
    brake.position.set(0, 0.038, -0.64);
    group.add(brake);

    // Collapsible stock
    const buffer = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.18, 8), gunmetal);
    buffer.rotation.x = Math.PI / 2;
    buffer.position.set(0, 0.04, 0.24);
    group.add(buffer);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.125, 0.12), polymer);
    stock.position.set(0, 0.018, 0.34);
    group.add(stock);

    // Pistol grip + foregrip
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.12, 0.052), polymer);
    grip.position.set(0, -0.065, 0.11);
    grip.rotation.x = 0.26;
    group.add(grip);

    const foregrip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.1, 8), polymer);
    foregrip.position.set(0, -0.045, -0.28);
    group.add(foregrip);

    // Curved magazine
    magMesh = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.19, 0.072), accentMat);
    magMesh.position.set(0, -0.1, -0.07);
    magMesh.rotation.x = -0.15;
    group.add(magMesh);

    // Holographic sight
    const holoBody = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.056, 0.095), gunmetal);
    holoBody.position.set(0, 0.125, -0.03);
    group.add(holoBody);
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.036, 0.012), opticGlass);
    lens.position.set(0, 0.128, -0.03);
    group.add(lens);

    // Ejection port, charging handle, trigger guard, selector switch & PEQ laser module
    const ejectPort = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.026, 0.075), polymer);
    ejectPort.position.set(0.036, 0.058, -0.02);
    group.add(ejectPort);
    const chargeHandle = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.012, 0.022), gunmetal);
    chargeHandle.position.set(0, 0.078, 0.155);
    group.add(chargeHandle);
    const trigGuard = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.032, 0.068), polymer);
    trigGuard.position.set(0, -0.038, 0.045);
    group.add(trigGuard);
    const sideRailL = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.018, 0.24), gunmetal);
    sideRailL.position.set(-0.038, 0.036, -0.31);
    group.add(sideRailL);
    const sideRailR = sideRailL.clone();
    sideRailR.position.x = 0.038;
    group.add(sideRailR);
    const peq = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.03, 0.088), accentMat);
    peq.position.set(0, 0.112, -0.34);
    group.add(peq);
    const peqLens = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.01, 8), laserMat);
    peqLens.rotation.x = Math.PI / 2;
    peqLens.position.set(0.012, 0.114, -0.388);
    group.add(peqLens);
    const tacLight = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.011, 0.1, 10), gunmetal);
    tacLight.rotation.x = Math.PI / 2;
    tacLight.position.set(0.052, 0.036, -0.36);
    group.add(tacLight);

    shellEjectPoint.position.set(0.045, 0.058, -0.02);
    muzzlePoint.position.set(0, 0.038, -0.68);
  } else if (id === 'vx9') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.11, 0.3), receiverMat);
    body.position.set(0, 0.03, -0.03);
    group.add(body);

    const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.066, 0.15), accentMat);
    shroud.position.set(0, 0.03, -0.24);
    group.add(shroud);

    const suppressor = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.18, 12), gunmetal);
    suppressor.rotation.x = Math.PI / 2;
    suppressor.position.set(0, 0.036, -0.38);
    group.add(suppressor);

    const wireStock = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.025, 0.2), gunmetal);
    wireStock.position.set(0, 0.05, 0.2);
    group.add(wireStock);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.11, 0.035), polymer);
    pad.position.set(0, 0.02, 0.3);
    group.add(pad);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.11, 0.048), polymer);
    grip.position.set(0, -0.058, 0.09);
    grip.rotation.x = 0.22;
    group.add(grip);

    magMesh = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.22, 0.045), gunmetal);
    magMesh.position.set(0, -0.11, -0.09);
    magMesh.rotation.x = -0.12;
    group.add(magMesh);

    const redDot = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.065, 10), gunmetal);
    redDot.rotation.x = Math.PI / 2;
    redDot.position.set(0, 0.108, -0.04);
    group.add(redDot);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.017, 10), opticGlass);
    lens.position.set(0, 0.108, -0.006);
    group.add(lens);

    muzzlePoint.position.set(0, 0.036, -0.49);
  } else if (id === 'm870') {
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.096, 0.28), receiverMat);
    receiver.position.set(0, 0.03, 0.02);
    group.add(receiver);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.021, 0.54, 12), gunmetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.052, -0.36);
    group.add(barrel);

    const magTube = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.44, 10), gunmetal);
    magTube.rotation.x = Math.PI / 2;
    magTube.position.set(0, 0.008, -0.31);
    group.add(magTube);

    const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 10), polymer);
    pump.rotation.x = Math.PI / 2;
    pump.position.set(0, 0.005, -0.28);
    group.add(pump);

    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.115, 0.3), polymer);
    stock.position.set(0, -0.015, 0.28);
    stock.rotation.x = 0.14;
    group.add(stock);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.11, 0.052), polymer);
    grip.position.set(0, -0.06, 0.13);
    grip.rotation.x = 0.32;
    group.add(grip);

    magMesh = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.1), accentMat);
    magMesh.position.set(0, -0.012, -0.05);
    group.add(magMesh);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.016, 0.16), gunmetal);
    rail.position.set(0, 0.088, 0.02);
    group.add(rail);

    // Side saddle 12-gauge shell holder
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.042, 0.14), polymer);
    saddle.position.set(-0.043, 0.032, 0.02);
    group.add(saddle);
    for (let si = 0; si < 4; si++) {
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.052, 8), redShellMat);
      sh.position.set(-0.05, 0.032, -0.03 + si * 0.034);
      group.add(sh);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.014, 8), brassMat);
      cap.position.set(-0.05, 0.005, -0.03 + si * 0.034);
      group.add(cap);
    }

    shellEjectPoint.position.set(0.048, 0.05, 0.02);
    muzzlePoint.position.set(0, 0.052, -0.66);
  } else if (id === 'sr25') {
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.115, 0.38), receiverMat);
    receiver.position.set(0, 0.03, 0.0);
    group.add(receiver);

    const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.075, 0.36), receiverMat);
    handguard.position.set(0, 0.034, -0.35);
    group.add(handguard);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.016, 0.42, 12), gunmetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.038, -0.7);
    group.add(barrel);

    const brake = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.03, 0.075), gunmetal);
    brake.position.set(0, 0.038, -0.92);
    group.add(brake);

    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.128, 0.28), polymer);
    stock.position.set(0, 0.012, 0.31);
    group.add(stock);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.12, 0.052), polymer);
    grip.position.set(0, -0.068, 0.12);
    grip.rotation.x = 0.24;
    group.add(grip);

    magMesh = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.16, 0.088), gunmetal);
    magMesh.position.set(0, -0.095, -0.06);
    group.add(magMesh);

    // Long sniper optic
    const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.32, 12), gunmetal);
    scopeTube.rotation.x = Math.PI / 2;
    scopeTube.position.set(0, 0.132, -0.06);
    group.add(scopeTube);
    const frontBell = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.025, 0.08, 12), gunmetal);
    frontBell.rotation.x = Math.PI / 2;
    frontBell.position.set(0, 0.132, -0.24);
    group.add(frontBell);
    const rearBell = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.07, 12), gunmetal);
    rearBell.rotation.x = Math.PI / 2;
    rearBell.position.set(0, 0.132, 0.12);
    group.add(rearBell);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.027, 12), opticGlass);
    lens.position.set(0, 0.132, 0.156);
    group.add(lens);

    // Folding front bipod legs + scope mount rings
    for (const rOff of [-0.14, 0.02]) {
      const ring = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.055, 0.022), gunmetal);
      ring.position.set(0, 0.105, rOff);
      group.add(ring);
    }
    const bipodBase = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.026, 0.05), gunmetal);
    bipodBase.position.set(0, -0.015, -0.49);
    group.add(bipodBase);
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.006, 0.22, 6), gunmetal);
      leg.rotation.x = Math.PI / 2 - 0.18;
      leg.position.set(side * 0.028, -0.03, -0.39);
      group.add(leg);
    }

    shellEjectPoint.position.set(0.05, 0.058, -0.02);
    muzzlePoint.position.set(0, 0.038, -0.96);
  } else {
    // M9 Sidearm
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.056, 0.24), gunmetal);
    slide.position.set(0, 0.05, -0.05);
    group.add(slide);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.21), receiverMat);
    frame.position.set(0, 0.015, -0.04);
    group.add(frame);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.125, 0.052), polymer);
    grip.position.set(0, -0.055, 0.04);
    grip.rotation.x = 0.22;
    group.add(grip);

    magMesh = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.1, 0.038), gunmetal);
    magMesh.position.set(0, -0.05, 0.042);
    magMesh.rotation.x = 0.22;
    group.add(magMesh);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.06, 8), gunmetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.055, -0.185);
    group.add(barrel);

    muzzlePoint.position.set(0, 0.055, -0.22);
  }

  // Subtle shadow casting on weapon meshes
  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = false;
    }
  });

  // Muzzle flash sprite attached to muzzlePoint
  const flashMat = new THREE.SpriteMaterial({
    map: textures.muzzleFlashMap,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    opacity: 0,
  });
  const muzzleFlash = new THREE.Sprite(flashMat);
  muzzleFlash.scale.set(id === 'm870' ? 0.55 : 0.36, id === 'm870' ? 0.55 : 0.36, 1);
  muzzlePoint.add(muzzleFlash);
  group.add(muzzlePoint);
  group.add(shellEjectPoint);

  return {
    id,
    group,
    muzzlePoint,
    shellEjectPoint,
    magMesh,
    muzzleFlash,
    flashTimer: 0,
  };
}

export function buildOperatorModel(
  spec: CharacterSpec,
  textures: ProceduralTextureSet,
  teamTint?: 'alpha' | 'bravo' | 'ffa'
): CharacterRig {
  const root = new THREE.Group();
  const bodyMaterials: THREE.MeshStandardMaterial[] = [];

  const suitMat = new THREE.MeshStandardMaterial({
    color: spec.palette.suit,
    map: textures.camoFabricMap,
    roughness: 0.84,
    metalness: 0.06,
  });
  const gearMat = new THREE.MeshStandardMaterial({
    color: spec.palette.gear,
    roughness: 0.72,
    metalness: 0.16,
  });
  const helmetMat = new THREE.MeshStandardMaterial({
    color: spec.palette.helmet,
    roughness: 0.46,
    metalness: 0.35,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x2a2f36,
    roughness: 0.32,
    metalness: 0.82,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: spec.palette.boots,
    roughness: 0.86,
    metalness: 0.08,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: spec.palette.skin,
    roughness: 0.62,
    metalness: 0.03,
  });
  const accentHex =
    teamTint === 'bravo'
      ? 0xc94132
      : teamTint === 'alpha'
        ? 0x3b82b8
        : spec.palette.accent;
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.42,
    metalness: 0.45,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: spec.palette.visor,
    roughness: 0.12,
    metalness: 0.88,
    emissive: teamTint === 'bravo' ? 0x3a100c : teamTint === 'alpha' ? 0x0c2438 : 0x24190a,
    emissiveIntensity: 0.35,
  });

  bodyMaterials.push(suitMat, gearMat, helmetMat, accentMat);

  const hitMeshes: THREE.Mesh[] = [];
  const regHit = (m: THREE.Mesh) => {
    hitMeshes.push(m);
    return m;
  };

  // Contact shadow disc directly on ground
  const shadowGeo = new THREE.PlaneGeometry(1.15, 1.15);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadowMap,
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.025;
  root.add(contactShadow);

  // Hips (pelvis pivot at height ~0.94m)
  const hips = new THREE.Group();
  hips.position.set(0, 0.94, 0);
  root.add(hips);

  const pelvis = regHit(
    new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.17, 0.21), suitMat)
  );
  pelvis.position.set(0, 0, 0);
  hips.add(pelvis);

  // Tactical belt & drop holster pouches
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.345, 0.055, 0.23), gearMat);
  belt.position.set(0, 0.045, 0);
  hips.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.045, 0.03), metalMat);
  buckle.position.set(0, 0.045, -0.115);
  hips.add(buckle);
  for (const sx of [-0.175, 0.175]) {
    const hipPouch = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.11, 0.1), gearMat);
    hipPouch.position.set(sx, 0.01, -0.02);
    hips.add(hipPouch);
  }

  // Spine & Chest
  const spine = new THREE.Group();
  spine.position.set(0, 0.08, 0);
  hips.add(spine);

  const abdomen = regHit(
    new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.19), suitMat)
  );
  abdomen.position.set(0, 0.1, 0);
  spine.add(abdomen);

  const chest = new THREE.Group();
  chest.position.set(0, 0.2, 0);
  spine.add(chest);

  const torso = regHit(
    new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.22), suitMat)
  );
  torso.position.set(0, 0.16, 0);
  chest.add(torso);

  // Armored ballistic plate carrier vest
  const plateFront = regHit(
    new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.29, 0.065), gearMat)
  );
  plateFront.position.set(0, 0.16, -0.118);
  chest.add(plateFront);
  const plateBack = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.28, 0.07), gearMat);
  plateBack.position.set(0, 0.16, 0.12);
  chest.add(plateBack);

  // Triple mag pouches + upper chest frag grenade & radio handset
  for (const px of [-0.085, 0, 0.085]) {
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.11, 0.045), gearMat);
    pouch.position.set(px, 0.09, -0.16);
    chest.add(pouch);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.025, 0.048), accentMat);
    flap.position.set(px, 0.135, -0.16);
    chest.add(flap);
  }
  const chestAdmin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.075, 0.032), gearMat);
  chestAdmin.position.set(0.01, 0.23, -0.155);
  chest.add(chestAdmin);
  const chestFrag = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), new THREE.MeshStandardMaterial({ color: 0x3b4834, roughness: 0.72, metalness: 0.25 }));
  chestFrag.scale.set(0.92, 1.15, 0.92);
  chestFrag.position.set(-0.115, 0.22, -0.155);
  chest.add(chestFrag);
  const radioPTT = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.055, 0.024), metalMat);
  radioPTT.position.set(0.115, 0.24, -0.162);
  chest.add(radioPTT);

  // Comms radio + antenna + backpack + hydration pack stripe
  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.11), gearMat);
  backpack.position.set(0, 0.17, 0.19);
  chest.add(backpack);
  const hydroTube = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.26, 6), metalMat);
  hydroTube.position.set(0.118, 0.33, -0.05);
  hydroTube.rotation.x = Math.PI / 2;
  chest.add(hydroTube);
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.28, 6), metalMat);
  antenna.position.set(-0.1, 0.4, 0.18);
  chest.add(antenna);

  // Shoulder straps & heavy pauldrons (for heavy/specops look)
  for (const sx of [-1, 1]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.055, 0.25), gearMat);
    strap.position.set(sx * 0.12, 0.335, 0);
    chest.add(strap);

    const patch = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.07), accentMat);
    patch.position.set(sx * 0.205, 0.25, -0.02);
    chest.add(patch);
  }

  // Neck + Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.072, 0.1, 10), skinMat);
  neck.position.set(0, 0.37, 0);
  chest.add(neck);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 0.06, 10), gearMat);
  collar.position.set(0, 0.35, 0);
  chest.add(collar);

  const head = new THREE.Group();
  head.position.set(0, 0.43, 0);
  chest.add(head);

  // Realistic proportioned head + face + jaw + nose
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.118, 16, 14), skinMat);
  cranium.scale.set(0.92, 1.06, 0.98);
  cranium.position.set(0, 0.09, 0);
  head.add(cranium);

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.085, 0.115), skinMat);
  jaw.position.set(0, 0.025, -0.03);
  head.add(jaw);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.045, 0.038), skinMat);
  nose.position.set(0, 0.072, -0.112);
  head.add(nose);

  // Lower tactical balaclava/neck gaiter on specops/heavy
  if (spec.helmetStyle === 'specops' || spec.helmetStyle === 'heavy') {
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.08, 0.13), gearMat);
    mask.position.set(0, 0.028, -0.038);
    head.add(mask);
  }

  // Ironclad riveted steel armor shield + heavy jaw guard
  if (spec.id === 'ironclad') {
    const ironPlateMat = new THREE.MeshStandardMaterial({
      color: 0x6f7782,
      map: textures.ironPlateMap,
      bumpMap: textures.ironPlateBump,
      bumpScale: 0.05,
      roughness: 0.34,
      metalness: 0.88,
    });
    const jawGuard = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.088, 0.155), ironPlateMat);
    jawGuard.position.set(0, 0.03, -0.052);
    head.add(jawGuard);
    const frontShield = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.28, 0.045), ironPlateMat);
    frontShield.position.set(0, 0.16, -0.145);
    chest.add(frontShield);
    const collarIron = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.26), ironPlateMat);
    collarIron.position.set(0, 0.34, 0);
    chest.add(collarIron);
  }

  // Viper ghillie foliage strips across shoulders & helmet scrim
  if (spec.id === 'viper') {
    const ghillieMat = new THREE.MeshStandardMaterial({
      color: 0x3b592c,
      roughness: 0.96,
      metalness: 0.02,
    });
    const ghillieLightMat = new THREE.MeshStandardMaterial({
      color: 0x567438,
      roughness: 0.94,
      metalness: 0.02,
    });
    for (let gi = 0; gi < 8; gi++) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.14 + (gi % 2) * 0.06, 0.035),
        gi % 2 === 0 ? ghillieMat : ghillieLightMat
      );
      const ang = (gi / 8) * Math.PI * 2;
      strip.position.set(Math.sin(ang) * 0.22, 0.26, Math.cos(ang) * 0.14);
      strip.rotation.z = (gi - 3.5) * 0.14;
      strip.rotation.x = 0.25;
      chest.add(strip);
    }
    for (let hi = -2; hi <= 2; hi++) {
      const leaf = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, 0.035, 0.09),
        hi % 2 === 0 ? ghillieMat : ghillieLightMat
      );
      leaf.position.set(hi * 0.048, 0.215, 0.02);
      leaf.rotation.x = 0.2;
      head.add(leaf);
    }
  }

  // Ballistic helmet shell
  const helmetGeo = new THREE.SphereGeometry(
    spec.helmetStyle === 'heavy' ? 0.138 : 0.13,
    16,
    12,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.6
  );
  const helmet = new THREE.Mesh(helmetGeo, helmetMat);
  helmet.scale.set(0.98, 1.02, 1.08);
  helmet.position.set(0, 0.105, 0.01);
  head.add(helmet);

  // Helmet brim / NVG mount / dual-tube NVG / tactical rails
  const nvgMount = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.042, 0.032), metalMat);
  nvgMount.position.set(0, 0.155, -0.125);
  head.add(nvgMount);
  if (spec.helmetStyle === 'specops' || spec.helmetStyle === 'recon') {
    for (const sx of [-0.028, 0.028]) {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.068, 8), metalMat);
      tube.rotation.x = Math.PI / 2 - 0.35;
      tube.position.set(sx, 0.185, -0.145);
      head.add(tube);
      const lensTip = new THREE.Mesh(new THREE.CircleGeometry(0.012, 8), visorMat);
      lensTip.rotation.y = Math.PI;
      lensTip.position.set(sx, 0.197, -0.178);
      head.add(lensTip);
    }
  }

  for (const sx of [-1, 1]) {
    const earmuff = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.038, 10), gearMat);
    earmuff.rotation.z = Math.PI / 2;
    earmuff.position.set(sx * 0.125, 0.082, 0.01);
    head.add(earmuff);
    const railSide = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.024, 0.11), metalMat);
    railSide.position.set(sx * 0.122, 0.125, -0.01);
    head.add(railSide);
  }

  // Tactical goggles / polarized visor
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.056, 0.06), visorMat);
  visor.position.set(0, 0.095, -0.096);
  head.add(visor);
  const visorTrim = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.012, 0.064), accentMat);
  visorTrim.position.set(0, 0.126, -0.095);
  head.add(visorTrim);

  // Invisible headshot sphere proxy slightly larger for crisp gameplay feel
  const headHitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 8, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  headHitMesh.position.set(0, 0.09, 0);
  head.add(headHitMesh);

  // Arms builder
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.24, 0.27, 0);
    chest.add(shoulder);

    const pauldron = new THREE.Mesh(
      new THREE.SphereGeometry(spec.helmetStyle === 'heavy' ? 0.092 : 0.072, 10, 8),
      spec.helmetStyle === 'heavy' ? gearMat : suitMat
    );
    shoulder.add(pauldron);

    const upperArm = regHit(
      new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.05, 0.28, 10), suitMat)
    );
    upperArm.position.set(0, -0.14, 0);
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.28, 0);
    shoulder.add(elbow);

    const elbowPad = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), gearMat);
    elbow.add(elbowPad);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.039, 0.25, 10), suitMat);
    forearm.position.set(0, -0.125, 0);
    elbow.add(forearm);

    const glove = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.088, 0.076), gearMat);
    glove.position.set(0, -0.27, 0);
    elbow.add(glove);

    return { shoulder, elbow };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Weapon mount attached to right hand/chest orientation
  const weaponMount = new THREE.Group();
  weaponMount.position.set(0.0, -0.24, -0.08);
  rightArm.elbow.add(weaponMount);

  // Legs builder
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.115, -0.06, 0);
    hips.add(hip);

    const thigh = regHit(
      new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.44, 10), suitMat)
    );
    thigh.position.set(0, -0.22, 0);
    hip.add(thigh);

    if (side === 1) {
      const holster = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.095), gearMat);
      holster.position.set(0.085, -0.18, 0);
      hip.add(holster);
    }

    const knee = new THREE.Group();
    knee.position.set(0, -0.44, 0);
    hip.add(knee);

    const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.06), gearMat);
    kneePad.position.set(0, 0, -0.065);
    knee.add(kneePad);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.052, 0.36, 10), suitMat);
    shin.position.set(0, -0.18, 0);
    knee.add(shin);

    // Laced tactical boot grounded cleanly at y = 0
    const bootAnkle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.13), bootMat);
    bootAnkle.position.set(0, -0.37, 0.005);
    knee.add(bootAnkle);
    const bootFoot = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.085, 0.25), bootMat);
    bootFoot.position.set(0, -0.405, -0.055);
    knee.add(bootFoot);

    return { hip, knee };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh && obj !== contactShadow && obj !== headHitMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return {
    root,
    hips,
    spine,
    chest,
    head,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    weaponMount,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    contactShadow,
    activeWeapon: null,
    hitMeshes,
    headHitMesh,
    bodyMaterials,
    stridePhase: 0,
    recoilAmount: 0,
    landSquash: 0,
    hitFlash: 0,
    hitFlashHead: false,
    flinchAmount: 0,
    flinchSide: 1,
    reloadBlend: 0,
    switchBlend: 0,
    aimBlend: 0,
    crouchBlend: 0,
    throwBlend: 0,
    victoryTime: 0,
    defeatTime: 0,
  };
}

export function attachWeaponToRig(
  rig: CharacterRig,
  weaponId: WeaponId,
  textures: ProceduralTextureSet
): WeaponModel {
  if (rig.activeWeapon) {
    rig.weaponMount.remove(rig.activeWeapon.group);
  }
  const weapon = buildWeaponModel(weaponId, textures);
  rig.weaponMount.add(weapon.group);
  rig.activeWeapon = weapon;
  return weapon;
}

export function updateCharacterAnimation(
  rig: CharacterRig,
  state: AnimState,
  dt: number,
  elapsed: number
): void {
  const damp = (cur: number, tgt: number, k: number) =>
    THREE.MathUtils.lerp(cur, tgt, 1 - Math.exp(-k * dt));

  // Hit flash decay (RED for headshot, crisp WHITE/AMBER for body shot)
  if (rig.hitFlash > 0) {
    rig.hitFlash = Math.max(0, rig.hitFlash - dt * 4.8);
    const e = rig.hitFlash * 0.85;
    for (const m of rig.bodyMaterials) {
      if (rig.hitFlashHead) {
        m.emissive.setRGB(e, e * 0.1, e * 0.08);
      } else {
        m.emissive.setRGB(e * 0.9, e * 0.86, e * 0.78);
      }
      m.emissiveIntensity = e > 0.01 ? 1 : 0;
    }
  } else {
    for (const m of rig.bodyMaterials) {
      if (m.emissiveIntensity !== 0) {
        m.emissive.setRGB(0, 0, 0);
        m.emissiveIntensity = 0;
      }
    }
  }
  rig.flinchAmount = Math.max(0, rig.flinchAmount - dt * 7.2);

  // Weapon muzzle flash fade
  if (rig.activeWeapon && rig.activeWeapon.flashTimer > 0) {
    rig.activeWeapon.flashTimer = Math.max(0, rig.activeWeapon.flashTimer - dt);
    const mat = rig.activeWeapon.muzzleFlash.material as THREE.SpriteMaterial;
    mat.opacity = Math.min(1, rig.activeWeapon.flashTimer / 0.055);
    rig.activeWeapon.muzzleFlash.material.rotation = Math.random() * Math.PI * 2;
  } else if (rig.activeWeapon) {
    (rig.activeWeapon.muzzleFlash.material as THREE.SpriteMaterial).opacity = 0;
  }

  // Defeat collapse animation
  if (state.defeated) {
    rig.defeatTime = Math.min(1, rig.defeatTime + dt * 2.8);
    const t = 1 - Math.pow(1 - rig.defeatTime, 3);
    rig.hips.position.y = THREE.MathUtils.lerp(0.92, 0.24, t);
    rig.hips.rotation.x = THREE.MathUtils.lerp(0, -Math.PI * 0.48, t);
    rig.hips.rotation.z = THREE.MathUtils.lerp(0, 0.22, t);
    rig.rightShoulder.rotation.x = damp(rig.rightShoulder.rotation.x, -0.3, 10);
    rig.leftShoulder.rotation.x = damp(rig.leftShoulder.rotation.x, -0.6, 10);
    rig.rightKnee.rotation.x = damp(rig.rightKnee.rotation.x, -0.5, 10);
    rig.leftKnee.rotation.x = damp(rig.leftKnee.rotation.x, -0.2, 10);
    return;
  } else if (rig.defeatTime > 0) {
    rig.defeatTime = 0;
    rig.hips.rotation.set(0, 0, 0);
  }

  // Victory animation (proud raised weapon stance)
  if (state.victory) {
    rig.victoryTime += dt;
    const wave = Math.sin(rig.victoryTime * 3.0);
    rig.hips.position.y = damp(rig.hips.position.y, 0.94 + Math.abs(wave) * 0.02, 8);
    rig.hips.rotation.set(0, 0, 0);
    rig.spine.rotation.x = damp(rig.spine.rotation.x, -0.06, 6);
    rig.chest.rotation.y = damp(rig.chest.rotation.y, 0.15, 6);
    rig.rightShoulder.rotation.set(
      damp(rig.rightShoulder.rotation.x, 1.35 + wave * 0.12, 6),
      damp(rig.rightShoulder.rotation.y, -0.1, 6),
      damp(rig.rightShoulder.rotation.z, -0.18, 6)
    );
    rig.rightElbow.rotation.x = damp(rig.rightElbow.rotation.x, 0.55, 6);
    rig.leftShoulder.rotation.set(
      damp(rig.leftShoulder.rotation.x, 0.9 + Math.cos(rig.victoryTime * 2.5) * 0.25, 6),
      0,
      0.25
    );
    rig.leftElbow.rotation.x = damp(rig.leftElbow.rotation.x, 0.65, 6);
    rig.leftHip.rotation.x = damp(rig.leftHip.rotation.x, 0.08, 6);
    rig.rightHip.rotation.x = damp(rig.rightHip.rotation.x, -0.08, 6);
    rig.leftKnee.rotation.x = damp(rig.leftKnee.rotation.x, -0.1, 6);
    rig.rightKnee.rotation.x = damp(rig.rightKnee.rotation.x, -0.1, 6);
    return;
  }

  rig.recoilAmount = Math.max(0, rig.recoilAmount - dt * 9.5);
  rig.landSquash = Math.max(0, rig.landSquash - dt * 5.0);
  rig.crouchBlend = damp(rig.crouchBlend, state.crouching ? 1 : 0, 12);
  rig.aimBlend = damp(rig.aimBlend, state.aiming ? 1 : 0, 14);
  rig.reloadBlend = damp(rig.reloadBlend, state.reloading ? 1 : 0, 10);
  rig.switchBlend = damp(rig.switchBlend, state.switching ? 1 : 0, 14);
  rig.throwBlend = damp(rig.throwBlend, state.throwing ? 1 : 0, 16);
  const chargeVal = state.throwCharge ?? 0;

  const speedNorm = Math.min(1, state.speed / Math.max(0.1, state.maxSpeed));
  const freq = state.sprinting ? 12.0 : state.crouching ? 6.5 : 8.8;
  if (speedNorm > 0.05 && state.grounded) {
    rig.stridePhase += dt * freq * (0.45 + 0.65 * speedNorm);
  }

  const s = Math.sin(rig.stridePhase);
  const c = Math.cos(rig.stridePhase);
  const breath = Math.sin(elapsed * 2.1);

  // Hips height & bobbing
  const crouchDrop = rig.crouchBlend * 0.28;
  const runBob = state.grounded ? Math.abs(s) * 0.055 * speedNorm : 0;
  const idleBob = breath * 0.012 * (1 - speedNorm);
  const targetHipY = 0.94 - crouchDrop + runBob + idleBob - rig.landSquash * 0.14;
  rig.hips.position.y = damp(rig.hips.position.y, targetHipY, 16);
  rig.hips.rotation.x = damp(rig.hips.rotation.x, rig.crouchBlend * 0.14 + (state.sprinting ? 0.14 : 0), 10);
  rig.hips.rotation.y = damp(rig.hips.rotation.y, s * 0.08 * speedNorm, 12);

  // Legs
  if (!state.grounded) {
    rig.leftHip.rotation.x = damp(rig.leftHip.rotation.x, 0.42, 10);
    rig.rightHip.rotation.x = damp(rig.rightHip.rotation.x, -0.26, 10);
    rig.leftKnee.rotation.x = damp(rig.leftKnee.rotation.x, -0.85, 10);
    rig.rightKnee.rotation.x = damp(rig.rightKnee.rotation.x, -0.55, 10);
  } else {
    const strideAmp = (state.sprinting ? 0.85 : 0.62) * speedNorm;
    const lHipTarget = s * strideAmp + rig.crouchBlend * 0.58;
    const rHipTarget = -s * strideAmp + rig.crouchBlend * 0.58;
    const lKneeTarget =
      -Math.max(0, -c) * strideAmp * 1.15 - rig.crouchBlend * 0.85 - rig.landSquash * 0.45;
    const rKneeTarget =
      -Math.max(0, c) * strideAmp * 1.15 - rig.crouchBlend * 0.85 - rig.landSquash * 0.45;

    rig.leftHip.rotation.x = damp(rig.leftHip.rotation.x, lHipTarget, 14);
    rig.rightHip.rotation.x = damp(rig.rightHip.rotation.x, rHipTarget, 14);
    rig.leftKnee.rotation.x = damp(rig.leftKnee.rotation.x, lKneeTarget, 14);
    rig.rightKnee.rotation.x = damp(rig.rightKnee.rotation.x, rKneeTarget, 14);
  }

  // Spine & torso pitch/twist + reactive damage flinch / explosion stagger snap
  const flinchKick = rig.flinchAmount * (rig.hitFlashHead ? 0.44 : 0.28);
  const leanForward =
    (state.sprinting ? 0.2 : 0.06 * speedNorm) +
    rig.crouchBlend * 0.16 -
    rig.recoilAmount * 0.07 -
    flinchKick -
    chargeVal * 0.22 +
    rig.throwBlend * 0.3;
  rig.spine.rotation.x = damp(rig.spine.rotation.x, leanForward, 14);
  rig.spine.rotation.z = damp(rig.spine.rotation.z, rig.flinchAmount * 0.16 * rig.flinchSide, 14);
  rig.chest.rotation.y = damp(
    rig.chest.rotation.y,
    -s * 0.1 * speedNorm * (1 - rig.aimBlend) -
      rig.aimBlend * 0.16 +
      rig.flinchAmount * 0.34 * rig.flinchSide -
      chargeVal * 0.38 +
      rig.throwBlend * 0.35,
    14
  );

  // Head tracks vertical aim slightly + sharp snap back on headshot / blast shock
  rig.head.rotation.x = damp(
    rig.head.rotation.x,
    THREE.MathUtils.clamp(state.lookPitch * 0.45 - rig.flinchAmount * (rig.hitFlashHead ? 0.56 : 0.22), -0.68, 0.45),
    16
  );
  rig.head.rotation.z = damp(rig.head.rotation.z, rig.flinchAmount * 0.22 * rig.flinchSide, 14);
  rig.head.rotation.y = damp(rig.head.rotation.y, rig.aimBlend * 0.16 + Math.sin(elapsed * 0.7) * 0.03 * (1 - speedNorm), 10);

  // Arms & weapon stance (ready / sprint-low / aim-high / reload / switch / grenade throw)
  const sprintFactor = state.sprinting && !state.aiming && !state.reloading ? 1 : 0;
  const reloadWave = state.reloading ? Math.sin(state.reloadProgress * Math.PI * 2) : 0;

  // Right arm holds rifle grip
  let rShX = 1.25 + rig.aimBlend * 0.22 - sprintFactor * 0.6 + rig.recoilAmount * 0.28 + breath * 0.02;
  let rShZ = -0.14 + sprintFactor * 0.35;
  let rElX = 0.28 - rig.aimBlend * 0.1 + sprintFactor * 0.45;
  rShX -= rig.switchBlend * 0.75;
  rShX -= rig.reloadBlend * 0.22;

  rig.rightShoulder.rotation.x = damp(rig.rightShoulder.rotation.x, rShX, 16);
  rig.rightShoulder.rotation.y = damp(rig.rightShoulder.rotation.y, -0.08 - rig.aimBlend * 0.06, 14);
  rig.rightShoulder.rotation.z = damp(rig.rightShoulder.rotation.z, rShZ, 14);
  rig.rightElbow.rotation.x = damp(rig.rightElbow.rotation.x, rElX, 16);

  // Left arm supports handguard (or drops to reload / pulls back & snaps forward to throw grenade)
  let lShX = 1.32 + rig.aimBlend * 0.18 - sprintFactor * 0.55 + rig.recoilAmount * 0.2;
  let lShZ = 0.36;
  let lElX = 0.52 - rig.aimBlend * 0.08;
  if (state.reloading) {
    lShX = 0.95 + reloadWave * 0.35;
    lShZ = 0.12;
    lElX = 0.85 - reloadWave * 0.3;
  } else if (rig.throwBlend > 0.05) {
    lShX = 1.75;
    lShZ = 0.22;
    lElX = 0.18;
  } else if (chargeVal > 0.02) {
    lShX = THREE.MathUtils.lerp(1.4, -0.75, chargeVal);
    lShZ = 0.58;
    lElX = THREE.MathUtils.lerp(0.6, 1.35, chargeVal);
  }
  rig.leftShoulder.rotation.x = damp(rig.leftShoulder.rotation.x, lShX, 16);
  rig.leftShoulder.rotation.z = damp(rig.leftShoulder.rotation.z, lShZ, 16);
  rig.leftElbow.rotation.x = damp(rig.leftElbow.rotation.x, lElX, 16);

  // Weapon orientation inside right elbow mount so barrel always points forward (-Z)
  rig.weaponMount.position.set(-0.04, -0.22, -0.06 + rig.recoilAmount * 0.05);
  rig.weaponMount.rotation.set(
    -rShX - rElX + 0.08 + rig.recoilAmount * 0.14 - rig.reloadBlend * 0.35 + state.lookPitch * 0.35,
    0.06,
    rig.reloadBlend * 0.32
  );

  // Animate mag drop during reload
  if (rig.activeWeapon) {
    const drop = state.reloading
      ? Math.sin(Math.min(1, state.reloadProgress * 1.15) * Math.PI) * 0.16
      : 0;
    rig.activeWeapon.magMesh.position.y =
      rig.activeWeapon.id === 'm870'
        ? -0.012
        : (rig.activeWeapon.id === 'vx9' ? -0.11 : -0.095) - drop;
  }
}

/* =========================================================================
   COMPOSITE ENVIRONMENT PROP BUILDERS
   ========================================================================= */

export function buildAbandonedBuilding(
  w: number,
  h: number,
  d: number,
  textures: ProceduralTextureSet,
  tintHex = 0xa8a49c
): THREE.Group {
  const g = new THREE.Group();
  const facadeMat = new THREE.MeshStandardMaterial({
    color: tintHex,
    map: textures.buildingFacadeMap,
    bumpMap: textures.buildingFacadeBump,
    bumpScale: 0.08,
    roughness: 0.88,
    metalness: 0.06,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x5c5852,
    map: textures.concreteMap,
    roughness: 0.92,
    metalness: 0.05,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x454b52,
    map: textures.ironPlateMap,
    bumpMap: textures.ironPlateBump,
    bumpScale: 0.06,
    roughness: 0.48,
    metalness: 0.78,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), facadeMat);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Ground-floor concrete plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 1.4, d + 0.5), trimMat);
  plinth.position.y = 0.7;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  // Roof cornice parapet
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 0.85, d + 0.7), trimMat);
  parapet.position.y = h + 0.25;
  parapet.castShadow = true;
  g.add(parapet);

  // Rooftop mechanical unit + antenna
  const hvac = new THREE.Mesh(new THREE.BoxGeometry(w * 0.26, 1.4, d * 0.24), metalMat);
  hvac.position.set(w * 0.16, h + 0.9, -d * 0.12);
  hvac.castShadow = true;
  g.add(hvac);

  const stairwell = new THREE.Mesh(new THREE.BoxGeometry(w * 0.22, 2.4, d * 0.22), trimMat);
  stairwell.position.set(-w * 0.22, h + 1.2, d * 0.18);
  stairwell.castShadow = true;
  g.add(stairwell);

  // Entrance canopy
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(Math.min(5.5, w * 0.45), 0.28, 2.1), metalMat);
  canopy.position.set(0, 3.4, d / 2 + 1.0);
  canopy.castShadow = true;
  g.add(canopy);

  return g;
}

export function buildWarehouse(
  w: number,
  h: number,
  d: number,
  textures: ProceduralTextureSet,
  tintHex = 0x6f7982
): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({
    color: tintHex,
    map: textures.corrugatedMap,
    bumpMap: textures.corrugatedBump,
    bumpScale: 0.1,
    roughness: 0.62,
    metalness: 0.52,
  });
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x6b6862,
    map: textures.concreteMap,
    roughness: 0.92,
    metalness: 0.05,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x3f464e,
    map: textures.corrugatedMap,
    roughness: 0.52,
    metalness: 0.65,
  });
  const doorMat = new THREE.MeshStandardMaterial({
    color: 0x453b31,
    map: textures.corrugatedMap,
    roughness: 0.72,
    metalness: 0.38,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 1.2, d + 0.3), baseMat);
  base.position.y = 0.6;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Sloped twin-pitch roof
  const roofL = new THREE.Mesh(new THREE.BoxGeometry(w * 0.56, 0.38, d + 1.0), roofMat);
  roofL.position.set(-w * 0.25, h + 0.95, 0);
  roofL.rotation.z = 0.16;
  roofL.castShadow = true;
  g.add(roofL);

  const roofR = new THREE.Mesh(new THREE.BoxGeometry(w * 0.56, 0.38, d + 1.0), roofMat);
  roofR.position.set(w * 0.25, h + 0.95, 0);
  roofR.rotation.z = -0.16;
  roofR.castShadow = true;
  g.add(roofR);

  // Loading bay roll-up doors
  for (const bx of [-w * 0.25, w * 0.25]) {
    const bay = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.8, 0.24), doorMat);
    bay.position.set(bx, 1.9, d / 2 + 0.1);
    g.add(bay);
  }

  // Rooftop exhaust vents
  for (let i = -1; i <= 1; i++) {
    const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 1.1, 8), roofMat);
    vent.position.set(i * (w * 0.26), h + 1.85, 0);
    vent.castShadow = true;
    g.add(vent);
  }

  return g;
}

export function buildShippingContainer(
  colorHex: number,
  textures: ProceduralTextureSet
): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    map: textures.corrugatedMap,
    bumpMap: textures.corrugatedBump,
    bumpScale: 0.09,
    roughness: 0.62,
    metalness: 0.45,
  });
  const cornerMat = new THREE.MeshStandardMaterial({
    color: 0x26292e,
    roughness: 0.48,
    metalness: 0.72,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.6, 2.5), mat);
  body.position.y = 1.3;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Corner frame pillars
  for (const sx of [-3.06, 3.06]) {
    for (const sz of [-1.22, 1.22]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.66, 0.18), cornerMat);
      post.position.set(sx, 1.33, sz);
      g.add(post);
    }
  }
  // Vertical door lock bars
  for (const lz of [-0.55, -0.2, 0.2, 0.55]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.35, 6), cornerMat);
    bar.position.set(3.13, 1.3, lz);
    g.add(bar);
  }
  return g;
}

export function buildDestroyedVehicle(
  kind: 'sedan' | 'truck',
  colorHex: number,
  textures: ProceduralTextureSet
): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.78,
    metalness: 0.35,
  });
  const scorchMat = new THREE.MeshStandardMaterial({
    color: 0x232220,
    roughness: 0.92,
    metalness: 0.18,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x1d262e,
    roughness: 0.18,
    metalness: 0.85,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x18191b,
    roughness: 0.9,
    metalness: 0.05,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x5c6066,
    roughness: 0.4,
    metalness: 0.8,
  });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(kind === 'truck' ? 6.8 : 5.2, kind === 'truck' ? 3.2 : 2.6),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.6,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  g.add(shadow);

  if (kind === 'sedan') {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 4.35), bodyMat);
    chassis.position.set(0, 0.68, 0);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    g.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.6, 2.05), bodyMat);
    cabin.position.set(0, 1.32, 0.12);
    cabin.castShadow = true;
    g.add(cabin);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.48, 2.1), glassMat);
    windshield.position.set(0, 1.29, 0.12);
    g.add(windshield);

    const hoodBurn = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 1.15), scorchMat);
    hoodBurn.position.set(0, 1.05, -1.45);
    g.add(hoodBurn);

    const bumperF = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.24, 0.22), scorchMat);
    bumperF.position.set(0, 0.42, -2.18);
    g.add(bumperF);
    const bumperR = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.24, 0.22), scorchMat);
    bumperR.position.set(0, 0.42, 2.18);
    g.add(bumperR);

    for (const wx of [-0.94, 0.94]) {
      for (const wz of [-1.32, 1.32]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 12), tireMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.36, wz);
        wheel.castShadow = true;
        g.add(wheel);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.28, 8), rimMat);
        rim.rotation.z = Math.PI / 2;
        rim.position.set(wx, 0.36, wz);
        g.add(rim);
      }
    }
  } else {
    // Tactical cargo truck
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.45, 5.9), scorchMat);
    chassis.position.set(0, 0.68, 0);
    chassis.castShadow = true;
    g.add(chassis);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.26, 1.48, 2.0), bodyMat);
    cab.position.set(0, 1.56, -1.75);
    cab.castShadow = true;
    g.add(cab);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.56, 0.14), glassMat);
    glass.position.set(0, 1.82, -2.74);
    g.add(glass);

    const cargoBed = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.55, 3.6), bodyMat);
    cargoBed.position.set(0, 1.68, 1.15);
    cargoBed.castShadow = true;
    g.add(cargoBed);

    const tarp = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.18, 3.56, 10, 1, false, 0, Math.PI),
      new THREE.MeshStandardMaterial({
        color: 0x4b4c3d,
        roughness: 0.92,
        metalness: 0.04,
      })
    );
    tarp.rotation.z = Math.PI / 2;
    tarp.rotation.y = Math.PI / 2;
    tarp.position.set(0, 2.25, 1.15);
    tarp.scale.set(1, 0.58, 1);
    tarp.castShadow = true;
    g.add(tarp);

    for (const wx of [-1.14, 1.14]) {
      for (const wz of [-1.95, 0.55, 1.95]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.34, 12), tireMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.5, wz);
        wheel.castShadow = true;
        g.add(wheel);
      }
    }
  }

  return g;
}

export function buildJerseyBarrier(
  length: number,
  textures: ProceduralTextureSet
): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x9b978d,
    map: textures.concreteMap,
    bumpMap: textures.concreteBump,
    bumpScale: 0.06,
    roughness: 0.92,
    metalness: 0.04,
  });

  const shape = new THREE.Shape();
  shape.moveTo(-0.42, 0);
  shape.lineTo(0.42, 0);
  shape.lineTo(0.32, 0.32);
  shape.lineTo(0.18, 1.12);
  shape.lineTo(-0.18, 1.12);
  shape.lineTo(-0.32, 0.32);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: length,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -length / 2);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);

  // Subtle hazard stripe band
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.39, 0.14, length * 0.85),
    new THREE.MeshStandardMaterial({ color: 0xb8862e, roughness: 0.72, metalness: 0.08 })
  );
  stripe.position.y = 0.86;
  g.add(stripe);

  return g;
}

export function buildSandbagWall(length: number): THREE.Group {
  const g = new THREE.Group();
  const bagMat = new THREE.MeshStandardMaterial({
    color: 0x8e7c5b,
    roughness: 0.95,
    metalness: 0.02,
  });
  const rows = 4;
  const cols = Math.max(2, Math.floor(length / 0.78));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.28, 0.5), bagMat);
      const offset = (r % 2) * 0.34 - (cols * 0.76) / 2 + 0.38;
      bag.position.set(offset + c * 0.76, 0.14 + r * 0.27, (r % 2 === 0 ? 0.03 : -0.03));
      bag.castShadow = true;
      bag.receiveShadow = true;
      g.add(bag);
    }
  }
  return g;
}

export function buildWatchtower(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x4b5150,
    roughness: 0.58,
    metalness: 0.62,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x6b5a42,
    map: textures.woodCrateMap,
    roughness: 0.88,
    metalness: 0.05,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x3b423c,
    map: textures.corrugatedMap,
    roughness: 0.65,
    metalness: 0.5,
  });

  for (const sx of [-1.8, 1.8]) {
    for (const sz of [-1.8, 1.8]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 7.6, 0.28), steelMat);
      leg.position.set(sx, 3.8, sz);
      leg.castShadow = true;
      g.add(leg);
    }
  }

  // Elevated platform + railing walls
  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.32, 4.4), woodMat);
  deck.position.y = 5.2;
  deck.castShadow = true;
  deck.receiveShadow = true;
  g.add(deck);

  const railN = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.05, 0.18), woodMat);
  railN.position.set(0, 5.85, -2.1);
  railN.castShadow = true;
  g.add(railN);
  const railS = railN.clone();
  railS.position.z = 2.1;
  g.add(railS);
  const railW = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, 4.2), woodMat);
  railW.position.set(-2.1, 5.85, 0);
  railW.castShadow = true;
  g.add(railW);
  const railE = railW.clone();
  railE.position.x = 2.1;
  g.add(railE);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.28, 4.8), roofMat);
  roof.position.y = 7.75;
  roof.castShadow = true;
  g.add(roof);

  // Mid bracing beams
  for (const sz of [-1.8, 1.8]) {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.16, 0.16), steelMat);
    brace.position.set(0, 2.6, sz);
    g.add(brace);
  }
  return g;
}

export function buildTree(scale = 1, desert = false): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x4c3a2b,
    roughness: 0.94,
    metalness: 0.02,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: desert ? 0x5c6840 : 0x3b4d32,
    roughness: 0.88,
    metalness: 0.02,
  });
  const leafDarkMat = new THREE.MeshStandardMaterial({
    color: desert ? 0x475232 : 0x2c3b25,
    roughness: 0.92,
    metalness: 0.02,
  });

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16 * scale, 0.3 * scale, 3.2 * scale, 8),
    trunkMat
  );
  trunk.position.y = 1.6 * scale;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const clusters: [number, number, number, number, boolean][] = [
    [0, 3.6, 0, 1.55, false],
    [0.9, 3.2, 0.4, 1.05, true],
    [-0.85, 3.35, -0.5, 1.12, true],
    [0.2, 4.45, -0.3, 1.0, false],
    [-0.35, 3.0, 0.85, 0.95, true],
  ];
  for (const [cx, cy, cz, r, dark] of clusters) {
    const foliage = new THREE.Mesh(
      new THREE.DodecahedronGeometry(r * scale, 1),
      dark ? leafDarkMat : leafMat
    );
    foliage.position.set(cx * scale, cy * scale, cz * scale);
    foliage.scale.set(1.05, 0.82, 1.02);
    foliage.castShadow = true;
    foliage.receiveShadow = true;
    g.add(foliage);
  }
  return g;
}

export function buildJungleBush(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const leafA = new THREE.MeshStandardMaterial({
    color: 0x2f4b26,
    roughness: 0.9,
    metalness: 0.02,
  });
  const leafB = new THREE.MeshStandardMaterial({
    color: 0x426330,
    roughness: 0.86,
    metalness: 0.02,
  });
  const parts: [number, number, number, number, boolean][] = [
    [0, 0.55, 0, 0.82, false],
    [0.55, 0.4, 0.25, 0.58, true],
    [-0.5, 0.42, -0.25, 0.6, true],
    [0.12, 0.46, -0.52, 0.52, false],
  ];
  for (const [bx, by, bz, r, light] of parts) {
    const m = new THREE.Mesh(
      new THREE.DodecahedronGeometry(r * scale, 1),
      light ? leafB : leafA
    );
    m.position.set(bx * scale, by * scale, bz * scale);
    m.scale.set(1.15, 0.68, 1.1);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  }
  return g;
}

export function buildTractorProp(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();

  const paintMat = new THREE.MeshStandardMaterial({
    color: 0x9b3426,
    map: textures.ironPlateMap,
    bumpMap: textures.ironPlateBump,
    bumpScale: 0.04,
    roughness: 0.48,
    metalness: 0.45,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x2f343a,
    map: textures.ironPlateMap,
    bumpMap: textures.ironPlateBump,
    bumpScale: 0.05,
    roughness: 0.44,
    metalness: 0.82,
  });
  const rustMat = new THREE.MeshStandardMaterial({
    color: 0x5c3c28,
    roughness: 0.82,
    metalness: 0.45,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x17181a,
    roughness: 0.94,
    metalness: 0.05,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xbda14a,
    roughness: 0.42,
    metalness: 0.68,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x22323d,
    roughness: 0.14,
    metalness: 0.86,
  });
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xffe4ad,
    emissive: 0xffb84d,
    emissiveIntensity: 0.7,
    roughness: 0.25,
  });

  // Soft ground contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 5.2),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.68,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  g.add(shadow);

  // Heavy iron chassis frame
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.42, 3.6), ironMat);
  chassis.position.set(0, 0.88, 0.1);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  g.add(chassis);

  // Engine hood + front radiator grille
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.92, 1.95), paintMat);
  hood.position.set(0, 1.48, -0.78);
  hood.castShadow = true;
  hood.receiveShadow = true;
  g.add(hood);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.74, 0.08), ironMat);
  grille.position.set(0, 1.45, -1.77);
  g.add(grille);

  for (let i = -3; i <= 3; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.04, 0.1), rimMat);
    slat.position.set(0, 1.45 + i * 0.095, -1.78);
    g.add(slat);
  }

  // Headlights
  for (const hx of [-0.58, 0.58]) {
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 10), ironMat);
    housing.rotation.x = Math.PI / 2;
    housing.position.set(hx, 1.56, -1.62);
    g.add(housing);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.09, 10), lampMat);
    lens.rotation.y = Math.PI;
    lens.position.set(hx, 1.56, -1.695);
    g.add(lens);
  }

  // Vertical iron exhaust pipe + muffler
  const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.55, 10), rustMat);
  muffler.position.set(0.46, 2.25, -1.12);
  muffler.castShadow = true;
  g.add(muffler);
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.95, 8), ironMat);
  stack.position.set(0.46, 2.72, -1.12);
  stack.castShadow = true;
  g.add(stack);

  // Rear axle housing & cab fenders
  const rearAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.25, 10), ironMat);
  rearAxle.rotation.z = Math.PI / 2;
  rearAxle.position.set(0, 0.85, 1.02);
  g.add(rearAxle);

  for (const fx of [-0.95, 0.95]) {
    const fender = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 1.45), paintMat);
    fender.position.set(fx, 1.88, 1.02);
    fender.castShadow = true;
    g.add(fender);
  }

  // Driver deck, seat & steering column
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.14, 1.35), ironMat);
  deck.position.set(0, 1.16, 0.72);
  g.add(deck);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.46), tireMat);
  seat.position.set(0, 1.56, 1.0);
  g.add(seat);
  const steer = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 12), ironMat);
  steer.rotation.x = Math.PI / 3;
  steer.position.set(0, 1.86, 0.34);
  g.add(steer);

  // Enclosed roll-cage cab with iron pillars, glass & roof
  const cabFloorY = 1.24;
  for (const px of [-0.74, 0.74]) {
    for (const pz of [0.18, 1.48]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.62, 0.08), ironMat);
      pillar.position.set(px, cabFloorY + 0.81, pz);
      pillar.castShadow = true;
      g.add(pillar);
    }
  }
  const cabGlassF = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.08, 0.04), glassMat);
  cabGlassF.position.set(0, 2.28, 0.18);
  g.add(cabGlassF);
  const cabGlassB = cabGlassF.clone();
  cabGlassB.position.z = 1.48;
  g.add(cabGlassB);
  const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.16, 1.64), paintMat);
  cabRoof.position.set(0, 2.94, 0.83);
  cabRoof.castShadow = true;
  g.add(cabRoof);

  // Rear heavy iron hitch bar
  const hitch = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 0.62), ironMat);
  hitch.position.set(0, 0.66, 2.02);
  g.add(hitch);

  // Massive treaded rear wheels + steel hubs
  for (const wx of [-1.05, 1.05]) {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.48, 18), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, 0.86, 1.02);
    tire.castShadow = true;
    tire.receiveShadow = true;
    g.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.51, 12), rimMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(wx, 0.86, 1.02);
    g.add(rim);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.55, 8), ironMat);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(wx, 0.86, 1.02);
    g.add(hub);
  }

  // Smaller steerable front wheels
  for (const wx of [-0.78, 0.78]) {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.28, 14), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, 0.46, -1.32);
    tire.castShadow = true;
    g.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.31, 10), rimMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(wx, 0.46, -1.32);
    g.add(rim);
  }

  return g;
}

export function buildAlleyBuilding(
  w: number,
  h: number,
  d: number,
  textures: ProceduralTextureSet,
  tintHex = 0xc9b49c
): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({
    color: tintHex,
    map: textures.brickAlleyMap,
    bumpMap: textures.brickAlleyBump,
    bumpScale: 0.1,
    roughness: 0.9,
    metalness: 0.04,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x5c5347,
    map: textures.concreteMap,
    roughness: 0.94,
    metalness: 0.04,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x3b4248,
    map: textures.ironPlateMap,
    bumpMap: textures.ironPlateBump,
    bumpScale: 0.05,
    roughness: 0.52,
    metalness: 0.74,
  });
  const shutterMat = new THREE.MeshStandardMaterial({
    color: 0x535b63,
    map: textures.corrugatedMap,
    bumpMap: textures.corrugatedBump,
    bumpScale: 0.09,
    roughness: 0.54,
    metalness: 0.68,
  });
  const lampGlow = new THREE.MeshStandardMaterial({
    color: 0xffd592,
    emissive: 0xffa638,
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Rooftop brick parapet + iron railing
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.7, d + 0.35), trimMat);
  parapet.position.y = h + 0.35;
  parapet.castShadow = true;
  g.add(parapet);

  // Rolled iron shop shutter on front & back lower levels
  const shW = Math.min(3.4, w * 0.55);
  for (const sz of [-d / 2 - 0.08, d / 2 + 0.08]) {
    const shutter = new THREE.Mesh(new THREE.BoxGeometry(shW, 2.7, 0.16), shutterMat);
    shutter.position.set(0, 1.35, sz);
    g.add(shutter);

    // Rolled shutter canopy box
    const box = new THREE.Mesh(new THREE.BoxGeometry(shW + 0.3, 0.35, 0.36), ironMat);
    box.position.set(0, 2.85, sz + (sz > 0 ? 0.1 : -0.1));
    g.add(box);
  }

  // Protruding iron balcony if tall enough
  if (h >= 6.5) {
    const bY = 4.3;
    const bZ = d / 2 + 0.72;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(Math.min(4.8, w * 0.65), 0.2, 1.45), trimMat);
    slab.position.set(0, bY, bZ);
    slab.castShadow = true;
    g.add(slab);

    const railTop = new THREE.Mesh(new THREE.BoxGeometry(Math.min(4.8, w * 0.65), 0.08, 0.08), ironMat);
    railTop.position.set(0, bY + 0.95, d / 2 + 1.4);
    g.add(railTop);
    for (let i = -3; i <= 3; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 0.06), ironMat);
      bar.position.set(i * (Math.min(4.4, w * 0.58) / 6), bY + 0.5, d / 2 + 1.4);
      g.add(bar);
    }

    // Small warm wall lantern beside balcony
    const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.22), lampGlow);
    lantern.position.set(Math.min(2.1, w * 0.3), bY + 0.5, d / 2 + 0.24);
    g.add(lantern);
  }

  // Rooftop galvanized water tank
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 1.45, 12), ironMat);
  tank.position.set(w * 0.22, h + 1.42, -d * 0.14);
  tank.castShadow = true;
  g.add(tank);

  return g;
}

export function buildJungleBunker(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const concMat = new THREE.MeshStandardMaterial({
    color: 0x5c6252,
    map: textures.concreteMap,
    bumpMap: textures.concreteBump,
    bumpScale: 0.1,
    roughness: 0.94,
    metalness: 0.04,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x383e3b,
    map: textures.ironPlateMap,
    bumpMap: textures.ironPlateBump,
    bumpScale: 0.06,
    roughness: 0.56,
    metalness: 0.72,
  });
  const mossCapMat = new THREE.MeshStandardMaterial({
    color: 0x3e592d,
    roughness: 0.95,
    metalness: 0.02,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.8, 5.2), concMat);
  base.position.y = 1.4;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Dark firing slit recess framed with iron beam
  const slit = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.45, 0.25),
    new THREE.MeshBasicMaterial({ color: 0x101311 })
  );
  slit.position.set(0, 1.95, 2.55);
  g.add(slit);
  const beam = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.22, 0.42), ironMat);
  beam.position.set(0, 2.26, 2.56);
  g.add(beam);

  // Reinforced concrete roof slab with moss overhang
  const roof = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.55, 6.0), concMat);
  roof.position.y = 3.05;
  roof.castShadow = true;
  g.add(roof);
  const moss = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.24, 5.5), mossCapMat);
  moss.position.y = 3.4;
  g.add(moss);

  // Side armored steel entry door
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.1, 1.25), ironMat);
  door.position.set(3.42, 1.05, 0);
  g.add(door);

  return g;
}

export interface PracticeTarget {
  group: THREE.Group;
  hinge: THREE.Group;
  bodyHit: THREE.Mesh;
  headHit: THREE.Mesh;
  plateMat: THREE.MeshStandardMaterial;
  alive: boolean;
  downAngle: number;
  flashTimer: number;
  basePos: THREE.Vector3;
}

export function buildPracticeTarget(pos: THREE.Vector3, rotY = 0): PracticeTarget {
  const group = new THREE.Group();
  group.position.copy(pos);
  group.rotation.y = rotY;

  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x35393e,
    roughness: 0.65,
    metalness: 0.6,
  });
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0xd99b26,
    roughness: 0.46,
    metalness: 0.58,
  });
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x1e2226,
    roughness: 0.6,
    metalness: 0.3,
  });

  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 0.55), baseMat);
  stand.position.y = 0.07;
  stand.castShadow = true;
  stand.receiveShadow = true;
  group.add(stand);

  const hinge = new THREE.Group();
  hinge.position.y = 0.14;
  group.add(hinge);

  const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 0.12), baseMat);
  post.position.y = 0.36;
  post.castShadow = true;
  hinge.add(post);

  const bodyHit = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.86, 0.09), plateMat);
  bodyHit.position.y = 1.05;
  bodyHit.castShadow = true;
  hinge.add(bodyHit);

  const bullseye = new THREE.Mesh(new THREE.CircleGeometry(0.19, 14), ringMat);
  bullseye.position.set(0, 1.08, 0.048);
  hinge.add(bullseye);

  const headHit = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.09, 14), plateMat);
  headHit.rotation.x = Math.PI / 2;
  headHit.position.y = 1.66;
  headHit.castShadow = true;
  hinge.add(headHit);

  const headDot = new THREE.Mesh(new THREE.CircleGeometry(0.085, 12), ringMat);
  headDot.position.set(0, 1.66, 0.048);
  hinge.add(headDot);

  return {
    group,
    hinge,
    bodyHit,
    headHit,
    plateMat,
    alive: true,
    downAngle: 0,
    flashTimer: 0,
    basePos: pos.clone(),
  };
}

export function buildPickupModel(kind: 'medkit' | 'ammo'): THREE.Group {
  const g = new THREE.Group();
  const isMed = kind === 'medkit';

  const caseMat = new THREE.MeshStandardMaterial({
    color: isMed ? 0xe8edf2 : 0x3f4e34,
    roughness: 0.42,
    metalness: 0.35,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: isMed ? 0xef4444 : 0xf59e0b,
    emissive: isMed ? 0x7f1d1d : 0x78350f,
    emissiveIntensity: 0.55,
    roughness: 0.35,
    metalness: 0.25,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x26292e,
    roughness: 0.4,
    metalness: 0.8,
  });

  // Main beveled tactical crate
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.38, 0.48), caseMat);
  box.position.y = 0.42;
  box.castShadow = true;
  g.add(box);

  // Corner metal latches
  for (const sx of [-0.26, 0.26]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.4, 0.5), metalMat);
    strap.position.set(sx, 0.42, 0);
    g.add(strap);
  }

  // Top carry handle
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.08), metalMat);
  handle.position.set(0, 0.65, 0);
  g.add(handle);

  if (isMed) {
    // Red relief cross on both front & back faces
    for (const sz of [-0.248, 0.248]) {
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.065, 0.02), accentMat);
      hBar.position.set(0, 0.42, sz);
      g.add(hBar);
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.22, 0.02), accentMat);
      vBar.position.set(0, 0.42, sz);
      g.add(vBar);
    }
  } else {
    // Amber brass bullet trio emblem
    for (const ox of [-0.1, 0, 0.1]) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.18, 8), accentMat);
      bar.position.set(ox, 0.42, -0.25);
      g.add(bar);
      const barB = bar.clone();
      barB.position.z = 0.25;
      g.add(barB);
    }
  }

  // Ground halo ring
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.58, 24),
    new THREE.MeshBasicMaterial({
      color: isMed ? 0x22c55e : 0xf59e0b,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  g.add(ring);

  return g;
}

export function buildGrenadeMesh(): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x3b4832,
    roughness: 0.58,
    metalness: 0.35,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x8f969e,
    roughness: 0.32,
    metalness: 0.85,
  });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), bodyMat);
  body.scale.set(0.95, 1.18, 0.95);
  body.castShadow = true;
  g.add(body);

  const fuze = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.06, 8), metalMat);
  fuze.position.y = 0.11;
  g.add(fuze);

  const spoon = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.12, 0.045), metalMat);
  spoon.position.set(0.055, 0.06, 0);
  spoon.rotation.z = -0.2;
  g.add(spoon);

  const band = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.009, 6, 12), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.02;
  g.add(band);

  return g;
}

export interface FpsViewModel {
  root: THREE.Group;
  weapon: WeaponModel;
  leftHand: THREE.Group;
  rightHand: THREE.Group;
}

export function buildFpsViewModel(
  weaponId: WeaponId,
  charSpec: CharacterSpec,
  textures: ProceduralTextureSet
): FpsViewModel {
  const root = new THREE.Group();
  const weapon = buildWeaponModel(weaponId, textures);
  // Keep FPS weapon crisp and never self-shadow flickering
  weapon.group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = false;
      obj.receiveShadow = false;
    }
  });
  root.add(weapon.group);

  const sleeveMat = new THREE.MeshStandardMaterial({
    color: charSpec.palette.suit,
    map: textures.camoFabricMap,
    roughness: 0.82,
    metalness: 0.06,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    color: charSpec.palette.gear,
    roughness: 0.72,
    metalness: 0.16,
  });
  const knuckleMat = new THREE.MeshStandardMaterial({
    color: 0x262a30,
    roughness: 0.38,
    metalness: 0.72,
  });

  const makeArm = (isRight: boolean) => {
    const g = new THREE.Group();
    const forearm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.052, 0.36, 10),
      sleeveMat
    );
    forearm.rotation.x = Math.PI / 2 - 0.18;
    forearm.position.set(isRight ? 0.02 : -0.05, -0.05, 0.18);
    g.add(forearm);

    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.064, 0.092), gloveMat);
    palm.position.set(0, -0.01, 0);
    g.add(palm);

    const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.018, 0.03), knuckleMat);
    knuckle.position.set(0, 0.025, -0.022);
    g.add(knuckle);

    // Tactical thumb cuff
    const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 0.046), gloveMat);
    thumb.position.set(isRight ? -0.042 : 0.042, 0.01, -0.012);
    g.add(thumb);
    return g;
  };

  const rightHand = makeArm(true);
  rightHand.position.set(
    0.0,
    weaponId === 'm9' ? -0.075 : -0.088,
    weaponId === 'm9' ? 0.04 : 0.125
  );
  root.add(rightHand);

  const leftHand = makeArm(false);
  if (weaponId === 'm9') {
    leftHand.position.set(-0.028, -0.082, 0.03);
    leftHand.rotation.y = 0.25;
  } else if (weaponId === 'm870') {
    leftHand.position.set(-0.018, -0.03, -0.27);
    leftHand.rotation.y = -0.28;
  } else {
    leftHand.position.set(-0.022, -0.04, -0.26);
    leftHand.rotation.y = -0.3;
  }
  root.add(leftHand);

  return { root, weapon, leftHand, rightHand };
}

/* =========================================================================
   BATTLE ROYALE AIRDROP: TRANSPORT AIRPLANE, PARACHUTE & WAITING ISLAND
   ========================================================================= */

export interface AirplaneRig {
  group: THREE.Group;
  propellers: THREE.Object3D[];
  rampLight: THREE.Mesh;
  strobes: THREE.Mesh[];
  contrails: THREE.Mesh[];
  interiorCamAnchor: THREE.Object3D;
  exteriorCamAnchor: THREE.Object3D;
}

export function buildTransportAirplane(textures: ProceduralTextureSet): AirplaneRig {
  const group = new THREE.Group();

  // Tactile gunship military steel materials using procedural iron PBR maps
  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x566066,
    map: textures.ironPlateMap,
    bumpMap: textures.ironPlateBump,
    bumpScale: 0.09,
    roughness: 0.44,
    metalness: 0.72,
  });
  const hullDarkMat = new THREE.MeshStandardMaterial({
    color: 0x363d42,
    map: textures.ironPlateMap,
    bumpMap: textures.ironPlateBump,
    bumpScale: 0.07,
    roughness: 0.56,
    metalness: 0.68,
  });
  const hullLightMat = new THREE.MeshStandardMaterial({
    color: 0x737d82,
    map: textures.ironPlateMap,
    roughness: 0.42,
    metalness: 0.6,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xe0a126,
    roughness: 0.42,
    metalness: 0.25,
  });
  const radomeMat = new THREE.MeshStandardMaterial({
    color: 0x22262a,
    roughness: 0.58,
    metalness: 0.2,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x1a3548,
    emissive: 0x0b1f2e,
    emissiveIntensity: 0.45,
    roughness: 0.08,
    metalness: 0.96,
  });
  const propMat = new THREE.MeshStandardMaterial({
    color: 0x171a1d,
    roughness: 0.35,
    metalness: 0.85,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xbac4cb,
    roughness: 0.2,
    metalness: 0.94,
  });
  const bayMat = new THREE.MeshStandardMaterial({
    color: 0x1a2026,
    roughness: 0.86,
    metalness: 0.35,
  });
  const propBlurMat = new THREE.MeshBasicMaterial({
    color: 0xcbd5e1,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const contrailMat = new THREE.MeshBasicMaterial({
    color: 0xf1f5f9,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const navGreen = new THREE.MeshBasicMaterial({ color: 0x22c55e });
  const navRed = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const strobeWhite = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const amberGlow = new THREE.MeshBasicMaterial({ color: 0xffb347 });

  // Main pressurized tubular fuselage (nose points forward along local -Z)
  const fuselage = new THREE.Mesh(
    new THREE.CylinderGeometry(3.05, 3.15, 29, 20),
    hullMat
  );
  fuselage.rotation.x = Math.PI / 2;
  fuselage.scale.set(1.06, 1, 0.98);
  fuselage.castShadow = true;
  group.add(fuselage);

  // Lower belly armor & twin landing-gear blister sponson pods (iconic C-130 silhouette!)
  const bellyKeel = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.9, 24), hullDarkMat);
  bellyKeel.position.set(0, -2.55, -0.5);
  group.add(bellyKeel);
  for (const sx of [-3.05, 3.05]) {
    const pod = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.05, 11.5, 12),
      hullDarkMat
    );
    pod.rotation.x = Math.PI / 2;
    pod.scale.set(0.75, 1, 1.05);
    pod.position.set(sx, -1.75, 0.6);
    group.add(pod);
  }

  // Painted military squadron fuselage band + dorsal radar spine fairing
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(3.16, 3.16, 1.65, 20),
    stripeMat
  );
  band.rotation.x = Math.PI / 2;
  band.scale.set(1.065, 1, 0.99);
  band.position.set(0, 0, -5.8);
  group.add(band);

  const dorsalSpine = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.72, 22), hullDarkMat);
  dorsalSpine.position.set(0, 3.0, 2.0);
  group.add(dorsalSpine);

  // Stepped cockpit section + multi-pane armored windshields + black radar nose cone
  const noseShoulder = new THREE.Mesh(
    new THREE.CylinderGeometry(2.15, 3.08, 6.2, 18),
    hullLightMat
  );
  noseShoulder.rotation.x = Math.PI / 2;
  noseShoulder.position.set(0, -0.1, -17.4);
  group.add(noseShoulder);

  const radome = new THREE.Mesh(
    new THREE.SphereGeometry(2.05, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    radomeMat
  );
  radome.rotation.x = -Math.PI / 2;
  radome.scale.set(1.02, 1.55, 0.94);
  radome.position.set(0, -0.32, -20.2);
  group.add(radome);

  // Cockpit wraparound glass + metal frame mullions
  const cockpitVisor = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.92, 2.25), glassMat);
  cockpitVisor.position.set(0, 1.72, -16.7);
  cockpitVisor.rotation.x = 0.34;
  group.add(cockpitVisor);
  for (const fx of [-1.25, 0, 1.25]) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.98, 2.34), hullDarkMat);
    mullion.position.set(fx, 1.72, -16.7);
    mullion.rotation.x = 0.34;
    group.add(mullion);
  }
  // Upper eyebrow windows
  const browGlass = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.42, 0.8), glassMat);
  browGlass.position.set(0, 2.35, -15.4);
  browGlass.rotation.x = 0.6;
  group.add(browGlass);

  // Side fuselage circular porthole windows
  for (const sx of [-3.22, 3.22]) {
    for (const wz of [-10, -5, 0, 5, 10]) {
      const port = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.14, 10), glassMat);
      port.rotation.z = Math.PI / 2;
      port.position.set(sx, 0.55, wz);
      group.add(port);
    }
  }

  // Swept high-mounted wings (left/right tapered trapezoidal panels + flap track pods)
  const wingCenter = new THREE.Mesh(new THREE.BoxGeometry(16, 0.88, 6.9), hullMat);
  wingCenter.position.set(0, 2.85, -1.8);
  wingCenter.castShadow = true;
  group.add(wingCenter);

  for (const side of [-1, 1]) {
    const outerWing = new THREE.Mesh(new THREE.BoxGeometry(16.5, 0.54, 4.9), hullLightMat);
    outerWing.position.set(side * 15.6, 2.75, -0.75);
    outerWing.rotation.y = side * -0.14;
    outerWing.rotation.z = side * -0.02;
    outerWing.castShadow = true;
    group.add(outerWing);

    // Painted squadron stripe on each outer wing
    const wStripe = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.58, 4.96), stripeMat);
    wStripe.position.set(side * 18.2, 2.73, -0.38);
    wStripe.rotation.y = side * -0.14;
    group.add(wStripe);

    // External tactical fuel drop tank beneath mid-wing
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.52, 6.4, 10), hullDarkMat);
    tank.rotation.x = Math.PI / 2;
    tank.position.set(side * 11.4, 1.35, -1.2);
    group.add(tank);
    const tankNose = new THREE.Mesh(new THREE.ConeGeometry(0.58, 1.5, 10), stripeMat);
    tankNose.rotation.x = -Math.PI / 2;
    tankNose.position.set(side * 11.4, 1.35, -5.15);
    group.add(tankNose);

    // Wing flap track fairings along trailing edge
    for (const fx of [5.8, 9.6, 14.5]) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 2.4), hullDarkMat);
      pod.position.set(side * fx, 2.42, 2.0);
      group.add(pod);
    }
  }

  // Wingtip navigation strobes
  const navL = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), navRed);
  navL.position.set(-23.8, 2.55, 0.4);
  group.add(navL);
  const navR = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), navGreen);
  navR.position.set(23.8, 2.55, 0.4);
  group.add(navR);

  const strobes: THREE.Mesh[] = [];
  for (const pos of [
    [-23.9, 2.58, 0.9],
    [23.9, 2.58, 0.9],
    [0, 10.6, 20.6],
    [0, 3.45, -1.5],
  ]) {
    const st = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 8), strobeWhite.clone());
    st.position.set(pos[0], pos[1], pos[2]);
    group.add(st);
    strobes.push(st);
  }

  // 4 Detailed Turboprop Engine Nacelles + Intake Rings + Prop Blur Discs + Exhaust Contrails
  const propellers: THREE.Object3D[] = [];
  const contrails: THREE.Mesh[] = [];
  for (const ex of [-15.2, -8.4, 8.4, 15.2]) {
    const zBase = Math.abs(ex) > 10 ? -2.9 : -3.6;
    const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.72, 5.4, 12), hullDarkMat);
    nacelle.rotation.x = Math.PI / 2;
    nacelle.position.set(ex, 2.15, zBase);
    group.add(nacelle);

    const cowl = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.14, 8, 14), chromeMat);
    cowl.position.set(ex, 2.15, zBase - 2.65);
    group.add(cowl);

    // Exhaust jet pipe
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, 1.4, 8), radomeMat);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(ex, 2.1, zBase + 3.0);
    group.add(exhaust);

    // Spinning 4-blade propeller + translucent blur disc
    const spinner = new THREE.Group();
    spinner.position.set(ex, 2.15, zBase - 2.95);
    const hub = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.05, 10), stripeMat);
    hub.rotation.x = -Math.PI / 2;
    spinner.add(hub);
    for (let b = 0; b < 4; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.1, 0.08), propMat);
      blade.rotation.z = (b * Math.PI) / 2;
      spinner.add(blade);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.45, 0.09), stripeMat);
      tip.position.y = Math.cos((b * Math.PI) / 2) * 1.9;
      tip.position.x = -Math.sin((b * Math.PI) / 2) * 1.9;
      tip.rotation.z = (b * Math.PI) / 2;
      spinner.add(tip);
    }
    const blurDisc = new THREE.Mesh(new THREE.CircleGeometry(2.1, 20), propBlurMat);
    blurDisc.position.z = -0.02;
    spinner.add(blurDisc);
    group.add(spinner);
    propellers.push(spinner);

    // Long trailing aerodynamic contrail ribbon behind each turboprop
    const trail = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 38), contrailMat);
    trail.rotation.x = -Math.PI / 2;
    trail.position.set(ex, 2.1, zBase + 22.5);
    group.add(trail);
    contrails.push(trail);
  }

  // Swept upswept rear empennage tailcone + tall stabilizer fin + elevators
  const tailCone = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 3.05, 10.6, 16), hullMat);
  tailCone.rotation.x = -Math.PI / 2;
  tailCone.position.set(0, 1.25, 19.3);
  tailCone.rotation.z = 0;
  group.add(tailCone);

  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.75, 9.2, 6.4), hullDarkMat);
  fin.position.set(0, 6.2, 19.8);
  fin.rotation.x = -0.22;
  group.add(fin);

  const finStripe = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.2, 5.2), stripeMat);
  finStripe.position.set(0, 8.9, 20.4);
  finStripe.rotation.x = -0.22;
  group.add(finStripe);

  const tailPlane = new THREE.Mesh(new THREE.BoxGeometry(17.8, 0.52, 3.8), hullLightMat);
  tailPlane.position.set(0, 2.45, 21.0);
  group.add(tailPlane);

  // Open rear hydraulic deployment ramp + ribbed cargo cabin interior + operators
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.34, 6.4), hullDarkMat);
  ramp.position.set(0, -1.9, 17.2);
  ramp.rotation.x = 0.28;
  group.add(ramp);
  for (const hx of [-1.85, 1.85]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 6), chromeMat);
    strut.position.set(hx, -0.35, 15.8);
    strut.rotation.x = -0.6;
    group.add(strut);
  }

  const bayFloor = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.24, 13.5), bayMat);
  bayFloor.position.set(0, -1.2, 9.5);
  group.add(bayFloor);
  // Structural ceiling ribs inside the cabin
  for (let rz = 4; rz <= 14; rz += 2.5) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.14, 6, 12, Math.PI), hullDarkMat);
    rib.position.set(0, -0.3, rz);
    group.add(rib);
  }
  // Seated & standing paratrooper silhouettes awaiting green light
  for (const sx of [-1.6, 1.6]) {
    for (let si = 0; si < 4; si++) {
      const soldier = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.4, 0.48), bayMat);
      soldier.position.set(sx, -0.38, 5.4 + si * 2.3);
      group.add(soldier);
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), stripeMat);
      helm.position.set(sx, 0.52, 5.4 + si * 2.3);
      group.add(helm);
    }
  }

  // Glowing jump-master light strip above rear ramp
  const rampLight = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.28, 0.4), amberGlow);
  rampLight.position.set(0, 1.9, 14.4);
  group.add(rampLight);

  const interiorCamAnchor = new THREE.Object3D();
  interiorCamAnchor.position.set(0, 0.72, 6.2);
  group.add(interiorCamAnchor);

  // Cinematic 3/4 rear chase camera admiring the full nose-first wingspan & battlefield below
  const exteriorCamAnchor = new THREE.Object3D();
  exteriorCamAnchor.position.set(22, 11, 38);
  group.add(exteriorCamAnchor);

  return { group, propellers, rampLight, strobes, contrails, interiorCamAnchor, exteriorCamAnchor };
}

export interface ParachuteRig {
  root: THREE.Group;
  canopy: THREE.Group;
  ropes: THREE.Mesh[];
  deployProgress: number;
}

export function buildParachuteRig(accentHex = 0xd97706): ParachuteRig {
  const root = new THREE.Group();
  const canopy = new THREE.Group();
  canopy.position.set(0, 3.65, 0);
  root.add(canopy);

  const mainMat = new THREE.MeshStandardMaterial({
    color: 0x26313a,
    roughness: 0.78,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.72,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });

  // Curved tactical ram-air rectangular parafoil canopy (7 ribbed cells)
  const cellCount = 7;
  const totalW = 5.4;
  const cellW = totalW / cellCount;
  for (let i = 0; i < cellCount; i++) {
    const t = (i / (cellCount - 1)) * 2 - 1; // -1..1
    const archY = (1 - t * t) * 0.82;
    const tiltZ = -t * 0.42;
    const cell = new THREE.Mesh(
      new THREE.BoxGeometry(cellW * 0.96, 0.24, 2.35),
      i === 0 || i === cellCount - 1 || i === Math.floor(cellCount / 2) ? accentMat : mainMat
    );
    cell.position.set(t * (totalW * 0.44), archY, 0);
    cell.rotation.z = tiltZ;
    cell.castShadow = true;
    canopy.add(cell);

    // Subtle open leading-edge air intake scoop
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 2.3), mainMat);
    rib.position.set(t * (totalW * 0.44) - cellW * 0.48, archY - 0.14, 0);
    rib.rotation.z = tiltZ;
    canopy.add(rib);
  }

  // Braided suspension risers / ropes linking canopy corners down to operator harness
  const ropeMat = new THREE.MeshBasicMaterial({ color: 0xcbd5e1 });
  const ropes: THREE.Mesh[] = [];
  const corners: [number, number, number, number][] = [
    [-2.1, 3.85, -0.85, -0.22],
    [2.1, 3.85, -0.85, 0.22],
    [-2.1, 3.85, 0.85, -0.22],
    [2.1, 3.85, 0.85, 0.22],
    [-0.9, 4.35, -0.85, -0.18],
    [0.9, 4.35, -0.85, 0.18],
  ];
  for (const [cx, cy, cz, sx] of corners) {
    const start = new THREE.Vector3(sx, 1.38, 0.08);
    const end = new THREE.Vector3(cx, cy, cz);
    const len = start.distanceTo(end);
    const rope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, len, 4),
      ropeMat
    );
    rope.position.copy(start).lerp(end, 0.5);
    rope.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      end.clone().sub(start).normalize()
    );
    root.add(rope);
    ropes.push(rope);
  }

  root.visible = false;
  return { root, canopy, ropes, deployProgress: 0 };
}

export function buildVolumetricCloudCluster(count = 18, altitude = 76, spread = 165): THREE.Group {
  const g = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xeef3f8,
    roughness: 0.98,
    metalness: 0.0,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  for (let i = 0; i < count; i++) {
    const cluster = new THREE.Group();
    const ang = (i / count) * Math.PI * 2 + (i % 3) * 0.35;
    const dist = 24 + ((i * 29) % Math.floor(spread));
    cluster.position.set(
      Math.cos(ang) * dist,
      altitude + ((i % 4) - 1.5) * 9,
      Math.sin(ang) * dist
    );
    const puffs = 3 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(9 + (p % 2) * 5, 1), cloudMat);
      m.position.set((p - puffs / 2) * 11, (p % 2) * 2.5, ((p * 7) % 5) - 2);
      m.scale.set(1.8, 0.45, 1.35);
      cluster.add(m);
    }
    g.add(cluster);
  }
  return g;
}

export function buildWaitingIsland(textures: ProceduralTextureSet): {
  group: THREE.Group;
  waterMesh: THREE.Mesh;
  halfSize: number;
} {
  const group = new THREE.Group();
  const halfSize = 36;

  // Surrounding sparkling ocean plane
  const waterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(520, 520),
    new THREE.MeshStandardMaterial({
      color: 0x164e63,
      roughness: 0.16,
      metalness: 0.62,
      transparent: true,
      opacity: 0.92,
    })
  );
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = -1.6;
  waterMesh.receiveShadow = true;
  group.add(waterMesh);

  // Sandy island shoreline rim
  const sandRim = new THREE.Mesh(
    new THREE.CylinderGeometry(44, 54, 2.2, 24),
    new THREE.MeshStandardMaterial({
      color: 0xbda378,
      map: textures.groundDirtMap,
      roughness: 0.98,
    })
  );
  sandRim.position.y = -1.2;
  sandRim.receiveShadow = true;
  group.add(sandRim);

  // Main grassy island plateau
  const plateau = new THREE.Mesh(
    new THREE.CylinderGeometry(39, 43, 0.3, 24),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.mossGroundMap,
      bumpMap: textures.mossGroundBump,
      bumpScale: 0.1,
      roughness: 0.95,
    })
  );
  plateau.position.y = -0.14;
  plateau.receiveShadow = true;
  group.add(plateau);

  // Concrete staging airstrip pad + helipad decal
  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(26, 0.12, 26),
    new THREE.MeshStandardMaterial({
      color: 0x6f716e,
      map: textures.concreteMap,
      roughness: 0.9,
    })
  );
  apron.position.y = 0.05;
  apron.receiveShadow = true;
  group.add(apron);

  const decal = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.MeshBasicMaterial({
      map: textures.helipadMap,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  decal.rotation.x = -Math.PI / 2;
  decal.position.y = 0.13;
  group.add(decal);

  // Island props: watchtower, parked 3D tractor, shipping containers, crates & palm/jungle trees
  const tower = buildWatchtower(textures);
  tower.position.set(-20, 0, -18);
  group.add(tower);

  const tractor = buildTractorProp(textures);
  tractor.position.set(16, 0, -10);
  tractor.rotation.y = -0.7;
  group.add(tractor);

  const c1 = buildShippingContainer(0x9b4632, textures);
  c1.position.set(-16, 0, 12);
  c1.rotation.y = 0.4;
  group.add(c1);

  const c2 = buildShippingContainer(0x3f5e78, textures);
  c2.position.set(18, 0, 14);
  c2.rotation.y = -0.35;
  group.add(c2);

  for (const [tx, tz, sc] of [
    [-28, 0, 1.35],
    [28, -2, 1.4],
    [-26, -12, 1.2],
    [26, 20, 1.3],
    [0, -28, 1.45],
    [-12, -26, 1.25],
    [12, -26, 1.28],
    [-22, 24, 1.32],
    [22, 24, 1.2],
  ]) {
    const t = buildTree(sc, false);
    t.position.set(tx, 0, tz);
    group.add(t);
  }

  for (const [bx, bz, sc] of [
    [-10, -14, 1.05],
    [11, -15, 1.1],
    [-14, 22, 1.2],
    [10, 22, 1.0],
  ]) {
    const b = buildJungleBush(sc);
    b.position.set(bx, 0, bz);
    group.add(b);
  }

  const clouds = buildVolumetricCloudCluster(10, 38, 120);
  group.add(clouds);

  return { group, waterMesh, halfSize };
}

