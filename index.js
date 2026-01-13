require('dotenv').config();
const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');
const { randomUUID } = require('crypto');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const morgan = require('morgan');

const Storage = require('./src/lib/Storage');
const MobilityManager = require('./src/lib/MobilityManager');
const SupportManager = require('./src/lib/SupportManager');

// Initialization
const app = express();
const server = http.createServer(app);

// Socket.io Production Config
const io = new Server(server, {
  cors: {
    origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : "*",
    methods: ["GET", "POST"]
  }
});

const userStorage = new Storage('users.json');
const rideStorage = new Storage('rides.json');
const mobility = new MobilityManager(userStorage, rideStorage, io);
const support = new SupportManager(io);

// Middleware Stack
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(compression());
app.use(cors());

// Secure Headers with CSP for CDNs
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", "https://cdnjs.cloudflare.com", "https://cdn.datatables.net", "https://unpkg.com", "https://cdn.socket.io", "https://cdn.jsdelivr.net"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdnjs.cloudflare.com", "https://cdn.datatables.net", "https://unpkg.com", "https://cdn.jsdelivr.net"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "https://cdnjs.cloudflare.com"],
      imgSrc: ["'self'", "data:", "https://*.tile.openstreetmap.org", "https://*.basemaps.cartocdn.com", "https://unpkg.com"],
      connectSrc: ["'self'", "ws:", "wss:", "http://localhost:3000"]
    }
  }
}));

app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

/**
 * AUTH ROUTES
 */
app.post('/auth', async (req, res, next) => {
  try {
    const { role, firstName, lastName, gsm, password } = req.body;

    if (!role || !firstName || !gsm) {
      return res.status(400).json({ error: 'Eksik bilgi gönderildi' });
    }

    const user = {
      id: randomUUID(),
      role: role.toLowerCase(),
      firstName, lastName, gsm, password,
      approved: role.toLowerCase() === 'passenger',
      createdAt: new Date().toISOString()
    };

    if (user.role === 'driver') {
      Object.assign(user, {
        plate: req.body.plate,
        registryNumber: req.body.registryNumber,
        documents: req.body.documents || []
      });
      io.emit('user-registered', user);
    }

    await userStorage.push(user);
    res.status(201).json({ message: 'Kullanıcı kaydı başarılı', userId: user.id });
  } catch (err) {
    next(err);
  }
});

/**
 * ADMIN API
 */
app.get('/admin/users', async (req, res, next) => {
  try {
    res.json(await userStorage.read());
  } catch (err) { next(err); }
});

app.patch('/admin/users/:userId/approve', async (req, res, next) => {
  try {
    const updated = await userStorage.update(
      u => u.id === req.params.userId,
      u => u.approved = true
    );
    res.json({ success: !!updated });
  } catch (err) { next(err); }
});

app.get('/admin/rides', async (req, res, next) => {
  try {
    res.json(await rideStorage.read());
  } catch (err) { next(err); }
});

app.get('/admin/analytics', async (req, res, next) => {
  try {
    res.json(await mobility.getAnalytics());
  } catch (err) { next(err); }
});

app.get('/admin/realtime', (req, res) => {
  res.json(mobility.getLiveState());
});

app.get('/admin/support/chats', (req, res) => {
  res.json(support.getChats());
});

/**
 * REAL-TIME (SOCKET.IO)
 */
io.on('connection', (socket) => {
  socket.on('join-room', (userId) => {
    socket.join(userId);
  });

  socket.on('update-location', (data) => {
    mobility.updateLocation(data.userId, data);
  });

  socket.on('request-ride', async (data) => {
    const ride = await mobility.requestRide(data.passengerId, data);
    socket.emit('ride-created', ride);
  });

  socket.on('accept-ride', async (data) => {
    const ride = await mobility.acceptRide(data.rideId, data.driverId);
    if (!ride) socket.emit('error', { message: 'İşlem başarısız' });
  });

  socket.on('send-support-message', (data) => {
    support.addMessage(data.userId, {
      senderId: data.userId,
      text: data.text,
      userName: data.userName,
      isAdmin: false
    });
  });

  socket.on('admin-support-reply', (data) => {
    support.addMessage(data.userId, {
      senderId: 'admin',
      text: data.text,
      userName: 'Sistem Yöneticisi',
      isAdmin: true
    });
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error("Critical System Error:", err.stack);
  res.status(500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'production' ? 'Sistemde bir hata oluştu' : err.message
  });
});

const PORT = process.env.PORT || 3000;
if (process.env.NODE_ENV !== 'production' || !process.env.VERCEL) {
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Production-Ready Yoldaş Engine running on port ${PORT}`);
  });
}

module.exports = app;
