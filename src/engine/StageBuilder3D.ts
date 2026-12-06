import * as THREE from 'three';
import { StageDefinition } from '../types/game';

export interface BuiltStage3D {
  group: THREE.Group;
  update: (time: number, dt: number) => void;
}

export function buildStage3D(stage: StageDefinition, scene: THREE.Scene): BuiltStage3D {
  const group = new THREE.Group();
  const updaters: Array<(time: number, dt: number) => void> = [];

  scene.background = new THREE.Color(stage.skyTopColor);
  scene.fog = new THREE.FogExp2(stage.fogColor, 0.022);

  // Lighting
  const hemi = new THREE.HemisphereLight(stage.ambientLightColor, stage.floorColor, 1.05);
  group.add(hemi);

  const keyLight = new THREE.DirectionalLight(stage.keyLightColor, 1.65);
  keyLight.position.set(8, 18, 12);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -16;
  keyLight.shadow.camera.right = 16;
  keyLight.shadow.camera.top = 12;
  keyLight.shadow.camera.bottom = -12;
  group.add(keyLight);

  const rimLight = new THREE.DirectionalLight(stage.floorAccentColor, 0.9);
  rimLight.position.set(-10, 9, -12);
  group.add(rimLight);

  // Arena Platform Floor
  const floorWidth = stage.physics.arenaRadiusX * 2 + 4;
  const floorDepth = stage.physics.arenaRadiusZ * 2 + 5;
  const floorMat = new THREE.MeshStandardMaterial({
    color: stage.floorColor,
    roughness: stage.theme === 'omnyr-heaven' ? 0.25 : 0.72,
    metalness: stage.theme === 'heaven-citadel' ? 0.4 : 0.15,
    emissive: stage.physics.burningFloor ? '#7c2d12' : '#000000',
    emissiveIntensity: stage.physics.burningFloor ? 0.5 : 0,
  });

  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(floorWidth, 1.2, floorDepth), floorMat);
  floorMesh.position.y = -0.6;
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  // Glowing arena perimeter border
  const borderMat = new THREE.MeshBasicMaterial({
    color: stage.floorAccentColor,
    transparent: true,
    opacity: 0.75,
  });
  const borderFrame = new THREE.Mesh(
    new THREE.RingGeometry(
      Math.min(stage.physics.arenaRadiusX, stage.physics.arenaRadiusZ) + 0.5,
      Math.min(stage.physics.arenaRadiusX, stage.physics.arenaRadiusZ) + 0.75,
      48
    ),
    borderMat
  );
  borderFrame.rotation.x = -Math.PI / 2;
  borderFrame.scale.set(1.9, 0.95, 1);
  borderFrame.position.y = 0.015;
  group.add(borderFrame);

  // Grid / Martial Arena Lines
  const grid = new THREE.GridHelper(floorWidth, 24, stage.floorAccentColor, stage.floorAccentColor);
  grid.position.y = 0.01;
  (grid.material as THREE.Material).transparent = true;
  (grid.material as THREE.Material).opacity = stage.physics.burningFloor ? 0.35 : 0.18;
  group.add(grid);

  // Ambient drifting particles (feathers / embers / blossoms / stardust)
  const particleCount = 110;
  const positions = new Float32Array(particleCount * 3);
  const speeds = new Float32Array(particleCount);
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 34;
    positions[i * 3 + 1] = Math.random() * 14;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 20 - 2;
    speeds[i] = 0.5 + Math.random() * 1.4;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const pColor =
    stage.theme === 'malver-hell'
      ? '#fb923c'
      : stage.theme === 'omnyr-heaven'
        ? '#fef08a'
        : stage.theme === 'earth-dojo'
          ? '#f9a8d4'
          : stage.floorAccentColor;
  const pMat = new THREE.PointsMaterial({
    color: pColor,
    size: stage.theme === 'omnyr-heaven' ? 0.22 : 0.18,
    transparent: true,
    opacity: 0.85,
  });
  const particles = new THREE.Points(pGeo, pMat);
  group.add(particles);

  const riseUp = stage.theme === 'malver-hell' || stage.theme === 'omnyr-heaven' || stage.theme === 'chaos-void';
  updaters.push((_time, dt) => {
    const arr = pGeo.attributes.position.array as Float32Array;
    for (let i = 0; i < particleCount; i++) {
      if (riseUp) {
        arr[i * 3 + 1] += speeds[i] * dt * (stage.theme === 'malver-hell' ? 2.4 : 1.1);
        if (arr[i * 3 + 1] > 14) arr[i * 3 + 1] = 0.2;
      } else {
        arr[i * 3 + 1] -= speeds[i] * dt * 1.1;
        arr[i * 3] += Math.sin(_time + i) * dt * 0.4;
        if (arr[i * 3 + 1] < 0.2) arr[i * 3 + 1] = 13.5;
      }
    }
    pGeo.attributes.position.needsUpdate = true;
  });

  // =========================================================================
  // THEME-SPECIFIC 3D ENVIRONMENT ARCHITECTURE
  // =========================================================================
  if (stage.theme === 'omnyr-heaven') {
    // Golden Sanctuary Pillars
    const pillarMat = new THREE.MeshStandardMaterial({ color: '#fef9c3', roughness: 0.3, metalness: 0.45 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      roughness: 0.25,
      metalness: 0.8,
      emissive: '#f59e0b',
      emissiveIntensity: 0.25,
    });
    for (let i = -3; i <= 3; i++) {
      const px = i * 4.5;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 10, 12), pillarMat);
      col.position.set(px, 4.5, -8.5);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.4, 1.3), goldMat);
      cap.position.set(px, 9.6, -8.5);
      group.add(col, cap);
    }

    // Fluffy Celestial Cloud Clusters
    const cloudMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 14; i++) {
      const c = new THREE.Group();
      for (let j = 0; j < 3; j++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(1.5 + Math.random() * 1.2, 10, 10), cloudMat);
        puff.position.set((j - 1) * 1.4, Math.random() * 0.6, (Math.random() - 0.5) * 0.8);
        c.add(puff);
      }
      c.position.set((Math.random() - 0.5) * 40, -1.8 + Math.random() * 6, -12 - Math.random() * 14);
      group.add(c);
    }

    // Orbiting 3D Angels with Flapping Golden Wings!
    const angels: Array<{ root: THREE.Group; lWing: THREE.Mesh; rWing: THREE.Mesh; angle: number; radius: number; y: number; speed: number }> = [];
    const angelBodyMat = new THREE.MeshStandardMaterial({
      color: '#fffbeb',
      emissive: '#fde68a',
      emissiveIntensity: 0.55,
    });
    const angelWingMat = new THREE.MeshBasicMaterial({
      color: '#fef08a',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
    });

    for (let i = 0; i < 6; i++) {
      const aRoot = new THREE.Group();
      const robe = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.25, 10), angelBodyMat);
      const aHead = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), angelBodyMat);
      aHead.position.y = 0.78;
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.03, 6, 16),
        new THREE.MeshBasicMaterial({ color: '#facc15' })
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 1.06;

      const wingGeo = new THREE.PlaneGeometry(1.1, 0.55);
      const rWing = new THREE.Mesh(wingGeo, angelWingMat);
      rWing.position.set(0.55, 0.35, -0.15);
      const lWing = new THREE.Mesh(wingGeo, angelWingMat);
      lWing.position.set(-0.55, 0.35, -0.15);

      aRoot.add(robe, aHead, halo, rWing, lWing);
      group.add(aRoot);
      angels.push({
        root: aRoot,
        lWing,
        rWing,
        angle: (i / 6) * Math.PI * 2,
        radius: 11 + (i % 2) * 3.5,
        y: 5.5 + (i % 3) * 1.9,
        speed: 0.28 + (i % 3) * 0.08,
      });
    }

    // Radiant Sun Gate in background
    const sunHalo = new THREE.Mesh(
      new THREE.TorusGeometry(6.5, 0.22, 10, 48),
      new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.65 })
    );
    sunHalo.position.set(0, 7.5, -17);
    group.add(sunHalo);

    updaters.push((time) => {
      sunHalo.rotation.z = time * 0.25;
      for (const a of angels) {
        const ang = a.angle + time * a.speed;
        a.root.position.set(Math.cos(ang) * a.radius, a.y + Math.sin(time * 2.4 + a.angle) * 0.6, Math.sin(ang) * 5 - 10);
        a.root.rotation.y = -ang;
        const flap = Math.sin(time * 7.5 + a.angle) * 0.55;
        a.rWing.rotation.y = -0.3 - flap;
        a.lWing.rotation.y = 0.3 + flap;
      }
    });
  } else if (stage.theme === 'malver-hell') {
    // Churning Magma Ocean below the arena
    const lavaMat = new THREE.MeshBasicMaterial({ color: '#ea580c' });
    const lavaSea = new THREE.Mesh(new THREE.PlaneGeometry(120, 90), lavaMat);
    lavaSea.rotation.x = -Math.PI / 2;
    lavaSea.position.y = -1.35;
    group.add(lavaSea);

    // Glowing Lava Cracks right across the arena floor!
    const crackMat = new THREE.MeshBasicMaterial({ color: '#ff6a00', transparent: true, opacity: 0.9 });
    const cracks: THREE.Mesh[] = [];
    for (let i = 0; i < 10; i++) {
      const crack = new THREE.Mesh(new THREE.PlaneGeometry(floorWidth * 0.85, 0.16 + (i % 2) * 0.08), crackMat);
      crack.rotation.x = -Math.PI / 2;
      crack.rotation.z = (Math.random() - 0.5) * 0.8;
      crack.position.set((Math.random() - 0.5) * 8, 0.02, (Math.random() - 0.5) * 7);
      group.add(crack);
      cracks.push(crack);
    }

    // Blazing Flame Cones lining the burning floor perimeter
    const flames: THREE.Mesh[] = [];
    const flameMat = new THREE.MeshBasicMaterial({ color: '#fb923c', transparent: true, opacity: 0.85 });
    for (let i = -5; i <= 5; i++) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.8, 6), flameMat);
      f.position.set(i * 2.4, 0.9, -stage.physics.arenaRadiusZ - 1.5);
      group.add(f);
      flames.push(f);
    }

    // Volcanic Obsidian Spires
    const spireMat = new THREE.MeshStandardMaterial({ color: '#1c1917', roughness: 0.8, metalness: 0.25 });
    for (let i = -4; i <= 4; i++) {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(1.4 + Math.abs(i % 2), 9 + (i % 3) * 2.5, 6), spireMat);
      spire.position.set(i * 4.8, 3.2, -13 - Math.abs(i) * 1.4);
      group.add(spire);
    }

    // Pulsing Hellfire Light
    const hellLight = new THREE.PointLight('#ff4500', 3.5, 36);
    hellLight.position.set(0, 2.5, -2);
    group.add(hellLight);

    updaters.push((time) => {
      const pulse = 0.72 + Math.sin(time * 6.5) * 0.28;
      floorMat.emissiveIntensity = 0.45 + pulse * 0.45;
      crackMat.opacity = 0.6 + pulse * 0.4;
      hellLight.intensity = 2.8 + pulse * 1.6;
      for (let i = 0; i < flames.length; i++) {
        flames[i].scale.y = 0.75 + Math.sin(time * 12 + i) * 0.38;
      }
    });
  } else if (stage.theme === 'earth-dojo') {
    // Classic Martial Arts Torii Gate & Lanterns
    const redWood = new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.55 });
    const darkRoof = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.6 });
    const leftPost = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 8.5, 10), redWood);
    leftPost.position.set(-4.8, 4.2, -9.5);
    const rightPost = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 8.5, 10), redWood);
    rightPost.position.set(4.8, 4.2, -9.5);
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.75, 1.0), darkRoof);
    topBeam.position.set(0, 8.5, -9.5);
    const subBeam = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.48, 0.7), redWood);
    subBeam.position.set(0, 7.1, -9.5);
    group.add(leftPost, rightPost, topBeam, subBeam);

    // Emerald Glowing Stones around arena
    const lanternMat = new THREE.MeshBasicMaterial({ color: '#34d399' });
    for (const x of [-9.5, -5.5, 5.5, 9.5]) {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.5, 0.7), darkRoof);
      stand.position.set(x, 0.75, -6.8);
      const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), lanternMat);
      lamp.position.set(x, 1.95, -6.8);
      group.add(stand, lamp);
    }
  } else if (stage.theme === 'heaven-citadel') {
    const crystalMat = new THREE.MeshStandardMaterial({
      color: '#7dd3fc',
      roughness: 0.15,
      metalness: 0.65,
      emissive: '#0284c7',
      emissiveIntensity: 0.35,
    });
    const crystals: THREE.Mesh[] = [];
    for (let i = -3; i <= 3; i++) {
      const c = new THREE.Mesh(new THREE.OctahedronGeometry(1.25, 0), crystalMat);
      c.scale.y = 3.2;
      c.position.set(i * 4.4, 3.8 + (i % 2) * 1.4, -10.5);
      group.add(c);
      crystals.push(c);
    }
    updaters.push((time) => {
      crystals.forEach((c, idx) => {
        c.rotation.y = time * 0.5 + idx;
        c.position.y = 3.8 + Math.sin(time * 1.8 + idx) * 0.5;
      });
    });
  } else if (stage.theme === 'hell-crypt') {
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.85 });
    const runeMat = new THREE.MeshBasicMaterial({ color: '#dc2626' });
    for (let i = -3; i <= 3; i++) {
      const monolith = new THREE.Mesh(new THREE.BoxGeometry(1.5, 6.8 + (i % 2) * 2, 1.5), stoneMat);
      monolith.position.set(i * 4.3, 3.4, -10);
      const rune = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.5, 0.1), runeMat);
      rune.position.set(i * 4.3, 3.8, -9.2);
      group.add(monolith, rune);
    }
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(3.2, 20, 20),
      new THREE.MeshBasicMaterial({ color: '#fca5a5' })
    );
    moon.position.set(0, 11, -24);
    group.add(moon);
  } else {
    // chaos-void
    const voidMat = new THREE.MeshStandardMaterial({
      color: '#3b0764',
      roughness: 0.3,
      metalness: 0.5,
      emissive: '#7e22ce',
      emissiveIntensity: 0.4,
    });
    const monoliths: THREE.Mesh[] = [];
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.2 + (i % 3) * 1.4, 1.4), voidMat);
      m.position.set((i - 4) * 3.8, 3.5 + (i % 3) * 1.6, -11 - (i % 2) * 3);
      group.add(m);
      monoliths.push(m);
    }
    const rift = new THREE.Mesh(
      new THREE.TorusKnotGeometry(3.5, 0.25, 64, 10),
      new THREE.MeshBasicMaterial({ color: '#c084fc', wireframe: true })
    );
    rift.position.set(0, 6.8, -17);
    group.add(rift);

    updaters.push((time) => {
      rift.rotation.x = time * 0.4;
      rift.rotation.y = time * 0.65;
      monoliths.forEach((m, idx) => {
        m.position.y = 3.5 + Math.sin(time * 1.4 + idx) * 0.85;
        m.rotation.y = time * 0.25 + idx;
      });
    });
  }

  scene.add(group);
  return {
    group,
    update: (time: number, dt: number) => {
      for (const u of updaters) u(time, dt);
    },
  };
}
