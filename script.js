// ========================================
// 変数
// ========================================
let smoothDirection = 0;
let smoothAngle = 0;

// ========================================
// 要素の取得
// ========================================
const camera = document.querySelector("#cameraArea");
const video = document.querySelector("#video");
const canvas = document.querySelector("#canvas");
const context = canvas.getContext("2d");
const lamp = document.querySelector("#lamp");
const lampInfo = document.querySelector("#lampInfo");
const directionInfo = document.querySelector("#directionInfo");
const angleInfo = document.querySelector("#angleInfo");
const timeInfo = document.querySelector("#timeInfo");
const locationInfo = document.querySelector("#locationInfo");
const captureButton = document.querySelector("#captureButton");
const sensorButton = document.querySelector("#sensorButton");
const previewArea = document.querySelector("#previewArea");
const previewImage = document.querySelector("#previewImage");
const saveButton = document.querySelector("#saveButton");
const saveMessage = document.querySelector("#saveMessage");
const backButton = document.querySelector("#backButton");

// ========================================
// 10進法(度)を 60進法(度分) に変換する関数
// ========================================
function convertToDM(lat, lon) {
    function toDM(val, isLat) {
        const dir = isLat ? (val >= 0 ? "N" : "S") : (val >= 0 ? "E" : "W");
        const absVal = Math.abs(val);
        const degrees = Math.floor(absVal);
        const minutes = Math.floor((absVal - degrees) * 60); // 整数のみ（切り捨て）
        return `${dir}${degrees}°${minutes}'`;
    }
    return `${toDM(lat, true)} ${toDM(lon, false)}`;
}

// ========================================
// GPS取得（60進法に修正）
// ========================================
function updateLocation() {
    if (!navigator.geolocation) {
        locationInfo.textContent = "位置情報：取得不可";
        return;
    }
    navigator.geolocation.getCurrentPosition(
        function (position) {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;
            // 60進法（度分）に変換して表示
            locationInfo.textContent = "位置：" + convertToDM(lat, lon);
        },
        function () {
            locationInfo.textContent = "位置：取得失敗";
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
}

// ========================================
// 方角・仰角取得（滑らか化・安定重視版）
// ========================================
function handleOrientation(event) {
    if (event.alpha === null && event.beta === null && event.gamma === null) return;

    // 1. 【仰角】
    let g = event.gamma;
    if (g === null) g = 0;
    
    let currentAngle = 0;
    if (g < 0) {
        currentAngle = -(g + 90);
    } else {
        currentAngle = (180 - g) - 90;
    }

    // 2. 【方角】
    let currentDirection = 0;
    if (event.webkitCompassHeading) {
        // iPhone
        currentDirection = (event.webkitCompassHeading + 90) % 360;
    } else if (event.alpha !== null) {
        // Android
        currentDirection = (360 - event.alpha + 90) % 360;
    }

    // --- 平滑化（フィルター強化） ---
    // 0.95 と 0.05 にすることで、急激な変化を抑えて数値をヌルッと安定させます
    smoothAngle = smoothAngle * 0.8 + currentAngle * 0.2;
    smoothDirection = smoothDirection * 0.95 + currentDirection * 0.05;

    angleInfo.textContent = "仰角：" + Math.round(smoothAngle) + "°";
    directionInfo.textContent = "方角：" + Math.round(smoothDirection) + "°";
}

// センサーイベント登録
if ('ondeviceorientationabsolute' in window) {
    window.addEventListener("deviceorientationabsolute", handleOrientation, true);
}
window.addEventListener("deviceorientation", handleOrientation, true);

// ========================================
// 日時表示
// ========================================
function updateTime() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    timeInfo.textContent = `日時：${y}/${m}/${d} ${hh}:${mm}`;
}

// ========================================
// 写真への情報描き込み（iPhoneはみ出し対策版）
// ========================================
function drawInfo() {
    // 文字サイズを「24px」から「16px」に小さく変更
    context.font = "bold 16px sans-serif"; 
    
    const row1 = `${lampInfo.textContent} ${directionInfo.textContent} ${angleInfo.textContent}`;
    const row2 = `${locationInfo.textContent} ${timeInfo.textContent}`;

    // 背景黒枠のサイズ計算
    const w1 = context.measureText(row1).width;
    const w2 = context.measureText(row2).width;
    const maxW = Math.max(w1, w2);

    // 黒枠の高さや位置も文字サイズ（16px）に合わせて微調整
    context.fillStyle = "rgba(0, 0, 0, 0.6)";
    context.fillRect(10, 10, maxW + 20, 50); // 高さを70から50に小さく

    context.fillStyle = "white";
    context.fillText(row1, 20, 30); // 1段目のy位置を38から30に調整
    context.fillText(row2, 20, 50); // 2段目のy位置を68から50に調整
}

// ========================================
// 撮影機能
// ========================================
function capturePhoto() {
    lampInfo.textContent = "灯器番号：" + lamp.value;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    // カメラ画像をCanvasへ描画
    context.drawImage(video, 0, 0);

    // 十字線を描画（画像の中心）
    context.lineWidth = 2;
    context.strokeStyle = "red";
    context.beginPath();
    context.moveTo(canvas.width / 2, 0);
    context.lineTo(canvas.width / 2, canvas.height);
    context.stroke();

    context.beginPath();
    context.moveTo(0, canvas.height / 2);
    context.lineTo(canvas.width, canvas.height / 2);
    context.stroke();

    // 情報を焼き込む
    drawInfo();
    showPreview();
}

// ========================================
// 画面切り替え & カメラスタート
// ========================================
function startCamera() {
    navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" }
    })
    .then(stream => { video.srcObject = stream; })
    .catch(err => { alert("カメラを起動できませんでした。"); });
}

function showPreview() {
    previewImage.src = canvas.toDataURL("image/jpeg");
    camera.style.display = "none";
    previewArea.style.display = "block";
}

// ========================================
// 画像保存（iPhone/Android両対応・長押し＆共有対応）
// ========================================
saveButton.addEventListener("click", async () => {
    const imageDataUrl = previewImage.src;
    
    // Web Share API（スマホの「共有」メニュー）が使える場合（iPhoneの標準Safariなど）
    if (navigator.share && navigator.canShare) {
        try {
            // 画像データをBlob形式に変換
            const response = await fetch(imageDataUrl);
            const blob = await response.blob();
            const file = new File([blob], `ObstaclePhoto_${Date.now()}.jpg`, { type: "image/jpeg" });

            if (navigator.canShare({ files: [file] })) {
                await navigator.share({
                    files: [file],
                    title: '障害物撮影写真',
                });
                saveMessage.textContent = "共有画面を開きました";
                setTimeout(() => { saveMessage.textContent = ""; }, 1500);
                return;
            }
        } catch (err) {
            console.log("共有キャンセルまたはエラー", err);
        }
    }

    // 上記が使えない場合のフォールバック（通常のダウンロード処理）
    const link = document.createElement("a");
    link.href = imageDataUrl;
    const now = new Date();
    const timeStr = now.toISOString().replace(/[:.-]/g, "").slice(0, 15);
    link.download = `ObstaclePhoto_${timeStr}.jpg`;
    link.click();
    saveMessage.textContent = "保存しました（画像を長押しして保存もできます）";
    setTimeout(() => { saveMessage.textContent = ""; }, 2000);
});

backButton.addEventListener("click", () => {
    previewArea.style.display = "none";
    camera.style.display = "block";
});

// ========================================
// iPhone用 センサー許可ボタン表示処理
// ========================================
function requestSensorPermission() {
    if (
        typeof DeviceOrientationEvent !== "undefined" &&
        typeof DeviceOrientationEvent.requestPermission === "function"
    ) {
        sensorButton.style.display = "block";
        sensorButton.addEventListener("click", function () {
            DeviceOrientationEvent.requestPermission()
                .then(function (permission) {
                    if (permission === "granted") {
                        sensorButton.style.display = "none";
                    }
                })
                .catch(console.error);
        });
    }
}

// 起動実行
startCamera();
updateTime();
updateLocation();
setInterval(updateTime, 60000);
captureButton.addEventListener("click", capturePhoto);
// iPhone用：起動時にセンサー許可チェックを動かす
requestSensorPermission();

// Service Workerの登録（オフライン対応用）
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js')
        .then(() => console.log('オフライン準備完了！'))
        .catch((err) => console.log('SWエラー:', err));
}

// ========================================
// 灯器番号のリアルタイム更新処理（追加分）
// ========================================
// 1. 入力欄の文字が変わった瞬間に右上の表示を書き換える
lamp.addEventListener("input", () => {
    lampInfo.textContent = "灯器番号：" + lamp.value;
});

// 2. アプリ起動時に、現在入力欄に入っている初期値を右上にセットする
lampInfo.textContent = "灯器番号：" + lamp.value;
