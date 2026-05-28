# Smart Parking Lot System (Production-Grade Backend)

A scalable backend for smart parking with:
- Automatic parking spot allocation by vehicle type.
- Check-in / check-out ticketing.
- Fee calculation by duration + vehicle type.
- Real-time availability updates over WebSocket.
- PostgreSQL transactional concurrency safety.

## 1) Tech Stack
- Node.js + TypeScript
- Fastify API
- PostgreSQL
- `SELECT ... FOR UPDATE SKIP LOCKED` for concurrent spot allocation
- WebSocket (`ws`) for live occupancy updates

## 2) Run from scratch

### Step 1: Start database
```bash
docker compose up -d
```

### Step 2: Set env
```bash
cp .env.example .env
```

### Step 3: Run schema migration and seed data
```bash
npm run migrate
npm run seed
```

### Step 4: Start server
```bash
npm run dev
```

## 3) API

### Health
`GET /health`

### Get current availability
`GET /api/v1/availability`

### Check-in
`POST /api/v1/check-in`

Body:
```json
{
  "vehicleNumber": "MH12AB1234",
  "vehicleType": "CAR"
}
```

### Check-out
`POST /api/v1/check-out`

Body:
```json
{
  "vehicleNumber": "MH12AB1234"
}
```

## 4) Concurrency strategy

Spot selection is done inside a DB transaction:
1. Find a suitable free spot with row-level lock: `FOR UPDATE SKIP LOCKED`.
2. Mark the spot occupied.
3. Insert active ticket.

This avoids double-allocation under high concurrency.

## 5) Allocation rules
- `MOTORCYCLE` => `SMALL`, fallback `MEDIUM`, then `LARGE`
- `CAR` => `MEDIUM`, fallback `LARGE`
- `BUS` => `LARGE`

## 6) Fee model
Rounded up to full hour with minimum 1 hour:
- Motorcycle: `MOTORCYCLE_RATE_PER_HOUR`
- Car: `CAR_RATE_PER_HOUR`
- Bus: `BUS_RATE_PER_HOUR`

## 7) Real-time updates
Clients can subscribe to:
`ws://localhost:3000/ws/availability`

On each check-in/check-out, server pushes:
```json
{
  "type": "AVAILABILITY_UPDATED",
  "data": [{ "size": "SMALL", "total": "40", "occupied": "2", "available": "38" }]
}
```
