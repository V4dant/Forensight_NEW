# ForenSight Backend Architecture

## Overview

ForenSight is an AI-Powered Digital Forensics & Incident Response (DFIR) platform. This document outlines the backend architecture required to power the full platform.

---

## Tech Stack (Recommended)

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **API Gateway** | Node.js / Express or Fastify | REST + WebSocket APIs |
| **Auth** | Supabase Auth / Auth0 / Keycloak | JWT-based authentication, RBAC |
| **Database** | PostgreSQL (primary) | Users, cases, incidents, audit logs |
| **Search/Analytics** | Elasticsearch / OpenSearch | Log indexing, full-text search, IOC matching |
| **Cache** | Redis | Session cache, real-time alert queue, rate limiting |
| **Object Storage** | S3 / MinIO | Evidence vault (disk images, memory dumps, PCAPs) |
| **Message Queue** | RabbitMQ / Kafka | Event streaming, alert routing, SOAR playbook triggers |
| **AI/ML Engine** | Python (FastAPI) | Anomaly detection, timeline reconstruction, LLM copilot |
| **Container Orchestration** | Docker + Kubernetes | Microservice deployment, auto-scaling |

---

## Core Services

### 1. Auth Service
```
POST   /api/auth/signup          # Create account
POST   /api/auth/login           # Login (returns JWT)
POST   /api/auth/logout          # Invalidate session
POST   /api/auth/refresh         # Refresh JWT token
POST   /api/auth/forgot-password # Password reset email
PUT    /api/auth/reset-password  # Set new password
GET    /api/auth/me              # Get current user profile
```

### 2. Case Management Service
```
GET    /api/cases                # List all cases (paginated, filtered)
POST   /api/cases                # Create new case
GET    /api/cases/:id            # Get case details
PUT    /api/cases/:id            # Update case
DELETE /api/cases/:id            # Close/archive case
POST   /api/cases/:id/assign     # Assign analyst to case
GET    /api/cases/:id/timeline   # Get attack timeline for case
GET    /api/cases/:id/evidence   # List evidence artifacts
POST   /api/cases/:id/evidence   # Upload evidence artifact
```

### 3. Incident & Alert Service
```
GET    /api/incidents            # List incidents
POST   /api/incidents            # Create incident
GET    /api/incidents/:id        # Get incident details
PUT    /api/incidents/:id/status # Update status (Active/Investigating/Contained/Resolved)
GET    /api/alerts               # List alerts (paginated, filtered by severity)
POST   /api/alerts               # Ingest alert from EDR/SIEM
PUT    /api/alerts/:id/ack       # Acknowledge alert
POST   /api/alerts/:id/escalate  # Escalate to incident
```

### 4. Threat Intelligence Service
```
GET    /api/iocs                 # List IOCs
POST   /api/iocs/lookup          # Lookup IOC (hash, IP, domain)
POST   /api/iocs/enrich          # Enrich with threat intel feeds
GET    /api/iocs/stats           # IOC match statistics
POST   /api/iocs/bulk-import     # Import IOC list (STIX/CSV)
```

### 5. AI/Analytics Engine (Python FastAPI)
```
POST   /api/ai/anomaly-detect    # Run anomaly detection on dataset
POST   /api/ai/timeline-reconstruct # AI timeline reconstruction
POST   /api/ai/risk-score        # Calculate dynamic risk score
POST   /api/ai/copilot/query     # Natural language query interface
POST   /api/ai/copilot/narrative # Auto-generate incident narrative
POST   /api/ai/mitre/map         # Map behaviors to MITRE ATT&CK
```

### 6. Evidence Vault Service
```
POST   /api/evidence/upload      # Upload artifact (hashed + timestamped)
GET    /api/evidence/:id         # Download artifact
GET    /api/evidence/:id/chain   # Get chain of custody log
POST   /api/evidence/:id/verify  # Verify hash integrity
GET    /api/evidence/:id/metadata # Get artifact metadata
```

### 7. Reporting Service
```
POST   /api/reports/executive    # Generate executive summary (PDF)
POST   /api/reports/technical    # Generate technical forensic report
POST   /api/reports/compliance   # Generate compliance report (GDPR/HIPAA/NIS2)
GET    /api/reports/:id          # Download generated report
GET    /api/reports              # List generated reports
```

### 8. SOAR / Playbook Service
```
GET    /api/playbooks            # List playbooks
POST   /api/playbooks            # Create playbook
POST   /api/playbooks/:id/run    # Execute playbook
GET    /api/playbooks/:id/runs   # Get execution history
POST   /api/webhooks             # Configure webhook triggers
```

---

## Database Schema (PostgreSQL)

### Core Tables

```sql
-- Users & Auth
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_login TIMESTAMPTZ
);

CREATE TYPE app_role AS ENUM ('admin', 'analyst', 'viewer');
CREATE TABLE user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  UNIQUE (user_id, role)
);

-- Cases
CREATE TABLE cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(500) NOT NULL,
  description TEXT,
  severity VARCHAR(20) CHECK (severity IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW')),
  status VARCHAR(20) DEFAULT 'OPEN',
  assigned_to UUID REFERENCES users(id),
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  closed_at TIMESTAMPTZ
);

-- Incidents
CREATE TABLE incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID REFERENCES cases(id),
  title VARCHAR(500) NOT NULL,
  severity VARCHAR(20) NOT NULL,
  status VARCHAR(20) DEFAULT 'Active',
  ttd_minutes INTEGER, -- Time to detect
  ttr_minutes INTEGER, -- Time to respond
  mitre_tactics TEXT[],
  mitre_techniques TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Alerts
CREATE TABLE alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID REFERENCES incidents(id),
  type VARCHAR(50) NOT NULL, -- IOC Match, Anomaly, Policy, UEBA
  message TEXT NOT NULL,
  severity VARCHAR(20) NOT NULL,
  source VARCHAR(100), -- EDR, SIEM, Cloud, Network
  acknowledged BOOLEAN DEFAULT FALSE,
  risk_score DECIMAL(5,2),
  raw_data JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Evidence
CREATE TABLE evidence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID REFERENCES cases(id),
  filename VARCHAR(500) NOT NULL,
  file_type VARCHAR(50), -- disk_image, memory_dump, pcap, registry
  file_hash_sha256 VARCHAR(64) NOT NULL,
  file_size BIGINT,
  storage_path TEXT NOT NULL,
  chain_of_custody JSONB DEFAULT '[]',
  uploaded_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Timeline Events
CREATE TABLE timeline_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID REFERENCES cases(id),
  incident_id UUID REFERENCES incidents(id),
  timestamp TIMESTAMPTZ NOT NULL,
  event_type VARCHAR(50), -- access, execution, persistence, lateral, etc.
  description TEXT NOT NULL,
  severity VARCHAR(20),
  source_host VARCHAR(255),
  mitre_technique VARCHAR(20),
  raw_data JSONB,
  ai_generated BOOLEAN DEFAULT FALSE
);

-- IOC Database
CREATE TABLE iocs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type VARCHAR(20) NOT NULL, -- ip, domain, hash, url, email
  value TEXT NOT NULL,
  threat_type VARCHAR(100),
  confidence DECIMAL(5,2),
  source VARCHAR(100),
  first_seen TIMESTAMPTZ,
  last_seen TIMESTAMPTZ,
  enrichment_data JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Audit Log (immutable)
CREATE TABLE audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  action VARCHAR(100) NOT NULL,
  resource_type VARCHAR(50),
  resource_id UUID,
  details JSONB,
  ip_address INET,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## Environment Variables

```env
# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/forensight
REDIS_URL=redis://localhost:6379

# Auth
JWT_SECRET=your-secret-key
JWT_EXPIRY=15m
REFRESH_TOKEN_EXPIRY=7d

# Storage
S3_BUCKET=forensight-evidence
S3_REGION=us-east-1
S3_ACCESS_KEY=xxx
S3_SECRET_KEY=xxx

# AI/ML
AI_ENGINE_URL=http://localhost:8000
OPENAI_API_KEY=xxx  # For LLM Copilot

# Threat Intel Feeds
VIRUSTOTAL_API_KEY=xxx
ABUSEIPDB_API_KEY=xxx
MISP_URL=https://misp.internal
MISP_API_KEY=xxx

# Elasticsearch
ELASTICSEARCH_URL=http://localhost:9200

# Message Queue
RABBITMQ_URL=amqp://localhost:5672

# App
NODE_ENV=production
PORT=3001
CORS_ORIGIN=https://forensight.io
```

---

## Security Requirements

- **E2E Encryption**: All data in transit (TLS 1.3) and at rest (AES-256)
- **RBAC**: Role-based access control (Admin, Analyst, Viewer)
- **Audit Logging**: Every action logged immutably
- **Chain of Custody**: SHA-256 hashing + timestamping for all evidence
- **Rate Limiting**: API rate limiting per user/IP
- **Input Validation**: Zod/Joi schema validation on all endpoints
- **CORS**: Strict origin whitelisting
- **CSP**: Content Security Policy headers
- **SOC2/ISO 27001**: Compliance-ready architecture

---

## Deployment Options

| Mode | Description |
|------|-------------|
| **SaaS** | Multi-tenant cloud deployment (AWS/GCP/Azure) |
| **On-Premise** | Docker Compose / Kubernetes on customer infrastructure |
| **Air-Gapped** | Fully offline appliance for SCIF/classified environments |

---

## Getting Started

```bash
# Clone the repository
git clone https://github.com/forensight/forensight-backend.git
cd forensight-backend

# Install dependencies
npm install

# Set up environment
cp .env.example .env

# Run database migrations
npm run db:migrate

# Start development server
npm run dev

# Start AI engine (Python)
cd ai-engine
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

---

## Architecture Diagram

```
┌─────────────────────────────────────────────┐
│              Frontend (React)                │
│         ForenSight Dashboard UI              │
└──────────────────┬──────────────────────────┘
                   │ HTTPS/WSS
┌──────────────────▼──────────────────────────┐
│              API Gateway                     │
│         (Express/Fastify + JWT)              │
├──────────┬───────┬────────┬─────────────────┤
│ Auth     │ Cases │ Alerts │ Reports         │
│ Service  │ Mgmt  │ Engine │ Generator       │
└────┬─────┴───┬───┴────┬───┴──────┬──────────┘
     │         │        │          │
┌────▼─────────▼────────▼──────────▼──────────┐
│         PostgreSQL + Redis + S3              │
│    (Users, Cases, Evidence, Audit Logs)      │
└──────────────────┬──────────────────────────┘
                   │
┌──────────────────▼──────────────────────────┐
│        AI/ML Engine (Python FastAPI)         │
│  Anomaly Detection │ Timeline │ LLM Copilot │
└──────────────────┬──────────────────────────┘
                   │
┌──────────────────▼──────────────────────────┐
│     Elasticsearch + Threat Intel Feeds       │
│   (Log Indexing, IOC Matching, MITRE Map)    │
└─────────────────────────────────────────────┘
```
