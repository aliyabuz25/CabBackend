# CabBackend: Mobilite Altyapısı ve Operasyonel Çekirdek (Core)

Bu depo (repository), **CabBackend** mobilite platformunun temel iş mantığını, gerçek zamanlı telemetri motorunu ve idari yönetim arayüzünü içermektedir. Sistem; filo operasyonlarını, gerçek zamanlı yolcu-sürücü eşleştirmelerini ve entegre müşteri destek döngülerini yönetmek üzere tasarlanmış kritik bir altyapıdır.

> **KURUMSAL İÇ BİLGİLENDİRME:** Bu proje özel bir mühendislik çalışmasıdır. Erişim ve kullanım yetkisi yalnızca yetkilendirilmiş ekip üyelerine aittir.

---

## 🛠 Teknoloji Yığını ve Mimari

- **Çalışma Ortamı:** Node.js (Long-term Support)
- **Framework:** Express.js (Özel middleware katmanlı mimari)
- **Gerçek Zamanlı Motor:** Socket.io (Çift yönlü durum bilgili veri akışı)
- **Güvenlik:** Helmet.js (CSP, XSS, Frameguard), CORS (Domain bazlı izolasyon)
- **Operasyon Paneli:** AdminLTE 3 entegrasyonu (DataTables ve Leaflet.js destekli)
- **UI Mimarisi:** Kurumsal "Light" temalı yönetim arayüzü

---

## 🚀 Temel Özellikler

### 1. Yüksek Performanslı Telemetri
Sürücü ve yolcu koordinatlarının **Socket.io** üzerinden durum takibi. Canlı haritalar için milisaniye seviyesinde gecikme ile veri yayını (`location-broadcast`).

### 2. Filo ve Mevzuat Yönetimi
Çoklu doküman doğrulama (Plaka, Sicil, Lisanslar) içeren entegre sürücü kayıt süreçleri. Filo onayları için merkezi bir idari doğrulama defteri.

### 3. Entegre CRM ve Destek Akışı
Operatörlerin sürücüler ve yolcularla doğrudan iletişim kurmasını sağlayan, gerçek zamanlı ve kalıcı bir destek kanalı.

### 4. İş Zekası (BI) ve Analitik
Yolculuk verilerinin otomatik olarak işlendiği analiz motoru:
- Saatlik hizmet yük dağılımı (Chart.js entegrasyonu)
- Otomatik ciro hesaplama motoru
- Filo sağlığı KPI'ları (Aktif/Çevrimiçi durum takibi)

---

## 📡 Entegrasyon Spesifikasyonları

REST API uç noktaları ve Socket.io protokol detayları için dahili teknik dokümantasyona göz atınız:
👉 **[API_DOCUMENTATION.md](./API_DOCUMENTATION.md)**

### Hızlı Başlangıç (Yerel Geliştirme)

1. **Ortam Yapılandırması:**
   Örnek yapılandırma dosyasını kopyalayın ve yerel değişkenlerinizi ayarlayın:
   ```bash
   cp .env.example .env
   ```

2. **Kurulum:**
   ```bash
   npm install
   ```

3. **Çalıştırma:**
   ```bash
   npm start
   ```

---

## 🔒 Güvenlik ve Uyumluluk

Sistem, üretim ortamı standartlarında aşağıdaki güvenlik önlemlerini uygulamaktadır:
- **Sıkı İçerik Güvenlik Politikası (CSP):** Prevents unauthorized code execution and XSS vectors.
- **Global Hata Yönetimi:** Sistem seviyesindeki hataları sanitize ederek üretim ortamında yığın izi (stack trace) sızıntılarını önler.
- **İzolasyon:** Sırlar ve operasyonel konfigürasyonlar `.env` dosyaları üzerinden yönetilir (sürüm kontrolüne dahil edilmez).

---
*Dahili Mühendislik Ekibi Tarafından Geliştirilmiş ve Bakımı Yapılmaktadır*
