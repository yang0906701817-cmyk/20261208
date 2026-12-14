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
function setup() { // 初始化 p5.js 畫布與 Three.js 場景
  createCanvas(windowWidth, windowHeight); // 建立覆蓋全視窗的 p5.js 畫布
  pixelDensity(1); // 降低高解析度螢幕的繪圖負擔
  floatingScene = createFloatingScene(windowWidth, windowHeight); // 建立桌球漂浮島場景
  setupPlayerControls(); // 綁定玩家外觀設定面板
  initializeMultiplayer(); // 使用老師提供的 MP wrapper 連接全班共用伺服器
  document.getElementById("multiplayer-chat-form").addEventListener("submit", sendChatMessage); // 綁定多人聊天室送出事件
  const multiplayerPanel = document.getElementById("multiplayer-panel"); // 取得多人面板
  const multiplayerOverlay = document.getElementById("multiplayer-overlay"); // 取得遮住遊戲文字的遮罩
  multiplayerPanel.addEventListener("toggle", () => { // 依面板開合狀態切換對話框效果
    document.body.classList.toggle("multiplayer-dialog-open", multiplayerPanel.open); // 展開排行榜時置中顯示面板
    multiplayerOverlay.hidden = !multiplayerPanel.open; // 只在排行榜展開時顯示不透明遮罩
  }); // 結束多人面板開合事件
  document.getElementById("start-game").addEventListener("click", startGame); // 綁定開始探索按鈕
  window.addEventListener("wheel", handleSceneZoom, { passive: false }); // 接收滾輪縮放操作
  window.addEventListener("mousedown", startCameraDrag); // 接收滑鼠左鍵按下事件
  window.addEventListener("mousemove", rotateCameraWithMouse); // 接收滑鼠拖曳旋轉事件
  window.addEventListener("mouseup", stopCameraDrag); // 接收滑鼠按鍵放開事件
  window.addEventListener("blur", stopCameraDrag); // 視窗失焦時停止攝影機拖曳
} // 結束初始化程序
function draw() { // 每一影格更新並繪製場景介面
  clear(); // 清除透明 p5.js 覆蓋畫布
  floatingScene.update(millis() * 0.001, viewSize); // 更新波浪、路人與攝影機
  sendLocalPosition(); // 每 0.1 秒同步本機玩家位置
  floatingScene.render(); // 繪製 Three.js 3D 場景
  if (gameStarted) { // 僅在玩家開始後顯示遊戲操作介面
    const stampView = { markers: floatingScene.getStampOverlayData(), progress: floatingScene.getStampProgress() }; // 取得集章標籤座標與收集進度
    drawOverlay(stampView); // 顯示場景提示與集章介面
  } // 結束遊戲開始狀態檢查
} // 結束每影格繪製程序
function startGame() { // 關閉遊戲說明並啟用場景操作
  gameStarted = true; // 解鎖玩家角色移動與攝影機控制
  document.getElementById("game-intro").hidden = true; // 隱藏開場說明與開始按鈕
  document.getElementById("player-status").textContent = "遊戲開始！點擊地點標籤前往集章，或點擊島面移動玩家。"; // 顯示開始後的操作提示
} // 結束遊戲開始程序
function handleSceneZoom(event) { // 使用滾輪調整場景檢視距離
  if (!gameStarted) return; // 遊戲開始前不接受攝影機縮放
  if (event.target.closest && event.target.closest("#player-panel")) return; // 保留面板內部的捲動操作
  event.preventDefault(); // 避免頁面跟著滾動
  viewSize = constrain(viewSize + event.deltaY * 0.025, 20, 62); // 將 viewSize 限制在合適範圍
} // 結束滾輪縮放處理
function startCameraDrag(event) { // 開始以滑鼠左鍵拖曳攝影機
  if (!gameStarted || event.button !== 0 || (event.target.closest && event.target.closest("#player-panel"))) return; // 遊戲開始後才允許左鍵拖曳並忽略設定面板
  cameraDragging = true; // 啟用攝影機拖曳狀態
  cameraHasMoved = false; // 重設本次操作的拖曳狀態
  dragStartX = event.clientX; // 記錄左鍵操作起始水平位置
  dragStartY = event.clientY; // 記錄左鍵操作起始垂直位置
  previousPointerX = event.clientX; // 記錄拖曳起始水平位置
  previousPointerY = event.clientY; // 記錄拖曳起始垂直位置
} // 結束攝影機拖曳起始程序
function rotateCameraWithMouse(event) { // 依照左鍵拖曳位移旋轉攝影機
  if (!gameStarted || !cameraDragging || !floatingScene) return; // 僅在遊戲開始後有效拖曳時更新攝影機
  if (!cameraHasMoved && Math.hypot(event.clientX - dragStartX, event.clientY - dragStartY) < 5) return; // 避免點擊地面被誤判為拖曳
  cameraHasMoved = true; // 標記本次左鍵操作為攝影機拖曳
  const deltaX = event.clientX - previousPointerX; // 計算滑鼠水平移動距離
  const deltaY = event.clientY - previousPointerY; // 計算滑鼠垂直移動距離
  floatingScene.rotateCamera(deltaX, deltaY); // 更新環繞角度與俯視角度
  previousPointerX = event.clientX; // 更新上一次滑鼠水平位置
  previousPointerY = event.clientY; // 更新上一次滑鼠垂直位置
} // 結束滑鼠拖曳旋轉程序
function stopCameraDrag(event) { // 停止攝影機拖曳或執行玩家移動
  if (gameStarted && cameraDragging && !cameraHasMoved && event && event.type === "mouseup" && !(event.target.closest && event.target.closest("#player-panel"))) { // 判斷開始遊戲後的操作是否為場景單擊
    const status = document.getElementById("player-status"); // 取得玩家操作狀態文字
    const quizButton = visibleQuizButtons.find((button) => Math.abs(event.clientX - button.x) <= button.width / 2 && Math.abs(event.clientY - button.y) <= button.height / 2); // 檢查是否點擊桌球知識答案按鈕
    if (quizButton) { // 處理單選題答案點擊
      const firstAttempt = !attemptedStampIds.has(quizButton.stampId); // 記錄這是否為此題第一次作答
      const result = floatingScene.submitStampAnswer(quizButton.stampId, quizButton.choiceIndex); // 將玩家選項交由 Three.js 集章狀態判斷
      status.textContent = result.feedback; // 顯示答錯重試或答對蓋章結果
      if (result.accepted) attemptedStampIds.add(quizButton.stampId); // 僅將有效答案互動記錄為已作答
      if (result.correct) { // 答對時更新本局伺服器進度
        correctAnswerCount += 1; // 累加本局答對題數
        if (firstAttempt) firstTryCorrectCount += 1; // 第一次就答對時累加首次答對題數
        sendProgress(); // 將答題進度傳送給伺服器並取得伺服器計時
        if (typeof MP !== "undefined" && MP.joined) MP.send("stamp-complete", { stampId: quizButton.stampId, name: document.getElementById("player-name").value.trim() }); // 透過自訂多人訊息通知其他玩家集章完成
      } // 結束答對題數同步
    } else { // 處理集章標籤與一般場景點擊
      const stampLabel = visibleStampLabels.find((label) => Math.abs(event.clientX - label.x) <= label.width / 2 && Math.abs(event.clientY - label.y) <= label.height / 2); // 檢查是否點擊集章膠囊標籤
      if (stampLabel) { // 處理點擊集章標籤的操作
        selectedStampId = stampLabel.id; // 選取集章地點並顯示地點說明
        const stamp = floatingScene.getStampProgress().stamps.find((item) => item.id === stampLabel.id); // 取得該地點目前集章狀態
        const moved = stamp && !stamp.stamped && floatingScene.movePlayerToStamp(stampLabel.id); // 未完成時讓玩家沿橋梁前往集章圓圈
        status.textContent = stamp && stamp.stamped ? "這個地點已完成集章，可查看下方桌球小知識解析。" : moved ? "玩家正前往集章地點，抵達橘色圓圈後請回答單選題。" : "目前無法規劃前往此集章地點的路徑。"; // 回報集章目的地或已完成狀態
      } else { // 處理一般場景點擊
        selectedStampId = null; // 清除已選取的集章地點說明
        const moved = floatingScene.movePlayerToClient(event.clientX, event.clientY); // 將玩家移動到滑鼠點擊位置
        status.textContent = moved ? "玩家已收到目的地，正在前往。" : "請點擊島嶼草地或橋面，玩家才能移動。"; // 回報玩家點擊移動結果
      } // 結束標籤與場景點擊分流
    } // 結束場景點擊分流
  } // 結束場景單擊處理
  cameraDragging = false; // 清除攝影機拖曳狀態
  cameraHasMoved = false; // 清除攝影機拖曳辨識狀態
} // 結束攝影機拖曳停止程序
function setupPlayerControls() { // 綁定玩家暱稱與外觀控制項
  const form = document.getElementById("player-form"); // 取得玩家設定表單
  form.addEventListener("submit", applyPlayerSettings); // 接收玩家外觀套用事件
  floatingScene.setPlayerName(document.getElementById("player-name").value); // 初始化玩家頭頂暱稱
} // 結束玩家控制項初始化
function applyPlayerSettings(event) { // 套用玩家暱稱與外觀設定
  event.preventDefault(); // 避免表單重新載入頁面
  const nameInput = document.getElementById("player-name"); // 取得玩家暱稱輸入欄位
  const nickname = nameInput.value.trim(); // 移除暱稱前後空白
  const status = document.getElementById("player-status"); // 取得玩家操作狀態文字
  if (!nickname) { // 檢查玩家暱稱是否有效
    status.textContent = "請先輸入玩家暱稱。"; // 提示需要填寫暱稱
    nameInput.focus(); // 將鍵盤焦點移回暱稱欄位
    return; // 停止套用不完整設定
  } // 結束玩家暱稱檢查
  const shirtColor = document.getElementById("player-shirt-color").value; // 讀取玩家上衣顏色
  const hairStyle = document.getElementById("player-hair-style").value; // 讀取玩家髮型設定
  const bottomStyle = document.getElementById("player-bottom-style").value; // 讀取玩家下身服裝設定
  const config = { // 組合玩家人物外觀設定
    shirtColor: shirtColor, // 設定玩家上衣顏色
    pantsColor: bottomStyle === "khaki" ? "#b58a4d" : bottomStyle === "pleatedSkirt" ? "#ed4e8d" : bottomStyle === "sportsShorts" ? "#e34f4f" : "#315b8e", // 依服裝款式設定卡其、短裙、短褲或牛仔藍顏色
    hairColor: document.getElementById("player-hair-color").value, // 設定玩家頭髮顏色
    hairStyle: hairStyle, // 設定玩家髮型樣式
    hatStyle: "sunVisor", // 固定讓玩家配戴運動遮陽帽
    hatColor: "#24b8e4", // 設定主角運動遮陽帽的明亮青藍色
    bottomStyle: bottomStyle, // 設定玩家運動或日常下身服裝
    hoodie: document.getElementById("player-hoodie").checked, // 設定玩家是否穿著連帽運動外套
    backpack: document.getElementById("player-backpack").checked, // 設定玩家是否背背包
    backpackColor: "#16833a", // 設定玩家背包顏色
    paddle: document.getElementById("player-paddle").checked, // 設定玩家是否手持桌球拍
    pet: document.getElementById("player-pet").checked ? { color: "#b87943", collarColor: "#29a9de" } : null // 設定玩家是否攜帶寵物
  }; // 結束玩家外觀設定組合
  floatingScene.setPlayerConfig(config); // 更新玩家模型外觀
  floatingScene.setPlayerName(nickname); // 更新玩家頭頂暱稱
  connectToMultiplayer(); // 透過老師的 MP wrapper 更新暱稱與目前外觀
  status.textContent = "設定已套用；點擊島嶼草地或橋面移動玩家。"; // 顯示設定完成提示
} // 結束玩家外觀設定套用程序
function initializeMultiplayer() { // 以老師提供的 MP wrapper 初始化多人連線
  if (typeof MP === "undefined") { updateMultiplayerStatus("無法載入老師提供的 mp.js。"); return; } // 明確顯示多人 wrapper 載入失敗
  MP.on("status", (state, message) => { // 接收 MP wrapper 的連線狀態
    updateMultiplayerStatus(typeof message === "string" && message ? message : `多人連線狀態：${state}`); // 顯示伺服器提供的連線說明
    if (state === "connecting" || state === "offline" || state === "error") { // 等待身分確認或連線中斷時清除舊名單
      multiplayerIdentityReady = false; // 等待下一次 welcome 確認本機玩家 ID
      floatingScene.setRemotePlayers([], typeof MP.me === "string" || typeof MP.me === "number" ? String(MP.me) : ""); // 清除可能殘留的遠端玩家角色
    } // 結束多人身分狀態重設
    if (state === "online" && correctAnswerCount > 0) sendProgress(); // 重新連線後補送本機目前進度
  }); // 結束連線狀態監聽
  MP.on("welcome", (info) => { // 接收加入共用伺服器成功訊息
    if (info && (typeof info.id === "string" || typeof info.id === "number")) localMultiplayerIds.add(String(info.id)); // 記錄 welcome 提供的本機玩家 ID
    if (typeof MP.me === "string" || typeof MP.me === "number") localMultiplayerIds.add(String(MP.me)); // 同時記錄 wrapper 中的本機玩家 ID
    multiplayerIdentityReady = true; // 確認伺服器已提供本機玩家身分
    updateMultiplayerStatus(`已加入全班共用房間：${info && typeof info.room === "string" ? info.room : "預設房間"}`); // 顯示伺服器分配的共用房間
    const players = MP.players instanceof Map ? Array.from(MP.players.values()) : []; // 取得 welcome 前可能已收到的玩家名單
    renderRemotePlayers(players); // 以已知本機 ID 重新篩選玩家，避免把自己顯示成遠端角色
  }); // 結束加入成功監聽
  MP.on("players", (players) => { // 接收 MP wrapper 正規化後的玩家清單
    renderRemotePlayers(players); // 僅將其他玩家同步到 Three.js 場景
  }); // 結束玩家清單監聽
  MP.on("chat", appendChatMessage); // 接收並顯示全班聊天室訊息
  MP.on("rank", updateLeaderboard); // 接收全班共用伺服器排行榜
  MP.onMessage("stamp-complete", (data) => { // 接收其他玩家完成集章的自訂多人訊息
    if (!data || !Number.isInteger(data.stampId) || data.stampId < 0 || data.stampId > 5 || typeof data.name !== "string") return; // 忽略格式錯誤的集章通知
    appendChatMessage({ name: "系統", text: `${data.name.slice(0, 12)} 完成第 ${data.stampId + 1} 題集章`, sys: true }); // 在聊天室顯示其他玩家的集章進度
  }); // 結束自訂集章訊息監聽
  connectToMultiplayer(); // 使用目前暱稱與預設外觀加入老師的共用伺服器
} // 結束多人連線初始化程序
function renderRemotePlayers(players) { // 驗證玩家快照並排除本分頁的連線
  if (!Array.isArray(players)) { updateMultiplayerStatus("伺服器回傳的玩家清單格式錯誤。"); return; } // 明確處理錯誤的玩家資料
  if (!multiplayerIdentityReady) { floatingScene.setRemotePlayers([], ""); return; } // 本機身分尚未確認前不顯示玩家，避免把自己誤認為遠端角色
  const ownIds = new Set(localMultiplayerIds); // 複製本分頁已知的本機連線 ID
  if (typeof MP.me === "string" || typeof MP.me === "number") ownIds.add(String(MP.me)); // 收錄 wrapper 目前提供的本機 ID
  const validPlayers = players.filter((player) => player && player.me !== true && (typeof player.id === "string" || typeof player.id === "number") && !ownIds.has(String(player.id)) && typeof player.name === "string" && Number.isInteger(player.look) && player.look >= 0 && player.look <= 7 && Number.isFinite(player.x) && Number.isFinite(player.z) && Number.isFinite(player.r)); // 驗證資料並以 me 標記及 ID 排除本機玩家
  const remotePlayers = validPlayers.map((player) => ({ id: String(player.id), nickname: player.name.slice(0, 12), roleId: player.look, x: player.x, z: player.z, facing: player.r })); // 轉換成遊戲場景需要的角色資料
  const ownId = typeof MP.me === "string" || typeof MP.me === "number" ? String(MP.me) : ""; // 取得目前連線的本機 ID
  floatingScene.setRemotePlayers(remotePlayers, ownId); // 更新其他玩家角色並排除本機玩家
} // 結束玩家快照驗證與同步
function connectToMultiplayer() { // 以目前玩家設定連接老師的共用伺服器
  if (typeof MP === "undefined") { updateMultiplayerStatus("無法載入老師提供的 mp.js。"); return; } // 防止 wrapper 未載入時呼叫連線
  const name = document.getElementById("player-name").value.trim().slice(0, 12); // 取得符合伺服器限制的玩家暱稱
  MP.connect(SERVER_URL, { name: name || "玩家", look: 0, room: "" }); // 使用預設造型編號連接老師伺服器並自動分配共用房間
} // 結束共用伺服器連線
function updateMultiplayerStatus(message) { // 更新多人連線狀態文字
  const status = document.getElementById("multiplayer-status"); // 取得多人狀態顯示區
  if (status) status.textContent = message; // 以純文字顯示伺服器狀態或錯誤
} // 結束多人連線狀態更新程序
function sendLocalPosition() { // 以每秒十次頻率同步本機玩家位置
  if (!gameStarted || typeof MP === "undefined" || !MP.joined) return; // 尚未開始或未加入共用房間時略過位置同步
  const position = floatingScene.getPlayerPosition(); // 讀取本機玩家目前位置與面向
  MP.move(position.x, position.z, position.facing); // 由 MP wrapper 節流並同步本機玩家位置
} // 結束本機位置同步程序
function sendProgress() { // 將答對題數與首次答對題數傳送至伺服器
  if (typeof MP !== "undefined" && MP.joined) MP.progress(correctAnswerCount, firstTryCorrectCount); // 由 MP wrapper 同步答對題數與首次答對題數
} // 結束答題進度同步程序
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
  }); // 結束排行榜項目更新
} // 結束排行榜更新程序
function appendChatMessage(message) { // 將伺服器聊天或集章通知安全加入聊天室
  const list = document.getElementById("multiplayer-chat-log"); // 取得多人聊天室訊息清單
  if (!list || !message || typeof message.text !== "string") return; // 忽略不完整的訊息資料
  const item = document.createElement("li"); // 建立聊天室單筆訊息項目
  const name = typeof message.name === "string" ? message.name.slice(0, 12) : "系統"; // 限制顯示名稱長度
  item.textContent = message.sys ? message.text : `${name}：${message.text}`; // 以純文字顯示聊天內容避免 HTML 注入
  list.appendChild(item); // 將新訊息加入清單
  while (list.children.length > 40) list.firstElementChild.remove(); // 限制聊天室保留訊息數量
  list.scrollTop = list.scrollHeight; // 自動捲動至最新訊息
} // 結束聊天室訊息顯示
function sendChatMessage(event) { // 透過 MP wrapper 傳送多人聊天室訊息
  event.preventDefault(); // 避免表單提交重新載入頁面
  const input = document.getElementById("multiplayer-chat-input"); // 取得聊天室輸入欄位
  const text = input.value.trim(); // 移除訊息前後空白
  if (!text) return; // 不傳送空白訊息
  if (typeof MP === "undefined" || !MP.joined) { updateMultiplayerStatus("加入多人房間後才能聊天。"); return; } // 連線不可用時明確提示
  MP.chat(text.slice(0, 160)); // 透過老師的 MP wrapper 傳送聊天文字
  input.value = ""; // 清空已送出的訊息欄位
} // 結束聊天室訊息傳送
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
  text("點擊島面移動玩家　・　拖曳旋轉視角　・　滾輪縮放", 29, 70); // 顯示玩家移動與攝影機操作方式
  stampView.markers.forEach((marker) => { // 逐一繪製場景中的集章膠囊標籤
    if (!marker.visible) return; // 略過目前攝影機看不到的標籤
    push(); // 暫存集章標籤繪圖狀態
    rectMode(CENTER); // 以標籤中心定位圓角膠囊
    textAlign(CENTER, CENTER); // 將標籤文字置中
    textStyle(BOLD); // 強調集章編號與地點名稱
    textSize(15); // 放大集章標籤文字
    const labelText = `${marker.number} ${marker.name}`; // 組合集章編號與地點名稱
    const labelWidth = Math.max(128, textWidth(labelText) + 34); // 依放大後的文字長度計算白色膠囊寬度
    fill(255, 255, 255, 245); // 設定白色膠囊標籤背景
    stroke(42, 105, 128, 210); // 設定柔和的藍綠色標籤外框
    strokeWeight(1); // 設定標籤外框線寬
    rect(marker.x, marker.y, labelWidth, 38, 19); // 繪製加高的白色圓角膠囊標籤
    noStroke(); // 移除標籤文字外框
    fill(19, 53, 72); // 設定標籤深藍文字顏色
    text(labelText, marker.x, marker.y); // 顯示集章編號與地點名稱
    visibleStampLabels.push({ id: marker.id, x: marker.x, y: marker.y, width: labelWidth, height: 38 }); // 儲存放大標籤位置供滑鼠點擊偵測
    pop(); // 還原集章標籤繪圖狀態
  }); // 結束集章標籤繪製
  const progressLabel = stampView.progress.complete ? `集章完成！${stampView.progress.collected} / ${stampView.progress.total}` : `集章進度 ${stampView.progress.collected} / ${stampView.progress.total}`; // 組合集章進度或完成訊息
  const progressWidth = stampView.progress.complete ? 286 : 258; // 依完成狀態設定放大後的進度膠囊寬度
  fill(stampView.progress.complete ? color(31, 143, 92, 238) : color(9, 42, 61, 225)); // 設定進度膠囊背景顏色
  noStroke(); // 移除進度膠囊外框
  rect(28, 84, progressWidth, 44, 22); // 繪製加高的左上角集章進度膠囊
  fill(255); // 設定集章進度文字為白色
  textStyle(BOLD); // 強調集章進度文字
  textSize(17); // 放大集章進度文字
  text(progressLabel, 44, 113); // 顯示目前集章數量或全部完成訊息
  const selectedStamp = stampView.progress.stamps.find((stamp) => stamp.id === selectedStampId); // 取得目前選取地點的說明資料
  fill(9, 42, 61, 218); // 設定地點說明卡片背景顏色
  rect(28, 138, 350, 108, 12); // 繪製加寬加高的集章地點說明卡片
  fill(255); // 設定地點說明文字為白色
  textAlign(LEFT, TOP); // 將地點說明文字靠左排列
  textStyle(BOLD); // 強調地點名稱或操作提示
  textSize(15); // 放大地點標題文字
  text(selectedStamp ? `${selectedStamp.number} ${selectedStamp.name}` : "選擇集章地點", 44, 150); // 顯示目前選取的地點名稱
  textStyle(NORMAL); // 將地點描述切回一般字重
  textSize(13); // 放大地點描述文字
  text(selectedStamp ? selectedStamp.description : "點擊白色標籤前往地點，走進橘色圓圈回答桌球小知識。", 44, 177, 318, 58); // 顯示所選地點說明或答題集章方式
  drawQuizPanel(stampView.progress); // 在畫面下方顯示答題卡或答對後的桌球解析
  pop(); // 還原 p5.js 繪圖狀態
} // 結束介面繪製程序
function drawQuizPanel(progress) { // 繪製桌球單選題與答對後的知識解析
  const activeQuiz = progress.activeQuiz; // 取得目前等待作答的題目
  const lastAnswer = progress.lastAnswer; // 取得最近答對題目的解析
  if (!activeQuiz && !lastAnswer) return; // 沒有待答題或解析時不顯示底部卡片
  const isQuestion = Boolean(activeQuiz); // 判斷目前是否需要繪製單選題
  const panelWidth = Math.min(width - 28, 680); // 依畫面寬度限制底部答題卡尺寸
  const panelHeight = isQuestion ? 320 : progress.complete ? 208 : 180; // 依放大字級與題目或完成狀態設定卡片高度
  const panelX = (width - panelWidth) / 2; // 將底部答題卡水平置中
  const panelY = Math.max(12, height - panelHeight - 18); // 將答題卡固定在畫面下方並保留邊距
  push(); // 暫存答題卡繪圖樣式
  rectMode(CORNER); // 使用左上角座標繪製答題卡
  noStroke(); // 移除卡片與按鈕預設外框
  fill(isQuestion ? color(7, 37, 57, 242) : color(8, 63, 54, 242)); // 依答題或答對狀態設定深色背景
  rect(panelX, panelY, panelWidth, panelHeight, 16); // 繪製下方圓角答題卡
  textAlign(LEFT, TOP); // 將卡片標題與說明靠左排列
  textFont("sans-serif"); // 使用系統無襯線字型繪製卡片內容
  fill(255); // 設定卡片標題為白色
  textStyle(BOLD); // 強調卡片標題
  textSize(18); // 放大答題卡與解析卡標題
  if (isQuestion) { // 繪製尚未作答的桌球知識單選題
    text(`${activeQuiz.number} ${activeQuiz.name}｜桌球小知識`, panelX + 20, panelY + 14); // 顯示題目所屬地點
    fill(211, 235, 243); // 設定地點描述為柔和淺藍色
    textStyle(NORMAL); // 將地點描述切回一般字重
    textSize(13); // 放大地點描述文字
    text(activeQuiz.description, panelX + 20, panelY + 44, panelWidth - 40, 32); // 顯示目前集章地點說明
    fill(255); // 設定問題文字為白色
    textStyle(BOLD); // 強調桌球知識問題
    textSize(16); // 放大桌球知識問題文字
    text(activeQuiz.question, panelX + 20, panelY + 82, panelWidth - 40, 48); // 顯示地點專屬單選題
    const buttonGap = 10; // 設定三個答案按鈕之間的間距
    const buttonWidth = (panelWidth - 40 - buttonGap * 2) / 3; // 依卡片寬度平均分配答案按鈕
    const buttonHeight = 96; // 加高答案按鈕以容納較大的換行文字
    const buttonY = panelY + 138; // 將答案按鈕排在放大的問題下方
    activeQuiz.choices.forEach((choice, index) => { // 逐一繪製 A、B、C 三個答案按鈕
      const buttonX = panelX + 20 + index * (buttonWidth + buttonGap); // 計算目前答案按鈕水平位置
      const hovered = mouseX >= buttonX && mouseX <= buttonX + buttonWidth && mouseY >= buttonY && mouseY <= buttonY + buttonHeight; // 判斷滑鼠是否停留在答案按鈕上
      fill(hovered ? color(117, 224, 232) : color(238, 249, 252)); // 以懸停狀態調整答案按鈕底色
      rect(buttonX, buttonY, buttonWidth, buttonHeight, 10); // 繪製單一答案圓角按鈕
      fill(13, 57, 76); // 設定答案文字為深藍色
      textAlign(CENTER, TOP); // 將選項代號與內容置中排列
      textStyle(BOLD); // 強調 A、B、C 選項代號
      textSize(15); // 放大 A、B、C 選項代號
      text(String.fromCharCode(65 + index), buttonX + buttonWidth / 2, buttonY + 8); // 顯示答案選項代號
      textStyle(NORMAL); // 將選項內容切回一般字重
      textSize(14); // 進一步放大答案選項文字並保留多行換行空間
      text(choice, buttonX + 8, buttonY + 31, buttonWidth - 16, buttonHeight - 36); // 顯示答案文字並允許多行換行
      visibleQuizButtons.push({ stampId: activeQuiz.id, choiceIndex: index, x: buttonX + buttonWidth / 2, y: buttonY + buttonHeight / 2, width: buttonWidth, height: buttonHeight }); // 儲存答案按鈕範圍供滑鼠點擊判斷
    }); // 結束答案按鈕繪製
    fill(progress.quizFeedback ? color(255, 164, 145) : color(191, 224, 234)); // 依答題結果設定底部提示顏色
    textAlign(LEFT, TOP); // 將答題提示靠左排列
    textStyle(BOLD); // 強調答錯重試提示
    textSize(14); // 放大答題重試提示文字
    text(progress.quizFeedback || "選擇 A、B 或 C；答對後即可完成這個地點的集章。", panelX + 20, panelY + 248, panelWidth - 40, 50); // 顯示答錯重試或作答說明
  } else { // 繪製答對後的地點說明與簡短解析
    text(`${lastAnswer.number} ${lastAnswer.name}｜答對了！`, panelX + 20, panelY + 14); // 顯示已答對的地點名稱
    fill(211, 235, 243); // 設定地點說明為柔和淺藍色
    textStyle(NORMAL); // 將地點描述切回一般字重
    textSize(13); // 放大地點描述文字
    text(lastAnswer.description, panelX + 20, panelY + 44, panelWidth - 40, 32); // 顯示已完成地點的說明
    fill(255); // 設定桌球規則解析為白色
    textStyle(NORMAL); // 以一般字重呈現白話解析
    textSize(14); // 放大桌球規則解析文字
    text(lastAnswer.explanation, panelX + 20, panelY + 82, panelWidth - 40, 62); // 顯示答對題目的簡短解析
    if (progress.complete) { // 顯示全部集章完成的通關訊息
      fill(255, 224, 132); // 使用明亮金黃色強調通關訊息
      textStyle(BOLD); // 強調全部集章完成
      textSize(16); // 放大全部集章完成訊息
      text("集章完成！六道桌球小知識全部答對，皇冠已解鎖！", panelX + 20, panelY + 151, panelWidth - 40, 45); // 顯示全部答對後的完成訊息
    } // 結束完成訊息繪製
  } // 結束答題卡與解析卡分流
  pop(); // 還原答題卡繪圖狀態
} // 結束桌球單選題與解析卡繪製程序
function windowResized() { // 視窗尺寸改變時同步調整畫布
  resizeCanvas(windowWidth, windowHeight); // 更新 p5.js 畫布大小
  if (floatingScene) floatingScene.resize(windowWidth, windowHeight); // 更新 Three.js 畫面比例
} // 結束視窗尺寸處理
