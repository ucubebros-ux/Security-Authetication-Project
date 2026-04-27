/**
 * SafeVault Application
 * A secure web application for managing sensitive data
 * 
 * Features:
 * - Input validation and sanitization
 * - Secure authentication with bcrypt and JWT
 * - Role-based access control (RBAC)
 * - Parameterized database queries
 * - Audit logging
 */

require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const Database = require('./database/Database');
const InputValidator = require('./validators/InputValidator');
const AuthenticationService = require('./services/AuthenticationService');
const AuthorizationService = require('./services/AuthorizationService');

const app = express();

// Middleware
app.use(helmet()); // Security headers
app.use(express.json());
app.use(express.static('public'));

// Rate limiting to prevent brute force attacks
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: 'Too many requests from this IP, please try again later.'
});

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // limit auth attempts to 5 per 15 minutes
    message: 'Too many login attempts, please try again later.'
});

app.use(limiter);

// Database instance
let database;

/**
 * Initialize application
 */
async function initializeApp() {
    try {
        database = new Database();
        await database.initialize();
        console.log('Database initialized successfully');
    } catch (error) {
        console.error('Failed to initialize database:', error);
        process.exit(1);
    }
}

/**
 * Activity 1: Register endpoint with input validation and secure storage
 */
app.post('/api/register', authLimiter, async (req, res) => {
    try {
        const { username, email, password } = req.body;

        // Validate inputs - prevents SQL injection and XSS
        const result = await AuthenticationService.register(
            username,
            email,
            password,
            database,
            InputValidator
        );

        if (result.success) {
            res.status(201).json({
                success: true,
                message: 'User registered successfully',
                redirect: '/login.html'
            });

            // Log audit event
            await database.logAuditEvent(
                null,
                'USER_REGISTER',
                'users',
                'success',
                req.ip
            );
        } else {
            res.status(400).json({
                success: false,
                message: result.error
            });

            await database.logAuditEvent(
                null,
                'USER_REGISTER',
                'users',
                'failed',
                req.ip
            );
        }
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({
            success: false,
            message: 'An error occurred during registration'
        });
    }
});

/**
 * Activity 2: Login endpoint with authentication
 */
app.post('/api/login', authLimiter, async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({
                success: false,
                message: 'Username and password are required'
            });
        }

        // Authenticate user - uses parameterized queries and bcrypt
        const result = await AuthenticationService.authenticate(
            username,
            password,
            database
        );

        if (result.success) {
            res.status(200).json({
                success: true,
                message: 'Login successful',
                token: result.token,
                redirect: '/dashboard.html'
            });

            await database.logAuditEvent(
                result.userId,
                'USER_LOGIN',
                'users',
                'success',
                req.ip
            );
        } else {
            res.status(401).json({
                success: false,
                message: result.error
            });

            await database.logAuditEvent(
                null,
                'USER_LOGIN',
                'users',
                'failed',
                req.ip
            );
        }
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            message: 'An error occurred during login'
        });
    }
});

/**
 * Activity 2 & 3: Protected route - Get user profile
 * Requires authentication and proper permissions
 */
app.get('/api/profile', AuthorizationService.requireAuth(AuthenticationService), async (req, res) => {
    try {
        const user = await database.getUserById(req.user.userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Remove sensitive data before sending
        delete user.password_hash;

        res.json({
            success: true,
            user
        });

        await database.logAuditEvent(
            req.user.userId,
            'VIEW_PROFILE',
            'users',
            'success',
            req.ip
        );
    } catch (error) {
        console.error('Profile fetch error:', error);
        res.status(500).json({
            success: false,
            message: 'An error occurred while fetching profile'
        });
    }
});

/**
 * Activity 2 & 3: Admin endpoint - Get all users
 * Requires authentication and admin role
 */
app.get('/api/admin/users', 
    AuthorizationService.requireAuth(AuthenticationService),
    AuthorizationService.requireRole('admin'),
    async (req, res) => {
        try {
            const page = req.query.page || 1;
            const limit = 10;
            const offset = (page - 1) * limit;

            // This query prevents SQL injection through parameterized query
            const users = await database.searchUsers('', limit, offset);

            // Remove password hashes from response
            const sanitizedUsers = users.map(user => {
                const { password_hash, ...safeUser } = user;
                return safeUser;
            });

            res.json({
                success: true,
                users: sanitizedUsers,
                page
            });

            await database.logAuditEvent(
                req.user.userId,
                'LIST_USERS',
                'users',
                'success',
                req.ip
            );
        } catch (error) {
            console.error('Admin users endpoint error:', error);
            res.status(500).json({
                success: false,
                message: 'An error occurred while fetching users'
            });
        }
    }
);

/**
 * Activity 2 & 3: Search endpoint - Search users
 * Requires authentication and search permission
 */
app.get('/api/search/users',
    AuthorizationService.requireAuth(AuthenticationService),
    AuthorizationService.requirePermission('view_users'),
    async (req, res) => {
        try {
            let searchTerm = req.query.q || '';

            // Validate search term to prevent injection
            try {
                searchTerm = InputValidator.validateSearchQuery(searchTerm);
            } catch (error) {
                return res.status(400).json({
                    success: false,
                    message: error.message
                });
            }

            // Parameterized query prevents SQL injection
            const results = await database.searchUsers(searchTerm);

            const sanitizedResults = results.map(user => {
                const { password_hash, ...safeUser } = user;
                return safeUser;
            });

            res.json({
                success: true,
                results: sanitizedResults
            });

            await database.logAuditEvent(
                req.user.userId,
                'SEARCH_USERS',
                'users',
                'success',
                req.ip
            );
        } catch (error) {
            console.error('Search error:', error);
            res.status(500).json({
                success: false,
                message: 'An error occurred during search'
            });
        }
    }
);

/**
 * Change password endpoint
 */
app.post('/api/change-password',
    AuthorizationService.requireAuth(AuthenticationService),
    async (req, res) => {
        try {
            const { oldPassword, newPassword } = req.body;

            if (!oldPassword || !newPassword) {
                return res.status(400).json({
                    success: false,
                    message: 'Old password and new password are required'
                });
            }

            const result = await AuthenticationService.changePassword(
                req.user.userId,
                oldPassword,
                newPassword,
                database,
                InputValidator
            );

            if (result.success) {
                res.json(result);
                await database.logAuditEvent(
                    req.user.userId,
                    'CHANGE_PASSWORD',
                    'users',
                    'success',
                    req.ip
                );
            } else {
                res.status(400).json(result);
                await database.logAuditEvent(
                    req.user.userId,
                    'CHANGE_PASSWORD',
                    'users',
                    'failed',
                    req.ip
                );
            }
        } catch (error) {
            console.error('Password change error:', error);
            res.status(500).json({
                success: false,
                message: 'An error occurred while changing password'
            });
        }
    }
);

/**
 * Health check endpoint
 */
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
});

/**
 * 404 handler
 */
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Endpoint not found'
    });
});

/**
 * Error handler
 */
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({
        success: false,
        message: 'An internal server error occurred'
    });
});

/**
 * Start server
 */
const PORT = process.env.PORT || 3000;

(async () => {
    await initializeApp();

    app.listen(PORT, () => {
        console.log(`SafeVault application running on http://localhost:${PORT}`);
    });
})();

// Handle graceful shutdown
process.on('SIGINT', async () => {
    console.log('Shutting down gracefully...');
    if (database) {
        await database.close();
    }
    process.exit(0);
});

module.exports = app;
