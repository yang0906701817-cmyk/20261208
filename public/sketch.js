let floatingScene; // 儲存 Three.js 場景控制器
let gameStarted = false; // 記錄玩家是否已按下開始探索
let viewSize = 58; // 拉遠場景預設檢視距離以容納擴大後的平台與周邊小船
let cameraDragging = false; // 記錄左鍵是否正在拖曳旋轉攝影機
let cameraHasMoved = false; // 記錄左鍵操作是否已超過拖曳門檻
let dragStartX = 0; // 記錄左鍵操作起始水平位置
let dragStartY = 0; // 記錄左鍵操作起始垂直位置
let previousPointerX = 0; // 記錄上一次滑鼠水平位置
let previousPointerY = 0; // 記錄上一次滑鼠垂直位置
let visibleStampLabels = []; // 儲存畫面上可點擊的集章標籤位置
let visibleQuizButtons = []; // 儲存畫面上可點擊的桌球知識答案按鈕
let selectedStampId = null; // 儲存目前選取集章地點編號
const SERVER_URL = "https://cfchen58.synology.me:3443"; // 指向老師提供的全班共用多人伺服器
let correctAnswerCount = 0; // 記錄本機本局答對題數
let firstTryCorrectCount = 0; // 記錄本機本局第一次答對題數
const attemptedStampIds = new Set(); // 記錄本局曾經作答的題目
const localMultiplayerIds = new Set(); // 保存本分頁曾經使用的伺服器玩家 ID，避免重連時殘留成遠端角色
let multiplayerIdentityReady = false; // 等待伺服器確認本機玩家 ID 後才顯示遠端玩家
let currentLookId = 0; // 記錄目前套用的玩家造型編號
let lastPositionSyncTime = 0; // 控制本機位置同步頻率，避免過度頻繁送出

function isUiInteractiveTarget(target) {
  if (!target || !target.closest) return false;
  return Boolean(
    target.closest("#player-panel") ||
      target.closest("#multiplayer-panel") ||
      target.closest("#multiplayer-chat-form") ||
      target.closest("#game-intro") ||
      target.closest("button, input, select, textarea, summary, details, label")
  );
}

function setup() { // 初始化 p5.js 畫布與 Three.js 場景
  createCanvas(windowWidth, windowHeight); // 建立覆蓋全視窗的 p5.js 畫布
  pixelDensity(1); // 降低高解析度螢幕的繪圖負擔
  floatingScene = createFloatingScene(windowWidth, windowHeight); // 建立桌球漂浮島場景
  setupPlayerControls(); // 綁定玩家外觀設定面板
  initializeMultiplayer(); // 使用老師提供的 MP wrapper 連接全班共用伺服器

  const chatForm = document.getElementById("multiplayer-chat-form");
  if (chatForm) chatForm.addEventListener("submit", sendChatMessage); // 綁定多人聊天室送出事件

  const multiplayerPanel = document.getElementById("multiplayer-panel"); // 取得多人面板
  const multiplayerOverlay = document.getElementById("multiplayer-overlay"); // 取得遮住遊戲文字的遮罩
  if (multiplayerPanel) {
    multiplayerPanel.addEventListener("toggle", () => { // 依面板開合狀態切換對話框效果
      document.body.classList.toggle("multiplayer-dialog-open", multiplayerPanel.open); // 展開排行榜時置中顯示面板
      if (multiplayerOverlay) multiplayerOverlay.hidden = !multiplayerPanel.open; // 只在排行榜展開時顯示不透明遮罩
    });
  }

  const startBtn = document.getElementById("start-game");
  if (startBtn) startBtn.addEventListener("click", startGame); // 綁定開始探索按鈕

  window.addEventListener("wheel", handleSceneZoom, { passive: false }); // 接收滾輪縮放操作
  window.addEventListener("mousedown", startCameraDrag); // 接收滑鼠左鍵按下事件
  window.addEventListener("mousemove", rotateCameraWithMouse); // 接收滑鼠拖曳旋轉事件
  window.addEventListener("mouseup", stopCameraDrag); // 接收滑鼠按鍵放開事件
  window.addEventListener("blur", stopCameraDrag); // 視窗失焦時停止攝影機拖曳
}

function draw() { // 每一影格更新並繪製場景介面
  clear(); // 清除透明 p5.js 覆蓋畫布
  const nowSec = millis() * 0.001;
  if (floatingScene) {
    floatingScene.update(nowSec, viewSize); // 更新波浪、路人與攝影機
    sendLocalPosition(nowSec); // 約每 0.1 秒同步一次本機玩家位置
    floatingScene.render(); // 繪製 Three.js 3D 場景
    if (gameStarted) { // 僅在玩家開始後顯示遊戲操作介面
      const stampView = {
        markers: floatingScene.getStampOverlayData(),
        progress: floatingScene.getStampProgress()
      }; // 取得集章標籤座標與收集進度
      drawOverlay(stampView); // 顯示場景提示與集章介面
    }
  }
}

function startGame() { // 關閉遊戲說明並啟用場景操作
  gameStarted = true; // 解鎖玩家角色移動與攝影機控制
  const intro = document.getElementById("game-intro");
  if (intro) intro.hidden = true; // 隱藏開場說明與開始按鈕
  const status = document.getElementById("player-status");
  if (status) status.textContent = "遊戲開始！點擊地點標籤前往集章，或點擊島面移動玩家。"; // 顯示開始後的操作提示
}

function handleSceneZoom(event) { // 使用滾輪調整場景檢視距離
  if (!gameStarted) return; // 遊戲開始前不接受攝影機縮放
  if (isUiInteractiveTarget(event.target)) return; // 保留面板與表單內部的捲動操作
  event.preventDefault(); // 避免頁面跟著滾動
  viewSize = constrain(viewSize + event.deltaY * 0.025, 20, 62); // 將 viewSize 限制在合適範圍
}

function startCameraDrag(event) { // 開始以滑鼠左鍵拖曳攝影機
  if (!gameStarted || event.button !== 0 || isUiInteractiveTarget(event.target)) return; // 遊戲開始後才允許左鍵拖曳並忽略 UI 元件
  cameraDragging = true; // 啟用攝影機拖曳狀態
  cameraHasMoved = false; // 重設本次操作的拖曳狀態
  dragStartX = event.clientX; // 記錄左鍵操作起始水平位置
  dragStartY = event.clientY; // 記錄左鍵操作起始垂直位置
  previousPointerX = event.clientX; // 記錄拖曳起始水平位置
  previousPointerY = event.clientY; // 記錄拖曳起始垂直位置
}

function rotateCameraWithMouse(event) { // 依照左鍵拖曳位移旋轉攝影機
  if (!gameStarted || !cameraDragging || !floatingScene) return; // 僅在遊戲開始後有效拖曳時更新攝影機
  if (!cameraHasMoved && Math.hypot(event.clientX - dragStartX, event.clientY - dragStartY) < 7) return; // 放寬點擊門檻，避免手抖誤判為拖曳
  cameraHasMoved = true; // 標記本次左鍵操作為攝影機拖曳
  const deltaX = event.clientX - previousPointerX; // 計算滑鼠水平移動距離
  const deltaY = event.clientY - previousPointerY; // 計算滑鼠垂直移動距離
  floatingScene.rotateCamera(deltaX, deltaY); // 更新環繞角度與俯視角度
  previousPointerX = event.clientX; // 更新上一次滑鼠水平位置
  previousPointerY = event.clientY; // 更新上一次滑鼠垂直位置
}

function handleSceneClick(clientX, clientY) {
  if (!floatingScene) return;
  const status = document.getElementById("player-status"); // 取得玩家操作狀態文字

  // 1. 優先檢查是否點擊桌球知識答案按鈕
  const quizButton = visibleQuizButtons.find(
    (button) =>
      Math.abs(clientX - button.x) <= button.width / 2 &&
      Math.abs(clientY - button.y) <= button.height / 2
  );
  if (quizButton) {
    const firstAttempt = !attemptedStampIds.has(quizButton.stampId); // 記錄這是否為此題第一次作答
    const result = floatingScene.submitStampAnswer(quizButton.stampId, quizButton.choiceIndex); // 將玩家選項交由 Three.js 集章狀態判斷
    if (status && result && result.feedback) status.textContent = result.feedback; // 顯示答錯重試或答對蓋章結果
    if (result && result.accepted) attemptedStampIds.add(quizButton.stampId); // 僅將有效答案互動記錄為已作答
    if (result && result.correct) { // 答對時更新本局伺服器進度
      correctAnswerCount += 1; // 累加本局答對題數
      if (firstAttempt) firstTryCorrectCount += 1; // 第一次就答對時累加首次答對題數
      sendProgress(); // 將答題進度傳送給伺服器並取得伺服器計時
      const nameInput = document.getElementById("player-name");
      const playerName = nameInput ? nameInput.value.trim().slice(0, 12) : "玩家";
      if (typeof MP !== "undefined" && MP.joined) {
        MP.send("stamp-complete", { stampId: quizButton.stampId, name: playerName || "玩家" }); // 通知其他玩家集章完成
      }
    }
    return;
  }

  // 2. 檢查是否點擊集章膠囊標籤
  const stampLabel = visibleStampLabels.find(
    (label) =>
      Math.abs(clientX - label.x) <= label.width / 2 &&
      Math.abs(clientY - label.y) <= label.height / 2
  );
  if (stampLabel) {
    selectedStampId = stampLabel.id; // 選取集章地點並顯示地點說明
    const progressData = floatingScene.getStampProgress();
    const stamp = progressData && Array.isArray(progressData.stamps)
      ? progressData.stamps.find((item) => item.id === stampLabel.id)
      : null;
    const moved = stamp && !stamp.stamped && floatingScene.movePlayerToStamp(stampLabel.id); // 未完成時讓玩家沿橋梁前往集章圓圈
    if (status) {
      status.textContent = stamp && stamp.stamped
        ? "這個地點已完成集章，可查看下方桌球小知識解析。"
        : moved
          ? "玩家正前往集章地點，抵達橘色圓圈後請回答單選題。"
          : "目前無法規劃前往此集章地點的路徑。";
    }
    return;
  }

  // 3. 一般場景點擊移動
  selectedStampId = null; // 清除已選取的集章地點說明
  const moved = floatingScene.movePlayerToClient(clientX, clientY); // 將玩家移動到滑鼠點擊位置
  if (status) {
    status.textContent = moved
      ? "玩家已收到目的地，正在前往。"
      : "請點擊島嶼草地或橋面，玩家才能移動。";
  }
}

function stopCameraDrag(event) { // 停止攝影機拖曳或執行玩家移動
  const wasSingleClick =
    gameStarted &&
    cameraDragging &&
    !cameraHasMoved &&
    event &&
    event.type === "mouseup" &&
    event.button === 0 &&
    !isUiInteractiveTarget(event.target);

  cameraDragging = false; // 清除攝影機拖曳狀態
  cameraHasMoved = false; // 清除攝影機拖曳辨識狀態

  if (wasSingleClick) {
    handleSceneClick(event.clientX, event.clientY);
  }
}

function computeLookId(config) {
  // 依外觀特徵映射到 0~7 的造型編號，確保不同設定不會全部變成 0
  let score = 0;
  if (config.hoodie) score += 1;
  if (config.backpack) score += 2;
  if (config.paddle) score += 4;
  if (config.bottomStyle === "pleatedSkirt") score += 1;
  else if (config.bottomStyle === "sportsShorts") score += 2;
  else if (config.bottomStyle === "khaki") score += 3;
  return score % 8;
}

function setupPlayerControls() { // 綁定玩家暱稱與外觀控制項
  const form = document.getElementById("player-form"); // 取得玩家設定表單
  const nameInput = document.getElementById("player-name");
  if (form) form.addEventListener("submit", applyPlayerSettings); // 接收玩家外觀套用事件
  if (nameInput && floatingScene) floatingScene.setPlayerName(nameInput.value); // 初始化玩家頭頂暱稱
}

function applyPlayerSettings(event) { // 套用玩家暱稱與外觀設定
  event.preventDefault(); // 避免表單重新載入頁面
  const nameInput = document.getElementById("player-name"); // 取得玩家暱稱輸入欄位
  const nickname = nameInput ? nameInput.value.trim() : ""; // 移除暱稱前後空白
  const status = document.getElementById("player-status"); // 取得玩家操作狀態文字
  if (!nickname) { // 檢查玩家暱稱是否有效
    if (status) status.textContent = "請先輸入玩家暱稱。"; // 提示需要填寫暱稱
    if (nameInput) nameInput.focus(); // 將鍵盤焦點移回暱稱欄位
    return; // 停止套用不完整設定
  }

  const shirtColor = document.getElementById("player-shirt-color").value; // 讀取玩家上衣顏色
  const hairStyle = document.getElementById("player-hair-style").value; // 讀取玩家髮型設定
  const bottomStyle = document.getElementById("player-bottom-style").value; // 讀取玩家下身服裝設定
  const config = {
    shirtColor: shirtColor,
    pantsColor:
      bottomStyle === "khaki"
        ? "#b58a4d"
        : bottomStyle === "pleatedSkirt"
          ? "#ed4e8d"
          : bottomStyle === "sportsShorts"
            ? "#e34f4f"
            : "#315b8e",
    hairColor: document.getElementById("player-hair-color").value,
    hairStyle: hairStyle,
    hatStyle: "sunVisor",
    hatColor: "#24b8e4",
    bottomStyle: bottomStyle,
    hoodie: document.getElementById("player-hoodie").checked,
    backpack: document.getElementById("player-backpack").checked,
    backpackColor: "#16833a",
    paddle: document.getElementById("player-paddle").checked,
    pet: document.getElementById("player-pet").checked ? { color: "#b87943", collarColor: "#29a9de" } : null
  };

  currentLookId = computeLookId(config);
  if (floatingScene) {
    floatingScene.setPlayerConfig(config); // 更新玩家模型外觀
    floatingScene.setPlayerName(nickname); // 更新玩家頭頂暱稱
  }
  connectToMultiplayer(); // 透過老師的 MP wrapper 更新暱稱與目前外觀
  if (status) status.textContent = "設定已套用；點擊島嶼草地或橋面移動玩家。"; // 顯示設定完成提示
}

function initializeMultiplayer() { // 以老師提供的 MP wrapper 初始化多人連線
  if (typeof MP === "undefined") { updateMultiplayerStatus("無法載入老師提供的 mp.js。"); return; } // 明確顯示多人 wrapper 載入失敗
  MP.on("status", (state, message) => { // 接收 MP wrapper 的連線狀態
    updateMultiplayerStatus(typeof message === "string" && message ? message : `多人連線狀態：${state}`); // 顯示伺服器提供的連線說明
    if (state === "connecting" || state === "offline" || state === "error") { // 等待身分確認或連線中斷時清除舊名單
      multiplayerIdentityReady = false; // 等待下一次 welcome 確認本機玩家 ID
      if (floatingScene) {
        floatingScene.setRemotePlayers([], typeof MP.me === "string" || typeof MP.me === "number" ? String(MP.me) : ""); // 清除可能殘留的遠端玩家角色
      }
    }
    if (state === "online" && correctAnswerCount > 0) sendProgress(); // 重新連線後補送本機目前進度
  });

  MP.on("welcome", (info) => { // 接收加入共用伺服器成功訊息
    if (info && (typeof info.id === "string" || typeof info.id === "number")) localMultiplayerIds.add(String(info.id)); // 記錄 welcome 提供的本機玩家 ID
    if (typeof MP.me === "string" || typeof MP.me === "number") localMultiplayerIds.add(String(MP.me)); // 同時記錄 wrapper 中的本機玩家 ID
    multiplayerIdentityReady = true; // 確認伺服器已提供本機玩家身分
    updateMultiplayerStatus(`已加入全班共用房間：${info && typeof info.room === "string" ? info.room : "預設房間"}`); // 顯示伺服器分配的共用房間
    const players = MP.players instanceof Map ? Array.from(MP.players.values()) : []; // 取得 welcome 前可能已收到的玩家名單
    renderRemotePlayers(players); // 以已知本機 ID 重新篩選玩家，避免把自己顯示成遠端角色
  });

  MP.on("players", (players) => { // 接收 MP wrapper 正規化後的玩家清單
    renderRemotePlayers(players); // 僅將其他玩家同步到 Three.js 場景
  });

  MP.on("chat", appendChatMessage); // 接收並顯示全班聊天室訊息
  MP.on("rank", updateLeaderboard); // 接收全班共用伺服器排行榜

  MP.onMessage("stamp-complete", (data) => { // 接收其他玩家完成集章的自訂多人訊息
    if (!data || typeof data.name !== "string") return;
    const rawId = data.stampId;
    const isValidNum = typeof rawId === "number" && Number.isInteger(rawId) && rawId >= 0 && rawId < 20;
    const isValidStr = typeof rawId === "string" && rawId.trim().length > 0;
    if (!isValidNum && !isValidStr) return;
    const labelNum = typeof rawId === "number" ? `第 ${rawId + 1} 題` : `「${rawId}」`;
    appendChatMessage({ name: "系統", text: `${data.name.slice(0, 12)} 完成${labelNum}集章`, sys: true });
  });

  connectToMultiplayer(); // 使用目前暱稱與外觀加入老師的共用伺服器
}

function renderRemotePlayers(players) { // 驗證玩家快照並排除本分頁的連線
  if (!Array.isArray(players)) { updateMultiplayerStatus("伺服器回傳的玩家清單格式錯誤。"); return; } // 明確處理錯誤的玩家資料
  if (!multiplayerIdentityReady) {
    if (floatingScene) floatingScene.setRemotePlayers([], "");
    return;
  }
  const ownIds = new Set(localMultiplayerIds); // 複製本分頁已知的本機連線 ID
  if (typeof MP.me === "string" || typeof MP.me === "number") ownIds.add(String(MP.me)); // 收錄 wrapper 目前提供的本機 ID
  const validPlayers = players.filter(
    (player) =>
      player &&
      player.me !== true &&
      (typeof player.id === "string" || typeof player.id === "number") &&
      !ownIds.has(String(player.id)) &&
      typeof player.name === "string" &&
      Number.isInteger(player.look) &&
      player.look >= 0 &&
      player.look <= 7 &&
      Number.isFinite(player.x) &&
      Number.isFinite(player.z) &&
      Number.isFinite(player.r)
  );
  const remotePlayers = validPlayers.map((player) => ({
    id: String(player.id),
    nickname: player.name.slice(0, 12),
    roleId: player.look,
    x: player.x,
    z: player.z,
    facing: player.r
  }));
  const ownId = typeof MP.me === "string" || typeof MP.me === "number" ? String(MP.me) : ""; // 取得目前連線的本機 ID
  if (floatingScene) floatingScene.setRemotePlayers(remotePlayers, ownId); // 更新其他玩家角色並排除本機玩家
}

function connectToMultiplayer() { // 以目前玩家設定連接老師的共用伺服器
  if (typeof MP === "undefined") { updateMultiplayerStatus("無法載入老師提供的 mp.js。"); return; } // 防止 wrapper 未載入時呼叫連線
  const nameInput = document.getElementById("player-name");
  const name = nameInput ? nameInput.value.trim().slice(0, 12) : "玩家";
  MP.connect(SERVER_URL, { name: name || "玩家", look: currentLookId, room: "" }); // 帶入目前外觀編號連接共用伺服器
}

function updateMultiplayerStatus(message) { // 更新多人連線狀態文字
  const status = document.getElementById("multiplayer-status"); // 取得多人狀態顯示區
  if (status) status.textContent = message; // 以純文字顯示伺服器狀態或錯誤
}

function sendLocalPosition(nowSec = millis() * 0.001) { // 約每秒十次同步本機玩家位置
  if (!gameStarted || typeof MP === "undefined" || !MP.joined || !floatingScene) return; // 尚未開始或未加入共用房間時略過位置同步
  if (nowSec - lastPositionSyncTime < 0.1) return;
  lastPositionSyncTime = nowSec;
  const position = floatingScene.getPlayerPosition(); // 讀取本機玩家目前位置與面向
  if (position && Number.isFinite(position.x) && Number.isFinite(position.z)) {
    MP.move(position.x, position.z, Number.isFinite(position.facing) ? position.facing : 0);
  }
}

function sendProgress() { // 將答對題數與首次答對題數傳送至伺服器
  if (typeof MP !== "undefined" && MP.joined) MP.progress(correctAnswerCount, firstTryCorrectCount); // 由 MP wrapper 同步答對題數與首次答對題數
}

function updateLeaderboard(rankings) { // 以純文字更新伺服器排行榜
  const list = document.getElementById("leaderboard"); // 取得排行榜清單
  if (!list) return; // 網頁沒有排行榜容器時略過更新
  if (!Array.isArray(rankings)) { updateMultiplayerStatus("伺服器回傳的排行榜格式無法辨識。"); return; } // 明確處理錯誤的排行榜資料
  list.replaceChildren(); // 移除舊名次避免重複顯示
  rankings.forEach((entry, index) => { // 逐一顯示伺服器排序結果
    const item = document.createElement("li"); // 建立單一排名清單項目
    const name = entry && typeof entry.name === "string" ? entry.name : entry && typeof entry.nickname === "string" ? entry.nickname : `玩家 ${index + 1}`; // 取得排行榜玩家暱稱
    const progress = entry && Number.isFinite(entry.n) ? entry.n : entry && Number.isFinite(entry.correct) ? entry.correct : null; // 取得排行榜答對題數
    const firstTry = entry && Number.isFinite(entry.firstTry) ? entry.firstTry : entry && Number.isFinite(entry.firstCorrect) ? entry.firstCorrect : null; // 取得排行榜首次答對題數
    const completion = progress === null ? "進度未知" : progress >= 6 ? "已完成" : `答對 ${progress} / 6 題`; // 組合玩家集章進度
    const firstTryText = firstTry === null ? "" : `，首次答對 ${firstTry} 題`; // 有資料時顯示首次答對數
    item.textContent = `${index + 1}. ${name} — ${completion}${firstTryText}`; // 以純文字顯示名次與進度
    list.appendChild(item); // 將排名加入排行榜
  });
}

function appendChatMessage(message) { // 將伺服器聊天或集章通知安全加入聊天室
  const list = document.getElementById("multiplayer-chat-log"); // 取得多人聊天室訊息清單
  if (!list || !message || typeof message.text !== "string") return; // 忽略不完整的訊息資料
  const item = document.createElement("li"); // 建立聊天室單筆訊息項目
  const name = typeof message.name === "string" ? message.name.slice(0, 12) : "系統"; // 限制顯示名稱長度
  item.textContent = message.sys ? message.text : `${name}：${message.text}`; // 以純文字顯示聊天內容避免 HTML 注入
  list.appendChild(item); // 將新訊息加入清單
  while (list.children.length > 40) list.firstElementChild.remove(); // 限制聊天室保留訊息數量
  list.scrollTop = list.scrollHeight; // 自動捲動至最新訊息
}

function sendChatMessage(event) { // 透過 MP wrapper 傳送多人聊天室訊息
  event.preventDefault(); // 避免表單提交重新載入頁面
  const input = document.getElementById("multiplayer-chat-input"); // 取得聊天室輸入欄位
  if (!input) return;
  const text = input.value.trim(); // 移除訊息前後空白
  if (!text) return; // 不傳送空白訊息
  if (typeof MP === "undefined" || !MP.joined) { updateMultiplayerStatus("加入多人房間後才能聊天。"); return; } // 連線不可用時明確提示
  MP.chat(text.slice(0, 160)); // 透過老師的 MP wrapper 傳送聊天文字
  input.value = ""; // 清空已送出的訊息欄位
}

function drawOverlay(stampView) { // 繪製清楚易讀的場景與集章介面
  visibleStampLabels = []; // 清除上一影格的集章標籤點擊範圍
  visibleQuizButtons = []; // 清除上一影格的答案按鈕點擊範圍
  push(); // 暫存 p5.js 繪圖狀態
  resetMatrix(); // 使用畫布座標繪圖
  noStroke(); // 移除介面文字外框
  fill(12, 39, 67, 220); // 設定深藍色標題文字
  textFont("sans-serif"); // 使用系統無襯線字型
  textStyle(BOLD); // 設定標題為粗體
  textSize(26); // 放大場景標題以提升閱讀清晰度
  text("浮島桌球公園", 28, 42); // 顯示場景名稱
  textStyle(NORMAL); // 將文字樣式切回一般字重
  textSize(15); // 放大攝影機與移動操作提示
  fill(20, 57, 78, 210); // 設定提示文字顏色
  text("點擊島面移動玩家 ・ 拖曳旋轉視角 ・ 滾輪縮放", 29, 70); // 顯示玩家移動與攝影機操作方式

  const markers = stampView && Array.isArray(stampView.markers) ? stampView.markers : [];
  markers.forEach((marker) => { // 逐一繪製場景中的集章膠囊標籤
    if (!marker || !marker.visible) return; // 略過目前攝影機看不到的標籤
    push();
    rectMode(CENTER);
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(15);
    const labelText = `${marker.number} ${marker.name}`;
    const labelWidth = Math.max(128, textWidth(labelText) + 34);
    fill(255, 255, 255, 245);
    stroke(42, 105, 128, 210);
    strokeWeight(1);
    rect(marker.x, marker.y, labelWidth, 38, 19);
    noStroke();
    fill(19, 53, 72);
    text(labelText, marker.x, marker.y);
    visibleStampLabels.push({ id: marker.id, x: marker.x, y: marker.y, width: labelWidth, height: 38 });
    pop();
  });

  const progress = stampView && stampView.progress ? stampView.progress : { collected: 0, total: 6, complete: false, stamps: [] };
  const progressLabel = progress.complete
    ? `集章完成！${progress.collected} / ${progress.total}`
    : `集章進度 ${progress.collected} / ${progress.total}`;
  const progressWidth = progress.complete ? 286 : 258;
  fill(progress.complete ? color(31, 143, 92, 238) : color(9, 42, 61, 225));
  noStroke();
  rect(28, 84, progressWidth, 44, 22);
  fill(255);
  textStyle(BOLD);
  textSize(17);
  text(progressLabel, 44, 113);

  const stamps = Array.isArray(progress.stamps) ? progress.stamps : [];
  const selectedStamp = stamps.find((stamp) => stamp.id === selectedStampId);
  fill(9, 42, 61, 218);
  rect(28, 138, 350, 108, 12);
  fill(255);
  textAlign(LEFT, TOP);
  textStyle(BOLD);
  textSize(15);
  text(selectedStamp ? `${selectedStamp.number} ${selectedStamp.name}` : "選擇集章地點", 44, 150);
  textStyle(NORMAL);
  textSize(13);
  text(
    selectedStamp ? selectedStamp.description : "點擊白色標籤前往地點，走進橘色圓圈回答桌球小知識。",
    44,
    177,
    318,
    58
  );

  drawQuizPanel(progress); // 在畫面下方顯示答題卡或答對後的桌球解析
  pop();
}

function drawQuizPanel(progress) { // 繪製桌球單選題與答對後的知識解析
  if (!progress) return;
  const activeQuiz = progress.activeQuiz; // 取得目前等待作答的題目
  const lastAnswer = progress.lastAnswer; // 取得最近答對題目的解析
  if (!activeQuiz && !lastAnswer) return; // 沒有待答題或解析時不顯示底部卡片
  const isQuestion = Boolean(activeQuiz); // 判斷目前是否需要繪製單選題
  const panelWidth = Math.min(width - 28, 680); // 依畫面寬度限制底部答題卡尺寸
  const panelHeight = isQuestion ? 320 : progress.complete ? 208 : 180; // 依放大字級與題目或完成狀態設定卡片高度
  const panelX = (width - panelWidth) / 2; // 將底部答題卡水平置中
  const panelY = Math.max(12, height - panelHeight - 18); // 將答題卡固定在畫面下方並保留邊距

  push();
  rectMode(CORNER);
  noStroke();
  fill(isQuestion ? color(7, 37, 57, 242) : color(8, 63, 54, 242));
  rect(panelX, panelY, panelWidth, panelHeight, 16);
  textAlign(LEFT, TOP);
  textFont("sans-serif");
  fill(255);
  textStyle(BOLD);
  textSize(18);

  if (isQuestion) {
    text(`${activeQuiz.number} ${activeQuiz.name}｜桌球小知識`, panelX + 20, panelY + 14);
    fill(211, 235, 243);
    textStyle(NORMAL);
    textSize(13);
    text(activeQuiz.description, panelX + 20, panelY + 44, panelWidth - 40, 32);

    fill(255);
    textStyle(BOLD);
    textSize(16);
    text(activeQuiz.question, panelX + 20, panelY + 82, panelWidth - 40, 48);

    const choices = Array.isArray(activeQuiz.choices) ? activeQuiz.choices : [];
    const buttonGap = 10;
    const buttonWidth = choices.length > 0 ? (panelWidth - 40 - buttonGap * (choices.length - 1)) / choices.length : 100;
    const buttonHeight = 96;
    const buttonY = panelY + 138;

    choices.forEach((choice, index) => {
      const buttonX = panelX + 20 + index * (buttonWidth + buttonGap);
      const hovered =
        mouseX >= buttonX &&
        mouseX <= buttonX + buttonWidth &&
        mouseY >= buttonY &&
        mouseY <= buttonY + buttonHeight;
      fill(hovered ? color(117, 224, 232) : color(238, 249, 252));
      rect(buttonX, buttonY, buttonWidth, buttonHeight, 10);

      fill(13, 57, 76);
      textAlign(CENTER, TOP);
      textStyle(BOLD);
      textSize(15);
      text(String.fromCharCode(65 + index), buttonX + buttonWidth / 2, buttonY + 8);

      textStyle(NORMAL);
      textSize(14);
      text(choice, buttonX + 8, buttonY + 31, buttonWidth - 16, buttonHeight - 36);

      visibleQuizButtons.push({
        stampId: activeQuiz.id,
        choiceIndex: index,
        x: buttonX + buttonWidth / 2,
        y: buttonY + buttonHeight / 2,
        width: buttonWidth,
        height: buttonHeight
      });
    });

    fill(progress.quizFeedback ? color(255, 164, 145) : color(191, 224, 234));
    textAlign(LEFT, TOP);
    textStyle(BOLD);
    textSize(14);
    text(
      progress.quizFeedback || "選擇 A、B 或 C；答對後即可完成這個地點的集章。",
      panelX + 20,
      panelY + 248,
      panelWidth - 40,
      50
    );
  } else {
    text(`${lastAnswer.number} ${lastAnswer.name}｜答對了！`, panelX + 20, panelY + 14);
    fill(211, 235, 243);
    textStyle(NORMAL);
    textSize(13);
    text(lastAnswer.description, panelX + 20, panelY + 44, panelWidth - 40, 32);

    fill(255);
    textStyle(NORMAL);
    textSize(14);
    text(lastAnswer.explanation, panelX + 20, panelY + 82, panelWidth - 40, 62);

    if (progress.complete) {
      fill(255, 224, 132);
      textStyle(BOLD);
      textSize(16);
      text("集章完成！六道桌球小知識全部答對，皇冠已解鎖！", panelX + 20, panelY + 151, panelWidth - 40, 45);
    }
  }
  pop();
}

function windowResized() { // 視窗尺寸改變時同步調整畫布
  resizeCanvas(windowWidth, windowHeight); // 更新 p5.js 畫布大小
  if (floatingScene) floatingScene.resize(windowWidth, windowHeight); // 更新 Three.js 畫面比例
}