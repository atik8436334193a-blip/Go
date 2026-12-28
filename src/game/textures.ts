import * as THREE from 'three';

export interface ProceduralTextureSet {
  asphaltMap: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  concreteMap: THREE.CanvasTexture;
  concreteBump: THREE.CanvasTexture;
  buildingFacadeMap: THREE.CanvasTexture;
  buildingFacadeBump: THREE.CanvasTexture;
  corrugatedMap: THREE.CanvasTexture;
  corrugatedBump: THREE.CanvasTexture;
  groundDirtMap: THREE.CanvasTexture;
  groundDirtBump: THREE.CanvasTexture;
  woodCrateMap: THREE.CanvasTexture;
  camoFabricMap: THREE.CanvasTexture;
  helipadMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  muzzleFlashMap: THREE.CanvasTexture;
  dustPuffMap: THREE.CanvasTexture;
  ironPlateMap: THREE.CanvasTexture;
  ironPlateBump: THREE.CanvasTexture;
  brickAlleyMap: THREE.CanvasTexture;
  brickAlleyBump: THREE.CanvasTexture;
  mossGroundMap: THREE.CanvasTexture;
  mossGroundBump: THREE.CanvasTexture;
  dispose: () => void;
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTex(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
  wrap = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = anisotropy;
  if (wrap) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(
  renderer: THREE.WebGLRenderer
): ProceduralTextureSet {
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const all: THREE.Texture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    all.push(t);
    return t;
  };

  // 1. Weathered Asphalt (color + bump)
  const [aColC, aCol] = makeCanvas(512, 512);
  const [aBmpC, aBmp] = makeCanvas(512, 512);
  {
    const rand = seededRand(101);
    aCol.fillStyle = '#33363b';
    aCol.fillRect(0, 0, 512, 512);
    aBmp.fillStyle = '#808080';
    aBmp.fillRect(0, 0, 512, 512);

    // Subtle aggregate mottling
    for (let i = 0; i < 6000; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const sz = 1 + rand() * 3;
      const v = Math.floor(40 + rand() * 38);
      aCol.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
      aCol.fillRect(x, y, sz, sz);
      const bv = Math.floor(90 + rand() * 90);
      aBmp.fillStyle = `rgb(${bv},${bv},${bv})`;
      aBmp.fillRect(x, y, sz, sz);
    }

    // Subtle tire wear bands & oil patches
    aCol.fillStyle = 'rgba(18, 20, 24, 0.22)';
    for (let i = 0; i < 18; i++) {
      aCol.beginPath();
      aCol.ellipse(rand() * 512, rand() * 512, 20 + rand() * 55, 10 + rand() * 30, rand() * 3, 0, Math.PI * 2);
      aCol.fill();
    }

    // Tar cracks
    aCol.strokeStyle = 'rgba(16, 17, 20, 0.7)';
    aBmp.strokeStyle = '#242424';
    for (let c = 0; c < 6; c++) {
      let cx = rand() * 512;
      let cy = rand() * 512;
      aCol.lineWidth = 1.5;
      aBmp.lineWidth = 2;
      aCol.beginPath();
      aBmp.beginPath();
      aCol.moveTo(cx, cy);
      aBmp.moveTo(cx, cy);
      for (let s = 0; s < 14; s++) {
        cx += (rand() - 0.5) * 44;
        cy += (rand() - 0.5) * 44;
        aCol.lineTo(cx, cy);
        aBmp.lineTo(cx, cy);
      }
      aCol.stroke();
      aBmp.stroke();
    }
  }
  const asphaltMap = track(finalizeTex(aColC, true, aniso, 10, 10));
  const asphaltBump = track(finalizeTex(aBmpC, false, aniso, 10, 10));

  // 2. Architectural Concrete Panels (color + bump)
  const [cColC, cCol] = makeCanvas(512, 512);
  const [cBmpC, cBmp] = makeCanvas(512, 512);
  {
    const rand = seededRand(202);
    cCol.fillStyle = '#8b8a84';
    cCol.fillRect(0, 0, 512, 512);
    cBmp.fillStyle = '#888888';
    cBmp.fillRect(0, 0, 512, 512);

    // Subtle tonal slab variations
    for (let gx = 0; gx < 2; gx++) {
      for (let gy = 0; gy < 2; gy++) {
        const shade = Math.floor(126 + (rand() - 0.5) * 20);
        cCol.fillStyle = `rgb(${shade + 2},${shade},${shade - 4})`;
        cCol.fillRect(gx * 256 + 2, gy * 256 + 2, 252, 252);
      }
    }

    // Weathering speckle
    for (let i = 0; i < 4200; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const v = Math.floor(105 + rand() * 55);
      cCol.fillStyle = `rgba(${v},${v - 2},${v - 5},0.3)`;
      cCol.fillRect(x, y, 2 + rand() * 2, 2 + rand() * 2);
      const bv = Math.floor(95 + rand() * 75);
      cBmp.fillStyle = `rgb(${bv},${bv},${bv})`;
      cBmp.fillRect(x, y, 2, 2);
    }

    // Vertical rain stains
    for (let i = 0; i < 24; i++) {
      const x = rand() * 512;
      const grad = cCol.createLinearGradient(x, 0, x, 140 + rand() * 220);
      grad.addColorStop(0, 'rgba(48,46,40,0.28)');
      grad.addColorStop(1, 'rgba(48,46,40,0)');
      cCol.fillStyle = grad;
      cCol.fillRect(x - 4, 0, 8 + rand() * 14, 340);
    }

    // Expansion seams & tie holes
    cCol.strokeStyle = 'rgba(40,38,35,0.65)';
    cCol.lineWidth = 4;
    cCol.strokeRect(2, 2, 508, 508);
    cCol.beginPath();
    cCol.moveTo(256, 0);
    cCol.lineTo(256, 512);
    cCol.moveTo(0, 256);
    cCol.lineTo(512, 256);
    cCol.stroke();

    cBmp.strokeStyle = '#303030';
    cBmp.lineWidth = 5;
    cBmp.beginPath();
    cBmp.moveTo(256, 0);
    cBmp.lineTo(256, 512);
    cBmp.moveTo(0, 256);
    cBmp.lineTo(512, 256);
    cBmp.stroke();

    cCol.fillStyle = 'rgba(35,34,30,0.6)';
    for (const px of [36, 220, 292, 476]) {
      for (const py of [36, 220, 292, 476]) {
        cCol.beginPath();
        cCol.arc(px, py, 3.5, 0, Math.PI * 2);
        cCol.fill();
      }
    }
  }
  const concreteMap = track(finalizeTex(cColC, true, aniso, 2, 2));
  const concreteBump = track(finalizeTex(cBmpC, false, aniso, 2, 2));

  // 3. Abandoned Multi-Story Building Facade (concrete + darkened recessed windows)
  const [fColC, fCol] = makeCanvas(512, 512);
  const [fBmpC, fBmp] = makeCanvas(512, 512);
  {
    const rand = seededRand(303);
    fCol.fillStyle = '#73706a';
    fCol.fillRect(0, 0, 512, 512);
    fBmp.fillStyle = '#b0b0b0';
    fBmp.fillRect(0, 0, 512, 512);

    // Concrete grain
    for (let i = 0; i < 3200; i++) {
      const v = Math.floor(92 + rand() * 44);
      fCol.fillStyle = `rgba(${v},${v - 2},${v - 5},0.35)`;
      fCol.fillRect(rand() * 512, rand() * 512, 3, 3);
    }

    // Horizontal floor ledges
    for (let row = 0; row < 4; row++) {
      const y = row * 128;
      fCol.fillStyle = '#5a5751';
      fCol.fillRect(0, y, 512, 10);
      fCol.fillStyle = '#8d8980';
      fCol.fillRect(0, y + 10, 512, 5);
      fBmp.fillStyle = '#ffffff';
      fBmp.fillRect(0, y, 512, 14);

      for (let col = 0; col < 4; col++) {
        const x = col * 128 + 20;
        const wy = y + 28;
        const ww = 88;
        const wh = 76;

        // Window recess shadow
        fCol.fillStyle = '#2d2d2e';
        fCol.fillRect(x - 4, wy - 4, ww + 8, wh + 8);
        fBmp.fillStyle = '#202020';
        fBmp.fillRect(x, wy, ww, wh);

        // Glass interior — dark cool slate with occasional warm lit office or broken slat
        const litRoll = rand();
        if (litRoll > 0.86) {
          const wg = fCol.createLinearGradient(x, wy, x, wy + wh);
          wg.addColorStop(0, '#93683f');
          wg.addColorStop(1, '#3d2c1f');
          fCol.fillStyle = wg;
        } else {
          const gg = fCol.createLinearGradient(x, wy, x, wy + wh);
          gg.addColorStop(0, '#2a3846');
          gg.addColorStop(0.55, '#1b222a');
          gg.addColorStop(1, '#121519');
          fCol.fillStyle = gg;
        }
        fCol.fillRect(x, wy, ww, wh);

        // Subtle reflection streak
        fCol.fillStyle = 'rgba(200, 180, 155, 0.12)';
        fCol.beginPath();
        fCol.moveTo(x + 8, wy);
        fCol.lineTo(x + 34, wy);
        fCol.lineTo(x + 12, wy + wh);
        fCol.lineTo(x, wy + wh);
        fCol.closePath();
        fCol.fill();

        // Mullions
        fCol.fillStyle = '#3a3b3e';
        fCol.fillRect(x + ww / 2 - 2, wy, 4, wh);
        fCol.fillRect(x, wy + wh / 2 - 2, ww, 4);

        // Boarded up random window
        if (litRoll < 0.14) {
          fCol.fillStyle = '#5c4b39';
          fCol.fillRect(x - 2, wy + 18, ww + 4, 14);
          fCol.fillRect(x - 2, wy + 44, ww + 4, 12);
        }

        // Sill grime streak
        const sg = fCol.createLinearGradient(x, wy + wh, x, wy + wh + 26);
        sg.addColorStop(0, 'rgba(30,28,24,0.45)');
        sg.addColorStop(1, 'rgba(30,28,24,0)');
        fCol.fillStyle = sg;
        fCol.fillRect(x, wy + wh + 4, ww, 24);
      }
    }
  }
  const buildingFacadeMap = track(finalizeTex(fColC, true, aniso, 1, 1));
  const buildingFacadeBump = track(finalizeTex(fBmpC, false, aniso, 1, 1));

  // 4. Corrugated Industrial Metal (color + bump)
  const [mColC, mCol] = makeCanvas(512, 512);
  const [mBmpC, mBmp] = makeCanvas(512, 512);
  {
    const rand = seededRand(404);
    for (let x = 0; x < 512; x++) {
      const wave = Math.sin((x / 512) * Math.PI * 2 * 18);
      const base = Math.floor(110 + wave * 26);
      mCol.fillStyle = `rgb(${base},${base + 5},${base + 10})`;
      mCol.fillRect(x, 0, 1, 512);
      const bv = Math.floor(128 + wave * 90);
      mBmp.fillStyle = `rgb(${bv},${bv},${bv})`;
      mBmp.fillRect(x, 0, 1, 512);
    }
    // Subtle horizontal panel seam
    mCol.fillStyle = 'rgba(20, 22, 26, 0.45)';
    mCol.fillRect(0, 254, 512, 4);

    // Rust & grime streaks
    for (let i = 0; i < 40; i++) {
      const rx = rand() * 512;
      const ry = rand() * 512;
      const rh = 30 + rand() * 140;
      const grad = mCol.createLinearGradient(rx, ry, rx, ry + rh);
      grad.addColorStop(0, 'rgba(110, 62, 34, 0.35)');
      grad.addColorStop(1, 'rgba(110, 62, 34, 0)');
      mCol.fillStyle = grad;
      mCol.fillRect(rx, ry, 4 + rand() * 12, rh);
    }
  }
  const corrugatedMap = track(finalizeTex(mColC, true, aniso, 2, 1));
  const corrugatedBump = track(finalizeTex(mBmpC, false, aniso, 2, 1));

  // 5. Ground Dirt / Dry Grass Earth (color + bump)
  const [gColC, gCol] = makeCanvas(512, 512);
  const [gBmpC, gBmp] = makeCanvas(512, 512);
  {
    const rand = seededRand(505);
    gCol.fillStyle = '#5f5646';
    gCol.fillRect(0, 0, 512, 512);
    gBmp.fillStyle = '#808080';
    gBmp.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 200; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const r = 10 + rand() * 44;
      const isGrass = rand() > 0.56;
      gCol.fillStyle = isGrass
        ? `rgba(${68 + Math.floor(rand() * 20)}, ${74 + Math.floor(rand() * 22)}, ${48 + Math.floor(rand() * 14)}, 0.32)`
        : `rgba(${104 + Math.floor(rand() * 26)}, ${91 + Math.floor(rand() * 20)}, ${72 + Math.floor(rand() * 16)}, 0.3)`;
      gCol.beginPath();
      gCol.arc(x, y, r, 0, Math.PI * 2);
      gCol.fill();
    }

    for (let i = 0; i < 5500; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const bv = Math.floor(80 + rand() * 95);
      gBmp.fillStyle = `rgb(${bv},${bv},${bv})`;
      gBmp.fillRect(x, y, 2, 2);
      if (rand() > 0.65) {
        const v = Math.floor(75 + rand() * 45);
        gCol.fillStyle = `rgba(${v + 8},${v + 2},${v - 10},0.4)`;
        gCol.fillRect(x, y, 2, 2);
      }
    }
  }
  const groundDirtMap = track(finalizeTex(gColC, true, aniso, 22, 22));
  const groundDirtBump = track(finalizeTex(gBmpC, false, aniso, 22, 22));

  // 6. Military Wood Crate
  const [wColC, wCol] = makeCanvas(256, 256);
  {
    const rand = seededRand(606);
    wCol.fillStyle = '#6c563a';
    wCol.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) {
      wCol.fillStyle = `rgba(${96 + Math.floor(rand() * 28)}, ${76 + Math.floor(rand() * 20)}, ${48 + Math.floor(rand() * 14)}, 0.6)`;
      wCol.fillRect(0, y + 1, 256, 30);
      wCol.fillStyle = 'rgba(30,22,12,0.5)';
      wCol.fillRect(0, y, 256, 2);
    }
    // Frame border & diagonal brace
    wCol.strokeStyle = '#4e3c26';
    wCol.lineWidth = 22;
    wCol.strokeRect(11, 11, 234, 234);
    wCol.lineWidth = 14;
    wCol.beginPath();
    wCol.moveTo(18, 18);
    wCol.lineTo(238, 238);
    wCol.stroke();

    // Subtle stencil band
    wCol.fillStyle = 'rgba(28, 24, 18, 0.55)';
    wCol.font = 'bold 26px monospace';
    wCol.fillText('SUP-04', 76, 138);
  }
  const woodCrateMap = track(finalizeTex(wColC, true, aniso, 1, 1));

  // 7. Tactical Ripstop Fabric Pattern (for character uniforms)
  const [tColC, tCol] = makeCanvas(256, 256);
  {
    const rand = seededRand(707);
    tCol.fillStyle = '#d4d4d4';
    tCol.fillRect(0, 0, 256, 256);
    // Subtle ripstop weave grid
    tCol.strokeStyle = 'rgba(0,0,0,0.08)';
    tCol.lineWidth = 1;
    for (let i = 0; i < 256; i += 8) {
      tCol.beginPath();
      tCol.moveTo(i, 0);
      tCol.lineTo(i, 256);
      tCol.moveTo(0, i);
      tCol.lineTo(256, i);
      tCol.stroke();
    }
    // Subtle camo blotches (multiplied by character palette color)
    for (let i = 0; i < 65; i++) {
      const shade = Math.floor(160 + rand() * 80);
      tCol.fillStyle = `rgba(${shade},${shade},${shade},0.35)`;
      tCol.beginPath();
      tCol.ellipse(rand() * 256, rand() * 256, 10 + rand() * 26, 8 + rand() * 18, rand() * 3, 0, Math.PI * 2);
      tCol.fill();
    }
  }
  const camoFabricMap = track(finalizeTex(tColC, true, aniso, 2, 2));

  // 8. Helipad Marking Decal
  const [hColC, hCol] = makeCanvas(512, 512);
  {
    hCol.clearRect(0, 0, 512, 512);
    hCol.strokeStyle = 'rgba(218, 178, 72, 0.85)';
    hCol.lineWidth = 18;
    hCol.beginPath();
    hCol.arc(256, 256, 210, 0, Math.PI * 2);
    hCol.stroke();

    hCol.strokeStyle = 'rgba(230, 232, 235, 0.78)';
    hCol.lineWidth = 28;
    hCol.beginPath();
    hCol.moveTo(176, 140);
    hCol.lineTo(176, 372);
    hCol.moveTo(336, 140);
    hCol.lineTo(336, 372);
    hCol.moveTo(176, 256);
    hCol.lineTo(336, 256);
    hCol.stroke();
  }
  const helipadMap = track(finalizeTex(hColC, true, aniso, 1, 1, false));

  // 9. Soft Radial Contact Shadow
  const [sColC, sCol] = makeCanvas(128, 128);
  {
    const g = sCol.createRadialGradient(64, 64, 8, 64, 64, 60);
    g.addColorStop(0, 'rgba(0,0,0,0.62)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.28)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    sCol.fillStyle = g;
    sCol.fillRect(0, 0, 128, 128);
  }
  const contactShadowMap = track(finalizeTex(sColC, true, 1, 1, 1, false));

  // 10. Muzzle Flash Starburst Sprite
  const [mfC, mf] = makeCanvas(128, 128);
  {
    mf.clearRect(0, 0, 128, 128);
    const g = mf.createRadialGradient(64, 64, 2, 64, 64, 60);
    g.addColorStop(0, 'rgba(255,250,220,1)');
    g.addColorStop(0.28, 'rgba(255,190,85,0.9)');
    g.addColorStop(0.65, 'rgba(240,105,20,0.35)');
    g.addColorStop(1, 'rgba(240,80,10,0)');
    mf.fillStyle = g;
    mf.beginPath();
    mf.arc(64, 64, 60, 0, Math.PI * 2);
    mf.fill();

    // Cross spikes
    mf.fillStyle = 'rgba(255,244,200,0.9)';
    for (let i = 0; i < 6; i++) {
      mf.save();
      mf.translate(64, 64);
      mf.rotate((i * Math.PI) / 3);
      mf.beginPath();
      mf.moveTo(0, -6);
      mf.lineTo(58, 0);
      mf.lineTo(0, 6);
      mf.closePath();
      mf.fill();
      mf.restore();
    }
  }
  const muzzleFlashMap = track(finalizeTex(mfC, true, 1, 1, 1, false));

  // 11. Soft Dust / Impact Smoke Puff
  const [dC, d] = makeCanvas(128, 128);
  {
    const g = d.createRadialGradient(64, 64, 4, 64, 64, 58);
    g.addColorStop(0, 'rgba(220,210,195,0.72)');
    g.addColorStop(0.5, 'rgba(180,170,155,0.35)');
    g.addColorStop(1, 'rgba(160,150,140,0)');
    d.fillStyle = g;
    d.fillRect(0, 0, 128, 128);
  }
  const dustPuffMap = track(finalizeTex(dC, true, 1, 1, 1, false));

  // 12. Riveted Weathered Iron / Steel Plate (color + bump)
  const [iColC, iCol] = makeCanvas(512, 512);
  const [iBmpC, iBmp] = makeCanvas(512, 512);
  {
    const rand = seededRand(1212);
    iCol.fillStyle = '#525962';
    iCol.fillRect(0, 0, 512, 512);
    iBmp.fillStyle = '#808080';
    iBmp.fillRect(0, 0, 512, 512);

    // Subtle brushed steel grain
    for (let y = 0; y < 512; y += 2) {
      const shade = Math.floor(72 + rand() * 34);
      iCol.fillStyle = `rgba(${shade},${shade + 4},${shade + 9},0.22)`;
      iCol.fillRect(0, y, 512, 2);
      const bv = Math.floor(110 + rand() * 36);
      iBmp.fillStyle = `rgb(${bv},${bv},${bv})`;
      iBmp.fillRect(0, y, 512, 2);
    }

    // Welded plate grid seams
    iCol.strokeStyle = 'rgba(24,26,30,0.85)';
    iCol.lineWidth = 5;
    iBmp.strokeStyle = '#202020';
    iBmp.lineWidth = 6;
    for (const pos of [0, 256, 512]) {
      iCol.beginPath();
      iCol.moveTo(pos, 0);
      iCol.lineTo(pos, 512);
      iCol.moveTo(0, pos);
      iCol.lineTo(512, pos);
      iCol.stroke();

      iBmp.beginPath();
      iBmp.moveTo(pos, 0);
      iBmp.lineTo(pos, 512);
      iBmp.moveTo(0, pos);
      iBmp.lineTo(512, pos);
      iBmp.stroke();
    }

    // Rivets along plate edges
    for (const ox of [0, 256]) {
      for (const oy of [0, 256]) {
        for (let r = 20; r < 245; r += 44) {
          const pts: [number, number][] = [
            [ox + r, oy + 14],
            [ox + r, oy + 242],
            [ox + 14, oy + r],
            [ox + 242, oy + r],
          ];
          for (const [rx, ry] of pts) {
            iCol.fillStyle = '#31363c';
            iCol.beginPath();
            iCol.arc(rx + 1, ry + 1, 5, 0, Math.PI * 2);
            iCol.fill();
            iCol.fillStyle = '#737c87';
            iCol.beginPath();
            iCol.arc(rx, ry, 4.5, 0, Math.PI * 2);
            iCol.fill();
            iBmp.fillStyle = '#f2f2f2';
            iBmp.beginPath();
            iBmp.arc(rx, ry, 5, 0, Math.PI * 2);
            iBmp.fill();
          }
        }
      }
    }

    // Rust & edge-wear streaks
    for (let i = 0; i < 42; i++) {
      const rx = rand() * 512;
      const ry = rand() * 512;
      const rh = 24 + rand() * 110;
      const grad = iCol.createLinearGradient(rx, ry, rx, ry + rh);
      grad.addColorStop(0, 'rgba(116, 62, 32, 0.38)');
      grad.addColorStop(1, 'rgba(116, 62, 32, 0)');
      iCol.fillStyle = grad;
      iCol.fillRect(rx, ry, 4 + rand() * 14, rh);
    }

    // Diagonal metallic scratches
    iCol.strokeStyle = 'rgba(195,205,216,0.22)';
    iCol.lineWidth = 1.2;
    for (let s = 0; s < 55; s++) {
      const sx = rand() * 512;
      const sy = rand() * 512;
      iCol.beginPath();
      iCol.moveTo(sx, sy);
      iCol.lineTo(sx + (rand() - 0.5) * 60, sy + (rand() - 0.5) * 28);
      iCol.stroke();
    }
  }
  const ironPlateMap = track(finalizeTex(iColC, true, aniso, 2, 2));
  const ironPlateBump = track(finalizeTex(iBmpC, false, aniso, 2, 2));

  // 13. Weathered Urban Brick Alley / Gali Wall (color + bump)
  const [bColC, bCol] = makeCanvas(512, 512);
  const [bBmpC, bBmp] = makeCanvas(512, 512);
  {
    const rand = seededRand(1313);
    // Mortar base
    bCol.fillStyle = '#6c655c';
    bCol.fillRect(0, 0, 512, 512);
    bBmp.fillStyle = '#383838';
    bBmp.fillRect(0, 0, 512, 512);

    const rows = 16;
    const cols = 8;
    const bh = 512 / rows;
    const bw = 512 / cols;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (bw / 2);
      for (let c = -1; c <= cols; c++) {
        const bx = c * bw + offset;
        const by = r * bh;
        const warm = rand();
        const cr = Math.floor(112 + warm * 46 + (rand() - 0.5) * 20);
        const cg = Math.floor(72 + warm * 24 + (rand() - 0.5) * 16);
        const cb = Math.floor(56 + warm * 16 + (rand() - 0.5) * 14);
        bCol.fillStyle = `rgb(${cr},${cg},${cb})`;
        bCol.fillRect(bx + 2, by + 2, bw - 4, bh - 4);
        const bv = Math.floor(165 + rand() * 65);
        bBmp.fillStyle = `rgb(${bv},${bv},${bv})`;
        bBmp.fillRect(bx + 2, by + 2, bw - 4, bh - 4);
      }
    }

    // Damp plaster patches & grime streaks
    for (let i = 0; i < 18; i++) {
      const px = rand() * 512;
      const py = rand() * 512;
      bCol.fillStyle = `rgba(${132 + Math.floor(rand() * 30)},${120 + Math.floor(rand() * 25)},${102 + Math.floor(rand() * 20)},0.48)`;
      bCol.beginPath();
      bCol.ellipse(px, py, 24 + rand() * 62, 16 + rand() * 44, rand() * 1.4, 0, Math.PI * 2);
      bCol.fill();
    }
    const bottomGrime = bCol.createLinearGradient(0, 340, 0, 512);
    bottomGrime.addColorStop(0, 'rgba(28,24,18,0)');
    bottomGrime.addColorStop(1, 'rgba(28,24,18,0.58)');
    bCol.fillStyle = bottomGrime;
    bCol.fillRect(0, 340, 512, 172);
  }
  const brickAlleyMap = track(finalizeTex(bColC, true, aniso, 2, 2));
  const brickAlleyBump = track(finalizeTex(bBmpC, false, aniso, 2, 2));

  // 14. Lush Jungle Moss, Soil & Leaf Litter (color + bump)
  const [jColC, jCol] = makeCanvas(512, 512);
  const [jBmpC, jBmp] = makeCanvas(512, 512);
  {
    const rand = seededRand(1414);
    jCol.fillStyle = '#364628';
    jCol.fillRect(0, 0, 512, 512);
    jBmp.fillStyle = '#7e7e7e';
    jBmp.fillRect(0, 0, 512, 512);

    // Rich moss & wet soil patches
    for (let i = 0; i < 240; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const r = 10 + rand() * 42;
      const kind = rand();
      if (kind > 0.42) {
        jCol.fillStyle = `rgba(${46 + Math.floor(rand() * 28)}, ${74 + Math.floor(rand() * 34)}, ${34 + Math.floor(rand() * 18)}, 0.42)`;
      } else {
        jCol.fillStyle = `rgba(${72 + Math.floor(rand() * 24)}, ${58 + Math.floor(rand() * 20)}, ${36 + Math.floor(rand() * 16)}, 0.36)`;
      }
      jCol.beginPath();
      jCol.arc(x, y, r, 0, Math.PI * 2);
      jCol.fill();
    }

    // Scattered fallen leaves & twigs
    for (let i = 0; i < 650; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const ang = rand() * Math.PI * 2;
      jCol.save();
      jCol.translate(x, y);
      jCol.rotate(ang);
      jCol.fillStyle = rand() > 0.4 ? 'rgba(84,112,46,0.62)' : 'rgba(118,86,42,0.52)';
      jCol.beginPath();
      jCol.ellipse(0, 0, 5 + rand() * 6, 2 + rand() * 2.5, 0, 0, Math.PI * 2);
      jCol.fill();
      jCol.restore();

      const bv = Math.floor(110 + rand() * 90);
      jBmp.fillStyle = `rgb(${bv},${bv},${bv})`;
      jBmp.fillRect(x, y, 3, 3);
    }

    for (let i = 0; i < 3800; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const bv = Math.floor(75 + rand() * 95);
      jBmp.fillStyle = `rgb(${bv},${bv},${bv})`;
      jBmp.fillRect(x, y, 2, 2);
    }
  }
  const mossGroundMap = track(finalizeTex(jColC, true, aniso, 20, 20));
  const mossGroundBump = track(finalizeTex(jBmpC, false, aniso, 20, 20));

  return {
    asphaltMap,
    asphaltBump,
    concreteMap,
    concreteBump,
    buildingFacadeMap,
    buildingFacadeBump,
    corrugatedMap,
    corrugatedBump,
    groundDirtMap,
    groundDirtBump,
    woodCrateMap,
    camoFabricMap,
    helipadMap,
    contactShadowMap,
    muzzleFlashMap,
    dustPuffMap,
    ironPlateMap,
    ironPlateBump,
    brickAlleyMap,
    brickAlleyBump,
    mossGroundMap,
    mossGroundBump,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}

export function createSkyDomeTexture(topHex: string, horizonHex: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.46, horizonHex);
  grad.addColorStop(0.58, horizonHex);
  grad.addColorStop(1, '#262320');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle atmospheric sun glow on horizon
  const sun = ctx.createRadialGradient(140, 118, 6, 140, 118, 115);
  sun.addColorStop(0, 'rgba(255, 240, 200, 0.92)');
  sun.addColorStop(0.22, 'rgba(255, 198, 128, 0.45)');
  sun.addColorStop(1, 'rgba(255, 175, 100, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle wispy clouds
  ctx.fillStyle = 'rgba(255, 232, 205, 0.08)';
  const rand = seededRand(909);
  for (let i = 0; i < 36; i++) {
    ctx.beginPath();
    ctx.ellipse(
      rand() * 512,
      36 + rand() * 75,
      24 + rand() * 68,
      4 + rand() * 10,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}
