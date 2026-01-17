# Event-Driven Notification System

## 📋 Project Overview

A production-ready, scalable **Event-Driven Notification System** built with Node.js that demonstrates modern microservices architecture patterns. The system uses RabbitMQ for message queuing, PostgreSQL for persistent storage, and Resend API for email delivery. It implements clean architecture principles including Service/Repository pattern, Handler Registry (Strategy Pattern), middleware-based validation, and centralized configuration management.

---

## 🎯 Project Template Format

### 1. Project Title
**Event-Driven Notification System**

### 2. Description
A production-ready full-stack notification service that leverages event-driven architecture to handle asynchronous notification delivery at scale. Built with Node.js, Express, RabbitMQ, PostgreSQL, and Resend API, this system demonstrates enterprise-grade patterns including idempotent message processing, dead letter queues (DLQ), automatic retry mechanisms, and clean separation of concerns. The architecture supports multiple notification channels (currently email, extensible to SMS, push notifications, etc.) and ensures reliable message delivery with comprehensive error handling and logging.

### 3. Technologies Used
- **Backend Framework**: Node.js, Express.js
- **Message Queue**: RabbitMQ (with Dead Letter Queue)
- **Database**: PostgreSQL
- **Email Service**: Resend API
- **Validation**: Joi
- **Containerization**: Docker, Docker Compose
- **Other**: UUID, dotenv, amqplib, pg (node-postgres)

### 4. GitHub/Live Link
*(Add your repository URL here)*
- GitHub: `https://github.com/YourUsername/Event-Driven-Notification-System`
- Live Demo: *(if deployed)*

### 5. Key Highlights
- **Scalable Event-Driven Architecture** with RabbitMQ message queue and worker-based processing
- **Production-Ready Patterns** including Service/Repository pattern, Handler Registry, and centralized configuration
- **Robust Error Handling** with automatic retry mechanism (max 3 retries), Dead Letter Queue (DLQ), and idempotent processing
- **Clean Code Architecture** with middleware validation, schema-based request validation using Joi, and comprehensive logging

---

## 🏗️ System Architecture

### High-Level Architecture Diagram

```mermaid
graph TB
    subgraph "Client Layer"
        CLIENT[Client/API Consumer]
    end
    
    subgraph "API Service"
        API[Express API Server<br/>Port: 3000]
        ROUTES[Event Routes<br/>/events]
        MIDDLEWARE[Validation Middleware<br/>Joi Schema]
        CONTROLLER[Event Controller]
        SERVICE[Event Service]
    end
    
    subgraph "Message Queue Layer"
        RABBITMQ[RabbitMQ Server<br/>Port: 5672, 15672]
        MAIN_QUEUE[notification.main<br/>Main Queue]
        DLX[notification.dlx<br/>Dead Letter Exchange]
        DLQ[notification.dlq<br/>Dead Letter Queue]
    end
    
    subgraph "Worker Service"
        WORKER[Worker Consumer]
        REGISTRY[Handler Registry<br/>Strategy Pattern]
        EMAIL_HANDLER[Email Handler<br/>Resend API]
    end
    
    subgraph "Data Layer"
        POSTGRES[(PostgreSQL Database<br/>Port: 5432)]
        EVENTS_TABLE[events table]
        LOGS_TABLE[notification_logs table]
    end
    
    subgraph "External Services"
        RESEND[Resend Email API]
    end
    
    CLIENT -->|POST /events| API
    API --> ROUTES
    ROUTES --> MIDDLEWARE
    MIDDLEWARE -->|Validate| CONTROLLER
    CONTROLLER --> SERVICE
    SERVICE -->|1. Save Event| POSTGRES
    SERVICE -->|2. Publish Message| MAIN_QUEUE
    MAIN_QUEUE --> RABBITMQ
    
    RABBITMQ --> WORKER
    WORKER -->|Check Idempotency| EVENTS_TABLE
    WORKER --> REGISTRY
    REGISTRY --> EMAIL_HANDLER
    EMAIL_HANDLER -->|Send Email| RESEND
    WORKER -->|Log Success/Failure| LOGS_TABLE
    WORKER -->|Update Status| EVENTS_TABLE
    
    MAIN_QUEUE -.->|Max Retries Exceeded| DLX
    DLX --> DLQ
    
    POSTGRES --> EVENTS_TABLE
    POSTGRES --> LOGS_TABLE
    
    style API fill:#4CAF50
    style WORKER fill:#2196F3
    style RABBITMQ fill:#FF9800
    style POSTGRES fill:#9C27B0
    style RESEND fill:#F44336
```

---

## 🔄 Workflow Diagram

### Complete Event Processing Flow

```mermaid
sequenceDiagram
    participant Client
    participant API as API Server
    participant Validator as Joi Validator
    participant Controller
    participant Service
    participant DB as PostgreSQL
    participant Queue as RabbitMQ
    participant Worker
    participant Handler as Email Handler
    participant Resend as Resend API
    
    Client->>API: POST /events (event data)
    API->>Validator: Validate request body
    
    alt Validation Fails
        Validator-->>Client: 400 Bad Request
    else Validation Success
        Validator->>Controller: Pass validated data
        Controller->>Service: createEventEntry()
        
        Service->>DB: INSERT event (status: PENDING)
        DB-->>Service: Event saved
        
        Service->>Queue: Publish to notification.main
        Queue-->>Service: Message queued
        
        Service-->>Controller: Event created
        Controller-->>Client: 202 Accepted (eventId)
        
        Note over Queue,Worker: Asynchronous Processing
        
        Queue->>Worker: Consume message
        Worker->>DB: Check if already processed
        
        alt Already Completed
            Worker->>Queue: ACK (skip processing)
        else Not Processed
            Worker->>Handler: Process via Registry
            Handler->>Resend: Send email
            
            alt Email Success
                Resend-->>Handler: Email sent
                Handler-->>Worker: Success
                Worker->>DB: INSERT notification_log (SUCCESS)
                Worker->>DB: UPDATE event (status: COMPLETED)
                Worker->>Queue: ACK message
            else Email Fails
                Resend-->>Handler: Error
                Handler-->>Worker: Failure
                Worker->>DB: INSERT notification_log (FAILED)
                Worker->>DB: Check retry_count
                
                alt Retry Count < 3
                    Worker->>DB: INCREMENT retry_count
                    Worker->>Queue: NACK (requeue with delay)
                else Max Retries Reached
                    Worker->>DB: UPDATE event (status: FAILED)
                    Worker->>Queue: NACK (send to DLQ)
                end
            end
        end
    end
```

---

## 📁 Project Structure

```
Event-Driven-Notification-System/
├── api/                          # API Service
│   ├── controllers/
│   │   └── eventController.js    # Handles HTTP requests
│   ├── middleware/
│   │   └── validate.js           # Joi validation middleware
│   ├── routes/
│   │   └── events.js             # API route definitions
│   ├── schemas/
│   │   └── eventSchema.js        # Joi validation schemas
│   ├── services/
│   │   └── eventService.js       # Business logic layer
│   └── server.js                 # Express server entry point
│
├── worker/                       # Worker Service
│   ├── handlers/
│   │   └── email.js              # Email notification handler
│   └── consumer.js               # RabbitMQ consumer
│
├── config/
│   └── config.js                 # Centralized configuration
│
├── db/
│   └── postgres.js               # PostgreSQL connection pool
│
├── queue/
│   └── rabbitmq.js               # RabbitMQ connection & utilities
│
├── scripts/
│   └── clear-all.js              # Database cleanup utility
│
├── .env                          # Environment variables
├── .gitignore
├── docker-compose.yml            # Docker services configuration
├── package.json
└── PROJECT_DOCUMENTATION.md      # This file
```

---

## 🗄️ Database Schema

### Events Table
```sql
CREATE TABLE events (
    event_id UUID PRIMARY KEY,
    type VARCHAR(50) NOT NULL,
    source VARCHAR(100) NOT NULL,
    action VARCHAR(100) NOT NULL,
    payload JSONB,
    status VARCHAR(20) DEFAULT 'PENDING',
    retry_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

### Notification Logs Table
```sql
CREATE TABLE notification_logs (
    log_id SERIAL PRIMARY KEY,
    event_id UUID REFERENCES events(event_id),
    channel VARCHAR(20) NOT NULL,
    status VARCHAR(20) NOT NULL,
    error_message TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v16+)
- Docker & Docker Compose
- PostgreSQL (or use Docker)
- RabbitMQ (or use Docker)

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/YourUsername/Event-Driven-Notification-System.git
cd Event-Driven-Notification-System
```

2. **Install dependencies**
```bash
npm install
```

3. **Configure environment variables**
Create a `.env` file in the root directory:
```env
PORT=3000

# Database Config
DB_USER=postgres
DB_HOST=localhost
DB_NAME=notification_service
DB_PASSWORD=admin
DB_PORT=5432

# RabbitMQ Config
RABBITMQ_URL=amqp://guest:guest@localhost:5672

# Resend API Key
RESEND_API_KEY=your_resend_api_key_here
```

4. **Start services with Docker**
```bash
docker-compose up -d
```

This will start:
- PostgreSQL on port `5432`
- RabbitMQ on ports `5672` (AMQP) and `15672` (Management UI)

5. **Run database migrations**
```bash
# Connect to PostgreSQL and run the migration script
# Or use the init.sql in docker-entrypoint-initdb.d
```

6. **Start the API server**
```bash
npm start
```

7. **Start the Worker (in a separate terminal)**
```bash
node worker/consumer.js
```

---

## 📡 API Usage

### Create Event Endpoint

**Endpoint:** `POST /events`

**Request Body:**
```json
{
  "type": "user",
  "source": "auth-service",
  "action": "user.registered",
  "data": {
    "email": "user@example.com",
    "username": "johndoe"
  },
  "deliveryTargets": ["email"]
}
```

**Success Response (202 Accepted):**
```json
{
  "message": "Event accepted and queued",
  "eventId": "550e8400-e29b-41d4-a716-446655440000"
}
```

**Error Response (400 Bad Request):**
```json
{
  "status": "error",
  "message": "\"deliveryTargets\" is required"
}
```

### Example cURL Request
```bash
curl -X POST http://localhost:3000/events \
  -H "Content-Type: application/json" \
  -d '{
    "type": "user",
    "source": "auth-service",
    "action": "user.registered",
    "data": {
      "email": "test@example.com"
    },
    "deliveryTargets": ["email"]
  }'
```

---

## 🔧 Key Features Explained

### 1. **Event-Driven Architecture**
- Decouples API from notification processing
- Enables horizontal scaling of workers
- Non-blocking API responses (202 Accepted)

### 2. **Idempotent Processing**
- Checks event status before processing
- Prevents duplicate notifications
- Safe for message redelivery

### 3. **Retry Mechanism**
- Automatic retry with exponential backoff
- Configurable max retries (default: 3)
- Retry delay: `3000ms * retry_count`

### 4. **Dead Letter Queue (DLQ)**
- Failed messages after max retries go to DLQ
- Prevents message loss
- Enables manual inspection and recovery

### 5. **Handler Registry Pattern**
- Extensible notification channels
- Easy to add SMS, Push, Slack handlers
- Strategy pattern implementation

### 6. **Clean Architecture**
- **Controller**: HTTP request handling
- **Service**: Business logic
- **Repository**: Database operations (via pool)
- **Middleware**: Cross-cutting concerns (validation)

### 7. **Centralized Configuration**
- Single source of truth for config
- Environment-based settings
- No magic strings in code

---

## 🧪 Testing

### Manual Testing with Postman

1. **Start all services** (API + Worker + Docker)
2. **Send POST request** to `http://localhost:3000/events`
3. **Check logs** in both API and Worker terminals
4. **Verify email** delivery via Resend dashboard
5. **Check database** for event status and logs

### RabbitMQ Management UI
- Access at `http://localhost:15672`
- Login: `guest` / `guest`
- Monitor queues, messages, and exchanges

---

## 📊 Monitoring & Logging

### Console Logs
- ✅ Success indicators
- ❌ Error indicators
- 📥 Message received
- 📡 Email sending
- 🔄 Retry attempts
- ⛔ Max retries reached

### Database Logs
Query `notification_logs` table:
```sql
SELECT * FROM notification_logs WHERE event_id = 'your-event-id';
```

Query event status:
```sql
SELECT event_id, status, retry_count, created_at 
FROM events 
ORDER BY created_at DESC;
```

---

## 🔐 Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | API server port | `3000` |
| `DB_USER` | PostgreSQL username | `postgres` |
| `DB_HOST` | PostgreSQL host | `localhost` |
| `DB_NAME` | Database name | `notification_service` |
| `DB_PASSWORD` | Database password | `admin` |
| `DB_PORT` | PostgreSQL port | `5432` |
| `RABBITMQ_URL` | RabbitMQ connection URL | `amqp://guest:guest@localhost:5672` |
| `RESEND_API_KEY` | Resend API key | *(required)* |

---

## 🎨 Design Patterns Used

1. **Service/Repository Pattern** - Separation of business logic and data access
2. **Strategy Pattern** - Handler Registry for notification channels
3. **Middleware Pattern** - Request validation and error handling
4. **Singleton Pattern** - Database and queue connections
5. **Producer-Consumer Pattern** - API produces, Worker consumes

---

## 🚦 Future Enhancements

- [ ] Add SMS handler (Twilio integration)
- [ ] Add Push notification handler (Firebase)
- [ ] Implement rate limiting
- [ ] Add authentication & authorization
- [ ] Create admin dashboard for monitoring
- [ ] Add unit and integration tests
- [ ] Implement circuit breaker pattern
- [ ] Add metrics and observability (Prometheus/Grafana)
- [ ] Support for scheduled notifications
- [ ] Template-based notification content

---

## 📝 License

ISC

---

## 👤 Author

**Varun Mendre**
- GitHub: [@VarunMendre](https://github.com/VarunMendre)
- Email: varunmm0404@gmail.com

---

## 🙏 Acknowledgments

- Built as a learning project to demonstrate event-driven architecture
- Inspired by real-world microservices patterns
- Uses best practices from Node.js and distributed systems communities

---

## 📚 Additional Resources

- [RabbitMQ Documentation](https://www.rabbitmq.com/documentation.html)
- [Resend API Docs](https://resend.com/docs)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Express.js Guide](https://expressjs.com/en/guide/routing.html)
- [Joi Validation](https://joi.dev/api/)

---

**Last Updated:** January 2026
