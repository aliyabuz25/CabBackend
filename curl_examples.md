# CURL Examples for Yoldaş Auth Service

This document provides examples for creating users and checking their status using `curl`.

## 1. Register a Passenger

Passengers are automatically approved upon registration.

```bash
curl -X POST http://localhost:3000/auth \
-H "Content-Type: application/json" \
-d '{
  "role": "passenger",
  "firstName": "Ali",
  "lastName": "Yılmaz",
  "gsm": "5551234567",
  "email": "ali@example.com",
  "password": "password123"
}'
```

## 2. Register a Driver

Drivers require manual approval (set to `approved: false` by default).

```bash
curl -X POST http://localhost:3000/auth \
-H "Content-Type: application/json" \
-d '{
  "role": "driver",
  "firstName": "Mehmet",
  "lastName": "Kaya",
  "gsm": "5559876543",
  "plate": "34ABC123",
  "registryNumber": "REG123456",
  "password": "driverpassword",
  "documents": ["license.jpg", "insurance.jpg"]
}'
```

## 3. Check User Status

Replace `:userId` with the ID returned during registration.

```bash
# Example for Passenger
curl http://localhost:3000/auth/status/c19e72ff-6256-411d-84ce-8f5e9b409d03

# Example for Driver
curl http://localhost:3000/auth/status/ba3a262d-ff8f-4116-940b-c36973d0f298
```
