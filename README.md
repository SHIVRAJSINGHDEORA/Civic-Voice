# 🏛️ Civic Voice

**Voice-First, Location-Based Civic Intelligence Platform**

> Transform fragmented citizen complaints into collective, location-specific civic priorities.

![Architecture](https://img.shields.io/badge/Stack-React%20%7C%20Express%20%7C%20MongoDB-blue)
![Docker](https://img.shields.io/badge/Docker-Ready-green)
![License](https://img.shields.io/badge/License-MIT-yellow)

## 🎯 What is Civic Voice?

Civic Voice is a platform where citizens can report civic infrastructure problems — potholes, broken streetlights, water leaks — by simply **speaking into their phone**.

**The key innovation:** Instead of creating thousands of independent complaints about the same pothole, the platform **intelligently identifies duplicate reports and consolidates them** into one master issue, transforming individual complaints into collective civic demand.

### How It Works

```
🗣️ Citizen speaks → 🤖 AI extracts issue → 📍 GPS captures location → 🔗 Duplicates merged → 📊 Priority ranked
```

1. Citizen opens the app and clicks the microphone
2. Describes the problem in any language
3. AI extracts category, severity, and keywords
4. GPS captures the exact location
5. System checks for similar nearby issues
6. If a match exists → report is added to the existing master issue
7. If new → a fresh master issue is created
8. Priority is calculated based on supporter count, severity, evidence, and age

## 🚀 Quick Start

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and [Docker Compose](https://docs.docker.com/compose/install/)

### One-Command Startup

```bash
# Clone the repository
git clone <repository-url>
cd civic-voice

# (Optional) Copy and configure environment variables
cp .env.example .env
# Edit .env to add API keys (optional - app works without them)

# Start everything
docker compose up --build
```

**That's it!** The application will be available at:

| Service | URL |
|---------|-----|
| 🌐 **Frontend** | [http://localhost](http://localhost) |
| 🔧 **Backend API** | [http://localhost:5000/api](http://localhost:5000/api) |
| 🗄️ **MongoDB** | `mongodb://localhost:27017/civic` |

### Demo Accounts

The application comes pre-seeded with demo data. Use these accounts:

| Role | Email | Password |
|------|-------|----------|
| **Admin** | admin@civicvoice.in | admin123 |
| Citizen | rahul@example.com | citizen123 |
| Citizen | priya@example.com | citizen123 |
| Citizen | amit@example.com | citizen123 |

### Demo Data

15 realistic civic issues from **Jaipur, Rajasthan** are auto-loaded:
- Potholes, garbage, broken streetlights, water leaks, drainage problems
- Varying severities, statuses, and supporter counts
- Visible on the map and dashboard immediately

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────┐
│                   Docker Compose                     │
│                                                     │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐      │
│  │ Frontend │───▶│ Backend  │───▶│ MongoDB  │      │
│  │ (Nginx)  │    │ (Express)│    │          │      │
│  │  :80     │    │  :5000   │    │  :27017  │      │
│  └──────────┘    └──────────┘    └──────────┘      │
│       │               │                            │
│       │          ┌────┴─────┐                      │
│       │          │ AI Svcs  │ (optional)            │
│       │          ├──────────┤                      │
│       │          │• Whisper │                      │
│       │          │• Gemini  │                      │
│       │          │• Cloudnry│                      │
│       │          └──────────┘                      │
│  ┌──────────┐                                      │
│  │  Seed    │ (one-shot DB initialization)         │
│  └──────────┘                                      │
└─────────────────────────────────────────────────────┘
```

### Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, Tailwind CSS, ShadCN UI, Mapbox GL JS |
| Backend | Node.js, Express.js, Mongoose |
| Database | MongoDB 7 (with 2dsphere geospatial indexes) |
| AI/Voice | Web Speech API, Whisper (optional), Gemini/OpenAI (optional) |
| Images | Cloudinary (optional, falls back to local storage) |
| Maps | Mapbox GL JS (optional, falls back to list view) |
| Auth | JWT with httpOnly cookies |
| Container | Docker, Docker Compose, Nginx reverse proxy |

## 🔑 Environment Variables

All variables are **optional** — the app runs in demo mode without any API keys.

| Variable | Description | Required |
|----------|-------------|----------|
| `JWT_SECRET` | Secret for JWT tokens | Recommended |
| `VITE_MAPBOX_TOKEN` | Mapbox access token for interactive maps | Optional |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name | Optional |
| `CLOUDINARY_API_KEY` | Cloudinary API key | Optional |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret | Optional |
| `WHISPER_API_URL` | Whisper API endpoint | Optional |
| `WHISPER_API_KEY` | Whisper API key | Optional |
| `AI_PROVIDER` | `gemini` or `openai` | Optional |
| `AI_API_KEY` | Gemini or OpenAI API key | Optional |
| `AGGREGATION_RADIUS_METERS` | Radius for duplicate detection (default: 200) | Optional |
| `SIMILARITY_THRESHOLD` | Similarity score threshold (default: 0.6) | Optional |

> **Note:** When API keys are not set, the app shows a notification banner and uses smart fallbacks (keyword-based extraction, browser speech API, local file storage, list-based map view).

## 📱 Features

### For Citizens
- 🎤 **Voice-first reporting** — speak to report issues
- 🌐 **Multilingual support** — Hindi, English, Tamil, Telugu, and more
- 📍 **GPS location capture** — automatic geolocation
- 📷 **Photo evidence** — upload up to 5 photos
- 👍 **Support issues** — upvote existing problems
- 📋 **Report history** — track your submissions

### For the Platform
- 🔗 **Intelligent aggregation** — merges duplicate reports automatically
- 📊 **Priority ranking** — weighs severity, supporters, evidence, and age
- 🗺️ **Interactive map** — visualize issues geographically
- 📈 **Analytics dashboard** — track civic health metrics

### For Administrators
- ✅ **Issue verification** — verify or reject reported issues
- 🔄 **Status management** — track issue resolution lifecycle
- 🔍 **Duplicate review** — review potential duplicate matches
- 📊 **Admin dashboard** — comprehensive issue management

## 🧠 Intelligent Issue Aggregation

The core innovation — when multiple citizens report the same problem:

```
Citizen A: "There's a big pothole on MI Road"        ─┐
Citizen B: "Road has a large hole near Panch Batti"    ├──▶ Master Issue: "Large pothole on MI Road"
Citizen C: [uploads photo of pothole]                  │    👥 4 supporters | 📷 2 photos | 🔴 High
Citizen D: "Road damage causing traffic near market"  ─┘
```

**Matching algorithm considers:**
1. 📍 Geospatial proximity (within configurable radius)
2. 📝 Semantic similarity of descriptions
3. 🏷️ Category matching
4. ⏰ Time relevance
5. 📊 Existing issue status

## 📂 Project Structure

```
civic-voice/
├── frontend/                # React + Vite + ShadCN
│   ├── Dockerfile          # Multi-stage build with Nginx
│   ├── nginx.conf          # Reverse proxy config
│   └── src/
│       ├── components/     # UI components
│       ├── pages/          # Route pages
│       ├── hooks/          # Custom React hooks
│       ├── contexts/       # Auth & notification contexts
│       └── lib/            # Utilities & API client
│
├── backend/                # Express.js API
│   ├── Dockerfile
│   ├── seed.js             # Demo data seeder
│   └── src/
│       ├── models/         # Mongoose schemas
│       ├── routes/         # Express routes
│       ├── controllers/    # Route handlers
│       ├── services/       # Business logic & AI
│       ├── middleware/     # Auth, upload, validation
│       └── config/        # DB & environment config
│
├── compose.yaml            # Docker Compose orchestration
├── .env.example            # Environment variable template
└── README.md               # This file
```

## 🛑 Stopping the Application

```bash
# Stop containers (preserves data)
docker compose down

# Stop and delete all data (fresh start)
docker compose down -v
```

## 🔧 Troubleshooting

| Issue | Solution |
|-------|----------|
| Port 80 in use | Change frontend port in `compose.yaml`: `"3000:80"` |
| Port 5000 in use | Change backend port in `compose.yaml` |
| MongoDB won't start | Run `docker compose down -v` for a fresh start |
| Map not showing | Add `VITE_MAPBOX_TOKEN` to `.env` and rebuild |
| Images not uploading | Add Cloudinary credentials or check `uploads/` volume |
| AI extraction not working | Add `AI_API_KEY` to `.env` (uses keyword fallback otherwise) |
| Container build fails | Run `docker system prune` then rebuild |

## 🛠️ Local Development (without Docker)

```bash
# Backend
cd backend
npm install
npm run dev

# Frontend (separate terminal)
cd frontend
npm install
npm run dev

# MongoDB must be running locally on port 27017
```

## 📄 License

MIT License — built for hackathon demonstration purposes.
