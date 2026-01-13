# YOLDAŞ MOBILITY PLATFORM - CORE INTEGRATION SPEC v2.5

This technical specification details the interaction protocols between the Yoldaş Mobility Core (Backend) and various client implementations (Mobile/Web). 

## 1. System Architecture
The platform operates on a hybrid communication model:
- **Transactional Operations:** Stateless REST API (Express.js)
- **Live Intelligence:** Stateful Real-time Bi-directional Stream (Socket.io)
- **Persistence Layer:** Structured JSON-based Local Storage Engine

---

## 2. Stateless Interface (REST API)

### 2.1 Identity & Access Management
Standard endpoint for user registration. Identity isolation is handled via `role` property.

- **Post Target:** `/auth`
- **Method:** `POST`
- **Headers:** `Content-Type: application/json`

**Driver Payload:**
```json
{
  "role": "driver",
  "firstName": "String",
  "lastName": "String",
  "gsm": "String (E.164)",
  "password": "String",
  "plate": "String",
  "registryNumber": "String",
  "documents": ["filename.ext"]
}
```
*Note: Drivers are initialized with `approved: false`. Access to mobility streams is restricted until manual fleet verification.*

**Passenger Payload:**
```json
{
  "role": "passenger",
  "firstName": "String",
  "lastName": "String",
  "gsm": "String (E.164)",
  "password": "String"
}
```

### 2.2 Operational Discovery
Administrative endpoints for state retrieval.

| Endpoint | Method | Response | Description |
| :------- | :----- | :------- | :---------- |
| `/admin/users` | GET | `Array<User>` | Full fleet and passenger registry |
| `/admin/rides` | GET | `Array<Ride>` | Historical ride ledger |
| `/admin/analytics` | GET | `Object` | Financial KPIs and hourly load charts |
| `/admin/support/chats`| GET | `Object` | Persistent support tickets and message logs |

---

## 3. Stateful Interface (Socket.io Protocol)

Clients must establish a persistent connection with the `io` instance. Every connection must immediately call `join-room`.

### 3.1 Initial Handshake
```javascript
socket.emit('join-room', userId); // Synchronize socket ID with persistent UserId
```

### 3.2 Mobility Engine Events

#### Location Telemetry (Client -> Server)
Emitted at 3-5 second intervals for accurate trip tracking.
```javascript
socket.emit('update-location', {
  userId: "UUID",
  role: "driver" | "passenger",
  lat: Float,
  lng: Float
});
```

#### Ride Request (Passenger -> Server)
Initializes the matching sequence.
```javascript
socket.emit('request-ride', {
  passengerId: "UUID",
  fromName: "String",
  toName: "String",
  fromCoords: { lat: Float, lng: Float }
});
```

#### Ride Acceptance (Driver -> Server)
Locks the ride state and initiates driver-passenger synchronization.
```javascript
socket.emit('accept-ride', {
  rideId: "UUID",
  driverId: "UUID"
});
```

### 3.3 CRM & Support Stream

#### Message Dispatch (Client -> Server)
```javascript
socket.emit('send-support-message', {
  userId: "UUID",
  userName: "String",
  text: "String"
});
```

#### Message Reception (Admin -> Client)
Client-side listener for operator replies.
```javascript
socket.on('receive-support-message', (payload) => {
  // payload: { senderId: 'admin', text: String, timestamp: ISO8601 }
});
```

---

## 4. State Enumerations

### Ride Statuses (`Ride.status`)
- `pending`: Awaiting driver acceptance.
- `accepted`: Driver assigned and en route to pickup.
- `completed`: Ride finished, payload secured in historical ledger.
- `cancelled`: Terminated by either party or system timeout.

### User Roles (`User.role`)
- `driver`: Access to fleet operations.
- `passenger`: Access to ride discovery.

---

## 5. Implementation Guardrails
- **Socket Latency:** Ensure heartbeats are maintained. In case of `disconnect`, perform re-handshake with `join-room`.
- **Concurrency:** The `MobilityManager` handles race conditions during `accept-ride`. Frontend should handle `error` events for cases where a ride is already taken.
- **Data Types:** All financial values are handled as strings to avoid floating-point precision issues during UI rendering.

---
*Generated for the Yoldaş Engineering Team - v2.5.0-Stable*
