# CabBackend: Mobility Infrastructure & Operations Core

This repository contains the core business logic, real-time telemetry engine, and administrative interface for the **CabBackend** mobility platform. This system is designed as a mission-critical infrastructure to manage fleet operations, real-time rider-driver matching, and integrated customer support loops.

> **INTERNAL TEAM NOTICE:** This repository is part of a private engineering effort. Access is restricted to authorized team members for maintenance and integration purposes.

---

## 🛠 Tech Stack & Architecture

- **Runtime:** Node.js (Long-term Support)
- **Framework:** Express.js with custom middleware architecture
- **Real-time Engine:** Socket.io (Bi-directional stateful streams)
- **Security:** Helmet.js (CSP, XSS, Frameguard), CORS (Cross-Origin isolation)
- **Operations Dashboard:** AdminLTE 3 integration with high-performance DataTables and Leaflet.js
- **UI Architecture:** Corporate Light-themed management interface

---

## 🚀 Key Features

### 1. High-Performance Telemetry
Stateful tracking of driver and passenger coordinates via **Socket.io**. Features a sub-second latency broadcast system for live maps (`location-broadcast`).

### 2. Fleet & Compliance Management
Integrated driver onboarding flow with multi-document verification (Registry, Plates, Licenses). Features a central administrative verification ledger for fleet approval.

### 3. Integrated CRM & Support Stream
A real-time, persistent support channel allowing operators to communicate directly with drivers and riders in a unified stream.

### 4. Business Intelligence (BI)
Automated aggregation of ride metadata including:
- Hourly service load distribution (Chart.js integration)
- Revenue tracking engine
- Fleet health KPIs (Active/Online status)

---

## 📡 Integration Specs

For a detailed breakdown of the REST API endpoints and Socket.io protocol specifications, please refer to the internal documentation:
👉 **[API_DOCUMENTATION.md](./API_DOCUMENTATION.md)**

### Quick Start (Local Development)

1. **Environment Config:**
   Copy the example environment file and set your local variables:
   ```bash
   cp .env.example .env
   ```

2. **Installation:**
   ```bash
   npm install
   ```

3. **Execution:**
   ```bash
   npm start
   ```

---

## 🔒 Security & Compliance

The system implements the following production-grade security measures:
- **Strict Content Security Policy (CSP):** Prevents unauthorized code execution and XSS vectors.
- **Global Error Handling:** Sanitize system-level errors to prevent stack trace leaks in production environments.
- **Environment Isolation:** Secrets and operational configs are managed via `.env` files (excluded from version control).

---
*Developed & Maintained by the Internal Engineering Team*
