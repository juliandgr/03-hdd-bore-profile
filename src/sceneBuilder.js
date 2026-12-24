import * as THREE from 'three';
import { BORE_HALF_SPAN_UNITS, CROSSING_UTILITIES } from './hddMath.js';
import { SOIL_PROFILES } from './units.js';

function matteMat(color, roughness = 0.89, metalness = 0.04, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    flatShading: true,
    roughness,
    metalness,
    ...extra,
  });
}

/**
 * Builds the Arid Pine-Barren / High-Noon Crisp Sun HDD Cutaway Diorama.
 * Uniform scale: 1 scene unit === 2 ft. Asphalt top surface sits at y = 0.0.
 */
export function buildHddDiorama(scene, options = {}) {
  const isMobile = Boolean(options.isMobile);

  // Crisp Arid High-Noon Daylight Palette (stark contrast vs. App 01 Coastal & App 02 Night)
  scene.background = new THREE.Color('#D4E4F0');
  scene.fog = new THREE.Fog('#DCE8F1', 88, 195);

  const hemiLight = new THREE.HemisphereLight('#F2F7FC', '#9E825E', 1.05);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#FFF5E0', 2.15);
  sunLight.position.set(16, 52, 22);
  sunLight.castShadow = true;
  const shadowSize = isMobile ? 1024 : 2048;
  sunLight.shadow.mapSize.set(shadowSize, shadowSize);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 120;
  const sd = 34;
  sunLight.shadow.camera.left = -sd;
  sunLight.shadow.camera.right = sd;
  sunLight.shadow.camera.top = sd;
  sunLight.shadow.camera.bottom = -sd;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.04;
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight('#B9D4EC', 0.4);
  fillLight.position.set(-28, 22, -18);
  scene.add(fillLight);

  // =========================================================================
  // 1. THICK ARID GEOLOGICAL CROSS-SECTION SLAB (SURFACE AT y = 0.0)
  // =========================================================================
  const SLAB_W = 58;
  const SLAB_D = 22;

  // Back solid geological mass (recessed to z = -1.32 so bore path at z = 0 sits cleanly in front!)
  const backDepth = SLAB_D * 0.44;
  const backZ = -SLAB_D * 0.5 + backDepth * 0.5;
  const backTop = new THREE.Mesh(
    new THREE.BoxGeometry(SLAB_W, 4.2, backDepth),
    matteMat('#CBB187', 0.94, 0.02)
  );
  backTop.position.set(0, -2.1, backZ);
  backTop.receiveShadow = true;
  scene.add(backTop);

  const backMidMat = matteMat('#B06F4A', 0.95, 0.02);
  const backMid = new THREE.Mesh(
    new THREE.BoxGeometry(SLAB_W, 5.2, backDepth),
    backMidMat
  );
  backMid.position.set(0, -6.8, backZ);
  backMid.receiveShadow = true;
  scene.add(backMid);

  const backRock = new THREE.Mesh(
    new THREE.BoxGeometry(SLAB_W, 5.6, backDepth),
    matteMat('#6B6259', 0.96, 0.03)
  );
  backRock.position.set(0, -12.2, backZ);
  scene.add(backRock);

  // Front cutaway soil face (starts in front of bore path at z = +1.32 -> SLAB_D/2)
  const frontDepth = SLAB_D * 0.44;
  const frontZ = SLAB_D * 0.5 - frontDepth * 0.5;
  const frontTopMat = new THREE.MeshStandardMaterial({
    color: '#D2B98E',
    flatShading: true,
    roughness: 0.94,
    metalness: 0.02,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  const frontMidMat = new THREE.MeshStandardMaterial({
    color: '#B87852',
    flatShading: true,
    roughness: 0.95,
    metalness: 0.02,
    transparent: true,
    opacity: 0.19,
    depthWrite: false,
  });
  const frontRockMat = new THREE.MeshStandardMaterial({
    color: '#736A61',
    flatShading: true,
    roughness: 0.96,
    metalness: 0.03,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });

  const frontTop = new THREE.Mesh(new THREE.BoxGeometry(SLAB_W, 4.2, frontDepth), frontTopMat);
  frontTop.position.set(0, -2.1, frontZ);
  scene.add(frontTop);

  const frontMid = new THREE.Mesh(new THREE.BoxGeometry(SLAB_W, 5.2, frontDepth), frontMidMat);
  frontMid.position.set(0, -6.8, frontZ);
  scene.add(frontMid);

  const frontRock = new THREE.Mesh(new THREE.BoxGeometry(SLAB_W, 5.6, frontDepth), frontRockMat);
  frontRock.position.set(0, -12.2, frontZ);
  scene.add(frontRock);

  // Ground surface crust on top (left & right shoulders beside the highway)
  const sandGroundMat = matteMat('#D7C098', 0.93, 0.02);
  const leftShoulder = new THREE.Mesh(new THREE.BoxGeometry(22.0, 0.25, SLAB_D), sandGroundMat);
  leftShoulder.position.set(-18.0, -0.12, 0);
  leftShoulder.receiveShadow = true;
  scene.add(leftShoulder);

  const rightShoulder = new THREE.Mesh(new THREE.BoxGeometry(22.0, 0.25, SLAB_D), sandGroundMat);
  rightShoulder.position.set(18.0, -0.12, 0);
  rightShoulder.receiveShadow = true;
  scene.add(rightShoulder);

  // Subtle architectural outline frame around the cutaway volume
  const frameLine = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(SLAB_W, 15.0, SLAB_D)),
    new THREE.LineBasicMaterial({ color: '#5A4D40', transparent: true, opacity: 0.36 })
  );
  frameLine.position.set(0, -7.5, 0);
  scene.add(frameLine);

  // Depth elevation tick marks on left front edge (every 5 ft = 2.5 units)
  const tickMat = new THREE.LineBasicMaterial({ color: '#4A4035', transparent: true, opacity: 0.55 });
  for (let d = 5; d <= 25; d += 5) {
    const ty = -d * 0.5;
    const g = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-SLAB_W / 2 - 0.03, ty, SLAB_D / 2 + 0.03),
      new THREE.Vector3(-SLAB_W / 2 + 1.4, ty, SLAB_D / 2 + 0.03),
    ]);
    scene.add(new THREE.Line(g, tickMat));
  }

  // =========================================================================
  // 2. ACTIVE 2-LANE HIGHWAY ACROSS THE CENTER OF THE DIORAMA (N-S)
  // =========================================================================
  const roadMat = matteMat('#4D5258', 0.88, 0.05);
  const road = new THREE.Mesh(new THREE.BoxGeometry(14.0, 0.35, SLAB_D + 0.04), roadMat);
  road.position.set(0, -0.12, 0);
  road.receiveShadow = true;
  scene.add(road);

  const whiteStripe = new THREE.MeshBasicMaterial({ color: '#ECEFF2' });
  const yellowStripe = new THREE.MeshBasicMaterial({ color: '#E6B437' });
  [-6.2, 6.2].forEach((ox) => {
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, SLAB_D), whiteStripe);
    edge.position.set(ox, 0.07, 0);
    scene.add(edge);
  });
  for (let z = -9.5; z <= 9.5; z += 3.2) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 1.55), yellowStripe);
    dash.position.set(0, 0.07, z);
    scene.add(dash);
  }

  // Subtle steel guardrails along back shoulder of highway
  const railMat = matteMat('#A8AEB3', 0.65, 0.3);
  [-7.25, 7.25].forEach((rx) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 9.2), railMat);
    beam.position.set(rx, 0.95, -5.8);
    beam.castShadow = true;
    scene.add(beam);
    [-10, -7, -4, -1.5].forEach((pz) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.15, 0.16), matteMat('#6E5B48'));
      post.position.set(rx, 0.55, pz);
      scene.add(post);
    });
  });

  // Low-poly desert scrub pines & sandstone boulders (perimeter background)
  const pinePositions = [
    [-25.5, -7.2, 1.15], [-21.5, -8.5, 0.95], [-16.0, -7.8, 1.05], [-11.5, -8.2, 0.85],
    [11.8, -8.0, 0.95], [16.5, -7.5, 1.18], [22.8, -8.2, 0.92], [25.8, -6.5, 1.05],
  ];
  const trunkMat = matteMat('#5F4B3B', 0.94, 0.02);
  const foliageA = matteMat('#5B754B', 0.92, 0.02);
  const foliageB = matteMat('#6C8558', 0.92, 0.02);
  pinePositions.forEach(([px, pz, s], i) => {
    const t = new THREE.Group();
    t.position.set(px, 0, pz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.24 * s, 2.1 * s, 6), trunkMat);
    trunk.position.y = 1.05 * s;
    trunk.castShadow = true;
    t.add(trunk);
    const c1 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.45 * s, 0), i % 2 === 0 ? foliageA : foliageB);
    c1.position.y = 2.7 * s;
    c1.scale.set(1, 1.15, 1);
    c1.castShadow = true;
    t.add(c1);
    scene.add(t);
  });

  const rockGeo = new THREE.DodecahedronGeometry(0.75, 0);
  const rockMat = matteMat('#A89578', 0.95, 0.02);
  const rockCoords = [
    [-24.2, -3.5, 1.1], [-18.5, -5.2, 0.8], [-11.0, -4.5, 0.7],
    [10.8, -5.0, 0.75], [18.0, -4.8, 0.95], [25.2, -2.5, 1.15],
  ];
  rockCoords.forEach(([rx, rz, s], i) => {
    const rock = new THREE.Mesh(rockGeo, rockMat);
    rock.position.set(rx, 0.25 * s, rz);
    rock.scale.set(s * 1.2, s * 0.65, s);
    rock.rotation.set(i * 0.5, i * 0.9, 0.2);
    rock.castShadow = true;
    scene.add(rock);
  });

  // Animated low-poly highway traffic (4 vehicles crossing overhead)
  const trafficGroup = new THREE.Group();
  const vehicleDefs = [
    { laneX: -3.1, z: -8, dir: 1, speed: 7.5, color: '#D64F3C', type: 'sedan' },
    { laneX: -3.1, z: 4, dir: 1, speed: 6.8, color: '#ECEEF0', type: 'pickup' },
    { laneX: 3.1, z: 7, dir: -1, speed: 7.9, color: '#3F7AB5', type: 'suv' },
    { laneX: 3.1, z: -5, dir: -1, speed: 6.2, color: '#E0AA3A', type: 'van' },
  ];
  const contactShadowMat = new THREE.MeshBasicMaterial({
    color: '#1A1E24',
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });
  const vehicles = vehicleDefs.map((def) => {
    const vg = new THREE.Group();
    const len = def.type === 'van' ? 3.5 : def.type === 'pickup' ? 3.3 : 2.8;
    const h = def.type === 'van' ? 1.5 : 0.95;

    // Attached ground contact shadow so moving cars don't leave frozen baked shadows on the cached shadow map
    const shadowQuad = new THREE.Mesh(
      new THREE.PlaneGeometry(1.95, len + 0.55).rotateX(-Math.PI / 2),
      contactShadowMat
    );
    shadowQuad.position.set(0.18, 0.03, 0.12);
    vg.add(shadowQuad);

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, h * 0.65, len),
      matteMat(def.color, 0.62, 0.16)
    );
    body.position.y = 0.55;
    body.castShadow = false;
    vg.add(body);
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.38, h * 0.55, len * 0.52),
      matteMat('#2D3640', 0.45, 0.2)
    );
    cabin.position.set(0, 0.55 + h * 0.52, def.dir * -0.15);
    cabin.castShadow = false;
    vg.add(cabin);
    vg.position.set(def.laneX, 0.06, def.z);
    trafficGroup.add(vg);
    return { group: vg, len, curSpeed: def.speed, ...def };
  });
  scene.add(trafficGroup);

  // =========================================================================
  // 3. HDD ENTRY SPREAD (LEFT) & EXIT PIPE STRING (RIGHT)
  // =========================================================================
  const rigYellow = matteMat('#E0A228', 0.78, 0.14);
  const rigDark = matteMat('#353B42', 0.85, 0.22);
  const coneOrange = matteMat('#D96B27', 0.76, 0.06);

  // Entry Drill Rig Platform
  const rigGroup = new THREE.Group();
  rigGroup.position.set(-BORE_HALF_SPAN_UNITS - 2.2, 0, 0);
  const rigTrack = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.65, 2.5), rigDark);
  rigTrack.position.y = 0.33;
  rigTrack.castShadow = true;
  rigGroup.add(rigTrack);

  const rigCab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.55, 2.2), rigYellow);
  rigCab.position.set(-0.6, 1.4, 0);
  rigCab.castShadow = true;
  rigGroup.add(rigCab);

  // Tilting drill carriage rack (tracks entryAngleDeg!)
  const rigRack = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.48, 0.82), rigDark);
  rigRack.position.set(1.4, 1.25, 0);
  rigRack.castShadow = true;
  rigGroup.add(rigRack);
  scene.add(rigGroup);

  // Bentonite mud recycler / mixing tank behind rig
  const mudTank = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.9, 2.4), matteMat('#4F7C58', 0.82, 0.14));
  mudTank.position.set(-BORE_HALF_SPAN_UNITS - 3.6, 0.95, -4.6);
  mudTank.castShadow = true;
  scene.add(mudTank);

  // Entry & exit safety cones
  [
    [-BORE_HALF_SPAN_UNITS + 1.8, -2.5], [-BORE_HALF_SPAN_UNITS + 1.8, 2.5],
    [BORE_HALF_SPAN_UNITS - 1.8, -2.5], [BORE_HALF_SPAN_UNITS - 1.8, 2.5],
  ].forEach(([cx, cz]) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.95, 6), coneOrange);
    cone.position.set(cx, 0.48, cz);
    cone.castShadow = true;
    scene.add(cone);
  });

  // Exit staged white HDPE product pipe waiting for pullback
  const hdpeMat = matteMat('#E6EDF2', 0.68, 0.08);
  const exitPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 7.2, 10), hdpeMat);
  exitPipe.rotation.z = Math.PI / 2;
  exitPipe.position.set(BORE_HALF_SPAN_UNITS + 3.8, 0.62, 0);
  exitPipe.castShadow = true;
  scene.add(exitPipe);

  // Pipe roller stands beneath exit string
  [BORE_HALF_SPAN_UNITS + 2.0, BORE_HALF_SPAN_UNITS + 5.6].forEach((rx) => {
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.52, 1.5), rigDark);
    stand.position.set(rx, 0.26, 0);
    scene.add(stand);
  });

  // =========================================================================
  // 4. EXISTING SUBSURFACE CROSSING UTILITIES (GAS & WATER MAINS)
  // =========================================================================
  const utilGroup = new THREE.Group();
  CROSSING_UTILITIES.forEach((u) => {
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(u.r, u.r, SLAB_D - 0.3, 12),
      new THREE.MeshStandardMaterial({
        color: u.color,
        flatShading: true,
        roughness: 0.5,
        metalness: 0.14,
        emissive: u.color,
        emissiveIntensity: 0.18,
      })
    );
    m.rotation.x = Math.PI / 2;
    m.position.set(u.x, u.y, 0);
    utilGroup.add(m);
  });
  scene.add(utilGroup);

  // =========================================================================
  // 5. DYNAMIC BORE PATH, ROTATING DRILL HEAD & FRAC-OUT PLUME VFX
  // =========================================================================
  const boreMat = new THREE.MeshStandardMaterial({
    color: '#2FB7C4',
    flatShading: true,
    roughness: 0.45,
    metalness: 0.12,
    emissive: '#1D7B85',
    emissiveIntensity: 0.28,
  });
  const boreMesh = new THREE.Mesh(new THREE.BufferGeometry(), boreMat);
  boreMesh.renderOrder = 2;
  scene.add(boreMesh);

  // Rotating HDD drill bit head
  const headGroup = new THREE.Group();
  const drillBit = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.55, 6), rigYellow);
  drillBit.rotation.z = -Math.PI / 2;
  headGroup.add(drillBit);
  headGroup.renderOrder = 3;
  scene.add(headGroup);

  // Min bend radius indicator ring
  const bendRing = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.25, 24),
    new THREE.MeshBasicMaterial({ color: '#F5B83D', side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
  );
  bendRing.visible = false;
  scene.add(bendRing);

  // Vertical bentonite frac-out fissure column + bubbling highway mud slick (zero alloc!)
  const fissureMat = new THREE.MeshBasicMaterial({
    color: '#8D663F',
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const fissureCol = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.55, 1.0, 8), fissureMat);
  fissureCol.visible = false;
  scene.add(fissureCol);

  const mudSlick = new THREE.Mesh(
    new THREE.CircleGeometry(2.4, 20).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#7D5836', transparent: true, opacity: 0.82, depthWrite: false })
  );
  mudSlick.position.y = 0.08;
  mudSlick.visible = false;
  scene.add(mudSlick);

  const VFX_COUNT = 22;
  const bubbleMat = new THREE.MeshBasicMaterial({ color: '#9E7449', transparent: true, opacity: 0.88 });
  const bubbleInst = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.25, 0), bubbleMat, VFX_COUNT);
  bubbleInst.visible = false;
  scene.add(bubbleInst);
  const bubbleSeeds = Array.from({ length: VFX_COUNT }, (_, i) => ({
    phase: i / VFX_COUNT,
    ang: (i * 2.4) % (Math.PI * 2),
    r: 0.35 + ((i * 19) % 10) * 0.14,
    spd: 0.9 + ((i * 11) % 8) * 0.12,
  }));

  const dummy = new THREE.Object3D();
  const _tan = new THREE.Vector3();
  const _xAxis = new THREE.Vector3(1, 0, 0);
  let lastCurveSig = '';
  let _lastTime = 0;

  return {
    update(state, profile, timeSec) {
      const dt = Math.min(0.1, Math.max(0, timeSec - _lastTime));
      _lastTime = timeSec;

      // Update soil strata color based on soil type
      const soil = SOIL_PROFILES[state.soilType] || SOIL_PROFILES.mixed;
      backMidMat.color.set(soil.color);
      frontMidMat.color.set(soil.strataColor);

      // Clear face cutaway toggle
      const fOp = state.clearFace ? 0.14 : 0.88;
      frontTopMat.opacity = fOp;
      frontMidMat.opacity = fOp + 0.03;
      frontRockMat.opacity = fOp + 0.06;
      utilGroup.visible = state.showUtilities;

      // Tilt rig carriage rack to match entry angle
      rigRack.rotation.z = -THREE.MathUtils.degToRad(state.entryAngleDeg);

      // Rebuild bore path tube ONLY when cover/angle changed (zero per-frame rebuild!)
      const sig = `${state.coverFt.toFixed(1)}_${state.entryAngleDeg.toFixed(0)}`;
      if (sig !== lastCurveSig) {
        boreMesh.geometry.dispose();
        boreMesh.geometry = new THREE.TubeGeometry(profile.curve, 44, 0.44, 8, false);
        lastCurveSig = sig;
      }

      // Color bore path by engineering status
      if (profile.isFracOut || profile.isUtilClash) {
        boreMat.color.set('#E64A3B');
        boreMat.emissive.set('#8A2118');
      } else if (profile.isBendTight) {
        boreMat.color.set('#F2B233');
        boreMat.emissive.set('#8F6210');
      } else {
        boreMat.color.set('#28B7C4');
        boreMat.emissive.set('#146A73');
      }

      // Position & spin drill head along pilot bore path
      const u = Math.min(0.999, Math.max(0.001, state.progress));
      const headPt = profile.curve.getPoint(u);
      profile.curve.getTangent(u, _tan);
      headGroup.position.copy(headPt);
      headGroup.quaternion.setFromUnitVectors(_xAxis, _tan.normalize());
      drillBit.rotation.x = timeSec * 8.0;

      // Tight bend radius marker ring
      bendRing.visible = profile.isBendTight;
      if (profile.isBendTight) {
        bendRing.position.set(profile.minRadiusPt.x, profile.minRadiusPt.y, 0.48);
        const pulse = 1.0 + Math.sin(timeSec * 8.0) * 0.14;
        bendRing.scale.set(pulse, pulse, 1);
      }

      // Animate highway traffic with clean car-following headway (zero overlapping!)
      trafficGroup.visible = state.showTraffic;
      if (state.showTraffic) {
        const zMin = -SLAB_D / 2 + 1.2;
        const zMax = SLAB_D / 2 - 1.2;
        const spanZ = zMax - zMin;
        const minBuffer = 2.8; // clean visual gap between bumpers

        for (let i = 0; i < vehicles.length; i++) {
          const v = vehicles[i];
          let targetSpeed = v.speed;

          // Check distance to leader ahead in the same lane (wrap-aware)
          for (let j = 0; j < vehicles.length; j++) {
            if (i === j) continue;
            const other = vehicles[j];
            if (other.laneX !== v.laneX || other.dir !== v.dir) continue;

            let dzAhead = (other.group.position.z - v.group.position.z) * v.dir;
            if (dzAhead < 0) dzAhead += spanZ;
            const minCenterDist = 0.5 * (v.len + other.len) + minBuffer;

            if (dzAhead < minCenterDist + 3.2) {
              if (dzAhead <= minCenterDist) {
                targetSpeed = 0;
              } else {
                const factor = (dzAhead - minCenterDist) / 3.2;
                targetSpeed = Math.min(targetSpeed, other.curSpeed + (v.speed - other.curSpeed) * factor);
              }
            }
          }

          // Smooth accel/brake response so cars queue naturally in single file
          const blend = Math.min(1, dt * 6.5);
          v.curSpeed += (targetSpeed - v.curSpeed) * blend;
          v.group.position.z += v.dir * v.curSpeed * dt;

          // Wrap around without spawning on top of a vehicle already near the entry edge
          if (v.dir > 0 && v.group.position.z > zMax) {
            v.group.position.z = zMin;
          } else if (v.dir < 0 && v.group.position.z < zMin) {
            v.group.position.z = zMax;
          }
        }
      }

      // Frac-out bentonite eruption rising straight through strata onto the active highway!
      fissureCol.visible = profile.isFracOut;
      mudSlick.visible = profile.isFracOut;
      bubbleInst.visible = profile.isFracOut;
      if (profile.isFracOut) {
        const fx = profile.fracOrigin.x;
        const fy = profile.fracOrigin.y;
        const h = Math.max(0.5, Math.abs(fy));
        fissureCol.position.set(fx, -h / 2, 0.25);
        fissureCol.scale.set(1, h, 1);

        mudSlick.position.set(fx, 0.08, 0.25);
        const slickScale = 0.85 + Math.sin(timeSec * 3.0) * 0.12;
        mudSlick.scale.set(slickScale, slickScale, 1);

        for (let i = 0; i < VFX_COUNT; i++) {
          const bs = bubbleSeeds[i];
          const life = (timeSec * bs.spd + bs.phase) % 1.0;
          dummy.position.set(
            fx + Math.cos(bs.ang + timeSec * 1.2) * bs.r * (0.6 + life * 1.1),
            0.15 + life * 3.2,
            0.25 + Math.sin(bs.ang + timeSec * 1.2) * bs.r * (0.6 + life * 1.1)
          );
          const sc = 0.45 + (1 - life) * 0.9;
          dummy.scale.set(sc, sc, sc);
          dummy.updateMatrix();
          bubbleInst.setMatrixAt(i, dummy.matrix);
        }
        bubbleInst.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
