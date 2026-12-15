import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { resolveBadgeCollisions, type BadgeBox } from '../canvas/isoMath';
import type {
  AgentId,
  AgentState,
  InteractivePropId,
  OfficeEvent,
  ScreenProjection,
  ThemeMode,
} from '../types';
import {
  animateCharacter3D,
  buildStylizedCharacter3D,
  CHARACTER_SPOTS,
  type CharacterRig3D,
} from './buildCharacters3d';
import { buildOfficeDecor3D, type OfficeDecorRefs } from './buildOfficeDecor3d';
import { createSoftShadowTexture } from './textures3d';

interface HandoffFlight3D {
  curve: THREE.QuadraticBezierCurve3;
  tubeMesh: THREE.Mesh;
  packetGroup: THREE.Group;
  orb1: THREE.Mesh;
  orb2: THREE.Mesh;
  rippleMesh: THREE.Mesh;
  progress: number;
  arrived: boolean;
  rippleAge: number;
  toAgent: AgentId;
  notifiedArrival: boolean;
}

export type CameraPreset = 'overview' | 'desks' | 'meeting' | 'bookshelf' | 'cat' | 'pantry';

export interface LiveOffice3DCallbacks {
  onSelectAgent: (id: AgentId) => void;
  onHoverAgent: (id: AgentId | null) => void;
  onSelectProp: (prop: InteractivePropId) => void;
  onHoverProp: (prop: InteractivePropId | null) => void;
  onProjections: (projections: ScreenProjection[]) => void;
  onCameraAngle: (deg: number) => void;
  onWebGLFallback: (reason: string) => void;
}

const TOUR_BEACON_SPOTS: Record<CameraPreset, [number, number]> = {
  overview: [0, 0],
  desks: [-2.7, 0],
  meeting: [4.3, -1.5],
  bookshelf: [-6.4, -0.1],
  cat: [2.45, 2.55],
  pantry: [6.4, -4.1],
};

function eventColorHex(ev: OfficeEvent): number {
  if (ev.type === 'revision_request' || ev.type === 'qa_fail' || ev.type === 'error') return 0xef4444;
  if (ev.type === 'audit_pass' || ev.type === 'qa_pass') return 0x10b981;
  if (ev.type === 'task_dispatch') return 0x06b6d4;
  if (ev.type === 'audit_feedback') return 0xf59e0b;
  return 0x3b82f6;
}

export class LiveOffice3D {
  private canvas: HTMLCanvasElement;
  private callbacks: LiveOffice3DCallbacks;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer | null = null;
  private controls: OrbitControls | null = null;
  private resizeObserver: ResizeObserver | null = null;

  private clock = new THREE.Clock();
  private rafId = 0;
  private disposed = false;

  private hemiLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private ceilingLights: THREE.PointLight[] = [];

  private decor!: OfficeDecorRefs;
  private shadowTex!: THREE.Texture;
  private agents = new Map<AgentId, CharacterRig3D>();
  private flights: HandoffFlight3D[] = [];
  private persistentArc: THREE.Mesh | null = null;

  private raycaster = new THREE.Raycaster();
  private raycastTargets: THREE.Object3D[] = [];
  private pointer = new THREE.Vector2();
  private pointerDownPos = { x: 0, y: 0 };
  private hoveredAgentId: AgentId | null = null;
  private hoveredPropId: InteractivePropId | null = null;
  private lastReportedDeg = -999;

  private camGoalPos: THREE.Vector3 | null = null;
  private camGoalTarget: THREE.Vector3 | null = null;
  private headScratchVec = new THREE.Vector3();
  private camDirScratch = new THREE.Vector3();

  private catHopAge = -1;
  private coffeeBoostAge = 0;

  constructor(canvas: HTMLCanvasElement, callbacks: LiveOffice3DCallbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xf6efe4);

    const w = Math.max(320, canvas.clientWidth || 960);
    const h = Math.max(340, canvas.clientHeight || 600);
    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 140);
    this.camera.position.set(11.8, 9.8, 13.6);

    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch (err) {
      this.callbacks.onWebGLFallback(err instanceof Error ? err.message : 'WebGL tidak tersedia');
      return;
    }

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.minAzimuthAngle = -Infinity;
    this.controls.maxAzimuthAngle = Infinity;
    this.controls.minPolarAngle = 0.22;
    this.controls.maxPolarAngle = Math.PI / 2.15;
    this.controls.minDistance = 6.5;
    this.controls.maxDistance = 28;
    this.controls.target.set(0.5, 0.65, 0.2);

    this.setupLights();
    this.shadowTex = createSoftShadowTexture();
    this.decor = buildOfficeDecor3D(this.scene, this.shadowTex);
    this.buildAgents();

    if (typeof ResizeObserver !== 'undefined' && canvas.parentElement) {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(canvas.parentElement);
    }

    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('pointerleave', this.handlePointerLeave);
    window.addEventListener('resize', this.handleResize);

    this.animate();
  }

  private setupLights(): void {
    this.hemiLight = new THREE.HemisphereLight(0xfffdf7, 0xe2c39f, 0.92);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff7e6, 1.25);
    this.sunLight.position.set(11, 17, 11);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 45;
    this.sunLight.shadow.camera.left = -13;
    this.sunLight.shadow.camera.right = 13;
    this.sunLight.shadow.camera.top = 13;
    this.sunLight.shadow.camera.bottom = -13;
    this.scene.add(this.sunLight);

    for (const [x, y, z] of [
      [-2.8, 3.7, 0],
      [4.2, 3.7, -1.6],
      [4.5, 3.7, 2.8],
    ]) {
      const pLight = new THREE.PointLight(0xfffbeb, 0.45, 14);
      pLight.position.set(x, y, z);
      this.scene.add(pLight);
      this.ceilingLights.push(pLight);
    }
  }

  private buildAgents(): void {
    this.raycastTargets.length = 0;
    this.raycastTargets.push(...this.decor.interactiveTargets);
    for (const id of ['mandor', 'developer', 'auditor', 'qa'] as AgentId[]) {
      const rig = buildStylizedCharacter3D(id, this.shadowTex);
      this.scene.add(rig.root);
      this.agents.set(id, rig);
      this.raycastTargets.push(rig.root);
    }
  }

  public setTheme(theme: ThemeMode): void {
    if (!this.renderer) return;
    if (theme === 'evening') {
      this.scene.background = new THREE.Color(0x131b2e);
      this.hemiLight.intensity = 0.52;
      this.sunLight.intensity = 0.42;
      this.sunLight.color.setHex(0x93c5fd);
      this.ceilingLights.forEach((l) => (l.intensity = 0.85));
      this.decor.deskLampLights.forEach((l) => (l.intensity = 1.65));
      this.decor.deskLampBulbs.forEach((m) => (m.emissiveIntensity = 1.8));
      this.decor.streetLampLight.intensity = 2.4;
      this.decor.streetBulbMat.emissiveIntensity = 2.0;
      this.decor.wallMats.forEach((m) => m.color.setHex(0x283652));
      this.decor.ambientMotes.forEach((m) => m.mat.color.setHex(0xfde047));
    } else {
      this.scene.background = new THREE.Color(0xf6efe4);
      this.hemiLight.intensity = 0.92;
      this.sunLight.intensity = 1.25;
      this.sunLight.color.setHex(0xfff7e6);
      this.ceilingLights.forEach((l) => (l.intensity = 0.45));
      this.decor.deskLampLights.forEach((l) => (l.intensity = 0));
      this.decor.deskLampBulbs.forEach((m) => (m.emissiveIntensity = 0.2));
      this.decor.streetLampLight.intensity = 0;
      this.decor.streetBulbMat.emissiveIntensity = 0.25;
      this.decor.wallMats.forEach((m) => m.color.setHex(0xfffbeb));
      this.decor.ambientMotes.forEach((m) => m.mat.color.setHex(0xfef9c3));
    }
  }

  public setCameraPreset(preset: CameraPreset): void {
    if (!this.controls) return;
    if (preset === 'overview') {
      this.camGoalPos = new THREE.Vector3(11.8, 9.8, 13.6);
      this.camGoalTarget = new THREE.Vector3(0.5, 0.65, 0.2);
    } else if (preset === 'desks') {
      this.camGoalPos = new THREE.Vector3(-2.6, 6.4, 8.6);
      this.camGoalTarget = new THREE.Vector3(-2.7, 0.9, 0.0);
    } else if (preset === 'meeting') {
      this.camGoalPos = new THREE.Vector3(9.4, 6.0, 4.4);
      this.camGoalTarget = new THREE.Vector3(4.3, 1.1, -1.8);
    } else if (preset === 'bookshelf') {
      this.camGoalPos = new THREE.Vector3(-1.4, 4.4, 3.8);
      this.camGoalTarget = new THREE.Vector3(-6.4, 1.2, -0.1);
    } else if (preset === 'cat') {
      this.camGoalPos = new THREE.Vector3(5.6, 3.3, 6.4);
      this.camGoalTarget = new THREE.Vector3(2.8, 0.45, 2.55);
    } else if (preset === 'pantry') {
      this.camGoalPos = new THREE.Vector3(9.2, 4.2, -0.5);
      this.camGoalTarget = new THREE.Vector3(6.4, 0.85, -4.1);
    }
  }

  public setTourHighlight(preset: CameraPreset | null): void {
    if (!this.decor) return;
    if (!preset || preset === 'overview') {
      this.decor.tourBeacon.visible = false;
      return;
    }
    const [bx, bz] = TOUR_BEACON_SPOTS[preset];
    this.decor.tourBeacon.position.set(bx, 0.035, bz);
    this.decor.tourBeacon.visible = true;
  }

  public triggerCatHop(): void {
    this.catHopAge = 0;
  }

  public triggerCoffeeBoost(): void {
    this.coffeeBoostAge = 4.0;
  }

  public rotateByDegrees(deg: number): void {
    if (!this.controls) return;
    this.camGoalPos = null;
    this.camGoalTarget = null;
    const offset = this.camera.position.clone().sub(this.controls.target);
    const rad = (deg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const nx = offset.x * cos - offset.z * sin;
    const nz = offset.x * sin + offset.z * cos;
    offset.x = nx;
    offset.z = nz;
    this.camera.position.copy(this.controls.target).add(offset);
    this.controls.update();
  }

  public zoomIn(): void {
    if (!this.controls) return;
    const dir = this.camera.position.clone().sub(this.controls.target);
    const nextLen = Math.max(6.5, dir.length() * 0.84);
    dir.setLength(nextLen);
    this.camera.position.copy(this.controls.target).add(dir);
    this.controls.update();
  }

  public zoomOut(): void {
    if (!this.controls) return;
    const dir = this.camera.position.clone().sub(this.controls.target);
    const nextLen = Math.min(28, dir.length() * 1.18);
    dir.setLength(nextLen);
    this.camera.position.copy(this.controls.target).add(dir);
    this.controls.update();
  }

  public resetCamera(): void {
    this.setCameraPreset('overview');
  }

  public updateAgents(agentsState: AgentState[]): void {
    for (const ag of agentsState) {
      const rig = this.agents.get(ag.id);
      if (!rig) continue;
      rig.status = ag.status;
      const spots = CHARACTER_SPOTS[ag.id];

      if (ag.status === 'meeting') {
        rig.targetPos.copy(rig.meetingPos);
        rig.lookAtPos.set(4.3, 0.8, -1.5);
      } else if (ag.status === 'idle' && ag.sentCount === 0 && ag.receivedCount === 0) {
        rig.targetPos.copy(rig.loungePos);
        rig.lookAtPos.set(4.5, 0.5, 2.45);
      } else {
        rig.targetPos.copy(rig.deskPos);
        rig.lookAtPos.set(spots.lookDesk[0], 0.8, spots.lookDesk[1]);
      }
    }
  }

  public triggerHandoff(ev: OfficeEvent): void {
    if (!this.renderer) return;
    const fromRig = this.agents.get(ev.from);
    const toRig = this.agents.get(ev.to);
    if (!fromRig || !toRig) return;

    const start = fromRig.root.position.clone().add(new THREE.Vector3(0, 1.72, 0));
    const end = toRig.root.position.clone().add(new THREE.Vector3(0, 1.72, 0));
    const mid = start.clone().lerp(end, 0.5);
    mid.y += Math.max(2.1, start.distanceTo(end) * 0.36);

    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    const color = eventColorHex(ev);

    if (this.persistentArc) {
      this.scene.remove(this.persistentArc);
      this.persistentArc.geometry.dispose();
      (this.persistentArc.material as THREE.Material).dispose();
    }
    this.persistentArc = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 32, 0.025, 8, false),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.28 })
    );
    this.scene.add(this.persistentArc);

    const tubeMesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 36, 0.055, 10, false),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 })
    );
    this.scene.add(tubeMesh);

    const packetGroup = new THREE.Group();
    const envelope = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.28, 0.08),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: color,
        emissiveIntensity: 0.45,
        roughness: 0.25,
      })
    );
    const badgeStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.08, 0.095),
      new THREE.MeshBasicMaterial({ color })
    );
    badgeStrip.position.y = 0.06;
    packetGroup.add(envelope, badgeStrip);
    packetGroup.position.copy(start);
    this.scene.add(packetGroup);

    const orbMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8 });
    const orb1 = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), orbMat);
    const orb2 = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), orbMat);
    this.scene.add(orb1, orb2);

    const rippleMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.64, 28),
      new THREE.MeshBasicMaterial({
        color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
      })
    );
    rippleMesh.rotation.x = -Math.PI / 2;
    rippleMesh.position.set(toRig.root.position.x, 0.04, toRig.root.position.z);
    this.scene.add(rippleMesh);

    this.flights.push({
      curve,
      tubeMesh,
      packetGroup,
      orb1,
      orb2,
      rippleMesh,
      progress: 0,
      arrived: false,
      rippleAge: 0,
      toAgent: ev.to,
      notifiedArrival: false,
    });
  }

  private pickObject(
    clientX: number,
    clientY: number
  ): { agentId: AgentId | null; propId: InteractivePropId | null } {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.raycastTargets, true);
    if (hits.length === 0) return { agentId: null, propId: null };

    let obj: THREE.Object3D | null = hits[0].object;
    while (obj) {
      if (obj.userData.agentId) {
        return { agentId: obj.userData.agentId as AgentId, propId: null };
      }
      if (obj.userData.interactiveProp) {
        return { agentId: null, propId: obj.userData.interactiveProp as InteractivePropId };
      }
      obj = obj.parent;
    }
    return { agentId: null, propId: null };
  }

  private handlePointerDown = (e: PointerEvent): void => {
    this.camGoalPos = null;
    this.camGoalTarget = null;
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private handlePointerMove = (e: PointerEvent): void => {
    const { agentId, propId } = this.pickObject(e.clientX, e.clientY);
    this.canvas.style.cursor = agentId || propId ? 'pointer' : 'grab';

    if (agentId !== this.hoveredAgentId) {
      this.hoveredAgentId = agentId;
      this.callbacks.onHoverAgent(agentId);
    }
    if (propId !== this.hoveredPropId) {
      this.hoveredPropId = propId;
      this.callbacks.onHoverProp(propId);
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y) > 6) return;
    const { agentId, propId } = this.pickObject(e.clientX, e.clientY);
    if (agentId) {
      this.callbacks.onSelectAgent(agentId);
    } else if (propId) {
      this.callbacks.onSelectProp(propId);
    }
  };

  private handlePointerLeave = (): void => {
    if (this.hoveredAgentId !== null) {
      this.hoveredAgentId = null;
      this.callbacks.onHoverAgent(null);
    }
    if (this.hoveredPropId !== null) {
      this.hoveredPropId = null;
      this.callbacks.onHoverProp(null);
    }
  };

  private handleResize = (): void => {
    if (!this.renderer || this.disposed) return;
    const parent = this.canvas.parentElement;
    const w = Math.max(320, parent ? parent.clientWidth : this.canvas.clientWidth);
    const h = Math.max(340, parent ? parent.clientHeight : this.canvas.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  };

  private updateDynamicWallCutaway(): void {
    this.camDirScratch.set(this.camera.position.x, 0, this.camera.position.z).normalize();
    for (const wall of this.decor.walls) {
      const dot = wall.inwardNormal.dot(this.camDirScratch);
      wall.group.visible = dot > -0.18;
    }
  }

  private animate = (): void => {
    if (this.disposed || !this.renderer) return;
    this.rafId = requestAnimationFrame(this.animate);

    const delta = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    if (this.camGoalPos && this.camGoalTarget && this.controls) {
      this.camera.position.lerp(this.camGoalPos, Math.min(1, delta * 6.5));
      this.controls.target.lerp(this.camGoalTarget, Math.min(1, delta * 6.5));
      if (this.camera.position.distanceTo(this.camGoalPos) < 0.06) {
        this.camGoalPos = null;
        this.camGoalTarget = null;
      }
    }

    // Smooth vertex-wave cloth on Bendera Merah Putih
    const flagAttr = this.decor.flagMesh.geometry.attributes.position;
    const base = this.decor.flagBasePos;
    for (let i = 0; i < flagAttr.count; i += 1) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      const factor = (bx + 0.725) / 1.45; // anchored near flagpole on left
      const waveZ = Math.sin(bx * 3.8 - elapsed * 4.5 + by * 1.4) * 0.12 * Math.max(0, factor);
      flagAttr.setZ(i, waveZ);
    }
    flagAttr.needsUpdate = true;

    // Real-time local analog clock hands
    const now = new Date();
    const sec = now.getSeconds() + now.getMilliseconds() / 1000;
    const min = now.getMinutes() + sec / 60;
    const hr = (now.getHours() % 12) + min / 60;
    this.decor.clockSecondPivot.rotation.z = -(sec / 60) * Math.PI * 2;
    this.decor.clockMinutePivot.rotation.z = -(min / 60) * Math.PI * 2;
    this.decor.clockHourPivot.rotation.z = -(hr / 12) * Math.PI * 2;

    // Rising Coffee Steam Wisps
    if (this.coffeeBoostAge > 0) {
      this.coffeeBoostAge = Math.max(0, this.coffeeBoostAge - delta);
    }
    const boostMult = this.coffeeBoostAge > 0 ? 1.85 : 1.0;
    for (const w of this.decor.steamWisps) {
      const cycle = ((elapsed * 0.55 * boostMult + w.phase) % 1 + 1) % 1;
      w.mesh.position.set(
        w.basePos.x + Math.sin(elapsed * 2.5 + w.phase) * 0.04,
        w.basePos.y + cycle * 0.42 * boostMult,
        w.basePos.z + Math.cos(elapsed * 2.2 + w.phase) * 0.04
      );
      w.mesh.scale.setScalar(0.65 + cycle * 0.65);
      w.mat.opacity = Math.sin(cycle * Math.PI) * (this.coffeeBoostAge > 0 ? 0.58 : 0.28);
    }

    // Ambient Floating Motes
    for (const m of this.decor.ambientMotes) {
      m.mesh.position.set(
        m.basePos.x + Math.sin(elapsed * 0.45 + m.phase) * 0.32,
        m.basePos.y + Math.sin(elapsed * 0.7 + m.phase * 1.3) * 0.18,
        m.basePos.z + Math.cos(elapsed * 0.4 + m.phase) * 0.32
      );
      m.mat.opacity = 0.16 + Math.sin(elapsed * 1.6 + m.phase) * 0.12;
    }

    // Cute Office Cat gentle breathing, hop & floating hearts
    this.decor.catHead.rotation.y = Math.sin(elapsed * 1.1) * 0.18;
    this.decor.catHead.rotation.z = Math.sin(elapsed * 0.8) * 0.07;
    this.decor.catTailSegments.forEach((seg, idx) => {
      seg.rotation.y = Math.sin(elapsed * 2.6 - idx * 0.6) * 0.24;
    });

    if (this.catHopAge >= 0) {
      this.catHopAge += delta;
      const t = this.catHopAge / 1.1;
      if (t >= 1) {
        this.catHopAge = -1;
        this.decor.catGroup.position.y = 0;
        this.decor.catHearts.forEach((h) => {
          h.visible = false;
        });
      } else {
        this.decor.catGroup.position.y = t < 0.45 ? Math.sin((t / 0.45) * Math.PI) * 0.26 : 0;
        this.decor.catHearts.forEach((h, idx) => {
          h.visible = true;
          h.position.set((idx - 1) * 0.2, 0.65 + t * 0.85 + idx * 0.08, Math.sin(t * 6 + idx) * 0.06);
          (h.material as THREE.MeshBasicMaterial).opacity = Math.sin(t * Math.PI) * 0.92;
        });
      }
    }

    // Tour Spotlight Beacon pulse
    if (this.decor.tourBeacon.visible) {
      const s = 1 + Math.sin(elapsed * 3.8) * 0.1;
      this.decor.tourBeacon.scale.set(s, s, 1);
      this.decor.tourBeaconMat.opacity = 0.58 + Math.sin(elapsed * 3.8) * 0.25;
    }

    // Update 4 stylized characters
    this.agents.forEach((rig) => {
      const dist = rig.root.position.distanceTo(rig.targetPos);
      const isWalking = dist > 0.06;

      if (isWalking) {
        rig.root.position.lerp(rig.targetPos, Math.min(1, delta * 3.6));
        const walkDir = rig.targetPos.clone().sub(rig.root.position);
        if (walkDir.lengthSq() > 0.001) {
          rig.root.rotation.y = Math.atan2(-walkDir.x, -walkDir.z);
        }
      } else {
        const lookVec = rig.lookAtPos.clone().sub(rig.root.position);
        rig.root.rotation.y = Math.atan2(-lookVec.x, -lookVec.z);
      }

      animateCharacter3D(rig, delta, elapsed, isWalking);
    });

    // Update flying live feedback packets
    for (let i = this.flights.length - 1; i >= 0; i -= 1) {
      const f = this.flights[i];
      if (!f.arrived) {
        f.progress += Math.min(delta, 0.033) * 0.66;
        if (f.progress >= 1) {
          f.progress = 1;
          f.arrived = true;
          f.packetGroup.visible = false;
          f.orb1.visible = false;
          f.orb2.visible = false;
          if (!f.notifiedArrival) {
            f.notifiedArrival = true;
            const destRig = this.agents.get(f.toAgent);
            if (destRig) destRig.reactionAge = 0;
          }
        } else {
          const pos = f.curve.getPoint(f.progress);
          f.packetGroup.position.copy(pos);
          f.packetGroup.rotation.y += delta * 4.2;
          f.packetGroup.rotation.z = Math.sin(f.progress * Math.PI) * 0.22;

          f.orb1.position.copy(f.curve.getPoint(Math.max(0, f.progress - 0.07)));
          f.orb2.position.copy(f.curve.getPoint(Math.max(0, f.progress - 0.14)));
        }
      } else {
        f.rippleAge += delta;
        const rScale = 1 + f.rippleAge * 3.0;
        f.rippleMesh.scale.set(rScale, rScale, 1);
        (f.rippleMesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.9 - f.rippleAge * 0.65);
        (f.tubeMesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.85 - f.rippleAge * 0.45);

        if (f.rippleAge > 1.8) {
          this.scene.remove(f.tubeMesh, f.packetGroup, f.orb1, f.orb2, f.rippleMesh);
          f.packetGroup.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
              obj.geometry.dispose();
              if (Array.isArray(obj.material)) {
                obj.material.forEach((m) => m.dispose());
              } else {
                obj.material.dispose();
              }
            }
          });
          f.tubeMesh.geometry.dispose();
          (f.tubeMesh.material as THREE.Material).dispose();
          f.orb1.geometry.dispose();
          f.orb2.geometry.dispose();
          (f.orb1.material as THREE.Material).dispose();
          f.rippleMesh.geometry.dispose();
          (f.rippleMesh.material as THREE.Material).dispose();
          this.flights.splice(i, 1);
        }
      }
    }

    this.controls?.update();
    this.updateDynamicWallCutaway();

    if (this.controls) {
      const dx = this.camera.position.x - this.controls.target.x;
      const dz = this.camera.position.z - this.controls.target.z;
      const deg = Math.round(((Math.atan2(dx, dz) * 180) / Math.PI + 360) % 360);
      if (Math.abs(deg - this.lastReportedDeg) >= 2) {
        this.lastReportedDeg = deg;
        this.callbacks.onCameraAngle(deg);
      }
    }

    this.renderer.render(this.scene, this.camera);

    // Project 3D head coords + resolve collisions so badges never overlap
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (w > 0 && h > 0) {
      const rawBoxes: BadgeBox[] = [];
      this.agents.forEach((rig) => {
        this.headScratchVec.copy(rig.root.position);
        this.headScratchVec.y += 2.02;
        this.headScratchVec.project(this.camera);
        rawBoxes.push({
          id: rig.id,
          x: (this.headScratchVec.x * 0.5 + 0.5) * w,
          y: (-this.headScratchVec.y * 0.5 + 0.5) * h,
          width: 124,
          height: 28,
          visible: this.headScratchVec.z < 1 && this.headScratchVec.z > -1,
        });
      });
      const solved = resolveBadgeCollisions(rawBoxes, w, h);
      this.callbacks.onProjections(
        solved.map((b) => ({
          id: b.id,
          x: b.x,
          y: b.y,
          visible: b.visible,
        }))
      );
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.resizeObserver?.disconnect();
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('pointerleave', this.handlePointerLeave);
    window.removeEventListener('resize', this.handleResize);

    this.controls?.dispose();
    this.shadowTex?.dispose();
    for (const tex of this.decor?.disposableTextures || []) {
      tex.dispose();
    }

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });

    this.renderer?.dispose();
    this.renderer = null;
  }
}
