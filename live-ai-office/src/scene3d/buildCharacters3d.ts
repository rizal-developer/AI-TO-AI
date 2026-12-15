import * as THREE from 'three';
import type { AgentId, AgentStatus } from '../types';

export interface CharacterRig3D {
  id: AgentId;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftEye: THREE.Group;
  rightEye: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  haloRing: THREE.Mesh;
  deskPos: THREE.Vector3;
  meetingPos: THREE.Vector3;
  loungePos: THREE.Vector3;
  targetPos: THREE.Vector3;
  lookAtPos: THREE.Vector3;
  status: AgentStatus;
  phase: number;
  reactionAge: number;
}

interface CharacterPalette {
  skin: number;
  hair: number;
  shirt: number;
  accent: number;
  pants: number;
  shoes: number;
  phase: number;
}

const CHAR_PALETTES: Record<AgentId, CharacterPalette> = {
  mandor: {
    skin: 0xfad3b4,
    hair: 0x4b3426,
    shirt: 0xf8fafc,
    accent: 0x06b6d4,
    pants: 0x334155,
    shoes: 0x475569,
    phase: 0.0,
  },
  developer: {
    skin: 0xfde0c8,
    hair: 0x26293d,
    shirt: 0x3b82f6,
    accent: 0x1d4ed8,
    pants: 0x1e293b,
    shoes: 0xf1f5f9,
    phase: 1.3,
  },
  auditor: {
    skin: 0xf6cba8,
    hair: 0x5c3c2e,
    shirt: 0x8b5cf6,
    accent: 0x6d28d9,
    pants: 0x312e81,
    shoes: 0x3d2c2e,
    phase: 2.6,
  },
  qa: {
    skin: 0xfce0c9,
    hair: 0x3d2c2e,
    shirt: 0x10b981,
    accent: 0x047857,
    pants: 0x334155,
    shoes: 0xf8fafc,
    phase: 3.9,
  },
};

export const CHARACTER_SPOTS: Record<
  AgentId,
  { desk: [number, number]; lookDesk: [number, number]; meeting: [number, number]; lounge: [number, number] }
> = {
  mandor: { desk: [-4.6, -1.65], lookDesk: [-4.6, -2.65], meeting: [3.2, -2.5], lounge: [2.6, 3.2] },
  developer: { desk: [-0.8, -1.65], lookDesk: [-0.8, -2.65], meeting: [5.4, -2.5], lounge: [4.2, 3.4] },
  auditor: { desk: [-4.6, 1.55], lookDesk: [-4.6, 2.55], meeting: [3.2, -0.5], lounge: [5.6, 3.1] },
  qa: { desk: [-0.8, 1.55], lookDesk: [-0.8, 2.55], meeting: [5.4, -0.5], lounge: [6.4, 2.1] },
};

/**
 * Builds a smooth, rounded, natural stylized 3D human character (no boxy cubes).
 */
export function buildStylizedCharacter3D(
  id: AgentId,
  shadowTexture: THREE.Texture
): CharacterRig3D {
  const pal = CHAR_PALETTES[id];
  const spots = CHARACTER_SPOTS[id];

  const root = new THREE.Group();
  root.userData.agentId = id;

  const deskPos = new THREE.Vector3(spots.desk[0], 0, spots.desk[1]);
  root.position.copy(deskPos);

  // Soft contact shadow disc on floor
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.95),
    new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.015;
  root.add(contactShadow);

  // Active status floor ring
  const haloRing = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.56, 36),
    new THREE.MeshBasicMaterial({
      color: pal.accent,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.35,
    })
  );
  haloRing.rotation.x = -Math.PI / 2;
  haloRing.position.y = 0.022;
  root.add(haloRing);

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = new THREE.MeshStandardMaterial({ color: pal.skin, roughness: 0.62 });
  const hairMat = new THREE.MeshStandardMaterial({ color: pal.hair, roughness: 0.72 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: pal.shirt, roughness: 0.58 });
  const accentMat = new THREE.MeshStandardMaterial({ color: pal.accent, roughness: 0.5 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pal.pants, roughness: 0.76 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: pal.shoes, roughness: 0.6 });

  // 1. Smooth Legs & Rounded Shoes
  const makeLeg = (xOffset: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 0.52, 0);

    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.28, 8, 16), pantsMat);
    leg.position.y = -0.22;
    leg.castShadow = true;
    pivot.add(leg);

    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.12, 8, 14), shoeMat);
    shoe.rotation.x = Math.PI / 2;
    shoe.position.set(0, -0.44, -0.05);
    shoe.castShadow = true;
    pivot.add(shoe);

    bodyGroup.add(pivot);
    return pivot;
  };

  const leftLegPivot = makeLeg(-0.125);
  const rightLegPivot = makeLeg(0.125);

  // 2. Smooth Rounded Torso & Collar
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.34, 10, 20), shirtMat);
  torso.scale.set(1.06, 1.0, 0.78);
  torso.position.y = 0.86;
  torso.castShadow = true;
  torso.userData.agentId = id;
  bodyGroup.add(torso);

  // Role Vest / Collar Accent
  if (id === 'mandor') {
    const vestLeft = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.3, 8, 14), accentMat);
    vestLeft.scale.set(0.75, 1, 0.9);
    vestLeft.position.set(-0.12, 0.86, -0.04);
    bodyGroup.add(vestLeft);
    const vestRight = vestLeft.clone();
    vestRight.position.x = 0.12;
    bodyGroup.add(vestRight);
  } else {
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.13, 0.032, 10, 22),
      new THREE.MeshStandardMaterial({ color: 0xfffdf7, roughness: 0.5 })
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 1.11, 0);
    bodyGroup.add(collar);
  }

  // Smooth Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.14, 16), skinMat);
  neck.position.y = 1.15;
  bodyGroup.add(neck);

  // 3. Smooth Arms & Rounded Hands + Role Props
  const makeArm = (xOffset: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 1.04, 0);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.074, 0.24, 8, 14), shirtMat);
    sleeve.position.y = -0.17;
    sleeve.castShadow = true;
    pivot.add(sleeve);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 14), skinMat);
    hand.position.y = -0.34;
    hand.castShadow = true;
    pivot.add(hand);

    bodyGroup.add(pivot);
    return pivot;
  };

  const leftArmPivot = makeArm(-0.3);
  const rightArmPivot = makeArm(0.3);

  if (id === 'mandor') {
    // 3D Wooden Clipboard
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.3, 0.025),
      new THREE.MeshStandardMaterial({ color: 0xc27a38, roughness: 0.6 })
    );
    board.position.set(-0.04, -0.36, -0.12);
    board.rotation.x = -0.6;
    rightArmPivot.add(board);

    const paper = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.24, 0.008),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
    );
    paper.position.set(0, 0, -0.014);
    board.add(paper);
  } else if (id === 'auditor') {
    // Glowing Purple Audit Dossier
    const dossier = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.28, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xddd6fe, roughness: 0.45 })
    );
    dossier.position.set(-0.03, -0.36, -0.12);
    dossier.rotation.x = -0.65;
    rightArmPivot.add(dossier);
  } else if (id === 'qa') {
    // Smooth 3D Magnifying Glass
    const glassGroup = new THREE.Group();
    glassGroup.position.set(0, -0.38, -0.14);
    glassGroup.rotation.x = -0.5;
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.095, 0.018, 12, 24),
      new THREE.MeshStandardMaterial({ color: 0x047857, metalness: 0.3, roughness: 0.35 })
    );
    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.088, 0.012, 20),
      new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.65, roughness: 0.1 })
    );
    lens.rotation.x = Math.PI / 2;
    const handle = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.018, 0.12, 6, 10),
      new THREE.MeshStandardMaterial({ color: 0x3d2c2e, roughness: 0.6 })
    );
    handle.position.y = -0.14;
    glassGroup.add(rim, lens, handle);
    rightArmPivot.add(glassGroup);
  }

  // 4. Sculpted Smooth Head Group (Sphere + Ears + Blush + Eyes + Hair + Accessories)
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.43;
  bodyGroup.add(headGroup);

  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.265, 28, 22), skinMat);
  headSphere.scale.set(1.02, 0.98, 0.96);
  headSphere.castShadow = true;
  headSphere.userData.agentId = id;
  headGroup.add(headSphere);

  // Rounded Ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 12), skinMat);
    ear.scale.set(0.6, 1, 0.75);
    ear.position.set(side * 0.255, -0.02, 0.01);
    headGroup.add(ear);
  }

  // Rosy Cheeks
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.38 });
  for (const side of [-1, 1]) {
    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), blushMat);
    blush.scale.set(1.2, 0.75, 0.3);
    blush.position.set(side * 0.14, -0.055, -0.22);
    headGroup.add(blush);
  }

  // Expressive Eyes + Catchlights (facing -Z)
  const makeEye = (xOffset: number) => {
    const eyeGrp = new THREE.Group();
    eyeGrp.position.set(xOffset, 0.01, -0.242);

    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0x2b2122, roughness: 0.2 })
    );
    pupil.scale.set(0.95, 1.15, 0.55);
    eyeGrp.add(pupil);

    const glint = new THREE.Mesh(
      new THREE.SphereGeometry(0.012, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    glint.position.set(-0.011, 0.013, -0.018);
    eyeGrp.add(glint);

    headGroup.add(eyeGrp);
    return eyeGrp;
  };
  const leftEye = makeEye(-0.088);
  const rightEye = makeEye(0.088);

  // Cute Nose & Gentle Smile
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), skinMat);
  nose.position.set(0, -0.03, -0.258);
  headGroup.add(nose);

  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.045, 0.01, 8, 18, Math.PI * 0.75),
    new THREE.MeshBasicMaterial({ color: 0x3d2c2e })
  );
  smile.rotation.z = Math.PI * 1.125;
  smile.position.set(0, -0.08, -0.245);
  headGroup.add(smile);

  // Sculpted Multi-Part Hair Cap & Bangs
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.282, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat
  );
  hairCap.rotation.x = 0.25;
  hairCap.position.set(0, 0.025, 0.02);
  hairCap.castShadow = true;
  headGroup.add(hairCap);

  // Soft side bangs
  for (const side of [-1, 1]) {
    const bang = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.14, 6, 12), hairMat);
    bang.position.set(side * 0.14, 0.16, -0.16);
    bang.rotation.z = side * -0.55;
    bang.rotation.x = 0.3;
    headGroup.add(bang);
  }

  // Head Accessories per Role
  if (id === 'developer') {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.29, 0.024, 10, 28, Math.PI),
      accentMat
    );
    band.position.y = 0.04;
    headGroup.add(band);

    for (const side of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 18), accentMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(side * 0.285, 0.0, 0.0);
      headGroup.add(cup);
    }
  } else if (id === 'auditor') {
    // Round Gold Glasses
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.6, roughness: 0.25 });
    for (const side of [-1, 1]) {
      const frame = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.009, 10, 24), goldMat);
      frame.position.set(side * 0.088, 0.01, -0.262);
      headGroup.add(frame);
    }
    const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.06, 8), goldMat);
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.018, -0.262);
    headGroup.add(bridge);
  } else if (id === 'qa') {
    const hairband = new THREE.Mesh(
      new THREE.TorusGeometry(0.278, 0.02, 10, 26, Math.PI * 1.15),
      accentMat
    );
    hairband.rotation.x = -0.15;
    hairband.rotation.z = -0.15;
    hairband.position.set(0, 0.07, -0.04);
    headGroup.add(hairband);
  }

  return {
    id,
    root,
    bodyGroup,
    headGroup,
    leftEye,
    rightEye,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    haloRing,
    deskPos,
    meetingPos: new THREE.Vector3(spots.meeting[0], 0, spots.meeting[1]),
    loungePos: new THREE.Vector3(spots.lounge[0], 0, spots.lounge[1]),
    targetPos: deskPos.clone(),
    lookAtPos: new THREE.Vector3(spots.lookDesk[0], 0.8, spots.lookDesk[1]),
    status: 'idle',
    phase: pal.phase,
    reactionAge: -1,
  };
}

export function animateCharacter3D(
  rig: CharacterRig3D,
  delta: number,
  elapsed: number,
  isWalking: boolean
): void {
  const isActive = rig.status !== 'idle';

  // Periodic natural blinking every ~3.5 seconds
  const blinkCycle = (elapsed + rig.phase) % 3.5;
  const eyeScaleY = blinkCycle > 3.36 ? 0.12 : 1;
  rig.leftEye.scale.y = eyeScaleY;
  rig.rightEye.scale.y = eyeScaleY;

  // Breathing & reaction bounce
  let bounceY = Math.sin(elapsed * 2.6 + rig.phase) * 0.014;
  if (rig.reactionAge >= 0) {
    rig.reactionAge += delta;
    if (rig.reactionAge < 0.85) {
      bounceY += Math.sin((rig.reactionAge / 0.85) * Math.PI) * 0.22;
      rig.headGroup.rotation.x = -Math.sin((rig.reactionAge / 0.85) * Math.PI) * 0.24;
    } else {
      rig.reactionAge = -1;
      rig.headGroup.rotation.x = 0;
    }
  }

  if (isWalking) {
    const stride = Math.sin(elapsed * 9.5);
    rig.bodyGroup.position.y = Math.abs(stride) * 0.045;
    rig.leftLegPivot.rotation.x = stride * 0.48;
    rig.rightLegPivot.rotation.x = -stride * 0.48;
    rig.leftArmPivot.rotation.x = -stride * 0.36;
    rig.rightArmPivot.rotation.x = stride * 0.36;
    rig.headGroup.rotation.y = Math.sin(elapsed * 3) * 0.08;
  } else {
    rig.bodyGroup.position.y = bounceY;
    rig.leftLegPivot.rotation.x = 0;
    rig.rightLegPivot.rotation.x = 0;

    if (isActive) {
      rig.leftArmPivot.rotation.x = 0.62 + Math.sin(elapsed * 10 + rig.phase) * 0.14;
      rig.rightArmPivot.rotation.x = 0.62 + Math.cos(elapsed * 10 + rig.phase) * 0.14;
      rig.headGroup.rotation.y = Math.sin(elapsed * 2.1 + rig.phase) * 0.14;
    } else {
      rig.leftArmPivot.rotation.x = Math.sin(elapsed * 1.7 + rig.phase) * 0.05;
      rig.rightArmPivot.rotation.x = -Math.sin(elapsed * 1.7 + rig.phase) * 0.05;
      rig.headGroup.rotation.y = Math.sin(elapsed * 1.1 + rig.phase) * 0.2;
    }
  }

  const haloMat = rig.haloRing.material as THREE.MeshBasicMaterial;
  haloMat.opacity = isActive ? 0.62 + Math.sin(elapsed * 4) * 0.22 : 0.25;
  const s = isActive ? 1.05 + Math.sin(elapsed * 4) * 0.06 : 1;
  rig.haloRing.scale.set(s, s, 1);
}
