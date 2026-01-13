const { io } = require("socket.io-client");

const socket = io("http://localhost:3000");

const driverId = "driver-mehmet-123";
const driverName = "Mehmet Kaya (Sürücü)";
let lat = 41.0422; // Beşiktaş civarı başlangıç
let lng = 29.0084;

socket.on("connect", () => {
    console.log("-----------------------------------------");
    console.log("🏎️ YOLDAŞ SÜRÜCÜ UYGULAMASI AKTİF");
    console.log(`👤 Sürücü: ${driverName}`);
    console.log("-----------------------------------------");

    // Odaya katıl
    socket.emit("join-room", driverId);

    // Hareket simülasyonu başla
    setInterval(() => {
        // Rastgele küçük hareketler (trafiğe takılmış gibi yavaş ilerleme)
        lat += (Math.random() - 0.5) * 0.0005;
        lng += (Math.random() - 0.5) * 0.0005;

        socket.emit("update-location", {
            userId: driverId,
            role: "driver",
            lat: lat,
            lng: lng
        });

        console.log(`📍 Konum Güncellendi: ${lat.toFixed(5)}, ${lng.toFixed(5)}`);
    }, 3000);

    // İlk selamı ver (Chat'ten)
    socket.emit("send-support-message", {
        userId: driverId,
        userName: driverName,
        text: "Selamın aleyküm merkez! Meydandayım, trafik fena. Yolcuları görüyorum ama ilerleyemiyoruz. Bir kontrol edin isterseniz."
    });
});

socket.on("receive-support-message", (msg) => {
    console.log(`\n📥 [MERKEZ]: ${msg.text}`);
    console.log("-----------------------------------------");
});

socket.on("disconnect", () => {
    console.log("❌ Sürücü bağlantısı kesildi.");
});
