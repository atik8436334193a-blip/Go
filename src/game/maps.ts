import * as THREE from 'three';
import { AABB, MapId } from './types';
import { ProceduralTextureSet } from './textures';
import {
  buildAbandonedBuilding,
  buildAlleyBuilding,
  buildDestroyedVehicle,
  buildJerseyBarrier,
  buildJungleBunker,
  buildJungleBush,
  buildSandbagWall,
  buildShippingContainer,
  buildTractorProp,
  buildTree,
  buildWarehouse,
  buildWatchtower,
} from './models';

export interface ArenaLightConfig {
  skyTop: string;
  skyHorizon: string;
  fogColor: number;
  fogDensity: number;
  keyColor: number;
  keyIntensity: number;
  keyPos: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  rimColor: number;
  rimIntensity: number;
}

export interface ArenaData {
  group: THREE.Group;
  colliders: AABB[];
  raycastMeshes: THREE.Mesh[];
  alphaSpawns: THREE.Vector3[];
  bravoSpawns: THREE.Vector3[];
  ffaSpawns: THREE.Vector3[];
  patrolPoints: THREE.Vector3[];
  targetSlots: { pos: THREE.Vector3; rotY: number }[];
  menuShowcasePos: THREE.Vector3;
  halfSize: number;
  lightConfig: ArenaLightConfig;
}

function addCollider(
  colliders: AABB[],
  rayMeshes: THREE.Mesh[],
  group: THREE.Group,
  cx: number,
  cz: number,
  sx: number,
  sy: number,
  sz: number,
  kind: AABB['kind'] = 'solid',
  minY = 0
): void {
  const box: AABB = {
    minX: cx - sx / 2,
    maxX: cx + sx / 2,
    minY,
    maxY: minY + sy,
    minZ: cz - sz / 2,
    maxZ: cz + sz / 2,
    kind,
  };
  colliders.push(box);

  const proxy = new THREE.Mesh(
    new THREE.BoxGeometry(sx, sy, sz),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  proxy.position.set(cx, minY + sy / 2, cz);
  proxy.updateMatrixWorld();
  group.add(proxy);
  rayMeshes.push(proxy);
}

function buildCrateStack(
  x: number,
  z: number,
  textures: ProceduralTextureSet,
  colliders: AABB[],
  rayMeshes: THREE.Mesh[],
  group: THREE.Group,
  double = false
): void {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.woodCrateMap,
    roughness: 0.85,
    metalness: 0.06,
  });
  const c1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.3, 1.4), mat);
  c1.position.set(x, 0.65, z);
  c1.castShadow = true;
  c1.receiveShadow = true;
  group.add(c1);
  addCollider(colliders, rayMeshes, group, x, z, 1.4, 1.3, 1.4, 'cover');

  if (double) {
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.15, 1.25), mat);
    c2.position.set(x + 0.05, 1.875, z - 0.04);
    c2.castShadow = true;
    c2.receiveShadow = true;
    group.add(c2);
    addCollider(colliders, rayMeshes, group, x + 0.05, z - 0.04, 1.25, 1.15, 1.25, 'cover', 1.3);
  }
}

function buildStreetlight(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x353b42,
    roughness: 0.48,
    metalness: 0.72,
  });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffd28c,
    emissive: 0xffb347,
    emissiveIntensity: 1.4,
    roughness: 0.3,
  });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 7.2, 8), poleMat);
  pole.position.y = 3.6;
  pole.castShadow = true;
  g.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.14, 0.16), poleMat);
  arm.position.set(0.75, 7.1, 0);
  g.add(arm);

  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.12, 0.28), bulbMat);
  lamp.position.set(1.3, 7.02, 0);
  g.add(lamp);
  return g;
}

function addDistantSkyline(group: THREE.Group, radius: number, colorHex: number): void {
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.92,
    metalness: 0.08,
  });
  const count = 28;
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const inst = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const dist = radius + 36 + (i % 4) * 14;
    const w = 14 + ((i * 7) % 14);
    const d = 14 + ((i * 5) % 12);
    const h = 18 + ((i * 13) % 34);
    dummy.position.set(Math.cos(a) * dist, h / 2 - 1, Math.sin(a) * dist);
    dummy.scale.set(w, h, d);
    dummy.rotation.y = a;
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.computeBoundingSphere();
  group.add(inst);
}

function addNaturalMountainRing(group: THREE.Group, radius: number, colorHex: number): void {
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.96,
    metalness: 0.02,
  });
  const count = 22;
  const geo = new THREE.ConeGeometry(1, 1, 7);
  const inst = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.1;
    const dist = radius + 58 + (i % 3) * 18;
    const s = 26 + ((i * 11) % 24);
    const h = 18 + ((i * 9) % 22);
    dummy.position.set(Math.cos(a) * dist, h / 2 - 2, Math.sin(a) * dist);
    dummy.scale.set(s, h, s * 0.9);
    dummy.rotation.y = i * 1.1;
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.computeBoundingSphere();
  group.add(inst);
}

function addPerimeterFence(
  group: THREE.Group,
  halfSize: number,
  textures: ProceduralTextureSet
): void {
  const outer = Math.max(halfSize, 165);
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x6f6c66,
    map: textures.concreteMap,
    bumpMap: textures.concreteBump,
    bumpScale: 0.05,
    roughness: 0.9,
    metalness: 0.05,
  });
  const wallH = 3.2;
  const wallT = 1.2;
  const len = outer * 2 + 2;

  const sides: [number, number, number, number][] = [
    [0, -outer, len, wallT],
    [0, outer, len, wallT],
    [-outer, 0, wallT, len],
    [outer, 0, wallT, len],
  ];
  for (const [x, z, w, d] of sides) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), concreteMat);
    wall.position.set(x, wallH / 2, z);
    wall.receiveShadow = true;
    group.add(wall);
  }
}

function addKilometerLandscape(
  group: THREE.Group,
  colliders: AABB[],
  rayMeshes: THREE.Mesh[],
  textures: ProceduralTextureSet,
  opts: {
    groundColor: number;
    buildingColor: number;
    treeColor: number;
    mountainColor: number;
  }
): void {
  // Seamless 1.1 km x 1.1 km outer valley ground extending cleanly beneath center district
  const outerMoss = textures.mossGroundMap.clone();
  outerMoss.repeat.set(28, 28);
  outerMoss.needsUpdate = true;
  const terrainMat = new THREE.MeshStandardMaterial({
    color: opts.groundColor,
    map: outerMoss,
    roughness: 0.95,
    metalness: 0.03,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1120, 1120), terrainMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.09;
  ground.receiveShadow = true;
  group.add(ground);

  // Cross-map 1 km asphalt highways running north-south and east-west
  const hwyMat = new THREE.MeshStandardMaterial({
    color: 0x35393e,
    roughness: 0.88,
    metalness: 0.06,
  });
  const nsRoad = new THREE.Mesh(new THREE.PlaneGeometry(11, 1020), hwyMat);
  nsRoad.rotation.x = -Math.PI / 2;
  nsRoad.position.y = -0.05;
  group.add(nsRoad);
  const ewRoad = new THREE.Mesh(new THREE.PlaneGeometry(1020, 11), hwyMat);
  ewRoad.rotation.x = -Math.PI / 2;
  ewRoad.position.y = -0.045;
  group.add(ewRoad);

  // Instanced outer buildings & compounds (115 structures, 1 draw call!)
  const bMat = new THREE.MeshStandardMaterial({
    color: opts.buildingColor,
    map: textures.concreteMap,
    roughness: 0.88,
    metalness: 0.1,
  });
  const bCount = 115;
  const bGeo = new THREE.BoxGeometry(1, 1, 1);
  const bInst = new THREE.InstancedMesh(bGeo, bMat, bCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < bCount; i++) {
    const a = (i * 2.39996) % (Math.PI * 2); // golden angle scatter
    const dist = 74 + ((i * 37) % 350);
    let x = Math.cos(a) * dist;
    let z = Math.sin(a) * dist;
    // Keep cross-map highways clear
    if (Math.abs(x) < 12) x += x >= 0 ? 18 : -18;
    if (Math.abs(z) < 12) z += z >= 0 ? 18 : -18;
    const w = 10 + ((i * 7) % 18);
    const d = 10 + ((i * 5) % 16);
    const h = dist > 210 ? 16 + ((i * 13) % 36) : 6 + ((i * 11) % 14);
    dummy.position.set(x, h / 2 - 0.15, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.y = ((i * 19) % 4) * (Math.PI / 2);
    dummy.updateMatrix();
    bInst.setMatrixAt(i, dummy.matrix);
  }
  bInst.computeBoundingSphere();
  group.add(bInst);

  // Instanced outer trees & forest belts (220 trees, 1 draw call!)
  const tMat = new THREE.MeshStandardMaterial({
    color: opts.treeColor,
    roughness: 0.92,
    metalness: 0.02,
  });
  const tCount = 220;
  const tGeo = new THREE.ConeGeometry(1, 1, 6);
  const tInst = new THREE.InstancedMesh(tGeo, tMat, tCount);
  for (let i = 0; i < tCount; i++) {
    const a = (i * 1.61803 + 0.5) % (Math.PI * 2);
    const dist = 62 + ((i * 43) % 385);
    const x = Math.cos(a) * dist;
    const z = Math.sin(a) * dist;
    if (Math.abs(x) < 9 || Math.abs(z) < 9) {
      dummy.scale.set(0, 0, 0);
    } else {
      const r = 3.2 + (i % 5) * 0.9;
      const h = 8.5 + (i % 6) * 2.2;
      dummy.position.set(x, h / 2 - 0.2, z);
      dummy.scale.set(r, h, r);
      dummy.rotation.y = i * 0.7;
    }
    dummy.updateMatrix();
    tInst.setMatrixAt(i, dummy.matrix);
  }
  tInst.computeBoundingSphere();
  group.add(tInst);

  // Real collidable outer drop-zone tactical shipping container outposts (24 spots)
  const outColors = [0x8b3a2e, 0x3b536b, 0x4b5c3e, 0xb67b2a];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 + 0.14;
    const r = 64 + (i % 3) * 30;
    const ox = Math.cos(a) * r;
    const oz = Math.sin(a) * r;
    const rot = i % 2 === 0 ? 0 : Math.PI / 2;
    const cont = buildShippingContainer(outColors[i % outColors.length], textures);
    cont.position.set(ox, 0, oz);
    cont.rotation.y = rot;
    group.add(cont);
    const sx = rot === 0 ? 6.0 : 2.5;
    const sz = rot === 0 ? 2.5 : 6.0;
    addCollider(colliders, rayMeshes, group, ox, oz, sx, 2.6, sz, 'building');
  }

  // Sweeping ~1 km horizon mountain ring framing the full valley
  const mMat = new THREE.MeshStandardMaterial({
    color: opts.mountainColor,
    roughness: 0.96,
    metalness: 0.02,
  });
  const mCount = 34;
  const mGeo = new THREE.ConeGeometry(1, 1, 7);
  const mInst = new THREE.InstancedMesh(mGeo, mMat, mCount);
  for (let i = 0; i < mCount; i++) {
    const a = (i / mCount) * Math.PI * 2;
    const dist = 490 + (i % 4) * 28;
    const s = 68 + ((i * 19) % 44);
    const h = 48 + ((i * 23) % 52);
    dummy.position.set(Math.cos(a) * dist, h / 2 - 4, Math.sin(a) * dist);
    dummy.scale.set(s, h, s * 0.9);
    dummy.rotation.y = i * 0.9;
    dummy.updateMatrix();
    mInst.setMatrixAt(i, dummy.matrix);
  }
  mInst.computeBoundingSphere();
  group.add(mInst);
}

export function buildArena(
  mapId: MapId,
  textures: ProceduralTextureSet
): ArenaData {
  const group = new THREE.Group();
  const colliders: AABB[] = [];
  const raycastMeshes: THREE.Mesh[] = [];

  if (mapId === 'city') {
    const halfSize = 42;
    const lightConfig: ArenaLightConfig = {
      skyTop: '#233248',
      skyHorizon: '#c88c5c',
      fogColor: 0x9b7e68,
      fogDensity: 0.0085,
      keyColor: 0xffc688,
      keyIntensity: 2.35,
      keyPos: [38, 46, 26],
      hemiSky: 0x6f8fb8,
      hemiGround: 0x4b3f33,
      hemiIntensity: 0.85,
      rimColor: 0x89a9cf,
      rimIntensity: 0.6,
    };

    // Extended outer ground so world never floats in a void
    const outerGround = new THREE.Mesh(
      new THREE.PlaneGeometry(360, 360),
      new THREE.MeshStandardMaterial({
        color: 0x5c5347,
        map: textures.groundDirtMap,
        bumpMap: textures.groundDirtBump,
        bumpScale: 0.06,
        roughness: 0.96,
      })
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.04;
    outerGround.receiveShadow = true;
    group.add(outerGround);

    // Asphalt crossroads street & plaza
    const asphaltMat = new THREE.MeshStandardMaterial({
      color: 0x494d54,
      map: textures.asphaltMap,
      bumpMap: textures.asphaltBump,
      bumpScale: 0.05,
      roughness: 0.88,
      metalness: 0.04,
    });
    const arenaFloor = new THREE.Mesh(new THREE.PlaneGeometry(halfSize * 2, halfSize * 2), asphaltMat);
    arenaFloor.rotation.x = -Math.PI / 2;
    arenaFloor.receiveShadow = true;
    group.add(arenaFloor);

    // Raised concrete sidewalks
    const walkMat = new THREE.MeshStandardMaterial({
      color: 0x8b8982,
      map: textures.concreteMap,
      roughness: 0.9,
    });
    const lanePaintMat = new THREE.MeshStandardMaterial({
      color: 0xd0b25a,
      roughness: 0.8,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    for (let i = -30; i <= 30; i += 8) {
      const dashX = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 0.28), lanePaintMat);
      dashX.rotation.x = -Math.PI / 2;
      dashX.position.set(i, 0.02, 0);
      group.add(dashX);
      const dashZ = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 4.0), lanePaintMat);
      dashZ.rotation.x = -Math.PI / 2;
      dashZ.position.set(0, 0.02, i);
      group.add(dashZ);
    }

    // Corner multi-story abandoned buildings
    const bldConfigs: [number, number, number, number, number, number][] = [
      [-26, -25, 16, 15, 14, 0x9b958a],
      [26, -24, 15, 18, 15, 0x8f8c86],
      [-27, 25, 15, 12, 16, 0x9d9082],
      [27, 25, 16, 16, 14, 0x888f96],
    ];
    for (const [bx, bz, bw, bh, bd, tint] of bldConfigs) {
      const b = buildAbandonedBuilding(bw, bh, bd, textures, tint);
      b.position.set(bx, 0, bz);
      group.add(b);
      addCollider(colliders, raycastMeshes, group, bx, bz, bw, bh, bd, 'building');

      // Sidewalk skirt
      const sw = new THREE.Mesh(new THREE.BoxGeometry(bw + 4, 0.14, bd + 4), walkMat);
      sw.position.set(bx, 0.07, bz);
      sw.receiveShadow = true;
      group.add(sw);
    }

    // Central tactical plaza planter / low monument cover
    const centerBlock = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 1.15, 5.6),
      new THREE.MeshStandardMaterial({
        color: 0x8a877f,
        map: textures.concreteMap,
        bumpMap: textures.concreteBump,
        bumpScale: 0.06,
        roughness: 0.9,
      })
    );
    centerBlock.position.set(0, 0.575, 0);
    centerBlock.castShadow = true;
    centerBlock.receiveShadow = true;
    group.add(centerBlock);
    addCollider(colliders, raycastMeshes, group, 0, 0, 5.6, 1.15, 5.6, 'cover');

    // Destroyed sedans creating mid-lane cover
    const cars: [number, number, number, number][] = [
      [-9.5, -1.5, 0.18, 0x5c646d],
      [11, 5.5, -0.35, 0x6b473d],
      [-4, -18, Math.PI / 2 + 0.1, 0x475146],
      [5, 19, Math.PI / 2 - 0.12, 0x6d695e],
    ];
    for (const [cx, cz, ry, col] of cars) {
      const car = buildDestroyedVehicle('sedan', col, textures);
      car.position.set(cx, 0, cz);
      car.rotation.y = ry;
      group.add(car);
      const isZ = Math.abs(Math.cos(ry)) > 0.7;
      addCollider(
        colliders,
        raycastMeshes,
        group,
        cx,
        cz,
        isZ ? 2.1 : 4.4,
        1.55,
        isZ ? 4.4 : 2.1,
        'vehicle'
      );
    }

    // Concrete Jersey barriers
    const barriers: [number, number, number, number][] = [
      [-14, 11, 4.4, 0],
      [14, -11, 4.4, 0],
      [-10, -14, 4.2, Math.PI / 2],
      [10, 14, 4.2, Math.PI / 2],
      [0, -9.5, 3.8, Math.PI / 2],
      [0, 9.5, 3.8, Math.PI / 2],
    ];
    for (const [bx, bz, len, ry] of barriers) {
      const br = buildJerseyBarrier(len, textures);
      br.position.set(bx, 0, bz);
      br.rotation.y = ry;
      group.add(br);
      const rot90 = Math.abs(Math.sin(ry)) > 0.7;
      addCollider(
        colliders,
        raycastMeshes,
        group,
        bx,
        bz,
        rot90 ? len : 0.85,
        1.15,
        rot90 ? 0.85 : len,
        'cover'
      );
    }

    // Supply crate clusters
    buildCrateStack(-17, 0, textures, colliders, raycastMeshes, group, true);
    buildCrateStack(17, 0, textures, colliders, raycastMeshes, group, true);
    buildCrateStack(13, -24, textures, colliders, raycastMeshes, group, false);
    buildCrateStack(-13, 24, textures, colliders, raycastMeshes, group, false);

    // Streetlights & urban trees
    for (const [lx, lz] of [
      [-14, -15],
      [14, -15],
      [-14, 15],
      [14, 15],
    ]) {
      group.add(buildStreetlight(lx, lz));
    }
    for (const [tx, tz, sc] of [
      [-35, -3, 1.15],
      [35, 3, 1.0],
      [-6, 35, 1.25],
      [6, -35, 1.1],
      [-36, 35, 1.3],
      [36, -35, 1.2],
    ]) {
      const tree = buildTree(sc, false);
      tree.position.set(tx, 0, tz);
      group.add(tree);
      addCollider(colliders, raycastMeshes, group, tx, tz, 0.7, 3.2, 0.7, 'solid');
    }

    addPerimeterFence(group, halfSize, textures);
    addDistantSkyline(group, halfSize, 0x3b414a);
    addKilometerLandscape(group, colliders, raycastMeshes, textures, {
      groundColor: 0x5c5b52,
      buildingColor: 0x4c5259,
      treeColor: 0x3f5236,
      mountainColor: 0x3d434a,
    });

    return {
      group,
      colliders,
      raycastMeshes,
      alphaSpawns: [
        new THREE.Vector3(-4, 0, 32),
        new THREE.Vector3(4, 0, 32),
        new THREE.Vector3(-9, 0, 29),
        new THREE.Vector3(9, 0, 29),
      ],
      bravoSpawns: [
        new THREE.Vector3(-4, 0, -32),
        new THREE.Vector3(4, 0, -32),
        new THREE.Vector3(-9, 0, -29),
        new THREE.Vector3(9, 0, -29),
      ],
      ffaSpawns: [
        new THREE.Vector3(0, 0, 32),
        new THREE.Vector3(0, 0, -32),
        new THREE.Vector3(-32, 0, 0),
        new THREE.Vector3(32, 0, 0),
        new THREE.Vector3(-12, 0, 22),
        new THREE.Vector3(12, 0, -22),
      ],
      patrolPoints: [
        new THREE.Vector3(-12, 0, 0),
        new THREE.Vector3(12, 0, 0),
        new THREE.Vector3(0, 0, -14),
        new THREE.Vector3(0, 0, 14),
        new THREE.Vector3(-16, 0, -12),
        new THREE.Vector3(16, 0, 12),
        new THREE.Vector3(16, 0, -12),
        new THREE.Vector3(-16, 0, 12),
      ],
      targetSlots: [
        { pos: new THREE.Vector3(-8, 0, 12), rotY: 0 },
        { pos: new THREE.Vector3(0, 0, 8), rotY: 0 },
        { pos: new THREE.Vector3(8, 0, 12), rotY: 0 },
        { pos: new THREE.Vector3(-14, 0, 4), rotY: 0.2 },
        { pos: new THREE.Vector3(14, 0, 4), rotY: -0.2 },
        { pos: new THREE.Vector3(-6, 0, -12), rotY: 0 },
        { pos: new THREE.Vector3(6, 0, -12), rotY: 0 },
        { pos: new THREE.Vector3(0, 0, -18), rotY: 0 },
      ],
      menuShowcasePos: new THREE.Vector3(0, 0, 13.5),
      halfSize: 162,
      lightConfig,
    };
  }

  if (mapId === 'industrial') {
    const halfSize = 44;
    const lightConfig: ArenaLightConfig = {
      skyTop: '#2c3944',
      skyHorizon: '#9ea5ab',
      fogColor: 0x868c91,
      fogDensity: 0.009,
      keyColor: 0xffe0b5,
      keyIntensity: 2.1,
      keyPos: [-40, 42, 32],
      hemiSky: 0x8599ad,
      hemiGround: 0x3b3833,
      hemiIntensity: 0.95,
      rimColor: 0xc2d1e0,
      rimIntensity: 0.65,
    };

    const outerGround = new THREE.Mesh(
      new THREE.PlaneGeometry(360, 360),
      new THREE.MeshStandardMaterial({
        color: 0x524f49,
        map: textures.groundDirtMap,
        roughness: 0.96,
      })
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.04;
    outerGround.receiveShadow = true;
    group.add(outerGround);

    const yardFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(halfSize * 2, halfSize * 2),
      new THREE.MeshStandardMaterial({
        color: 0x5a5c5f,
        map: textures.asphaltMap,
        bumpMap: textures.asphaltBump,
        bumpScale: 0.05,
        roughness: 0.86,
      })
    );
    yardFloor.rotation.x = -Math.PI / 2;
    yardFloor.receiveShadow = true;
    group.add(yardFloor);

    // Twin industrial warehouses
    const w1 = buildWarehouse(22, 9.5, 14, textures, 0x62707d);
    w1.position.set(-24, 0, -18);
    group.add(w1);
    addCollider(colliders, raycastMeshes, group, -24, -18, 22, 9.5, 14, 'building');

    const w2 = buildWarehouse(22, 9.5, 14, textures, 0x7a6d62);
    w2.position.set(24, 0, 18);
    w2.rotation.y = Math.PI;
    group.add(w2);
    addCollider(colliders, raycastMeshes, group, 24, 18, 22, 9.5, 14, 'building');

    // Shipping container lanes
    const containers: [number, number, number, number, number][] = [
      [-6, -4, 0, 0x924034, 0],
      [6, 4, 0, 0x355c6d, 0],
      [-6, -4, 2.6, 0x7a6c40, 0],
      [18, -14, 0, 0x3d5c45, Math.PI / 2],
      [-18, 14, 0, 0x8f562e, Math.PI / 2],
      [0, -24, 0, 0x3e4d5c, 0],
      [0, 24, 0, 0x7d3a34, 0],
    ];
    for (const [cx, cz, cy, col, ry] of containers) {
      const c = buildShippingContainer(col, textures);
      c.position.set(cx, cy, cz);
      c.rotation.y = ry;
      group.add(c);
      const rot90 = Math.abs(Math.sin(ry)) > 0.7;
      addCollider(
        colliders,
        raycastMeshes,
        group,
        cx,
        cz,
        rot90 ? 2.5 : 6.2,
        2.6,
        rot90 ? 6.2 : 2.5,
        'solid',
        cy
      );
    }

    // Fuel silos
    const siloMat = new THREE.MeshStandardMaterial({
      color: 0xa4a7aa,
      roughness: 0.42,
      metalness: 0.72,
    });
    for (const [sx, sz] of [
      [-32, 22],
      [-32, 30],
    ]) {
      const silo = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.1, 9.2, 16), siloMat);
      silo.position.set(sx, 4.6, sz);
      silo.castShadow = true;
      silo.receiveShadow = true;
      group.add(silo);
      addCollider(colliders, raycastMeshes, group, sx, sz, 6.2, 9.2, 6.2, 'solid');
    }

    // Parked cargo truck
    const truck = buildDestroyedVehicle('truck', 0x4f5646, textures);
    truck.position.set(27, 0, -4);
    truck.rotation.y = 0.25;
    group.add(truck);
    addCollider(colliders, raycastMeshes, group, 27, -4, 2.8, 2.8, 6.2, 'vehicle');

    // Crates & barriers
    buildCrateStack(-12, 8, textures, colliders, raycastMeshes, group, true);
    buildCrateStack(12, -8, textures, colliders, raycastMeshes, group, true);
    const br1 = buildJerseyBarrier(4.6, textures);
    br1.position.set(0, 0, 12);
    br1.rotation.y = Math.PI / 2;
    group.add(br1);
    addCollider(colliders, raycastMeshes, group, 0, 12, 4.6, 1.15, 0.9, 'cover');

    const br2 = buildJerseyBarrier(4.6, textures);
    br2.position.set(0, 0, -12);
    br2.rotation.y = Math.PI / 2;
    group.add(br2);
    addCollider(colliders, raycastMeshes, group, 0, -12, 4.6, 1.15, 0.9, 'cover');

    addPerimeterFence(group, halfSize, textures);
    addDistantSkyline(group, halfSize, 0x434950);
    addKilometerLandscape(group, colliders, raycastMeshes, textures, {
      groundColor: 0x5a5852,
      buildingColor: 0x525961,
      treeColor: 0x3f4c3a,
      mountainColor: 0x41484e,
    });

    return {
      group,
      colliders,
      raycastMeshes,
      alphaSpawns: [
        new THREE.Vector3(-8, 0, 35),
        new THREE.Vector3(0, 0, 35),
        new THREE.Vector3(8, 0, 35),
        new THREE.Vector3(-14, 0, 32),
      ],
      bravoSpawns: [
        new THREE.Vector3(-8, 0, -35),
        new THREE.Vector3(0, 0, -35),
        new THREE.Vector3(8, 0, -35),
        new THREE.Vector3(14, 0, -32),
      ],
      ffaSpawns: [
        new THREE.Vector3(0, 0, 34),
        new THREE.Vector3(0, 0, -34),
        new THREE.Vector3(-34, 0, 0),
        new THREE.Vector3(34, 0, 0),
        new THREE.Vector3(16, 0, 4),
        new THREE.Vector3(-16, 0, -4),
      ],
      patrolPoints: [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-14, 0, 0),
        new THREE.Vector3(14, 0, 0),
        new THREE.Vector3(0, 0, 18),
        new THREE.Vector3(0, 0, -18),
        new THREE.Vector3(-10, 0, 14),
        new THREE.Vector3(10, 0, -14),
      ],
      targetSlots: [
        { pos: new THREE.Vector3(-10, 0, 16), rotY: 0 },
        { pos: new THREE.Vector3(0, 0, 15), rotY: 0 },
        { pos: new THREE.Vector3(10, 0, 16), rotY: 0 },
        { pos: new THREE.Vector3(-14, 0, 4), rotY: 0.15 },
        { pos: new THREE.Vector3(14, 0, 4), rotY: -0.15 },
        { pos: new THREE.Vector3(-4, 0, -16), rotY: 0 },
        { pos: new THREE.Vector3(4, 0, -16), rotY: 0 },
        { pos: new THREE.Vector3(0, 0, -2), rotY: 0 },
      ],
      menuShowcasePos: new THREE.Vector3(0, 0, 17),
      halfSize: 162,
      lightConfig,
    };
  }

  if (mapId === 'jungle') {
    const halfSize = 45;
    const lightConfig: ArenaLightConfig = {
      skyTop: '#24453c',
      skyHorizon: '#9fc0a4',
      fogColor: 0x5c7559,
      fogDensity: 0.0115,
      keyColor: 0xffe6b8,
      keyIntensity: 2.35,
      keyPos: [38, 48, 22],
      hemiSky: 0x87b89c,
      hemiGround: 0x3b4028,
      hemiIntensity: 1.0,
      rimColor: 0xc2e6b0,
      rimIntensity: 0.55,
    };

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(420, 420),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.mossGroundMap,
        bumpMap: textures.mossGroundBump,
        bumpScale: 0.14,
        roughness: 0.96,
      })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    group.add(ground);

    // Winding muddy dirt trail cutting north-south & east-west through the gorge
    const trailMat = new THREE.MeshStandardMaterial({
      color: 0x6b5840,
      map: textures.groundDirtMap,
      bumpMap: textures.groundDirtBump,
      bumpScale: 0.08,
      roughness: 0.98,
    });
    const trailNS = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.04, 88), trailMat);
    trailNS.position.set(0, 0.02, 0);
    trailNS.receiveShadow = true;
    group.add(trailNS);
    const trailEW = new THREE.Mesh(new THREE.BoxGeometry(88, 0.04, 6.2), trailMat);
    trailEW.position.set(0, 0.02, 0);
    trailEW.receiveShadow = true;
    group.add(trailEW);

    // Ruined concrete & riveted-iron jungle bunkers
    for (const [bx, bz, ry] of [
      [-18, -14, 0.25],
      [19, 14, -2.85],
      [-20, 18, Math.PI * 0.48],
    ] as [number, number, number][]) {
      const bunker = buildJungleBunker(textures);
      bunker.position.set(bx, 0, bz);
      bunker.rotation.y = ry;
      group.add(bunker);
      addCollider(colliders, raycastMeshes, group, bx, bz, 6.8, 3.3, 5.2, 'building');
    }

    // Center-East abandoned 3D heavy utility tractor (hero landmark & cover!)
    const tractor = buildTractorProp(textures);
    tractor.position.set(9.5, 0, -2.5);
    tractor.rotation.y = -0.58;
    group.add(tractor);
    addCollider(colliders, raycastMeshes, group, 9.5, -2.5, 2.5, 2.9, 4.1, 'vehicle');

    // Second utility tractor near north clearing
    const tractor2 = buildTractorProp(textures);
    tractor2.position.set(-12.5, 0, -26);
    tractor2.rotation.y = 1.9;
    group.add(tractor2);
    addCollider(colliders, raycastMeshes, group, -12.5, -26, 4.1, 2.9, 2.5, 'vehicle');

    // Overgrown iron watchtower overlooking the gorge
    const tower = buildWatchtower(textures);
    tower.position.set(22, 0, -22);
    group.add(tower);
    addCollider(colliders, raycastMeshes, group, 22, -22, 4.2, 7.6, 4.2, 'building');

    // Sandbag foxholes & crate stacks along the dirt clearing
    for (const [sx, sz, len, ry] of [
      [-7.5, 5.5, 4.8, 0.42],
      [4.5, 11, 5.2, -0.18],
      [-5.5, -9.5, 5.0, -0.35],
      [12, -14, 4.4, 0.85],
    ] as [number, number, number, number][]) {
      const sb = buildSandbagWall(len);
      sb.position.set(sx, 0, sz);
      sb.rotation.y = ry;
      group.add(sb);
      const cw = Math.abs(Math.cos(ry)) > 0.7 ? len : 2.2;
      const cd = Math.abs(Math.cos(ry)) > 0.7 ? 0.9 : len * 0.75;
      addCollider(colliders, raycastMeshes, group, sx, sz, cw, 1.15, cd, 'cover');
    }

    buildCrateStack(-9, 13, textures, colliders, raycastMeshes, group, true);
    buildCrateStack(15, 2, textures, colliders, raycastMeshes, group, false);
    buildCrateStack(-3, -2, textures, colliders, raycastMeshes, group, false);

    // Dense jungle canopy trees (inner cover trunks + thick perimeter wall)
    const innerTrees: [number, number, number][] = [
      [-28, -4, 1.35],
      [29, -4, 1.4],
      [-14, 4, 1.15],
      [18, 26, 1.3],
      [-24, 30, 1.45],
      [4, -22, 1.25],
      [-4, 24, 1.18],
      [30, -14, 1.25],
      [-31, -24, 1.48],
      [12, -32, 1.35],
      [-2, -35, 1.3],
      [28, 28, 1.5],
      [-36, 12, 1.45],
      [36, 10, 1.52],
    ];
    for (const [tx, tz, sc] of innerTrees) {
      const t = buildTree(sc, false);
      t.position.set(tx, 0, tz);
      group.add(t);
      addCollider(colliders, raycastMeshes, group, tx, tz, 0.85 * sc, 3.6 * sc, 0.85 * sc, 'solid');
    }

    // Lush surrounding jungle treeline & undergrowth bushes
    for (let i = 0; i < 36; i++) {
      const ang = (i / 36) * Math.PI * 2;
      const dist = 42 + (i % 3) * 3.8;
      const tx = Math.cos(ang) * dist;
      const tz = Math.sin(ang) * dist;
      const t = buildTree(1.45 + (i % 3) * 0.25, false);
      t.position.set(tx, 0, tz);
      group.add(t);
    }
    const bushes: [number, number, number][] = [
      [-10, -2, 1.1],
      [-5.5, 14, 1.0],
      [11, 8, 1.2],
      [14, -10, 1.05],
      [-16, -21, 1.25],
      [22, 5, 1.15],
      [-22, 8, 1.3],
      [5, -16, 1.0],
      [-15, 25, 1.25],
      [7, 25, 1.1],
      [-28, -14, 1.35],
      [28, 16, 1.3],
    ];
    for (const [bx, bz, sc] of bushes) {
      const b = buildJungleBush(sc);
      b.position.set(bx, 0, bz);
      group.add(b);
    }

    addPerimeterFence(group, halfSize, textures);
    addNaturalMountainRing(group, halfSize, 0x354a32);
    addKilometerLandscape(group, colliders, raycastMeshes, textures, {
      groundColor: 0x49613e,
      buildingColor: 0x4d5446,
      treeColor: 0x2f542d,
      mountainColor: 0x30452e,
    });

    return {
      group,
      colliders,
      raycastMeshes,
      alphaSpawns: [
        new THREE.Vector3(-4, 0, 32),
        new THREE.Vector3(4, 0, 32),
        new THREE.Vector3(-11, 0, 30),
        new THREE.Vector3(11, 0, 30),
      ],
      bravoSpawns: [
        new THREE.Vector3(-4, 0, -32),
        new THREE.Vector3(4, 0, -32),
        new THREE.Vector3(-10, 0, -29),
        new THREE.Vector3(10, 0, -29),
      ],
      ffaSpawns: [
        new THREE.Vector3(0, 0, 32),
        new THREE.Vector3(0, 0, -32),
        new THREE.Vector3(-22, 0, 6),
        new THREE.Vector3(22, 0, -6),
        new THREE.Vector3(-12, 0, -18),
        new THREE.Vector3(12, 0, 18),
      ],
      patrolPoints: [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(9, 0, 4),
        new THREE.Vector3(-9, 0, -6),
        new THREE.Vector3(0, 0, 16),
        new THREE.Vector3(0, 0, -16),
        new THREE.Vector3(-16, 0, 10),
        new THREE.Vector3(16, 0, -10),
      ],
      targetSlots: [
        { pos: new THREE.Vector3(-7, 0, 3), rotY: 0 },
        { pos: new THREE.Vector3(0, 0, 1), rotY: 0 },
        { pos: new THREE.Vector3(5, 0, 4), rotY: 0 },
        { pos: new THREE.Vector3(-11, 0, -6), rotY: 0.25 },
        { pos: new THREE.Vector3(11, 0, -11), rotY: -0.25 },
        { pos: new THREE.Vector3(-3, 0, -13), rotY: 0 },
        { pos: new THREE.Vector3(4, 0, -18), rotY: 0 },
        { pos: new THREE.Vector3(-12, 0, -19), rotY: 0.2 },
      ],
      menuShowcasePos: new THREE.Vector3(0, 0, 11),
      halfSize: 162,
      lightConfig,
    };
  }

  if (mapId === 'alley') {
    const halfSize = 38;
    const lightConfig: ArenaLightConfig = {
      skyTop: '#262d3d',
      skyHorizon: '#d4844a',
      fogColor: 0x5c4b44,
      fogDensity: 0.012,
      keyColor: 0xffc082,
      keyIntensity: 2.2,
      keyPos: [26, 44, -22],
      hemiSky: 0x7d8ea8,
      hemiGround: 0x4b3b2d,
      hemiIntensity: 0.92,
      rimColor: 0xffb36c,
      rimIntensity: 0.65,
    };

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(360, 360),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.asphaltMap,
        bumpMap: textures.asphaltBump,
        bumpScale: 0.12,
        roughness: 0.94,
      })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    group.add(ground);

    // Side brick curb sidewalks along central gali lane
    const curbMat = new THREE.MeshStandardMaterial({
      color: 0x766c5f,
      map: textures.concreteMap,
      roughness: 0.9,
    });
    for (const cx of [-8.8, 8.8]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 72), curbMat);
      curb.position.set(cx, 0.09, 0);
      curb.receiveShadow = true;
      group.add(curb);
    }

    // Tight brick gali buildings framing 3 tactical lanes (center + east + west alleys)
    const alleyBlocks: [number, number, number, number, number, number, number][] = [
      // [x, z, w, h, d, tint, rotY]
      // West row (front faces East toward central gali, occupies X: -19..-10)
      [-14.5, -18, 12, 11, 9, 0xc9a98d, Math.PI / 2],
      [-14.5, 0, 11, 9.5, 9, 0xb8967c, Math.PI / 2],
      [-14.5, 18, 12, 10.5, 9, 0xd4b698, Math.PI / 2],
      // East row (front faces West toward central gali, occupies X: +10..+19)
      [14.5, -18, 12, 10.2, 9, 0xbf9f85, -Math.PI / 2],
      [14.5, 0, 11, 11.4, 9, 0xcfb298, -Math.PI / 2],
      [14.5, 18, 12, 9.2, 9, 0xb2927b, -Math.PI / 2],
      // Outer enclosing brick alley walls (unrotated, flanking X: ±27..±35)
      [-31, 0, 8, 12.5, 76, 0x8e796a, 0],
      [31, 0, 8, 12.5, 76, 0x8e796a, 0],
      // Central mid-alley shop block creating flanking cross-gali
      [0, 0, 6.2, 8.2, 6.2, 0xc29e7d, 0],
    ];
    for (const [bx, bz, w, h, d, tint, rotY] of alleyBlocks) {
      const b = buildAlleyBuilding(w, h, d, textures, tint);
      b.position.set(bx, 0, bz);
      b.rotation.y = rotY;
      group.add(b);
      const rotated = Math.abs(Math.sin(rotY)) > 0.7;
      const colW = rotated ? d : w;
      const colD = rotated ? w : d;
      addCollider(colliders, raycastMeshes, group, bx, bz, colW, h, colD, 'building');
    }

    // Overhead hanging iron pipes & utility cables bridging across the gali!
    const cableMat = new THREE.MeshStandardMaterial({
      color: 0x1e2024,
      roughness: 0.65,
      metalness: 0.8,
    });
    const pipeMat = new THREE.MeshStandardMaterial({
      color: 0x4b525a,
      map: textures.ironPlateMap,
      roughness: 0.45,
      metalness: 0.82,
    });
    for (const pz of [-18, -7, 8, 19]) {
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 22, 6), cableMat);
      wire.rotation.z = Math.PI / 2;
      wire.position.set(0, 6.2 + (Math.abs(pz) % 3) * 0.4, pz);
      group.add(wire);

      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 21.5, 8), pipeMat);
      pipe.rotation.z = Math.PI / 2;
      pipe.position.set(0, 7.4, pz + 2.2);
      pipe.castShadow = true;
      group.add(pipe);
    }

    // Market vendor corrugated iron stalls along the street edges
    const stallTarpMat = new THREE.MeshStandardMaterial({
      color: 0x8f4632,
      map: textures.corrugatedMap,
      bumpMap: textures.corrugatedBump,
      bumpScale: 0.08,
      roughness: 0.72,
      metalness: 0.42,
    });
    for (const [sx, sz, rot] of [
      [-6.8, -11, 0],
      [6.8, 11, Math.PI],
      [-6.8, 12, 0],
      [6.8, -12, Math.PI],
    ] as [number, number, number][]) {
      const stall = new THREE.Group();
      stall.position.set(sx, 0, sz);
      stall.rotation.y = rot;
      const counter = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.05, 4.2), pipeMat);
      counter.position.y = 0.52;
      counter.castShadow = true;
      stall.add(counter);
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 4.5), stallTarpMat);
      canopy.position.set(0.3, 2.55, 0);
      canopy.rotation.z = -0.18;
      canopy.castShadow = true;
      stall.add(canopy);
      for (const pz of [-1.95, 1.95]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.5, 0.08), cableMat);
        leg.position.set(1.0, 1.25, pz);
        stall.add(leg);
      }
      group.add(stall);
      addCollider(colliders, raycastMeshes, group, sx, sz, 1.7, 1.2, 4.2, 'cover');
    }

    // Streetlight poles casting warm visual rhythm down the gali
    for (const [lx, lz] of [
      [-7.2, -24],
      [7.2, -24],
      [-7.2, 24],
      [7.2, 24],
      [-23, -8],
      [23, 8],
    ]) {
      group.add(buildStreetlight(lx, lz));
    }

    // Tactical alley cover: barriers, stacked crates & parked sedan
    for (const [jx, jz, len, ry] of [
      [-3.2, -16, 3.6, 0.15],
      [3.2, 16, 3.6, -0.15],
      [-22, 0, 4.0, Math.PI / 2],
      [22, 0, 4.0, Math.PI / 2],
    ] as [number, number, number, number][]) {
      const bar = buildJerseyBarrier(len, textures);
      bar.position.set(jx, 0, jz);
      bar.rotation.y = ry;
      group.add(bar);
      addCollider(colliders, raycastMeshes, group, jx, jz, Math.abs(Math.cos(ry)) > 0.7 ? len : 0.9, 1.15, Math.abs(Math.cos(ry)) > 0.7 ? 0.9 : len, 'cover');
    }

    const car = buildDestroyedVehicle('sedan', 0x624d3b, textures);
    car.position.set(-4.2, 0, 22);
    car.rotation.y = 0.22;
    group.add(car);
    addCollider(colliders, raycastMeshes, group, -4.2, 22, 2.2, 1.5, 4.6, 'vehicle');

    buildCrateStack(4.2, -22, textures, colliders, raycastMeshes, group, true);
    buildCrateStack(-22, 13, textures, colliders, raycastMeshes, group, true);
    buildCrateStack(22, -13, textures, colliders, raycastMeshes, group, false);

    addPerimeterFence(group, halfSize, textures);
    addNaturalMountainRing(group, halfSize + 10, 0x3b3330);
    addKilometerLandscape(group, colliders, raycastMeshes, textures, {
      groundColor: 0x62554c,
      buildingColor: 0x6c4c3f,
      treeColor: 0x474f35,
      mountainColor: 0x453b36,
    });

    return {
      group,
      colliders,
      raycastMeshes,
      alphaSpawns: [
        new THREE.Vector3(-2, 0, 31),
        new THREE.Vector3(3, 0, 31),
        new THREE.Vector3(-22, 0, 28),
        new THREE.Vector3(22, 0, 28),
      ],
      bravoSpawns: [
        new THREE.Vector3(-2, 0, -31),
        new THREE.Vector3(3, 0, -31),
        new THREE.Vector3(-22, 0, -28),
        new THREE.Vector3(22, 0, -28),
      ],
      ffaSpawns: [
        new THREE.Vector3(0, 0, 31),
        new THREE.Vector3(0, 0, -31),
        new THREE.Vector3(-22, 0, 22),
        new THREE.Vector3(22, 0, -22),
        new THREE.Vector3(-6, 0, -20),
        new THREE.Vector3(6, 0, 20),
      ],
      patrolPoints: [
        new THREE.Vector3(0, 0, 12),
        new THREE.Vector3(0, 0, -12),
        new THREE.Vector3(-6, 0, 0),
        new THREE.Vector3(6, 0, 0),
        new THREE.Vector3(-22, 0, 14),
        new THREE.Vector3(22, 0, -14),
      ],
      targetSlots: [
        { pos: new THREE.Vector3(-4, 0, 10), rotY: 0 },
        { pos: new THREE.Vector3(4, 0, 10), rotY: 0 },
        { pos: new THREE.Vector3(0, 0, 14), rotY: 0 },
        { pos: new THREE.Vector3(-5, 0, -9), rotY: 0 },
        { pos: new THREE.Vector3(5, 0, -9), rotY: 0 },
        { pos: new THREE.Vector3(-22, 0, 6), rotY: 0.1 },
        { pos: new THREE.Vector3(22, 0, -6), rotY: -0.1 },
        { pos: new THREE.Vector3(0, 0, -22), rotY: 0 },
      ],
      menuShowcasePos: new THREE.Vector3(0, 0, 14),
      halfSize: 162,
      lightConfig,
    };
  }

  // Military Outpost ('outpost')
  const halfSize = 46;
  const lightConfig: ArenaLightConfig = {
    skyTop: '#2a4c78',
    skyHorizon: '#d9b589',
    fogColor: 0xc2a886,
    fogDensity: 0.0075,
    keyColor: 0xffd29a,
    keyIntensity: 2.55,
    keyPos: [44, 52, -24],
    hemiSky: 0x7ca2cf,
    hemiGround: 0x6e5b41,
    hemiIntensity: 0.9,
    rimColor: 0xffe4bc,
    rimIntensity: 0.5,
  };

  const outerGround = new THREE.Mesh(
    new THREE.PlaneGeometry(420, 420),
    new THREE.MeshStandardMaterial({
      color: 0x9b8667,
      map: textures.groundDirtMap,
      bumpMap: textures.groundDirtBump,
      bumpScale: 0.09,
      roughness: 0.96,
    })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.02;
  outerGround.receiveShadow = true;
  group.add(outerGround);

  // Central concrete helipad apron
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(20, 0.14, 20),
    new THREE.MeshStandardMaterial({
      color: 0x6e6f6c,
      map: textures.concreteMap,
      roughness: 0.9,
    })
  );
  pad.position.set(0, 0.07, 0);
  pad.receiveShadow = true;
  group.add(pad);

  const heliDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.MeshBasicMaterial({
      map: textures.helipadMap,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  heliDecal.rotation.x = -Math.PI / 2;
  heliDecal.position.y = 0.15;
  group.add(heliDecal);

  // 4 Corner watchtowers
  for (const [wx, wz] of [
    [-28, -28],
    [28, -28],
    [-28, 28],
    [28, 28],
  ]) {
    const tower = buildWatchtower(textures);
    tower.position.set(wx, 0, wz);
    group.add(tower);
    addCollider(colliders, raycastMeshes, group, wx, wz, 4.2, 7.6, 4.2, 'building');
  }

  // Command bunkers on East & West flanks
  const bunkerMat = new THREE.MeshStandardMaterial({
    color: 0x807867,
    map: textures.concreteMap,
    bumpMap: textures.concreteBump,
    bumpScale: 0.08,
    roughness: 0.92,
  });
  for (const [bx, bz] of [
    [-24, 0],
    [24, 0],
  ]) {
    const bunker = new THREE.Mesh(new THREE.BoxGeometry(10, 4.2, 16), bunkerMat);
    bunker.position.set(bx, 2.1, bz);
    bunker.castShadow = true;
    bunker.receiveShadow = true;
    group.add(bunker);
    addCollider(colliders, raycastMeshes, group, bx, bz, 10, 4.2, 16, 'building');

    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.55, 16.8), bunkerMat);
    roofCap.position.set(bx, 4.35, bz);
    roofCap.castShadow = true;
    group.add(roofCap);
  }

  // Sandbag emplacements around central helipad
  const bags: [number, number, number, number][] = [
    [-9, 9, 5.2, 0.78],
    [9, 9, 5.2, -0.78],
    [-9, -9, 5.2, -0.78],
    [9, -9, 5.2, 0.78],
    [0, -14, 6.2, 0],
    [0, 14, 6.2, 0],
  ];
  for (const [sx, sz, len, ry] of bags) {
    const sb = buildSandbagWall(len);
    sb.position.set(sx, 0, sz);
    sb.rotation.y = ry;
    group.add(sb);
    const colW = Math.abs(Math.cos(ry)) > 0.7 ? len : 2.8;
    const colD = Math.abs(Math.cos(ry)) > 0.7 ? 0.85 : 2.8;
    addCollider(colliders, raycastMeshes, group, sx, sz, colW, 1.15, colD, 'cover');
  }

  // Supply crates & radar dish on bunker
  buildCrateStack(-13, -18, textures, colliders, raycastMeshes, group, true);
  buildCrateStack(13, 18, textures, colliders, raycastMeshes, group, true);
  buildCrateStack(-14, 20, textures, colliders, raycastMeshes, group, false);
  buildCrateStack(14, -20, textures, colliders, raycastMeshes, group, false);

  const radarBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.85, 2.2, 10),
    new THREE.MeshStandardMaterial({ color: 0x454a4f, metalness: 0.7, roughness: 0.45 })
  );
  radarBase.position.set(-24, 5.6, 0);
  group.add(radarBase);
  const dish = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 0.35, 0.7, 14),
    new THREE.MeshStandardMaterial({ color: 0xc2c5c8, metalness: 0.55, roughness: 0.4 })
  );
  dish.position.set(-24, 7.2, 0.4);
  dish.rotation.x = Math.PI / 3;
  group.add(dish);

  // Military truck
  const truck = buildDestroyedVehicle('truck', 0x5f5a44, textures);
  truck.position.set(14, 0, 2);
  truck.rotation.y = Math.PI * 0.85;
  group.add(truck);
  addCollider(colliders, raycastMeshes, group, 14, 2, 2.8, 2.6, 6.0, 'vehicle');

  // Heavy iron utility tractor on west apron
  const tractor = buildTractorProp(textures);
  tractor.position.set(-14, 0, 2);
  tractor.rotation.y = 0.65;
  group.add(tractor);
  addCollider(colliders, raycastMeshes, group, -14, 2, 2.6, 2.9, 4.2, 'vehicle');

  // Arid perimeter trees
  for (const [tx, tz, sc] of [
    [-38, -14, 1.2],
    [-38, 12, 1.05],
    [38, -12, 1.15],
    [38, 14, 1.0],
    [-12, -38, 1.1],
    [14, -38, 1.2],
    [-14, 38, 1.0],
    [12, 38, 1.15],
  ]) {
    const t = buildTree(sc, true);
    t.position.set(tx, 0, tz);
    group.add(t);
  }

  addPerimeterFence(group, halfSize, textures);
  addNaturalMountainRing(group, halfSize, 0x766752);
  addKilometerLandscape(group, colliders, raycastMeshes, textures, {
    groundColor: 0x80725b,
    buildingColor: 0x696154,
    treeColor: 0x4d5837,
    mountainColor: 0x6f614d,
  });

  return {
    group,
    colliders,
    raycastMeshes,
    alphaSpawns: [
      new THREE.Vector3(-5, 0, 34),
      new THREE.Vector3(5, 0, 34),
      new THREE.Vector3(-12, 0, 32),
      new THREE.Vector3(12, 0, 32),
    ],
    bravoSpawns: [
      new THREE.Vector3(-5, 0, -34),
      new THREE.Vector3(5, 0, -34),
      new THREE.Vector3(-12, 0, -32),
      new THREE.Vector3(12, 0, -32),
    ],
    ffaSpawns: [
      new THREE.Vector3(0, 0, 34),
      new THREE.Vector3(0, 0, -34),
      new THREE.Vector3(-16, 0, 22),
      new THREE.Vector3(16, 0, -22),
      new THREE.Vector3(-16, 0, -22),
      new THREE.Vector3(16, 0, 22),
    ],
    patrolPoints: [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-12, 0, 0),
      new THREE.Vector3(12, 0, 0),
      new THREE.Vector3(0, 0, -18),
      new THREE.Vector3(0, 0, 18),
      new THREE.Vector3(-14, 0, -14),
      new THREE.Vector3(14, 0, 14),
    ],
    targetSlots: [
      { pos: new THREE.Vector3(-9, 0, 4), rotY: 0 },
      { pos: new THREE.Vector3(0, 0, 2), rotY: 0 },
      { pos: new THREE.Vector3(9, 0, 4), rotY: 0 },
      { pos: new THREE.Vector3(-12, 0, -6), rotY: 0.2 },
      { pos: new THREE.Vector3(12, 0, -6), rotY: -0.2 },
      { pos: new THREE.Vector3(-5, 0, -11), rotY: 0 },
      { pos: new THREE.Vector3(5, 0, -11), rotY: 0 },
      { pos: new THREE.Vector3(0, 0, -19), rotY: 0 },
    ],
    menuShowcasePos: new THREE.Vector3(0, 0, 8),
    halfSize: 162,
    lightConfig,
  };
}
