const { io } = require("socket.io-client");

const socket = io("http://localhost:3000");

const userId = "ali-passenger-123";
const userName = "Ali Yılmaz (Müşteri)";

socket.on("connect", () => {
    console.log("-----------------------------------------");
    console.log("🚀 YOLDAŞ MOBİL UYGULAMASI BAĞLANDI");
    console.log(`👤 Kullanıcı: ${userName}`);
    console.log("-----------------------------------------");

    // Odaya katıl
    socket.emit("join-room", userId);

    // İlk mesajı gönder
    console.log("📤 Mesaj gönderiliyor: Merhaba, bir konuda operatörden destek almak istiyorum.");
    socket.emit("send-support-message", {
        userId: userId,
        userName: userName,
        text: "Merhaba, bir konuda operatörden destek almak istiyorum. Aracım nerede kaldı?"
    });
});

socket.on("receive-support-message", (msg) => {
    console.log(`\n📥 [DESTEK EKİBİ]: ${msg.text}`);
    console.log("-----------------------------------------");
});

socket.on("disconnect", () => {
    console.log("❌ Bağlantı kesildi.");
});

// Scriptin açık kalması için
setInterval(() => { }, 1000);
