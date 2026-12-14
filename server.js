const express = require("express"); // 載入 Express 網頁伺服器
const http = require("http"); // 載入 Node.js 內建 HTTP 伺服器以供 Socket.IO 共用
const { Server } = require("socket.io"); // 載入 Socket.IO 伺服器
const { timingSafeEqual } = require("crypto"); // 載入固定時間密碼比較函式
const path = require("path"); // 載入跨平台路徑處理工具
const app = express(); // 建立 Express 應用程式
const httpServer = http.createServer(app); // 建立共用 HTTP 伺服器
const port = Number(process.env.PORT || "3000"); // 讀取埠號並預設為 3000
if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error("PORT 必須是 0 至 65535 的整數"); // 拒絕無效的伺服器埠號設定
const teacherKey = process.env.TEACHER_KEY || ""; // 讀取老師重設密碼且未設定時停用重設
const allowedOrigins = (process.env.ALLOW_ORIGIN || "").split(",").map((value) => value.trim()).filter(Boolean).map((value) => { // 解析一個或多個允許的跨網域網址
  const parsed = new URL(value); // 解析網址以僅保留來源部分
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error("ALLOW_ORIGIN 僅接受 http 或 https 網址"); // 拒絕非網頁通訊協定
  return parsed.origin; // 回傳正規化後的網址來源
}); // 完成允許來源清單
const io = new Server(httpServer, { cors: { origin: allowedOrigins.length ? allowedOrigins : false } }); // 建立 Socket.IO 並僅開放明確設定的跨網域來源
const players = new Map(); // 以 Socket 連線識別碼保存線上玩家
let rankings = []; // 僅在記憶體保存本局排行榜
let finishSequence = 0; // 以伺服器順序打破同毫秒完成的平手
const MAX_QUESTIONS = 6; // 設定本局完成所需答對題數
const POSITION_LIMIT = 25; // 限制玩家位置在遊戲場景可用範圍內
const ROLE_ID_LIMIT = 99; // 限制角色編號為 0 至 99 的整數
const publicDirectory = path.join(__dirname, "public"); // 設定公開網站素材目錄
app.use(express.static(publicDirectory)); // 提供 public 資料夾內的網站與素材
app.get("/", (request, response) => response.sendFile(path.join(publicDirectory, "index.html"))); // 將網站首頁回應為 public/index.html
function isRecord(value) { // 判斷傳入資料是否為一般物件
  return value !== null && typeof value === "object" && !Array.isArray(value); // 排除 null、陣列與非物件資料
} // 結束一般物件檢查函式
function isFiniteInRange(value, minimum, maximum) { // 檢查數字是否有限且介於指定範圍
  return typeof value === "number" && Number.isFinite(value) && value >= minimum && value <= maximum; // 拒絕非數字、無限值與超界數值
} // 結束數值範圍檢查函式
function isCount(value) { // 檢查答題數是否為有效整數
  return Number.isInteger(value) && value >= 0 && value <= MAX_QUESTIONS; // 限制題數在 0 至六題
} // 結束答題數檢查函式
function reportError(socket, message, acknowledge) { // 統一回報玩家輸入錯誤
  socket.emit("server:error", { message }); // 透過伺服器錯誤事件通知連線端
  if (typeof acknowledge === "function") acknowledge({ ok: false, error: message }); // 有使用確認回呼時一併回傳失敗狀態
} // 結束錯誤回報函式
function publicPlayer(player) { // 建立不暴露伺服器內部資料的玩家資訊
  return { id: player.id, nickname: player.nickname, roleId: player.roleId, x: player.x, z: player.z, facing: player.facing }; // 僅輸出玩家身分與位置欄位
} // 結束玩家公開資料函式
function broadcastPlayers() { // 廣播所有目前連線玩家的位置
  io.emit("players", Array.from(players.values(), publicPlayer)); // 每次廣播僅傳送必要的位置與角色資訊
} // 結束位置廣播函式
function broadcastRankings() { // 廣播目前排行榜
  io.emit("rank", rankings.map((entry, index) => ({ rank: index + 1, nickname: entry.nickname, roleId: entry.roleId, correct: entry.correct, firstCorrect: entry.firstCorrect, elapsedMs: entry.elapsedMs }))); // 輸出名次、答題數與伺服器計算用時
} // 結束排行榜廣播函式
function sameSecret(received, expected) { // 使用固定時間比較老師密碼
  if (typeof received !== "string" || received.length > 256 || !expected || expected.length > 256) return false; // 未設定密碼、密碼過長或收到非字串時拒絕重設
  const receivedBytes = Buffer.from(received); // 將收到的密碼轉為位元組
  const expectedBytes = Buffer.from(expected); // 將伺服器密碼轉為位元組
  return receivedBytes.length === expectedBytes.length && timingSafeEqual(receivedBytes, expectedBytes); // 長度相同時以固定時間函式比較密碼
} // 結束密碼比較函式
io.on("connection", (socket) => { // 處理新的玩家或老師連線
  socket.emit("players", Array.from(players.values(), publicPlayer)); // 連線後立即提供目前玩家位置
  socket.emit("rank", rankings.map((entry, index) => ({ rank: index + 1, nickname: entry.nickname, roleId: entry.roleId, correct: entry.correct, firstCorrect: entry.firstCorrect, elapsedMs: entry.elapsedMs }))); // 連線後立即提供目前排行榜
  socket.on("join", (payload, acknowledge) => { // 接收玩家加入遊戲事件
    if (!isRecord(payload) || typeof payload.nickname !== "string" || !Number.isInteger(payload.roleId) || payload.roleId < 0 || payload.roleId > ROLE_ID_LIMIT) return reportError(socket, "加入資料格式或角色編號不正確。", acknowledge); // 驗證加入資料與角色編號範圍
    const nickname = payload.nickname.trim(); // 移除暱稱前後空白
    if (!nickname || Array.from(nickname).length > 12 || /[\u0000-\u001f\u007f]/u.test(nickname)) return reportError(socket, "暱稱需為 1 至 12 個字且不可包含控制字元。", acknowledge); // 驗證暱稱長度與內容
    const existing = players.get(socket.id); // 查找此連線是否已加入本局
    if (existing) { // 已加入時僅更新玩家顯示資料而不重設計時
      if (existing.finishedAt !== null) return reportError(socket, "完成本局後不可再更改玩家資料。", acknowledge); // 完成本局後鎖定排行榜中的玩家資料
      existing.nickname = nickname; // 更新線上玩家暱稱
      existing.roleId = payload.roleId; // 更新線上玩家角色編號
      broadcastPlayers(); // 將最新玩家顯示資料同步給所有人
      if (typeof acknowledge === "function") acknowledge({ ok: true, id: socket.id }); // 回覆玩家資料更新成功
      return; // 避免重設本局伺服器計時與答題進度
    } // 結束既有玩家資料更新
    const now = Date.now(); // 以伺服器時間記錄本局開始時間
    players.set(socket.id, { id: socket.id, nickname, roleId: payload.roleId, x: 0, z: 0, facing: 0, correct: 0, firstCorrect: 0, startedAt: now, finishedAt: null, finishOrder: null }); // 建立此連線玩家的本局狀態
    broadcastPlayers(); // 將新玩家或更新後的玩家狀態廣播給所有人
    if (typeof acknowledge === "function") acknowledge({ ok: true, id: socket.id }); // 回覆加入成功與伺服器指派識別碼
  }); // 結束加入事件處理
  socket.on("move", (payload) => { // 接收玩家移動事件
    const player = players.get(socket.id); // 查找已加入遊戲的玩家
    if (!player) return reportError(socket, "請先加入遊戲再移動。"); // 拒絕尚未加入的連線移動
    if (!isRecord(payload) || !isFiniteInRange(payload.x, -POSITION_LIMIT, POSITION_LIMIT) || !isFiniteInRange(payload.z, -POSITION_LIMIT, POSITION_LIMIT) || !isFiniteInRange(payload.facing, -Math.PI, Math.PI)) return reportError(socket, "位置需介於 -25 至 25，面向角度需介於 -π 至 π。"); // 檢查座標與面向角度範圍
    player.x = payload.x; // 更新玩家水平座標
    player.z = payload.z; // 更新玩家深度座標
    player.facing = payload.facing; // 更新玩家面向角度
  }); // 結束移動事件處理
  socket.on("progress", (payload) => { // 接收玩家答題進度事件
    const player = players.get(socket.id); // 查找已加入遊戲的玩家
    if (!player) return reportError(socket, "請先加入遊戲再更新答題進度。"); // 拒絕尚未加入的連線更新進度
    if (!isRecord(payload) || !isCount(payload.correct) || !isCount(payload.firstCorrect) || payload.firstCorrect > payload.correct) return reportError(socket, "答對題數與首次答對題數必須是 0 至 6 的整數，且首次答對不得高於答對題數。"); // 驗證答題數值及其相依關係
    if (player.finishedAt !== null || payload.correct < player.correct || payload.firstCorrect < player.firstCorrect) return reportError(socket, "完成本局後不可再更新，答題進度也不可倒退。"); // 防止完成後改分或倒退進度
    player.correct = payload.correct; // 保存伺服器收到的答對題數
    player.firstCorrect = payload.firstCorrect; // 保存伺服器收到的首次答對題數
    if (player.correct === MAX_QUESTIONS) { // 檢查玩家是否答對全部六題
      player.finishedAt = Date.now(); // 以伺服器時鐘記錄完成時間
      player.finishOrder = ++finishSequence; // 以伺服器接收事件順序記錄完成名次
      player.elapsedMs = Math.max(0, player.finishedAt - player.startedAt); // 計算從伺服器開始計時至完成的用時
      rankings.push({ nickname: player.nickname, roleId: player.roleId, correct: player.correct, firstCorrect: player.firstCorrect, elapsedMs: player.elapsedMs, finishedAt: player.finishedAt, finishOrder: player.finishOrder }); // 將完成紀錄加入記憶體排行榜
      rankings.sort((left, right) => left.finishedAt - right.finishedAt || left.finishOrder - right.finishOrder); // 依伺服器完成時間及接收順序排列
      broadcastRankings(); // 排行榜變動後立即廣播排名
    } // 結束六題完成判斷
  }); // 結束進度事件處理
  socket.on("reset", (payload, acknowledge) => { // 接收老師開新局事件
    if (!isRecord(payload) || !sameSecret(payload.password, teacherKey)) return reportError(socket, "老師密碼錯誤或伺服器尚未設定 TEACHER_KEY。", acknowledge); // 驗證老師重設密碼
    const now = Date.now(); // 取得伺服器開新局時間
    rankings = []; // 清空本局排行榜
    finishSequence = 0; // 重設本局完成順序
    for (const player of players.values()) { // 逐一重設目前連線玩家的本局狀態
      player.correct = 0; // 將答對題數歸零
      player.firstCorrect = 0; // 將首次答對題數歸零
      player.startedAt = now; // 從伺服器時間重新開始計時
      player.finishedAt = null; // 清除完成時間
      player.finishOrder = null; // 清除本局完成順序
      delete player.elapsedMs; // 移除上一局用時
    } // 結束線上玩家重設
    broadcastRankings(); // 廣播清空後的排行榜，通知所有玩家新局開始
    broadcastPlayers(); // 廣播玩家狀態以同步新局畫面
    io.emit("round:reset"); // 通知所有遊戲網頁重設本機題目與集章狀態
    if (typeof acknowledge === "function") acknowledge({ ok: true }); // 回覆老師重設成功
  }); // 結束重設事件處理
  socket.on("disconnect", () => { // 處理玩家離線事件
    if (players.delete(socket.id)) broadcastPlayers(); // 移除離線玩家並立即同步剩餘玩家位置
  }); // 結束離線事件處理
}); // 結束連線事件處理
const broadcastTimer = setInterval(broadcastPlayers, 100); // 每 0.1 秒廣播所有線上玩家的位置
httpServer.on("error", (error) => { // 處理 HTTP 伺服器啟動或執行錯誤
  console.error("伺服器錯誤：", error); // 將伺服器錯誤明確輸出至終端機
  clearInterval(broadcastTimer); // 發生伺服器錯誤時停止廣播計時器
  process.exitCode = 1; // 設定失敗結束碼以利監控系統辨識
}); // 結束 HTTP 錯誤處理
httpServer.listen(port, () => console.log(`多人遊戲伺服器已啟動：http://localhost:${port}`)); // 使用設定埠號啟動伺服器並顯示網址