# 🏨 Atithira — Multi-Tenant Hotel & Restaurant ERP

Full-stack monorepo: Next.js 15 frontend, 7 microservices, MongoDB Atlas, multi-tenant SaaS via subdomains.

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Migrate DB (adds slug/subdomain to existing hotels, syncs all indexes)
npm run migrate

# 3. Seed superadmin + demo tenant + sample menu/tables/QR
npm run seed

# 4. Add subdomain entries to /etc/hosts (one-time, requires sudo)
sudo sh -c 'cat >> /etc/hosts <<EOF
127.0.0.1 atithira.local
127.0.0.1 demo.atithira.local
127.0.0.1 taj-mumbai.atithira.local
EOF'

# 5. Start everything
npm run dev
```

Then visit:

| URL                                              | Portal                          |
| ------------------------------------------------ | ------------------------------- |
| http://atithira.local:3000                         | SuperAdmin platform console     |
| http://demo.atithira.local:3000                    | Customer ordering (demo hotel)  |
| http://demo.atithira.local:3000/admin              | Hotel admin dashboard           |
| http://demo.atithira.local:3000/manager            | Manager order board             |
| http://demo.atithira.local:3000/kitchen            | Kitchen display system          |
| http://demo.atithira.local:3000/service            | Service-boy delivery queue      |
| http://demo.atithira.local:3000/inventory          | Inventory stock                 |
| http://demo.atithira.local:3000/housekeeping       | Housekeeping tasks              |

### Seeded credentials

```
SuperAdmin: superadmin@atithira.com  /  Atithira@SuperAdmin2026
Hotel Admin: admin@demo.atithira.com /  Demo@Admin2026
```

---

## Architecture

```
┌─────────────────────────── Next.js (port 3000) ────────────────────────┐
│ middleware.ts: subdomain → portal routing  ·  JWT cookie gate          │
│  app/(superadmin)/  app/(admin)/   app/(manager)/   app/(kitchen)/     │
│  app/(serviceboy)/  app/(inventory)/  app/(housekeeping)/  app/(customer)/  │
└───────────────────────────── HTTP fetch ───────────────────────────────┘
                                    │
        ┌──────────┬──────────┬─────┴────┬──────────┬──────────┬──────────┐
        ▼          ▼          ▼          ▼          ▼          ▼          ▼
     auth      order       menu     inventory   notif        qr        payment
     :4001     :4002       :4003     :4004      :4005       :4006       :4007
        │ (Socket.IO on order)                                              │
        └──────────────────────────── MongoDB Atlas ─────────────────────────┘
```

### Microservices

| Service               | Port | Responsibilities                                       |
| --------------------- | ---- | ------------------------------------------------------ |
| auth-service          | 4001 | login/refresh/OTP, JWT, SuperAdmin tenant CRUD         |
| order-service         | 4002 | orders + Socket.IO live updates                        |
| menu-service          | 4003 | menu categories + items                                |
| inventory-service     | 4004 | stock CRUD + low-stock alerts                          |
| notification-service  | 4005 | in-app notifications (read/unread)                     |
| qr-service            | 4006 | QR generation/resolution (PNG via `qrcode` lib)        |
| payment-service       | 4007 | record payments, sync booking/order status             |

### Packages

| Package                 | Purpose                                                |
| ----------------------- | ------------------------------------------------------ |
| `@atithira/database`      | Mongoose models + connection + migrate/seed scripts    |
| `@atithira/shared-types`  | Cross-service TS types (Role, JWT payload, API envelope) |
| `@atithira/shared-utils`  | env, JWT, bcrypt, logger, errors, express bootstrap, requireAuth middleware |

---

## Database

**Multi-tenancy model:** the `hotels` collection IS the tenant root. Every hotel-scoped document references it via `hotelId` (or `hotel`). Existing collections (rooms, bookings, payments, etc.) were preserved; the migration adds `slug` + `subdomain` to hotels and syncs indexes.

**New collections added** (didn't exist before): `menucategories`, `menuitems`, `tables`, `qrcodes`, `notifications`, `refreshtokens`, `otps`, `auditlogs`.

**Existing collections kept** (with schema in `packages/database/src/models/`): `hotels`, `superadmins`, `admins`, `staffs`, `users`, `restaurants`, `rooms`, `guests`, `bookings`, `inventories`, `payments`, `housekeepingtasks`, `orders`.

### Re-running the seed

The seed is idempotent. Re-running it:

- Resets the SuperAdmin password to `SEED_SUPERADMIN_PASSWORD`
- Creates the demo hotel/admin/restaurant/menu/tables/QR if missing
- Won't duplicate any existing data

---

## Auth flow

1. POST `/api/auth/login` → JWT access (15 min) + refresh (7 day) cookie
2. Next.js middleware reads `atithira_access` cookie to gate `/admin`, `/manager`, etc.
3. Each microservice validates the JWT independently via `requireAuth(roles)` middleware
4. Tenant scoping is automatic — JWT contains `hotelId`, services filter all queries by it

OTP works via Twilio (SMS) and SMTP (email). When credentials aren't set, OTPs are logged and returned in the API response for dev convenience (`debugCode` field).

---

## Environment

Copy `.env.example` to `.env` and fill in optional integrations (Twilio, SMTP, Cloudinary). The defaults work out of the box for dev — MongoDB Atlas URI is already filled in.

---

## Scripts

```bash
npm run dev       # all services + web concurrently
npm run dev:auth  # just auth-service
npm run dev:web   # just Next.js
npm run migrate   # backfill + sync indexes (safe to re-run)
npm run seed      # superadmin + demo tenant (idempotent)
npm run build     # build all workspaces
npm run typecheck # tsc --noEmit on every workspace
```

---

## Production

```bash
docker compose -f infrastructure/docker-compose.yml up -d --build
```

DNS: `*.atithira.com` → CNAME → load balancer → Nginx (in compose) → Next.js / services.

---

## Project layout

```
servio/
├── apps/
│   ├── web/                       # Next.js 15 + Tailwind + Socket.IO client
│   └── services/
│       ├── auth-service/          # JWT, OTP, tenants
│       ├── order-service/         # Orders + WebSocket
│       ├── menu-service/
│       ├── inventory-service/
│       ├── notification-service/
│       ├── qr-service/
│       └── payment-service/
├── packages/
│   ├── database/                  # Mongoose models + connect + scripts
│   ├── shared-types/
│   └── shared-utils/
└── infrastructure/                # Docker + Nginx
```

---

**Built with**: Next.js 15 · TypeScript · Mongoose · Express 5 · Socket.IO · Tailwind · Zod · JWT · Twilio · Nodemailer · QRCode
