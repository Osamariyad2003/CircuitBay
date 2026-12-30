"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

export interface PcPreview3DProps {
  selectedSlots: Record<string, boolean>;
  isAr?: boolean;
}

export function PcPreview3D({ selectedSlots, isAr = false }: PcPreview3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const partsRef = useRef<Record<string, THREE.Object3D>>({});

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 380;

    // 1. Renderer with ACES Filmic tone mapping & soft shadows
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // 2. Scene & procedural studio environment (HDR-like reflections with no external files)
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0e14);
    scene.fog = new THREE.Fog(0x0b0e14, 10, 24);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmrem.dispose();

    // 3. Camera & damped OrbitControls
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(2.2, 2.9, 7.6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.target.set(-0.9, 0.85, 0.1);
    controls.minDistance = 3.2;
    controls.maxDistance = 13;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.update();

    // 4. Three-point lighting
    const hemiLight = new THREE.HemisphereLight(0xcfe4ff, 0x1a1f2c, 0.55);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(5, 8, 6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.1);
    rimLight.position.set(-5, 4, -5);
    scene.add(rimLight);

    // 5. Selective Bloom Post-Processing
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.45, 0.4, 1.0);
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());

    // 6. Ground plane with soft shadow (below the desk)
    const floorY = -1.4;
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(12, 64),
      new THREE.MeshStandardMaterial({ color: 0x0f141e, roughness: 0.85, metalness: 0.1 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = floorY;
    floor.receiveShadow = true;
    scene.add(floor);

    const grid = new THREE.GridHelper(16, 32, 0x1e293b, 0x141b26);
    grid.position.y = floorY + 0.002;
    scene.add(grid);

    // Shared PBR Materials
    const brushedMetal = new THREE.MeshStandardMaterial({
      color: 0x222834,
      metalness: 0.85,
      roughness: 0.28,
    });
    const darkAluminum = new THREE.MeshStandardMaterial({
      color: 0x141923,
      metalness: 0.75,
      roughness: 0.38,
    });
    const pcbMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      metalness: 0.15,
      roughness: 0.62,
    });
    const copperMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      metalness: 0.92,
      roughness: 0.22,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.14,
      roughness: 0.06,
      metalness: 0.05,
      ior: 1.5,
      side: THREE.DoubleSide,
    });
    const cyanGlow = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    });
    const violetGlow = new THREE.MeshStandardMaterial({
      color: 0xa78bfa,
      emissive: 0xa78bfa,
      emissiveIntensity: 1.9,
      roughness: 0.2,
    });

    const rig = new THREE.Group();
    scene.add(rig);

    // --- Desk Setup (desktop surface at y = 0, legs down to floorY) ---
    const deskGroup = new THREE.Group();
    const deskMat = new THREE.MeshStandardMaterial({
      color: 0x1b212c,
      roughness: 0.55,
      metalness: 0.15,
    });
    const tabletop = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.12, 3.4), deskMat);
    tabletop.position.set(-1.15, -0.06, 0.2);
    tabletop.castShadow = true;
    tabletop.receiveShadow = true;
    deskGroup.add(tabletop);

    const legGeo = new THREE.BoxGeometry(0.12, Math.abs(floorY) - 0.12, 0.12);
    const legPositions: [number, number][] = [
      [-4.1, -1.25],
      [1.8, -1.25],
      [-4.1, 1.65],
      [1.8, 1.65],
    ];
    legPositions.forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, brushedMetal);
      leg.position.set(lx, floorY + (Math.abs(floorY) - 0.12) / 2, lz);
      leg.castShadow = true;
      deskGroup.add(leg);
    });

    // Extended desk mat
    const matMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.015, 1.05),
      new THREE.MeshStandardMaterial({ color: 0x11151d, roughness: 0.92, metalness: 0.05 })
    );
    matMesh.position.set(-2.35, 0.008, 1.05);
    matMesh.receiveShadow = true;
    deskGroup.add(matMesh);

    // Mechanical keyboard
    const keyboardGroup = new THREE.Group();
    const keyboard = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.06, 0.45), darkAluminum);
    keyboard.position.set(-2.6, 0.045, 1.1);
    keyboard.castShadow = true;
    keyboardGroup.add(keyboard);
    const kbGlow = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.015, 0.36), cyanGlow);
    kbGlow.position.set(-2.6, 0.072, 1.1);
    keyboardGroup.add(kbGlow);
    deskGroup.add(keyboardGroup);

    // Gaming mouse
    const mouseGroup = new THREE.Group();
    const mouse = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.34), darkAluminum);
    mouse.position.set(-1.5, 0.045, 1.1);
    mouse.castShadow = true;
    mouseGroup.add(mouse);
    const mouseGlow = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.01, 0.12), violetGlow);
    mouseGlow.position.set(-1.5, 0.076, 1.15);
    mouseGroup.add(mouseGlow);
    deskGroup.add(mouseGroup);

    scene.add(deskGroup);

    // --- PC Case (always visible as base frame, solid when selected) ---
    const caseGroup = new THREE.Group();
    const basePlate = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 2.8), darkAluminum);
    basePlate.position.set(0, 0.06, 0);
    basePlate.castShadow = true;
    basePlate.receiveShadow = true;
    caseGroup.add(basePlate);

    const topPlate = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 2.8), darkAluminum);
    topPlate.position.set(0, 2.66, 0);
    topPlate.castShadow = true;
    caseGroup.add(topPlate);

    const backPanel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.6, 2.8), brushedMetal);
    backPanel.position.set(-0.71, 1.36, 0);
    backPanel.castShadow = true;
    backPanel.receiveShadow = true;
    caseGroup.add(backPanel);

    const frontBezel = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.6, 0.12), darkAluminum);
    frontBezel.position.set(0, 1.36, 1.34);
    frontBezel.castShadow = true;
    caseGroup.add(frontBezel);

    const rearWall = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.6, 0.08), brushedMetal);
    rearWall.position.set(0, 1.36, -1.36);
    rearWall.castShadow = true;
    caseGroup.add(rearWall);

    const glassSide = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.52), glassMat);
    glassSide.position.set(0.75, 1.36, 0);
    glassSide.rotation.y = Math.PI / 2;
    caseGroup.add(glassSide);

    // Front vertical RGB strip
    const frontStrip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.2, 0.03), cyanGlow);
    frontStrip.position.set(0.68, 1.36, 1.41);
    caseGroup.add(frontStrip);

    // Case feet
    const footGeo = new THREE.CylinderGeometry(0.1, 0.12, 0.08, 16);
    [
      [-0.55, 0.04, -1.1],
      [0.55, 0.04, -1.1],
      [-0.55, 0.04, 1.1],
      [0.55, 0.04, 1.1],
    ].forEach(([x, y, z]) => {
      const foot = new THREE.Mesh(footGeo, brushedMetal);
      foot.position.set(x, y, z);
      foot.castShadow = true;
      caseGroup.add(foot);
    });

    rig.add(caseGroup);

    // --- Motherboard ---
    const moboGroup = new THREE.Group();
    const moboBoard = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.75, 1.45), pcbMat);
    moboBoard.position.set(-0.62, 1.55, -0.35);
    moboBoard.castShadow = true;
    moboGroup.add(moboBoard);

    const vrmHeatsink = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.55, 0.18), brushedMetal);
    vrmHeatsink.position.set(-0.54, 1.98, -0.95);
    moboGroup.add(vrmHeatsink);

    const chipsetHeatsink = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.42), darkAluminum);
    chipsetHeatsink.position.set(-0.55, 1.05, 0.1);
    moboGroup.add(chipsetHeatsink);
    rig.add(moboGroup);

    // --- CPU ---
    const cpuGroup = new THREE.Group();
    const cpuIhs = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.36, 0.36),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.2 })
    );
    cpuIhs.position.set(-0.56, 1.92, -0.45);
    cpuGroup.add(cpuIhs);
    rig.add(cpuGroup);

    // --- CPU Cooler ---
    const coolerGroup = new THREE.Group();
    const coolerTower = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.62, 0.42), brushedMetal);
    coolerTower.position.set(-0.28, 1.92, -0.45);
    coolerTower.castShadow = true;
    coolerGroup.add(coolerTower);

    const coolerRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.018, 12, 32), cyanGlow);
    coolerRing.position.set(0.01, 1.92, -0.45);
    coolerRing.rotation.y = Math.PI / 2;
    coolerGroup.add(coolerRing);
    rig.add(coolerGroup);

    // --- RAM Sticks ---
    const ramGroup = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const stick = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.62, 0.045), darkAluminum);
      stick.position.set(-0.47, 1.92, -0.02 + i * 0.085);
      ramGroup.add(stick);
      const rgbTop = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.035, 0.04), violetGlow);
      rgbTop.position.set(-0.47, 2.24, -0.02 + i * 0.085);
      ramGroup.add(rgbTop);
    }
    rig.add(ramGroup);

    // --- GPU ---
    const gpuGroup = new THREE.Group();
    const gpuShroud = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.26, 1.85), brushedMetal);
    gpuShroud.position.set(-0.2, 1.24, -0.15);
    gpuShroud.castShadow = true;
    gpuGroup.add(gpuShroud);

    const gpuBackplate = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.03, 1.83), darkAluminum);
    gpuBackplate.position.set(-0.2, 1.385, -0.15);
    gpuGroup.add(gpuBackplate);

    const gpuStrip = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.035, 1.45), cyanGlow);
    gpuStrip.position.set(0.2, 1.28, -0.15);
    gpuGroup.add(gpuStrip);

    const heatpipe = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.5, 12), copperMat);
    heatpipe.rotation.x = Math.PI / 2;
    heatpipe.position.set(0.18, 1.15, -0.15);
    gpuGroup.add(heatpipe);
    rig.add(gpuGroup);

    // --- Storage (NVMe SSD) ---
    const storageGroup = new THREE.Group();
    const ssd = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.62), darkAluminum);
    ssd.position.set(-0.56, 1.52, -0.1);
    storageGroup.add(ssd);
    const ssdLabel = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.08, 0.3), copperMat);
    ssdLabel.position.set(-0.53, 1.52, -0.1);
    storageGroup.add(ssdLabel);
    rig.add(storageGroup);

    // --- PSU Shroud ---
    const psuGroup = new THREE.Group();
    const psuBox = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.52, 1.05), darkAluminum);
    psuBox.position.set(-0.1, 0.38, -0.78);
    psuBox.castShadow = true;
    psuGroup.add(psuBox);

    const psuAccent = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.06, 0.4), cyanGlow);
    psuAccent.position.set(0.5, 0.38, -0.78);
    psuGroup.add(psuAccent);
    rig.add(psuGroup);

    // --- Animated front intake fans ---
    const fans: THREE.Object3D[] = [];
    const fanGeo = new THREE.TorusGeometry(0.32, 0.028, 12, 32);
    [0.75, 1.45, 2.15].forEach((y) => {
      const fanGroup = new THREE.Group();
      fanGroup.position.set(0, y, 1.24);
      const ring = new THREE.Mesh(fanGeo, cyanGlow);
      fanGroup.add(ring);

      const bladeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.5 });
      for (let b = 0; b < 5; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.02), bladeMat);
        blade.rotation.z = (b * Math.PI * 2) / 5;
        blade.position.set(Math.cos((b * Math.PI * 2) / 5) * 0.14, Math.sin((b * Math.PI * 2) / 5) * 0.14, 0);
        fanGroup.add(blade);
      }
      rig.add(fanGroup);
      fans.push(fanGroup);
    });

    // --- Monitor (positioned to the left of the PC case) ---
    const monitorGroup = new THREE.Group();
    monitorGroup.position.set(-2.55, 0, 0.1);
    monitorGroup.rotation.y = 0.28;

    const standBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.65), darkAluminum);
    standBase.position.set(0, 0.03, 0);
    standBase.castShadow = true;
    standBase.receiveShadow = true;
    monitorGroup.add(standBase);

    const standNeck = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.1), brushedMetal);
    standNeck.position.set(0, 0.5, -0.18);
    standNeck.castShadow = true;
    monitorGroup.add(standNeck);

    const screenBezel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.5, 0.08), darkAluminum);
    screenBezel.position.set(0, 1.45, -0.08);
    screenBezel.castShadow = true;
    monitorGroup.add(screenBezel);

    const screenDisplay = new THREE.Mesh(
      new THREE.PlaneGeometry(2.44, 1.34),
      new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x1d4ed8,
        emissiveIntensity: 0.95,
        roughness: 0.18,
        metalness: 0.2,
      })
    );
    screenDisplay.position.set(0, 1.45, -0.038);
    monitorGroup.add(screenDisplay);

    const rearGlow = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.04, 0.02), cyanGlow);
    rearGlow.position.set(0, 1.45, -0.13);
    monitorGroup.add(rearGlow);

    rig.add(monitorGroup);

    partsRef.current = {
      case: caseGroup,
      mobo: moboGroup,
      cpu: cpuGroup,
      cooler: coolerGroup,
      ram: ramGroup,
      gpu: gpuGroup,
      storage: storageGroup,
      psu: psuGroup,
      monitor: monitorGroup,
      keyboard: keyboardGroup,
      mouse: mouseGroup,
    };

    // Sync initial visibility
    Object.entries(partsRef.current).forEach(([key, obj]) => {
      if (key === "case") return;
      obj.visible = Boolean(selectedSlots[key]);
    });

    // Resize observer
    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 380;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h);
      bloomPass.setSize(w, h);
    });
    ro.observe(container);

    // Animation loop
    let animId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      animId = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      const elapsed = clock.elapsedTime;

      fans.forEach((fan, idx) => {
        fan.rotation.z -= delta * (2.6 + idx * 0.15);
      });
      cyanGlow.emissiveIntensity = 1.9 + Math.sin(elapsed * 2.2) * 0.35;
      violetGlow.emissiveIntensity = 1.65 + Math.cos(elapsed * 2.6) * 0.35;

      controls.update();
      composer.render();
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
      controls.dispose();
      envTexture.dispose();
      composer.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    Object.entries(partsRef.current).forEach(([key, obj]) => {
      if (key === "case") return;
      obj.visible = Boolean(selectedSlots[key]);
    });
  }, [selectedSlots]);

  return (
    <div className="relative mt-6 overflow-hidden rounded-xl border border-zinc-800 bg-[#0b0e14] shadow-xl">
      <div ref={containerRef} className="h-[340px] w-full sm:h-[400px]" />
      <div className="pointer-events-none absolute top-3 start-3 rounded-md border border-white/10 bg-black/50 px-2.5 py-1 text-xs font-medium text-zinc-200 backdrop-blur">
        {isAr ? "معاينة ثلاثية الأبعاد تفاعلية" : "Interactive 3D Preview"}
      </div>
      <div className="pointer-events-none absolute bottom-3 end-3 rounded-md border border-white/10 bg-black/50 px-2.5 py-1 text-[11px] text-zinc-300 backdrop-blur">
        {isAr ? "اسحب للدوران • مرر للتكبير" : "Drag to orbit • Scroll to zoom"}
      </div>
    </div>
  );
}
