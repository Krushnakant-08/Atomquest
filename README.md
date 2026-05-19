# ⚡ AtomQuest Portal — Goal Setting & Tracking

> In-house goal setting, achievement tracking, and performance management portal.  
> Built for **AtomQuest Hackathon 1.0**.

---

## 🚀 Demo Credentials

| Role     | Email             | Password    |
|----------|-------------------|-------------|
| Admin    | admin@demo.com    | admin123    |
| Manager  | manager@demo.com  | manager123  |
| Employee | employee@demo.com | employee123 |

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    VERCEL (CDN)                           │
│                 Next.js 14 Frontend                       │
│   Employee UI │ Manager UI │ Admin UI │ Analytics         │
└────────────────────────┬────────────────────────────────┘
                         │ HTTPS REST
┌────────────────────────▼────────────────────────────────┐
│                RAILWAY / RENDER                           │
│              Express.js REST API                          │
│   Auth │ Goals │ CheckIns │ Reports │ Notifications       │
└────────────────────────┬────────────────────────────────┘
                         │ Prisma ORM
┌────────────────────────▼────────────────────────────────┐
│             PostgreSQL Database                           │
│   Users │ Goals │ CheckIns │ AuditLogs │ Cycles           │
└─────────────────────────────────────────────────────────┘
```

---

## 📦 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (App Router) + MUI v5 + Recharts |
| Backend | Express.js (REST API) |
| Database | PostgreSQL + Prisma ORM |
| Auth | JWT + Azure AD SSO |
| Container | Docker + Docker Compose |

---

## 🔧 Run Locally

### Prerequisites
- Node.js 20+
- PostgreSQL (or use Docker)

### Option 1: Docker Compose (Recommended)

```bash
docker-compose up --build
# Frontend: http://localhost:3000
# Backend:  http://localhost:5000
# DB:       localhost:5432
```

### Option 2: Manual Setup

```bash
# 1. Start PostgreSQL and create database 'atomquest'

# 2. Backend
cd backend
cp .env.example .env   # Edit DATABASE_URL
npm install
npx prisma migrate dev --name init
npx prisma generate
npx prisma db seed
npm run dev

# 3. Frontend
cd frontend
npm install
npm run dev
```

---

## 📋 Features

### Phase 1–2: Foundation
- ✅ Monorepo structure (frontend + backend)
- ✅ PostgreSQL with Prisma ORM (15 models)
- ✅ Docker Compose orchestration

### Phase 3: Authentication & RBAC
- ✅ JWT auth (login, refresh tokens)
- ✅ Azure AD / Microsoft Entra SSO
- ✅ Role-based access (Employee, Manager, Admin)

### Phase 4: Goal Management
- ✅ Goal sheet CRUD (max 8 goals, min 10% weight, 100% total)
- ✅ Submit → Approve → Lock workflow
- ✅ Manager inline editing during review
- ✅ Shared/departmental KPI push

### Phase 5: Achievement Tracking
- ✅ Quarterly check-in (Q1–Q4)
- ✅ 4 UoM types (Numeric Min/Max, Timeline, Zero-Based)
- ✅ Auto-computed progress scores
- ✅ Manager structured check-in comments

### Phase 6: Frontend UI
- ✅ Employee dashboard + goal creator + check-in forms
- ✅ Manager dashboard + approval panel + team view
- ✅ Admin dashboard + cycle/user/audit management
- ✅ Premium dark theme (Industrial Luxury aesthetic)

### Phase 7: Bonus Features
- ✅ Analytics (QoQ trends, heatmaps, pie charts)
- ✅ CSV export
- ✅ Escalation engine (rule-based auto-alerts)
- ✅ In-app notification system
- ✅ Audit trail

### Phase 8: Deployment
- ✅ Docker Compose (full stack)
- ✅ Seed data for demo
- ✅ Production Dockerfiles

---

## 📁 Project Structure

```
atomquest/
├── frontend/          # Next.js 14 App
│   ├── src/
│   │   ├── app/       # Pages (login, employee, manager, admin)
│   │   ├── components/# Shared components
│   │   └── lib/       # API client, auth, theme
│   └── Dockerfile
│
├── backend/           # Express.js API
│   ├── src/
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── middleware/
│   │   └── utils/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.ts
│   └── Dockerfile
│
├── docker-compose.yml
└── README.md
```

---

## 🔑 API Endpoints

### Auth
- `POST /api/auth/login` — JWT login
- `POST /api/auth/refresh` — Token refresh
- `GET /api/auth/me` — Current user
- `GET /api/auth/azure/login` — SSO redirect
- `GET /api/auth/azure/callback` — SSO callback

### Goals
- `GET /api/goals/my-sheet` — Employee's goal sheet
- `POST /api/goals/sheet/:id/goal` — Add goal
- `PUT /api/goals/:id` — Edit goal
- `DELETE /api/goals/:id` — Delete goal
- `POST /api/goals/sheet/:id/submit` — Submit
- `PUT /api/goals/sheet/:id/approve` — Approve
- `PUT /api/goals/sheet/:id/return` — Return
- `PUT /api/goals/sheet/:id/unlock` — Admin unlock

### Check-ins
- `GET /api/checkins/achievements/:sheetId/:period`
- `PUT /api/checkins/achievements/:goalId/:period`
- `GET /api/checkins/team/:period`
- `POST /api/checkins`

### Admin
- `GET/POST /api/admin/cycles`
- `GET/POST /api/admin/users`
- `GET /api/admin/audit-logs`
- `GET/POST /api/admin/escalations/rules`

### Reports
- `GET /api/reports/analytics/*`
- `GET /api/reports/export`

---

*Built with ❤️ for AtomQuest Hackathon 1.0*
