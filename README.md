# SafeVault - Secure Web Application

## Project Overview

SafeVault is a comprehensive secure web application designed to manage sensitive data with enterprise-grade security measures. This project demonstrates secure coding practices, secure authentication and authorization, and vulnerability remediation.

The application was developed through three progressive activities:

1. **Activity 1**: Writing Secure Code - Input validation and SQL injection prevention
2. **Activity 2**: Authentication and Authorization - Implementing RBAC
3. **Activity 3**: Debugging and Resolving Security Issues - Identifying and fixing vulnerabilities

## Table of Contents

- [Features](#features)
- [Security Measures](#security-measures)
- [Project Structure](#project-structure)
- [Installation](#installation)
- [Testing](#testing)
- [API Endpoints](#api-endpoints)
- [Security Documentation](#security-documentation)

## Features

### Activity 1: Secure Code Foundation
- ✅ **Input Validation**: Comprehensive validation for usernames, emails, passwords
- ✅ **SQL Injection Prevention**: Parameterized queries using SQLite with placeholders
- ✅ **XSS Prevention**: Input sanitization and HTML escaping
- ✅ **Data Integrity**: Strong type checking and constraint enforcement
- ✅ **Secure Database Operations**: All queries use parameterized statements

### Activity 2: Authentication & Authorization
- ✅ **Password Security**: Bcrypt hashing with 12 salt rounds
- ✅ **JWT Authentication**: Token-based authentication with expiration
- ✅ **Role-Based Access Control (RBAC)**: Three roles (admin, user, viewer)
- ✅ **Permission Management**: Fine-grained permission system
- ✅ **Session Management**: Secure session handling
- ✅ **Audit Logging**: Complete audit trail of user actions

### Activity 3: Security Hardening
- ✅ **Vulnerability Scanning**: Identified and fixed SQL injection risks
- ✅ **XSS Attack Prevention**: Multiple layers of XSS protection
- ✅ **Authentication Hardening**: Token validation and cryptographic security
- ✅ **Authorization Checks**: Prevents privilege escalation
- ✅ **Rate Limiting**: Brute force protection
- ✅ **Security Headers**: Helmet.js for HTTP security headers

## Security Measures

### 1. Input Validation (Activity 1)
- Whitelist-based validation for usernames
- Email format validation using validator library
- Strong password requirements:
  - Minimum 8 characters
  - Must include uppercase, lowercase, numbers, special characters
  - Maximum 128 characters to prevent DOS attacks
- XSS prevention through HTML escaping
- SQL injection prevention through parameterized queries

### 2. Authentication (Activity 2)
- Bcrypt password hashing with 12 salt rounds
- JWT tokens with 24-hour expiration
- Timing-attack resistant password verification
- Secure password change functionality
- Account status tracking (active/inactive)

### 3. Authorization (Activity 2)
- **Admin Role**: Full system access
  - View and manage all users
  - Access audit logs
  - Manage system settings
- **User Role**: Standard access
  - View own profile
  - Update own profile
  - Access main features
- **Viewer Role**: Read-only access
  - View dashboard
  - View reports

### 4. Database Security (Activity 1 & 3)
- All queries use parameterized statements with placeholders
- Foreign key constraints enabled
- Database indexes for performance
- Audit logging table for tracking all operations

### 5. Vulnerability Fixes (Activity 3)
- SQL injection prevention through parameterized queries
- XSS prevention through multiple sanitization layers
- CSRF protection through token validation
- Information disclosure prevention
- Timing attack resistance

## Project Structure

```
SafeVault/
├── src/
│   ├── app.js                          # Main Express application
│   ├── database/
│   │   └── Database.js                 # Database module with parameterized queries
│   ├── validators/
│   │   └── InputValidator.js           # Input validation module
│   ├── services/
│   │   ├── AuthenticationService.js    # Authentication logic
│   │   └── AuthorizationService.js     # RBAC implementation
├── public/
│   ├── register.html                   # Registration form
│   ├── login.html                      # Login form
│   └── js/
│       └── form-validation.js          # Client-side validation
├── tests/
│   ├── Activity1.test.js              # Input validation & SQL injection tests
│   ├── Activity2.test.js              # Authentication & RBAC tests
│   └── Activity3.test.js              # Vulnerability fix verification tests
├── database/
│   └── schema.sql                      # Database schema and initial data
├── docs/
│   ├── SECURITY.md                     # Security documentation
│   ├── ARCHITECTURE.md                 # Architecture overview
│   └── SETUP.md                        # Setup and installation guide
├── .env.example                        # Environment variables template
├── .gitignore                          # Git ignore file
├── package.json                        # Dependencies
└── README.md                           # This file
```

## Installation

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Setup Steps

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd SafeVault
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Create environment file**
   ```bash
   cp .env.example .env
   ```

4. **Configure environment variables** (Edit .env if needed)
   ```
   PORT=3000
   NODE_ENV=development
   DB_PATH=./database/safevault.db
   JWT_SECRET=your-secret-key-change-this-in-production
   SESSION_SECRET=your-session-secret-change-this-in-production
   ```

5. **Initialize database** (Automatic on first run)

6. **Start the application**
   ```bash
   npm start
   ```

   Or for development with auto-reload:
   ```bash
   npm run dev
   ```

7. **Access the application**
   - Open browser to `http://localhost:3000`
   - Visit `/register.html` to create an account
   - Visit `/login.html` to sign in

## Testing

### Run All Tests
```bash
npm test
```

### Run Specific Test Suite
```bash
# Activity 1 tests
npx mocha tests/Activity1.test.js

# Activity 2 tests
npx mocha tests/Activity2.test.js

# Activity 3 tests
npx mocha tests/Activity3.test.js
```

### Watch Mode (Auto-run on file changes)
```bash
npm run test:watch
```

### Test Coverage

**Activity 1 Tests** (20+ test cases)
- Username validation and XSS prevention
- Email validation
- Password validation
- SQL injection attack scenarios
- XSS attack scenarios
- Parameterized query security
- Data integrity checks

**Activity 2 Tests** (30+ test cases)
- Password hashing with bcrypt
- JWT token generation and validation
- User registration
- User authentication
- RBAC permission checking
- Role-based access control
- Resource access authorization

**Activity 3 Tests** (30+ test cases)
- SQL injection vulnerability fixes
- XSS vulnerability fixes
- Authentication hardening
- Authorization improvements
- Input validation bypasses
- Information disclosure prevention
- Complete security scenarios

## API Endpoints

### Public Endpoints
- `POST /api/register` - Register new user
- `POST /api/login` - User login
- `GET /api/health` - Health check

### Protected Endpoints (Requires JWT Token)
- `GET /api/profile` - Get user profile
- `POST /api/change-password` - Change password
- `GET /api/search/users` - Search users (with permission)

### Admin Endpoints (Requires Admin Role)
- `GET /api/admin/users` - List all users

## Security Documentation

See [SECURITY.md](./docs/SECURITY.md) for detailed security implementation details.

See [ARCHITECTURE.md](./docs/ARCHITECTURE.md) for system architecture overview.

See [SETUP.md](./docs/SETUP.md) for deployment and configuration guide.

## Key Security Implementations

### Parameterized Queries Example
```javascript
// ✅ SECURE - Uses parameterized query with placeholders
const query = 'SELECT * FROM users WHERE username = ? LIMIT 1';
db.get(query, [username], callback);

// ❌ VULNERABLE - String concatenation (DO NOT USE)
const query = `SELECT * FROM users WHERE username = '${username}' LIMIT 1`;
```

### Password Hashing Example
```javascript
// ✅ SECURE - Using bcrypt
const hashedPassword = await bcrypt.hash(plainPassword, 12);

// ❌ VULNERABLE - Plaintext or weak hashing (DO NOT USE)
const hashedPassword = plainPassword; // No hashing
```

### JWT Token Example
```javascript
// ✅ SECURE - Token-based authentication
const token = jwt.sign(payload, secret, { expiresIn: '24h' });

// ✅ SECURE - Token validation
const decoded = jwt.verify(token, secret);
```

### Input Validation Example
```javascript
// ✅ SECURE - Whitelist validation
if (!/^[a-zA-Z0-9_-]+$/.test(username)) {
    throw new Error('Invalid username');
}

// ❌ VULNERABLE - Blacklist validation (DO NOT USE)
if (username.includes("'; DROP")) {
    throw new Error('Suspicious input');
}
```

## Best Practices Implemented

1. **Defense in Depth**: Multiple layers of security
2. **Principle of Least Privilege**: Users have minimum required permissions
3. **Fail Securely**: Errors don't expose sensitive information
4. **Input Validation**: All inputs validated on both client and server
5. **Parameterized Queries**: All database queries use parameters
6. **Password Hashing**: Strong cryptographic hashing with bcrypt
7. **Rate Limiting**: Prevents brute force attacks
8. **Audit Logging**: All actions are logged
9. **Security Headers**: Helmet.js provides HTTP security headers
10. **Token Expiration**: JWT tokens expire after 24 hours

## Deployment Recommendations

1. **Set strong environment secrets** before deploying
2. **Use HTTPS** in production
3. **Enable database backups**
4. **Monitor audit logs** for suspicious activity
5. **Keep dependencies updated**
6. **Use a Web Application Firewall (WAF)**
7. **Implement rate limiting** at infrastructure level
8. **Enable CORS** only for trusted domains
9. **Use environment-specific configurations**
10. **Regular security audits** and penetration testing

## Contributing

This is an educational project demonstrating secure coding practices. All code follows security best practices and has been thoroughly tested.

## License

MIT License - See LICENSE file for details

## Security Disclosure

If you discover a security vulnerability, please email security@safevault.example.com instead of using the issue tracker.

## Support

For questions or issues, please refer to the documentation files in the `/docs` directory.

---

**Project Status**: ✅ Complete - All three activities implemented with comprehensive security measures
