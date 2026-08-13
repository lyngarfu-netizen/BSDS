let latestData = null;

// Pendaftaran Service Worker untuk PWA
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/service-worker.js')
        .then(() => console.log('Service Worker Berjaya Didaftar!'))
        .catch((err) => console.log('Gagal daftar Service Worker:', err));
}

function toggleCamera() { 
    alert("Meralih ke mod Paparan Kamera..."); 
}

function switchTab(element) {
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    element.classList.add('active');
}

// Sambung ke MQTT Broker melalui WebSockets
const mqttClient = mqtt.connect('wss://broker.emqx.io:8084/mqtt');

mqttClient.on('connect', () => {
    console.log("Berjaya sambung ke Cloud MQTT Broker!");
    document.getElementById('cloud-status').innerText = "Live Sync";
    document.getElementById('cloud-status').style.color = "#4ade80";
    
    mqttClient.subscribe('lori/bsds/data', (err) => {
        if (!err) console.log("Berjaya langgan topik: lori/bsds/data");
    });
});

mqttClient.on('error', (err) => {
    console.error("Ralat MQTT:", err);
    document.getElementById('cloud-status').innerText = "Error";
    document.getElementById('cloud-status').style.color = "#ef4444";
});

// Terima data secara 'Live' dari Wokwi
mqttClient.on('message', (topic, message) => {
    try {
        latestData = JSON.parse(message.toString());
        processSensorData(latestData);
    } catch (e) {
        console.error("Ralat parsing data JSON:", e);
    }
});

// Fungsi untuk proses dan papar data ke UI
function processSensorData(data) {
    updateDataUI("text-f", "HADAPAN (F)", data.F);
    updateDataUI("text-rf", "KANAN DEPAN (RF)", data.RF);
    updateDataUI("text-rb", "KANAN BELAKANG (RB)", data.RB);
    updateDataUI("text-lf", "KIRI DEPAN (LF)", data.LF);
    updateDataUI("text-lb", "KIRI BELAKANG (LB)", data.LB);
    updateDataUI("text-b", "BELAKANG (B)", data.B);

    updateZoneBadge("badge-f", data.F);
    updateZoneBadge("badge-rf", data.RF);
    updateZoneBadge("badge-rb", data.RB);
    updateZoneBadge("badge-lf", data.LF);
    updateZoneBadge("badge-lb", data.LB);
    updateZoneBadge("badge-b", data.B);

    let warningBox = document.getElementById('warning-box-text');
    let isDanger = (data.F < 150 || data.B < 150 || data.LF < 150 || data.LB < 150 || data.RF < 150 || data.RB < 150);
    
    warningBox.innerText = isDanger ? "⚠️ AMARAN: OBJEK DIKESAN DALAM ZON BAHAYA!" : "✅ STATUS: SEMUA ZON AMAN DAN SELAMAT.";
    warningBox.style.background = isDanger ? "rgba(239, 68, 68, 0.15)" : "rgba(34, 197, 94, 0.15)";
    warningBox.style.borderColor = isDanger ? "#ef4444" : "#22c55e";
    warningBox.style.color = isDanger ? "#f87171" : "#4ade80";
}

function updateDataUI(id, label, dist) {
    let el = document.getElementById(id);
    if (!el) return;
    el.className = (dist < 150) ? "data-item danger" : "data-item safe";
    el.innerText = `${label}: ${dist < 150 ? "DANGER!" : "SAFE"} (${dist} cm)`;
}

function updateZoneBadge(id, dist) {
    let el = document.getElementById(id);
    if (!el) return;
    (dist < 150) ? el.classList.add('danger') : el.classList.remove('danger');
}

// Fungsi untuk Butang Refresh Manual
function manualRefresh() {
    if (latestData) {
        processSensorData(latestData);
        alert("Data berjaya dikemaskini secara manual!");
    } else {
        alert("Belum ada data diterima daripada Wokwi. Sila pastikan simulasi Wokwi sedang 'Play'.");
    }
}