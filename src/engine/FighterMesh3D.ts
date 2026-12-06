import * as THREE from 'three';
import { FighterDefinition, WeaponType } from '../types/game';

export type AnimState =
  | 'idle'
  | 'walk'
  | 'punch1'
  | 'punch2'
  | 'kick'
  | 'sweep'
  | 'specialHit'
  | 'paralysis'
  | 'shield'
  | 'dash'
  | 'jump'
  | 'power'
  | 'hit'
  | 'ko'
  | 'victory';

export class FighterMesh3D {
  public readonly root: THREE.Group;
  private readonly bodyPivot: THREE.Group;
  private readonly torso: THREE.Group;
  private readonly head: THREE.Group;
  private readonly leftArm: THREE.Group;
  private readonly rightArm: THREE.Group;
  private readonly extraLeftArm?: THREE.Group;
  private readonly extraRightArm?: THREE.Group;
  private readonly leftLeg: THREE.Group;
  private readonly rightLeg: THREE.Group;
  private readonly wingsGroup?: THREE.Group;
  private readonly leftWing?: THREE.Mesh;
  private readonly rightWing?: THREE.Mesh;
  private readonly cape?: THREE.Mesh;
  private readonly shieldDome: THREE.Mesh;
  private readonly paralysisCage: THREE.Group;
  private readonly burnAura: THREE.Group;
  private readonly auraRing: THREE.Mesh;
  private readonly hitMaterials: THREE.MeshStandardMaterial[] = [];
  private readonly baseEmissives: THREE.Color[] = [];

  public readonly def: FighterDefinition;
  private flashTimer = 0;

  constructor(def: FighterDefinition, isPlayer: boolean) {
    this.def = def;
    const app = def.appearance;
    this.root = new THREE.Group();
    this.bodyPivot = new THREE.Group();
    this.root.add(this.bodyPivot);

    const primaryMat = this.makeMat(app.primaryColor, app.isMechanical ? 0.25 : 0.55, app.isMechanical ? 0.7 : 0.2);
    const secondaryMat = this.makeMat(app.secondaryColor, 0.5, 0.25);
    const accentMat = this.makeMat(app.accentColor, 0.3, 0.55, app.accentColor, 0.35);
    const skinMat = this.makeMat(app.skinTone, 0.65, 0.08);
    const darkMat = this.makeMat('#0f172a', 0.6, 0.2);

    const hScale = app.heightScale;
    const bScale = app.buildScale;

    // Ground aura ring
    const ringGeo = new THREE.RingGeometry(0.55, 0.72, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: isPlayer ? '#38bdf8' : '#ef4444',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
    });
    this.auraRing = new THREE.Mesh(ringGeo, ringMat);
    this.auraRing.rotation.x = -Math.PI / 2;
    this.auraRing.position.y = 0.03;
    this.root.add(this.auraRing);

    // Shadow disc beneath fighter
    const shadowMat = new THREE.MeshBasicMaterial({
      color: '#000000',
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.65 * bScale, 20), shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    this.root.add(shadow);

    // Pelvis / Hips
    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.56 * bScale, 0.24, 0.34 * bScale), secondaryMat);
    pelvis.position.y = 0.94 * hScale;
    pelvis.castShadow = true;
    this.bodyPivot.add(pelvis);

    // Belt accent
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.6 * bScale, 0.1, 0.38 * bScale), accentMat);
    belt.position.y = 1.04 * hScale;
    this.bodyPivot.add(belt);

    // Torso group
    this.torso = new THREE.Group();
    this.torso.position.y = 1.06 * hScale;
    this.bodyPivot.add(this.torso);

    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.66 * bScale, 0.62 * hScale, 0.38 * bScale), primaryMat);
    chest.position.y = 0.32 * hScale;
    chest.castShadow = true;
    this.torso.add(chest);

    // Chest faction crest / emblem
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.11 * bScale, 0), accentMat);
    crest.position.set(0, 0.36 * hScale, 0.21 * bScale);
    this.torso.add(crest);

    // Shoulder pads
    const shoulderGeo = new THREE.SphereGeometry(0.17 * bScale, 10, 10);
    const lShoulder = new THREE.Mesh(shoulderGeo, secondaryMat);
    lShoulder.position.set(-0.41 * bScale, 0.56 * hScale, 0);
    this.torso.add(lShoulder);
    const rShoulder = new THREE.Mesh(shoulderGeo, secondaryMat);
    rShoulder.position.set(0.41 * bScale, 0.56 * hScale, 0);
    this.torso.add(rShoulder);

    // Head group
    this.head = new THREE.Group();
    this.head.position.set(0, 0.74 * hScale, 0);
    this.torso.add(this.head);

    const headMesh = new THREE.Mesh(
      app.isMechanical
        ? new THREE.BoxGeometry(0.36, 0.38, 0.36)
        : new THREE.SphereGeometry(0.22, 14, 14),
      app.isSkull ? this.makeMat('#f8fafc', 0.4, 0.1) : skinMat
    );
    headMesh.position.y = 0.14;
    headMesh.castShadow = true;
    this.head.add(headMesh);

    // Glowing martial eyes / visor
    const eyeMat = new THREE.MeshBasicMaterial({
      color: app.isSkull ? '#ef4444' : app.isMechanical ? '#22d3ee' : app.accentColor,
    });
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.04, 0.05), eyeMat);
    eyeL.position.set(-0.075, 0.17, 0.19);
    const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.04, 0.05), eyeMat);
    eyeR.position.set(0.075, 0.17, 0.19);
    this.head.add(eyeL, eyeR);

    // Hair / Hat accessories
    if (app.hasHat === 'wizard') {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.04, 16), primaryMat);
      brim.position.y = 0.32;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.52, 14), primaryMat);
      cone.position.y = 0.58;
      this.head.add(brim, cone);
    } else if (app.hasHat === 'police') {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.14, 14), primaryMat);
      cap.position.y = 0.34;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.16), darkMat);
      visor.position.set(0, 0.28, 0.16);
      const badge = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), accentMat);
      badge.position.set(0, 0.35, 0.23);
      this.head.add(cap, visor, badge);
    } else if (app.hasHat === 'clown') {
      const puffL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), secondaryMat);
      puffL.position.set(-0.22, 0.2, 0);
      const puffR = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), secondaryMat);
      puffR.position.set(0.22, 0.2, 0);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), secondaryMat);
      nose.position.set(0, 0.12, 0.23);
      this.head.add(puffL, puffR, nose);
    } else if (app.hasHat === 'hood') {
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 12, 0, Math.PI * 2, 0, Math.PI * 0.7), primaryMat);
      hood.position.set(0, 0.16, -0.02);
      this.head.add(hood);
    } else if (!app.isSkull && !app.isMechanical) {
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.235, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), secondaryMat);
      hair.position.set(0, 0.18, -0.02);
      this.head.add(hair);
    }

    // Demon Horns (Malver)
    if (app.hasHorns) {
      const hornGeo = new THREE.ConeGeometry(0.06, 0.36, 8);
      const hornMat = this.makeMat('#1c1917', 0.3, 0.5, '#f97316', 0.3);
      const hornL = new THREE.Mesh(hornGeo, hornMat);
      hornL.position.set(-0.16, 0.38, 0.04);
      hornL.rotation.z = 0.45;
      hornL.rotation.x = 0.2;
      const hornR = new THREE.Mesh(hornGeo, hornMat);
      hornR.position.set(0.16, 0.38, 0.04);
      hornR.rotation.z = -0.45;
      hornR.rotation.x = 0.2;
      this.head.add(hornL, hornR);
    }

    // Angelic Halo (Omnyr, Amel, Virginia)
    if (app.hasHalo) {
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.28, 0.035, 8, 24),
        new THREE.MeshBasicMaterial({ color: '#fde047' })
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.48;
      this.head.add(halo);
    }

    // Wings (Omnyr, Malver, Martha, Sexir, Suimuer, Fugui, Chamuz Siniestro)
    if (app.hasWings) {
      this.wingsGroup = new THREE.Group();
      this.wingsGroup.position.set(0, 0.46 * hScale, -0.22 * bScale);
      this.torso.add(this.wingsGroup);

      const isAngel = app.wingStyle === 'angel';
      const wingColor = isAngel ? '#fef9c3' : app.wingStyle === 'demon' ? '#7f1d1d' : '#a855f7';
      const wingEmissive = isAngel ? '#fde047' : app.wingStyle === 'demon' ? '#ef4444' : '#34d399';
      const wingMat = this.makeMat(wingColor, 0.3, 0.2, wingEmissive, 0.45);
      wingMat.side = THREE.DoubleSide;
      wingMat.transparent = true;
      wingMat.opacity = app.wingStyle === 'spectral' ? 0.72 : 0.94;

      const wingShape = new THREE.Shape();
      wingShape.moveTo(0, 0);
      wingShape.quadraticCurveTo(0.65, 0.55, 1.25, 0.35);
      wingShape.quadraticCurveTo(1.05, -0.1, 0.85, -0.45);
      wingShape.quadraticCurveTo(0.4, -0.35, 0, -0.25);
      const wingGeo = new THREE.ShapeGeometry(wingShape);

      this.rightWing = new THREE.Mesh(wingGeo, wingMat);
      this.rightWing.position.set(0.14, 0.05, 0);
      this.rightWing.rotation.y = -0.35;
      this.wingsGroup.add(this.rightWing);

      this.leftWing = new THREE.Mesh(wingGeo, wingMat);
      this.leftWing.scale.x = -1;
      this.leftWing.position.set(-0.14, 0.05, 0);
      this.leftWing.rotation.y = 0.35;
      this.wingsGroup.add(this.leftWing);
    }

    // Cape
    if (app.hasCape) {
      const capeMat = this.makeMat(app.secondaryColor, 0.7, 0.1);
      capeMat.side = THREE.DoubleSide;
      this.cape = new THREE.Mesh(new THREE.PlaneGeometry(0.75 * bScale, 1.15 * hScale), capeMat);
      this.cape.position.set(0, 0.05 * hScale, -0.25 * bScale);
      this.cape.rotation.x = 0.16;
      this.torso.add(this.cape);
    }

    // Arms
    this.leftArm = this.buildLimb(0.16 * bScale, 0.62 * hScale, primaryMat, skinMat, accentMat);
    this.leftArm.position.set(-0.44 * bScale, 0.56 * hScale, 0);
    this.torso.add(this.leftArm);

    this.rightArm = this.buildLimb(0.16 * bScale, 0.62 * hScale, primaryMat, skinMat, accentMat);
    this.rightArm.position.set(0.44 * bScale, 0.56 * hScale, 0);
    this.torso.add(this.rightArm);

    // Extra 2 arms for Roger (Monstruo de 4 Brazos!)
    if (app.extraArms) {
      this.extraLeftArm = this.buildLimb(0.14 * bScale, 0.56 * hScale, primaryMat, skinMat, accentMat);
      this.extraLeftArm.position.set(-0.46 * bScale, 0.28 * hScale, 0.04);
      this.torso.add(this.extraLeftArm);

      this.extraRightArm = this.buildLimb(0.14 * bScale, 0.56 * hScale, primaryMat, skinMat, accentMat);
      this.extraRightArm.position.set(0.46 * bScale, 0.28 * hScale, 0.04);
      this.torso.add(this.extraRightArm);
    }

    // Attach signature 3D Weapon to right hand
    const weapon = this.buildWeapon(def.weaponType, accentMat, secondaryMat, app.auraColor);
    if (weapon) {
      weapon.position.set(0, -0.6 * hScale, 0.14);
      this.rightArm.add(weapon);
    }

    // Legs
    this.leftLeg = this.buildLeg(0.19 * bScale, 0.88 * hScale, secondaryMat, darkMat, accentMat);
    this.leftLeg.position.set(-0.18 * bScale, 0.9 * hScale, 0);
    this.bodyPivot.add(this.leftLeg);

    this.rightLeg = this.buildLeg(0.19 * bScale, 0.88 * hScale, secondaryMat, darkMat, accentMat);
    this.rightLeg.position.set(0.18 * bScale, 0.9 * hScale, 0);
    this.bodyPivot.add(this.rightLeg);

    // Protective 3D Shield Dome (S key)
    const shieldGeo = new THREE.IcosahedronGeometry(1.18 * hScale, 1);
    const shieldMat = new THREE.MeshBasicMaterial({
      color: app.auraColor,
      wireframe: true,
      transparent: true,
      opacity: 0.7,
    });
    this.shieldDome = new THREE.Mesh(shieldGeo, shieldMat);
    this.shieldDome.position.y = 1.1 * hScale;
    this.shieldDome.visible = false;
    this.root.add(this.shieldDome);

    // Electric Paralysis Cage (A key)
    this.paralysisCage = new THREE.Group();
    const cageRingMat = new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.85 });
    for (let i = 0; i < 3; i++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.75 * bScale, 0.03, 6, 18), cageRingMat);
      r.rotation.x = Math.PI / 2;
      r.position.y = (0.5 + i * 0.55) * hScale;
      this.paralysisCage.add(r);
    }
    this.paralysisCage.visible = false;
    this.root.add(this.paralysisCage);

    // Burning Floor Flame Aura (Malver's Hell)
    this.burnAura = new THREE.Group();
    const flameMat = new THREE.MeshBasicMaterial({ color: '#f97316', transparent: true, opacity: 0.82 });
    for (let i = 0; i < 5; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.6, 6), flameMat);
      const angle = (i / 5) * Math.PI * 2;
      cone.position.set(Math.cos(angle) * 0.45, 0.35, Math.sin(angle) * 0.45);
      this.burnAura.add(cone);
    }
    this.burnAura.visible = false;
    this.root.add(this.burnAura);
  }

  private makeMat(
    color: string,
    roughness: number,
    metalness: number,
    emissive = '#000000',
    emissiveIntensity = 0
  ): THREE.MeshStandardMaterial {
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      emissive,
      emissiveIntensity,
    });
    this.hitMaterials.push(mat);
    this.baseEmissives.push(new THREE.Color(emissive));
    return mat;
  }

  private buildLimb(
    radius: number,
    length: number,
    sleeveMat: THREE.Material,
    skinMat: THREE.Material,
    accentMat: THREE.Material
  ): THREE.Group {
    const g = new THREE.Group();
    const upper = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.15, length * 0.52, radius * 1.15), sleeveMat);
    upper.position.y = -length * 0.25;
    upper.castShadow = true;
    const fore = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.95, length * 0.45, radius * 0.95), skinMat);
    fore.position.y = -length * 0.72;
    const fist = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.75, 8, 8), accentMat);
    fist.position.y = -length * 0.96;
    g.add(upper, fore, fist);
    return g;
  }

  private buildLeg(
    radius: number,
    length: number,
    pantsMat: THREE.Material,
    bootMat: THREE.Material,
    accentMat: THREE.Material
  ): THREE.Group {
    const g = new THREE.Group();
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.25, length * 0.52, radius * 1.25), pantsMat);
    thigh.position.y = -length * 0.26;
    thigh.castShadow = true;
    const shin = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.0, length * 0.45, radius * 1.0), bootMat);
    shin.position.y = -length * 0.72;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.05, 0.14, radius * 1.85), accentMat);
    foot.position.set(0, -length * 0.95, 0.08);
    g.add(thigh, shin, foot);
    return g;
  }

  private buildWeapon(
    type: WeaponType,
    accentMat: THREE.Material,
    secondaryMat: THREE.Material,
    auraColor: string
  ): THREE.Group | null {
    if (type === 'none' || type === 'fists') return null;
    const g = new THREE.Group();
    const glowMat = new THREE.MeshBasicMaterial({ color: auraColor });

    switch (type) {
      case 'sword': {
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 8), secondaryMat);
        const guard = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.06), accentMat);
        guard.position.y = 0.14;
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 0.02), accentMat);
        blade.position.y = 0.62;
        g.add(handle, guard, blade);
        g.rotation.x = Math.PI / 2;
        break;
      }
      case 'trident': {
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.55, 8), secondaryMat);
        shaft.position.y = 0.45;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.06), glowMat);
        bar.position.y = 1.22;
        for (const ox of [-0.17, 0, 0.17]) {
          const prong = new THREE.Mesh(new THREE.ConeGeometry(0.04, ox === 0 ? 0.44 : 0.34, 6), glowMat);
          prong.position.set(ox, ox === 0 ? 1.44 : 1.38, 0);
          g.add(prong);
        }
        g.add(shaft, bar);
        g.rotation.x = Math.PI / 2.2;
        break;
      }
      case 'scythe': {
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 8), secondaryMat);
        shaft.position.y = 0.45;
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 0.03), accentMat);
        blade.position.set(0.32, 1.22, 0);
        blade.rotation.z = -0.25;
        g.add(shaft, blade);
        g.rotation.x = Math.PI / 2.3;
        break;
      }
      case 'staff':
      case 'wand': {
        const len = type === 'staff' ? 1.35 : 0.65;
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, len, 8), secondaryMat);
        rod.position.y = len * 0.4;
        const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), glowMat);
        tip.position.y = len * 0.92;
        g.add(rod, tip);
        g.rotation.x = Math.PI / 2.2;
        break;
      }
      case 'axe': {
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.05, 8), secondaryMat);
        shaft.position.y = 0.35;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.06), accentMat);
        head.position.set(0.14, 0.78, 0);
        g.add(shaft, head);
        g.rotation.x = Math.PI / 2.2;
        break;
      }
      case 'gun': {
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.56), secondaryMat);
        body.position.z = 0.22;
        const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 8), glowMat);
        muzzle.rotation.x = Math.PI / 2;
        muzzle.position.z = 0.54;
        g.add(body, muzzle);
        break;
      }
      case 'whip':
      case 'chains': {
        for (let i = 0; i < 5; i++) {
          const link = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.02, 6, 10), i === 4 ? glowMat : accentMat);
          link.position.set(0, -i * 0.12, i * 0.14);
          g.add(link);
        }
        break;
      }
      case 'cross': {
        const v = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.75, 0.08), accentMat);
        v.position.y = 0.25;
        const h = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.08), accentMat);
        h.position.y = 0.42;
        g.add(v, h);
        g.rotation.x = Math.PI / 2.2;
        break;
      }
      case 'umbrella': {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 8), accentMat);
        rod.position.y = 0.38;
        const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.26, 12), glowMat);
        canopy.position.y = 0.92;
        g.add(rod, canopy);
        g.rotation.x = Math.PI / 2.5;
        break;
      }
      case 'kunai':
      case 'slingshot': {
        const blade = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.42, 4), glowMat);
        blade.position.y = 0.2;
        g.add(blade);
        g.rotation.x = Math.PI / 2;
        break;
      }
      case 'orb': {
        const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 1), glowMat);
        orb.position.set(0, 0, 0.18);
        g.add(orb);
        break;
      }
    }
    return g;
  }

  public triggerHitFlash(): void {
    this.flashTimer = 0.14;
  }

  public updateAnimation(
    state: AnimState,
    stateProgress: number, // 0..1 within action
    time: number,
    dt: number,
    options: {
      isShielding: boolean;
      isParalyzed: boolean;
      isBurning: boolean;
      isFloating: boolean;
    }
  ): void {
    // Hit flash tint
    if (this.flashTimer > 0) {
      this.flashTimer = Math.max(0, this.flashTimer - dt);
      for (const m of this.hitMaterials) {
        m.emissive.set('#ffffff');
        m.emissiveIntensity = 0.85;
      }
    } else {
      for (let i = 0; i < this.hitMaterials.length; i++) {
        this.hitMaterials[i].emissive.copy(this.baseEmissives[i]);
        this.hitMaterials[i].emissiveIntensity = this.baseEmissives[i].getHex() === 0 ? 0 : 0.35;
      }
    }

    // Status overlays
    this.shieldDome.visible = options.isShielding;
    if (options.isShielding) {
      this.shieldDome.rotation.y += dt * 2.8;
      this.shieldDome.rotation.x += dt * 1.4;
    }

    this.paralysisCage.visible = options.isParalyzed;
    if (options.isParalyzed) {
      this.paralysisCage.rotation.y += dt * 8.0;
    }

    this.burnAura.visible = options.isBurning;
    if (options.isBurning) {
      this.burnAura.rotation.y += dt * 6.5;
      this.burnAura.scale.y = 0.85 + Math.sin(time * 24) * 0.25;
    }

    // Wings flap
    if (this.leftWing && this.rightWing) {
      const flap = Math.sin(time * 5.2) * 0.28;
      this.rightWing.rotation.y = -0.35 - flap;
      this.leftWing.rotation.y = 0.35 + flap;
    }

    // Reset baseline transforms smoothly
    const hoverY = options.isFloating ? 0.22 + Math.sin(time * 3.8) * 0.12 : 0;
    this.bodyPivot.position.set(0, hoverY, 0);
    this.bodyPivot.rotation.set(0, 0, 0);
    this.torso.rotation.set(0, 0, 0);
    this.head.rotation.set(0, 0, 0);
    this.leftArm.rotation.set(-0.4, 0, 0.15);
    this.rightArm.rotation.set(-0.55, 0, -0.15);
    this.leftLeg.rotation.set(0, 0, 0);
    this.rightLeg.rotation.set(0, 0, 0);
    if (this.extraLeftArm && this.extraRightArm) {
      this.extraLeftArm.rotation.set(-0.3, 0, 0.35);
      this.extraRightArm.rotation.set(-0.3, 0, -0.35);
    }

    if (options.isParalyzed) {
      // Shivering paralysis pose
      this.bodyPivot.position.x = Math.sin(time * 55) * 0.06;
      this.leftArm.rotation.set(-0.8, 0, 0.5);
      this.rightArm.rotation.set(-0.8, 0, -0.5);
      return;
    }

    const p = Math.min(1, Math.max(0, stateProgress));
    const snap = Math.sin(p * Math.PI);

    switch (state) {
      case 'idle': {
        const bob = Math.sin(time * 4.2) * 0.045;
        this.bodyPivot.position.y += bob;
        this.torso.rotation.y = Math.sin(time * 2.1) * 0.12;
        this.leftArm.rotation.x = -0.65 + bob * 2;
        this.rightArm.rotation.x = -0.85 - bob * 2;
        this.leftLeg.rotation.x = 0.14;
        this.rightLeg.rotation.x = -0.14;
        break;
      }
      case 'walk': {
        const stride = Math.sin(time * 13);
        this.bodyPivot.position.y += Math.abs(stride) * 0.06;
        this.torso.rotation.x = 0.14;
        this.leftLeg.rotation.x = stride * 0.65;
        this.rightLeg.rotation.x = -stride * 0.65;
        this.leftArm.rotation.x = -0.5 - stride * 0.45;
        this.rightArm.rotation.x = -0.5 + stride * 0.45;
        break;
      }
      case 'punch1': {
        this.torso.rotation.y = -0.45 * snap;
        this.rightArm.rotation.x = -0.55 - 1.25 * snap;
        this.leftArm.rotation.x = -0.3 + 0.3 * snap;
        if (this.extraRightArm) this.extraRightArm.rotation.x = -1.55 * snap;
        break;
      }
      case 'punch2': {
        this.torso.rotation.y = 0.55 * snap;
        this.leftArm.rotation.x = -0.5 - 1.35 * snap;
        this.rightArm.rotation.x = -0.25;
        if (this.extraLeftArm) this.extraLeftArm.rotation.x = -1.6 * snap;
        break;
      }
      case 'kick': {
        this.torso.rotation.x = -0.25 * snap;
        this.torso.rotation.y = -0.35 * snap;
        this.rightLeg.rotation.x = -1.65 * snap;
        this.leftArm.rotation.x = -0.9;
        this.rightArm.rotation.x = 0.4 * snap;
        break;
      }
      case 'sweep': {
        this.bodyPivot.position.y -= 0.42 * snap;
        this.torso.rotation.y = p * Math.PI * 1.4;
        this.rightLeg.rotation.x = -1.45 * snap;
        this.rightLeg.rotation.z = -0.55 * snap;
        break;
      }
      case 'specialHit': {
        this.torso.rotation.y = -0.7 * snap;
        this.torso.rotation.x = 0.25 * snap;
        this.rightArm.rotation.x = -1.9 * snap;
        this.leftArm.rotation.x = -1.1 * snap;
        if (this.extraRightArm && this.extraLeftArm) {
          this.extraRightArm.rotation.x = -1.8 * snap;
          this.extraLeftArm.rotation.x = -1.8 * snap;
        }
        break;
      }
      case 'paralysis': {
        this.torso.rotation.x = -0.15 * snap;
        this.leftArm.rotation.x = -1.55 * snap;
        this.rightArm.rotation.x = -1.55 * snap;
        this.leftArm.rotation.z = 0.4 * snap;
        this.rightArm.rotation.z = -0.4 * snap;
        break;
      }
      case 'shield': {
        this.bodyPivot.position.y -= 0.1;
        this.leftArm.rotation.set(-1.35, 0.55, 0.2);
        this.rightArm.rotation.set(-1.35, -0.55, -0.2);
        this.torso.rotation.x = 0.1;
        break;
      }
      case 'dash': {
        this.torso.rotation.x = 0.45;
        this.leftArm.rotation.x = 0.8;
        this.rightArm.rotation.x = 0.8;
        this.leftLeg.rotation.x = -0.4;
        this.rightLeg.rotation.x = 0.55;
        break;
      }
      case 'jump': {
        this.leftLeg.rotation.x = -0.55;
        this.rightLeg.rotation.x = 0.35;
        this.leftArm.rotation.x = -1.1;
        this.rightArm.rotation.x = -1.1;
        break;
      }
      case 'power': {
        this.bodyPivot.position.y += 0.22 * snap;
        this.torso.rotation.x = -0.25 * snap;
        this.leftArm.rotation.set(-2.2 * snap, 0, 0.65 * snap);
        this.rightArm.rotation.set(-2.2 * snap, 0, -0.65 * snap);
        break;
      }
      case 'hit': {
        this.torso.rotation.x = -0.45 * snap;
        this.head.rotation.x = -0.35 * snap;
        this.leftArm.rotation.x = 0.4 * snap;
        this.rightArm.rotation.x = 0.4 * snap;
        break;
      }
      case 'ko': {
        const fall = Math.min(1, p * 1.4);
        this.bodyPivot.rotation.x = -fall * (Math.PI / 2);
        this.bodyPivot.position.y = 0.25 * (1 - fall) + 0.18;
        this.leftArm.rotation.z = 0.8 * fall;
        this.rightArm.rotation.z = -0.8 * fall;
        break;
      }
      case 'victory': {
        this.bodyPivot.position.y += Math.abs(Math.sin(time * 5)) * 0.14;
        this.rightArm.rotation.set(-2.6, 0, -0.25);
        this.leftArm.rotation.set(-1.2, 0, 0.35);
        break;
      }
    }

    if (this.cape) {
      this.cape.rotation.x = 0.16 + Math.abs(Math.sin(time * 5)) * 0.14 + (state === 'dash' ? 0.5 : 0);
    }
  }
}
