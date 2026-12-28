import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Download, RotateCw, Shuffle } from 'lucide-react';
import type { MiniConfig, MiniFinish } from '../types/wetpaint';
import { downloadDataUrl } from '../lib/storage';

interface MiniatureStudioProps {
  mini: MiniConfig;
  onUpdateMini: (next: MiniConfig) => void;
}

const FINISH_PARAMS: Record<
  MiniFinish,
  { roughness: number; metalness: number; clearcoat: number; armorMetalBoost: number; label: string }
> = {
  matte: { roughness: 0.88, metalness: 0.04, clearcoat: 0.0, armorMetalBoost: 0.0, label: 'Matte Primer' },
  satin: { roughness: 0.48, metalness: 0.14, clearcoat: 0.15, armorMetalBoost: 0.25, label: 'Satin Acrylic' },
  wet: { roughness: 0.18, metalness: 0.12, clearcoat: 0.9, armorMetalBoost: 0.2, label: 'Wet Gloss' },
  metallic: { roughness: 0.28, metalness: 0.72, clearcoat: 0.35, armorMetalBoost: 0.25, label: 'Metallic Ink' },
  drybrush: { roughness: 0.72, metalness: 0.22, clearcoat: 0.0, armorMetalBoost: 0.3, label: 'Drybrush' },
};

const PAINT_SWATCHES = ['#1D4ED8', '#C83E2B', '#C28218', '#1F6E52', '#3B4A5E', '#1E242B', '#94A3B8', '#D9B59A'];

function disposeGroup(group: THREE.Group) {
  group.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry.dispose();
      if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
      else child.material.dispose();
    }
  });
  group.clear();
}

function buildMiniature(cfg: MiniConfig): THREE.Group {
  const root = new THREE.Group();
  const fp = FINISH_PARAMS[cfg.finish];

  const makeMat = (hex: string, opts?: { metal?: number; rough?: number; coat?: number }) =>
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hex),
      roughness: opts?.rough ?? fp.roughness,
      metalness: opts?.metal ?? fp.metalness,
      clearcoat: opts?.coat ?? fp.clearcoat,
      clearcoatRoughness: cfg.finish === 'wet' ? 0.08 : 0.25,
    });

  const skinMat = makeMat(cfg.skinColor, { rough: Math.max(0.32, fp.roughness * 0.92), metal: 0.02 });
  const armorMat = makeMat(cfg.armorColor, {
    metal: Math.min(0.95, fp.metalness + fp.armorMetalBoost),
    rough: Math.max(0.2, fp.roughness - 0.14),
  });
  const cloakMat = makeMat(cfg.cloakColor, { rough: Math.min(0.96, fp.roughness + 0.18), metal: 0.04 });
  const weaponMat = makeMat(cfg.weaponColor, { metal: 0.78, rough: 0.24, coat: 0.3 });
  const accentMat = makeMat(cfg.accentColor, { metal: 0.55, rough: 0.32, coat: fp.clearcoat });
  const baseMat = makeMat(cfg.baseColor, { rough: 0.85, metal: 0.06, coat: 0.0 });

  // 1. Base Plinth (bottom-center flush at y = 0)
  const plinthGroup = new THREE.Group();
  const baseH = 0.22;
  if (cfg.base === 'hex') {
    const geo = new THREE.CylinderGeometry(0.92, 1.0, baseH, 6);
    const m = new THREE.Mesh(geo, baseMat);
    m.position.y = baseH / 2;
    m.castShadow = true;
    m.receiveShadow = true;
    plinthGroup.add(m);
  } else if (cfg.base === 'palette') {
    const shape = new THREE.Shape();
    shape.absellipse(0, 0, 1.05, 0.82, 0, Math.PI * 2, false, 0);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: baseH - 0.05, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.04, bevelSegments: 2 });
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, makeMat('#c8a882', { rough: 0.55, metal: 0.05, coat: 0.2 }));
    m.position.y = 0.04;
    m.castShadow = true;
    m.receiveShadow = true;
    plinthGroup.add(m);
    // Pigment dabs on palette base
    ['#1D4ED8', '#C83E2B', '#1F6E52', '#C28218'].forEach((c, i) => {
      const a = -0.7 + i * 0.55;
      const dab = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 14, 10),
        makeMat(c, { rough: 0.16, coat: 0.9, metal: 0.04 })
      );
      dab.scale.set(1.2, 0.35, 1);
      dab.position.set(Math.cos(a) * 0.68, baseH + 0.01, Math.sin(a) * 0.5);
      plinthGroup.add(dab);
    });
  } else {
    // Round bevelled lip plinth (LatheGeometry)
    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.98, 0),
      new THREE.Vector2(0.94, baseH * 0.65),
      new THREE.Vector2(0.86, baseH),
      new THREE.Vector2(0, baseH),
    ];
    const geo = new THREE.LatheGeometry(pts, 36);
    const m = new THREE.Mesh(geo, baseMat);
    m.castShadow = true;
    m.receiveShadow = true;
    plinthGroup.add(m);
    // Rim accent ring
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.87, 0.025, 10, 36), accentMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = baseH - 0.015;
    plinthGroup.add(rim);
    if (cfg.base === 'cobble') {
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + 0.2;
        const r = 0.44 + (i % 2) * 0.18;
        const tile = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.2), makeMat('#7b838d', { rough: 0.9, metal: 0.02 }));
        tile.position.set(Math.cos(ang) * r, baseH + 0.02, Math.sin(ang) * r);
        tile.rotation.y = ang * 0.7;
        tile.receiveShadow = true;
        plinthGroup.add(tile);
      }
    }
  }
  root.add(plinthGroup);

  // Figure group seated directly on baseH
  const fig = new THREE.Group();
  fig.position.y = baseH;
  if (cfg.pose === 'heroic') fig.rotation.y = -0.22;
  else if (cfg.pose === 'guard') fig.rotation.y = 0.28;
  root.add(fig);

  // 2. Legs & Boots
  const stanceX = cfg.pose === 'guard' ? 0.2 : cfg.pose === 'heroic' ? 0.22 : 0.16;
  const bootMat = makeMat('#242830', { rough: 0.7, metal: 0.1 });
  [-1, 1].forEach((side) => {
    const leg = new THREE.Group();
    leg.position.set(side * stanceX, 0, cfg.pose === 'heroic' ? side * -0.07 : side * 0.03);
    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.38, 12), bootMat);
    boot.position.y = 0.19;
    boot.castShadow = true;
    leg.add(boot);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.28), bootMat);
    foot.position.set(0, 0.055, 0.06);
    foot.castShadow = true;
    leg.add(foot);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.42, 12), armorMat);
    thigh.position.y = 0.56;
    thigh.castShadow = true;
    leg.add(thigh);
    fig.add(leg);
  });

  // 3. Lower Tunic / Coat Skirt
  const skirtScale = cfg.archetype === 'scholar' || cfg.archetype === 'painter' ? 1.15 : 0.92;
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38 * skirtScale, 0.48, 18), cloakMat);
  skirt.position.y = 0.78;
  skirt.castShadow = true;
  fig.add(skirt);

  // Belt & Buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.305, 0.1, 20), bootMat);
  belt.position.y = 1.0;
  fig.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.08), accentMat);
  buckle.position.set(0, 1.0, 0.29);
  fig.add(buckle);

  // 4. Torso / Cuirass
  const chestW = cfg.archetype === 'warden' ? 1.18 : cfg.archetype === 'duelist' ? 0.92 : 1.0;
  const torsoPts = [
    new THREE.Vector2(0.24 * chestW, 0),
    new THREE.Vector2(0.32 * chestW, 0.38),
    new THREE.Vector2(0.34 * chestW, 0.6),
    new THREE.Vector2(0.21 * chestW, 0.74),
    new THREE.Vector2(0, 0.74),
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 20), armorMat);
  torso.position.y = 1.02;
  torso.scale.z = 0.74;
  torso.castShadow = true;
  fig.add(torso);

  // Chest sash / painterly diagonal strap
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 8, 24), accentMat);
  strap.position.set(0, 1.38, 0);
  strap.rotation.set(0.25, 0, 0.85);
  strap.scale.z = 0.78;
  fig.add(strap);

  // 5. Pauldrons / Shoulder Pads
  [-1, 1].forEach((side) => {
    const p = new THREE.Mesh(
      new THREE.SphereGeometry(cfg.archetype === 'warden' ? 0.21 : 0.15, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.65),
      cfg.archetype === 'warden' ? armorMat : cloakMat
    );
    p.position.set(side * 0.37 * chestW, 1.62, 0);
    p.rotation.z = side * -0.4;
    p.castShadow = true;
    fig.add(p);
  });

  // 6. Cloak / Cape (Extruded curve behind torso)
  if (cfg.hasCape) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.68, -0.22),
      new THREE.Vector3(0, 1.15, -0.4),
      new THREE.Vector3(0, 0.45, -0.58),
    ]);
    const capeShape = new THREE.Shape();
    capeShape.moveTo(-0.34, 0);
    capeShape.lineTo(0.34, 0);
    capeShape.lineTo(0.46, -1.24);
    capeShape.quadraticCurveTo(0, -1.36, -0.46, -1.24);
    capeShape.closePath();
    const capeGeo = new THREE.ExtrudeGeometry(capeShape, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.015 });
    const cape = new THREE.Mesh(capeGeo, cloakMat);
    cape.position.set(0, 1.66, -0.24);
    cape.rotation.x = 0.22;
    cape.castShadow = true;
    fig.add(cape);
    // Clasp
    const clasp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 12), accentMat);
    clasp.rotation.x = Math.PI / 2;
    clasp.position.set(0, 1.64, 0.23);
    fig.add(clasp);
    void curve;
  }

  // 7. Neck & Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.98, 0.02);
  headGroup.rotation.y = cfg.pose === 'heroic' ? 0.22 : cfg.pose === 'guard' ? -0.18 : 0;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.16, 12), skinMat);
  neck.position.y = -0.22;
  headGroup.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 20), skinMat);
  head.scale.set(0.92, 1.08, 0.96);
  head.castShadow = true;
  headGroup.add(head);

  // Subtle sculpted nose & brows
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.1, 8), skinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0, 0.24);
  headGroup.add(nose);

  // 8. Headgear
  if (cfg.headgear === 'beret') {
    const beret = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 14), cloakMat);
    beret.scale.set(1.16, 0.42, 1.08);
    beret.position.set(0.05, 0.22, -0.02);
    beret.rotation.z = -0.28;
    beret.castShadow = true;
    headGroup.add(beret);
    const nib = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.08, 8), accentMat);
    nib.position.set(0.09, 0.34, -0.02);
    headGroup.add(nib);
  } else if (cfg.headgear === 'hood') {
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.29, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.68), cloakMat);
    hood.position.set(0, 0.04, -0.04);
    hood.rotation.x = -0.3;
    hood.castShadow = true;
    headGroup.add(hood);
  } else if (cfg.headgear === 'brimhat') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.56, 0.04, 28), cloakMat);
    brim.position.y = 0.17;
    brim.rotation.x = -0.08;
    brim.castShadow = true;
    headGroup.add(brim);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.48, 20), cloakMat);
    cone.position.set(0, 0.4, -0.02);
    cone.rotation.x = -0.14;
    cone.castShadow = true;
    headGroup.add(cone);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 8, 24), accentMat);
    band.rotation.x = Math.PI / 2 - 0.08;
    band.position.y = 0.21;
    headGroup.add(band);
  } else if (cfg.headgear === 'helm') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.6), weaponMat);
    dome.position.y = 0.05;
    dome.castShadow = true;
    headGroup.add(dome);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.42), accentMat);
    crest.position.set(0, 0.3, -0.02);
    crest.castShadow = true;
    headGroup.add(crest);
  } else if (cfg.headgear === 'crown') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 10, 24), accentMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.2;
    headGroup.add(ring);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.14, 6), accentMat);
      spike.position.set(Math.cos(a) * 0.22, 0.28, Math.sin(a) * 0.22);
      headGroup.add(spike);
    }
  }
  fig.add(headGroup);

  // 9. Right Arm + Primary Weapon
  const rightArm = new THREE.Group();
  rightArm.position.set(-0.37 * chestW, 1.56, 0);
  if (cfg.pose === 'cast') rightArm.rotation.set(-1.1, 0, 0.2);
  else if (cfg.pose === 'heroic') rightArm.rotation.set(-0.65, 0.2, 0.35);
  else rightArm.rotation.set(-0.35, 0, 0.2);
  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.56, 12), armorMat);
  rUpper.position.y = -0.26;
  rUpper.castShadow = true;
  rightArm.add(rUpper);
  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), skinMat);
  rHand.position.set(0, -0.56, 0);
  rightArm.add(rHand);

  const wpn = new THREE.Group();
  wpn.position.set(0, -0.58, 0.06);
  wpn.rotation.x = Math.PI / 2 - 0.35;
  if (cfg.weapon === 'brushblade') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.032, 1.38, 10), makeMat('#6b4c35', { rough: 0.6 }));
    shaft.position.y = 0.42;
    shaft.castShadow = true;
    wpn.add(shaft);
    const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.038, 0.2, 12), weaponMat);
    ferrule.position.y = 1.12;
    wpn.add(ferrule);
    const bristles = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 14), makeMat(cfg.cloakColor, { rough: 0.22, coat: 0.85 }));
    bristles.position.y = 1.36;
    bristles.castShadow = true;
    wpn.add(bristles);
  } else if (cfg.weapon === 'sword') {
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.32, 8), bootMat);
    wpn.add(hilt);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.07), accentMat);
    guard.position.y = 0.16;
    wpn.add(guard);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.15, 0.025), weaponMat);
    blade.position.y = 0.75;
    blade.castShadow = true;
    wpn.add(blade);
  } else if (cfg.weapon === 'staff') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.75, 10), makeMat('#6b4c35', { rough: 0.7 }));
    pole.position.y = 0.56;
    pole.castShadow = true;
    wpn.add(pole);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), makeMat(cfg.accentColor, { rough: 0.12, coat: 0.95, metal: 0.25 }));
    orb.position.y = 1.5;
    wpn.add(orb);
  } else if (cfg.weapon === 'hammer') {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.25, 10), makeMat('#5c3c24', { rough: 0.7 }));
    handle.position.y = 0.38;
    wpn.add(handle);
    const headBlock = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.22), weaponMat);
    headBlock.position.y = 1.0;
    headBlock.castShadow = true;
    wpn.add(headBlock);
  } else if (cfg.weapon === 'halberd' || cfg.weapon === 'spear') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.032, 1.9, 10), makeMat('#5c3c24', { rough: 0.65 }));
    shaft.position.y = 0.6;
    shaft.castShadow = true;
    wpn.add(shaft);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.32, 6), weaponMat);
    tip.position.y = 1.66;
    wpn.add(tip);
    if (cfg.weapon === 'halberd') {
      const axe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.03), weaponMat);
      axe.position.set(0.14, 1.38, 0);
      wpn.add(axe);
    }
  }
  rightArm.add(wpn);
  fig.add(rightArm);

  // 10. Left Arm + Offhand
  const leftArm = new THREE.Group();
  leftArm.position.set(0.37 * chestW, 1.56, 0);
  if (cfg.pose === 'guard') leftArm.rotation.set(-0.75, -0.3, -0.2);
  else leftArm.rotation.set(-0.28, 0, -0.22);
  const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.56, 12), armorMat);
  lUpper.position.y = -0.26;
  lUpper.castShadow = true;
  leftArm.add(lUpper);
  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), skinMat);
  lHand.position.set(0, -0.56, 0);
  leftArm.add(lHand);

  if (cfg.offhand === 'palette') {
    const pal = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 24), makeMat('#c8a882', { rough: 0.5 }));
    pal.position.set(0.06, -0.54, 0.14);
    pal.rotation.set(0.55, 0, 0.3);
    pal.scale.z = 0.8;
    pal.castShadow = true;
    leftArm.add(pal);
    ['#1D4ED8', '#C83E2B', '#C28218'].forEach((hex, idx) => {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), makeMat(hex, { rough: 0.14, coat: 0.9 }));
      dot.position.set(0.02 + idx * 0.1 - 0.1, -0.5, 0.22);
      leftArm.add(dot);
    });
  } else if (cfg.offhand === 'shield') {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.64, 0.06), armorMat);
    sh.position.set(0.08, -0.45, 0.2);
    sh.rotation.y = 0.25;
    sh.castShadow = true;
    leftArm.add(sh);
    const boss = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 12), accentMat);
    boss.scale.z = 0.45;
    boss.position.set(0.1, -0.45, 0.24);
    leftArm.add(boss);
  } else if (cfg.offhand === 'lantern') {
    const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.26, 6), weaponMat);
    frame.position.set(0, -0.72, 0.1);
    leftArm.add(frame);
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 12, 10),
      new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: 1.4, roughness: 0.2 })
    );
    glow.position.set(0, -0.72, 0.1);
    leftArm.add(glow);
  } else if (cfg.offhand === 'tome') {
    const book = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.08), cloakMat);
    book.position.set(0.04, -0.52, 0.16);
    book.rotation.set(0.4, -0.2, 0);
    book.castShadow = true;
    leftArm.add(book);
  }

  fig.add(leftArm);

  return root;
}

export const MiniatureStudio: React.FC<MiniatureStudioProps> = ({ mini, onUpdateMini }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [dockOpen, setDockOpen] = useState(true);
  const [dockTab, setDockTab] = useState<'sculpt' | 'paint' | 'camera'>('sculpt');
  const [spin, setSpin] = useState(false);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const miniGroupRef = useRef<THREE.Group | null>(null);
  const spinRef = useRef(spin);
  const requestRenderRef = useRef<() => void>(() => {});
  const targetCamRef = useRef<THREE.Vector3 | null>(null);

  useEffect(() => {
    spinRef.current = spin;
    requestRenderRef.current();
  }, [spin]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#dfe4ea');
    scene.fog = new THREE.Fog('#dfe4ea', 8, 18);
    sceneRef.current = scene;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 520;
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.set(2.8, 2.3, 4.4);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Studio RoomEnvironment reflection map
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Warm/Cool 3-point studio rig
    const hemi = new THREE.HemisphereLight('#f5f8ff', '#a8a29e', 1.15);
    scene.add(hemi);

    const key = new THREE.DirectionalLight('#fff6e8', 2.2);
    key.position.set(4, 6, 4);
    key.castShadow = !isSoftwareGl;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -3;
    key.shadow.camera.right = 3;
    key.shadow.camera.top = 4;
    key.shadow.camera.bottom = -2;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;
    scene.add(key);

    const rim = new THREE.DirectionalLight('#bfdbfe', 1.0);
    rim.position.set(-4, 3.5, -4);
    scene.add(rim);

    // Subtle studio floor disk + radial contact shadow
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(7, 48),
      new THREE.MeshStandardMaterial({ color: '#d5dbe3', roughness: 0.92, metalness: 0.0 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.004;
    floor.receiveShadow = true;
    scene.add(floor);

    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sctx = shadowCanvas.getContext('2d');
    if (sctx) {
      const grad = sctx.createRadialGradient(64, 64, 8, 64, 64, 60);
      grad.addColorStop(0, 'rgba(17,20,24,0.42)');
      grad.addColorStop(0.55, 'rgba(17,20,24,0.14)');
      grad.addColorStop(1, 'rgba(17,20,24,0)');
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, 128, 128);
    }
    const contactTex = new THREE.CanvasTexture(shadowCanvas);
    const contactPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 2.6),
      new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false })
    );
    contactPlane.rotation.x = -Math.PI / 2;
    contactPlane.position.y = 0.001;
    scene.add(contactPlane);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.15, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 2.1;
    controls.maxDistance = 8.5;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.update();
    controlsRef.current = controls;

    const holder = new THREE.Group();
    scene.add(holder);
    miniGroupRef.current = holder;

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const st = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
        else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        let keepGoing = false;
        if (spinRef.current && miniGroupRef.current) {
          miniGroupRef.current.rotation.y += 0.014;
          keepGoing = true;
        }
        if (targetCamRef.current) {
          camera.position.lerp(targetCamRef.current, 0.14);
          if (camera.position.distanceTo(targetCamRef.current) < 0.02) {
            camera.position.copy(targetCamRef.current);
            targetCamRef.current = null;
          } else {
            keepGoing = true;
          }
        }
        controls.update();
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty || keepGoing) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };
    requestRenderRef.current = requestRender;

    controls.addEventListener('change', requestRender);
    controls.addEventListener('start', () => {
      targetCamRef.current = null;
    });

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 1;
      const h = container.clientHeight || 1;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    ro.observe(container);

    // Build initial figure
    const fig = buildMiniature(mini);
    holder.add(fig);
    if (!isSoftwareGl) renderer.compile(scene, camera);
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      disposeGroup(holder);
      contactTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, []);

  // Rebuild composite mesh whenever mini config updates
  useEffect(() => {
    const holder = miniGroupRef.current;
    if (!holder) return;
    disposeGroup(holder);
    holder.add(buildMiniature(mini));
    requestRenderRef.current();
  }, [mini]);

  const setCameraPreset = (pos: [number, number, number]) => {
    targetCamRef.current = new THREE.Vector3(...pos);
    requestRenderRef.current();
  };

  const handleSnapshot = () => {
    const r = rendererRef.current;
    const s = sceneRef.current;
    const c = cameraRef.current;
    if (!r || !s || !c) return;
    r.render(s, c);
    downloadDataUrl(
      `${mini.name.toLowerCase().replace(/\s+/g, '-')}-mini.png`,
      r.domElement.toDataURL('image/png')
    );
  };

  const randomizeMini = () => {
    const p = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
    onUpdateMini({
      ...mini,
      archetype: p(['duelist', 'painter', 'warden', 'scholar']),
      headgear: p(['none', 'hood', 'beret', 'helm', 'crown', 'brimhat']),
      weapon: p(['brushblade', 'sword', 'staff', 'halberd', 'hammer', 'spear']),
      offhand: p(['none', 'shield', 'palette', 'lantern', 'tome']),
      base: p(['round', 'cobble', 'hex', 'palette']),
      pose: p(['ready', 'guard', 'cast', 'heroic']),
      finish: p(['matte', 'satin', 'wet', 'metallic', 'drybrush']),
      cloakColor: p(PAINT_SWATCHES),
      accentColor: p(PAINT_SWATCHES),
      armorColor: p(['#3B4A5E', '#4B5563', '#64748B', '#27272A', '#57534E']),
    });
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#dfe4ea]">
      {/* Dedicated WebGL Mount */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Minimal Top-Left Label (zero backdrop-blur over WebGL) */}
      <div className="absolute top-5 left-5 z-10 flex items-center gap-3 pointer-events-auto">
        <div className="bg-white/95 border border-hairline rounded-md px-3.5 py-2 shadow-sm">
          <div className="font-display text-lg font-semibold text-ink leading-tight">
            {mini.name}
          </div>
          <div className="text-[11px] text-graphite">
            {FINISH_PARAMS[mini.finish].label} · Drag to orbit · Scroll to zoom
          </div>
        </div>
      </div>

      {/* Top-Right Actions */}
      <div className="absolute top-5 right-5 z-10 flex items-center gap-2 pointer-events-auto">
        <button
          onClick={randomizeMini}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white/95 border border-hairline rounded-md hover:bg-well shadow-sm whitespace-nowrap"
        >
          <Shuffle className="w-3.5 h-3.5" />
          Randomize
        </button>
        <button
          onClick={() => setSpin((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border rounded-md shadow-sm whitespace-nowrap ${
            spin ? 'bg-cobalt text-white border-cobalt' : 'bg-white/95 border-hairline hover:bg-well'
          }`}
        >
          <RotateCw className="w-3.5 h-3.5" />
          {spin ? 'Stop Spin' : 'Turntable'}
        </button>
        <button
          onClick={handleSnapshot}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-cobalt text-white rounded-md hover:bg-cobalt-deep shadow-sm whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          Export PNG
        </button>
      </div>

      {/* Unified Collapsible Bottom Control Dock (Zero Side-Panel Occlusion) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 w-[min(920px,95vw)] flex flex-col items-center">
        <button
          onClick={() => setDockOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium bg-white/95 border border-b-0 border-hairline rounded-t-md text-graphite hover:text-ink"
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          {dockOpen ? 'Hide Controls' : 'Show Controls'}
        </button>

        {dockOpen && (
          <div className="w-full bg-white/95 border border-hairline rounded-lg shadow-sm p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2">
              <div className="flex items-center gap-1 p-0.5 bg-well rounded-md">
                {(
                  [
                    ['sculpt', 'Sculpt & Gear'],
                    ['paint', 'Paint & Finish'],
                    ['camera', 'Camera Views'],
                  ] as const
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    onClick={() => setDockTab(k)}
                    className={`px-3 py-1 text-xs font-medium rounded whitespace-nowrap ${
                      dockTab === k ? 'bg-white text-ink shadow-sm' : 'text-graphite hover:text-ink'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <input
                value={mini.name}
                onChange={(e) => onUpdateMini({ ...mini, name: e.target.value })}
                aria-label="Miniature name"
                className="px-2.5 py-1 text-xs bg-canvas border border-hairline rounded-md w-44"
              />
            </div>

            {dockTab === 'sculpt' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5 text-xs">
                <label className="space-y-1">
                  <span className="text-[11px] text-graphite block">Archetype</span>
                  <select
                    value={mini.archetype}
                    onChange={(e) => onUpdateMini({ ...mini, archetype: e.target.value as MiniConfig['archetype'] })}
                    className="w-full px-2 py-1.5 bg-canvas border border-hairline rounded"
                  >
                    <option value="painter">Painter</option>
                    <option value="duelist">Duelist</option>
                    <option value="warden">Warden</option>
                    <option value="scholar">Scholar</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-graphite block">Headgear</span>
                  <select
                    value={mini.headgear}
                    onChange={(e) => onUpdateMini({ ...mini, headgear: e.target.value as MiniConfig['headgear'] })}
                    className="w-full px-2 py-1.5 bg-canvas border border-hairline rounded"
                  >
                    <option value="none">Bare</option>
                    <option value="beret">Beret</option>
                    <option value="hood">Hood</option>
                    <option value="brimhat">Wide Brim</option>
                    <option value="helm">Plumed Helm</option>
                    <option value="crown">Crown</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-graphite block">Weapon</span>
                  <select
                    value={mini.weapon}
                    onChange={(e) => onUpdateMini({ ...mini, weapon: e.target.value as MiniConfig['weapon'] })}
                    className="w-full px-2 py-1.5 bg-canvas border border-hairline rounded"
                  >
                    <option value="brushblade">Brushblade</option>
                    <option value="sword">Sword</option>
                    <option value="staff">Staff</option>
                    <option value="halberd">Halberd</option>
                    <option value="hammer">Hammer</option>
                    <option value="spear">Spear</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-graphite block">Offhand</span>
                  <select
                    value={mini.offhand}
                    onChange={(e) => onUpdateMini({ ...mini, offhand: e.target.value as MiniConfig['offhand'] })}
                    className="w-full px-2 py-1.5 bg-canvas border border-hairline rounded"
                  >
                    <option value="palette">Palette</option>
                    <option value="shield">Shield</option>
                    <option value="lantern">Lantern</option>
                    <option value="tome">Tome</option>
                    <option value="none">None</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-graphite block">Pose</span>
                  <select
                    value={mini.pose}
                    onChange={(e) => onUpdateMini({ ...mini, pose: e.target.value as MiniConfig['pose'] })}
                    className="w-full px-2 py-1.5 bg-canvas border border-hairline rounded"
                  >
                    <option value="ready">Ready</option>
                    <option value="heroic">Heroic</option>
                    <option value="guard">Guard</option>
                    <option value="cast">Cast</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-graphite block">Plinth Base</span>
                  <select
                    value={mini.base}
                    onChange={(e) => onUpdateMini({ ...mini, base: e.target.value as MiniConfig['base'] })}
                    className="w-full px-2 py-1.5 bg-canvas border border-hairline rounded"
                  >
                    <option value="round">Round Lip</option>
                    <option value="cobble">Cobble</option>
                    <option value="hex">Hex Base</option>
                    <option value="palette">Palette Base</option>
                  </select>
                </label>
                <div className="flex flex-col justify-end">
                  <button
                    onClick={() => onUpdateMini({ ...mini, hasCape: !mini.hasCape })}
                    className={`w-full px-2 py-1.5 border rounded font-medium ${
                      mini.hasCape
                        ? 'bg-cobalt-soft border-cobalt/40 text-cobalt-deep'
                        : 'bg-canvas border-hairline text-graphite'
                    }`}
                  >
                    {mini.hasCape ? 'Cape: On' : 'Cape: Off'}
                  </button>
                </div>
              </div>
            )}

            {dockTab === 'paint' && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-graphite mr-1">Finish:</span>
                  {(Object.keys(FINISH_PARAMS) as MiniFinish[]).map((f) => (
                    <button
                      key={f}
                      onClick={() => onUpdateMini({ ...mini, finish: f })}
                      className={`px-2.5 py-1 text-xs rounded border whitespace-nowrap ${
                        mini.finish === f
                          ? 'bg-cobalt text-white border-cobalt'
                          : 'bg-canvas border-hairline text-ink hover:bg-well'
                      }`}
                    >
                      {FINISH_PARAMS[f].label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
                  {(
                    [
                      ['cloakColor', 'Cloak'],
                      ['armorColor', 'Armor'],
                      ['accentColor', 'Accent'],
                      ['skinColor', 'Skin'],
                      ['weaponColor', 'Metal'],
                      ['baseColor', 'Base'],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="inline-flex items-center gap-1.5">
                      <input
                        type="color"
                        value={mini[key]}
                        onChange={(e) => onUpdateMini({ ...mini, [key]: e.target.value })}
                        className="w-6 h-6 p-0 border border-hairline rounded cursor-pointer bg-transparent"
                      />
                      <span className="text-graphite">{label}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {dockTab === 'camera' && (
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { label: 'Front', pos: [0, 1.7, 4.9] as [number, number, number] },
                  { label: '3/4 Hero', pos: [2.8, 2.3, 4.4] as [number, number, number] },
                  { label: 'Back', pos: [-0.6, 1.9, -4.8] as [number, number, number] },
                  { label: 'Top Down', pos: [0, 5.8, 1.5] as [number, number, number] },
                  { label: 'Base Close-up', pos: [1.8, 0.9, 2.4] as [number, number, number] },
                ].map((v) => (
                  <button
                    key={v.label}
                    onClick={() => setCameraPreset(v.pos)}
                    className="px-3 py-1.5 text-xs font-medium bg-canvas border border-hairline rounded hover:border-cobalt/50 whitespace-nowrap"
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
