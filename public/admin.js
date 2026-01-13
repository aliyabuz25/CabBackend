$(function () {
  const socket = io();
  let usersTable, ridesTable, ridesChart;
  let map, markers = {};
  let currentChatUserId = null;
  let chatsData = {};

  // --- TEMEL BAŞLATMA ---
  function initMap() {
    map = L.map('live-map').setView([41.0082, 28.9784], 12);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(map);
  }

  // --- BİLDİRİM SİSTEMİ ---
  function requestNotificationPermission() {
    if ("Notification" in window) {
      Notification.requestPermission();
    }
  }

  function showBrowserNotification(title, body) {
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(title, {
        body: body,
        icon: '/favicon.ico' // Varsa ikon dosyası
      });
    }
  }

  function logEvent(msg, type = 'info') {
    const time = new Date().toLocaleTimeString();
    const icons = { info: 'fa-info-circle', success: 'fa-check-circle', warning: 'fa-triangle-exclamation', error: 'fa-circle-xmark' };
    const html = `<li class="list-group-item py-2 border-0 bg-transparent">
        <span class="text-${type} small"><i class="fas ${icons[type]} mr-1"></i> [${time}] ${msg}</span>
    </li>`;
    $('#event-log').prepend(html);
    if ($('#event-log li').length > 15) $('#event-log li:last').remove();
  }


  // --- ANALİTİK VE VERİ YÜKLEME ---
  function refreshData() {
    $.get('/admin/analytics', function (data) {
      $('#ana-revenue').text(`₺${parseFloat(data.stats.totalRevenue).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}`);
      $('#ana-rides').text(data.stats.completedRides);
      $('#live-driver-count').text(data.stats.activeDrivers);
      updateDashboardChart(data.hourlyData);
    });

    $.get('/admin/users', function (users) {
      renderUsersTable(users);
    });

    $.get('/admin/rides', function (rides) {
      renderRidesTable(rides);
    });

    $.get('/admin/realtime', function (data) {
      $('#live-ride-count').text(Object.keys(data.activeRides).length);
      // Reset markers for fresh states
      Object.values(markers).forEach(m => map.removeLayer(m));
      markers = {};
      Object.keys(data.liveLocations).forEach(uid => {
        updateMarker(uid, data.liveLocations[uid]);
      });
    });
  }

  function updateDashboardChart(hourlyData) {
    const ctx = document.getElementById('ridesChart').getContext('2d');
    if (ridesChart) ridesChart.destroy();
    ridesChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: Array.from({ length: 24 }, (_, i) => `${i}:00`),
        datasets: [{ label: 'Yolculuk Hacmi', data: hourlyData, borderColor: '#007bff', backgroundColor: 'rgba(0,123,255,0.05)', fill: true, tension: 0.4 }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
    });
  }

  function renderUsersTable(users) {
    if (usersTable) usersTable.destroy();
    const rows = users.filter(u => u.role === 'driver').map(u => {
      const docsHtml = (u.documents && u.documents.length > 0)
        ? u.documents.map(doc => `<a href="#" class="d-block text-primary small mb-1"><i class="fas fa-file-alt mr-1"></i> ${doc}</a>`).join('')
        : '<span class="text-muted small">Belge Yok</span>';

      return `
        <tr>
          <td><b>${u.firstName} ${u.lastName}</b></td>
          <td>${u.gsm}</td>
          <td><span class="badge badge-light border">${u.plate || '-'}</span></td>
          <td>${docsHtml}</td>
          <td><span class="status-badge ${u.approved ? 'bg-success text-white' : 'bg-warning text-dark'}">${u.approved ? 'Onaylı' : 'Beklemede'}</span></td>
          <td>${!u.approved ? `<button class="btn btn-sm btn-primary approve-btn" data-id="${u.id}">Onayla</button>` : `<button class="btn btn-sm btn-outline-danger btn-xs">Askıya Al</button>`}</td>
        </tr>
      `;
    }).join('');

    $('#users-table tbody').html(rows);
    usersTable = $('#users-table').DataTable({ responsive: true, autoWidth: false, language: { url: "//cdn.datatables.net/plug-ins/1.10.25/i18n/Turkish.json" } });
  }

  function renderRidesTable(rides) {
    if (ridesTable) ridesTable.destroy();
    const rows = rides.map(r => `
      <tr>
        <td><code class="small text-muted">${r.id.substring(0, 8)}</code></td>
        <td>${r.fromName || 'Konum'}</td>
        <td>${r.toName || 'Konum'}</td>
        <td class="font-weight-bold">₺${parseFloat(r.estimatedPrice || 0).toFixed(2)}</td>
        <td><span class="status-badge ${getRideBadge(r.status)}">${getTurkishStatus(r.status)}</span></td>
        <td class="small text-muted">${new Date(r.createdAt).toLocaleString('tr-TR')}</td>
      </tr>
    `).join('');
    $('#rides-table tbody').html(rows);
    ridesTable = $('#rides-table').DataTable({ responsive: true, autoWidth: false, order: [[5, 'desc']], language: { url: "//cdn.datatables.net/plug-ins/1.10.25/i18n/Turkish.json" } });
  }

  function getRideBadge(s) {
    return { pending: 'bg-warning text-dark', accepted: 'bg-info text-white', completed: 'bg-success text-white', cancelled: 'bg-danger text-white' }[s] || 'bg-secondary';
  }

  function getTurkishStatus(s) {
    return { pending: 'Bekliyor', accepted: 'Kabul Edildi', completed: 'Tamamlandı', cancelled: 'İptal Edildi' }[s] || s;
  }

  // --- DESTEK CHAT MANTIĞI ---
  function refreshChats() {
    $.get('/admin/support/chats', function (chats) {
      chatsData = chats;
      const list = $('#chat-user-list');
      list.empty();
      const sorted = Object.keys(chats).sort((a, b) => new Date(chats[b].lastMessageAt) - new Date(chats[a].lastMessageAt));

      if (sorted.length === 0) { list.append('<div class="p-4 text-center text-muted small">Mesaj yok.</div>'); return; }

      sorted.forEach(uid => {
        const c = chats[uid];
        const lastMsg = c.messages[c.messages.length - 1];
        list.append(`
          <div class="chat-item ${uid === currentChatUserId ? 'active' : ''}" data-id="${uid}">
             <div class="d-flex justify-content-between"><strong>${c.userName}</strong> <span class="small text-muted">${new Date(c.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span></div>
             <div class="small text-truncate text-muted">${lastMsg ? lastMsg.text : ''}</div>
          </div>
        `);
      });
    });
  }

  function renderChatHistory(uid) {
    const box = $('#chat-messages-box');
    box.empty();
    const chat = chatsData[uid];
    if (!chat) return;

    chat.messages.forEach(m => {
      box.append(`
        <div class="msg-bubble ${m.isAdmin ? 'msg-sent' : 'msg-received'}">
          <div class="msg-content shadow-sm">${m.text}</div>
          <div class="small text-muted mt-1" style="font-size: 0.65rem;">${new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
        </div>
      `);
    });
    box.scrollTop(box[0].scrollHeight);
  }

  $(document).on('click', '.chat-item', function () {
    const uid = $(this).data('id');
    currentChatUserId = uid;
    $('.chat-item').removeClass('active');
    $(this).addClass('active');
    $('#current-chat-title').text(chatsData[uid].userName + " ile Görüşme");
    $('#chat-input, #chat-send-btn').prop('disabled', false);
    renderChatHistory(uid);
  });

  $('#chat-form').on('submit', function (e) {
    e.preventDefault();
    const text = $('#chat-input').val().trim();
    if (!text || !currentChatUserId) return;
    socket.emit('admin-support-reply', { userId: currentChatUserId, text });
    $('#chat-input').val('');
  });

  // --- HARİTA MARKER GÜNCELLEME ---
  function updateMarker(uid, data) {
    if (!markers[uid]) {
      const color = data.role === 'driver' ? '#007bff' : '#f39c12';
      const icon = L.divIcon({ html: `<div style="background:${color}; width:16px; height:16px; border:3px solid #fff; border-radius:50%; box-shadow: 0 2px 5px rgba(0,0,0,0.2);"></div>`, className: 'c-icon', iconSize: [16, 16] });
      markers[uid] = L.marker([data.lat, data.lng], { icon }).addTo(map).bindPopup(data.role.toUpperCase());
    } else {
      markers[uid].setLatLng([data.lat, data.lng]);
    }
  }

  // --- SOCKET EVENTLERİ ---
  socket.on('location-broadcast', (data) => {
    updateMarker(data.userId, data);
  });

  socket.on('support-event', (data) => {
    refreshChats();
    if (data.userId === currentChatUserId) {
      setTimeout(() => renderChatHistory(data.userId), 100);
    }
    if (!data.message.isAdmin) {
      logEvent(`Destek: ${data.message.userName} yeni mesaj gönderdi.`, 'warning');
      showBrowserNotification("Yeni Destek Mesajı", `${data.message.userName}: ${data.message.text}`);
    }
  });

  socket.on('ride-created', (ride) => {
    logEvent('Yeni yolculuk talebi sisteme düştü.', 'success');
    showBrowserNotification("Yeni Yolculuk Talebi", `${ride.fromName || 'Bir konum'} -> ${ride.toName || 'Bir konum'}`);
    refreshData();
  });


  socket.on('ride-status-update', (ride) => {
    logEvent(`Durum Güncellemesi: Yolculuk ${ride.id.substring(0, 8)} -> ${getTurkishStatus(ride.status)}`, 'info');
    showBrowserNotification("Sürüş Durumu Güncellendi", `Yolculuk ${getTurkishStatus(ride.status)} moduna geçti.`);
    refreshData();
  });

  socket.on('user-registered', (user) => {
    logEvent(`Yeni Başvuru: ${user.firstName} ${user.lastName} sürücü olarak kayıt oldu.`, 'warning');
    showBrowserNotification("Yeni Sürücü Başvurusu", `${user.firstName} ${user.lastName} onay bekliyor.`);
    refreshData();
  });


  // --- ONAY İŞLEMİ ---
  $(document).on('click', '.approve-btn', function () {
    const id = $(this).data('id');
    $.ajax({ url: `/admin/users/${id}/approve`, method: 'PATCH', success: () => { logEvent('Sürücü onaylandı.', 'success'); refreshData(); } });
  });

  // --- SEKME GEÇİŞLERİ ---
  $('a[data-toggle="pill"]').on('shown.bs.tab', function (e) {
    const t = $(e.target).find('p').text().trim();
    $('#page-title').text(t);
    if (t === 'Canlı Operasyon') map.invalidateSize();
    if (t === 'Müşteri Destek') refreshChats();
    else refreshData();
  });

  // INITIAL LOAD
  requestNotificationPermission();
  initMap();
  refreshData();
  refreshChats();
});

