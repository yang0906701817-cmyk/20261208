function createFloatingScene(width, height) { // 建立 Three.js 漂浮島場景與控制介面
  const scene = new THREE.Scene(); // 建立三維場景容器
  scene.background = new THREE.Color(0x3b687c); // 設定深藍綠色遠景以襯托海面
  scene.fog = new THREE.Fog(0x517888, 65, 145); // 以沉穩霧色融合遠方海面與小島
  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120); // 建立透視攝影機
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
  const waterMaterial = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.32, metalness: 0.16, clearcoat: 0.82, clearcoatRoughness: 0.2, flatShading: false }); // 建立深藍綠色且帶清透柔光的海水材質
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
  const mats = { // 集中管理場景共用材質
    grass: new THREE.MeshStandardMaterial({ color: 0x36a84b, roughness: 0.94, flatShading: true }), // 設定鮮明綠色平台草地材質
    soil: new THREE.MeshStandardMaterial({ color: 0x78502e, roughness: 0.95, flatShading: true }), // 設定飽和棕色平台土層材質
    stripeYellow: new THREE.MeshStandardMaterial({ color: 0xffc51f, roughness: 0.82, flatShading: true }), // 設定明亮飽和黃色警示條紋材質
    stripeBlack: new THREE.MeshStandardMaterial({ color: 0x293340, roughness: 0.85, flatShading: true }), // 設定警示黑條紋材質
    wood: new THREE.MeshStandardMaterial({ color: 0xa85d2b, roughness: 0.88, flatShading: true }), // 設定飽和暖棕色長椅木材材質
    darkWood: new THREE.MeshStandardMaterial({ color: 0x61452f, roughness: 0.9, flatShading: true }), // 設定深色木材材質
    green: new THREE.MeshStandardMaterial({ color: 0x16833a, roughness: 0.9, flatShading: true }), // 設定鮮明飽和綠色樹冠材質
    lime: new THREE.MeshStandardMaterial({ color: 0x79c52e, roughness: 0.9, flatShading: true }), // 設定鮮明亮綠色樹冠材質
    purple: new THREE.MeshStandardMaterial({ color: 0x8744c4, roughness: 0.9, flatShading: true }), // 設定高飽和紫色樹冠材質
    backgroundGrass: new THREE.MeshStandardMaterial({ color: 0x478f69, roughness: 0.96, flatShading: true }), // 設定遠方小島的柔和綠色草地
    backgroundRock: new THREE.MeshStandardMaterial({ color: 0x596f78, roughness: 0.95, flatShading: true }), // 設定遠方小島的藍灰色岩層
    trunk: new THREE.MeshStandardMaterial({ color: 0x785034, roughness: 0.96, flatShading: true }), // 設定樹幹材質
    pathStone: new THREE.MeshStandardMaterial({ color: 0x8999a0, roughness: 0.94, flatShading: true }), // 設定北島石頭步道的灰色石材
    white: new THREE.MeshStandardMaterial({ color: 0xf6f5e9, roughness: 0.78, flatShading: true }), // 設定白色裝飾材質
    metal: new THREE.MeshStandardMaterial({ color: 0x46525b, roughness: 0.58, metalness: 0.35, flatShading: true }), // 設定路燈金屬材質
    lamp: new THREE.MeshStandardMaterial({ color: 0xffe6a1, emissive: 0xffd773, emissiveIntensity: 0.42, flatShading: true }) // 設定暖色燈罩材質
  }; // 結束共用材質設定
  const platforms = [ // 設定五座主要平台的位置與尺寸
    { x: -13.6, z: 0, size: 8.4, h: 1.05, color: 0x36a84b }, // 擴大並外移左側樹木休憩平台
    { x: 0, z: 0, size: 13.2, h: 1.25, color: 0x36a84b }, // 加寬中央平台以容納兩張桌球桌
    { x: 13.6, z: 0, size: 8.4, h: 1.05, color: 0x36a84b }, // 擴大並外移右側花園平台
    { x: 0, z: -13.6, size: 8.4, h: 1.05, color: 0x36a84b }, // 擴大並外移北側石頭步道平台
    { x: 0, z: 13.6, size: 8.4, h: 1.05, color: 0x36a84b } // 擴大並外移南側休憩平台
  ]; // 結束平台位置設定
  const bridgeLinks = [ // 設定五座平台之間的四座橋梁路徑
    { from: 0, to: 1, fromPoint: [-9.4, 0], toPoint: [-6.6, 0] }, // 設定左島與加寬中央島之間的橋梁路徑
    { from: 1, to: 2, fromPoint: [6.6, 0], toPoint: [9.4, 0] }, // 設定中央島與右側花園之間的橋梁路徑
    { from: 1, to: 3, fromPoint: [0, -6.6], toPoint: [0, -9.4] }, // 設定中央島與北側石頭步道之間的橋梁路徑
    { from: 1, to: 4, fromPoint: [0, 6.6], toPoint: [0, 9.4] } // 設定中央島與南側新增島嶼之間的橋梁路徑
  ]; // 結束橋梁路徑設定
  const fishBodyGeometry = new THREE.SphereGeometry(0.46, 10, 7); // 建立低多邊魚身共用幾何
  const fishEyeGeometry = new THREE.SphereGeometry(0.035, 6, 5); // 建立小型魚眼共用幾何
  const fishBodyMaterial = new THREE.MeshStandardMaterial({ color: 0x8db7c2, roughness: 0.62, flatShading: true }); // 設定自然的藍銀色魚身
  const fishBellyMaterial = new THREE.MeshStandardMaterial({ color: 0xd7e3d8, roughness: 0.72, flatShading: true }); // 設定柔和的淺色魚腹
  const fishFinMaterial = new THREE.MeshStandardMaterial({ color: 0xd38b56, roughness: 0.68, flatShading: true, side: THREE.DoubleSide }); // 設定低調暖橘色魚鰭
  const fishEyeMaterial = new THREE.MeshStandardMaterial({ color: 0x263e48, roughness: 0.46 }); // 設定深色魚眼
  const fishTailGeometry = new THREE.BufferGeometry(); // 建立三角形魚尾幾何
  fishTailGeometry.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, -0.42, 0.29, 0, -0.42, -0.29, 0], 3)); // 設定魚尾輪廓頂點
  fishTailGeometry.computeVertexNormals(); // 計算魚尾表面法線
  const fishDorsalGeometry = new THREE.BufferGeometry(); // 建立背鰭三角形幾何
  fishDorsalGeometry.setAttribute("position", new THREE.Float32BufferAttribute([-0.16, 0.18, 0, 0.05, 0.46, 0, 0.3, 0.18, 0], 3)); // 設定背鰭輪廓頂點
  fishDorsalGeometry.computeVertexNormals(); // 計算背鰭表面法線
  function createJumpingFish(index) { // 建立一隻待機並可隨機躍出水面的魚
    const group = new THREE.Group(); // 建立魚身動畫群組
    const body = new THREE.Mesh(fishBodyGeometry, fishBodyMaterial); // 建立藍銀色低多邊魚身
    body.scale.set(1.1, 0.57, 0.45); // 將球體調整為自然的流線魚形
    body.position.x = 0.04; // 將魚身稍微移向頭部
    group.add(body); // 將魚身加入動畫群組
    const belly = new THREE.Mesh(fishBodyGeometry, fishBellyMaterial); // 建立魚腹淺色區域
    belly.scale.set(0.7, 0.24, 0.36); // 將魚腹壓成貼合魚身的細長形狀
    belly.position.set(0.02, -0.11, 0); // 將魚腹放在魚身下方
    group.add(belly); // 將魚腹加入動畫群組
    const tail = new THREE.Group(); // 建立可擺動的魚尾樞紐
    tail.position.x = -0.43; // 將魚尾接在魚身後端
    tail.add(new THREE.Mesh(fishTailGeometry, fishFinMaterial)); // 將暖橘色尾鰭接到魚尾樞紐
    group.add(tail); // 將魚尾加入動畫群組
    const dorsalFin = new THREE.Mesh(fishDorsalGeometry, fishFinMaterial); // 建立小型背鰭
    dorsalFin.position.z = 0.015; // 讓背鰭略微離開魚身表面
    group.add(dorsalFin); // 將背鰭加入動畫群組
    [-1, 1].forEach((side) => { // 在魚頭兩側各建立一隻眼睛
      const eye = new THREE.Mesh(fishEyeGeometry, fishEyeMaterial); // 建立小型深色魚眼
      eye.position.set(0.39, 0.09, side * 0.15); // 將眼睛放在魚頭兩側
      group.add(eye); // 將魚眼加入動畫群組
    }); // 結束魚眼建立
    group.scale.setScalar(1.25); // 稍微放大魚身以便從遠景清楚辨認
    group.visible = false; // 魚躍出水面前保持隱藏
    scene.add(group); // 將魚加入三維場景
    const fish = { group: group, tail: tail, phase: index * 2.4, nextJump: 2 + index * 3 + Math.random() * 4, jumping: false, startTime: 0, duration: 0, height: 0, startX: 0, startZ: 0, directionX: 0, directionZ: 0, distance: 0 }; // 儲存魚的隨機躍水動畫狀態
    jumpingFish.push(fish); // 將魚加入海面動畫清單
    return fish; // 回傳新建立的魚
  } // 結束魚群成員建立
  function getFishJumpPoint() { // 在平台與橋梁以外挑選躍水位置
    for (let attempt = 0; attempt < 48; attempt += 1) { // 多次抽樣以避開島嶼與橋面
      const angle = Math.random() * Math.PI * 2; // 隨機選擇環繞島嶼的方向
      const radius = 16 + Math.random() * 5.5; // 將躍水點限制在公園周圍可見海域
      const x = Math.cos(angle) * radius; // 計算躍水點水平座標
      const z = Math.sin(angle) * radius; // 計算躍水點深度座標
      const nearPlatform = platforms.some((platform) => Math.abs(x - platform.x) < platform.size / 2 + 2.1 && Math.abs(z - platform.z) < platform.size / 2 + 2.1); // 檢查躍水點是否靠近任一浮島
      const nearBridge = bridgeLinks.some((link) => { // 檢查躍水點是否靠近任一橋梁
        const deltaX = link.toPoint[0] - link.fromPoint[0]; // 計算橋梁水平向量
        const deltaZ = link.toPoint[1] - link.fromPoint[1]; // 計算橋梁深度向量
        const lengthSquared = deltaX * deltaX + deltaZ * deltaZ; // 計算橋梁長度平方
        const progress = THREE.MathUtils.clamp(((x - link.fromPoint[0]) * deltaX + (z - link.fromPoint[1]) * deltaZ) / lengthSquared, 0, 1); // 將躍水點投影到橋梁線段
        const nearestX = link.fromPoint[0] + deltaX * progress; // 計算橋梁上最近點的水平座標
        const nearestZ = link.fromPoint[1] + deltaZ * progress; // 計算橋梁上最近點的深度座標
        return Math.hypot(x - nearestX, z - nearestZ) < 1.8; // 判斷躍水點是否落在橋梁緩衝範圍
      }); // 結束橋梁距離檢查
      if (!nearPlatform && !nearBridge) return { x: x, z: z }; // 回傳安全且位於海面的躍水點
    } // 結束躍水點抽樣
    return { x: 18, z: 12 }; // 極少數抽樣失敗時使用遠離平台的安全備援點
  } // 結束海面躍水位置挑選
  createJumpingFish(0); // 建立第一隻不定時躍出水面的魚
  createJumpingFish(1); // 建立第二隻錯開時間躍出的魚
  const stamps = [ // 設定六個島嶼探索集章點
    { id: 0, number: "01", name: "左島樹蔭", description: "走訪左側休憩島，在多面體樹木旁留下探索紀錄。", question: "桌球發球時，球離開手掌後，至少要往上拋多高才合規？", choices: ["10 公分", "16 公分", "25 公分"], answer: 1, explanation: "規定至少要往上拋 16 公分（大概跟球網差不多高），不能直接拿在手上平平推出去。", x: -10.5, z: 2.8, platform: 0, radius: 0.82, stamped: false, marker: null }, // 將左島發球知識題移到樹木安全步行範圍
    { id: 1, number: "02", name: "桌球主場", description: "來到中央桌球場，欣賞藍色球桌、球網與計分牌。", question: "單打平常每 2 分換一個人發球；打到 10：10 後，接下來幾球換一次發球？", choices: ["每 2 球換一次", "每 1 球輪流換一次", "領先後一直發到結束"], answer: 1, explanation: "到了 10：10 關鍵時刻，就會改成每人輪流發 1 球，直到其中一個人贏對手 2 分才拿下這局。", x: -3.55, z: 3.55, platform: 1, radius: 0.82, stamped: false, marker: null }, // 設定主島平手輪流發球知識題
    { id: 2, number: "03", name: "右島花園", description: "沿著花叢步道欣賞花園，探索樹木與休憩長椅。", question: "比賽用球拍兩面必須一面是黑色，另一面現在可以是什麼顏色？", choices: ["紅、粉紅、綠、藍、紫等亮色", "只能選白色或橘色", "只能選紅色"], answer: 0, explanation: "除了傳統紅色，粉紅、綠、藍、紫等亮色膠皮也可以用；白色或橘色會跟球混淆，因此不行。", x: 10.5, z: -2.7, platform: 2, radius: 0.82, stamped: false, marker: null }, // 將右島花園集章點移到避開花叢與樹木的位置
    { id: 3, number: "04", name: "北島步道", description: "沿著石頭步道穿過北側黃色橋梁，走進海面上的樹蔭小島。", question: "球打到球桌最外緣的白色邊線，或打到桌側的垂直木板，哪個算有效？", choices: ["兩個都算得分", "擦邊線有效，打到側面出界", "兩個都算出界"], answer: 1, explanation: "白色邊線算桌面的一部分，擦到仍有效；打到桌側垂直面就是出界，會失分。", x: 1.35, z: -12.3, platform: 3, radius: 0.82, stamped: false, marker: null }, // 將北島集章點移至石頭步道終點
    { id: 4, number: "05", name: "南島海景", description: "漫步南側海景島，探索海景步道與島上風光。", question: "雙打發球時，球必須從哪裡發到哪裡才算正確？", choices: ["自己的右半邊斜發到對方右半邊", "自己的左半邊直發到對方左半邊", "對方桌子的任一邊都可以"], answer: 0, explanation: "雙打發球要走斜對角線，先落在自己右半邊，再落在對方右半邊；壓到中線也算正確。", x: -1.35, z: 12.3, platform: 4, radius: 0.82, stamped: false, marker: null }, // 將南島雙打知識題移至通行空間
    { id: 5, number: "06", name: "中央球場挑戰", description: "回到中央球場，完成最後一題桌球知識挑戰。", question: "桌球比賽中，一局通常打到幾分，且要領先幾分才算獲勝？", choices: ["先得 11 分並領先至少 2 分", "先得 21 分並領先 1 分", "先得 15 分並領先 3 分"], answer: 0, explanation: "標準一局先得 11 分者獲勝；若雙方都到 10 分，則需領先 2 分才能勝出。", x: 4.8, z: 0, platform: 1, radius: 0.82, stamped: false, marker: null } // 在中央球場安全通道新增第六題
  ]; // 結束集章地點設定
  let activeQuizStampId = null; // 儲存目前等待玩家作答的集章地點
  let quizFeedback = ""; // 儲存答錯後顯示的重試提示
  let lastAnswer = null; // 儲存最近答對題目的地點說明與解析
  const walkableSurfaces = []; // 儲存玩家可點擊與行走的平台表面
  const playerBlockers = []; // 儲存限制玩家穿越的樹木、花朵、座椅與桌球桌碰撞體
  const boats = []; // 儲存海面上三艘可沿環形水路移動的小船
  const cyclists = []; // 儲存沿島嶼步道騎乘的自行車路人
  const tableTennisPlayers = []; // 儲存桌球桌兩端正在對打的路人
  const rallyBall = { mesh: null, phase: 0 }; // 儲存對打桌球與來回飛行相位
  const playerRadius = 0.34; // 設定玩家角色的水平碰撞半徑
  function createStampMarkers() { // 在各島地面建立橘色集章圓圈
    stamps.forEach((stamp) => { // 逐一建立集章地面標記
      const platform = platforms[stamp.platform]; // 讀取集章點所在平台資料
      const group = new THREE.Group(); // 建立集章圓圈物件群組
      group.position.set(stamp.x, platform.h + 0.16, stamp.z); // 將集章圓圈貼近島嶼草地表面
      const fillMaterial = new THREE.MeshBasicMaterial({ color: 0xffaa45, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }); // 建立半透明橘色圓心材質
      const fill = new THREE.Mesh(new THREE.CircleGeometry(0.55, 28), fillMaterial); // 建立橘色集章圓圈內部
      fill.rotation.x = -Math.PI / 2; // 將圓心平放在地面
      fill.position.y = 0.008; // 避免圓心與地面重疊閃爍
      fill.renderOrder = 2; // 先繪製集章圓圈內部
      group.add(fill); // 將圓心加入集章群組
      const ringMaterial = new THREE.MeshBasicMaterial({ color: 0xff8a26, side: THREE.DoubleSide }); // 建立醒目的橘色圓環材質
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.82, 32), ringMaterial); // 建立橘色集章圓環外框
      ring.rotation.x = -Math.PI / 2; // 將圓環平放在地面
      ring.position.y = 0.014; // 讓圓環略高於圓心避免深度衝突
      ring.renderOrder = 3; // 將圓環繪製在圓心上方
      group.add(ring); // 將圓環加入集章群組
      scene.add(group); // 將集章標記加入 Three.js 場景
      stamp.marker = { fill: fill, ring: ring }; // 儲存標記網格供完成時更新顏色
    }); // 結束五個集章地面標記建立
  } // 結束集章標記建立程序
  function box(parent, size, material, position, rotation) { // 建立可陰影化的低多邊形方塊
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), material); // 建立方塊網格
    mesh.position.set(position[0], position[1], position[2]); // 設定方塊位置
    if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]); // 套用指定旋轉角度
    mesh.castShadow = true; // 讓方塊投射陰影
    mesh.receiveShadow = true; // 讓方塊接收陰影
    parent.add(mesh); // 將方塊加入父物件
    return mesh; // 回傳建立完成的方塊
  } // 結束方塊建立工具
  function addPlayerCircleBlocker(x, z, radius, platformIndex) { // 登記圓形障礙以防玩家穿過物件
    const blocker = { type: "circle", x: x, z: z, radius: radius, platform: platformIndex }; // 建立障礙中心、半徑與平台編號資料
    playerBlockers.push(blocker); // 將圓形碰撞體加入場景障礙清單
    return blocker; // 回傳碰撞體供移動物件更新位置
  } // 結束圓形碰撞體登記
  function addPlayerBoxBlocker(x, z, halfX, halfZ, rotation, platformIndex) { // 登記可旋轉矩形障礙碰撞體
    playerBlockers.push({ type: "box", x: x, z: z, halfX: halfX, halfZ: halfZ, rotation: rotation || 0, platform: platformIndex }); // 儲存矩形障礙尺寸、角度與平台編號
  } // 結束矩形碰撞體登記
  function addPlatformRailings(group, platform, platformIndex) { // 在平台四周建立並為橋頭保留缺口的欄杆
    const half = platform.size / 2; // 計算平台半邊長度
    const openingWidth = 1.7; // 設定橋梁入口欄杆缺口寬度
    const openings = { north: [], south: [], east: [], west: [] }; // 儲存平台四側橋梁入口位置
    bridgeLinks.forEach((link) => { // 逐一尋找連接此平台的橋梁入口
      const point = link.from === platformIndex ? link.fromPoint : link.to === platformIndex ? link.toPoint : null; // 取得此平台端的橋頭位置
      if (!point) return; // 跳過未連接此平台的橋梁
      const localX = point[0] - platform.x; // 計算橋頭相對平台中心的水平位置
      const localZ = point[1] - platform.z; // 計算橋頭相對平台中心的深度位置
      const side = Math.abs(localX) > Math.abs(localZ) ? localX < 0 ? "west" : "east" : localZ < 0 ? "north" : "south"; // 判斷橋頭所在平台邊
      openings[side].push(side === "north" || side === "south" ? localX : localZ); // 記錄橋頭沿平台邊的位置
    }); // 結束橋梁入口搜尋
    const sides = [ // 設定平台四側欄杆的方向與座標
      { name: "north", axis: "x", fixed: -half }, // 設定平台北側欄杆
      { name: "south", axis: "x", fixed: half }, // 設定平台南側欄杆
      { name: "west", axis: "z", fixed: -half }, // 設定平台西側欄杆
      { name: "east", axis: "z", fixed: half } // 設定平台東側欄杆
    ]; // 結束欄杆方向設定
    sides.forEach((side) => { // 逐一建立四側欄杆
      const segments = []; // 儲存移除橋頭缺口後的欄杆區段
      let cursor = -half; // 設定目前欄杆區段起點
      openings[side.name].sort((first, second) => first - second).forEach((center) => { // 依序切出每個橋頭入口
        const gapStart = Math.max(-half, center - openingWidth / 2); // 計算入口缺口起點
        const gapEnd = Math.min(half, center + openingWidth / 2); // 計算入口缺口終點
        if (gapStart > cursor + 0.08) segments.push([cursor, gapStart]); // 儲存缺口前的欄杆區段
        cursor = Math.max(cursor, gapEnd); // 將欄杆起點移至缺口另一側
      }); // 結束入口缺口切分
      if (cursor < half - 0.08) segments.push([cursor, half]); // 儲存最後一段欄杆
      segments.forEach((segment) => { // 逐段建立欄杆與支柱
        const positions = [segment[0]]; // 設定欄杆區段起始支柱位置
        for (let position = segment[0] + 1.25; position < segment[1] - 0.1; position += 1.25) positions.push(position); // 沿欄杆均勻排列中間支柱
        positions.push(segment[1]); // 設定欄杆區段末端支柱位置
        positions.forEach((position) => { // 建立此區段的垂直支柱
          const x = side.axis === "x" ? position : side.fixed; // 計算支柱水平位置
          const z = side.axis === "x" ? side.fixed : position; // 計算支柱深度位置
          box(group, [0.13, 0.82, 0.13], mats.stripeYellow, [x, 0.56, z]); // 建立醒目的黃色欄杆支柱
        }); // 結束此區段支柱建立
        for (let index = 0; index < positions.length - 1; index += 1) { // 在相鄰支柱間架設橫桿
          const start = positions[index]; // 讀取目前欄杆橫桿起點
          const end = positions[index + 1]; // 讀取目前欄杆橫桿終點
          const center = (start + end) / 2; // 計算欄杆橫桿中心位置
          const length = end - start; // 計算欄杆橫桿長度
          const x = side.axis === "x" ? center : side.fixed; // 計算欄杆橫桿水平位置
          const z = side.axis === "x" ? side.fixed : center; // 計算欄杆橫桿深度位置
          const topSize = side.axis === "x" ? [length, 0.13, 0.13] : [0.13, 0.13, length]; // 設定上層欄杆橫桿尺寸
          const lowerSize = side.axis === "x" ? [length, 0.07, 0.07] : [0.07, 0.07, length]; // 設定下層欄杆橫桿尺寸
          box(group, topSize, mats.stripeYellow, [x, 0.94, z]); // 建立黃色頂層防護橫桿
          box(group, lowerSize, mats.white, [x, 0.66, z]); // 建立白色下層欄杆裝飾線
        } // 結束欄杆橫桿建立
      }); // 結束平台此側欄杆建立
    }); // 結束平台四側欄杆建立
  } // 結束平台欄杆建立程序
  function cylinder(parent, radiusTop, radiusBottom, heightValue, material, position, sides) { // 建立多邊形圓柱
    const geometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, heightValue, sides || 7, 1); // 建立低面數圓柱幾何
    const mesh = new THREE.Mesh(geometry, material); // 建立圓柱網格
    mesh.position.set(position[0], position[1], position[2]); // 設定圓柱位置
    mesh.castShadow = true; // 讓圓柱投射陰影
    mesh.receiveShadow = true; // 讓圓柱接收陰影
    parent.add(mesh); // 將圓柱加入父物件
    return mesh; // 回傳建立完成的圓柱
  } // 結束圓柱建立工具
  function capsule(parent, radius, cylinderLength, material, position, rotation) { // 以圓柱與球端組成膠囊模型
    const group = new THREE.Group(); // 建立膠囊零件群組
    group.position.set(position[0], position[1], position[2]); // 設定膠囊群組位置
    if (rotation) group.rotation.set(rotation[0], rotation[1], rotation[2]); // 套用膠囊群組旋轉
    const core = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, cylinderLength, 8), material); // 建立膠囊中央圓柱
    core.castShadow = true; // 讓膠囊中央圓柱投射陰影
    core.receiveShadow = true; // 讓膠囊中央圓柱接收陰影
    group.add(core); // 將中央圓柱加入膠囊群組
    const capGeometry = new THREE.SphereGeometry(radius, 8, 6); // 建立膠囊兩端的球形幾何
    const topCap = new THREE.Mesh(capGeometry, material); // 建立膠囊上端圓弧
    topCap.position.y = cylinderLength / 2; // 將上端圓弧接在圓柱頂端
    topCap.castShadow = true; // 讓上端圓弧投射陰影
    group.add(topCap); // 將上端圓弧加入膠囊群組
    const bottomCap = new THREE.Mesh(capGeometry, material); // 建立膠囊下端圓弧
    bottomCap.position.y = -cylinderLength / 2; // 將下端圓弧接在圓柱底端
    bottomCap.castShadow = true; // 讓下端圓弧投射陰影
    group.add(bottomCap); // 將下端圓弧加入膠囊群組
    parent.add(group); // 將膠囊群組加入指定父物件
    return group; // 回傳膠囊群組供關節動畫使用
  } // 結束膠囊模型建立工具
  function addStripedPlatform(platform, platformIndex) { // 建立帶有黃黑斜紋的方形浮島
    const group = new THREE.Group(); // 建立平台物件群組
    group.position.set(platform.x, platform.h, platform.z); // 將平台群組定位於海面上
    scene.add(group); // 將平台群組加入場景
    box(group, [platform.size, 0.72, platform.size], mats.soil, [0, -0.36, 0]); // 建立厚實的土層底座
    const grass = box(group, [platform.size + 0.12, 0.17, platform.size + 0.12], mats.grass, [0, 0.07, 0]); // 建立草地平台表面
    grass.userData.platformIndex = platformIndex; // 標記草地所屬的平台編號
    walkableSurfaces.push(grass); // 將草地加入可行走表面清單
    const half = platform.size / 2; // 計算平台半徑
    const stripeMaterial = [mats.stripeYellow, mats.stripeBlack]; // 建立黃黑相間條紋材質組
    for (let x = -half + 0.22, index = 0; x < half - 0.12; x += 0.72, index += 1) { // 沿平台前側排列斜紋
      box(group, [0.34, 0.72, 0.05], stripeMaterial[index % 2], [x, -0.36, half + 0.035], [0, 0, -0.56]); // 建立前側斜向警示條紋
    } // 結束平台前側斜紋排列
    for (let z = -half + 0.22, index = 0; z < half - 0.12; z += 0.72, index += 1) { // 沿平台右側排列斜紋
      box(group, [0.05, 0.72, 0.34], stripeMaterial[index % 2], [half + 0.035, -0.36, z], [0, 0.56, 0]); // 建立右側斜向警示條紋
    } // 結束平台右側斜紋排列
    for (let z = -half + 0.22, index = 0; z < half - 0.12; z += 0.72, index += 1) { // 沿平台左側排列斜紋
      box(group, [0.05, 0.72, 0.34], stripeMaterial[index % 2], [-half - 0.035, -0.36, z], [0, 0.56, 0]); // 建立左側斜向警示條紋
    } // 結束平台左側斜紋排列
    addPlatformRailings(group, platform, platformIndex); // 為此島嶼外圍安裝黃色防護欄杆
  } // 結束斜紋平台建立工具
  platforms.forEach((platform, index) => addStripedPlatform(platform, index)); // 建立五座黃黑斜紋且設有欄杆的浮島
  function addBridge(startPoint, endPoint, y, bridgeIndex) { // 建立連接任意方向平台的黃色欄杆橋
    const group = new THREE.Group(); // 建立橋梁物件群組
    const deltaX = endPoint[0] - startPoint[0]; // 計算橋梁的水平位移
    const deltaZ = endPoint[1] - startPoint[1]; // 計算橋梁的深度位移
    const length = Math.hypot(deltaX, deltaZ); // 計算橋梁長度
    group.position.set((startPoint[0] + endPoint[0]) / 2, y, (startPoint[1] + endPoint[1]) / 2); // 將橋梁放在兩座平台之間
    group.rotation.y = Math.atan2(-deltaZ, deltaX); // 讓橋梁沿著兩端平台方向旋轉
    scene.add(group); // 將橋梁群組加入場景
    box(group, [length + 0.55, 0.18, 1.18], mats.darkWood, [0, 0, 0]); // 建立深色橋面底板
    const deck = box(group, [length + 0.42, 0.12, 1.02], mats.wood, [0, 0.13, 0]); // 建立木質橋面
    deck.userData.bridgeIndex = bridgeIndex; // 標記橋面所屬的橋梁編號
    walkableSurfaces.push(deck); // 將橋面加入可行走表面清單
    for (const side of [-1, 1]) { // 在橋的兩側設置欄杆
      box(group, [length + 0.3, 0.12, 0.12], mats.stripeYellow, [0, 0.92, side * 0.55]); // 建立黃色橋面扶手
      box(group, [length + 0.25, 0.08, 0.08], mats.white, [0, 0.74, side * 0.55]); // 建立扶手白色裝飾線
      for (let x = -length / 2 + 0.25; x < length / 2; x += 0.68) { // 沿欄杆排列黃色立柱
        box(group, [0.12, 0.74, 0.12], mats.stripeYellow, [x, 0.49, side * 0.55]); // 建立橋梁欄杆立柱
      } // 結束欄杆立柱排列
    } // 結束橋梁兩側欄杆建立
  } // 結束橋梁建立工具
  bridgeLinks.forEach((link, index) => addBridge(link.fromPoint, link.toPoint, 1.16, index)); // 建立中央主島連接四座周邊島嶼的橋梁
  createStampMarkers(); // 在五座島嶼上放置六個橘色集章圓圈
  function addTree(x, z, platformIndex, variant) { // 建立方塊樹幹與三顆多面體樹冠的樹木
    const group = new THREE.Group(); // 建立樹木物件群組
    const platform = platforms[platformIndex]; // 讀取樹木所在平台
    group.position.set(x, platform.h + 0.16, z); // 將樹木放置於平台草地
    scene.add(group); // 將樹木群組加入場景
    addPlayerCircleBlocker(x, z, 1, platformIndex); // 避免玩家穿過樹幹與低垂樹冠範圍
    const trunkHeight = 1.55 + variant * 0.12; // 設定不同高度樹幹
    box(group, [0.36, trunkHeight, 0.36], mats.trunk, [0, trunkHeight / 2, 0]); // 建立方形低多邊形樹幹
    const crownMaterial = variant % 2 === 0 ? mats.green : mats.purple; // 交替使用綠色與紫色樹冠
    const crowns = [ // 設定三顆大小不同的樹冠形狀與位置
      { r: 0.78, p: [-0.38, trunkHeight + 0.05, 0.02] }, // 設定左下方小樹冠
      { r: 1.02, p: [0.34, trunkHeight + 0.2, 0.05] }, // 設定右側最大樹冠
      { r: 0.7, p: [-0.02, trunkHeight + 0.92, -0.08] } // 設定頂端中型樹冠
    ]; // 結束樹冠形狀設定
    crowns.forEach((crown, index) => { // 逐一建立三顆樹冠
      const shade = index === 1 ? crownMaterial : index === 0 ? mats.lime : crownMaterial; // 交替樹冠明暗層次
      const crownMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(crown.r, 0), shade); // 建立低面數二十面體樹冠
      crownMesh.position.set(crown.p[0], crown.p[1], crown.p[2]); // 設定樹冠位置
      crownMesh.rotation.set(0.13 * index, 0.27 * index, 0.09 * index); // 讓多面體樹冠呈現自然角度
      crownMesh.castShadow = true; // 讓樹冠投射陰影
      crownMesh.receiveShadow = true; // 讓樹冠接收陰影
      group.add(crownMesh); // 將樹冠加入樹木群組
    }); // 結束三顆樹冠建立
  } // 結束樹木建立工具
  function addBench(x, z, platformIndex, rotationY) { // 建立木製長椅與支架
    const group = new THREE.Group(); // 建立長椅物件群組
    const platform = platforms[platformIndex]; // 讀取長椅所在平台
    group.position.set(x, platform.h + 0.17, z); // 將長椅放置於平台草地
    group.rotation.y = rotationY || 0; // 設定長椅朝向
    scene.add(group); // 將長椅群組加入場景
    addPlayerBoxBlocker(x, z, 1.05, 0.42, rotationY || 0, platformIndex); // 避免玩家穿過長椅與靠背
    for (let i = 0; i < 3; i += 1) { // 建立三條並排木質椅板
      box(group, [2.05, 0.12, 0.18], mats.wood, [0, 0.55, -0.2 + i * 0.2]); // 建立長椅椅面木板
    } // 結束椅面木板建立
    for (const xLeg of [-0.68, 0.68]) { // 建立長椅左右金屬支架
      box(group, [0.12, 0.52, 0.12], mats.metal, [xLeg, 0.28, 0]); // 建立長椅支架腳
      box(group, [0.18, 0.09, 0.62], mats.metal, [xLeg, 0.08, 0]); // 建立支架底部橫桿
    } // 結束長椅支架建立
    box(group, [2.05, 0.12, 0.14], mats.wood, [0, 0.92, -0.34], [0.08, 0, 0]); // 建立長椅靠背
    for (const xLeg of [-0.68, 0.68]) { // 建立長椅靠背支撐
      box(group, [0.1, 0.55, 0.12], mats.metal, [xLeg, 0.77, -0.34], [0, 0, -0.16]); // 建立靠背支撐腳
    } // 結束靠背支撐建立
  } // 結束長椅建立工具
  function addLamp(x, z, platformIndex) { // 建立低多邊形路燈
    const group = new THREE.Group(); // 建立路燈物件群組
    const platform = platforms[platformIndex]; // 讀取路燈所在平台
    group.position.set(x, platform.h + 0.16, z); // 將路燈放置於平台草地
    scene.add(group); // 將路燈群組加入場景
    addPlayerCircleBlocker(x, z, 0.24, platformIndex); // 避免玩家穿過路燈柱
    cylinder(group, 0.11, 0.16, 0.16, mats.metal, [0, 0.08, 0], 7); // 建立路燈底座
    cylinder(group, 0.065, 0.09, 2.8, mats.metal, [0, 1.52, 0], 7); // 建立細長金屬燈柱
    box(group, [0.75, 0.12, 0.12], mats.metal, [0.28, 2.79, 0]); // 建立彎曲造型的燈臂
    box(group, [0.38, 0.3, 0.36], mats.lamp, [0.59, 2.59, 0]); // 建立暖色發光燈罩
    box(group, [0.56, 0.08, 0.52], mats.metal, [0.59, 2.77, 0]); // 建立燈罩頂蓋
  } // 結束路燈建立工具
  function addGardenFlowers() { // 在右側平台建立成簇的低多邊形花園花朵
    const flowerColors = [0xff4f88, 0xffc72f, 0xf8f2e4, 0xb44de2, 0xff7348]; // 設定粉紅、金黃、乳白、紫色與珊瑚色花瓣
    const locations = [[11.2, -0.55], [11.25, 0.72], [12.25, 0.28], [12.55, 1.72], [13.35, 0.75], [13.55, 2.45], [11.15, 1.9], [14.05, -0.35], [14.3, 0.85]]; // 安排避開樹木、長椅與集章圈的花叢座標
    locations.forEach((location, flowerIndex) => { // 逐一建立花朵與花莖
      const group = new THREE.Group(); // 建立單朵花的物件群組
      const flowerX = location[0]; // 讀取花朵水平位置
      const flowerZ = location[1]; // 讀取花朵深度位置
      const flowerY = platforms[2].h + 0.16; // 計算右島花園草地高度
      group.position.set(flowerX, flowerY, flowerZ); // 將花朵放置在右島草地
      scene.add(group); // 將花朵加入三維場景
      cylinder(group, 0.035, 0.045, 0.48, mats.green, [0, 0.24, 0], 5); // 建立細長的多邊形綠色花莖
      const centerMaterial = flowerIndex % 2 === 0 ? mats.lamp : mats.stripeYellow; // 交替設定亮色花朵中心
      const center = new THREE.Mesh(new THREE.IcosahedronGeometry(0.095, 0), centerMaterial); // 建立低多邊形花心
      center.position.y = 0.52; // 將花心放在花莖頂端
      center.castShadow = true; // 讓花心投射柔和陰影
      group.add(center); // 將花心加入花朵群組
      const petalMaterial = new THREE.MeshStandardMaterial({ color: flowerColors[flowerIndex % flowerColors.length], roughness: 0.82, flatShading: true }); // 建立高飽和低多邊形花瓣材質
      for (let petalIndex = 0; petalIndex < 5; petalIndex += 1) { // 繞花心排列五片多面體花瓣
        const angle = petalIndex * Math.PI * 2 / 5; // 計算每片花瓣的環繞角度
        const petal = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12, 0), petalMaterial); // 建立低多邊形花瓣
        petal.position.set(Math.sin(angle) * 0.16, 0.51, Math.cos(angle) * 0.16); // 將花瓣環繞放在花心周圍
        petal.scale.set(1, 0.72, 1.25); // 將多面體花瓣壓成自然花瓣形狀
        petal.castShadow = true; // 讓花瓣投射柔和陰影
        group.add(petal); // 將花瓣加入花朵群組
      } // 結束五片花瓣建立
      addPlayerCircleBlocker(flowerX, flowerZ, 0.3, 2); // 避免玩家穿過花莖與花叢
    }); // 結束花園花朵建立
  } // 結束花園花朵建立程序
  function addStonePath() { // 沿北側島嶼入口至集章點鋪設石頭步道
    const stones = [[0.15, -9.72, 0.52], [0.2, -10.38, 0.48], [0.55, -10.98, 0.52], [0.88, -11.58, 0.47], [1.32, -12.15, 0.52]]; // 設定由橋頭蜿蜒至北島集章點的石塊位置
    stones.forEach((stone, stoneIndex) => { // 逐一建立石頭步道踏石
      const pathStone = new THREE.Mesh(new THREE.DodecahedronGeometry(stone[2], 0), mats.pathStone); // 建立低多邊形灰藍色踏石
      pathStone.scale.set(1.25, 0.19, 0.82); // 將多面體壓成可行走的扁平石板
      pathStone.position.set(stone[0], platforms[3].h + 0.22, stone[1]); // 將踏石放在北島草地上方
      pathStone.rotation.y = stoneIndex * 0.36; // 交錯旋轉石塊使步道自然蜿蜒
      pathStone.castShadow = true; // 讓踏石投射柔和陰影
      pathStone.receiveShadow = true; // 讓踏石接收場景陰影
      scene.add(pathStone); // 將踏石加入三維場景
    }); // 結束北島石頭步道建立
  } // 結束石頭步道建立程序
  function addBoat(phase, radiusX, radiusZ, color) { // 建立沿海面環形水路行駛的小船
    const group = new THREE.Group(); // 建立小船物件群組
    const hullMaterial = new THREE.MeshStandardMaterial({ color: color, roughness: 0.8, flatShading: true }); // 建立高飽和船身材質
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.32, 0.78), hullMaterial); // 建立短小的多邊形船身
    hull.position.y = 0.02; // 將船身放在水線附近
    hull.castShadow = true; // 讓船身投射柔和陰影
    hull.receiveShadow = true; // 讓船身接收海面光影
    group.add(hull); // 將船身加入小船群組
    const bow = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.8, 4), hullMaterial); // 建立四面錐形船頭
    bow.rotation.z = -Math.PI / 2; // 將船頭尖端朝向船身前方
    bow.position.set(0.94, 0.02, 0); // 將船頭接在船身前端
    bow.castShadow = true; // 讓船頭投射柔和陰影
    group.add(bow); // 將船頭加入小船群組
    box(group, [0.72, 0.12, 0.6], mats.wood, [-0.12, 0.24, 0]); // 建立小船中央木質座板
    box(group, [0.16, 0.3, 0.16], mats.darkWood, [-0.48, 0.31, 0]); // 建立簡潔的低矮船舵座
    const oarMaterial = new THREE.MeshStandardMaterial({ color: 0xf3cb8b, roughness: 0.84, flatShading: true }); // 建立淺木色船槳材質
    for (const side of [-1, 1]) { // 在船身兩側放置船槳
      const oar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.055, 1.05), oarMaterial); // 建立細長木槳
      oar.position.set(-0.15, 0.12, side * 0.63); // 將船槳擱在船舷兩側
      oar.rotation.x = side * 0.08; // 讓兩支船槳呈現自然斜放角度
      oar.castShadow = true; // 讓船槳投射柔和陰影
      group.add(oar); // 將船槳加入小船群組
    } // 結束船槳建立
    scene.add(group); // 將小船加入三維場景
    boats.push({ group: group, phase: phase, radiusX: radiusX, radiusZ: radiusZ }); // 儲存小船的環形航線與動畫相位
  } // 結束小船建立程序
  function addBackgroundIsland(angle, distance, radius, variant) { // 建立遠方低多邊形浮島與樹木
    const group = new THREE.Group(); // 建立遠方小島物件群組
    group.position.set(Math.sin(angle) * distance, 0, Math.cos(angle) * distance); // 將小島分布在主島周圍海面
    scene.add(group); // 將遠方小島加入場景
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(radius, 0), mats.backgroundRock); // 建立多面體岩石島底
    rock.scale.set(1, 0.36, 0.78); // 將岩石壓成漂浮島的扁平形狀
    rock.position.y = -0.28; // 將岩石底層沉入海面
    rock.castShadow = true; // 讓岩石島底投射陰影
    rock.receiveShadow = true; // 讓岩石島底接收陰影
    group.add(rock); // 將岩石島底加入小島群組
    const grassY = -0.28 + radius * 0.36 + 0.06; // 計算草地平台高度
    const grass = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.76, radius * 0.88, 0.16, 7), mats.backgroundGrass); // 建立多邊形小島草地
    grass.position.y = grassY; // 將草地放在岩石頂部
    grass.castShadow = true; // 讓小島草地投射陰影
    grass.receiveShadow = true; // 讓小島草地接收陰影
    group.add(grass); // 將草地加入小島群組
    const treeHeight = 1.05 + (variant % 2) * 0.2; // 設定遠方樹木高度
    const treeX = variant % 2 === 0 ? -radius * 0.22 : radius * 0.22; // 交錯安排遠方樹木位置
    cylinder(group, 0.08, 0.11, treeHeight, mats.trunk, [treeX, grassY + 0.08 + treeHeight / 2, 0], 5); // 建立遠方低多邊形樹幹
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(radius * 0.3, 0), variant % 2 === 0 ? mats.green : mats.lime); // 建立遠方多面體樹冠
    crown.position.set(treeX, grassY + 0.08 + treeHeight + radius * 0.22, 0); // 將樹冠放在樹幹頂端
    crown.castShadow = true; // 讓遠方樹冠投射陰影
    group.add(crown); // 將樹冠加入遠方小島
  } // 結束遠方小島建立工具
  const backgroundAngle = cameraAzimuth + Math.PI; // 計算攝影機視線後方的背景方向
  addBackgroundIsland(backgroundAngle - 1.05, 28, 2.7, 0); // 在遠方左側加入樹木小島
  addBackgroundIsland(backgroundAngle - 0.42, 24, 2.5, 1); // 在背景左中側加入樹木小島
  addBackgroundIsland(backgroundAngle + 0.38, 25, 2.8, 0); // 在背景右中側加入樹木小島
  addBackgroundIsland(backgroundAngle + 1.02, 31, 2.6, 1); // 在遠方右側加入樹木小島
  addBoat(0, 23, 21, 0xff6a3d); // 在遠方海面加入第一艘橘紅色小船
  addBoat(Math.PI * 2 / 3, 24, 22, 0xffca38); // 在海面另一側加入第二艘金黃色小船
  addBoat(Math.PI * 4 / 3, 22, 23, 0x37b8e4); // 在海面遠處加入第三艘藍色小船
  addTree(-15, -1.65, 0, 0); // 在擴大的左島種植綠色多面體樹
  addTree(-12.5, 1.85, 0, 1); // 在擴大的左島種植紫色多面體樹
  addTree(12.55, -1.75, 2, 0); // 在右島花園種植綠色多面體樹
  addTree(14.95, 1.65, 2, 1); // 在右島花園種植紫色多面體樹
  addTree(1.55, -14.45, 3, 0); // 在北側石頭步道島種植綠色多面體樹
  addTree(-1.55, 14.45, 4, 1); // 在擴大的南側島嶼種植紫色多面體樹
  addBench(-15.1, 1.55, 0, -0.25); // 在擴大的左島設置木製長椅
  addBench(15.05, -1.55, 2, Math.PI - 0.25); // 在右島花園設置木製長椅
  addBench(-1.55, -12.45, 3, Math.PI / 2); // 在北側石頭步道島設置長椅
  addBench(1.55, 12.45, 4, -Math.PI / 2); // 在擴大的南側島嶼設置長椅
  addLamp(-10.95, -2.35, 0); // 在擴大的左島入口設置路燈
  addLamp(10.95, 2.3, 2); // 在右島花園入口設置路燈
  addGardenFlowers(); // 為右側第三號花園平台加入多色花叢
  addStonePath(); // 為北側第四號平台鋪設蜿蜒石頭步道
  function addPingPongTable(x, z, withScoreboard) { // 建立中央平台標準低多邊形桌球桌
    const group = new THREE.Group(); // 建立桌球桌物件群組
    group.position.set(x, platforms[1].h + 0.18, z); // 將桌球桌置於中央平台指定位置
    scene.add(group); // 將桌球桌群組加入場景
    addPlayerBoxBlocker(x, z, 2.8, 1.62, 0, 1); // 阻止玩家穿越桌面與桌腳範圍
    const blue = new THREE.MeshStandardMaterial({ color: 0x126fce, roughness: 0.82, flatShading: true }); // 建立高飽和藍色桌面材質
    const tableLength = 5.2; // 設定桌球桌長度
    const tableWidth = 2.9; // 設定桌球桌寬度
    box(group, [tableLength, 0.16, tableWidth], mats.darkWood, [0, 1.12, 0]); // 建立桌面下方深色底板
    box(group, [tableLength, 0.13, tableWidth], blue, [0, 1.25, 0]); // 建立藍色桌面
    box(group, [tableLength - 0.16, 0.025, 0.055], mats.white, [0, 1.33, -tableWidth / 2 + 0.1]); // 建立桌面遠側白色邊線
    box(group, [tableLength - 0.16, 0.025, 0.055], mats.white, [0, 1.33, tableWidth / 2 - 0.1]); // 建立桌面近側白色邊線
    box(group, [0.055, 0.025, tableWidth - 0.2], mats.white, [-tableLength / 2 + 0.1, 1.33, 0]); // 建立桌面左側白色邊線
    box(group, [0.055, 0.025, tableWidth - 0.2], mats.white, [tableLength / 2 - 0.1, 1.33, 0]); // 建立桌面右側白色邊線
    box(group, [0.045, 0.026, tableWidth - 0.2], mats.white, [0, 1.34, 0]); // 建立桌面中央白色分隔線
    for (const xLeg of [-2.05, 2.05]) { // 建立桌球桌兩側支撐腳
      box(group, [0.13, 1.0, 0.13], mats.metal, [xLeg, 0.52, 0]); // 建立桌球桌金屬桌腳
      box(group, [0.86, 0.1, 0.13], mats.metal, [xLeg, 0.12, 0]); // 建立桌腳橫向底座
    } // 結束桌球桌支撐腳建立
    box(group, [0.07, 0.55, tableWidth + 0.18], mats.white, [0, 1.64, 0]); // 建立桌球網白色網面
    box(group, [0.09, 0.08, tableWidth + 0.24], mats.darkWood, [0, 1.94, 0]); // 建立桌球網頂端深色布帶
    for (const zPost of [-tableWidth / 2 - 0.12, tableWidth / 2 + 0.12]) { // 建立球網兩側支架
      cylinder(group, 0.035, 0.035, 0.72, mats.metal, [0, 1.64, zPost], 6); // 建立球網金屬立柱
    } // 結束球網支架建立
    if (withScoreboard) { // 僅為主比賽桌設置計分牌
      addScoreboard(group); // 在桌球桌旁建立計分牌
      addPlayerBoxBlocker(x + 3.35, z - 1.25, 0.72, 0.42, 0, 1); // 避免玩家穿過桌旁計分牌
    } // 結束計分牌碰撞體建立
  } // 結束桌球桌建立程序
  function addScoreboard(parent) { // 建立帶有數字顯示的計分牌
    const board = new THREE.Group(); // 建立計分牌物件群組
    board.position.set(3.35, 0, -1.25); // 將計分牌放在桌球桌右側
    parent.add(board); // 將計分牌加入桌球桌群組
    box(board, [1.32, 0.84, 0.16], mats.darkWood, [0, 2.17, 0]); // 建立深色計分牌外框
    const display = new THREE.MeshStandardMaterial({ color: 0x173b4d, roughness: 0.8, flatShading: true }); // 建立深藍色數字底板材質
    box(board, [1.12, 0.56, 0.04], display, [0, 2.19, 0.105]); // 建立計分牌顯示區
    box(board, [0.07, 0.72, 0.07], mats.metal, [-0.42, 1.68, 0]); // 建立計分牌左支柱
    box(board, [0.07, 0.72, 0.07], mats.metal, [0.42, 1.68, 0]); // 建立計分牌右支柱
    box(board, [0.78, 0.08, 0.45], mats.metal, [0, 1.29, 0]); // 建立計分牌底座
    const digit = new THREE.MeshStandardMaterial({ color: 0xffdf78, emissive: 0x4a2d0b, flatShading: true }); // 建立暖黃色計分數字材質
    box(board, [0.24, 0.37, 0.055], digit, [-0.28, 2.2, 0.14]); // 顯示主隊三分數字
    box(board, [0.24, 0.37, 0.055], digit, [0.28, 2.2, 0.14]); // 顯示客隊二分數字
    box(board, [0.08, 0.08, 0.06], mats.white, [0, 2.2, 0.145]); // 顯示兩隊比分分隔符
  } // 結束計分牌建立程序
  addPingPongTable(0, -2.8, true); // 在中央平台北側放置第一張藍色桌球桌與計分牌
  addPingPongTable(0, 2.8, false); // 在中央平台南側放置第二張藍色桌球桌
  function addTableTennisDuel() { // 在第一張桌球桌兩端建立持拍對打的路人
    const tableZ = -2.8; // 設定正在進行比賽的桌球桌深度位置
    const players = [-1, 1].map((side, index) => { // 在球桌兩端各建立一位對打角色
      const group = new THREE.Group(); // 建立固定位置的對打角色群組
      group.position.set(side * 3.25, platforms[1].h + 0.18, tableZ); // 將角色站在球桌端線外側
      scene.add(group); // 將對打角色加入三維場景
      addPlayerCircleBlocker(side * 3.25, tableZ, 0.48, 1); // 避免玩家穿過桌球對打角色
      const character = createCharacter({ shirtColor: index === 0 ? 0xf14447 : 0x287ce0, pantsColor: index === 0 ? 0x30445f : 0x292f42, hairColor: index === 0 ? 0x382a25 : 0x422c20, hairStyle: index === 0 ? "sidePart" : "highPonytail", hatStyle: index === 0 ? "sportsHeadband" : "baseballCap", hatColor: index === 0 ? 0x2dc1df : 0xffc72e, bottomStyle: index === 0 ? "sportsShorts" : "dailyPants", hoodie: false, backpack: false, paddle: true }); // 建立色彩鮮明且手持球拍的比賽角色
      group.add(character.person); // 將低多邊形角色放入球桌旁
      character.person.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2; // 讓兩位球員面向球桌與對手
      character.arms.left.joint.rotation.z = side < 0 ? -0.3 : 0.3; // 將非持拍手調整為自然平衡姿勢
      character.arms.right.joint.rotation.z = side < 0 ? 0.5 : -0.5; // 抬起持拍手準備揮拍
      return { group: group, person: character.person, arms: character.arms, legs: character.legs, phase: index * Math.PI }; // 保存角色肢體供對打動畫更新
    }); // 結束桌球兩端角色建立
    tableTennisPlayers.push.apply(tableTennisPlayers, players); // 將兩位球員加入對打動畫清單
    rallyBall.mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 1), new THREE.MeshStandardMaterial({ color: 0xfff5dc, roughness: 0.5, flatShading: true })); // 建立來回飛行的白色桌球
    rallyBall.mesh.castShadow = true; // 讓動態桌球投射柔和陰影
    scene.add(rallyBall.mesh); // 將動態桌球加入場景
    rallyBall.phase = 0.7; // 設定桌球飛行動畫初始相位
  } // 結束桌球對打角色建立程序
  addTableTennisDuel(); // 在第一張桌球桌兩端安排兩位路人對打
  function createLimb(parent, side, isArm, sleeveMaterial, skinMaterial, shoeMaterial) { // 建立具有肩肘或髖膝關節的膠囊四肢
    const upperLength = 0.4; // 設定四肢上段膠囊長度
    const lowerLength = isArm ? 0.34 : 0.32; // 設定四肢下段膠囊長度
    const upperRadius = isArm ? 0.1 : 0.12; // 設定四肢上段膠囊半徑
    const lowerRadius = isArm ? 0.085 : 0.1; // 設定四肢下段膠囊半徑
    const joint = new THREE.Group(); // 建立肩關節或髖關節群組
    joint.position.set(side * (isArm ? 0.32 : 0.15), isArm ? 1.48 : 0.74, 0); // 設定肢體根部關節位置
    parent.add(joint); // 將根部關節加入人物身體
    const rootJoint = new THREE.Mesh(new THREE.SphereGeometry(upperRadius * 1.12, 8, 6), sleeveMaterial); // 建立肩部或髖部球形關節
    rootJoint.castShadow = true; // 讓根部關節投射陰影
    joint.add(rootJoint); // 將根部關節球加入關節群組
    capsule(joint, upperRadius, upperLength - upperRadius * 2, sleeveMaterial, [0, -upperLength / 2, 0]); // 建立四肢上段膠囊
    const bend = new THREE.Group(); // 建立肘關節或膝關節群組
    bend.position.y = -upperLength; // 將彎曲關節放在上段末端
    joint.add(bend); // 將彎曲關節接到根部關節
    const bendJoint = new THREE.Mesh(new THREE.SphereGeometry(lowerRadius * 1.08, 8, 6), sleeveMaterial); // 建立肘部或膝部球形關節
    bendJoint.castShadow = true; // 讓彎曲關節投射陰影
    bend.add(bendJoint); // 將彎曲關節球加入下段群組
    capsule(bend, lowerRadius, lowerLength - lowerRadius * 2, sleeveMaterial, [0, -lowerLength / 2, 0]); // 建立四肢下段膠囊
    const end = new THREE.Group(); // 建立手腕或腳踝關節群組
    end.position.y = -lowerLength; // 將末端關節接在下段膠囊尾端
    bend.add(end); // 將末端關節加入彎曲關節群組
    if (isArm) capsule(end, 0.07, 0.08, skinMaterial, [0, 0, 0.03], [Math.PI / 2, 0, 0]); // 建立可擺動的膠囊手掌
    if (!isArm) capsule(end, 0.075, 0.13, shoeMaterial, [0, -0.045, 0.08], [Math.PI / 2, 0, 0]); // 建立朝前的膠囊鞋子
    return { joint: joint, bend: bend, end: end }; // 回傳關節群組供步行動畫控制
  } // 結束四肢關節建立工具
  function addHeadwear(head, style, color) { // 依照設定替球形頭部配戴不同帽子或裝飾
    if (!style || style === "none") return; // 沒有指定帽型時保留頭髮造型
    const hatMaterial = new THREE.MeshStandardMaterial({ color: color, roughness: 0.78, flatShading: true }); // 建立帽子主色材質
    const trimMaterial = new THREE.MeshStandardMaterial({ color: 0xffd642, roughness: 0.72, flatShading: true }); // 建立皇冠與帽飾金色材質
    if (style === "swimCap") { // 建立貼合頭部的低多邊形泳帽
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), hatMaterial); // 建立覆蓋頭頂的泳帽帽身
      cap.position.y = 0.08; // 將泳帽帽身貼合頭頂
      cap.scale.set(1.05, 0.95, 1.05); // 將泳帽調整為貼合頭型的比例
      cap.castShadow = true; // 讓泳帽投射陰影
      head.add(cap); // 將泳帽帽身加入頭部
      const edge = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.025, 5, 10), trimMaterial); // 建立泳帽邊緣裝飾
      edge.rotation.x = Math.PI / 2; // 將泳帽邊緣轉為水平環形
      edge.position.y = 0.04; // 將泳帽邊緣放在額頭上方
      head.add(edge); // 將泳帽邊緣加入頭部
    } // 結束泳帽造型
    if (style === "baseballCap") { // 建立鴨舌帽造型
      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), hatMaterial); // 建立鴨舌帽半球帽冠
      crown.position.y = 0.16; // 將帽冠放在頭頂
      crown.castShadow = true; // 讓帽冠投射陰影
      head.add(crown); // 將鴨舌帽帽冠加入頭部
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.055, 8), hatMaterial); // 建立鴨舌帽帽簷
      brim.scale.z = 0.58; // 將帽簷壓成向前伸出的橢圓
      brim.position.set(0, 0.14, 0.12); // 將帽簷朝人物正前方
      brim.castShadow = true; // 讓帽簷投射陰影
      head.add(brim); // 將帽簷加入頭部
    } // 結束鴨舌帽造型
    if (style === "crown") { // 建立皇冠造型
      const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.12, 8), trimMaterial); // 建立皇冠底部金環
      crownBand.position.y = 0.34; // 將皇冠底環放在頭頂
      crownBand.castShadow = true; // 讓皇冠底環投射陰影
      head.add(crownBand); // 將皇冠底環加入頭部
      const crownBody = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.24, 6), trimMaterial); // 建立皇冠錐形冠身
      crownBody.position.y = 0.49; // 將冠身放在底環上方
      crownBody.castShadow = true; // 讓冠身投射陰影
      head.add(crownBody); // 將冠身加入頭部
      for (let point = 0; point < 5; point += 1) { // 沿皇冠頂端排列五個尖角
        const angle = point * Math.PI * 2 / 5; // 計算皇冠尖角的環繞角度
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.2, 5), trimMaterial); // 建立皇冠尖角
        spike.position.set(Math.sin(angle) * 0.2, 0.68, Math.cos(angle) * 0.2); // 將尖角排列在冠身邊緣
        spike.castShadow = true; // 讓皇冠尖角投射陰影
        head.add(spike); // 將尖角加入頭部
      } // 結束皇冠尖角排列
      const jewel = new THREE.Mesh(new THREE.IcosahedronGeometry(0.075, 0), new THREE.MeshStandardMaterial({ color: 0xf04473, flatShading: true })); // 建立皇冠正面的寶石
      jewel.position.set(0, 0.43, 0.29); // 將寶石放在皇冠正面
      head.add(jewel); // 將寶石加入頭部
    } // 結束皇冠造型
    if (style === "trafficCone") { // 建立三角錐帽造型
      const coneHat = new THREE.Mesh(new THREE.ConeGeometry(0.23, 0.62, 6), hatMaterial); // 建立鮮明六面三角錐帽
      coneHat.position.y = 0.53; // 將三角錐帽放在頭頂
      coneHat.castShadow = true; // 讓三角錐帽投射陰影
      head.add(coneHat); // 將三角錐帽加入頭部
      const coneBand = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.07, 8), mats.white); // 建立三角錐帽白色反光條
      coneBand.position.y = 0.39; // 將反光條放在帽身下方
      head.add(coneBand); // 將反光條加入頭部
    } // 結束三角錐帽造型
    if (style === "sportsHeadband" || style === "sunVisor") { // 建立運動頭帶或運動遮陽帽造型
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 6, 12), hatMaterial); // 建立環繞頭部的運動頭帶
      band.rotation.x = Math.PI / 2; // 將頭帶轉成水平環狀
      band.position.y = 0.1; // 將頭帶放在額頭高度
      band.castShadow = true; // 讓頭帶投射陰影
      head.add(band); // 將頭帶加入頭部
      if (style === "sunVisor") { // 為遮陽帽加上前方帽簷
        const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.055, 8), hatMaterial); // 建立運動遮陽帽帽簷
        visor.scale.z = 0.58; // 將帽簷壓成向前伸出的橢圓
        visor.position.set(0, 0.11, 0.13); // 將帽簷朝人物正前方
        visor.castShadow = true; // 讓帽簷投射陰影
        head.add(visor); // 將帽簷加入頭部
      } // 結束遮陽帽帽簷建立
    } // 結束運動頭帶與遮陽帽造型
    if (style === "earmuffs") { // 建立耳罩式耳機造型
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.045, 6, 12, Math.PI), hatMaterial); // 建立跨過頭頂的耳機弧形頭帶
      band.rotation.z = Math.PI; // 將耳機頭帶弧線轉向頭頂
      band.position.y = 0.06; // 將耳機頭帶放在頭頂
      head.add(band); // 將耳機頭帶加入頭部
      for (const side of [-1, 1]) { // 在頭部兩側安裝耳罩
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 8), trimMaterial); // 建立低多邊形耳機耳罩
        cup.rotation.z = Math.PI / 2; // 將耳罩圓面轉向人物臉部
        cup.position.set(side * 0.32, -0.02, 0); // 將耳罩貼合頭部兩側
        cup.castShadow = true; // 讓耳罩投射陰影
        head.add(cup); // 將耳罩加入頭部
      } // 結束耳罩安裝
    } // 結束耳罩式耳機造型
    if (style === "paddleHairband") { // 建立迷你桌球拍造型髮箍
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 6, 12), hatMaterial); // 建立環繞頭部的髮箍
      band.rotation.x = Math.PI / 2; // 將髮箍調整為水平環形
      band.position.y = 0.13; // 將髮箍放在頭頂下緣
      head.add(band); // 將髮箍加入頭部
      for (const side of [-1, 1]) { // 在髮箍左右各裝一支迷你球拍
        const paddle = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.035, 6), new THREE.MeshStandardMaterial({ color: side < 0 ? 0xe83e4f : 0x202832, roughness: 0.8, flatShading: true })); // 建立紅色或黑色迷你球拍拍面
        paddle.rotation.x = Math.PI / 2; // 將拍面朝向前方
        paddle.position.set(side * 0.19, 0.36, -0.01); // 將迷你拍面固定在頭頂兩側
        paddle.castShadow = true; // 讓迷你拍面投射陰影
        head.add(paddle); // 將迷你拍面加入頭部
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.13, 5), mats.wood); // 建立迷你球拍握把
        handle.rotation.x = Math.PI / 2; // 將握把朝向拍面
        handle.position.set(side * 0.19, 0.26, -0.01); // 將握把接在迷你拍面下方
        head.add(handle); // 將迷你握把加入頭部
      } // 結束迷你桌球拍髮箍裝飾
    } // 結束迷你桌球拍髮箍造型
    if (style === "partyHat") { // 建立派對尖帽造型
      const partyHat = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.66, 7), hatMaterial); // 建立七面派對尖帽
      partyHat.position.y = 0.55; // 將尖帽放在頭頂
      partyHat.castShadow = true; // 讓尖帽投射陰影
      head.add(partyHat); // 將尖帽加入頭部
      const pompom = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09, 0), trimMaterial); // 建立派對帽頂端絨球
      pompom.position.y = 0.91; // 將絨球放在尖帽頂端
      head.add(pompom); // 將絨球加入頭部
    } // 結束派對尖帽造型
  } // 結束頭部帽型建立工具
  function addHairMesh(head, geometry, material, position, scale) { // 建立可投射陰影的低多邊形髮束
    const strand = new THREE.Mesh(geometry, material); // 建立共用髮色的髮束網格
    strand.position.set(position[0], position[1], position[2]); // 設定髮束位置
    strand.scale.set(scale[0], scale[1], scale[2]); // 設定髮束比例
    strand.castShadow = true; // 讓髮束投射柔和陰影
    strand.receiveShadow = true; // 讓髮束接收場景陰影
    head.add(strand); // 將髮束加入頭部群組
    return strand; // 回傳建立完成的髮束
  } // 結束髮束建立工具
  function addHairstyle(head, style, material) { // 依照外觀設定建立低多邊形髮型並回傳動態髮束
    const selectedStyle = style || "short"; // 為未指定髮型的角色套用短髮
    const motions = []; // 儲存走路時可輕微擺動的髮束群組
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), material); // 建立覆蓋頭頂的基礎半球髮型
    cap.position.y = 0.02; // 將基礎髮型放在球形頭部上半部
    cap.castShadow = true; // 讓基礎髮型投射陰影
    cap.receiveShadow = true; // 讓基礎髮型接收陰影
    head.add(cap); // 將基礎髮型加入頭部群組
    if (selectedStyle === "doublePonytail") { // 建立左右雙馬尾髮型
      for (const side of [-1, 1]) { // 在頭部左右兩側建立馬尾
        const ponytail = new THREE.Group(); // 建立可擺動的馬尾關節
        ponytail.position.set(side * 0.3, -0.12, -0.02); // 將馬尾接在頭部兩側
        addHairMesh(ponytail, new THREE.SphereGeometry(0.12, 7, 5), material, [0, -0.13, 0], [0.9, 1.8, 0.9]); // 建立垂落的低多邊形馬尾
        head.add(ponytail); // 將馬尾關節加入頭部
        motions.push({ group: ponytail, amount: 0.2, phase: side * 0.8 }); // 登記馬尾擺動幅度與相位
      } // 結束雙馬尾建立
    } // 結束雙馬尾髮型
    if (selectedStyle === "highPonytail") { // 建立後腦勺接圓錐髮束的高馬尾
      const ponytail = new THREE.Group(); // 建立可擺動的高馬尾髮根關節
      ponytail.position.set(0, 0.1, -0.27); // 將馬尾髮根接在後腦勺
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.55, 7), material); // 建立錐形低多邊形馬尾
      tail.position.set(0, -0.24, -0.02); // 讓馬尾從髮根向下垂落
      tail.rotation.x = -0.18; // 讓馬尾稍微向後伸展
      tail.castShadow = true; // 讓馬尾投射陰影
      ponytail.add(tail); // 將錐形馬尾接在擺動關節上
      head.add(ponytail); // 將高馬尾加入頭部群組
      motions.push({ group: ponytail, amount: 0.16, phase: 0.4 }); // 登記高馬尾移動時的擺動
    } // 結束高馬尾髮型
    if (selectedStyle === "longStraight") { // 建立長直髮髮型
      addHairMesh(head, new THREE.BoxGeometry(0.46, 0.82, 0.16), material, [0, -0.38, -0.24], [1, 1, 1]); // 建立垂至背部的直髮髮片
      for (const side of [-1, 1]) { // 在頭部兩側建立長直髮髮束
        addHairMesh(head, new THREE.SphereGeometry(0.12, 7, 5), material, [side * 0.28, -0.31, 0.02], [0.8, 2.2, 0.8]); // 建立兩側垂落的長髮
      } // 結束長直髮側邊髮束
    } // 結束長直髮髮型
    if (selectedStyle === "short") { // 建立俐落短髮髮型
      for (const side of [-1, 1]) { // 在頭部兩側建立短髮鬢角
        addHairMesh(head, new THREE.SphereGeometry(0.11, 7, 5), material, [side * 0.28, -0.06, -0.01], [0.75, 1.15, 0.75]); // 建立貼合頭側的短髮
      } // 結束短髮鬢角建立
    } // 結束短髮髮型
    if (selectedStyle === "bob") { // 建立半球髮片包覆頭部的俏麗鮑伯頭
      addHairMesh(head, new THREE.SphereGeometry(0.36, 8, 6), material, [0, -0.08, -0.08], [1.08, 0.92, 0.98]); // 建立包覆後腦勺的鮑伯頭髮量
      for (const side of [-1, 1]) { // 在臉部兩側形成鮑伯頭輪廓
        addHairMesh(head, new THREE.SphereGeometry(0.12, 7, 5), material, [side * 0.27, -0.18, 0.05], [0.85, 1.15, 0.78]); // 建立俏麗短髮側片
      } // 結束鮑伯頭側片
    } // 結束鮑伯頭髮型
    if (selectedStyle === "bun") { // 建立後腦勺丸子頭
      addHairMesh(head, new THREE.SphereGeometry(0.17, 7, 5), material, [0, 0.04, -0.34], [1, 0.9, 1]); // 將圓形髮髻固定在後腦勺上方
    } // 結束丸子頭髮型
    if (selectedStyle === "studentCut") { // 建立帶前額瀏海的順毛學生頭
      addHairMesh(head, new THREE.SphereGeometry(0.2, 8, 5), material, [0, 0.12, 0.23], [1.18, 0.68, 0.55]); // 建立圓滑順毛瀏海
      addHairMesh(head, new THREE.SphereGeometry(0.16, 7, 5), material, [-0.16, 0.17, 0.18], [0.82, 0.62, 0.55]); // 建立偏左瀏海髮束
    } // 結束順毛學生頭髮型
    if (selectedStyle === "sidePart") { // 建立三七分斜切塊側分短髮
      addHairMesh(head, new THREE.SphereGeometry(0.22, 8, 5), material, [0.12, 0.19, 0.06], [1.08, 0.64, 0.92]); // 建立偏向一側的側分髮頂
      const fringe = addHairMesh(head, new THREE.SphereGeometry(0.17, 7, 5), material, [-0.13, 0.12, 0.22], [0.9, 0.55, 0.56]); // 建立斜向額前的瀏海切塊
      fringe.rotation.z = 0.32; // 讓瀏海切塊呈現三七分方向
    } // 結束側分短髮造型
    if (selectedStyle === "wavyShort") { // 建立由多顆小圓球拼接的微捲短髮
      for (let index = 0; index < 7; index += 1) { // 沿著頭頂與額前排列微捲髮球
        const angle = Math.PI * index / 6; // 計算每顆髮球的弧形位置
        addHairMesh(head, new THREE.SphereGeometry(0.12, 6, 5), material, [Math.cos(angle) * 0.27, 0.22 + Math.sin(angle) * 0.08, Math.sin(angle) * 0.24], [1, 0.92, 0.9]); // 建立一顆低多邊形微捲髮球
      } // 結束微捲髮球排列
    } // 結束微捲短髮造型
    if (selectedStyle === "middlePart") { // 建立中分瀏海髮型
      for (const side of [-1, 1]) { // 在額頭左右兩側建立中分髮束
        const bang = addHairMesh(head, new THREE.SphereGeometry(0.14, 7, 5), material, [side * 0.12, 0.13, 0.22], [0.9, 0.7, 0.55]); // 建立向兩側分開的瀏海
        bang.rotation.z = side * -0.24; // 讓瀏海朝外側自然分開
      } // 結束中分瀏海建立
    } // 結束中分瀏海髮型
    if (selectedStyle === "buzzCut") { // 建立貼頭平頭髮型
      cap.scale.set(1, 0.48, 1); // 壓低頭頂髮型以呈現平整短髮
    } // 結束平頭髮型
    if (selectedStyle === "afro") { // 建立蓬鬆爆炸頭髮型
      addHairMesh(head, new THREE.SphereGeometry(0.39, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), material, [0, 0.04, 0], [1.14, 1.12, 1.14]); // 建立蓬鬆低多邊形爆炸頭輪廓
    } // 結束爆炸頭髮型
    return motions; // 回傳所有可隨角色動作擺動的髮束
  } // 結束髮型建立程序
  function addPet(parent, options) { // 建立跟隨路人的膠囊身體寵物
    const pet = new THREE.Group(); // 建立寵物物件群組
    pet.position.set(-0.88, 0, 0.12); // 將寵物安排在路人身旁
    parent.add(pet); // 將寵物加入會轉向的人物群組
    const fur = new THREE.MeshStandardMaterial({ color: options.color, roughness: 0.92, flatShading: true }); // 建立寵物毛色材質
    const muzzle = new THREE.MeshStandardMaterial({ color: 0xf0c7a2, roughness: 0.9, flatShading: true }); // 建立寵物口鼻淺色材質
    const paw = new THREE.MeshStandardMaterial({ color: 0x594638, roughness: 0.95, flatShading: true }); // 建立寵物腳掌材質
    capsule(pet, 0.14, 0.28, fur, [0, 0.38, 0], [0, 0, Math.PI / 2]); // 建立朝前的膠囊形寵物身體
    const petHead = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 6), fur); // 建立寵物球形頭部
    petHead.position.set(0, 0.48, 0.27); // 將頭部放在寵物身體前端
    petHead.castShadow = true; // 讓寵物頭部投射陰影
    pet.add(petHead); // 將寵物頭部加入群組
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.095, 7, 5), muzzle); // 建立寵物口鼻
    snout.position.set(0, 0.43, 0.42); // 將口鼻朝向人物前方
    pet.add(snout); // 將口鼻加入寵物群組
    for (const earSide of [-1, 1]) { // 在寵物頭部兩側建立耳朵
      capsule(pet, 0.055, 0.12, fur, [earSide * 0.13, 0.62, 0.24], [0, 0, earSide * -0.28]); // 建立垂下的膠囊耳朵
    } // 結束寵物耳朵建立
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 6, 10), new THREE.MeshStandardMaterial({ color: options.collarColor, roughness: 0.78, flatShading: true })); // 建立寵物彩色項圈
    collar.rotation.x = Math.PI / 2; // 將項圈轉成環繞頸部
    collar.position.set(0, 0.39, 0.12); // 將項圈放在寵物脖子位置
    pet.add(collar); // 將項圈加入寵物群組
    capsule(pet, 0.035, 0.14, fur, [0, 0.53, -0.2], [0, 0, -0.8]); // 建立向上翹起的膠囊尾巴
    const legs = []; // 儲存寵物可擺動的腿部關節
    for (const side of [-1, 1]) { // 建立寵物左右兩側腿部
      for (const forward of [-1, 1]) { // 建立寵物前後兩排腿部
        const leg = new THREE.Group(); // 建立寵物腿部關節群組
        leg.position.set(side * 0.11, 0.25, forward * 0.14); // 將腿部接在寵物身體下方
        pet.add(leg); // 將腿部關節加入寵物群組
        capsule(leg, 0.045, 0.16, paw, [0, -0.125, 0], [0, 0, 0]); // 建立寵物膠囊腿與腳掌
        legs.push(leg); // 儲存寵物腿部供步行動畫使用
      } // 結束寵物前後腿建立
    } // 結束寵物左右腿建立
    return legs; // 回傳寵物腿部動畫資料
  } // 結束寵物建立工具
  function createCharacter(config) { // 依照外觀設定建立球頭膠囊人物
    const person = new THREE.Group(); // 建立人物本體群組
    const shirt = new THREE.MeshStandardMaterial({ color: config.shirtColor, roughness: 0.86, flatShading: true }); // 建立人物上衣材質
    const skin = new THREE.MeshStandardMaterial({ color: config.skinColor || 0xdca579, roughness: 0.9, flatShading: true }); // 建立人物膚色材質
    const bottomStyle = config.bottomStyle || "dailyPants"; // 為未指定服裝的角色套用日常長褲
    const pantsColor = config.pantsColor || (bottomStyle === "khaki" ? 0xb58a4d : 0x315b8e); // 依下身服裝選擇預設牛仔藍或卡其色
    const pants = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.9, flatShading: true }); // 建立人物長褲材質
    const hair = new THREE.MeshStandardMaterial({ color: config.hairColor, roughness: 0.94, flatShading: true }); // 建立人物髮色材質
    const shoe = new THREE.MeshStandardMaterial({ color: config.shoeColor || 0x293d53, roughness: 0.9, flatShading: true }); // 建立人物鞋子材質
    capsule(person, 0.22, 0.58, shirt, [0, 1.19, 0]); // 建立總高一點零二的膠囊上半身
    if (bottomStyle === "sportsShorts") { // 建立左右寬圓柱拼成的運動短褲
      for (const side of [-1, 1]) { // 在腰部左右兩側建立短褲褲管
        cylinder(person, 0.2, 0.19, 0.34, pants, [side * 0.14, 0.76, 0], 8); // 建立貼合大腿上緣的寬圓柱褲管
      } // 結束運動短褲褲管建立
    } // 結束運動短褲造型
    if (bottomStyle === "pleatedSkirt") { // 建立上窄下寬的百褶運動短裙
      cylinder(person, 0.17, 0.34, 0.4, pants, [0, 0.8, 0], 10); // 建立低多邊形圓錐台裙身
      for (let pleat = 0; pleat < 10; pleat += 1) { // 沿裙身排列百褶線
        const angle = pleat * Math.PI * 2 / 10; // 計算百褶線環繞角度
        const fold = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.32, 0.018), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, roughness: 0.9, flatShading: true })); // 建立裙身淺色百褶線
        fold.position.set(Math.sin(angle) * 0.255, 0.8, Math.cos(angle) * 0.255); // 將百褶線放在裙身外緣
        fold.rotation.y = angle; // 讓百褶線沿裙身方向排列
        person.add(fold); // 將百褶線加入裙身
      } // 結束百褶線排列
    } // 結束百褶運動短裙造型
    if (config.hoodie) { // 為連帽運動外套加上後背小半圓帽子
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.21, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), shirt); // 建立連帽外套的半球形帽兜
      hood.position.set(0, 1.45, -0.2); // 將帽兜貼在人物上背部
      hood.rotation.x = -0.22; // 讓帽兜略微朝後傾斜
      hood.castShadow = true; // 讓帽兜投射陰影
      person.add(hood); // 將帽兜加入人物
      box(person, [0.035, 0.48, 0.018], mats.white, [0, 1.19, 0.224]); // 在運動外套前方加上拉鍊細節
    } // 結束連帽運動外套造型
    const head = new THREE.Group(); // 建立可配戴髮型與帽子的球形頭部群組
    head.position.y = 1.94; // 將球形頭部接在身體上方
    person.add(head); // 將頭部群組加入人物
    const headBall = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), skin); // 建立直徑零點六八的球形頭部
    headBall.castShadow = true; // 讓球形頭部投射陰影
    headBall.receiveShadow = true; // 讓球形頭部接收陰影
    head.add(headBall); // 將球形頭部加入頭部群組
    const hairMotions = addHairstyle(head, config.hairStyle, hair); // 依外觀設定套用指定髮型並取得擺動髮束
    const eyeMaterial = new THREE.MeshStandardMaterial({ color: 0x253444, roughness: 0.8, flatShading: true }); // 建立人物眼睛材質
    for (const eyeSide of [-1, 1]) { // 在臉部建立左右兩顆眼睛
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 4), eyeMaterial); // 建立低多邊形眼睛
      eye.position.set(eyeSide * 0.12, 0.035, 0.3); // 將眼睛朝向人物前方
      head.add(eye); // 將眼睛加入頭部群組
    } // 結束人物眼睛建立
    addHeadwear(head, config.hatStyle, config.hatColor); // 依外觀設定套用指定帽型
    const leftArm = createLimb(person, -1, true, shirt, skin, shoe); // 建立左肩與左肘膠囊手臂
    const rightArm = createLimb(person, 1, true, shirt, skin, shoe); // 建立右肩與右肘膠囊手臂
    rightArm.joint.rotation.z = 0.55; // 將右臂抬向外側握住球拍
    rightArm.bend.rotation.z = -0.16; // 微彎持拍手肘
    const legMaterial = bottomStyle === "sportsShorts" || bottomStyle === "pleatedSkirt" ? skin : pants; // 為短褲與短裙角色露出膚色小腿
    const leftLeg = createLimb(person, -1, false, legMaterial, skin, shoe); // 建立左髖與左膝膠囊腿
    const rightLeg = createLimb(person, 1, false, legMaterial, skin, shoe); // 建立右髖與右膝膠囊腿
    if (config.backpack) { // 依外觀設定決定是否背背包
      const backpackMaterial = new THREE.MeshStandardMaterial({ color: config.backpackColor || 0x963c4c, roughness: 0.9, flatShading: true }); // 建立背包主色材質
      const backpack = new THREE.Group(); // 建立背包物件群組
      backpack.position.set(0, 1.2, -0.28); // 將背包放在人物背後
      person.add(backpack); // 將背包加入人物
      box(backpack, [0.38, 0.45, 0.2], backpackMaterial, [0, 0, -0.03]); // 建立圓角感方形背包主體
      box(backpack, [0.42, 0.13, 0.22], backpackMaterial, [0, -0.18, 0]); // 建立背包外側置物袋
      for (const strapSide of [-1, 1]) { // 建立背包左右肩帶
        box(backpack, [0.07, 0.42, 0.05], mats.darkWood, [strapSide * 0.17, 0.12, 0.13]); // 建立背包肩帶
      } // 結束背包肩帶建立
    } // 結束背包設定
    if (config.paddle !== false) { // 依角色設定決定是否手持桌球拍
      const paddleRed = new THREE.MeshStandardMaterial({ color: 0xe83946, roughness: 0.82, flatShading: true }); // 建立桌球拍紅色膠皮材質
      const paddleBlack = new THREE.MeshStandardMaterial({ color: 0x20242d, roughness: 0.82, flatShading: true }); // 建立桌球拍黑色膠皮材質
      const paddleHandle = cylinder(rightArm.end, 0.035, 0.035, 0.22, mats.wood, [0, 0, 0.1], 6); // 將球拍握把接在右手
      paddleHandle.rotation.x = Math.PI / 2; // 將握把轉成朝前的方向
      const paddleHead = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.07, 8), [paddleBlack, paddleRed, paddleBlack]); // 建立紅黑雙面八角形桌球拍拍面
      paddleHead.rotation.x = Math.PI / 2; // 將拍面朝向人物前方
      paddleHead.position.set(0, 0, 0.3); // 將拍面接在握把前端
      paddleHead.castShadow = true; // 讓球拍拍面投射陰影
      rightArm.end.add(paddleHead); // 將球拍拍面加入持拍手
    } // 結束桌球拍設定
    const petLegs = config.pet ? addPet(person, config.pet) : []; // 依外觀設定決定是否加入寵物
    return { person: person, arms: { left: leftArm, right: rightArm }, legs: { left: leftLeg, right: rightLeg }, petLegs: petLegs, hairMotions: hairMotions }; // 回傳人物及四肢與髮束動畫資料
  } // 結束人物模型建立工具
  function addPedestrian(route, config, phase) { // 建立沿路徑巡遊的可設定人物
    const group = new THREE.Group(); // 建立路人物件群組
    const platform = platforms[route.platform]; // 讀取路人所在平台
    group.position.y = platform.h + 0.18; // 將路人腳部對齊平台表面
    scene.add(group); // 將路人加入場景
    const character = createCharacter(config); // 根據外觀設定建立人物模型
    group.add(character.person); // 將人物模型加入路人群組
    const blocker = addPlayerCircleBlocker(route.points[0][0], route.points[0][1], 0.42, route.platform); // 登記路人碰撞體避免玩家與人物重疊
    return { group: group, person: character.person, route: route.points, phase: phase, baseY: platform.h + 0.18, arms: character.arms, legs: character.legs, petLegs: character.petLegs, hairMotions: character.hairMotions, blocker: blocker }; // 回傳路線、碰撞體與人物動畫資料
  } // 結束路人建立程序
  const hairStyles = ["highPonytail", "bob", "doublePonytail", "bun", "buzzCut", "studentCut", "sidePart", "wavyShort"]; // 設定路人可隨機配戴的八種髮型
  const randomChoice = (choices) => choices[Math.floor(Math.random() * choices.length)]; // 從指定選項中隨機分配路人外觀
  const pedestrians = [ // 設定三位採隨機造型的路人巡遊路徑
    addPedestrian({ platform: 0, points: [[-16.5, -2.8], [-10.7, -2.8], [-10.7, -0.5], [-16.5, -0.5]] }, { shirtColor: 0xf04e35, pantsColor: 0x315b8e, hairColor: 0x422b24, hairStyle: randomChoice(hairStyles), hatStyle: randomChoice(["sportsHeadband", "baseballCap", "earmuffs", "paddleHairband"]), hatColor: 0xe72e42, bottomStyle: randomChoice(["sportsShorts", "pleatedSkirt", "dailyPants", "khaki"]), hoodie: Math.random() > 0.5, backpack: Math.random() > 0.5, backpackColor: 0x963c4c, paddle: Math.random() > 0.25, pet: null }, 0), // 建立隨機髮型配件與運動服飾的左島路人
    addPedestrian({ platform: 1, points: [[3.8, -1.7], [3.8, 1.7], [4.2, 1.7], [4.2, -1.7]] }, { shirtColor: 0xffa91c, pantsColor: 0xb58a4d, hairColor: 0x292d38, hairStyle: randomChoice(hairStyles), hatStyle: randomChoice(["sportsHeadband", "baseballCap", "earmuffs", "paddleHairband"]), hatColor: 0xffc12e, bottomStyle: randomChoice(["sportsShorts", "pleatedSkirt", "dailyPants", "khaki"]), hoodie: Math.random() > 0.5, backpack: Math.random() > 0.5, backpackColor: 0x16833a, paddle: Math.random() > 0.25, pet: { color: 0xb87943, collarColor: 0x29a9de } }, 0.37), // 建立在中央桌球桌旁通道巡遊並帶寵物的路人
    addPedestrian({ platform: 2, points: [[12.1, -3.25], [16.55, -3.25], [16.55, -2.55], [12.1, -2.55]] }, { shirtColor: 0x286fe0, pantsColor: 0x30445f, hairColor: 0x30251e, hairStyle: randomChoice(hairStyles), hatStyle: randomChoice(["sportsHeadband", "baseballCap", "earmuffs", "paddleHairband"]), hatColor: 0xf3294e, bottomStyle: randomChoice(["sportsShorts", "pleatedSkirt", "dailyPants", "khaki"]), hoodie: Math.random() > 0.5, backpack: Math.random() > 0.5, backpackColor: 0x16833a, paddle: Math.random() > 0.25 }, 0.68) // 建立隨機髮型配件與服飾的右島路人
  ]; // 結束三位路人建立
  function addCyclist() { // 在南側平台建立一位沿島嶼路徑騎車的路人
    const route = { platform: 4, points: [[1.45, 14.65], [3, 14.65], [3, 16.2], [1.45, 16.2]] }; // 將南島車道移至花樹與長椅之間的開闊處
    const cyclist = addPedestrian(route, { shirtColor: 0x12a6a0, pantsColor: 0x334a6a, hairColor: 0x352820, hairStyle: "buzzCut", hatStyle: "sportsHeadband", hatColor: 0xffc72e, bottomStyle: "dailyPants", hoodie: false, backpack: false, paddle: false }, 0.22); // 建立穿著青綠上衣且不持球拍的騎乘者
    cyclist.group.remove(cyclist.person); // 暫時移除人物以將自行車置於人物後方
    const bike = new THREE.Group(); // 建立低多邊形自行車群組
    const frameMaterial = new THREE.MeshStandardMaterial({ color: 0xe84155, roughness: 0.78, metalness: 0.12, flatShading: true }); // 建立鮮紅色自行車車架材質
    const wheelMaterial = new THREE.MeshStandardMaterial({ color: 0x263644, roughness: 0.86, flatShading: true }); // 建立深藍灰色輪胎材質
    const rimMaterial = new THREE.MeshStandardMaterial({ color: 0xc8d7dc, roughness: 0.5, metalness: 0.35, flatShading: true }); // 建立銀灰色輪圈與輻條材質
    const wheels = [-0.58, 0.58].map((x) => { // 建立前後兩個自行車輪
      const wheel = new THREE.Group(); // 建立可旋轉的自行車輪組
      wheel.rotation.y = Math.PI / 2; // 將輪面轉至自行車前進方向
      wheel.position.set(x, 0.43, 0); // 將輪子固定在車架前後端
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.065, 6, 12), wheelMaterial); // 建立深色低多邊形輪胎
      tire.castShadow = true; // 讓輪胎投射柔和陰影
      wheel.add(tire); // 將輪胎加入可旋轉輪組
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.022, 5, 12), rimMaterial); // 建立輪胎內側的銀色輪圈
      wheel.add(rim); // 將銀色輪圈加入車輪
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.18, 6), rimMaterial); // 建立車輪中央軸心
      hub.rotation.x = Math.PI / 2; // 將軸心方向轉至車輪中心軸
      wheel.add(hub); // 將車輪軸心加入輪組
      for (let spokeIndex = 0; spokeIndex < 8; spokeIndex += 1) { // 在每個車輪內排列八根銀色輻條
        const angle = spokeIndex * Math.PI / 4; // 計算輻條在輪面上的方向
        const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.27, 4), rimMaterial); // 建立細長低多邊形輻條
        spoke.position.set(Math.cos(angle) * 0.145, Math.sin(angle) * 0.145, 0); // 將輻條放在軸心與輪圈之間
        spoke.rotation.z = angle - Math.PI / 2; // 讓輻條沿輪面半徑方向排列
        wheel.add(spoke); // 將輻條加入可旋轉輪組
      } // 結束車輪輻條建立
      bike.add(wheel); // 將輪子加入自行車
      return wheel; // 回傳輪子供騎乘時旋轉
    }); // 結束前後車輪建立
    function addFrameRod(start, end, radius) { // 以圓柱連接自行車車架兩個節點
      const startPoint = new THREE.Vector3(start[0], start[1], start[2]); // 建立車架起點向量
      const endPoint = new THREE.Vector3(end[0], end[1], end[2]); // 建立車架終點向量
      const direction = endPoint.clone().sub(startPoint); // 計算車架桿件方向
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, direction.length(), 6), frameMaterial); // 建立六面車架桿件
      rod.position.copy(startPoint.add(endPoint).multiplyScalar(0.5)); // 將車架桿件置於兩端點中間
      rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()); // 將圓柱沿車架方向旋轉
      rod.castShadow = true; // 讓車架投射柔和陰影
      bike.add(rod); // 將桿件加入自行車
    } // 結束車架連接工具
    addFrameRod([-0.58, 0.43, 0], [-0.2, 0.48, 0], 0.045); // 建立後輪至踏板的車架
    addFrameRod([-0.2, 0.48, 0], [0.05, 0.43, 0], 0.045); // 建立踏板至前輪的車架
    addFrameRod([0.05, 0.43, 0], [-0.58, 0.43, 0], 0.045); // 建立下方水平車架
    addFrameRod([-0.2, 0.48, 0], [-0.31, 0.93, 0], 0.045); // 建立連接座墊的斜車架
    addFrameRod([-0.31, 0.93, 0], [0.43, 0.93, 0], 0.045); // 建立座墊至龍頭的上方車架
    addFrameRod([0.05, 0.43, 0], [0.43, 0.93, 0], 0.045); // 建立前輪至龍頭的斜車架
    addFrameRod([0.43, 0.43, 0], [0.43, 1.0, 0], 0.04); // 建立自行車前叉
    addFrameRod([0.43, 1.0, -0.24], [0.43, 1.0, 0.24], 0.045); // 建立橫跨車身兩側的自行車把手
    addFrameRod([-0.31, 0.93, 0], [-0.31, 1.02, 0], 0.035); // 建立支撐座墊的短立柱
    box(bike, [0.32, 0.09, 0.24], mats.darkWood, [-0.32, 1.0, 0]); // 建立自行車座墊
    const pedalAssembly = new THREE.Group(); // 建立會隨踩踏動作旋轉的曲柄組
    pedalAssembly.position.set(-0.2, 0.48, 0); // 將曲柄軸固定在車架中下方
    const crank = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.18, 6), rimMaterial); // 建立銀色曲柄軸
    crank.rotation.z = Math.PI / 2; // 將曲柄軸調整為自行車橫向
    pedalAssembly.add(crank); // 將曲柄軸加入踏板組
    for (const side of [-1, 1]) { // 在車架兩側安裝腳踏板
      box(pedalAssembly, [0.1, 0.055, 0.16], mats.darkWood, [0, 0, side * 0.18]); // 建立左右兩側的踏板
    } // 結束自行車踏板建立
    bike.add(pedalAssembly); // 將可旋轉踏板組接到自行車車架
    cyclist.group.add(bike); // 將自行車放到騎乘者後方
    cyclist.group.add(cyclist.person); // 將騎乘者放回自行車上方
    cyclist.person.position.set(0, 0.2, -0.32); // 將騎乘者臀部對準座墊並讓身體坐在車上
    cyclist.blocker.radius = 0.75; // 擴大騎士的動態碰撞半徑以涵蓋自行車
    const rider = { walker: cyclist, bike: bike, wheels: wheels, pedalAssembly: pedalAssembly, blocker: cyclist.blocker }; // 組合騎士、自行車與碰撞體資料
    pedestrians.push(cyclist); // 讓騎士共用既有路徑移動與人物步態更新
    cyclists.push(rider); // 加入自行車專屬動畫清單
  } // 結束南島自行車路人建立程序
  addCyclist(); // 在南島步道安排一位騎腳踏車的路人
  const defaultPlayerConfig = { shirtColor: "#ff7a18", pantsColor: "#315b8e", hairColor: "#493020", hairStyle: "studentCut", hatStyle: "sunVisor", hatColor: "#24b8e4", bottomStyle: "dailyPants", hoodie: false, backpack: false, paddle: true, pet: null }; // 設定固定配戴運動遮陽帽的玩家角色外觀
  const playerGroup = new THREE.Group(); // 建立玩家位置與移動控制群組
  const remotePlayers = new Map(); // 以 Socket 識別碼保存遠端玩家模型
  playerGroup.position.set(4.65, platforms[1].h + 0.18, 4.65); // 將玩家放在中央島桌球桌外圍的安全通道
  scene.add(playerGroup); // 將玩家群組加入場景
  let playerCharacter = createCharacter(defaultPlayerConfig); // 建立玩家預設球頭膠囊人物
  playerGroup.add(playerCharacter.person); // 將玩家人物加入位置控制群組
  const nameCanvas = document.createElement("canvas"); // 建立玩家暱稱的繪圖畫布
  nameCanvas.width = 640; // 設定暱稱畫布寬度
  nameCanvas.height = 128; // 設定暱稱畫布高度
  const nameTexture = new THREE.CanvasTexture(nameCanvas); // 將暱稱畫布轉成 Three.js 貼圖
  nameTexture.encoding = THREE.sRGBEncoding; // 以標準色彩空間顯示暱稱貼圖
  const nameMaterial = new THREE.SpriteMaterial({ map: nameTexture, transparent: true, depthTest: false, depthWrite: false }); // 建立面向攝影機的暱稱材質
  const nameSprite = new THREE.Sprite(nameMaterial); // 建立玩家頭頂暱稱精靈
  nameSprite.position.y = 3.05; // 將暱稱放在玩家頭部上方
  nameSprite.scale.set(3, 0.6, 1); // 放大玩家暱稱標籤以提升場景內辨識度
  nameSprite.renderOrder = 5; // 確保暱稱顯示在場景物件上方
  playerGroup.add(nameSprite); // 將暱稱標籤加入玩家群組
  const crownGroup = new THREE.Group(); // 建立只在集滿印章後出現的皇冠動畫群組
  crownGroup.position.set(0, 2.82, 0); // 將皇冠浮在玩家頭頂
  crownGroup.visible = false; // 尚未完成集章時隱藏皇冠
  const crownGold = new THREE.MeshStandardMaterial({ color: 0xffc72c, roughness: 0.48, metalness: 0.3, flatShading: true }); // 建立金色低多邊形皇冠材質
  const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.29, 0.14, 8), crownGold); // 建立八角形皇冠底環
  crownBand.position.y = 0.12; // 將皇冠底環放在角色頭頂
  crownBand.castShadow = true; // 讓皇冠底環投射陰影
  crownGroup.add(crownBand); // 將皇冠底環加入皇冠群組
  for (let point = 0; point < 5; point += 1) { // 沿皇冠上緣排列五個低多邊形尖角
    const angle = point * Math.PI * 2 / 5; // 計算皇冠尖角的環繞角度
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 5), crownGold); // 建立五面金色皇冠尖角
    spike.position.set(Math.sin(angle) * 0.21, 0.28, Math.cos(angle) * 0.21); // 將尖角固定在皇冠環上方
    spike.castShadow = true; // 讓皇冠尖角投射陰影
    crownGroup.add(spike); // 將皇冠尖角加入群組
  } // 結束皇冠尖角建立
  const crownGem = new THREE.Mesh(new THREE.IcosahedronGeometry(0.075, 0), new THREE.MeshStandardMaterial({ color: 0xf04473, roughness: 0.45, flatShading: true })); // 建立皇冠正面的粉紅色低多邊形寶石
  crownGem.position.set(0, 0.17, 0.28); // 將寶石鑲在皇冠正面
  crownGroup.add(crownGem); // 將皇冠寶石加入群組
  playerGroup.add(crownGroup); // 將皇冠動畫加入玩家位置群組
  let playerName = "玩家"; // 儲存玩家目前暱稱
  let playerPath = []; // 儲存玩家移動途經點
  let playerPathIndex = 0; // 記錄玩家目前前往的途經點
  let playerMoving = false; // 記錄玩家是否正在移動
  let playerPlatform = 1; // 記錄玩家目前所在的平台編號
  let playerTargetPlatform = 1; // 記錄玩家移動目的地的平台編號
  let playerTargetStampId = null; // 儲存玩家目前指定前往的集章地點
  let playerLastUpdate = 0; // 記錄玩家上一次動畫更新時間
  const raycaster = new THREE.Raycaster(); // 建立滑鼠點擊場景的射線
  const pointer = new THREE.Vector2(); // 建立標準化滑鼠座標
  const sharedMaterials = new Set(); // 儲存不可隨玩家外觀更新釋放的共用材質
  Object.keys(mats).forEach((key) => sharedMaterials.add(mats[key])); // 登記場景共用材質
  function drawPlayerName(name) { // 將玩家暱稱繪製成圓角標籤
    const context = nameCanvas.getContext("2d"); // 取得暱稱畫布繪圖環境
    context.clearRect(0, 0, nameCanvas.width, nameCanvas.height); // 清除舊暱稱內容
    context.fillStyle = "rgba(8, 39, 59, 0.86)"; // 設定暱稱標籤背景色
    context.beginPath(); // 開始繪製圓角標籤外框
    context.moveTo(28, 12); // 移至標籤左上圓角起點
    context.lineTo(612, 12); // 繪製標籤上緣
    context.quadraticCurveTo(628, 12, 628, 28); // 繪製標籤右上圓角
    context.lineTo(628, 100); // 繪製標籤右側邊緣
    context.quadraticCurveTo(628, 116, 612, 116); // 繪製標籤右下圓角
    context.lineTo(28, 116); // 繪製標籤下緣
    context.quadraticCurveTo(12, 116, 12, 100); // 繪製標籤左下圓角
    context.lineTo(12, 28); // 繪製標籤左側邊緣
    context.quadraticCurveTo(12, 12, 28, 12); // 繪製標籤左上圓角
    context.closePath(); // 關閉暱稱標籤路徑
    context.fill(); // 填滿暱稱標籤背景
    context.fillStyle = "#ffffff"; // 設定暱稱文字顏色
    context.font = "bold 52px sans-serif"; // 放大暱稱文字以便從遠處閱讀
    context.textAlign = "center"; // 將暱稱文字水平置中
    context.textBaseline = "middle"; // 將暱稱文字垂直置中
    context.fillText(name, nameCanvas.width / 2, nameCanvas.height / 2, 560); // 繪製玩家暱稱
    const textWidth = context.measureText(name).width; // 計算暱稱實際文字寬度
    nameSprite.scale.x = THREE.MathUtils.clamp((textWidth + 88) / 100, 3, 5.5); // 依放大後的暱稱長度調整標籤寬度
    nameTexture.needsUpdate = true; // 更新 Three.js 暱稱貼圖
  } // 結束玩家暱稱繪製程序
  function disposeCharacter(character) { // 釋放舊玩家人物模型的專屬資源
    character.traverse((object) => { // 逐一檢查玩家模型的子物件
      if (object.geometry) object.geometry.dispose(); // 釋放人物專屬幾何資料
      if (object.material) { // 檢查人物物件是否有材質
        const materials = Array.isArray(object.material) ? object.material : [object.material]; // 正規化單一或多重材質
        materials.forEach((material) => { // 逐一檢查人物材質
          if (!sharedMaterials.has(material)) material.dispose(); // 只釋放人物專屬材質
        }); // 結束人物材質釋放檢查
      } // 結束人物材質檢查
    }); // 結束玩家模型資源巡覽
  } // 結束玩家人物資源釋放程序
  function createRemotePlayer(player) { // 建立其他連線玩家的場景角色
    const group = new THREE.Group(); // 建立遠端玩家位置群組
    group.position.set(player.x, getPlayerGroundHeight(player.x, player.z), player.z); // 將遠端玩家放在收到的場景位置
    group.rotation.y = player.facing; // 設定遠端玩家初始面向
    const shirtColors = ["#ff7a18", "#287ce0", "#e34f4f", "#37a76f", "#8a5bd1", "#e0a52e", "#d94f9c", "#24a9b8"]; // 為不同角色編號準備辨識色
    const character = createCharacter(Object.assign({}, defaultPlayerConfig, { shirtColor: shirtColors[player.roleId % shirtColors.length] })); // 依角色編號建立顏色不同的遠端人物
    group.add(character.person); // 將遠端人物模型加入位置群組
    const labelCanvas = document.createElement("canvas"); // 建立遠端玩家暱稱畫布
    labelCanvas.width = 640; // 設定遠端暱稱畫布寬度
    labelCanvas.height = 128; // 設定遠端暱稱畫布高度
    const labelTexture = new THREE.CanvasTexture(labelCanvas); // 將遠端暱稱畫布轉成貼圖
    labelTexture.encoding = THREE.sRGBEncoding; // 以標準色彩空間顯示遠端暱稱
    const labelMaterial = new THREE.SpriteMaterial({ map: labelTexture, transparent: true, depthTest: false, depthWrite: false }); // 建立遠端暱稱材質
    const labelSprite = new THREE.Sprite(labelMaterial); // 建立遠端玩家頭頂暱稱精靈
    labelSprite.position.y = 3.05; // 將遠端暱稱放在人物頭部上方
    labelSprite.scale.set(3, 0.6, 1); // 設定遠端暱稱初始大小
    group.add(labelSprite); // 將遠端暱稱加入玩家群組
    scene.add(group); // 將遠端玩家加入 Three.js 場景
    const remote = { id: player.id, nickname: "", group: group, character: character, labelCanvas: labelCanvas, labelTexture: labelTexture, labelSprite: labelSprite, targetX: player.x, targetZ: player.z, targetFacing: player.facing, lastUpdate: 0 }; // 保存遠端玩家模型與插值目標
    updateRemoteName(remote, player.nickname); // 繪製遠端玩家暱稱
    return remote; // 回傳遠端玩家場景資料
  } // 結束遠端玩家建立程序
  function updateRemoteName(remote, nickname) { // 更新遠端玩家頭頂暱稱貼圖
    if (remote.nickname === nickname) return; // 暱稱未變更時略過貼圖重繪
    remote.nickname = nickname; // 保存新的遠端玩家暱稱
    const context = remote.labelCanvas.getContext("2d"); // 取得遠端暱稱畫布繪圖環境
    context.clearRect(0, 0, remote.labelCanvas.width, remote.labelCanvas.height); // 清除舊暱稱內容
    context.fillStyle = "rgba(8, 39, 59, 0.88)"; // 設定遠端暱稱標籤底色
    context.fillRect(12, 12, 616, 104); // 繪製遠端暱稱標籤背景
    context.fillStyle = "#ffffff"; // 設定遠端暱稱文字顏色
    context.font = "bold 52px sans-serif"; // 設定遠端暱稱字型
    context.textAlign = "center"; // 將遠端暱稱水平置中
    context.textBaseline = "middle"; // 將遠端暱稱垂直置中
    context.fillText(nickname, remote.labelCanvas.width / 2, remote.labelCanvas.height / 2, 560); // 繪製遠端玩家暱稱
    remote.labelSprite.scale.x = THREE.MathUtils.clamp((context.measureText(nickname).width + 88) / 100, 3, 5.5); // 依暱稱長度調整標籤寬度
    remote.labelTexture.needsUpdate = true; // 更新遠端暱稱貼圖
  } // 結束遠端暱稱更新程序
  function setRemotePlayers(players, ownId) { // 根據伺服器狀態同步其他玩家角色
    const presentIds = new Set(); // 記錄本次伺服器快照仍在線的玩家
    players.forEach((player) => { // 逐一處理伺服器回傳的玩家
      if (!player || player.id === ownId || typeof player.id !== "string" || !Number.isFinite(player.x) || !Number.isFinite(player.z) || !Number.isFinite(player.facing) || !Number.isInteger(player.roleId)) return; // 忽略本機玩家與格式錯誤的位置資料
      presentIds.add(player.id); // 標記遠端玩家仍在線
      let remote = remotePlayers.get(player.id); // 查找既有遠端角色
      if (!remote) { remote = createRemotePlayer(player); remotePlayers.set(player.id, remote); } // 尚未建立時新增遠端角色
      updateRemoteName(remote, player.nickname); // 同步遠端玩家暱稱
      remote.targetX = player.x; // 更新遠端角色水平移動目標
      remote.targetZ = player.z; // 更新遠端角色深度移動目標
      remote.targetFacing = player.facing; // 更新遠端角色面向目標
    }); // 結束遠端玩家快照處理
    for (const [id, remote] of remotePlayers) { // 逐一檢查已建立的遠端角色
      if (presentIds.has(id)) continue; // 保留仍在線的玩家角色
      scene.remove(remote.group); // 將離線玩家角色移出場景
      disposeCharacter(remote.character.person); // 釋放離線玩家人物資源
      remote.labelTexture.dispose(); // 釋放離線玩家暱稱貼圖
      remote.labelSprite.material.dispose(); // 釋放離線玩家暱稱材質
      remotePlayers.delete(id); // 移除離線玩家場景資料
    } // 結束離線玩家清理
  } // 結束遠端玩家同步程序
  function updateRemotePlayers(time) { // 平滑更新遠端玩家位置與面向
    for (const remote of remotePlayers.values()) { // 逐一更新線上遠端角色
      const delta = THREE.MathUtils.clamp(time - remote.lastUpdate, 0, 0.05); // 限制單影格插值時間
      remote.lastUpdate = time; // 更新遠端角色動畫時間
      const blend = 1 - Math.exp(-delta * 12); // 計算平滑位置插值比例
      remote.group.position.x += (remote.targetX - remote.group.position.x) * blend; // 平滑移動遠端角色水平座標
      remote.group.position.z += (remote.targetZ - remote.group.position.z) * blend; // 平滑移動遠端角色深度座標
      const angleDelta = Math.atan2(Math.sin(remote.targetFacing - remote.group.rotation.y), Math.cos(remote.targetFacing - remote.group.rotation.y)); // 計算最短旋轉方向
      remote.group.rotation.y += angleDelta * blend; // 平滑轉向伺服器提供的面向
      remote.group.position.y = getPlayerGroundHeight(remote.group.position.x, remote.group.position.z); // 讓遠端角色貼合島面或橋面高度
    } // 結束遠端角色位置更新
  } // 結束遠端玩家動畫更新程序
  function getBridgeProgress(link, x, z, endpointMargin) { // 計算座標在任意方向橋面上的投影位置
    const deltaX = link.toPoint[0] - link.fromPoint[0]; // 計算橋梁水平方向
    const deltaZ = link.toPoint[1] - link.fromPoint[1]; // 計算橋梁深度方向
    const lengthSquared = deltaX * deltaX + deltaZ * deltaZ; // 計算橋梁長度平方
    const progress = ((x - link.fromPoint[0]) * deltaX + (z - link.fromPoint[1]) * deltaZ) / lengthSquared; // 計算座標沿橋面的投影比例
    const nearestX = link.fromPoint[0] + deltaX * progress; // 計算橋面最近點的水平位置
    const nearestZ = link.fromPoint[1] + deltaZ * progress; // 計算橋面最近點的深度位置
    if (progress < -endpointMargin || progress > 1 + endpointMargin || Math.hypot(x - nearestX, z - nearestZ) > 0.65) return null; // 排除橋面以外的位置
    return progress; // 回傳沿橋梁方向的比例
  } // 結束橋面投影位置計算
  function getPlayerPlatform(x, z, fallback) { // 判斷玩家目前所在的平台
    for (let index = 0; index < platforms.length; index += 1) { // 逐一檢查五座主要平台
      const platform = platforms[index]; // 讀取目前平台資料
      const half = platform.size / 2 + 0.15; // 計算可行走平台邊界
      if (Math.abs(x - platform.x) <= half && Math.abs(z - platform.z) <= half) return index; // 回傳玩家所在的平台編號
    } // 結束主要平台位置檢查
    for (let index = 0; index < bridgeLinks.length; index += 1) { // 逐一檢查玩家是否位於橋面
      const link = bridgeLinks[index]; // 讀取目前橋梁連結
      const progress = getBridgeProgress(link, x, z, 0); // 取得玩家在橋面上的投影比例
      if (progress !== null) return progress < 0.5 ? link.from : link.to; // 依橋面位置判斷較近平台
    } // 結束橋面位置檢查
    return fallback; // 無法判定時保留原平台編號
  } // 結束玩家平台判斷程序
  function appendPlayerWaypoint(route, point) { // 加入不重複的玩家移動途經點
    const previous = route.length ? route[route.length - 1] : { x: playerGroup.position.x, z: playerGroup.position.z }; // 讀取上一個路徑點
    if (Math.hypot(point[0] - previous.x, point[1] - previous.z) > 0.12) route.push({ x: point[0], z: point[1] }); // 排除距離過近的重複點
  } // 結束玩家途經點加入程序
  function getPlatformRoute(startPlatform, destinationPlatform) { // 以廣度優先搜尋平台之間的橋梁路徑
    const pending = [{ platform: startPlatform, steps: [] }]; // 建立待搜尋的平台與路徑佇列
    const visited = new Set([startPlatform]); // 記錄已搜尋平台避免重複巡覽
    while (pending.length) { // 持續搜尋尚未檢查的平台
      const current = pending.shift(); // 取出下一個待搜尋平台
      for (let index = 0; index < bridgeLinks.length; index += 1) { // 檢查目前平台連接的橋梁
        const link = bridgeLinks[index]; // 讀取目前橋梁連結
        const nextPlatform = link.from === current.platform ? link.to : link.to === current.platform ? link.from : -1; // 取得橋梁另一端的平台編號
        if (nextPlatform < 0 || visited.has(nextPlatform)) continue; // 跳過無關或已搜尋的平台
        const steps = current.steps.concat([{ linkIndex: index, from: current.platform, to: nextPlatform }]); // 建立到下一平台的路徑
        if (nextPlatform === destinationPlatform) return steps; // 找到目的平台時回傳最短橋梁路徑
        visited.add(nextPlatform); // 標記下一平台已加入搜尋佇列
        pending.push({ platform: nextPlatform, steps: steps }); // 加入下一個待搜尋的平台
      } // 結束目前平台橋梁搜尋
    } // 結束平台路徑搜尋
    return []; // 找不到連通路徑時回傳空路徑
  } // 結束平台路徑搜尋程序
  function getCentralRingIndex(point) { // 將主島位置對應到桌球桌外圍通道
    if (Math.abs(point[0]) >= Math.abs(point[1])) return point[0] < 0 ? 7 : 3; // 將角落位置導向最近的左右側外圍通道
    return point[1] < 0 ? 1 : 5; // 將南北側位置對應到外圍通道
  } // 結束主島通道位置判斷
  function appendCentralPlatformRoute(route, startPoint, endPoint) { // 沿桌球桌外圍通道穿越主島
    const ring = [[-5.1, -5.1], [0, -5.1], [5.1, -5.1], [5.1, 0], [5.1, 5.1], [0, 5.1], [-5.1, 5.1], [-5.1, 0]]; // 設定避開兩張桌球桌與計分牌的環形通道節點
    const startIndex = getCentralRingIndex(startPoint); // 取得外圍通道起點節點
    const endIndex = getCentralRingIndex(endPoint); // 取得外圍通道目的節點
    const clockwiseDistance = (endIndex - startIndex + ring.length) % ring.length; // 計算順時針通道距離
    const counterDistance = (startIndex - endIndex + ring.length) % ring.length; // 計算逆時針通道距離
    const direction = clockwiseDistance <= counterDistance ? 1 : -1; // 選擇較短的桌球桌外圍方向
    const steps = Math.min(clockwiseDistance, counterDistance); // 計算需要經過的通道節點數
    appendPlayerWaypoint(route, ring[startIndex]); // 先移至主島外圍通道起點
    for (let step = 1; step <= steps; step += 1) { // 沿外圍通道前往目的方向
      const index = (startIndex + direction * step + ring.length) % ring.length; // 計算目前外圍通道節點
      appendPlayerWaypoint(route, ring[index]); // 加入外圍通道移動節點
    } // 結束主島外圍路徑建立
  } // 結束主島通道路徑建立程序
  function createPlayerRoute(startPlatform, destinationPlatform, destination) { // 沿平台與橋梁建立玩家導航路線
    const route = []; // 建立空白玩家路徑
    const platformRoute = getPlatformRoute(startPlatform, destinationPlatform); // 尋找連接出發與目的平台的橋梁
    if (startPlatform !== destinationPlatform && !platformRoute.length) return route; // 避免沒有橋梁時生成跨越海面的路徑
    let centralPoint = startPlatform === 1 ? [playerGroup.position.x, playerGroup.position.z] : null; // 記錄玩家在主島上的起始位置
    platformRoute.forEach((step) => { // 逐段沿橋梁路徑穿越平台
      const link = bridgeLinks[step.linkIndex]; // 讀取目前路徑使用的橋梁
      const forward = step.from === link.from; // 判斷目前移動方向是否符合橋梁原始方向
      const fromPoint = forward ? link.fromPoint : link.toPoint; // 取得出發平台端的橋頭座標
      const toPoint = forward ? link.toPoint : link.fromPoint; // 取得抵達平台端的橋頭座標
      if (step.from === 1 && centralPoint) appendCentralPlatformRoute(route, centralPoint, fromPoint); // 在主島沿桌球桌外圍前往橋頭
      appendPlayerWaypoint(route, fromPoint); // 導向目前平台的橋頭
      appendPlayerWaypoint(route, toPoint); // 通過橋面抵達下一平台
      const destinationData = platforms[step.to]; // 讀取抵達平台的中心位置
      const inwardX = destinationData.x - toPoint[0]; // 計算由橋頭進入抵達平台的水平方向
      const inwardZ = destinationData.z - toPoint[1]; // 計算由橋頭進入抵達平台的深度方向
      const inwardLength = Math.hypot(inwardX, inwardZ); // 計算抵達平台的內縮方向長度
      const landingPoint = [toPoint[0] + inwardX / inwardLength * (playerRadius + 0.18), toPoint[1] + inwardZ / inwardLength * (playerRadius + 0.18)]; // 設定沿橋頭方向踏入平台安全區的落腳點
      appendPlayerWaypoint(route, landingPoint); // 先沿橋頭方向踏入島內再轉往其他目的地
      centralPoint = step.to === 1 ? landingPoint : null; // 記錄主島內側落腳點供安全導航使用
    }); // 結束跨平台橋梁路徑建立
    if (destinationPlatform === 1 && centralPoint) appendCentralPlatformRoute(route, centralPoint, [destination.x, destination.z]); // 抵達中央島後沿桌球桌外圍通道前往目的地
    appendPlayerWaypoint(route, [destination.x, destination.z]); // 加入玩家點擊的最終目的地
    return route; // 回傳完整玩家導航路線
  } // 結束玩家導航路線建立程序
  function queuePlayerMove(x, z, destinationPlatform) { // 將玩家移動請求排入橋梁導航路徑
    playerPlatform = getPlayerPlatform(playerGroup.position.x, playerGroup.position.z, playerPlatform); // 更新玩家目前所在平台
    const nextPath = createPlayerRoute(playerPlatform, destinationPlatform, { x: x, z: z }); // 建立前往目的地的橋梁路徑
    if (playerPlatform !== destinationPlatform && !nextPath.length) return false; // 無法連通時拒絕跨越海面的移動
    playerTargetPlatform = destinationPlatform; // 儲存玩家目的平台
    playerPath = nextPath; // 套用新的玩家移動路徑
    playerPathIndex = 0; // 重設路徑途經點索引
    playerMoving = playerPath.length > 0; // 設定玩家是否需要移動
    return true; // 回報玩家已接受移動目的地
  } // 結束玩家移動路徑排程
  function movePlayerToStamp(stampId) { // 讓玩家前往指定集章圓圈
    const stamp = stamps.find((item) => item.id === stampId); // 依編號尋找集章地點
    if (!stamp || stamp.stamped) return false; // 忽略不存在或已完成的集章地點
    const moved = queuePlayerMove(stamp.x, stamp.z, stamp.platform); // 排入前往集章圓圈的移動路徑
    if (moved) { // 成功規劃路徑時清除舊題目狀態
      playerTargetStampId = stamp.id; // 設定本次移動只會在指定集章點開啟題目
      activeQuizStampId = null; // 關閉先前尚未作答的題目
      quizFeedback = ""; // 清除先前答錯提示
      lastAnswer = null; // 清除先前題目的解析卡片
    } // 結束舊題目狀態清理
    return moved; // 回報玩家是否已接受移動目的地
  } // 結束集章地點移動處理
  function movePlayerToClient(clientX, clientY) { // 將螢幕點擊轉換成島面移動目的地
    const bounds = renderer.domElement.getBoundingClientRect(); // 取得 Three.js 畫布螢幕範圍
    if (clientX < bounds.left || clientX > bounds.right || clientY < bounds.top || clientY > bounds.bottom) return false; // 忽略畫布以外的點擊
    pointer.x = ((clientX - bounds.left) / bounds.width) * 2 - 1; // 將滑鼠水平座標轉成標準化裝置座標
    pointer.y = -((clientY - bounds.top) / bounds.height) * 2 + 1; // 將滑鼠垂直座標轉成標準化裝置座標
    raycaster.setFromCamera(pointer, camera); // 從攝影機朝滑鼠位置發射射線
    const intersections = raycaster.intersectObjects(walkableSurfaces, false); // 只偵測主要島面與橋面
    if (!intersections.length) return false; // 點擊海水或天空時不移動玩家
    const hit = intersections[0]; // 取得最近的可行走表面交點
    let destinationPlatform = hit.object.userData.platformIndex; // 讀取點擊平台編號
    let destinationX = hit.point.x; // 預設以滑鼠點擊水平位置作為目的地
    let destinationZ = hit.point.z; // 預設以滑鼠點擊深度位置作為目的地
    if (destinationPlatform === undefined) { // 處理點擊橋面的情況
      const link = bridgeLinks[hit.object.userData.bridgeIndex]; // 讀取橋梁兩側平台
      const progress = getBridgeProgress(link, hit.point.x, hit.point.z, 0.1); // 計算橋面點擊位置的前進比例
      if (progress === null) return false; // 忽略未落在安全橋面範圍內的點擊
      destinationPlatform = progress < 0.5 ? link.from : link.to; // 將橋面位置配對至最近平台
      const safeProgress = THREE.MathUtils.clamp(progress, 0, 1); // 將橋面點擊位置限制在橋梁兩端之間
      destinationX = THREE.MathUtils.lerp(link.fromPoint[0], link.toPoint[0], safeProgress); // 將點擊位置投影至橋面中央線
      destinationZ = THREE.MathUtils.lerp(link.fromPoint[1], link.toPoint[1], safeProgress); // 將橋面點擊位置投影至橋面中央線
    } // 結束橋面目的平台判斷
    const moved = queuePlayerMove(destinationX, destinationZ, destinationPlatform); // 將玩家沿安全路徑移至點擊位置
    if (moved) { // 成功接受一般移動時關閉目前題目
      playerTargetStampId = null; // 一般移動不指定關卡，沿途仍可進入集章點作答
      activeQuizStampId = null; // 關閉尚未作答的題目視窗
      quizFeedback = ""; // 清除答錯提示
      lastAnswer = null; // 清除上一題解析
    } // 結束一般移動題目狀態清理
    return moved; // 回報玩家是否已接受移動目的地
  } // 結束螢幕點擊移動處理
  function setPlayerConfig(config) { // 更新玩家外觀並固定保留主角運動遮陽帽
    const oldPerson = playerCharacter.person; // 儲存目前玩家人物模型
    playerGroup.remove(oldPerson); // 從玩家群組移除舊人物模型
    disposeCharacter(oldPerson); // 釋放舊人物專屬幾何與材質
    const playerConfig = Object.assign({}, config, { hatStyle: "sunVisor", hatColor: "#24b8e4" }); // 保留自訂外觀並強制使用運動遮陽帽
    playerCharacter = createCharacter(playerConfig); // 根據新設定建立玩家人物
    playerGroup.add(playerCharacter.person); // 將新人物加入玩家群組
  } // 結束玩家外觀更新程序
  function setPlayerName(name) { // 更新玩家頭頂暱稱
    playerName = name.trim().slice(0, 16) || "玩家"; // 清理暱稱並限制顯示長度
    drawPlayerName(playerName); // 將暱稱繪製至玩家標籤
  } // 結束玩家暱稱更新程序
  function getStampOverlayData() { // 將集章地點轉換成 p5.js 畫布座標
    const bounds = renderer.domElement.getBoundingClientRect(); // 取得 Three.js 畫布目前螢幕範圍
    return stamps.map((stamp) => { // 逐一投影五個集章地點
      const platform = platforms[stamp.platform]; // 讀取標籤所在平台高度
      const position = new THREE.Vector3(stamp.x, platform.h + 2.65, stamp.z); // 將標籤定位在集章圓圈上方
      position.project(camera); // 將三維標籤位置投影到攝影機平面
      const x = bounds.left + (position.x + 1) * bounds.width / 2; // 換算標籤水平螢幕座標
      const y = bounds.top + (1 - position.y) * bounds.height / 2; // 換算標籤垂直螢幕座標
      const visible = position.z >= -1 && position.z <= 1 && x >= bounds.left - 100 && x <= bounds.right + 100 && y >= bounds.top - 40 && y <= bounds.bottom + 40; // 判斷標籤是否在攝影機前方可見範圍
      return { id: stamp.id, number: stamp.number, name: stamp.name, x: x, y: y, visible: visible }; // 回傳 p5.js 標籤繪製資料
    }); // 結束集章標籤座標投影
  } // 結束集章標籤座標取得程序
  function getStampProgress() { // 取得集章完成數量與地點說明
    const collected = stamps.filter((stamp) => stamp.stamped).length; // 計算已完成集章數量
    const activeQuiz = stamps.find((stamp) => stamp.id === activeQuizStampId) || null; // 取得目前等待作答的單選題資料
    return { collected: collected, total: stamps.length, complete: collected === stamps.length, stamps: stamps.map((stamp) => ({ id: stamp.id, number: stamp.number, name: stamp.name, description: stamp.description, stamped: stamp.stamped })), activeQuiz: activeQuiz ? { id: activeQuiz.id, number: activeQuiz.number, name: activeQuiz.name, description: activeQuiz.description, question: activeQuiz.question, choices: activeQuiz.choices } : null, quizFeedback: quizFeedback, lastAnswer: lastAnswer ? Object.assign({}, lastAnswer) : null }; // 回傳進度、作答題目與最近解析
  } // 結束集章進度取得程序
  function getPlayerPosition() { // 取得本機玩家目前位置與面向
    return { x: playerGroup.position.x, z: playerGroup.position.z, facing: playerCharacter.person.rotation.y }; // 回傳伺服器同步需要的位置資料
  } // 結束本機玩家位置取得程序
  function resetStamps() { // 將本機集章狀態重設為新的一局
    stamps.forEach((stamp) => { // 逐一重設六個集章地點
      stamp.stamped = false; // 清除此地點完成狀態
      stamp.marker.ring.material.color.setHex(0xff8a26); // 還原橘色集章外環
      stamp.marker.fill.material.color.setHex(0xffaa45); // 還原橘色集章圓心
      stamp.marker.fill.material.opacity = 0.3; // 還原未完成集章透明度
    }); // 結束集章標記重設
    activeQuizStampId = null; // 關閉目前題目
    playerTargetStampId = null; // 清除上局指定的集章目的地
    quizFeedback = ""; // 清除答錯提示
    lastAnswer = null; // 清除上一題解析
  } // 結束新局集章重設程序
  setPlayerName(playerName); // 初始化玩家頭頂暱稱標籤
  camera.position.set(18, 22, 24); // 從右上方斜俯視五座漂浮島
  camera.lookAt(0, 0.7, 0); // 將攝影機焦點對準中央桌球場
  function updateWater(time) { // 以頂點動畫產生輕微海浪
    const vertices = waterGeometry.attributes.position.array; // 取得水面頂點座標陣列
    for (let i = 0; i < vertices.length; i += 3) { // 逐一更新水面頂點
      const x = waterBase[i]; // 讀取頂點原始水平位置
      const z = waterBase[i + 2]; // 讀取頂點原始深度位置
      const waveHeight = Math.sin(x * 0.58 + time * 0.78) * 0.2 + Math.cos(z * 0.72 - time * 0.6) * 0.14 + Math.sin((x + z) * 0.46 + time * 0.42) * 0.07; // 合成細緻平緩且交錯流動的海浪
      const colorMix = THREE.MathUtils.smoothstep(waveHeight, -0.38, 0.38); // 依波峰與波谷柔和混合海水色彩
      vertices[i + 1] = waveHeight; // 更新海水頂點高度
      waterColors[i] = waterDeepColor.r + (waterCrestColor.r - waterDeepColor.r) * colorMix; // 更新水面紅色色彩分量
      waterColors[i + 1] = waterDeepColor.g + (waterCrestColor.g - waterDeepColor.g) * colorMix; // 更新水面綠色色彩分量
      waterColors[i + 2] = waterDeepColor.b + (waterCrestColor.b - waterDeepColor.b) * colorMix; // 更新水面藍色色彩分量
    } // 結束水面頂點更新
    waterGeometry.attributes.position.needsUpdate = true; // 標記幾何頂點資料已更新
    waterGeometry.attributes.color.needsUpdate = true; // 標記波浪水色已更新
    waterGeometry.computeVertexNormals(); // 重新計算水面光影法線
  } // 結束海浪動畫更新
  function updateJumpingFish(time) { // 以隨機間隔與位置更新魚群躍水動畫
    jumpingFish.forEach((fish) => { // 逐一更新兩隻魚的跳躍狀態
      if (!fish.jumping && time >= fish.nextJump) { // 魚完成休息時間後隨機開始躍水
        const point = getFishJumpPoint(); // 取得遠離平台與橋梁的躍水中心
        const direction = Math.random() * Math.PI * 2; // 隨機選擇魚躍出的方向
        fish.distance = 0.9 + Math.random() * 1.1; // 讓每次跳躍的水平距離略有不同
        fish.directionX = Math.cos(direction); // 儲存躍水的水平方向
        fish.directionZ = Math.sin(direction); // 儲存躍水的深度方向
        fish.startX = point.x - fish.directionX * fish.distance / 2; // 計算躍水弧線的起點水平座標
        fish.startZ = point.z - fish.directionZ * fish.distance / 2; // 計算躍水弧線的起點深度座標
        fish.startTime = time; // 記錄本次躍水開始時間
        fish.duration = 0.85 + Math.random() * 0.35; // 讓每次躍水時間略有變化
        fish.height = 1.05 + Math.random() * 0.55; // 讓跳躍高度保持輕巧自然
        fish.group.rotation.y = Math.atan2(-fish.directionZ, fish.directionX); // 讓魚頭朝向前進方向
        fish.jumping = true; // 切換成躍水動畫狀態
        fish.group.visible = true; // 顯示正要躍出水面的魚
      } // 結束魚躍水啟動
      if (!fish.jumping) return; // 尚未開始躍水時略過動畫更新
      const progress = (time - fish.startTime) / fish.duration; // 計算目前躍水弧線進度
      if (progress >= 1) { // 魚完成跳躍並回到海面下方
        fish.group.visible = false; // 將魚藏回水面之下
        fish.jumping = false; // 結束目前的躍水動畫
        fish.nextJump = time + 9 + Math.random() * 13; // 安排下一次不固定的休息時間
        return; // 等待下一次隨機躍水
      } // 結束魚躍水狀態
      const x = fish.startX + fish.directionX * fish.distance * progress; // 沿著躍水弧線更新水平位置
      const z = fish.startZ + fish.directionZ * fish.distance * progress; // 沿著躍水弧線更新深度位置
      const waveHeight = Math.sin(x * 0.58 + time * 0.78) * 0.2 + Math.cos(z * 0.72 - time * 0.6) * 0.14 + Math.sin((x + z) * 0.46 + time * 0.42) * 0.07; // 取得魚下方與水面相同的海浪高度
      const leapHeight = Math.sin(Math.PI * progress) * fish.height; // 以平滑拋物線計算魚的躍水高度
      fish.group.position.set(x, -0.45 + waveHeight - 0.42 + leapHeight, z); // 讓魚從水下穿出並自然落回海面
      fish.group.rotation.z = Math.sin(progress * Math.PI * 2) * 0.24; // 加入輕微抬頭與俯衝姿態
      fish.tail.rotation.y = Math.sin(time * 17 + fish.phase) * 0.32; // 讓魚尾快速擺動並帶動跳躍感
    }); // 結束魚群動畫更新
  } // 結束魚群躍水動畫
  function updateBoats(time) { // 讓三艘小船沿著浮島外圍水路前進並隨浪搖晃
    boats.forEach((boat, index) => { // 逐一更新小船的位置與方向
      const angle = time * 0.12 + boat.phase; // 計算小船沿環形水路的行進角度
      const x = Math.cos(angle) * boat.radiusX; // 計算小船水平座標
      const z = Math.sin(angle) * boat.radiusZ; // 計算小船深度座標
      boat.group.position.set(x, -0.34 + Math.sin(time * 2.3 + boat.phase) * 0.07, z); // 讓船身貼近海面並隨波浪上下起伏
      boat.group.rotation.y = Math.atan2(-Math.sin(angle) * boat.radiusZ, -Math.cos(angle) * boat.radiusX); // 讓船頭指向航行切線方向
      boat.group.rotation.z = Math.sin(time * 1.8 + index) * 0.035; // 加入細微左右搖擺
    }); // 結束三艘小船更新
  } // 結束小船動畫更新程序
  function updatePedestrians(time) { // 讓每位路人沿封閉路徑巡遊
    pedestrians.forEach((walker) => { // 逐一更新每位路人
      const points = walker.route; // 取得路人路徑點
      const phase = (time * 0.105 + walker.phase) % 1; // 計算路徑循環進度
      const segmentValue = phase * points.length; // 換算目前路徑區段
      const segment = Math.floor(segmentValue); // 取得目前路徑區段索引
      const blend = segmentValue - segment; // 計算區段內插值
      const start = points[segment]; // 取得目前路徑起點
      const end = points[(segment + 1) % points.length]; // 取得下一個路徑終點
      const x = THREE.MathUtils.lerp(start[0], end[0], blend); // 插值計算路人水平位置
      const z = THREE.MathUtils.lerp(start[1], end[1], blend); // 插值計算路人深度位置
      walker.group.position.x = x; // 更新路人水平座標
      walker.group.position.z = z; // 更新路人深度座標
      walker.blocker.x = x; // 同步更新路人移動碰撞體的水平位置
      walker.blocker.z = z; // 同步更新路人移動碰撞體的深度位置
      walker.group.position.y = walker.baseY + Math.abs(Math.sin(time * 7 + walker.phase * 9)) * 0.035; // 加入不累積的走路起伏
      walker.person.rotation.y = Math.atan2(end[0] - start[0], end[1] - start[1]); // 讓路人朝行進方向前進
      const gait = Math.sin(time * 8 + walker.phase * 8); // 計算手腳交替擺動的步態相位
      walker.legs.left.joint.rotation.x = gait * 0.42; // 前後擺動左側髖關節
      walker.legs.right.joint.rotation.x = -gait * 0.42; // 前後擺動右側髖關節
      walker.legs.left.bend.rotation.x = Math.max(0, -gait) * 0.42; // 彎曲左膝關節配合抬腿
      walker.legs.right.bend.rotation.x = Math.max(0, gait) * 0.42; // 彎曲右膝關節配合抬腿
      walker.arms.left.joint.rotation.x = -gait * 0.32; // 前後擺動左側肩關節
      walker.arms.right.joint.rotation.x = gait * 0.2; // 輕微擺動持拍側肩關節
      walker.arms.left.bend.rotation.x = Math.max(0, gait) * 0.24; // 彎曲左側肘關節
      walker.arms.right.bend.rotation.x = -0.16 + Math.max(0, -gait) * 0.12; // 保持右手持拍並擺動肘關節
      walker.hairMotions.forEach((motion) => { // 逐一更新路人可擺動的長髮或馬尾
        motion.group.rotation.x = Math.sin(time * 5 + walker.phase + motion.phase) * motion.amount; // 讓髮束隨步伐輕微前後晃動
        motion.group.rotation.z = Math.cos(time * 4 + walker.phase + motion.phase) * motion.amount * 0.42; // 讓髮束同時有細微側向擺動
      }); // 結束路人髮束動畫
      walker.petLegs.forEach((leg, index) => { // 讓寵物四肢跟隨步態交替移動
        leg.rotation.x = Math.sin(time * 9 + walker.phase * 8 + index % 2 * Math.PI) * 0.34; // 前後擺動寵物腿部關節
      }); // 結束寵物步行動畫
    }); // 結束路人位置與步行動畫更新
  } // 結束路人路徑更新
  function updateCyclists(time) { // 更新南島騎士的踏板、車輪與動態碰撞位置
    cyclists.forEach((rider) => { // 逐一更新自行車與騎乘者
      const walker = rider.walker; // 讀取目前自行車路人
      const pedal = Math.sin(time * 8 + walker.phase * 8); // 計算踩踏節奏
      rider.bike.rotation.y = walker.person.rotation.y - Math.PI / 2; // 校正車輪前進軸使騎士與自行車朝向一致
      rider.wheels.forEach((wheel, index) => { // 逐一轉動前後車輪
        wheel.rotation.x = time * 4.2 + index * 0.08; // 依行進時間持續旋轉輪子
      }); // 結束自行車車輪動畫
      rider.pedalAssembly.rotation.x = time * 5 + walker.phase; // 讓兩側腳踏板持續交替轉動
      walker.person.rotation.x = 0.16; // 讓騎士上身微微前傾呈現騎乘姿勢
      walker.legs.left.joint.rotation.x = -1.02 + pedal * 0.18; // 讓左大腿向前並隨踏板踩動
      walker.legs.right.joint.rotation.x = -1.02 - pedal * 0.18; // 讓右大腿向前並與左腿交替踩動
      walker.legs.left.bend.rotation.x = 1.12 + pedal * 0.2; // 彎曲左膝使左腳接近踏板
      walker.legs.right.bend.rotation.x = 1.12 - pedal * 0.2; // 彎曲右膝使右腳接近踏板
      walker.arms.left.joint.rotation.x = -0.52; // 讓左手向前伸握住自行車把手
      walker.arms.right.joint.rotation.x = -0.52; // 讓右手向前伸握住自行車把手
      walker.arms.left.bend.rotation.x = -0.55; // 彎曲左手肘以貼近把手位置
      walker.arms.right.bend.rotation.x = -0.55; // 彎曲右手肘以貼近把手位置
      rider.blocker.x = walker.group.position.x; // 將玩家碰撞體同步至騎士水平位置
      rider.blocker.z = walker.group.position.z; // 將玩家碰撞體同步至騎士深度位置
    }); // 結束南島自行車動畫更新
  } // 結束騎士動畫更新程序
  function updateTableTennisDuel(time) { // 更新桌球兩端球員揮拍與白球來回飛行
    const swing = time * 6 + rallyBall.phase; // 計算球員揮拍與桌球飛行相位
    tableTennisPlayers.forEach((player) => { // 逐一更新兩位桌球對打角色
      const motion = Math.sin(swing + player.phase); // 計算輪流揮拍的動作幅度
      player.arms.right.joint.rotation.z = (player.phase === 0 ? 0.48 : -0.48) + motion * 0.5; // 讓持拍手交替前後揮動
      player.arms.right.joint.rotation.x = motion * 0.32; // 配合球路讓持拍手上下揮拍
      player.arms.right.bend.rotation.z = -0.2 - Math.max(0, motion) * 0.28; // 讓肘關節配合揮拍彎曲
      player.legs.left.joint.rotation.x = Math.max(0, motion) * 0.16; // 讓左腿隨擊球動作微微支撐
      player.legs.right.joint.rotation.x = -Math.max(0, -motion) * 0.16; // 讓右腿隨擊球動作微微支撐
    }); // 結束球員揮拍動畫
    const flight = (Math.sin(swing) + 1) / 2; // 計算桌球在兩端之間的往返比例
    rallyBall.mesh.position.set(-2.2 + flight * 4.4, platforms[1].h + 0.18 + 2.05 + (1 - Math.abs(Math.sin(swing))) * 0.45, -2.8 + Math.sin(swing * 0.7) * 0.34); // 讓白球清楚懸浮在桌面上方並越過球網來回飛行
    rallyBall.mesh.rotation.set(swing, swing * 0.7, swing * 0.45); // 讓桌球在飛行時持續旋轉
  } // 結束桌球對打動畫更新程序
  function collectStamp(stamp) { // 完成集章並將地面圓圈改為綠色
    stamp.stamped = true; // 標記此集章地點已完成
    stamp.marker.ring.material.color.setHex(0x21bd70); // 將集章圓環改為明亮綠色
    stamp.marker.fill.material.color.setHex(0x58d98e); // 將集章圓心改為淺綠色
    stamp.marker.fill.material.opacity = 0.4; // 加深完成集章後的綠色圓心
  } // 結束集章完成處理
  function submitStampAnswer(stampId, choiceIndex) { // 檢查玩家答案並在答對後完成集章
    const stamp = stamps.find((item) => item.id === stampId); // 依編號取得目前作答地點
    if (!stamp || stamp.id !== activeQuizStampId || stamp.stamped || !Number.isInteger(choiceIndex) || choiceIndex < 0 || choiceIndex >= stamp.choices.length) return { accepted: false, correct: false, feedback: "目前沒有這道待作答的題目，請先走進集章圓圈。" }; // 拒絕非目前題目或無效選項
    if (choiceIndex !== stamp.answer) { // 判斷玩家是否選錯答案
      quizFeedback = "答錯了，再試一次！"; // 保留題目並提示玩家重新選擇
      return { accepted: true, correct: false, feedback: quizFeedback }; // 回報錯誤答案但不蓋章
    } // 結束錯誤答案處理
    collectStamp(stamp); // 答案正確後才將地面圓圈改為綠色
    activeQuizStampId = null; // 關閉已答對的單選題
    quizFeedback = ""; // 清除答錯狀態
    lastAnswer = { id: stamp.id, number: stamp.number, name: stamp.name, description: stamp.description, explanation: stamp.explanation }; // 保存答對地點的簡短解析
    const complete = stamps.every((item) => item.stamped); // 檢查這是否是最後一枚集章
    return { accepted: true, correct: true, feedback: complete ? "答對了！六個集章都完成，恭喜通關！" : "答對了！這個地點已完成集章。" }; // 回報正確答案與集章結果
  } // 結束桌球知識答案判斷
  function getPlayerGroundHeight(x, z) { // 依照玩家位置計算角色腳底高度
    for (let index = 0; index < platforms.length; index += 1) { // 逐一檢查五座主要平台的表面高度
      const platform = platforms[index]; // 讀取目前平台資料
      const half = platform.size / 2 + 0.2; // 計算平台可行走範圍
      if (Math.abs(x - platform.x) <= half && Math.abs(z - platform.z) <= half) return platform.h + 0.18; // 回傳平台草地高度
    } // 結束平台表面高度檢查
    for (let index = 0; index < bridgeLinks.length; index += 1) { // 逐一檢查橋面高度
      const link = bridgeLinks[index]; // 讀取目前橋梁連結
      if (getBridgeProgress(link, x, z, 0.1) !== null) return 1.375; // 回傳橋面木板高度
    } // 結束橋面高度檢查
    return platforms[playerPlatform].h + 0.18; // 位置落在邊界時沿用目前平台高度
  } // 結束玩家腳底高度計算
  function isWalkablePosition(x, z) { // 確認玩家位置仍在安全平台或橋面範圍
    for (let index = 0; index < platforms.length; index += 1) { // 逐一檢查主要平台內側安全區
      const platform = platforms[index]; // 讀取目前平台尺寸與中心
      const safeHalf = platform.size / 2 - playerRadius; // 預留角色半徑避免碰到平台外圍欄杆
      if (Math.abs(x - platform.x) <= safeHalf && Math.abs(z - platform.z) <= safeHalf) return true; // 確認玩家完整位於平台欄杆內側
    } // 結束平台安全區檢查
    for (let index = 0; index < bridgeLinks.length; index += 1) { // 逐一檢查四座橋面的可行走區
      const link = bridgeLinks[index]; // 讀取目前橋梁連結
      const deltaX = link.toPoint[0] - link.fromPoint[0]; // 計算橋梁水平方向向量
      const deltaZ = link.toPoint[1] - link.fromPoint[1]; // 計算橋梁深度方向向量
      const lengthSquared = deltaX * deltaX + deltaZ * deltaZ; // 計算橋梁長度平方
      const progress = ((x - link.fromPoint[0]) * deltaX + (z - link.fromPoint[1]) * deltaZ) / lengthSquared; // 計算玩家沿橋梁的位置比例
      const nearestX = link.fromPoint[0] + deltaX * progress; // 計算橋面中心線最近點的水平位置
      const nearestZ = link.fromPoint[1] + deltaZ * progress; // 計算橋面中心線最近點的深度位置
      if (progress >= -0.14 && progress <= 1.14 && Math.hypot(x - nearestX, z - nearestZ) <= 0.16) return true; // 僅允許角色沿橋面中央及兩端欄杆缺口行走
    } // 結束橋面安全區檢查
    return false; // 拒絕踏出平台、橋面或橋頭入口
  } // 結束安全地面範圍判斷
  function isPlayerBlocked(x, z) { // 判斷玩家是否與場景固定或移動物件重疊
    return playerBlockers.some((blocker) => { // 逐一檢查樹木、花朵、座椅、桌球桌與騎士
      if (blocker.type === "circle") return Math.hypot(x - blocker.x, z - blocker.z) < blocker.radius + playerRadius; // 檢查圓形障礙與玩家半徑
      const deltaX = x - blocker.x; // 計算玩家相對矩形障礙的水平距離
      const deltaZ = z - blocker.z; // 計算玩家相對矩形障礙的深度距離
      const localX = Math.cos(blocker.rotation) * deltaX + Math.sin(blocker.rotation) * deltaZ; // 將玩家座標轉至障礙物本地水平軸
      const localZ = -Math.sin(blocker.rotation) * deltaX + Math.cos(blocker.rotation) * deltaZ; // 將玩家座標轉至障礙物本地深度軸
      return Math.abs(localX) < blocker.halfX + playerRadius && Math.abs(localZ) < blocker.halfZ + playerRadius; // 檢查玩家與旋轉矩形障礙是否相交
    }); // 結束場景障礙檢查
  } // 結束玩家碰撞判斷
  function updatePlayer(time) { // 沿途經點更新玩家位置與關節動畫
    const delta = THREE.MathUtils.clamp(time - playerLastUpdate, 0, 0.05); // 限制單影格移動時間避免跳躍
    playerLastUpdate = time; // 更新玩家動畫時間基準
    let remainingDistance = playerMoving ? delta * 3.2 : 0; // 計算本影格可移動距離
    let movementBlocked = false; // 記錄本影格是否因四周阻擋而需要暫停步行動畫
    const candidateAngles = [0, Math.PI / 6, -Math.PI / 6, Math.PI / 3, -Math.PI / 3, Math.PI / 2, -Math.PI / 2, Math.PI * 2 / 3, -Math.PI * 2 / 3, Math.PI]; // 設定由直行到左右繞行的安全方向
    while (playerMoving && remainingDistance > 0 && playerPathIndex < playerPath.length) { // 逐一前往可達的途經點
      const waypoint = playerPath[playerPathIndex]; // 讀取目前目標途經點
      const deltaX = waypoint.x - playerGroup.position.x; // 計算目標水平位移
      const deltaZ = waypoint.z - playerGroup.position.z; // 計算目標深度位移
      const distance = Math.hypot(deltaX, deltaZ); // 計算角色到目標的平面距離
      const stepDistance = Math.min(remainingDistance, distance, 0.08); // 將每次移動切成短距離以避免穿透障礙
      let nextX = null; // 儲存本次挑選的安全水平位置
      let nextZ = null; // 儲存本次挑選的安全深度位置
      let nextDistance = distance; // 儲存挑選位置到目前途經點的距離
      let bestProgress = Number.NEGATIVE_INFINITY; // 優先挑選最接近途經點的可行走方向
      for (let angleIndex = 0; angleIndex < candidateAngles.length; angleIndex += 1) { // 逐一測試直行及左右繞行方向
        const angle = candidateAngles[angleIndex]; // 讀取目前候選方向的偏轉角度
        const candidateStep = angle === 0 ? stepDistance : Math.min(stepDistance, 0.06); // 保持直行原速並縮短繞行步幅
        const directionX = (deltaX * Math.cos(angle) - deltaZ * Math.sin(angle)) / Math.max(distance, 0.001); // 計算候選方向的水平分量
        const directionZ = (deltaX * Math.sin(angle) + deltaZ * Math.cos(angle)) / Math.max(distance, 0.001); // 計算候選方向的深度分量
        const candidateX = playerGroup.position.x + directionX * candidateStep; // 計算候選方向的水平座標
        const candidateZ = playerGroup.position.z + directionZ * candidateStep; // 計算候選方向的深度座標
        if (!isWalkablePosition(candidateX, candidateZ) || isPlayerBlocked(candidateX, candidateZ)) continue; // 排除海面、欄杆與場景障礙物
        const candidateDistance = Math.hypot(waypoint.x - candidateX, waypoint.z - candidateZ); // 計算候選位置距離途經點的距離
        const progress = distance - candidateDistance; // 計算候選位置是否能朝途經點前進
        if (nextX === null || progress > bestProgress + 0.000001) { // 保留目前最能接近途經點的安全方向
          nextX = candidateX; // 儲存候選水平座標
          nextZ = candidateZ; // 儲存候選深度座標
          nextDistance = candidateDistance; // 儲存候選位置與途經點的距離
          bestProgress = progress; // 更新目前最佳前進幅度
        } // 結束安全方向比較
      } // 結束候選移動方向測試
      if (nextX === null || nextZ === null) { // 確認目前沒有可安全通過的方向
        movementBlocked = true; // 暫停本影格步行動畫，並保留路徑等待下次重試
        remainingDistance = 0; // 結束本影格移動，避免在障礙前反覆運算
        break; // 保留玩家在最近的安全位置
      } // 結束安全移動驗證
      playerCharacter.person.rotation.y = Math.atan2(nextX - playerGroup.position.x, nextZ - playerGroup.position.z); // 讓玩家面向實際前進方向
      const movedDistance = Math.hypot(nextX - playerGroup.position.x, nextZ - playerGroup.position.z); // 計算候選方向實際移動距離
      playerGroup.position.x = nextX; // 僅在通過碰撞檢查後更新水平位置
      playerGroup.position.z = nextZ; // 僅在通過碰撞檢查後更新深度位置
      remainingDistance = Math.max(0, remainingDistance - movedDistance); // 扣除本次實際移動距離
      if (nextDistance <= 0.001) playerPathIndex += 1; // 抵達途經點後前往下一個節點
    } // 結束玩家途經點更新
    if (playerMoving && playerPathIndex >= playerPath.length) { // 檢查玩家是否抵達最終目的地
      playerMoving = false; // 結束玩家移動狀態
      playerPlatform = playerTargetPlatform; // 更新玩家目前所在平台
    } // 結束玩家目的地抵達檢查
    const gait = playerMoving && !movementBlocked ? Math.sin(time * 8) : 0; // 計算玩家步行時的四肢擺動幅度
    playerGroup.position.y = getPlayerGroundHeight(playerGroup.position.x, playerGroup.position.z) + Math.abs(gait) * 0.025; // 貼合島面與橋面並加入輕微步行起伏
    playerCharacter.legs.left.joint.rotation.x = gait * 0.42; // 前後擺動玩家左髖關節
    playerCharacter.legs.right.joint.rotation.x = -gait * 0.42; // 前後擺動玩家右髖關節
    playerCharacter.legs.left.bend.rotation.x = Math.max(0, -gait) * 0.42; // 配合抬腿彎曲玩家左膝
    playerCharacter.legs.right.bend.rotation.x = Math.max(0, gait) * 0.42; // 配合抬腿彎曲玩家右膝
    playerCharacter.arms.left.joint.rotation.x = -gait * 0.32; // 前後擺動玩家左肩關節
    playerCharacter.arms.right.joint.rotation.x = gait * 0.2; // 讓玩家持拍右臂隨步伐擺動
    playerCharacter.arms.left.bend.rotation.x = Math.max(0, gait) * 0.24; // 彎曲玩家左肘配合步行
    playerCharacter.arms.right.bend.rotation.x = -0.16 + Math.max(0, -gait) * 0.12; // 保持玩家右手持拍姿勢
    playerCharacter.hairMotions.forEach((motion) => { // 更新玩家長髮與馬尾的自然擺動
      const idleSway = playerMoving ? 1 : 0.42; // 玩家行走時加大髮束擺動幅度
      motion.group.rotation.x = Math.sin(time * 5 + motion.phase) * motion.amount * idleSway; // 讓玩家髮束隨移動方向擺動
      motion.group.rotation.z = Math.cos(time * 4 + motion.phase) * motion.amount * 0.42 * idleSway; // 讓玩家髮束產生細微側向晃動
    }); // 結束玩家髮束動畫
    const stampsComplete = stamps.every((stamp) => stamp.stamped); // 檢查玩家是否已經集滿六個印章
    crownGroup.visible = stampsComplete; // 集章全部完成時顯示金色皇冠
    if (stampsComplete) { // 更新完成集章後的皇冠與暱稱位置
      crownGroup.rotation.y = time * 1.4; // 讓金色低多邊形皇冠持續旋轉
      crownGroup.position.y = 2.82 + Math.sin(time * 2.2) * 0.08; // 讓皇冠在玩家頭頂輕輕漂浮
      nameSprite.position.y = 3.7; // 將暱稱上移以避免與皇冠重疊
    } else { // 還未集滿印章時維持一般頭頂標籤位置
      nameSprite.position.y = 3.05; // 將暱稱維持在原有頭頂高度
    } // 結束皇冠完成狀態更新
    playerCharacter.petLegs.forEach((leg, index) => { // 讓玩家寵物腿部配合移動
      leg.rotation.x = Math.sin(time * 9 + index % 2 * Math.PI) * gait * 0.34; // 以前後擺動動畫帶動寵物四肢
    }); // 結束玩家寵物步行動畫
    stamps.forEach((stamp) => { // 檢查玩家是否進入任一集章圓圈
      if (!stamp.stamped && activeQuizStampId === null && (playerTargetStampId === null || playerTargetStampId === stamp.id) && Math.hypot(playerGroup.position.x - stamp.x, playerGroup.position.z - stamp.z) <= stamp.radius) { // 僅在未指定目標或抵達指定集章點時開啟知識題
        activeQuizStampId = stamp.id; // 設定目前需要回答的地點題目
        playerTargetStampId = null; // 清除已抵達的指定集章目標
        quizFeedback = ""; // 清空前一次答題提示
        lastAnswer = null; // 隱藏前一題的解析卡片
        playerMoving = false; // 讓角色停在圓圈內進行答題
        playerPath = []; // 清除角色尚未走完的路徑
        playerPathIndex = 0; // 重設路徑節點索引
        playerPlatform = stamp.platform; // 更新玩家所在平台以維持正確地面高度
      } // 結束進入集章圓圈的題目觸發
    }); // 結束集章範圍檢查
  } // 結束玩家位置與動畫更新
  function resize(nextWidth, nextHeight) { // 配合視窗尺寸調整攝影機與畫布
    camera.aspect = nextWidth / nextHeight; // 更新攝影機畫面長寬比
    camera.updateProjectionMatrix(); // 更新透視投影矩陣
    renderer.setSize(nextWidth, nextHeight); // 調整 Three.js 畫布尺寸
  } // 結束場景尺寸更新
  function rotateCamera(deltaX, deltaY) { // 依照滑鼠拖曳調整攝影機水平與垂直角度
    cameraAzimuth -= deltaX * 0.005; // 依照水平拖曳環繞場景旋轉
    cameraElevation = THREE.MathUtils.clamp(cameraElevation - deltaY * 0.35, 15, 90); // 將垂直視角限制在十五至九十度
  } // 結束攝影機旋轉控制
  function update(time, viewSize) { // 更新場景動畫與攝影機距離
    updateWater(time); // 更新起伏海面
    updateJumpingFish(time); // 更新不定時躍出海面的魚群
    updateBoats(time); // 更新三艘海上移動小船
    updatePedestrians(time); // 更新沿路線移動的路人
    updateCyclists(time); // 更新南島自行車騎士與移動碰撞體
    updateTableTennisDuel(time); // 更新桌球桌兩端路人與來回球路
    updatePlayer(time); // 更新玩家移動位置與步行動畫
    updateRemotePlayers(time); // 更新所有遠端玩家角色
    const distance = viewSize * 0.92; // 將 viewSize 換算為攝影機縮放距離
    const elevationRadians = THREE.MathUtils.degToRad(cameraElevation); // 將俯視角度轉換為弧度
    const horizontalDistance = distance * Math.cos(elevationRadians); // 計算水平環繞半徑
    camera.position.set(horizontalDistance * Math.sin(cameraAzimuth), 0.65 + distance * Math.sin(elevationRadians), horizontalDistance * Math.cos(cameraAzimuth)); // 依照縮放與旋轉角度定位攝影機
    camera.lookAt(0, 0.65, 0); // 持續將攝影機對準場景中央
  } // 結束場景動畫更新
  function render() { // 繪製目前 Three.js 場景
    renderer.render(scene, camera); // 使用攝影機輸出場景畫面
  } // 結束場景繪製
  return { update: update, render: render, resize: resize, rotateCamera: rotateCamera, setPlayerName: setPlayerName, setPlayerConfig: setPlayerConfig, movePlayerToClient: movePlayerToClient, movePlayerToStamp: movePlayerToStamp, submitStampAnswer: submitStampAnswer, getStampOverlayData: getStampOverlayData, getStampProgress: getStampProgress, getPlayerPosition: getPlayerPosition, setRemotePlayers: setRemotePlayers, resetStamps: resetStamps }; // 回傳場景、玩家、答題與多人同步控制介面
} // 結束 Three.js 場景建立函式
