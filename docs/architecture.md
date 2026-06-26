# System Architecture

## Overview

PersonaPlex Live Talking AI is a real-time speech-to-speech conversational system that enables natural voice interactions with customizable AI personas.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              CLIENT LAYER                                   │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │                    React Frontend (Vercel/CloudFront)                │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌───────────┐  │  │
│  │  │ Audio Input  │  │ WebSocket   │  │   UI/UX     │  │  State    │  │  │
│  │  │ (Microphone) │  │  Client     │  │  Components │  │  Manager  │  │  │
│  │  └──────┬──────┘  └──────┬──────┘  └─────────────┘  └───────────┘  │  │
│  │         │                │                                           │  │
│  └─────────┼────────────────┼───────────────────────────────────────────┘  │
│            │                │                                               │
└────────────┼────────────────┼───────────────────────────────────────────────┘
             │                │
             ▼                ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                            API GATEWAY LAYER                                │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │                    AWS ALB / API Gateway                             │  │
│  │                    (SSL Termination, Rate Limiting)                  │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
             │                │
             ▼                ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           APPLICATION LAYER                                 │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │                    FastAPI Backend (ECS Fargate)                     │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌───────────┐  │  │
│  │  │ REST API    │  │ WebSocket   │  │  Auth       │  │  Session  │  │  │
│  │  │ Endpoints   │  │  Handler    │  │  Service    │  │  Manager  │  │  │
│  │  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘  └───────────┘  │  │
│  │         │                │                │                          │  │
│  └─────────┼────────────────┼────────────────┼──────────────────────────┘  │
│            │                │                │                               │
└────────────┼────────────────┼────────────────┼───────────────────────────────┘
             │                │                │
             ▼                ▼                ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           MODEL LAYER                                        │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │                    PersonaPlex Service (GPU Instance)                │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌───────────┐  │  │
│  │  │ Mimi Encoder│  │  Temporal   │  │   Depth     │  │ Mimi      │  │  │
│  │  │ (ConvNet+   │  │  Transformer│  │ Transformer │  │ Decoder   │  │  │
│  │  │  Transformer)│ │             │  │             │  │           │  │  │
│  │  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘  └──────┬────┘  │  │
│  │         │                │                │                │         │  │
│  │         └────────────────┼────────────────┼────────────────┘         │  │
│  │                          │                │                          │  │
│  │                          ▼                ▼                          │  │
│  │                    ┌─────────────────────────────┐                   │  │
│  │                    │     Helium LLM (7B)         │                   │  │
│  │                    │   (Full-Duplex Processing)   │                   │  │
│  │                    └─────────────────────────────┘                   │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
             │                │                │
             ▼                ▼                ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           DATA LAYER                                         │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │                    PostgreSQL (RDS)                                  │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌───────────┐  │  │
│  │  │   Users     │  │Conversations│  │  Messages   │  │   Voice   │  │  │
│  │  │   Table     │  │   Table     │  │   Table     │  │  Presets  │  │  │
│  │  └─────────────┘  └─────────────┘  └─────────────┘  └───────────┘  │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │                    Redis (ElastiCache)                               │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                  │  │
│  │  │   Session   │  │   Rate      │  │   Audio     │                  │  │
│  │  │   Cache     │  │  Limiting   │  │   Cache     │                  │  │
│  │  └─────────────┘  └─────────────┘  └─────────────┘                  │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
             │                │                │
             ▼                ▼                ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         INFRASTRUCTURE LAYER                                 │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │                    AWS Cloud                                         │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌───────────┐  │  │
│  │  │   VPC       │  │  Security   │  │   CloudWatch│  │  Route53  │  │  │
│  │  │  (Private)  │  │   Groups    │  │   Metrics   │  │   DNS     │  │  │
│  │  └─────────────┘  └─────────────┘  └─────────────┘  └───────────┘  │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Data Flow

### Voice Conversation Flow

```
┌─────────┐    ┌─────────┐    ┌─────────┐    ┌─────────┐    ┌─────────┐
│  User   │    │ Browser │    │ Backend │    │PersonaPlex│   │Database │
│  Speaks │───▶│ Records │───▶│ Receives│───▶│ Processes│───▶│ Stores  │
└─────────┘    │ Audio   │    │ via WS  │    │ Audio    │    │ Messages│
               └─────────┘    └─────────┘    └─────────┘    └─────────┘
                    │              │              │              │
                    │              │              │              │
                    ▼              ▼              ▼              ▼
               ┌─────────┐    ┌─────────┐    ┌─────────┐    ┌─────────┐
               │ Base64  │    │ Forward │    │ Generate│    │ Return  │
               │ Encode  │───▶│ to GPU  │───▶│ Response│───▶│ to User │
               └─────────┘    └─────────┘    └─────────┘    └─────────┘
```

## Key Components

### 1. Frontend (React + TypeScript)
- **Audio Recording**: Web Audio API with MediaRecorder
- **WebSocket Client**: Real-time bidirectional communication
- **State Management**: React Context + Hooks
- **UI Framework**: Tailwind CSS with glass morphism design

### 2. Backend (FastAPI + Python)
- **REST API**: User authentication, conversation management
- **WebSocket Handler**: Real-time audio streaming
- **Session Management**: User context and voice configuration
- **Database ORM**: SQLAlchemy with async support

### 3. PersonaPlex Service
- **Model**: NVIDIA PersonaPlex 7B (full-duplex speech-to-speech)
- **Architecture**: Mimi encoder/decoder + Temporal/Depth transformers + Helium LLM
- **Audio Processing**: 24kHz sample rate, real-time streaming
- **Voice Cloning**: Zero-shot voice conditioning

### 4. Data Layer
- **PostgreSQL**: Persistent storage for users, conversations, messages
- **Redis**: Session caching, rate limiting, audio buffering

## Deployment Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        AWS Cloud                                 │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                    Route 53 (DNS)                         │   │
│  └──────────────────────────────────────────────────────────┘   │
│                           │                                      │
│                           ▼                                      │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                    CloudFront (CDN)                       │   │
│  │                    (Static Assets)                        │   │
│  └──────────────────────────────────────────────────────────┘   │
│                           │                                      │
│                           ▼                                      │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                    ALB (Load Balancer)                    │   │
│  │                    (SSL, Rate Limiting)                   │   │
│  └──────────────────────────────────────────────────────────┘   │
│                           │                                      │
│              ┌────────────┴────────────┐                         │
│              ▼                         ▼                         │
│  ┌─────────────────────┐  ┌─────────────────────┐               │
│  │   ECS Fargate       │  │   ECS Fargate       │               │
│  │   (FastAPI)         │  │   (FastAPI)         │               │
│  │   Port: 8000        │  │   Port: 8000        │               │
│  └─────────────────────┘  └─────────────────────┘               │
│              │                         │                         │
│              └────────────┬────────────┘                         │
│                           │                                      │
│              ┌────────────┴────────────┐                         │
│              ▼                         ▼                         │
│  ┌─────────────────────┐  ┌─────────────────────┐               │
│  │   RDS PostgreSQL    │  │   ElastiCache Redis │               │
│  │   (Primary + RO)    │  │   (Cluster)         │               │
│  └─────────────────────┘  └─────────────────────┘               │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                    EC2 GPU Instance                       │   │
│  │                    (PersonaPlex Model)                    │   │
│  │                    (g4dn.xlarge / p3.2xlarge)            │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

## Security Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      SECURITY LAYERS                             │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  Layer 1: Network Security                               │   │
│  │  - VPC with private subnets                              │   │
│  │  - Security groups with minimal ports                    │   │
│  │  - NACLs for additional protection                       │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  Layer 2: Application Security                           │   │
│  │  - JWT authentication                                    │   │
│  │  - Rate limiting (per user, per IP)                      │   │
│  │  - Input validation & sanitization                       │   │
│  │  - CORS configuration                                    │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  Layer 3: Data Security                                  │   │
│  │  - Encryption at rest (AES-256)                          │   │
│  │  - Encryption in transit (TLS 1.3)                       │   │
│  │  - Database field encryption                             │   │
│  │  - Secure secret management (AWS Secrets Manager)        │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  Layer 4: Monitoring & Compliance                        │   │
│  │  - CloudTrail for audit logging                          │   │
│  │  - GuardDuty for threat detection                        │   │
│  │  - CloudWatch alarms                                     │   │
│  │  - WAF for web application protection                    │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

## Scaling Strategy

### Horizontal Scaling
- **FastAPI**: Multiple ECS Fargate containers behind ALB
- **Database**: Read replicas for query distribution
- **Redis**: Cluster mode for horizontal scaling

### Vertical Scaling
- **GPU Instances**: Upgrade g4dn.xlarge → g4dn.2xlarge → p3.2xlarge
- **Database**: Increase RDS instance size
- **Redis**: Increase ElastiCache node size

### Auto Scaling Configuration
- **ECS**: Scale based on CPU/memory utilization (70% target)
- **RDS**: Enable auto scaling for read replicas
- **GPU**: Manual scaling based on demand

## Performance Metrics

| Metric | Target | Measurement |
|--------|--------|-------------|
| Voice Latency | < 200ms | End-to-end speech processing |
| WebSocket Latency | < 50ms | Message round-trip time |
| API Response Time | < 100ms | REST endpoint response |
| Concurrent Users | 1000+ | Simultaneous connections |
| Audio Quality | 24kHz | Sample rate |
| Uptime | 99.9% | Monthly availability |
