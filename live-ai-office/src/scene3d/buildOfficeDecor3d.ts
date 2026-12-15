import * as THREE from 'three';
import type { AgentId, InteractivePropId } from '../types';
import {
  createClockFaceTexture,
  createCourtyardStoneTexture,
  createFlagTexture,
  createGrassTexture,
  createHoneyOakTexture,
  createMonitorTexture,
  createPosterTexture,
  createWhiteboardTexture,
  createWovenRugTexture,
} from './textures3d';

export interface WallEntry {
  group: THREE.Group;
  inwardNormal: THREE.Vector3;
}

export interface SteamWisp {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  basePos: THREE.Vector3;
  phase: number;
}

export interface AmbientMote {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  basePos: THREE.Vector3;
  phase: number;
}

export interface OfficeDecorRefs {
  walls: WallEntry[];
  wallMats: THREE.MeshStandardMaterial[];
  deskLampLights: THREE.PointLight[];
  deskLampBulbs: THREE.MeshStandardMaterial[];
  streetLampLight: THREE.PointLight;
  streetBulbMat: THREE.MeshStandardMaterial;
  flagMesh: THREE.Mesh;
  flagBasePos: Float32Array;
  clockHourPivot: THREE.Group;
  clockMinutePivot: THREE.Group;
  clockSecondPivot: THREE.Group;
  catGroup: THREE.Group;
  catHead: THREE.Group;
  catTailSegments: THREE.Group[];
  catHearts: THREE.Mesh[];
  steamWisps: SteamWisp[];
  ambientMotes: AmbientMote[];
  tourBeacon: THREE.Group;
  tourBeaconMat: THREE.MeshBasicMaterial;
  interactiveTargets: THREE.Object3D[];
  disposableTextures: THREE.Texture[];
}

const DESK_LAYOUT: { id: AgentId; x: number; z: number; yaw: number; accent: number; hex: string; label: string }[] = [
  { id: 'mandor', x: -4.6, z: -2.65, yaw: 0, accent: 0x06b6d4, hex: '#06b6d4', label: 'SPEC & TASKS' },
  { id: 'developer', x: -0.8, z: -2.65, yaw: 0, accent: 0x3b82f6, hex: '#3b82f6', label: 'MODULAR CODE' },
  { id: 'auditor', x: -4.6, z: 2.55, yaw: Math.PI, accent: 0xa855f7, hex: '#a855f7', label: 'GEMINI AUDIT' },
  { id: 'qa', x: -0.8, z: 2.55, yaw: Math.PI, accent: 0x10b981, hex: '#10b981', label: 'PLAYWRIGHT QA' },
];

function tagInteractiveProp(root: THREE.Object3D, propId: InteractivePropId): void {
  root.traverse((child) => {
    child.userData.interactiveProp = propId;
  });
}

export function buildOfficeDecor3D(scene: THREE.Scene, shadowTexture: THREE.Texture): OfficeDecorRefs {
  const disposableTextures: THREE.Texture[] = [];
  const track = <T extends THREE.Texture>(t: T): T => {
    disposableTextures.push(t);
    return t;
  };

  const wallMats: THREE.MeshStandardMaterial[] = [];
  const deskLampLights: THREE.PointLight[] = [];
  const deskLampBulbs: THREE.MeshStandardMaterial[] = [];
  const interactiveTargets: THREE.Object3D[] = [];

  // 1. Studio Honey-Oak Floor & Outdoor Courtyard
  const oakTex = track(createHoneyOakTexture());
  const indoorFloor = new THREE.Mesh(
    new THREE.BoxGeometry(15.6, 0.28, 11.2),
    new THREE.MeshStandardMaterial({ map: oakTex, roughness: 0.68 })
  );
  indoorFloor.position.set(0, -0.14, 0);
  indoorFloor.receiveShadow = true;
  scene.add(indoorFloor);

  const trimMat = new THREE.MeshStandardMaterial({ color: 0xb77e4c, roughness: 0.6 });
  const stoneTex = track(createCourtyardStoneTexture());
  const courtyard = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.24, 11.2),
    new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.85 })
  );
  courtyard.position.set(10.1, -0.16, 0);
  courtyard.receiveShadow = true;
  scene.add(courtyard);

  const grassTex = track(createGrassTexture());
  const lawn = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.25, 4.2),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.9 })
  );
  lawn.position.set(10.1, -0.15, -3.3);
  lawn.receiveShadow = true;
  scene.add(lawn);

  // 2. 4 Auto-Cutaway Perimeter Walls
  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.88 });
  wallMats.push(plasterMat);

  const makeWall = (w: number, h: number, x: number, z: number, rotY: number, inward: THREE.Vector3): WallEntry => {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    grp.rotation.y = rotY;

    const upper = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.18), plasterMat);
    upper.position.y = h * 0.5;
    upper.receiveShadow = true;
    grp.add(upper);

    const wainscot = new THREE.Mesh(new THREE.BoxGeometry(w, 0.95, 0.22), trimMat);
    wainscot.position.y = 0.475;
    wainscot.receiveShadow = true;
    grp.add(wainscot);

    scene.add(grp);
    return { group: grp, inwardNormal: inward };
  };

  const northWall = makeWall(15.6, 3.9, 0, -5.6, 0, new THREE.Vector3(0, 0, 1));
  const southWall = makeWall(15.6, 1.05, 0, 5.6, Math.PI, new THREE.Vector3(0, 0, -1));
  const westWall = makeWall(11.2, 3.9, -7.8, 0, Math.PI / 2, new THREE.Vector3(1, 0, 0));
  const eastWall = makeWall(11.2, 1.05, 7.8, 0, -Math.PI / 2, new THREE.Vector3(-1, 0, 0));

  // Window + Split AC on North Wall (aesthetic decor)
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.75, 0.08), trimMat);
  winFrame.position.set(-4.6, 2.35, 0.1);
  northWall.group.add(winFrame);
  const winGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(2.95, 1.5),
    new THREE.MeshBasicMaterial({ color: 0xbae6fd })
  );
  winGlass.position.set(-4.6, 2.35, 0.15);
  northWall.group.add(winGlass);

  const acUnit = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.44, 0.3),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 })
  );
  acUnit.position.set(-0.9, 3.25, 0.22);
  northWall.group.add(acUnit);

  // Real-time Analog Wall Clock (aesthetic live animation)
  const clockTex = track(createClockFaceTexture());
  const clockRim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.38, 0.07, 28),
    new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.45 })
  );
  clockRim.rotation.x = Math.PI / 2;
  clockRim.position.set(1.2, 2.8, 0.12);
  northWall.group.add(clockRim);

  const clockFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.34, 28),
    new THREE.MeshBasicMaterial({ map: clockTex })
  );
  clockFace.position.set(1.2, 2.8, 0.16);
  northWall.group.add(clockFace);

  const clockHourPivot = new THREE.Group();
  clockHourPivot.position.set(1.2, 2.8, 0.172);
  const hourNeedle = new THREE.Mesh(
    new THREE.BoxGeometry(0.032, 0.16, 0.014),
    new THREE.MeshBasicMaterial({ color: 0x3d2c2e })
  );
  hourNeedle.position.y = 0.07;
  clockHourPivot.add(hourNeedle);
  northWall.group.add(clockHourPivot);

  const clockMinutePivot = new THREE.Group();
  clockMinutePivot.position.set(1.2, 2.8, 0.178);
  const minuteNeedle = new THREE.Mesh(
    new THREE.BoxGeometry(0.022, 0.24, 0.014),
    new THREE.MeshBasicMaterial({ color: 0x3d2c2e })
  );
  minuteNeedle.position.y = 0.1;
  clockMinutePivot.add(minuteNeedle);
  northWall.group.add(clockMinutePivot);

  const clockSecondPivot = new THREE.Group();
  clockSecondPivot.position.set(1.2, 2.8, 0.184);
  const secondNeedle = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 0.26, 0.012),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  secondNeedle.position.y = 0.11;
  clockSecondPivot.add(secondNeedle);
  northWall.group.add(clockSecondPivot);

  // Interactive Whiteboard -> Opens Tugas & Spec
  const wbGroup = new THREE.Group();
  wbGroup.position.set(4.5, 2.2, 0.12);
  const wbTex = track(createWhiteboardTexture());
  const wbBoard = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 1.7, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xd6c7b2, roughness: 0.5 })
  );
  wbGroup.add(wbBoard);

  const wbFace = new THREE.Mesh(
    new THREE.PlaneGeometry(3.22, 1.54),
    new THREE.MeshBasicMaterial({ map: wbTex })
  );
  wbFace.position.z = 0.05;
  wbGroup.add(wbFace);

  const stickyColors = [0xfef08a, 0xfbcfe8, 0xa7f3d0];
  stickyColors.forEach((col, i) => {
    const note = new THREE.Mesh(
      new THREE.PlaneGeometry(0.22, 0.22),
      new THREE.MeshBasicMaterial({ color: col })
    );
    note.position.set(1.15 - i * 0.28, -0.58, 0.06);
    note.rotation.z = (i - 1) * 0.12;
    wbGroup.add(note);
  });
  tagInteractiveProp(wbGroup, 'whiteboard');
  northWall.group.add(wbGroup);
  interactiveTargets.push(wbGroup);

  // West Wall Framed Posters (aesthetic decor) + Interactive Bookshelf -> Opens Audit Log
  const poster1 = makeFramedPoster(track(createPosterTexture('monstera')), trimMat);
  poster1.position.set(-2.9, 2.35, 0.14);
  westWall.group.add(poster1);

  const poster2 = makeFramedPoster(track(createPosterTexture('coffee')), trimMat);
  poster2.position.set(3.2, 2.35, 0.14);
  westWall.group.add(poster2);

  const bookshelf = buildBookshelfWithTrophy(trimMat);
  bookshelf.position.set(-6.95, 0, -0.1);
  bookshelf.rotation.y = Math.PI / 2;
  tagInteractiveProp(bookshelf, 'bookshelf');
  scene.add(bookshelf);
  interactiveTargets.push(bookshelf);

  // 3. 4 Ergonomic Workstations
  const steamWisps: SteamWisp[] = [];
  for (const d of DESK_LAYOUT) {
    const { bulbMat, light } = buildErgonomicWorkstation(scene, d, track);
    deskLampBulbs.push(bulbMat);
    deskLampLights.push(light);

    // Subtle mug steam wisp above each workstation coffee mug
    const wispMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3 });
    const wispMesh = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), wispMat);
    const offsetX = d.yaw === 0 ? -0.78 : 0.78;
    const offsetZ = d.yaw === 0 ? 0.2 : -0.2;
    const basePos = new THREE.Vector3(d.x + offsetX, 0.96, d.z + offsetZ);
    wispMesh.position.copy(basePos);
    scene.add(wispMesh);
    steamWisps.push({ mesh: wispMesh, mat: wispMat, basePos, phase: d.x + d.z });
  }

  // 4. Interactive Frosted Glass Meeting Room -> Focuses & replays latest feedback
  const glassPart = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 2.55, 4.3),
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.28,
      roughness: 0.12,
    })
  );
  glassPart.position.set(1.5, 1.275, -2.6);
  scene.add(glassPart);

  const meetingGrp = new THREE.Group();
  meetingGrp.position.set(4.3, 0, -1.5);
  const meetTable = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.15, 0.1, 32),
    new THREE.MeshStandardMaterial({ color: 0x9a6b48, roughness: 0.52 })
  );
  meetTable.scale.set(1.25, 1, 0.92);
  meetTable.position.y = 0.74;
  meetTable.castShadow = true;
  meetTable.receiveShadow = true;
  const meetPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.42, 0.72, 18),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5 })
  );
  meetPedestal.position.y = 0.36;
  meetingGrp.add(meetTable, meetPedestal);
  tagInteractiveProp(meetingGrp, 'meeting');
  scene.add(meetingGrp);
  interactiveTargets.push(meetingGrp);

  for (const [cx, cz] of [
    [3.15, -2.25],
    [5.45, -2.25],
    [3.15, -0.75],
    [5.45, -0.75],
  ]) {
    const stool = buildCozyChair(0x64748b);
    stool.position.set(cx, 0, cz);
    stool.lookAt(4.3, 0, -1.5);
    scene.add(stool);
  }

  // 5. Cozy Lounge & Interactive Pantry (Galon + Espresso)
  const rugTex = track(createWovenRugTexture());
  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 3.3),
    new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.92 })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(4.5, 0.015, 2.9);
  rug.receiveShadow = true;
  scene.add(rug);

  const sofa = buildCozySofaWithPillows();
  sofa.position.set(4.5, 0, 3.85);
  scene.add(sofa);

  const coffeeTable = buildCoffeeTable();
  coffeeTable.position.set(4.5, 0, 2.45);
  scene.add(coffeeTable);

  const pantry = buildIndonesianPantry();
  pantry.position.set(6.9, 0, -4.4);
  tagInteractiveProp(pantry, 'pantry');
  scene.add(pantry);
  interactiveTargets.push(pantry);

  // Espresso Steam Wisps (2 wisps rising above espresso machine)
  for (let i = 0; i < 2; i += 1) {
    const wMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.38 });
    const wMesh = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), wMat);
    const basePos = new THREE.Vector3(5.95 + i * 0.06, 1.32, -4.4);
    wMesh.position.copy(basePos);
    scene.add(wMesh);
    steamWisps.push({ mesh: wMesh, mat: wMat, basePos, phase: i * 1.9 });
  }

  // 6. Interactive Office Cat + Floating Hearts
  const { catGroup, catHead, catTailSegments, catHearts } = buildOfficeCat(shadowTexture);
  catGroup.position.set(2.45, 0, 2.55);
  catGroup.rotation.y = 0.55;
  tagInteractiveProp(catGroup, 'cat');
  scene.add(catGroup);
  interactiveTargets.push(catGroup);

  // 7. Sculpted Multi-Leaf Floor Plants (aesthetic decor)
  for (const [px, pz, scale] of [
    [-7.0, 4.4, 1.05],
    [6.9, 4.4, 0.95],
    [1.8, -4.7, 0.85],
  ]) {
    const plant = buildMultiLeafPlant(scale);
    plant.position.set(px, 0, pz);
    scene.add(plant);
  }

  // 8. Courtyard: Vertex-Wave Bendera Merah Putih + Interactive Garden Lamp (Day/Evening Toggle!)
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.07, 4.6, 14),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.5, roughness: 0.3 })
  );
  pole.position.set(10.1, 2.3, -3.5);
  pole.castShadow = true;
  scene.add(pole);

  const flagTex = track(createFlagTexture());
  const flagGeo = new THREE.PlaneGeometry(1.45, 0.92, 14, 6);
  const flagBasePos = new Float32Array(flagGeo.attributes.position.array);
  const flagMesh = new THREE.Mesh(
    flagGeo,
    new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.65 })
  );
  flagMesh.position.set(10.85, 4.1, -3.5);
  scene.add(flagMesh);

  const lampGroup = new THREE.Group();
  lampGroup.position.set(10.1, 0, 2.6);
  const lampPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.085, 3.4, 14),
    new THREE.MeshStandardMaterial({ color: 0x3d2c2e, roughness: 0.55 })
  );
  lampPost.position.y = 1.7;
  const streetBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.25,
  });
  const streetBulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), streetBulbMat);
  streetBulb.position.y = 3.48;
  lampGroup.add(lampPost, streetBulb);
  tagInteractiveProp(lampGroup, 'lamp');
  scene.add(lampGroup);
  interactiveTargets.push(lampGroup);

  const streetLampLight = new THREE.PointLight(0xfde047, 0, 12);
  streetLampLight.position.set(10.1, 3.35, 2.6);
  scene.add(streetLampLight);

  // 9. Cozy Ambient Floating Motes (sunlight dust / firefly sparkles)
  const ambientMotes: AmbientMote[] = [];
  for (let i = 0; i < 14; i += 1) {
    const mMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.28,
    });
    const mMesh = new THREE.Mesh(new THREE.SphereGeometry(0.036 + (i % 3) * 0.01, 6, 6), mMat);
    const basePos = new THREE.Vector3(
      -5.5 + ((i * 2.17) % 12.5),
      0.8 + ((i * 0.73) % 2.4),
      -4.2 + ((i * 1.61) % 8.4)
    );
    mMesh.position.copy(basePos);
    scene.add(mMesh);
    ambientMotes.push({ mesh: mMesh, mat: mMat, basePos, phase: i * 0.85 });
  }

  // 10. Room Tour Golden Spotlight Beacon Ring
  const tourBeacon = new THREE.Group();
  const tourBeaconMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.78,
  });
  const beaconOuter = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.16, 40), tourBeaconMat);
  beaconOuter.rotation.x = -Math.PI / 2;
  const beaconInner = new THREE.Mesh(
    new THREE.CircleGeometry(0.94, 32),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.16,
    })
  );
  beaconInner.rotation.x = -Math.PI / 2;
  tourBeacon.add(beaconOuter, beaconInner);
  tourBeacon.position.set(0, 0.035, 0);
  tourBeacon.visible = false;
  scene.add(tourBeacon);

  return {
    walls: [northWall, southWall, westWall, eastWall],
    wallMats,
    deskLampLights,
    deskLampBulbs,
    streetLampLight,
    streetBulbMat,
    flagMesh,
    flagBasePos,
    clockHourPivot,
    clockMinutePivot,
    clockSecondPivot,
    catGroup,
    catHead,
    catTailSegments,
    catHearts,
    steamWisps,
    ambientMotes,
    tourBeacon,
    tourBeaconMat,
    interactiveTargets,
    disposableTextures,
  };
}

function makeFramedPoster(tex: THREE.Texture, frameMat: THREE.Material): THREE.Group {
  const grp = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.4, 0.06), frameMat);
  const art = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 1.24), new THREE.MeshBasicMaterial({ map: tex }));
  art.position.z = 0.036;
  grp.add(frame, art);
  return grp;
}

function buildBookshelfWithTrophy(woodMat: THREE.Material): THREE.Group {
  const grp = new THREE.Group();
  const shelfW = 2.0;
  const shelfH = 2.4;

  for (const sx of [-shelfW * 0.48, shelfW * 0.48]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.08, shelfH, 0.45), woodMat);
    side.position.set(sx, shelfH * 0.5, 0);
    side.castShadow = true;
    grp.add(side);
  }
  const back = new THREE.Mesh(new THREE.BoxGeometry(shelfW, shelfH, 0.05), woodMat);
  back.position.set(0, shelfH * 0.5, -0.2);
  grp.add(back);

  for (const sy of [0.15, 0.85, 1.55, 2.32]) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(shelfW, 0.07, 0.45), woodMat);
    plank.position.set(0, sy, 0);
    plank.castShadow = true;
    grp.add(plank);
  }

  const bookCols = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0x8b5cf6, 0x06b6d4];
  for (let i = 0; i < 6; i += 1) {
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.36 + (i % 3) * 0.05, 0.26),
      new THREE.MeshStandardMaterial({ color: bookCols[i], roughness: 0.65 })
    );
    book.position.set(-0.65 + i * 0.13, 1.07, 0);
    if (i === 5) book.rotation.z = -0.18;
    grp.add(book);
  }

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.65, roughness: 0.25 });
  const trophyBase = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.08, 16), woodMat);
  trophyBase.position.set(0.45, 1.62, 0);
  const trophyCup = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.05, 0.22, 16), goldMat);
  trophyCup.position.set(0.45, 1.78, 0);
  grp.add(trophyBase, trophyCup);

  const vase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.12, 0.26, 16),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 })
  );
  vase.position.set(-0.4, 1.72, 0);
  grp.add(vase);

  return grp;
}

function buildCozyChair(color: number): THREE.Group {
  const grp = new THREE.Group();
  const fabric = new THREE.MeshStandardMaterial({ color, roughness: 0.72 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.26, 0.38, 14), metal);
  base.position.y = 0.19;
  const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.08, 6, 16), fabric);
  seat.scale.set(1.0, 0.35, 1.0);
  seat.position.y = 0.45;
  const back = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.26, 8, 16), fabric);
  back.scale.set(1.0, 1.0, 0.32);
  back.position.set(0, 0.76, -0.22);
  back.rotation.x = -0.14;

  grp.add(base, seat, back);
  return grp;
}

function buildErgonomicWorkstation(
  scene: THREE.Scene,
  d: (typeof DESK_LAYOUT)[number],
  track: <T extends THREE.Texture>(t: T) => T
): { bulbMat: THREE.MeshStandardMaterial; light: THREE.PointLight } {
  const grp = new THREE.Group();
  grp.position.set(d.x, 0, d.z);
  grp.rotation.y = d.yaw;

  const deskMat = new THREE.MeshStandardMaterial({ color: 0xfff8eb, roughness: 0.45 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0xc28a58, roughness: 0.55 });

  const top = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.09, 1.15), deskMat);
  top.position.y = 0.75;
  top.castShadow = true;
  top.receiveShadow = true;
  grp.add(top);

  for (const [lx, lz] of [
    [-0.98, -0.45],
    [0.98, -0.45],
    [-0.98, 0.45],
    [0.98, 0.45],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.032, 0.74, 12), legMat);
    leg.position.set(lx, 0.37, lz);
    leg.castShadow = true;
    grp.add(leg);
  }

  const mat = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.015, 0.62),
    new THREE.MeshStandardMaterial({ color: d.accent, roughness: 0.75 })
  );
  mat.position.set(0, 0.802, 0.08);
  grp.add(mat);

  const stand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.09, 0.24, 12),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4 })
  );
  stand.position.set(0, 0.9, -0.28);
  grp.add(stand);

  const screenTex = track(createMonitorTexture(d.label, d.hex));
  const monitor = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.66, 0.05),
    new THREE.MeshStandardMaterial({
      map: screenTex,
      emissive: d.accent,
      emissiveIntensity: 0.14,
      roughness: 0.25,
    })
  );
  monitor.position.set(0, 1.24, -0.26);
  monitor.castShadow = true;
  grp.add(monitor);

  const keyboard = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.025, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
  );
  keyboard.position.set(-0.08, 0.815, 0.08);
  const mouse = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.032, 0.04, 6, 10),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
  );
  mouse.rotation.x = Math.PI / 2;
  mouse.position.set(0.32, 0.815, 0.1);
  grp.add(keyboard, mouse);

  const mug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.045, 0.11, 14),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 })
  );
  mug.position.set(-0.78, 0.85, 0.2);
  grp.add(mug);

  const miniPot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.045, 0.09, 12),
    new THREE.MeshStandardMaterial({ color: 0xd97757, roughness: 0.7 })
  );
  miniPot.position.set(0.84, 0.84, -0.25);
  const succ = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0x34a853, roughness: 0.65 })
  );
  succ.position.set(0.84, 0.92, -0.25);
  grp.add(miniPot, succ);

  const lampStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.025, 0.42, 10),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4 })
  );
  lampStem.position.set(-0.82, 1.0, -0.32);
  const lampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.16, 16),
    new THREE.MeshStandardMaterial({ color: d.accent, roughness: 0.45 })
  );
  lampShade.position.set(-0.76, 1.22, -0.26);
  lampShade.rotation.z = -0.35;
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.2,
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), bulbMat);
  bulb.position.set(-0.75, 1.15, -0.25);

  const light = new THREE.PointLight(0xfde68a, 0, 3.6);
  light.position.set(-0.72, 1.12, -0.2);
  grp.add(lampStem, lampShade, bulb, light);

  const chair = buildCozyChair(d.accent);
  chair.position.set(0, 0, 0.56);
  grp.add(chair);

  scene.add(grp);
  return { bulbMat, light };
}

function buildCozySofaWithPillows(): THREE.Group {
  const grp = new THREE.Group();
  const sofaMat = new THREE.MeshStandardMaterial({ color: 0x3f8f84, roughness: 0.78 });
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0x4da89b, roughness: 0.75 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.36, 0.96), sofaMat);
  base.position.y = 0.22;
  base.castShadow = true;
  const back = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 2.2, 8, 16), sofaMat);
  back.rotation.z = Math.PI / 2;
  back.position.set(0, 0.62, 0.36);
  back.castShadow = true;

  for (const sx of [-1.18, 1.18]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.62, 8, 14), cushionMat);
    arm.rotation.x = Math.PI / 2;
    arm.position.set(sx, 0.48, 0.04);
    grp.add(arm);
  }

  for (const [px, col, rot] of [
    [-0.75, 0xfbbf24, 0.22],
    [0.75, 0xfb7185, -0.22],
  ] as [number, number, number][]) {
    const pillow = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.36, 0.14),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 })
    );
    pillow.position.set(px, 0.56, 0.14);
    pillow.rotation.z = rot;
    pillow.rotation.x = -0.25;
    grp.add(pillow);
  }

  grp.add(base, back);
  return grp;
}

function buildCoffeeTable(): THREE.Group {
  const grp = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0xb77e4c, roughness: 0.55 });
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.07, 28), wood);
  top.scale.set(1.25, 1, 0.82);
  top.position.y = 0.38;
  top.castShadow = true;
  grp.add(top);

  for (const [lx, lz] of [
    [-0.5, -0.25],
    [0.5, -0.25],
    [-0.5, 0.25],
    [0.5, 0.25],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.37, 10), wood);
    leg.position.set(lx, 0.185, lz);
    grp.add(leg);
  }

  const magazine = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.02, 0.24),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.5 })
  );
  magazine.position.set(-0.18, 0.425, 0.05);
  magazine.rotation.y = 0.28;
  grp.add(magazine);

  return grp;
}

function buildIndonesianPantry(): THREE.Group {
  const grp = new THREE.Group();
  const counterMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 });

  const counter = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 0.75), counterMat);
  counter.position.set(-0.9, 0.425, 0);
  counter.castShadow = true;
  grp.add(counter);

  const espresso = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.42, 0.32),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.4, roughness: 0.35 })
  );
  espresso.position.set(-0.95, 1.06, 0);
  grp.add(espresso);

  const disp = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.96, 0.46),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
  );
  disp.position.set(0.25, 0.48, 0);
  disp.castShadow = true;
  grp.add(disp);

  const galon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 0.48, 22),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.76,
      roughness: 0.15,
    })
  );
  galon.position.set(0.25, 1.2, 0);
  grp.add(galon);

  return grp;
}

function buildOfficeCat(shadowTexture: THREE.Texture): {
  catGroup: THREE.Group;
  catHead: THREE.Group;
  catTailSegments: THREE.Group[];
  catHearts: THREE.Mesh[];
} {
  const catGroup = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.95),
    new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  catGroup.add(shadow);

  const cushion = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.46, 0.1, 24),
    new THREE.MeshStandardMaterial({ color: 0xfda4af, roughness: 0.85 })
  );
  cushion.position.y = 0.06;
  cushion.receiveShadow = true;
  catGroup.add(cushion);

  const gingerMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.68 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.6 });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.24, 10, 18), gingerMat);
  body.rotation.z = Math.PI / 2;
  body.position.set(0, 0.22, 0.03);
  body.castShadow = true;
  catGroup.add(body);

  const bellyPatch = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), creamMat);
  bellyPatch.position.set(0.08, 0.21, -0.05);
  catGroup.add(bellyPatch);

  const catHead = new THREE.Group();
  catHead.position.set(0.2, 0.37, -0.06);
  catGroup.add(catHead);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 22, 18), gingerMat);
  head.scale.set(1.06, 0.94, 0.96);
  head.castShadow = true;
  catHead.add(head);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.11, 14), gingerMat);
    ear.position.set(side * 0.095, 0.15, 0);
    ear.rotation.z = side * -0.28;
    catHead.add(ear);

    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.07, 10), pinkMat);
    inner.position.set(side * 0.095, 0.145, -0.018);
    inner.rotation.z = side * -0.28;
    catHead.add(inner);

    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.025, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2 })
    );
    eye.position.set(side * 0.06, 0.015, -0.145);
    catHead.add(eye);
  }

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), pinkMat);
  nose.position.set(0, -0.02, -0.162);
  catHead.add(nose);

  const catTailSegments: THREE.Group[] = [];
  let parent: THREE.Object3D = catGroup;
  for (let i = 0; i < 3; i += 1) {
    const pivot = new THREE.Group();
    pivot.position.set(i === 0 ? -0.22 : -0.12, i === 0 ? 0.22 : 0.04, i === 0 ? 0.08 : 0);
    const seg = new THREE.Mesh(new THREE.CapsuleGeometry(0.036 - i * 0.004, 0.1, 6, 10), gingerMat);
    seg.rotation.z = Math.PI / 2 - 0.35;
    seg.position.set(-0.06, 0.02, 0);
    pivot.add(seg);
    parent.add(pivot);
    catTailSegments.push(pivot);
    parent = pivot;
  }

  const catHearts: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i += 1) {
    const heart = new THREE.Mesh(
      new THREE.SphereGeometry(0.052, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0 })
    );
    heart.visible = false;
    catGroup.add(heart);
    catHearts.push(heart);
  }

  return { catGroup, catHead, catTailSegments, catHearts };
}

function buildMultiLeafPlant(scale = 1): THREE.Group {
  const grp = new THREE.Group();
  grp.scale.setScalar(scale);

  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.19, 0.42, 18),
    new THREE.MeshStandardMaterial({ color: 0xd97757, roughness: 0.72 })
  );
  pot.position.y = 0.21;
  pot.castShadow = true;
  grp.add(pot);

  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.04, 16),
    new THREE.MeshStandardMaterial({ color: 0x4b3426, roughness: 0.9 })
  );
  soil.position.y = 0.41;
  grp.add(soil);

  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x2f855a,
    roughness: 0.55,
    side: THREE.DoubleSide,
  });

  for (let i = 0; i < 7; i += 1) {
    const angle = (i / 7) * Math.PI * 2;
    const stemGrp = new THREE.Group();
    stemGrp.position.y = 0.4;
    stemGrp.rotation.y = angle;

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.48, 8), leafMat);
    stem.position.set(0.12, 0.22, 0);
    stem.rotation.z = -0.45;
    stemGrp.add(stem);

    const blade = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), leafMat);
    blade.scale.set(1.15, 0.16, 1.55);
    blade.position.set(0.26, 0.45 + (i % 2) * 0.08, 0);
    blade.rotation.z = -0.35;
    blade.castShadow = true;
    stemGrp.add(blade);

    grp.add(stemGrp);
  }

  return grp;
}
