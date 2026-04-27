/**
 * Activity 1: Database Module
 * 
 * This module provides secure database operations using parameterized queries
 * to prevent SQL injection attacks.
 */

const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

class Database {
    constructor(dbPath) {
        this.dbPath = dbPath || process.env.DB_PATH || './database/safevault.db';
        this.db = null;
    }

    /**
     * Initialize database connection
     */
    async initialize() {
        return new Promise((resolve, reject) => {
            this.db = new sqlite3.Database(this.dbPath, async (err) => {
                if (err) {
                    reject(err);
                } else {
                    // Enable foreign keys
                    this.db.run('PRAGMA foreign_keys = ON');
                    
                    // Initialize schema if database is new
                    try {
                        await this.initializeSchema();
                        resolve();
                    } catch (error) {
                        reject(error);
                    }
                }
            });
        });
    }

    /**
     * Initialize database schema
     */
    async initializeSchema() {
        return new Promise((resolve, reject) => {
            const schemaPath = path.join(__dirname, '../..', 'database', 'schema.sql');
            
            fs.readFile(schemaPath, 'utf8', (err, schema) => {
                if (err) {
                    // If schema file doesn't exist, create basic schema
                    this.createBasicSchema()
                        .then(resolve)
                        .catch(reject);
                } else {
                    // Split by semicolon and execute each statement
                    const statements = schema
                        .split(';')
                        .map(s => s.trim())
                        .filter(s => s.length > 0);

                    this.executeStatements(statements)
                        .then(resolve)
                        .catch(reject);
                }
            });
        });
    }

    /**
     * Create basic schema if file is not available
     */
    async createBasicSchema() {
        const tables = [
            `CREATE TABLE IF NOT EXISTS roles (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT UNIQUE NOT NULL,
                description TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )`,
            `CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                role_id INTEGER NOT NULL,
                is_active INTEGER DEFAULT 1,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (role_id) REFERENCES roles(id)
            )`,
            `CREATE TABLE IF NOT EXISTS audit_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                action TEXT NOT NULL,
                resource TEXT NOT NULL,
                status TEXT NOT NULL,
                ip_address TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )`,
            `INSERT OR IGNORE INTO roles (id, name, description) VALUES 
            (1, 'admin', 'Administrator with full system access'),
            (2, 'user', 'Regular user with standard access'),
            (3, 'viewer', 'Read-only access to view data')`
        ];

        return this.executeStatements(tables);
    }

    /**
     * Execute multiple SQL statements sequentially
     */
    async executeStatements(statements) {
        for (const statement of statements) {
            await new Promise((resolve, reject) => {
                this.db.run(statement, (err) => {
                    if (err) {
                        reject(err);
                    } else {
                        resolve();
                    }
                });
            });
        }
    }

    /**
     * Activity 1: PARAMETERIZED QUERY - Secure user retrieval
     * This prevents SQL injection by using placeholders (?)
     * Parameters are passed separately and properly escaped by the driver
     */
    async getUserByUsername(username) {
        return new Promise((resolve, reject) => {
            // Use ? placeholder for parameter
            const query = 'SELECT * FROM users WHERE username = ? LIMIT 1';
            
            this.db.get(query, [username], (err, row) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(row);
                }
            });
        });
    }

    /**
     * Activity 1: PARAMETERIZED QUERY - Secure user lookup by email
     */
    async getUserByEmail(email) {
        return new Promise((resolve, reject) => {
            const query = 'SELECT * FROM users WHERE email = ? LIMIT 1';
            
            this.db.get(query, [email], (err, row) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(row);
                }
            });
        });
    }

    /**
     * Activity 1: PARAMETERIZED QUERY - Secure user creation
     * Demonstrates proper use of parameters for INSERT operations
     */
    async createUser(username, email, passwordHash, roleId = 2) {
        return new Promise((resolve, reject) => {
            // All values are passed as parameters to prevent SQL injection
            const query = `INSERT INTO users (username, email, password_hash, role_id, is_active, created_at, updated_at)
                          VALUES (?, ?, ?, ?, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`;
            
            this.db.run(query, [username, email, passwordHash, roleId], function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve({ id: this.lastID });
                }
            });
        });
    }

    /**
     * Activity 1: PARAMETERIZED QUERY - Secure user update
     */
    async updateUser(userId, updateData) {
        return new Promise((resolve, reject) => {
            const allowedFields = ['email', 'password_hash', 'is_active', 'role_id'];
            const fields = [];
            const values = [];

            for (const [key, value] of Object.entries(updateData)) {
                if (allowedFields.includes(key)) {
                    fields.push(`${key} = ?`);
                    values.push(value);
                }
            }

            if (fields.length === 0) {
                reject(new Error('No valid fields to update'));
                return;
            }

            values.push(userId);
            const query = `UPDATE users SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;

            this.db.run(query, values, function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve({ changes: this.changes });
                }
            });
        });
    }

    /**
     * Activity 1: PARAMETERIZED QUERY - Secure user deletion
     */
    async deleteUser(userId) {
        return new Promise((resolve, reject) => {
            const query = 'DELETE FROM users WHERE id = ?';
            
            this.db.run(query, [userId], function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve({ changes: this.changes });
                }
            });
        });
    }

    /**
     * Activity 1: PARAMETERIZED QUERY - Search users securely
     * Prevents SQL injection even in search/filter operations
     */
    async searchUsers(searchTerm, limit = 10, offset = 0) {
        return new Promise((resolve, reject) => {
            const query = `SELECT id, username, email, created_at FROM users 
                          WHERE username LIKE ? OR email LIKE ?
                          LIMIT ? OFFSET ?`;
            
            // Search term is parameterized with wildcard pattern
            const searchPattern = `%${searchTerm}%`;
            this.db.all(query, [searchPattern, searchPattern, limit, offset], (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(rows || []);
                }
            });
        });
    }

    /**
     * Activity 1: PARAMETERIZED QUERY - Get user by ID
     */
    async getUserById(userId) {
        return new Promise((resolve, reject) => {
            const query = 'SELECT * FROM users WHERE id = ? LIMIT 1';
            
            this.db.get(query, [userId], (err, row) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(row);
                }
            });
        });
    }

    /**
     * Audit logging - Track all database operations
     */
    async logAuditEvent(userId, action, resource, status, ipAddress) {
        return new Promise((resolve, reject) => {
            const query = `INSERT INTO audit_logs (user_id, action, resource, status, ip_address, created_at)
                          VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`;
            
            this.db.run(query, [userId, action, resource, status, ipAddress], function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve({ id: this.lastID });
                }
            });
        });
    }

    /**
     * Get all roles
     */
    async getAllRoles() {
        return new Promise((resolve, reject) => {
            const query = 'SELECT * FROM roles';
            
            this.db.all(query, [], (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(rows || []);
                }
            });
        });
    }

    /**
     * Close database connection
     */
    async close() {
        return new Promise((resolve, reject) => {
            if (this.db) {
                this.db.close((err) => {
                    if (err) {
                        reject(err);
                    } else {
                        resolve();
                    }
                });
            } else {
                resolve();
            }
        });
    }
}

module.exports = Database;
