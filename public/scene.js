function createFloatingScene(width, height) { // 建立 Three.js 漂浮島場景與控制介面
  const scene = new THREE.Scene(); // 建立三維場景容器
  scene.background = new THREE.Color(0x3b687c); // 設定深藍綠色遠景以襯托海面
  scene.fog = new THREE.Fog(0x517888, 65, 145); // 以沉穩霧色融合遠方海面與小島

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 180); // 建立透視攝影機
  let cameraAzimuth = Math.atan2(24, 14); // 儲存攝影機初始右上方水平環繞角度
  let cameraElevation = THREE.MathUtils.radToDeg(Math.atan2(22, Math.sqrt(18 * 18 + 24 * 24))); // 儲存攝影機初始俯視角度

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false }); // 建立抗鋸齒 WebGL 畫布
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7)); // 控制畫面像素密度
  renderer.setSize(width, height); // 設定渲染畫布大小
  renderer.shadowMap.enabled = true; // 啟用柔和陰影
  renderer.shadowMap.type = THREE.PCFSoftShadowMap; // 使用柔化的陰影過濾方式
  renderer.outputEncoding = THREE.sRGBEncoding; // 以標準 sRGB 色彩空間輸出
  renderer.domElement.className = "three-canvas"; // 指定 3D 畫布專用堆疊樣式
  renderer.domElement.setAttribute("aria-hidden", "true"); // 避免輔助工具朗讀裝飾畫布
  document.body.appendChild(renderer.domElement); // 將 3D 畫布放入網頁

  const ambient = new THREE.HemisphereLight(0xc9e3eb, 0x43583d, 0.54); // 建立柔和且保留明暗層次的天空環境光
  scene.add(ambient); // 將環境光加入場景

  const sun = new THREE.DirectionalLight(0xffe6c2, 0.84); // 建立柔和的右上方暖色陽光
  sun.position.set(12, 23, 12); // 設定陽光照射方向
  sun.castShadow = true; // 讓陽光產生陰影
  sun.shadow.mapSize.set(2048, 2048); // 提升陰影貼圖品質
  sun.shadow.camera.left = -24; // 設定陰影攝影機左界
  sun.shadow.camera.right = 24; // 設定陰影攝影機右界
  sun.shadow.camera.top = 24; // 設定陰影攝影機上界
  sun.shadow.camera.bottom = -24; // 設定陰影攝影機下界
  sun.shadow.bias = -0.00035; // 減少陰影表面瑕疵
  sun.shadow.radius = 5; // 柔化陰影邊緣
  scene.add(sun); // 將陽光加入場景

  const waterGeometry = new THREE.PlaneGeometry(240, 240, 192, 192); // 建立覆蓋遠景且細緻可變形的海面
  waterGeometry.rotateX(-Math.PI / 2); // 將水平幾何平面轉為海面
  const waterMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.32,
    metalness: 0.16,
    clearcoat: 0.82,
    clearcoatRoughness: 0.2,
    flatShading: false
  });
  const water = new THREE.Mesh(waterGeometry, waterMaterial); // 建立海面網格
  water.position.y = -0.45; // 將海面置於浮島下方並保留波浪起伏空間
  water.receiveShadow = true; // 讓海面接收物件陰影
  scene.add(water); // 將海面加入場景

  const waterBase = waterGeometry.attributes.position.array.slice(); // 儲存初始海面頂點位置
  const waterColors = new Float32Array(waterBase.length); // 建立會隨波峰變色的水面頂點色彩
  waterGeometry.setAttribute("color", new THREE.BufferAttribute(waterColors, 3)); // 將頂點色彩套用至水面幾何
  const waterDeepColor = new THREE.Color(0x0a70b5); // 設定海浪低處的明亮飽和藍色
  const waterCrestColor = new THREE.Color(0x269bdd); // 設定海浪高處的鮮明天藍色
  const jumpingFish = []; // 儲存會在海面隨機躍出的魚群

  const mats = {
    grass: new THREE.MeshStandardMaterial({ color: 0x36a84b, roughness: 0.94, flatShading: true }),
    soil: new THREE.MeshStandardMaterial({ color: 0x78502e, roughness: 0.95, flatShading: true }),
    stripeYellow: new THREE.MeshStandardMaterial({ color: 0xffc51f, roughness: 0.82, flatShading: true }),
    stripeBlack: new THREE.MeshStandardMaterial({ color: 0x293340, roughness: 0.85, flatShading: true }),
    wood: new THREE.MeshStandardMaterial({ color: 0xa85d2b, roughness: 0.88, flatShading: true }),
    darkWood: new THREE.MeshStandardMaterial({ color: 0x61452f, roughness: 0.9, flatShading: true }),
    green: new THREE.MeshStandardMaterial({ color: 0x16833a, roughness: 0.9, flatShading: true }),
    lime: new THREE.MeshStandardMaterial({ color: 0x79c52e, roughness: 0.9, flatShading: true }),
    purple: new THREE.MeshStandardMaterial({ color: 0x8744c4, roughness: 0.9, flatShading: true }),
    backgroundGrass: new THREE.MeshStandardMaterial({ color: 0x478f69, roughness: 0.96, flatShading: true }),
    backgroundRock: new THREE.MeshStandardMaterial({ color: 0x596f78, roughness: 0.95, flatShading: true }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x785034, roughness: 0.96, flatShading: true }),
    pathStone: new THREE.MeshStandardMaterial({ color: 0x8999a0, roughness: 0.94, flatShading: true }),
    white: new THREE.MeshStandardMaterial({ color: 0xf6f5e9, roughness: 0.78, flatShading: true }),
    metal: new THREE.MeshStandardMaterial({ color: 0x46525b, roughness: 0.58, metalness: 0.35, flatShading: true }),
    lamp: new THREE.MeshStandardMaterial({ color: 0xffe6a1, emissive: 0xffd773, emissiveIntensity: 0.42, flatShading: true }),
    crownGold: new THREE.MeshStandardMaterial({ color: 0xffd23f, roughness: 0.35, metalness: 0.55, emissive: 0xffb300, emissiveIntensity: 0.25, flatShading: true })
  };

  // 0: 左島, 1: 中央島, 2: 右島, 3: 北島, 4: 南島
  const platforms = [
    { x: -13.6, z: 0, size: 8.4, h: 1.05, color: 0x36a84b },
    { x: 0, z: 0, size: 13.2, h: 1.25, color: 0x36a84b },
    { x: 13.6, z: 0, size: 8.4, h: 1.05, color: 0x36a84b },
    { x: 0, z: -13.6, size: 8.4, h: 1.05, color: 0x36a84b },
    { x: 0, z: 13.6, size: 8.4, h: 1.05, color: 0x36a84b }
  ];

  const bridgeLinks = [
    { from: 0, to: 1, fromPoint: [-9.4, 0], toPoint: [-6.6, 0] },
    { from: 1, to: 2, fromPoint: [6.6, 0], toPoint: [9.4, 0] },
    { from: 1, to: 3, fromPoint: [0, -6.6], toPoint: [0, -9.4] },
    { from: 1, to: 4, fromPoint: [0, 6.6], toPoint: [0, 9.4] }
  ];

  const stamps = [
    { id: 0, number: "01", name: "左島樹蔭", description: "走訪左側休憩島，在多面體樹木旁留下探索紀錄。", question: "桌球發球時，球離開手掌後，至少要往上拋多高才合規？", choices: ["10 公分", "16 公分", "25 公分"], answer: 1, explanation: "規定至少要往上拋 16 公分（大概跟球網差不多高），不能直接拿在手上平平推出去。", x: -10.5, z: 2.8, platform: 0, radius: 0.85, stamped: false, marker: null },
    { id: 1, number: "02", name: "桌球主場", description: "來到中央桌球場，欣賞藍色球桌、球網與計分牌。", question: "單打平常每 2 分換一個人發球；打到 10：10 後，接下來幾球換一次發球？", choices: ["每 2 球換一次", "每 1 球輪流換一次", "領先後一直發到結束"], answer: 1, explanation: "到了 10：10 關鍵時刻，就會改成每人輪流發 1 球，直到其中一個人贏對手 2 分才拿下這局。", x: -3.55, z: 3.55, platform: 1, radius: 0.85, stamped: false, marker: null },
    { id: 2, number: "03", name: "右島花園", description: "沿著花叢步道欣賞花園，探索樹木與休憩長椅。", question: "比賽用球拍兩面必須一面是黑色，另一面現在可以是什麼顏色？", choices: ["紅、粉紅、綠、藍、紫等亮色", "只能選白色或橘色", "只能選紅色"], answer: 0, explanation: "除了傳統紅色，粉紅、綠、藍、紫等亮色膠皮也可以用；白色或橘色會跟球混淆，因此不行。", x: 10.5, z: -2.7, platform: 2, radius: 0.85, stamped: false, marker: null },
    { id: 3, number: "04", name: "北島步道", description: "沿著石頭步道穿過北側黃色橋梁，走進海面上的樹蔭小島。", question: "球打到球桌最外緣的白色邊線，或打到桌側的垂直木板，哪個算有效？", choices: ["兩個都算得分", "擦邊線有效，打到側面出界", "兩個都算出界"], answer: 1, explanation: "白色邊線算桌面的一部分，擦到仍有效；打到桌側垂直面就是出界，會失分。", x: 0.65, z: -11.6, platform: 3, radius: 0.85, stamped: false, marker: null },
    { id: 4, number: "05", name: "南島海景", description: "漫步南側海景島，探索海景步道與島上風光。", question: "雙打發球時，球必須從哪裡發到哪裡才算正確？", choices: ["自己的右半邊斜發到對方右半邊", "自己的左半邊直發到對方左半邊", "對方桌子的任一邊都可以"], answer: 0, explanation: "雙打發球要走斜對角線，先落在自己右半邊，再落在對方右半邊；壓到中線也算正確。", x: -1.35, z: 12.3, platform: 4, radius: 0.85, stamped: false, marker: null },
    { id: 5, number: "06", name: "中央球場挑戰", description: "回到中央球場，完成最後一題桌球知識挑戰。", question: "桌球比賽中，一局通常打到幾分，且要領先幾分才算獲勝？", choices: ["先得 11 分並領先至少 2 分", "先得 21 分並領先 1 分", "先得 15 分並領先 3 分"], answer: 0, explanation: "標準一局先得 11 分者獲勝；若雙方都到 10 分，則需領先 2 分才能勝出。", x: 4.8, z: 0, platform: 1, radius: 0.85, stamped: false, marker: null }
  ];

  let activeQuizStampId = null;
  let quizFeedback = "";
  let lastAnswer = null;

  const walkableSurfaces = [];
  const playerBlockers = [];
  const boats = [];
  const tableTennisPlayers = [];
  const rallyBall = { mesh: null, phase: 0 };
  const remotePlayerMeshes = new Map();
  const playerRadius = 0.28;
  const playerSpeed = 6.5;

  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  const projectedVec = new THREE.Vector3();

  function isValidWalkable(x, z) {
    for (let i = 0; i < platforms.length; i += 1) {
      const p = platforms[i];
      const half = p.size / 2 - 0.12;
      if (Math.abs(x - p.x) <= half && Math.abs(z - p.z) <= half) {
        return true;
      }
    }
    if (x >= -9.85 && x <= -6.2 && Math.abs(z) <= 0.78) return true;
    if (x >= 6.2 && x <= 9.85 && Math.abs(z) <= 0.78) return true;
    if (Math.abs(x) <= 0.78 && z >= -9.85 && z <= -6.2) return true;
    if (Math.abs(x) <= 0.78 && z >= 6.2 && z <= 9.85) return true;
    return false;
  }

  function getSurfaceYAt(x, z) {
    for (let i = 0; i < platforms.length; i += 1) {
      const p = platforms[i];
      const half = p.size / 2 + 0.15;
      if (Math.abs(x - p.x) <= half && Math.abs(z - p.z) <= half) {
        return p.h + 0.16;
      }
    }
    if (Math.abs(z) <= 0.85 && Math.abs(x) >= 6.1 && Math.abs(x) <= 9.95) {
      return 1.16 + 0.19;
    }
    if (Math.abs(x) <= 0.85 && Math.abs(z) >= 6.1 && Math.abs(z) <= 9.95) {
      return 1.16 + 0.19;
    }
    return platforms[1].h + 0.16;
  }

  function collidesWithBlocker(px, pz) {
    for (let i = 0; i < playerBlockers.length; i += 1) {
      const b = playerBlockers[i];
      if (b.type === "circle") {
        if (Math.hypot(px - b.x, pz - b.z) < playerRadius + b.radius) return true;
      } else if (b.type === "box") {
        const cos = Math.cos(-b.rotation);
        const sin = Math.sin(-b.rotation);
        const dx = px - b.x;
        const dz = pz - b.z;
        const lx = dx * cos - dz * sin;
        const lz = dx * sin + dz * cos;
        if (Math.abs(lx) < b.halfX + playerRadius && Math.abs(lz) < b.halfZ + playerRadius) return true;
      }
    }
    return false;
  }

  function canStandAt(x, z) {
    return isValidWalkable(x, z) && !collidesWithBlocker(x, z);
  }

  function findNearestStandable(targetX, targetZ) {
    if (canStandAt(targetX, targetZ)) return { x: targetX, z: targetZ };
    for (let r = 0.25; r <= 3.0; r += 0.25) {
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 12) {
        const nx = targetX + Math.cos(a) * r;
        const nz = targetZ + Math.sin(a) * r;
        if (canStandAt(nx, nz)) return { x: nx, z: nz };
      }
    }
    return { x: 0, z: 0 };
  }

  function buildWaypointsTo(targetX, targetZ, targetPlatform) {
    const safeTarget = findNearestStandable(targetX, targetZ);
    const waypoints = [];

    let curPlat = -1;
    for (let i = 0; i < platforms.length; i += 1) {
      const p = platforms[i];
      if (Math.abs(playerState.x - p.x) <= p.size / 2 + 0.2 && Math.abs(playerState.z - p.z) <= p.size / 2 + 0.2) {
        curPlat = i;
        break;
      }
    }

    if (curPlat === 1 && targetPlatform !== undefined && targetPlatform !== 1) {
      if (targetPlatform === 0) waypoints.push({ x: -5.8, z: 0 }, { x: -10.2, z: 0 });
      else if (targetPlatform === 2) waypoints.push({ x: 5.8, z: 0 }, { x: 10.2, z: 0 });
      else if (targetPlatform === 3) waypoints.push({ x: 0, z: -5.8 }, { x: 0, z: -10.4 });
      else if (targetPlatform === 4) waypoints.push({ x: 0, z: 5.8 }, { x: 0, z: 10.2 });
    } else if (curPlat !== -1 && curPlat !== 1 && targetPlatform !== curPlat) {
      if (curPlat === 0) waypoints.push({ x: -10.2, z: 0 }, { x: -5.8, z: 0 });
      if (curPlat === 2) waypoints.push({ x: 10.2, z: 0 }, { x: 5.8, z: 0 });
      if (curPlat === 3) waypoints.push({ x: 0, z: -10.4 }, { x: 0, z: -5.8 });
      if (curPlat === 4) waypoints.push({ x: 0, z: 10.2 }, { x: 0, z: 5.8 });

      if (targetPlatform === 0) waypoints.push({ x: -5.8, z: 0 }, { x: -10.2, z: 0 });
      if (targetPlatform === 2) waypoints.push({ x: 5.8, z: 0 }, { x: 10.2, z: 0 });
      if (targetPlatform === 3) waypoints.push({ x: 0, z: -5.8 }, { x: 0, z: -10.4 });
      if (targetPlatform === 4) waypoints.push({ x: 0, z: 5.8 }, { x: 0, z: 10.2 });
    }

    waypoints.push(safeTarget);
    return waypoints;
  }

  function box(parent, size, material, position, rotation) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), material);
    mesh.position.set(position[0], position[1], position[2]);
    if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function cylinder(parent, radiusTop, radiusBottom, heightValue, material, position, sides) {
    const geometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, heightValue, sides || 7, 1);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(position[0], position[1], position[2]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function capsule(parent, radius, cylinderLength, material, position, rotation) {
    const group = new THREE.Group();
    group.position.set(position[0], position[1], position[2]);
    if (rotation) group.rotation.set(rotation[0], rotation[1], rotation[2]);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, cylinderLength, 8), material);
    core.castShadow = true;
    core.receiveShadow = true;
    group.add(core);
    const capGeometry = new THREE.SphereGeometry(radius, 8, 6);
    const topCap = new THREE.Mesh(capGeometry, material);
    topCap.position.y = cylinderLength / 2;
    topCap.castShadow = true;
    group.add(topCap);
    const bottomCap = new THREE.Mesh(capGeometry, material);
    bottomCap.position.y = -cylinderLength / 2;
    bottomCap.castShadow = true;
    group.add(bottomCap);
    parent.add(group);
    return group;
  }

  function addPlayerCircleBlocker(x, z, radius, platformIndex) {
    const blocker = { type: "circle", x: x, z: z, radius: radius, platform: platformIndex };
    playerBlockers.push(blocker);
    return blocker;
  }

  function addPlayerBoxBlocker(x, z, halfX, halfZ, rotation, platformIndex) {
    playerBlockers.push({ type: "box", x: x, z: z, halfX: halfX, halfZ: halfZ, rotation: rotation || 0, platform: platformIndex });
  }

  function addPlatformRailings(group, platform, platformIndex) {
    const half = platform.size / 2;
    const openingWidth = 2.0;
    const openings = { north: [], south: [], east: [], west: [] };
    bridgeLinks.forEach((link) => {
      const point = link.from === platformIndex ? link.fromPoint : link.to === platformIndex ? link.toPoint : null;
      if (!point) return;
      const localX = point[0] - platform.x;
      const localZ = point[1] - platform.z;
      const side = Math.abs(localX) > Math.abs(localZ) ? (localX < 0 ? "west" : "east") : (localZ < 0 ? "north" : "south");
      openings[side].push(side === "north" || side === "south" ? localX : localZ);
    });
    const sides = [
      { name: "north", axis: "x", fixed: -half },
      { name: "south", axis: "x", fixed: half },
      { name: "west", axis: "z", fixed: -half },
      { name: "east", axis: "z", fixed: half }
    ];
    sides.forEach((side) => {
      const segments = [];
      let cursor = -half;
      openings[side.name].sort((first, second) => first - second).forEach((center) => {
        const gapStart = Math.max(-half, center - openingWidth / 2);
        const gapEnd = Math.min(half, center + openingWidth / 2);
        if (gapStart > cursor + 0.08) segments.push([cursor, gapStart]);
        cursor = Math.max(cursor, gapEnd);
      });
      if (cursor < half - 0.08) segments.push([cursor, half]);
      segments.forEach((segment) => {
        const positions = [segment[0]];
        for (let position = segment[0] + 1.25; position < segment[1] - 0.1; position += 1.25) positions.push(position);
        positions.push(segment[1]);
        positions.forEach((position) => {
          const x = side.axis === "x" ? position : side.fixed;
          const z = side.axis === "x" ? side.fixed : position;
          box(group, [0.13, 0.82, 0.13], mats.stripeYellow, [x, 0.56, z]);
        });
        for (let index = 0; index < positions.length - 1; index += 1) {
          const start = positions[index];
          const end = positions[index + 1];
          const center = (start + end) / 2;
          const length = end - start;
          const x = side.axis === "x" ? center : side.fixed;
          const z = side.axis === "x" ? side.fixed : center;
          const topSize = side.axis === "x" ? [length, 0.13, 0.13] : [0.13, 0.13, length];
          const lowerSize = side.axis === "x" ? [length, 0.07, 0.07] : [0.07, 0.07, length];
          box(group, topSize, mats.stripeYellow, [x, 0.94, z]);
          box(group, lowerSize, mats.white, [x, 0.66, z]);
        }
      });
    });
  }

  function addStripedPlatform(platform, platformIndex) {
    const group = new THREE.Group();
    group.position.set(platform.x, platform.h, platform.z);
    scene.add(group);
    box(group, [platform.size, 0.72, platform.size], mats.soil, [0, -0.36, 0]);
    const grass = box(group, [platform.size + 0.12, 0.17, platform.size + 0.12], mats.grass, [0, 0.07, 0]);
    grass.userData.platformIndex = platformIndex;
    walkableSurfaces.push(grass);
    const half = platform.size / 2;
    const stripeMaterial = [mats.stripeYellow, mats.stripeBlack];
    for (let x = -half + 0.22, index = 0; x < half - 0.12; x += 0.72, index += 1) {
      box(group, [0.34, 0.72, 0.05], stripeMaterial[index % 2], [x, -0.36, half + 0.035], [0, 0, -0.56]);
    }
    for (let z = -half + 0.22, index = 0; z < half - 0.12; z += 0.72, index += 1) {
      box(group, [0.05, 0.72, 0.34], stripeMaterial[index % 2], [half + 0.035, -0.36, z], [0, 0.56, 0]);
      box(group, [0.05, 0.72, 0.34], stripeMaterial[index % 2], [-half - 0.035, -0.36, z], [0, 0.56, 0]);
    }
    addPlatformRailings(group, platform, platformIndex);
  }

  function addBridge(startPoint, endPoint, y, bridgeIndex) {
    const group = new THREE.Group();
    const deltaX = endPoint[0] - startPoint[0];
    const deltaZ = endPoint[1] - startPoint[1];
    const length = Math.hypot(deltaX, deltaZ);
    group.position.set((startPoint[0] + endPoint[0]) / 2, y, (startPoint[1] + endPoint[1]) / 2);
    group.rotation.y = Math.atan2(-deltaZ, deltaX);
    scene.add(group);
    box(group, [length + 0.8, 0.18, 1.36], mats.darkWood, [0, 0, 0]);
    const deck = box(group, [length + 0.7, 0.12, 1.2], mats.wood, [0, 0.13, 0]);
    deck.userData.bridgeIndex = bridgeIndex;
    walkableSurfaces.push(deck);
    for (const side of [-1, 1]) {
      box(group, [length + 0.3, 0.12, 0.12], mats.stripeYellow, [0, 0.92, side * 0.64]);
      box(group, [length + 0.25, 0.08, 0.08], mats.white, [0, 0.74, side * 0.64]);
      for (let x = -length / 2 + 0.25; x < length / 2; x += 0.68) {
        box(group, [0.12, 0.74, 0.12], mats.stripeYellow, [x, 0.49, side * 0.64]);
      }
    }
  }

  function createStampMarkers() {
    stamps.forEach((stamp) => {
      const platform = platforms[stamp.platform];
      const group = new THREE.Group();
      group.position.set(stamp.x, platform.h + 0.16, stamp.z);
      const fillMaterial = new THREE.MeshBasicMaterial({
        color: 0xffaa45,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const fill = new THREE.Mesh(new THREE.CircleGeometry(0.55, 28), fillMaterial);
      fill.rotation.x = -Math.PI / 2;
      fill.position.y = 0.008;
      fill.renderOrder = 2;
      group.add(fill);

      const ringMaterial = new THREE.MeshBasicMaterial({ color: 0xff8a26, side: THREE.DoubleSide });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.82, 32), ringMaterial);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.014;
      ring.renderOrder = 3;
      group.add(ring);

      scene.add(group);
      stamp.marker = { fill: fill, ring: ring };
    });
  }

  function addTree(x, z, platformIndex, variant) {
    const group = new THREE.Group();
    const platform = platforms[platformIndex];
    group.position.set(x, platform.h + 0.16, z);
    scene.add(group);
    addPlayerCircleBlocker(x, z, 0.58, platformIndex);
    const trunkHeight = 1.55 + variant * 0.12;
    box(group, [0.36, trunkHeight, 0.36], mats.trunk, [0, trunkHeight / 2, 0]);
    const crownMaterial = variant % 2 === 0 ? mats.green : mats.purple;
    const crowns = [
      { r: 0.78, p: [-0.38, trunkHeight + 0.05, 0.02] },
      { r: 1.02, p: [0.34, trunkHeight + 0.2, 0.05] },
      { r: 0.7, p: [-0.02, trunkHeight + 0.92, -0.08] }
    ];
    crowns.forEach((crown, index) => {
      const shade = index === 1 ? crownMaterial : index === 0 ? mats.lime : crownMaterial;
      const crownMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(crown.r, 0), shade);
      crownMesh.position.set(crown.p[0], crown.p[1], crown.p[2]);
      crownMesh.rotation.set(0.13 * index, 0.27 * index, 0.09 * index);
      crownMesh.castShadow = true;
      crownMesh.receiveShadow = true;
      group.add(crownMesh);
    });
  }

  function addBench(x, z, platformIndex, rotationY) {
    const group = new THREE.Group();
    const platform = platforms[platformIndex];
    group.position.set(x, platform.h + 0.17, z);
    group.rotation.y = rotationY || 0;
    scene.add(group);
    addPlayerBoxBlocker(x, z, 0.72, 0.26, rotationY || 0, platformIndex);
    for (let i = 0; i < 3; i += 1) {
      box(group, [2.05, 0.12, 0.18], mats.wood, [0, 0.55, -0.2 + i * 0.2]);
    }
    for (const xLeg of [-0.68, 0.68]) {
      box(group, [0.12, 0.52, 0.12], mats.metal, [xLeg, 0.28, 0]);
      box(group, [0.18, 0.09, 0.62], mats.metal, [xLeg, 0.08, 0]);
    }
    box(group, [2.05, 0.12, 0.14], mats.wood, [0, 0.92, -0.34], [0.08, 0, 0]);
    for (const xLeg of [-0.68, 0.68]) {
      box(group, [0.1, 0.55, 0.12], mats.metal, [xLeg, 0.77, -0.34], [0, 0, -0.16]);
    }
  }

  function addLamp(x, z, platformIndex) {
    const group = new THREE.Group();
    const platform = platforms[platformIndex];
    group.position.set(x, platform.h + 0.16, z);
    scene.add(group);
    addPlayerCircleBlocker(x, z, 0.22, platformIndex);
    cylinder(group, 0.11, 0.16, 0.16, mats.metal, [0, 0.08, 0], 7);
    cylinder(group, 0.065, 0.09, 2.8, mats.metal, [0, 1.52, 0], 7);
    box(group, [0.75, 0.12, 0.12], mats.metal, [0.28, 2.79, 0]);
    box(group, [0.38, 0.3, 0.36], mats.lamp, [0.59, 2.59, 0]);
    box(group, [0.56, 0.08, 0.52], mats.metal, [0.59, 2.77, 0]);
  }

  function addGardenFlowers() {
    const flowerColors = [0xff4f88, 0xffc72f, 0xf8f2e4, 0xb44de2, 0xff7348];
    const locations = [[11.2, -0.55], [11.25, 0.72], [12.25, 0.28], [12.55, 1.72], [13.35, 0.75], [13.55, 2.45], [11.15, 1.9], [14.05, -0.35], [14.3, 0.85]];
    locations.forEach((location, flowerIndex) => {
      const group = new THREE.Group();
      const flowerX = location[0];
      const flowerZ = location[1];
      const flowerY = platforms[2].h + 0.16;
      group.position.set(flowerX, flowerY, flowerZ);
      scene.add(group);
      cylinder(group, 0.035, 0.045, 0.48, mats.green, [0, 0.24, 0], 5);
      const centerMaterial = flowerIndex % 2 === 0 ? mats.lamp : mats.stripeYellow;
      const center = new THREE.Mesh(new THREE.IcosahedronGeometry(0.095, 0), centerMaterial);
      center.position.y = 0.52;
      center.castShadow = true;
      group.add(center);
      const petalMaterial = new THREE.MeshStandardMaterial({ color: flowerColors[flowerIndex % flowerColors.length], roughness: 0.82, flatShading: true });
      for (let petalIndex = 0; petalIndex < 5; petalIndex += 1) {
        const angle = (petalIndex * Math.PI * 2) / 5;
        const petal = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12, 0), petalMaterial);
        petal.position.set(Math.sin(angle) * 0.16, 0.51, Math.cos(angle) * 0.16);
        petal.scale.set(1, 0.72, 1.25);
        petal.castShadow = true;
        group.add(petal);
      }
      addPlayerCircleBlocker(flowerX, flowerZ, 0.24, 2);
    });
  }

  function addStonePath() {
    const stones = [[0.15, -9.72, 0.52], [0.2, -10.38, 0.48], [0.55, -10.98, 0.52], [0.88, -11.58, 0.47], [1.32, -12.15, 0.52]];
    stones.forEach((stone, stoneIndex) => {
      const pathStone = new THREE.Mesh(new THREE.DodecahedronGeometry(stone[2], 0), mats.pathStone);
      pathStone.scale.set(1.25, 0.19, 0.82);
      pathStone.position.set(stone[0], platforms[3].h + 0.22, stone[1]);
      pathStone.rotation.y = stoneIndex * 0.36;
      pathStone.castShadow = true;
      pathStone.receiveShadow = true;
      scene.add(pathStone);
    });
  }

  function addBoat(phase, radiusX, radiusZ, color) {
    const group = new THREE.Group();
    const hullMaterial = new THREE.MeshStandardMaterial({ color: color, roughness: 0.8, flatShading: true });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.32, 0.78), hullMaterial);
    hull.position.y = 0.02;
    hull.castShadow = true;
    hull.receiveShadow = true;
    group.add(hull);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.8, 4), hullMaterial);
    bow.rotation.z = -Math.PI / 2;
    bow.position.set(0.94, 0.02, 0);
    bow.castShadow = true;
    group.add(bow);
    box(group, [0.72, 0.12, 0.6], mats.wood, [-0.12, 0.24, 0]);
    box(group, [0.16, 0.3, 0.16], mats.darkWood, [-0.48, 0.31, 0]);
    const oarMaterial = new THREE.MeshStandardMaterial({ color: 0xf3cb8b, roughness: 0.84, flatShading: true });
    for (const side of [-1, 1]) {
      const oar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.055, 1.05), oarMaterial);
      oar.position.set(-0.15, 0.12, side * 0.63);
      oar.rotation.x = side * 0.08;
      oar.castShadow = true;
      group.add(oar);
    }
    scene.add(group);
    boats.push({ group: group, phase: phase, radiusX: radiusX, radiusZ: radiusZ });
  }

  function addBackgroundIsland(angle, distance, radius, variant) {
    const group = new THREE.Group();
    group.position.set(Math.sin(angle) * distance, 0, Math.cos(angle) * distance);
    scene.add(group);
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(radius, 0), mats.backgroundRock);
    rock.scale.set(1, 0.36, 0.78);
    rock.position.y = -0.28;
    rock.castShadow = true;
    rock.receiveShadow = true;
    group.add(rock);
    const grassY = -0.28 + radius * 0.36 + 0.06;
    const grass = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.76, radius * 0.88, 0.16, 7), mats.backgroundGrass);
    grass.position.y = grassY;
    grass.castShadow = true;
    grass.receiveShadow = true;
    group.add(grass);
    const treeHeight = 1.05 + (variant % 2) * 0.2;
    const treeX = variant % 2 === 0 ? -radius * 0.22 : radius * 0.22;
    cylinder(group, 0.08, 0.11, treeHeight, mats.trunk, [treeX, grassY + 0.08 + treeHeight / 2, 0], 5);
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(radius * 0.3, 0), variant % 2 === 0 ? mats.green : mats.lime);
    crown.position.set(treeX, grassY + 0.08 + treeHeight + radius * 0.22, 0);
    crown.castShadow = true;
    group.add(crown);
  }

  const fishBodyGeometry = new THREE.SphereGeometry(0.46, 10, 7);
  const fishEyeGeometry = new THREE.SphereGeometry(0.035, 6, 5);
  const fishBodyMaterial = new THREE.MeshStandardMaterial({ color: 0x8db7c2, roughness: 0.62, flatShading: true });
  const fishBellyMaterial = new THREE.MeshStandardMaterial({ color: 0xd7e3d8, roughness: 0.72, flatShading: true });
  const fishFinMaterial = new THREE.MeshStandardMaterial({ color: 0xd38b56, roughness: 0.68, flatShading: true, side: THREE.DoubleSide });
  const fishEyeMaterial = new THREE.MeshStandardMaterial({ color: 0x263e48, roughness: 0.46 });
  const fishTailGeometry = new THREE.BufferGeometry();
  fishTailGeometry.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, -0.42, 0.29, 0, -0.42, -0.29, 0], 3));
  fishTailGeometry.computeVertexNormals();
  const fishDorsalGeometry = new THREE.BufferGeometry();
  fishDorsalGeometry.setAttribute("position", new THREE.Float32BufferAttribute([-0.16, 0.18, 0, 0.05, 0.46, 0, 0.3, 0.18, 0], 3));
  fishDorsalGeometry.computeVertexNormals();

  function createJumpingFish(index) {
    const group = new THREE.Group();
    const body = new THREE.Mesh(fishBodyGeometry, fishBodyMaterial);
    body.scale.set(1.1, 0.57, 0.45);
    body.position.x = 0.04;
    group.add(body);
    const belly = new THREE.Mesh(fishBodyGeometry, fishBellyMaterial);
    belly.scale.set(0.7, 0.24, 0.36);
    belly.position.set(0.02, -0.11, 0);
    group.add(belly);
    const tail = new THREE.Group();
    tail.position.x = -0.43;
    tail.add(new THREE.Mesh(fishTailGeometry, fishFinMaterial));
    group.add(tail);
    const dorsalFin = new THREE.Mesh(fishDorsalGeometry, fishFinMaterial);
    dorsalFin.position.z = 0.015;
    group.add(dorsalFin);
    [-1, 1].forEach((side) => {
      const eye = new THREE.Mesh(fishEyeGeometry, fishEyeMaterial);
      eye.position.set(0.39, 0.09, side * 0.15);
      group.add(eye);
    });
    group.scale.setScalar(1.25);
    group.visible = false;
    scene.add(group);
    const fish = { group: group, tail: tail, phase: index * 2.4, nextJump: 2 + index * 3 + Math.random() * 4, jumping: false, startTime: 0, duration: 0, height: 0, startX: 0, startZ: 0, directionX: 0, directionZ: 0, distance: 0 };
    jumpingFish.push(fish);
    return fish;
  }

  function getFishJumpPoint() {
    for (let attempt = 0; attempt < 48; attempt += 1) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 16 + Math.random() * 5.5;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const nearPlatform = platforms.some((platform) => Math.abs(x - platform.x) < platform.size / 2 + 2.1 && Math.abs(z - platform.z) < platform.size / 2 + 2.1);
      if (!nearPlatform) return { x: x, z: z };
    }
    return { x: 18, z: 12 };
  }

  function createLimb(parent, side, isArm, sleeveMaterial, skinMaterial, shoeMaterial) {
    const upperLength = 0.4;
    const lowerLength = isArm ? 0.34 : 0.32;
    const upperRadius = isArm ? 0.1 : 0.12;
    const lowerRadius = isArm ? 0.085 : 0.1;
    const joint = new THREE.Group();
    joint.position.set(side * (isArm ? 0.32 : 0.15), isArm ? 1.48 : 0.74, 0);
    parent.add(joint);
    const rootJoint = new THREE.Mesh(new THREE.SphereGeometry(upperRadius * 1.12, 8, 6), sleeveMaterial);
    rootJoint.castShadow = true;
    joint.add(rootJoint);
    capsule(joint, upperRadius, upperLength - upperRadius * 2, sleeveMaterial, [0, -upperLength / 2, 0]);
    const bend = new THREE.Group();
    bend.position.y = -upperLength;
    joint.add(bend);
    const bendJoint = new THREE.Mesh(new THREE.SphereGeometry(lowerRadius * 1.08, 8, 6), sleeveMaterial);
    bendJoint.castShadow = true;
    bend.add(bendJoint);
    capsule(bend, lowerRadius, lowerLength - lowerRadius * 2, sleeveMaterial, [0, -lowerLength / 2, 0]);
    const end = new THREE.Group();
    end.position.y = -lowerLength;
    bend.add(end);
    if (isArm) capsule(end, 0.07, 0.08, skinMaterial, [0, 0, 0.03], [Math.PI / 2, 0, 0]);
    if (!isArm) capsule(end, 0.075, 0.13, shoeMaterial, [0, -0.045, 0.08], [Math.PI / 2, 0, 0]);
    return { joint: joint, bend: bend, end: end };
  }

  function addHeadwear(head, style, color) {
    if (!style || style === "none") return;
    const hatMaterial = new THREE.MeshStandardMaterial({ color: color, roughness: 0.78, flatShading: true });
    const trimMaterial = new THREE.MeshStandardMaterial({ color: 0xffd642, roughness: 0.72, flatShading: true });
    if (style === "swimCap") {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), hatMaterial);
      cap.position.y = 0.08;
      cap.scale.set(1.05, 0.95, 1.05);
      cap.castShadow = true;
      head.add(cap);
      const edge = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.025, 5, 10), trimMaterial);
      edge.rotation.x = Math.PI / 2;
      edge.position.y = 0.04;
      head.add(edge);
    }
    if (style === "baseballCap") {
      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), hatMaterial);
      crown.position.y = 0.16;
      crown.castShadow = true;
      head.add(crown);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.055, 8), hatMaterial);
      brim.scale.z = 0.58;
      brim.position.set(0, 0.14, 0.12);
      brim.castShadow = true;
      head.add(brim);
    }
    if (style === "crown") {
      const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.12, 8), trimMaterial);
      crownBand.position.y = 0.34;
      crownBand.castShadow = true;
      head.add(crownBand);
      const crownBody = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.24, 6), trimMaterial);
      crownBody.position.y = 0.49;
      crownBody.castShadow = true;
      head.add(crownBody);
      for (let point = 0; point < 5; point += 1) {
        const angle = (point * Math.PI * 2) / 5;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.2, 5), trimMaterial);
        spike.position.set(Math.sin(angle) * 0.2, 0.68, Math.cos(angle) * 0.2);
        spike.castShadow = true;
        head.add(spike);
      }
      const jewel = new THREE.Mesh(new THREE.IcosahedronGeometry(0.075, 0), new THREE.MeshStandardMaterial({ color: 0xf04473, flatShading: true }));
      jewel.position.set(0, 0.43, 0.29);
      head.add(jewel);
    }
    if (style === "trafficCone") {
      const coneHat = new THREE.Mesh(new THREE.ConeGeometry(0.23, 0.62, 6), hatMaterial);
      coneHat.position.y = 0.53;
      coneHat.castShadow = true;
      head.add(coneHat);
      const coneBand = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.07, 8), mats.white);
      coneBand.position.y = 0.39;
      head.add(coneBand);
    }
    if (style === "sportsHeadband" || style === "sunVisor") {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 6, 12), hatMaterial);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.1;
      band.castShadow = true;
      head.add(band);
      if (style === "sunVisor") {
        const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.055, 8), hatMaterial);
        visor.scale.z = 0.58;
        visor.position.set(0, 0.11, 0.13);
        visor.castShadow = true;
        head.add(visor);
      }
    }
    if (style === "earmuffs") {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.045, 6, 12, Math.PI), hatMaterial);
      band.rotation.z = Math.PI;
      band.position.y = 0.06;
      head.add(band);
      for (const side of [-1, 1]) {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 8), trimMaterial);
        cup.rotation.z = Math.PI / 2;
        cup.position.set(side * 0.32, -0.02, 0);
        cup.castShadow = true;
        head.add(cup);
      }
    }
    if (style === "paddleHairband") {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 6, 12), hatMaterial);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.13;
      head.add(band);
      for (const side of [-1, 1]) {
        const paddle = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.035, 6), new THREE.MeshStandardMaterial({ color: side < 0 ? 0xe83e4f : 0x202832, roughness: 0.8, flatShading: true }));
        paddle.rotation.x = Math.PI / 2;
        paddle.position.set(side * 0.19, 0.36, -0.01);
        paddle.castShadow = true;
        head.add(paddle);
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.13, 5), mats.wood);
        handle.rotation.x = Math.PI / 2;
        handle.position.set(side * 0.19, 0.26, -0.01);
        head.add(handle);
      }
    }
    if (style === "partyHat") {
      const partyHat = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.66, 7), hatMaterial);
      partyHat.position.y = 0.55;
      partyHat.castShadow = true;
      head.add(partyHat);
      const pompom = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09, 0), trimMaterial);
      pompom.position.y = 0.91;
      head.add(pompom);
    }
  }

  function addHairMesh(head, geometry, material, position, scale) {
    const strand = new THREE.Mesh(geometry, material);
    strand.position.set(position[0], position[1], position[2]);
    strand.scale.set(scale[0], scale[1], scale[2]);
    strand.castShadow = true;
    strand.receiveShadow = true;
    head.add(strand);
    return strand;
  }

  function addHairstyle(head, style, material) {
    const selectedStyle = style || "short";
    const motions = [];
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), material);
    cap.position.y = 0.02;
    cap.castShadow = true;
    cap.receiveShadow = true;
    head.add(cap);
    if (selectedStyle === "doublePonytail") {
      for (const side of [-1, 1]) {
        const ponytail = new THREE.Group();
        ponytail.position.set(side * 0.3, -0.12, -0.02);
        addHairMesh(ponytail, new THREE.SphereGeometry(0.12, 7, 5), material, [0, -0.13, 0], [0.9, 1.8, 0.9]);
        head.add(ponytail);
        motions.push({ group: ponytail, amount: 0.2, phase: side * 0.8 });
      }
    }
    if (selectedStyle === "highPonytail") {
      const ponytail = new THREE.Group();
      ponytail.position.set(0, 0.1, -0.27);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.55, 7), material);
      tail.position.set(0, -0.24, -0.02);
      tail.rotation.x = -0.18;
      tail.castShadow = true;
      ponytail.add(tail);
      head.add(ponytail);
      motions.push({ group: ponytail, amount: 0.16, phase: 0.4 });
    }
    if (selectedStyle === "longStraight") {
      addHairMesh(head, new THREE.BoxGeometry(0.46, 0.82, 0.16), material, [0, -0.38, -0.24], [1, 1, 1]);
      for (const side of [-1, 1]) {
        addHairMesh(head, new THREE.SphereGeometry(0.12, 7, 5), material, [side * 0.28, -0.31, 0.02], [0.8, 2.2, 0.8]);
      }
    }
    if (selectedStyle === "short") {
      for (const side of [-1, 1]) {
        addHairMesh(head, new THREE.SphereGeometry(0.11, 7, 5), material, [side * 0.28, -0.06, -0.01], [0.75, 1.15, 0.75]);
      }
    }
    if (selectedStyle === "bob") {
      addHairMesh(head, new THREE.SphereGeometry(0.36, 8, 6), material, [0, -0.08, -0.08], [1.08, 0.92, 0.98]);
      for (const side of [-1, 1]) {
        addHairMesh(head, new THREE.SphereGeometry(0.12, 7, 5), material, [side * 0.27, -0.18, 0.05], [0.85, 1.15, 0.78]);
      }
    }
    if (selectedStyle === "bun") {
      addHairMesh(head, new THREE.SphereGeometry(0.17, 7, 5), material, [0, 0.04, -0.34], [1, 0.9, 1]);
    }
    if (selectedStyle === "studentCut") {
      addHairMesh(head, new THREE.SphereGeometry(0.2, 8, 5), material, [0, 0.12, 0.23], [1.18, 0.68, 0.55]);
      addHairMesh(head, new THREE.SphereGeometry(0.16, 7, 5), material, [-0.16, 0.17, 0.18], [0.82, 0.62, 0.55]);
    }
    if (selectedStyle === "sidePart") {
      addHairMesh(head, new THREE.SphereGeometry(0.22, 8, 5), material, [0.12, 0.19, 0.06], [1.08, 0.64, 0.92]);
      const fringe = addHairMesh(head, new THREE.SphereGeometry(0.17, 7, 5), material, [-0.13, 0.12, 0.22], [0.9, 0.55, 0.56]);
      fringe.rotation.z = 0.32;
    }
    if (selectedStyle === "wavyShort") {
      for (let index = 0; index < 7; index += 1) {
        const angle = (Math.PI * index) / 6;
        addHairMesh(head, new THREE.SphereGeometry(0.12, 6, 5), material, [Math.cos(angle) * 0.27, 0.22 + Math.sin(angle) * 0.08, Math.sin(angle) * 0.24], [1, 0.92, 0.9]);
      }
    }
    if (selectedStyle === "middlePart") {
      for (const side of [-1, 1]) {
        const bang = addHairMesh(head, new THREE.SphereGeometry(0.14, 7, 5), material, [side * 0.12, 0.13, 0.22], [0.9, 0.7, 0.55]);
        bang.rotation.z = side * -0.24;
      }
    }
    if (selectedStyle === "buzzCut") {
      cap.scale.set(1, 0.48, 1);
    }
    if (selectedStyle === "afro") {
      addHairMesh(head, new THREE.SphereGeometry(0.39, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), material, [0, 0.04, 0], [1.14, 1.12, 1.14]);
    }
    return motions;
  }

  function addPet(parent, options) {
    const pet = new THREE.Group();
    pet.position.set(-0.88, 0, 0.12);
    parent.add(pet);
    const fur = new THREE.MeshStandardMaterial({ color: options.color, roughness: 0.92, flatShading: true });
    const muzzle = new THREE.MeshStandardMaterial({ color: 0xf0c7a2, roughness: 0.9, flatShading: true });
    const paw = new THREE.MeshStandardMaterial({ color: 0x594638, roughness: 0.95, flatShading: true });
    capsule(pet, 0.14, 0.28, fur, [0, 0.38, 0], [0, 0, Math.PI / 2]);
    const petHead = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 6), fur);
    petHead.position.set(0, 0.48, 0.27);
    petHead.castShadow = true;
    pet.add(petHead);
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.095, 7, 5), muzzle);
    snout.position.set(0, 0.43, 0.42);
    pet.add(snout);
    for (const earSide of [-1, 1]) {
      capsule(pet, 0.055, 0.12, fur, [earSide * 0.13, 0.62, 0.24], [0, 0, earSide * -0.28]);
    }
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 6, 10), new THREE.MeshStandardMaterial({ color: options.collarColor, roughness: 0.78, flatShading: true }));
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.39, 0.12);
    pet.add(collar);
    capsule(pet, 0.035, 0.14, fur, [0, 0.53, -0.2], [0, 0, -0.8]);
    const legs = [];
    for (const side of [-1, 1]) {
      for (const forward of [-1, 1]) {
        const leg = new THREE.Group();
        leg.position.set(side * 0.11, 0.25, forward * 0.14);
        pet.add(leg);
        capsule(leg, 0.045, 0.16, paw, [0, -0.125, 0], [0, 0, 0]);
        legs.push(leg);
      }
    }
    return legs;
  }

  function createCharacter(config) {
    const person = new THREE.Group();
    const shirt = new THREE.MeshStandardMaterial({ color: config.shirtColor, roughness: 0.86, flatShading: true });
    const skin = new THREE.MeshStandardMaterial({ color: config.skinColor || 0xdca579, roughness: 0.9, flatShading: true });
    const bottomStyle = config.bottomStyle || "dailyPants";
    const pantsColor = config.pantsColor || (bottomStyle === "khaki" ? 0xb58a4d : 0x315b8e);
    const pants = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.9, flatShading: true });
    const hair = new THREE.MeshStandardMaterial({ color: config.hairColor, roughness: 0.94, flatShading: true });
    const shoe = new THREE.MeshStandardMaterial({ color: config.shoeColor || 0x293d53, roughness: 0.9, flatShading: true });
    capsule(person, 0.22, 0.58, shirt, [0, 1.19, 0]);
    if (bottomStyle === "sportsShorts") {
      for (const side of [-1, 1]) {
        cylinder(person, 0.2, 0.19, 0.34, pants, [side * 0.14, 0.76, 0], 8);
      }
    }
    if (bottomStyle === "pleatedSkirt") {
      cylinder(person, 0.17, 0.34, 0.4, pants, [0, 0.8, 0], 10);
      for (let pleat = 0; pleat < 10; pleat += 1) {
        const angle = (pleat * Math.PI * 2) / 10;
        const fold = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.32, 0.018), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, roughness: 0.9, flatShading: true }));
        fold.position.set(Math.sin(angle) * 0.255, 0.8, Math.cos(angle) * 0.255);
        fold.rotation.y = angle;
        person.add(fold);
      }
    }
    if (config.hoodie) {
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.21, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), shirt);
      hood.position.set(0, 1.45, -0.2);
      hood.rotation.x = -0.22;
      hood.castShadow = true;
      person.add(hood);
      box(person, [0.035, 0.48, 0.018], mats.white, [0, 1.19, 0.224]);
    }
    const head = new THREE.Group();
    head.position.y = 1.94;
    person.add(head);
    const headBall = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), skin);
    headBall.castShadow = true;
    headBall.receiveShadow = true;
    head.add(headBall);
    const hairMotions = addHairstyle(head, config.hairStyle, hair);
    const eyeMaterial = new THREE.MeshStandardMaterial({ color: 0x253444, roughness: 0.8, flatShading: true });
    for (const eyeSide of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 4), eyeMaterial);
      eye.position.set(eyeSide * 0.12, 0.035, 0.3);
      head.add(eye);
    }
    addHeadwear(head, config.hatStyle, config.hatColor);
    const leftArm = createLimb(person, -1, true, shirt, skin, shoe);
    const rightArm = createLimb(person, 1, true, shirt, skin, shoe);
    rightArm.joint.rotation.z = 0.55;
    rightArm.bend.rotation.z = -0.16;
    const legMaterial = bottomStyle === "sportsShorts" || bottomStyle === "pleatedSkirt" ? skin : pants;
    const leftLeg = createLimb(person, -1, false, legMaterial, skin, shoe);
    const rightLeg = createLimb(person, 1, false, legMaterial, skin, shoe);
    if (config.backpack) {
      const backpackMaterial = new THREE.MeshStandardMaterial({ color: config.backpackColor || 0x963c4c, roughness: 0.9, flatShading: true });
      const backpack = new THREE.Group();
      backpack.position.set(0, 1.2, -0.28);
      person.add(backpack);
      box(backpack, [0.38, 0.45, 0.2], backpackMaterial, [0, 0, -0.03]);
      box(backpack, [0.42, 0.13, 0.22], backpackMaterial, [0, -0.18, 0]);
      for (const strapSide of [-1, 1]) {
        box(backpack, [0.07, 0.42, 0.05], mats.darkWood, [strapSide * 0.17, 0.12, 0.13]);
      }
    }
    if (config.paddle !== false) {
      const paddleRed = new THREE.MeshStandardMaterial({ color: 0xe83946, roughness: 0.82, flatShading: true });
      const paddleBlack = new THREE.MeshStandardMaterial({ color: 0x20242d, roughness: 0.82, flatShading: true });
      const paddleHandle = cylinder(rightArm.end, 0.035, 0.035, 0.22, mats.wood, [0, 0, 0.1], 6);
      paddleHandle.rotation.x = Math.PI / 2;
      const paddleHead = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.07, 8), [paddleBlack, paddleRed, paddleBlack]);
      paddleHead.rotation.x = Math.PI / 2;
      paddleHead.position.set(0, 0, 0.3);
      paddleHead.castShadow = true;
      rightArm.end.add(paddleHead);
    }
    const petLegs = config.pet ? addPet(person, config.pet) : [];
    const crownMesh = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.24, 6), mats.crownGold);
    crownMesh.position.set(0, 2.55, 0);
    crownMesh.visible = false;
    person.add(crownMesh);

    return {
      person: person,
      arms: { left: leftArm, right: rightArm },
      legs: { left: leftLeg, right: rightLeg },
      petLegs: petLegs,
      hairMotions: hairMotions,
      crownMesh: crownMesh
    };
  }

  function addPedestrian(route, config, phase) {
    const group = new THREE.Group();
    const platform = platforms[route.platform];
    group.position.y = platform.h + 0.18;
    scene.add(group);
    const character = createCharacter(config);
    group.add(character.person);
    const blocker = addPlayerCircleBlocker(route.points[0][0], route.points[0][1], 0.36, route.platform);
    return {
      group: group,
      person: character.person,
      route: route.points,
      phase: phase,
      baseY: platform.h + 0.18,
      arms: character.arms,
      legs: character.legs,
      petLegs: character.petLegs,
      hairMotions: character.hairMotions,
      blocker: blocker
    };
  }

  function addScoreboard(parent) {
    const board = new THREE.Group();
    board.position.set(3.35, 0, -1.25);
    parent.add(board);
    box(board, [1.32, 0.84, 0.16], mats.darkWood, [0, 2.17, 0]);
    const display = new THREE.MeshStandardMaterial({ color: 0x173b4d, roughness: 0.8, flatShading: true });
    box(board, [1.12, 0.56, 0.04], display, [0, 2.19, 0.105]);
    box(board, [0.07, 0.72, 0.07], mats.metal, [-0.42, 1.68, 0]);
    box(board, [0.07, 0.72, 0.07], mats.metal, [0.42, 1.68, 0]);
    box(board, [0.78, 0.08, 0.45], mats.metal, [0, 1.29, 0]);
    const digit = new THREE.MeshStandardMaterial({ color: 0xffdf78, emissive: 0x4a2d0b, flatShading: true });
    box(board, [0.24, 0.37, 0.055], digit, [-0.28, 2.2, 0.14]);
    box(board, [0.24, 0.37, 0.055], digit, [0.28, 2.2, 0.14]);
    box(board, [0.08, 0.08, 0.06], mats.white, [0, 2.2, 0.145]);
  }

  function addPingPongTable(x, z, withScoreboard) {
    const group = new THREE.Group();
    group.position.set(x, platforms[1].h + 0.18, z);
    scene.add(group);
    addPlayerBoxBlocker(x, z, 2.65, 1.48, 0, 1);
    const blue = new THREE.MeshStandardMaterial({ color: 0x126fce, roughness: 0.82, flatShading: true });
    const tableLength = 5.2;
    const tableWidth = 2.9;
    box(group, [tableLength, 0.16, tableWidth], mats.darkWood, [0, 1.12, 0]);
    box(group, [tableLength, 0.13, tableWidth], blue, [0, 1.25, 0]);
    box(group, [tableLength - 0.16, 0.025, 0.055], mats.white, [0, 1.33, -tableWidth / 2 + 0.1]);
    box(group, [tableLength - 0.16, 0.025, 0.055], mats.white, [0, 1.33, tableWidth / 2 - 0.1]);
    box(group, [0.055, 0.025, tableWidth - 0.2], mats.white, [-tableLength / 2 + 0.1, 1.33, 0]);
    box(group, [0.055, 0.025, tableWidth - 0.2], mats.white, [tableLength / 2 - 0.1, 1.33, 0]);
    box(group, [0.045, 0.026, tableWidth - 0.2], mats.white, [0, 1.34, 0]);
    for (const xLeg of [-2.05, 2.05]) {
      box(group, [0.13, 1.0, 0.13], mats.metal, [xLeg, 0.52, 0]);
      box(group, [0.86, 0.1, 0.13], mats.metal, [xLeg, 0.12, 0]);
    }
    box(group, [0.07, 0.55, tableWidth + 0.18], mats.white, [0, 1.64, 0]);
    box(group, [0.09, 0.08, tableWidth + 0.24], mats.darkWood, [0, 1.94, 0]);
    for (const zPost of [-tableWidth / 2 - 0.12, tableWidth / 2 + 0.12]) {
      cylinder(group, 0.035, 0.035, 0.72, mats.metal, [0, 1.64, zPost], 6);
    }
    if (withScoreboard) {
      addScoreboard(group);
      addPlayerBoxBlocker(x + 3.35, z - 1.25, 0.65, 0.38, 0, 1);
    }
  }

  function addTableTennisDuel() {
    const tableZ = -2.8;
    const players = [-1, 1].map((side, index) => {
      const group = new THREE.Group();
      group.position.set(side * 3.25, platforms[1].h + 0.18, tableZ);
      scene.add(group);
      addPlayerCircleBlocker(side * 3.25, tableZ, 0.42, 1);
      const character = createCharacter({
        shirtColor: index === 0 ? 0xf14447 : 0x287ce0,
        pantsColor: index === 0 ? 0x30445f : 0x292f42,
        hairColor: index === 0 ? 0x382a25 : 0x422c20,
        hairStyle: index === 0 ? "sidePart" : "highPonytail",
        hatStyle: index === 0 ? "sportsHeadband" : "baseballCap",
        hatColor: index === 0 ? 0x2dc1df : 0xffc72e,
        bottomStyle: index === 0 ? "sportsShorts" : "dailyPants",
        hoodie: false,
        backpack: false,
        paddle: true
      });
      group.add(character.person);
      character.person.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      character.arms.left.joint.rotation.z = side < 0 ? -0.3 : 0.3;
      character.arms.right.joint.rotation.z = side < 0 ? 0.5 : -0.5;
      return {
        group: group,
        person: character.person,
        arms: character.arms,
        legs: character.legs,
        side: side,
        phase: index * Math.PI
      };
    });
    tableTennisPlayers.push.apply(tableTennisPlayers, players);
    rallyBall.mesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.13, 1),
      new THREE.MeshStandardMaterial({ color: 0xfff5dc, roughness: 0.5, flatShading: true })
    );
    rallyBall.mesh.castShadow = true;
    scene.add(rallyBall.mesh);
    rallyBall.phase = 0.7;
  }

  createJumpingFish(0);
  createJumpingFish(1);
  platforms.forEach((platform, index) => addStripedPlatform(platform, index));
  bridgeLinks.forEach((link, index) => addBridge(link.fromPoint, link.toPoint, 1.16, index));
  createStampMarkers();

  const backgroundAngle = cameraAzimuth + Math.PI;
  addBackgroundIsland(backgroundAngle - 1.05, 28, 2.7, 0);
  addBackgroundIsland(backgroundAngle - 0.42, 24, 2.5, 1);
  addBackgroundIsland(backgroundAngle + 0.38, 25, 2.8, 0);
  addBackgroundIsland(backgroundAngle + 1.02, 31, 2.6, 1);

  addBoat(0, 23, 21, 0xff6a3d);
  addBoat((Math.PI * 2) / 3, 24, 22, 0xffca38);
  addBoat((Math.PI * 4) / 3, 22, 23, 0x37b8e4);

  addTree(-15, -1.65, 0, 0);
  addTree(-12.5, 1.85, 0, 1);
  addTree(12.55, -1.75, 2, 0);
  addTree(14.95, 1.65, 2, 1);
  addTree(1.55, -14.45, 3, 0);
  addTree(-1.55, 14.45, 4, 1);

  addBench(-15.1, 1.55, 0, -0.25);
  addBench(15.05, -1.55, 2, Math.PI - 0.25);
  addBench(-1.55, -12.45, 3, Math.PI / 2);
  addBench(1.55, 12.45, 4, -Math.PI / 2);

  addLamp(-10.95, -2.35, 0);
  addLamp(10.95, 2.3, 2);

  addGardenFlowers();
  addStonePath();
  addPingPongTable(0, -2.8, true);
  addPingPongTable(0, 2.8, false);
  addTableTennisDuel();

  const hairStyles = ["highPonytail", "bob", "doublePonytail", "bun", "buzzCut", "studentCut", "sidePart", "wavyShort"];
  const randomChoice = (choices) => choices[Math.floor(Math.random() * choices.length)];
  const pedestrians = [
    addPedestrian(
      { platform: 0, points: [[-16.2, -2.6], [-11.0, -2.6], [-11.0, -0.8], [-16.2, -0.8]] },
      {
        shirtColor: 0xf04e35,
        pantsColor: 0x315b8e,
        hairColor: 0x422b24,
        hairStyle: randomChoice(hairStyles),
        hatStyle: randomChoice(["sportsHeadband", "baseballCap", "earmuffs", "paddleHairband"]),
        hatColor: 0xe72e42,
        bottomStyle: randomChoice(["sportsShorts", "pleatedSkirt", "dailyPants", "khaki"]),
        hoodie: false,
        backpack: true,
        backpackColor: 0x2c6db2,
        paddle: true
      },
      0.4
    ),
    addPedestrian(
      { platform: 2, points: [[11.0, -2.4], [16.2, -2.4], [16.2, 0.4], [11.0, 0.4]] },
      {
        shirtColor: 0xf59e0b,
        pantsColor: 0x334155,
        hairColor: 0x3b281c,
        hairStyle: randomChoice(hairStyles),
        hatStyle: randomChoice(["baseballCap", "sportsHeadband", "earmuffs"]),
        hatColor: 0x22c55e,
        bottomStyle: randomChoice(["dailyPants", "khaki", "sportsShorts"]),
        hoodie: true,
        backpack: false,
        paddle: true,
        pet: { color: 0xb87943, collarColor: 0x29a9de }
      },
      2.1
    ),
    addPedestrian(
      { platform: 4, points: [[-2.4, 10.8], [2.4, 10.8], [2.4, 16.0], [-2.4, 16.0]] },
      {
        shirtColor: 0x8b5cf6,
        pantsColor: 0x1e293b,
        hairColor: 0x2b1d14,
        hairStyle: randomChoice(hairStyles),
        hatStyle: randomChoice(["paddleHairband", "baseballCap", "sportsHeadband"]),
        hatColor: 0xec4899,
        bottomStyle: randomChoice(["pleatedSkirt", "dailyPants", "sportsShorts"]),
        hoodie: false,
        backpack: true,
        backpackColor: 0x0ea5e9,
        paddle: true
      },
      3.8
    )
  ];

  let currentPlayerConfig = {
    shirtColor: 0xff7a18,
    pantsColor: 0x315b8e,
    hairColor: 0x493020,
    hairStyle: "studentCut",
    hatStyle: "sunVisor",
    hatColor: 0x24b8e4,
    bottomStyle: "dailyPants",
    hoodie: false,
    backpack: false,
    backpackColor: 0x16833a,
    paddle: true,
    pet: null
  };

  let playerCharObj = createCharacter(currentPlayerConfig);
  const startPos = findNearestStandable(-4.5, 1.6);
  const playerState = {
    x: startPos.x,
    z: startPos.z,
    y: getSurfaceYAt(startPos.x, startPos.z),
    facing: 0,
    waypoints: [],
    pendingStampId: null,
    walkPhase: 0,
    name: "玩家"
  };
  playerCharObj.person.position.set(playerState.x, playerState.y, playerState.z);
  scene.add(playerCharObj.person);

  function rebuildPlayerCharacter(newConfig) {
    const prevPos = playerCharObj.person.position.clone();
    const prevRotY = playerCharObj.person.rotation.y;
    scene.remove(playerCharObj.person);
    currentPlayerConfig = Object.assign({}, currentPlayerConfig, newConfig, { hatStyle: "sunVisor" });
    playerCharObj = createCharacter(currentPlayerConfig);
    playerCharObj.person.position.copy(prevPos);
    playerCharObj.person.rotation.y = prevRotY;
    scene.add(playerCharObj.person);
  }

  function stepTowardPoint(gx, gz) {
    const dx = gx - playerState.x;
    const dz = gz - playerState.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 1e-4) return false;

    const maxStep = playerSpeed * 0.035;
    const vx = (dx / dist) * Math.min(dist, maxStep);
    const vz = (dz / dist) * Math.min(dist, maxStep);

    let movedX = false;
    let movedZ = false;

    if (canStandAt(playerState.x + vx, playerState.z)) {
      playerState.x += vx;
      movedX = true;
    }
    if (canStandAt(playerState.x, playerState.z + vz)) {
      playerState.z += vz;
      movedZ = true;
    }

    if (!movedX && !movedZ) {
      const sideAngles = [Math.PI / 2, -Math.PI / 2, Math.PI / 4, -Math.PI / 4];
      const baseAng = Math.atan2(dz, dx);
      for (let i = 0; i < sideAngles.length; i += 1) {
        const tryX = playerState.x + Math.cos(baseAng + sideAngles[i]) * (maxStep * 0.7);
        const tryZ = playerState.z + Math.sin(baseAng + sideAngles[i]) * (maxStep * 0.7);
        if (canStandAt(tryX, tryZ)) {
          playerState.x = tryX;
          playerState.z = tryZ;
          movedX = true;
          movedZ = true;
          break;
        }
      }
    }

    if (movedX || movedZ) {
      playerState.facing = Math.atan2(dx, dz);
      const gy = getSurfaceYAt(playerState.x, playerState.z);
      playerState.y = THREE.MathUtils.lerp(playerState.y, gy, 0.35);
      return true;
    }
    return false;
  }

  // 只有在點選指定關卡且走到該關卡附近時，才跳出該關卡題目（路過其他關卡不會搶跳）
  function checkPendingStampArrival() {
    if (playerState.pendingStampId === null) return;
    const st = stamps.find((s) => s.id === playerState.pendingStampId);
    if (!st || st.stamped) {
      playerState.pendingStampId = null;
      return;
    }
    if (Math.hypot(playerState.x - st.x, playerState.z - st.z) <= st.radius + 0.95) {
      activeQuizStampId = st.id;
      quizFeedback = "";
      playerState.waypoints = [];
      playerState.pendingStampId = null;
    }
  }

  function update(timeSec, viewSize) {
    const posAttr = waterGeometry.attributes.position;
    const colAttr = waterGeometry.attributes.color;
    for (let i = 0; i < posAttr.count; i += 1) {
      const bx = waterBase[i * 3];
      const bz = waterBase[i * 3 + 2];
      const wave =
        Math.sin(bx * 0.24 + timeSec * 1.45) * 0.11 +
        Math.cos(bz * 0.22 - timeSec * 1.2) * 0.09;
      posAttr.array[i * 3 + 1] = wave;
      const t = THREE.MathUtils.clamp((wave + 0.2) / 0.4, 0, 1);
      colAttr.array[i * 3] = THREE.MathUtils.lerp(waterDeepColor.r, waterCrestColor.r, t);
      colAttr.array[i * 3 + 1] = THREE.MathUtils.lerp(waterDeepColor.g, waterCrestColor.g, t);
      colAttr.array[i * 3 + 2] = THREE.MathUtils.lerp(waterDeepColor.b, waterCrestColor.b, t);
    }
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;

    jumpingFish.forEach((fish) => {
      if (!fish.jumping && timeSec >= fish.nextJump) {
        const pt = getFishJumpPoint();
        fish.jumping = true;
        fish.startTime = timeSec;
        fish.duration = 1.25;
        fish.height = 1.15;
        fish.startX = pt.x;
        fish.startZ = pt.z;
        const ang = Math.random() * Math.PI * 2;
        fish.directionX = Math.cos(ang);
        fish.directionZ = Math.sin(ang);
        fish.distance = 2.2;
        fish.group.visible = true;
      }
      if (fish.jumping) {
        const u = (timeSec - fish.startTime) / fish.duration;
        if (u >= 1) {
          fish.jumping = false;
          fish.group.visible = false;
          fish.nextJump = timeSec + 3.5 + Math.random() * 4.5;
        } else {
          const x = fish.startX + fish.directionX * fish.distance * u;
          const z = fish.startZ + fish.directionZ * fish.distance * u;
          const y = -0.35 + Math.sin(u * Math.PI) * fish.height - 0.25;
          fish.group.position.set(x, y, z);
          fish.group.rotation.y = Math.atan2(-fish.directionZ, fish.directionX);
          fish.group.rotation.z = Math.cos(u * Math.PI) * 0.65;
          fish.tail.rotation.y = Math.sin(timeSec * 18 + fish.phase) * 0.45;
        }
      }
    });

    boats.forEach((boat) => {
      const ang = timeSec * 0.22 + boat.phase;
      const x = Math.cos(ang) * boat.radiusX;
      const z = Math.sin(ang) * boat.radiusZ;
      const bob = Math.sin(timeSec * 2.1 + boat.phase) * 0.05;
      boat.group.position.set(x, -0.28 + bob, z);
      boat.group.rotation.y = -ang + Math.PI / 2;
      boat.group.rotation.z = Math.sin(timeSec * 1.7 + boat.phase) * 0.04;
    });

    // 4. 桌球對打動畫（球與左右兩側球員揮拍同步）
    const rallySpeed = 1.05;
    const pingPong = 0.5 - 0.5 * Math.cos(timeSec * rallySpeed * Math.PI);
    if (rallyBall.mesh) {
      const bx = THREE.MathUtils.lerp(-2.3, 2.3, pingPong);
      const bz = -2.8 + Math.sin(pingPong * Math.PI * 2) * 0.18;
      const tableSurfaceY = platforms[1].h + 0.18 + 1.35;
      const arcHeight = 0.72;
      const by = tableSurfaceY + Math.sin(pingPong * Math.PI) * arcHeight + 0.14;
      rallyBall.mesh.position.set(bx, by, bz);
    }
    tableTennisPlayers.forEach((p, idx) => {
      if (p.arms && p.arms.right) {
        const swingWave = Math.sin(timeSec * rallySpeed * Math.PI + idx * Math.PI);
        // 球員面向球桌內側，揮拍時手臂往前揮動
        p.arms.right.joint.rotation.x = -0.55 + swingWave * 0.55;
        p.arms.right.bend.rotation.x = -0.35 + swingWave * 0.35;
        if (p.arms.left) {
          p.arms.left.joint.rotation.x = -0.2 - swingWave * 0.2;
        }
      }
    });

    // 5. 巡遊路人（慢速散步）
    pedestrians.forEach((ped) => {
      if (!ped.route || ped.route.length < 2) return;
      const totalSegs = ped.route.length;
      const speed = 0.1;
      const posFloat = (((timeSec * speed + ped.phase) % totalSegs) + totalSegs) % totalSegs;
      const segIdx = Math.floor(posFloat);
      const frac = posFloat - segIdx;
      const a = ped.route[segIdx];
      const b = ped.route[(segIdx + 1) % totalSegs];
      const px = THREE.MathUtils.lerp(a[0], b[0], frac);
      const pz = THREE.MathUtils.lerp(a[1], b[1], frac);
      ped.group.position.set(px, ped.baseY, pz);
      ped.person.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]);
      if (ped.blocker) {
        ped.blocker.x = px;
        ped.blocker.z = pz;
      }
      const swing = Math.sin(timeSec * 3.8 + ped.phase) * 0.35;
      if (ped.legs) {
        ped.legs.left.joint.rotation.x = swing;
        ped.legs.right.joint.rotation.x = -swing;
      }
      if (ped.hairMotions) {
        ped.hairMotions.forEach((hm) => {
          hm.group.rotation.z = Math.sin(timeSec * 3.5 + hm.phase) * hm.amount;
        });
      }
    });

    // 6. 本機玩家移動與步態
    let isMoving = false;
    if (playerState.waypoints && playerState.waypoints.length > 0) {
      const wp = playerState.waypoints[0];
      const dWp = Math.hypot(wp.x - playerState.x, wp.z - playerState.z);
      if (dWp <= 0.25) {
        playerState.waypoints.shift();
        if (playerState.waypoints.length === 0 && playerState.pendingStampId !== null) {
          const st = stamps.find((s) => s.id === playerState.pendingStampId);
          playerState.pendingStampId = null;
          if (st && !st.stamped) {
            activeQuizStampId = st.id;
            quizFeedback = "";
          }
        }
      } else {
        isMoving = stepTowardPoint(wp.x, wp.z);
      }
    }

    if (isMoving) {
      playerState.walkPhase += 0.24;
      const swing = Math.sin(playerState.walkPhase) * 0.52;
      playerCharObj.legs.left.joint.rotation.x = swing;
      playerCharObj.legs.right.joint.rotation.x = -swing;
      playerCharObj.arms.left.joint.rotation.x = -swing * 0.55;
      playerCharObj.arms.right.joint.rotation.x = swing * 0.55 - 0.25;
      playerCharObj.person.position.y = playerState.y + Math.abs(Math.cos(playerState.walkPhase)) * 0.03;
    } else {
      playerCharObj.legs.left.joint.rotation.x = THREE.MathUtils.lerp(playerCharObj.legs.left.joint.rotation.x, 0, 0.25);
      playerCharObj.legs.right.joint.rotation.x = THREE.MathUtils.lerp(playerCharObj.legs.right.joint.rotation.x, 0, 0.25);
      playerCharObj.arms.left.joint.rotation.x = THREE.MathUtils.lerp(playerCharObj.arms.left.joint.rotation.x, 0, 0.25);
      playerCharObj.arms.right.joint.rotation.x = THREE.MathUtils.lerp(playerCharObj.arms.right.joint.rotation.x, -0.2, 0.25);
      playerCharObj.person.position.y = THREE.MathUtils.lerp(playerCharObj.person.position.y, playerState.y, 0.25);
    }

    playerCharObj.person.position.x = playerState.x;
    playerCharObj.person.position.z = playerState.z;
    playerCharObj.person.rotation.y = playerState.facing;

    const allDone = stamps.every((s) => s.stamped);
    if (playerCharObj.crownMesh) {
      playerCharObj.crownMesh.visible = allDone;
      if (allDone) playerCharObj.crownMesh.rotation.y += 0.03;
    }

    checkPendingStampArrival();

    const safeViewSize = THREE.MathUtils.clamp(viewSize || 58, 20, 62);
    const radius = safeViewSize * 0.58;
    const elevRad = THREE.MathUtils.degToRad(THREE.MathUtils.clamp(cameraElevation, 18, 72));
    const camX = Math.sin(cameraAzimuth) * Math.cos(elevRad) * radius;
    const camY = Math.sin(elevRad) * radius;
    const camZ = Math.cos(cameraAzimuth) * Math.cos(elevRad) * radius;
    camera.position.set(camX, camY, camZ);
    camera.lookAt(0, 1.1, 0);
  }

  function render() {
    renderer.render(scene, camera);
  }

  function resize(newW, newH) {
    if (!newW || !newH) return;
    camera.aspect = newW / newH;
    camera.updateProjectionMatrix();
    renderer.setSize(newW, newH);
  }

  function rotateCamera(deltaX, deltaY) {
    cameraAzimuth -= deltaX * 0.007;
    cameraElevation = THREE.MathUtils.clamp(cameraElevation + deltaY * 0.35, 18, 72);
  }

  function movePlayerToClient(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNDC, camera);

    const hits = raycaster.intersectObjects(walkableSurfaces, false);
    if (!hits || hits.length === 0) return false;

    const pt = hits[0].point;
    let targetPlat = 1;
    for (let i = 0; i < platforms.length; i += 1) {
      const p = platforms[i];
      if (Math.abs(pt.x - p.x) <= p.size / 2 + 0.3 && Math.abs(pt.z - p.z) <= p.size / 2 + 0.3) {
        targetPlat = i;
        break;
      }
    }

    playerState.waypoints = buildWaypointsTo(pt.x, pt.z, targetPlat);
    playerState.pendingStampId = null;
    return true;
  }

  function movePlayerToStamp(stampId) {
    const stamp = stamps.find((s) => s.id === stampId);
    if (!stamp) return false;
    playerState.waypoints = buildWaypointsTo(stamp.x, stamp.z, stamp.platform);
    playerState.pendingStampId = stamp.id;
    return true;
  }

  function submitStampAnswer(stampId, choiceIndex) {
    const stamp = stamps.find((s) => s.id === stampId);
    if (!stamp) return { accepted: false, correct: false, feedback: "找不到對應的集章題目。" };
    if (stamp.stamped) return { accepted: false, correct: false, feedback: "這個地點已經完成集章囉！" };
    if (typeof choiceIndex !== "number" || choiceIndex < 0 || choiceIndex >= stamp.choices.length) {
      return { accepted: false, correct: false, feedback: "請選擇 A、B 或 C。" };
    }

    if (choiceIndex === stamp.answer) {
      stamp.stamped = true;
      activeQuizStampId = null;
      quizFeedback = "";
      lastAnswer = {
        id: stamp.id,
        number: stamp.number,
        name: stamp.name,
        description: stamp.description,
        explanation: stamp.explanation
      };
      if (stamp.marker) {
        stamp.marker.fill.material.color.setHex(0x22c55e);
        stamp.marker.ring.material.color.setHex(0x16a34a);
      }
      return { accepted: true, correct: true, feedback: `答對了！已完成「${stamp.number} ${stamp.name}」集章。` };
    }

    quizFeedback = `答錯囉！${stamp.explanation}`;
    return { accepted: true, correct: false, feedback: quizFeedback };
  }

  function getStampOverlayData() {
    const w = renderer.domElement.clientWidth || width;
    const h = renderer.domElement.clientHeight || height;
    return stamps.map((stamp) => {
      const p = platforms[stamp.platform];
      projectedVec.set(stamp.x, p.h + 1.55, stamp.z);
      projectedVec.project(camera);
      const visible = projectedVec.z >= -1 && projectedVec.z <= 1;
      return {
        id: stamp.id,
        number: stamp.number,
        name: stamp.name,
        x: (projectedVec.x * 0.5 + 0.5) * w,
        y: (-projectedVec.y * 0.5 + 0.5) * h,
        visible: visible
      };
    });
  }

  function getStampProgress() {
    const collected = stamps.filter((s) => s.stamped).length;
    const activeQuiz = activeQuizStampId !== null ? stamps.find((s) => s.id === activeQuizStampId) || null : null;
    return {
      collected: collected,
      total: stamps.length,
      complete: collected >= stamps.length,
      stamps: stamps.map((s) => ({
        id: s.id,
        number: s.number,
        name: s.name,
        description: s.description,
        stamped: s.stamped
      })),
      activeQuiz: activeQuiz,
      quizFeedback: quizFeedback,
      lastAnswer: lastAnswer
    };
  }

  function setPlayerConfig(config) {
    if (!config) return;
    rebuildPlayerCharacter(config);
  }

  function setPlayerName(name) {
    playerState.name = typeof name === "string" && name.trim() ? name.trim().slice(0, 12) : "玩家";
  }

  function getPlayerPosition() {
    return {
      x: playerState.x,
      z: playerState.z,
      facing: playerState.facing
    };
  }

  function setRemotePlayers(remotePlayers) {
    const activeIds = new Set();
    if (Array.isArray(remotePlayers)) {
      remotePlayers.forEach((rp) => {
        if (!rp || typeof rp.id !== "string") return;
        activeIds.add(rp.id);
        let entry = remotePlayerMeshes.get(rp.id);
        if (!entry) {
          const charObj = createCharacter({
            shirtColor: 0x38bdf8,
            pantsColor: 0x1e293b,
            hairColor: 0x3b281c,
            hairStyle: "short",
            hatStyle: "sunVisor",
            hatColor: 0x24b8e4,
            bottomStyle: "dailyPants",
            paddle: false
          });
          scene.add(charObj.person);
          entry = { charObj };
          remotePlayerMeshes.set(rp.id, entry);
        }
        const gy = getSurfaceYAt(rp.x, rp.z);
        entry.charObj.person.position.set(rp.x, gy, rp.z);
        entry.charObj.person.rotation.y = rp.facing || 0;
      });
    }
    remotePlayerMeshes.forEach((entry, id) => {
      if (!activeIds.has(id)) {
        scene.remove(entry.charObj.person);
        remotePlayerMeshes.delete(id);
      }
    });
  }

  return {
    update,
    render,
    resize,
    rotateCamera,
    movePlayerToClient,
    movePlayerToStamp,
    submitStampAnswer,
    getStampOverlayData,
    getStampProgress,
    setPlayerConfig,
    setPlayerName,
    getPlayerPosition,
    setRemotePlayers
  };
}