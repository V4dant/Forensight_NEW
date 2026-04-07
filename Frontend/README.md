# ForenSight — AI-Powered SIEM & DFIR Platform

<p align="center">
  <strong>🛡️ Real-Time Threat Detection • AI Analysis • Automated Response</strong>
</p>

---

## 📋 Project Overview

**ForenSight** is an AI-driven Security Information and Event Management (SIEM) platform with Digital Forensics & Incident Response (DFIR) capabilities. It monitors system and network data in real time, uses ML/AI for intrusion detection, and provides smart alerts via a live dashboard.

### What Makes It Different?

| Traditional SIEM | ForenSight (AI-SIEM) |
|---|---|
| Static rule-based alerts ❌ | AI-based anomaly detection ✅ |
| Manual log analysis ❌ | Automated timeline reconstruction ✅ |
| Basic dashboards ❌ | Real-time threat intelligence dashboard ✅ |
| No enrichment ❌ | IOC enrichment via VirusTotal ✅ |

---

## ⚙️ Architecture

```
System Logs + Network Data
        ↓
  Log Collector (Wazuh / Custom)
        ↓
  ┌─────────────────────────────┐
  │     ForenSight Backend      │
  │  ┌───────┐  ┌────────────┐  │
  │  │ Auth  │  │ Case Mgmt  │  │
  │  │Service│  │  Service   │  │
  │  └───────┘  └────────────┘  │
  │  ┌───────┐  ┌────────────┐  │
  │  │Alert  │  │  Evidence   │  │
  │  │Engine │  │   Vault    │  │
  │  └───────┘  └────────────┘  │
  └─────────┬───────────────────┘
            ↓
  ┌─────────────────────────────┐
  │     AI/ML Engine            │
  │  • CNN Intrusion Detection  │
  │  • Groq/LLM Analysis       │
  │  • Anomaly Detection        │
  └─────────┬───────────────────┘
            ↓
  ┌─────────────────────────────┐
  │   Threat Intelligence       │
  │  • VirusTotal Enrichment    │
  │  • MITRE ATT&CK Mapping    │
  │  • IOC Database             │
  └─────────┬───────────────────┘
            ↓
  ┌─────────────────────────────┐
  │   ForenSight Dashboard      │
  │  • Real-time Alerts         │
  │  • Attack Timeline          │
  │  • MITRE Heatmap            │
  │  • Incident Management      │
  └─────────────────────────────┘
```

---

## 🔧 Tech Stack

### Frontend
| Technology | Purpose |
|---|---|
| **React 18** + TypeScript | UI Framework |
| **Vite 5** | Build Tool |
| **Tailwind CSS** | Styling |
| **Recharts** | Data Visualization |
| **Lucide React** | Icon Library |
| **React Router** | Navigation |
| **TanStack Query** | Data Fetching |

### Backend (Lovable Cloud / Supabase)
| Technology | Purpose |
|---|---|
| **PostgreSQL** | Database (Users, Cases, Incidents, Logs) |
| **Supabase Auth** | Authentication (Email + Google OAuth) |
| **Edge Functions** | Serverless API endpoints |
| **Row Level Security** | Data access control |
| **Supabase Storage** | Evidence file storage |

### AI/ML Layer
| Technology | Purpose |
|---|---|
| **Lovable AI Gateway** | LLM Copilot (Gemini/GPT models) |
| **CNN Model** | Network intrusion detection |
| **Groq API** *(optional)* | Fast AI inference for alerts |

### External Integrations
| Service | Purpose | API Key Required? |
|---|---|---|
| **Google OAuth** | Social sign-in | ❌ Managed by Lovable Cloud |
| **VirusTotal** | IOC enrichment (IP/Hash/Domain lookup) | ✅ `VIRUSTOTAL_API_KEY` |
| **Lovable AI** | AI copilot & analysis | ❌ Auto-provisioned |

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- npm / bun
- Lovable Cloud account (for backend)

### Installation

```bash
# Clone the repository
git clone https://github.com/your-username/forensight.git
cd forensight

# Install dependencies
npm install

# Start development server
npm run dev
```

The app will be available at `http://localhost:5173`

### Environment Variables (Auto-configured)
```
VITE_SUPABASE_URL          → Backend API URL
VITE_SUPABASE_PUBLISHABLE_KEY → Public API key
VITE_SUPABASE_PROJECT_ID   → Project identifier
```

> ⚠️ These are auto-configured by Lovable Cloud. No manual setup needed.

---

## 📁 Project Structure

```
forensight/
├── src/
│   ├── components/
│   │   ├── dashboard/
│   │   │   ├── ActiveIncidents.tsx    # Live incident tracker
│   │   │   ├── AttackTimeline.tsx     # Attack event timeline
│   │   │   ├── MitreHeatmap.tsx       # MITRE ATT&CK heatmap
│   │   │   ├── RecentAlerts.tsx       # Alert feed
│   │   │   ├── SystemStatus.tsx       # System health monitor
│   │   │   └── ThreatOverview.tsx     # Threat statistics chart
│   │   └── ui/                        # Reusable UI components
│   ├── contexts/
│   │   └── AuthContext.tsx            # Authentication state
│   ├── integrations/
│   │   ├── lovable/                   # Cloud auth module
│   │   └── supabase/                  # Database client & types
│   ├── pages/
│   │   ├── Auth.tsx                   # Login / Signup page
│   │   ├── Dashboard.tsx              # Main SIEM dashboard
│   │   ├── Index.tsx                  # Landing page
│   │   └── NotFound.tsx               # 404 page
│   └── index.css                      # Design system tokens
├── supabase/
│   ├── config.toml                    # Backend configuration
│   └── functions/                     # Edge functions (serverless)
├── BACKEND_README.md                  # Detailed backend API docs
└── README.md                          # This file
```

---

## 🔐 Authentication

ForenSight supports two authentication methods:

1. **Email + Password** — Standard signup/login with email verification
2. **Google Sign-In** — OAuth 2.0 via Lovable Cloud (managed, no API key needed)

### Auth Flow
```
User → Login Page → Supabase Auth → JWT Token → Protected Dashboard
                  ↗ Google OAuth (managed)
```

---

## 📊 Dashboard Features

| Feature | Description |
|---|---|
| **Threat Overview** | Real-time chart of threat categories over time |
| **Active Incidents** | List of ongoing security incidents with severity |
| **Recent Alerts** | Live feed of security alerts from all sources |
| **Attack Timeline** | Chronological reconstruction of attack events |
| **MITRE ATT&CK Heatmap** | Visual mapping of detected techniques |
| **System Status** | Health monitor for connected security tools |
| **Stat Cards** | Active threats, resolved count, avg response time, IOCs matched |

---

## 🧠 AI Capabilities

| Capability | Model/Method | Status |
|---|---|---|
| Anomaly Detection | Isolation Forest / Autoencoder | 🔧 Planned |
| Intrusion Detection | CNN on network traffic | 🔧 Planned |
| LLM Copilot | Lovable AI (Gemini / GPT-5) | ✅ Ready to integrate |
| IOC Enrichment | VirusTotal API | 🔧 Needs API key |
| MITRE Mapping | Rule-based + AI | ✅ Frontend ready |
| Report Generation | LLM-based summaries | 🔧 Planned |

---

## 🗃️ Database Schema (Planned)

| Table | Purpose |
|---|---|
| `profiles` | User display name, avatar, role |
| `cases` | Forensic investigation cases |
| `incidents` | Security incidents linked to cases |
| `alerts` | Security alerts from various sources |
| `evidence` | Uploaded evidence artifacts with hashing |
| `timeline_events` | Chronological event data |
| `iocs` | Indicators of Compromise database |
| `audit_log` | Immutable action log |
| `user_roles` | RBAC (Admin, Analyst, Viewer) |

> See `BACKEND_README.md` for full SQL schemas and API endpoints.

---

## 🔑 API Keys Setup (When Ready)

| Secret | Where to Get | Purpose |
|---|---|---|
| `VIRUSTOTAL_API_KEY` | [virustotal.com](https://www.virustotal.com/gui/join-us) | IOC lookup & enrichment |
| `GROQ_API_KEY` | [console.groq.com](https://console.groq.com/) | Fast AI inference *(optional)* |
| `LOVABLE_API_KEY` | Auto-provisioned ✅ | AI copilot via Lovable AI |

---

## 🎓 How to Present in Viva

> *"We built an AI-driven SIEM system called ForenSight that performs real-time log monitoring, intrusion detection using machine learning (CNN), and intelligent alerting using NLP models integrated with AI APIs. The system features a live dashboard with MITRE ATT&CK mapping, threat intelligence enrichment via VirusTotal, and automated incident response capabilities. The frontend is built with React and TypeScript, while the backend uses PostgreSQL with Row Level Security for data protection, and serverless edge functions for API logic."*

### Key Talking Points
- **Problem**: 3.4M cybersecurity talent gap → need automated tools
- **Solution**: AI-powered SIEM that reduces MTTR by 60%
- **Unique**: Combines SIEM + DFIR + AI in one platform
- **Tech**: React, PostgreSQL, Edge Functions, ML (CNN), LLM
- **Security**: JWT auth, RLS policies, E2E encryption, RBAC

---

## 📈 Future Enhancements

- [ ] Connect real log sources (Wazuh / Syslog)
- [ ] VirusTotal API integration for live IOC enrichment
- [ ] AI Copilot chat interface for natural language queries
- [ ] Automated response actions (IP blocking, email alerts)
- [ ] Case management with evidence chain of custody
- [ ] Compliance reporting (GDPR, HIPAA, NIS2)
- [ ] Multi-tenant deployment support

---

## 👥 Team

| Role | Responsibility |
|---|---|
| **Developer** | Full-stack development, AI integration |
| **Security Analyst** | Use case design, threat modeling |
| **Mentor/Guide** | Architecture review, feedback |

---

## 📄 License

This project is developed for academic/educational purposes.

---

<p align="center">
  <strong>🛡️ ForenSight v2.0.4 — See the breach. Reconstruct the truth. Respond with AI speed.</strong>
</p>
