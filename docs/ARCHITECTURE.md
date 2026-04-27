# SafeVault Architecture Documentation

## System Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                     CLIENT LAYER                            │
├─────────────────────────────────────────────────────────────┤
│  • HTML Forms (register.html, login.html)                   │
│  • Client-side Validation (form-validation.js)              │
│  • Dashboard (dashboard.html)                               │
│  • LocalStorage Token Management                            │
└─────────────────────────────────────────────────────────────┘
                           ↕ HTTP(S) / JSON
┌─────────────────────────────────────────────────────────────┐
│                   EXPRESS SERVER LAYER                      │
├─────────────────────────────────────────────────────────────┤
│  Route Handlers                                             │
│  ├── /api/register      (POST)                             │
│  ├── /api/login         (POST)                             │
│  ├── /api/profile       (GET) - Protected                  │
│  ├── /api/search/users  (GET) - Protected                  │
│  └── /api/admin/users   (GET) - Admin Only                 │
│                                                             │
│  Middleware Stack                                           │
│  ├── Helmet.js (Security Headers)                          │
│  ├── Rate Limiting                                          │
│  ├── Authentication Check                                   │
│  ├── Authorization Check                                    │
│  └── Error Handling                                         │
└─────────────────────────────────────────────────────────────┘
                           ↕ Service Layer
┌─────────────────────────────────────────────────────────────┐
│                   SERVICE LAYER                             │
├─────────────────────────────────────────────────────────────┤
│  AuthenticationService                                      │
│  ├── hashPassword()        - Bcrypt hashing                │
│  ├── verifyPassword()      - Secure verification            │
│  ├── generateToken()       - JWT token creation             │
│  ├── verifyToken()         - Token validation               │
│  ├── authenticate()        - Login logic                    │
│  ├── register()            - Registration logic             │
│  └── changePassword()      - Password update                │
│                                                             │
│  AuthorizationService                                       │
│  ├── hasPermission()       - Permission checking            │
│  ├── hasAllPermissions()   - Multiple permissions           │
│  ├── hasAnyPermission()    - OR permissions                 │
│  ├── canAccessOwnResource()- Ownership validation           │
│  ├── requireAuth()         - Auth middleware                │
│  ├── requireRole()         - Role middleware                │
│  └── requirePermission()   - Permission middleware          │
│                                                             │
│  InputValidator                                            │
│  ├── validateUsername()    - Username validation            │
│  ├── validateEmail()       - Email validation               │
│  ├── validatePassword()    - Password validation            │
│  ├── validateSearchQuery() - Search validation              │
│  ├── sanitizeString()      - XSS prevention                 │
│  ├── sanitizeSqlInput()    - SQL safety layer               │
│  └── validateLength()      - Length constraints             │
└─────────────────────────────────────────────────────────────┘
                           ↕ Data Layer
┌─────────────────────────────────────────────────────────────┐
│                   DATABASE LAYER                            │
├─────────────────────────────────────────────────────────────┤
│  Database Module                                            │
│  ├── initialize()          - Setup database                 │
│  ├── getUserByUsername()   - Parameterized query            │
│  ├── getUserByEmail()      - Parameterized query            │
│  ├── getUserById()         - Parameterized query            │
│  ├── createUser()          - Parameterized insert           │
│  ├── updateUser()          - Parameterized update           │
│  ├── searchUsers()         - Parameterized search           │
│  ├── logAuditEvent()       - Audit trail                    │
│  └── getAllRoles()         - Role retrieval                 │
│                                                             │
│  SQLite Database                                            │
│  ├── roles table           - User roles                     │
│  ├── users table           - User accounts                  │
│  ├── audit_logs table      - Activity logs                  │
│  └── user_profiles table   - User profile data              │
└─────────────────────────────────────────────────────────────┘
```

## Data Flow Diagrams

### Registration Flow
```
┌─────────┐
│ Register│
│  Form   │
└────┬────┘
     │ POST /api/register
     ↓
┌─────────────────────────────┐
│ Server Receives             │
│ username, email, password   │
└────┬────────────────────────┘
     │
     ├→ InputValidator.validateUsername()
     │  └→ Check format, length, characters
     │
     ├→ InputValidator.validateEmail()
     │  └→ Validate email format
     │
     ├→ InputValidator.validatePassword()
     │  └→ Check strength requirements
     │
     ├→ Database.getUserByUsername()
     │  └→ Check if user exists
     │
     ├→ Database.getUserByEmail()
     │  └→ Check if email exists
     │
     ├→ AuthenticationService.hashPassword()
     │  └→ Bcrypt hashing (12 rounds)
     │
     └→ Database.createUser()
        └→ Parameterized INSERT query
        
┌─────────────────────────┐
│ Send Success Response   │
│ with Redirect           │
└────────────┬────────────┘
             ↓
        [/login.html]
```

### Login Flow
```
┌─────────┐
│ Login   │
│ Form    │
└────┬────┘
     │ POST /api/login
     ↓
┌────────────────────────────────┐
│ Server Receives                 │
│ username, password              │
└────┬───────────────────────────┘
     │
     ├→ Database.getUserByUsername()
     │  └→ Parameterized SELECT query
     │
     ├→ AuthenticationService.verifyPassword()
     │  └→ Bcrypt comparison (timing-safe)
     │
     ├→ AuthenticationService.generateToken()
     │  ├→ Create JWT payload
     │  ├→ Sign with secret key
     │  └→ Return token
     │
     └→ Database.logAuditEvent()
        └→ Log successful login
        
┌──────────────────────────┐
│ Send Token to Client     │
│ Store in LocalStorage    │
└────────────┬─────────────┘
             ↓
      [/dashboard.html]
      
┌──────────────────────────┐
│ Include Token in         │
│ Future API Requests      │
│ Authorization: Bearer... │
└──────────────────────────┘
```

### Protected Request Flow
```
┌────────────────────┐
│ Client Request     │
│ GET /api/profile   │
│ + Bearer Token     │
└────────┬───────────┘
         │
         ↓
┌─────────────────────────────┐
│ AuthorizationService        │
│ .requireAuth() Middleware   │
└────┬────────────────────────┘
     │
     ├→ Extract token from header
     │
     ├→ AuthenticationService.verifyToken()
     │  ├→ Verify signature
     │  ├→ Check expiration
     │  └→ Decode payload
     │
     ├→ Attach user to req.user
     │
     └→ Call next middleware/handler
     
┌──────────────────────────────┐
│ Route Handler Executes        │
│ GET /api/profile              │
└────┬─────────────────────────┘
     │
     ├→ Database.getUserById(req.user.userId)
     │  └→ Parameterized query
     │
     ├→ Remove sensitive fields
     │  └→ password_hash not sent
     │
     └→ Database.logAuditEvent()
        └→ Log profile access
        
┌────────────────────┐
│ Send User Profile  │
│ to Client          │
└────────────────────┘
```

## Component Responsibilities

### Client Layer
- **HTML Forms**: User input interface with client-side validation
- **JavaScript Validation**: Real-time feedback before server submission
- **LocalStorage**: Secure token persistence
- **Dashboard**: User interface after authentication

### Authentication Service
- **Password Hashing**: Convert plaintext to bcrypt hash
- **Password Verification**: Compare plaintext with hash (timing-safe)
- **Token Generation**: Create JWT with user claims
- **Token Verification**: Validate and decode JWT
- **User Registration**: Validate and create user account
- **User Authentication**: Verify credentials and return token

### Authorization Service
- **Permission Checking**: Verify user has required permission
- **Role Assignment**: Determine user's role
- **Access Control**: Middleware to protect routes
- **Ownership Validation**: Ensure user owns accessed resource

### Input Validator
- **Username Validation**: Whitelist alphanumeric, _, -
- **Email Validation**: RFC-compliant email format
- **Password Validation**: Strength requirements
- **String Sanitization**: XSS prevention via HTML escaping
- **SQL Sanitization**: Additional SQL safety layer
- **Length Validation**: Prevent buffer overflow attacks

### Database Module
- **Connection Management**: SQLite connection and initialization
- **Parameterized Queries**: Prevent SQL injection
- **Schema Initialization**: Create tables and indexes
- **CRUD Operations**: Create, Read, Update, Delete
- **Audit Logging**: Track all significant actions
- **Foreign Keys**: Enforce referential integrity

## Security Layers

```
┌─────────────────────────────────────────────┐
│ Layer 1: Transport Security (HTTPS/TLS)    │
│ Encrypts data in transit                   │
└─────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────┐
│ Layer 2: Input Validation                  │
│ Whitelist-based validation on server       │
└─────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────┐
│ Layer 3: Authentication                    │
│ Verify user identity via bcrypt & JWT      │
└─────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────┐
│ Layer 4: Authorization                     │
│ Check permissions via RBAC                 │
└─────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────┐
│ Layer 5: Data Protection                   │
│ Parameterized queries, escaping             │
└─────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────┐
│ Layer 6: Output Encoding                   │
│ XSS prevention, sanitization                │
└─────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────┐
│ Layer 7: Logging & Monitoring               │
│ Audit trail for incident response           │
└─────────────────────────────────────────────┘
```

## Deployment Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Client Devices                       │
│              (Web Browsers, Mobile Apps)                │
└───────────────────┬─────────────────────────────────────┘
                    │ HTTPS/TLS
┌───────────────────▼─────────────────────────────────────┐
│             Web Application Firewall (WAF)              │
│         (Optional, for production deployment)          │
└───────────────────┬─────────────────────────────────────┘
                    │ HTTP(S)
┌───────────────────▼─────────────────────────────────────┐
│         Load Balancer (Optional, for scaling)           │
└───────────────────┬─────────────────────────────────────┘
                    │
        ┌───────────┼───────────┐
        │           │           │
┌───────▼──┐  ┌────▼───┐  ┌───▼────┐
│ Instance │  │Instance│  │Instance│
│    1     │  │   2    │  │   3    │
└──────────┘  └────────┘  └────────┘
        │           │           │
        └───────────┬───────────┘
                    │
┌───────────────────▼─────────────────────────────────────┐
│             Shared Database Cluster                     │
│              (SQLite or PostgreSQL)                     │
└─────────────────────────────────────────────────────────┘
```

## Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Frontend | HTML5, CSS3, Vanilla JS | User interface |
| Backend | Node.js, Express.js | Server framework |
| Database | SQLite | Data persistence |
| Auth | JWT, bcryptjs | Authentication |
| Security | Helmet.js, express-rate-limit | Security headers, rate limiting |
| Validation | validator, custom logic | Input validation |
| Testing | Mocha, Chai | Test framework |
| Process Manager | Node.js native | Running application |

## Scalability Considerations

### Horizontal Scaling
- Use load balancer for multiple instances
- Implement session sharing via Redis
- Centralize database (PostgreSQL recommended for production)

### Vertical Scaling
- Optimize database queries (indexing)
- Implement caching layer (Redis)
- Optimize assets (compression, minification)

### Database Optimization
- Connection pooling
- Query optimization with indexes
- Archive old audit logs

## Monitoring & Maintenance

### Key Metrics to Monitor
- Request response time
- Error rate (5xx responses)
- Authentication success/failure rate
- Database query performance
- System resource usage (CPU, memory, disk)

### Logging Strategy
- Application logs: All errors and warnings
- Audit logs: User actions and security events
- Access logs: All HTTP requests
- Security logs: Failed authentications, unauthorized access

### Maintenance Tasks
- Database optimization and cleanup
- Security updates for dependencies
- Certificate renewal for HTTPS
- Backup verification
- Log archival

---

**Architecture Version**: 1.0
**Last Updated**: 2026-04-27
