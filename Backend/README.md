# 🛡️ ForenSight Backend

> AI-powered SIEM (Security Information and Event Management) Dashboard API  
> Built with Node.js · Express · Supabase · OpenAI · VirusTotal

---

## What is ForenSight?

ForenSight is a backend API that analyses cybersecurity alerts using AI.  
You send it a plain-English alert message (like a log line), and it returns:

- What **type of attack** it looks like
- How **severe** it is (low / medium / high / critical)
- What you should **do about it**
- If the message contains an **IP address**, it also checks VirusTotal and tells you if that IP is known-malicious

---

## Project Structure

```
forensight/
├── config/
│   ├── supabase.js                 # Supabase client
│   └── openai.js                   # OpenAI client
│
├── controllers/
│   ├── healthController.js         # GET /health
│   └── alertAnalysisController.js  # POST /analyze-alert
│
├── middleware/
│   ├── authMiddleware.js           # JWT token verification (Supabase)
│   ├── errorHandler.js             # Global error handler
│   ├── bodyParser.js               # JSON body parsing
│   └── requestLogger.js            # HTTP request logging
│
├── routes/
│   ├── index.js                    # Central router
│   ├── healthRoutes.js             # Public routes
│   └── alertAnalysisRoutes.js      # Protected routes
│
├── services/
│   ├── healthService.js            # DB connectivity check
│   ├── alertAnalysisService.js     # OpenAI analysis logic
│   └── virusTotalService.js        # IP reputation lookup
│
├── .env.example                    # Environment variable template
├── .gitignore
├── index.js                        # App entry point
└── package.json
```

---

## Setup Instructions

### Prerequisites

Make sure you have these installed:
- [Node.js](https://nodejs.org/) v18 or higher
- A free [Supabase](https://supabase.com) account
- A free [OpenAI](https://platform.openai.com) account
- A free [VirusTotal](https://www.virustotal.com) account

---

### Step 1 — Clone and Install

```bash
# Clone the repo
git clone https://github.com/your-username/forensight-backend.git
cd forensight-backend

# Install dependencies
npm install
```

---

### Step 2 — Configure Environment Variables

```bash
# Copy the template
cp .env.example .env
```

Open `.env` and fill in your keys:

| Variable | Where to find it |
|---|---|
| `SUPABASE_URL` | Supabase Dashboard → Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Dashboard → Settings → API |
| `SUPABASE_JWT_SECRET` | Supabase Dashboard → Settings → API → JWT Settings |
| `OPENAI_API_KEY` | https://platform.openai.com/api-keys |
| `VIRUSTOTAL_API_KEY` | https://www.virustotal.com/gui/my-apikey |

---

### Step 3 — Run the Server

```bash
# Development (auto-restarts on file changes)
npm run dev

# Production
npm start
```

You should see:

```
🛡  ForenSight API
   Environment : development
   Port        : 5000
   Health      : http://localhost:5000/api/v1/health
```

---

## API Reference

### Public Routes (no auth needed)

#### `GET /api/v1/health`

Check if the server and database are running.

**Response:**
```json
{
  "status": "ok",
  "message": "Server running",
  "timestamp": "2024-02-01T10:00:00.000Z",
  "environment": "development",
  "database": "connected"
}
```

---

### Protected Routes (JWT required)

All protected routes need a Supabase access token in the header:

```
Authorization: Bearer <your_supabase_access_token>
```

> **How to get a token:** Sign in via your Supabase frontend and copy the `access_token` from the session object.

---

#### `POST /api/v1/analyze-alert`

Analyse a security alert with AI. If the message contains an IP address, it is also checked against VirusTotal.

**Request body:**
```json
{
  "message": "Multiple failed SSH login attempts from 45.33.32.156"
}
```

**Response (with IP in message):**
```json
{
  "success": true,
  "data": {
    "attack_type": "Brute Force / SSH Credential Stuffing",
    "risk_level": "critical",
    "recommendation": "Block 45.33.32.156 at the firewall immediately. Enable fail2ban and enforce MFA on all SSH access. Review auth logs for successful logins from this IP.",
    "ip_reputation": {
      "ip": "45.33.32.156",
      "is_malicious": true,
      "reputation_score": 8,
      "malicious_votes": 18,
      "suspicious_votes": 3,
      "harmless_votes": 55,
      "community_score": -92
    }
  }
}
```

**Response (no IP in message):**
```json
{
  "success": true,
  "data": {
    "attack_type": "Brute Force Attack",
    "risk_level": "high",
    "recommendation": "Enable account lockout after 5 failed attempts and enforce MFA.",
    "ip_reputation": null
  }
}
```

---

## Authentication Flow

```
Client                        ForenSight API               Supabase
  │                                  │                         │
  │  POST /analyze-alert             │                         │
  │  Authorization: Bearer <token>   │                         │
  │ ────────────────────────────────>│                         │
  │                                  │  getUser(token)         │
  │                                  │ ───────────────────────>│
  │                                  │  { user } or error      │
  │                                  │ <───────────────────────│
  │                                  │                         │
  │                         valid    │ → run controller        │
  │                         invalid  │ → 401 Unauthorized      │
  │ <────────────────────────────────│                         │
```

---

## Error Responses

All errors follow the same shape:

```json
{
  "success": false,
  "error": {
    "message": "What went wrong"
  }
}
```

| Status | Meaning |
|---|---|
| `400` | Bad request (missing field, invalid JSON) |
| `401` | Missing or invalid JWT token |
| `404` | Route not found |
| `500` | Server error |

---

## Testing with curl

```bash
# 1. Health check (no auth needed)
curl http://localhost:5000/api/v1/health

# 2. Analyse an alert (replace YOUR_TOKEN_HERE with a real Supabase token)
curl -X POST http://localhost:5000/api/v1/analyze-alert \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{"message": "Port scan detected from 192.168.1.105"}'
```

---

## Tech Stack

| Technology | Purpose |
|---|---|
| Node.js + Express | Web server framework |
| Supabase | PostgreSQL database + JWT Auth |
| OpenAI GPT-4o-mini | AI threat classification |
| VirusTotal API v3 | IP reputation lookup |
| dotenv | Environment variable management |

---

## Common Issues

**`Missing Supabase credentials` on startup**  
→ Make sure `.env` exists and `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` are filled in.

**`401 Unauthorized` on protected routes**  
→ Include `Authorization: Bearer <token>` in your request header.

**VirusTotal not returning data**  
→ The free plan allows 4 requests/minute. Wait a moment and retry.

**Port already in use**  
→ Change `PORT` in your `.env` file to something else like `5001`.
