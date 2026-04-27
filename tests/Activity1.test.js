/**
 * Activity 1: Tests for Input Validation and SQL Injection Prevention
 * 
 * These tests verify that:
 * - Input validation prevents malicious input
 * - Parameterized queries prevent SQL injection
 * - XSS attacks are prevented
 * - Data integrity is maintained
 */

const { expect } = require('chai');
const InputValidator = require('../src/validators/InputValidator');
const Database = require('../src/database/Database');

describe('Activity 1: Input Validation and SQL Injection Prevention', () => {
    let database;

    before(async () => {
        database = new Database(':memory:'); // Use in-memory database for testing
        await database.initialize();
    });

    after(async () => {
        await database.close();
    });

    describe('InputValidator - Username Validation', () => {
        it('should accept valid username', () => {
            expect(() => InputValidator.validateUsername('john_doe')).to.not.throw();
        });

        it('should reject username with spaces', () => {
            expect(() => InputValidator.validateUsername('john doe')).to.throw();
        });

        it('should reject username with special characters', () => {
            expect(() => InputValidator.validateUsername('john@doe')).to.throw();
        });

        it('should reject username that is too short', () => {
            expect(() => InputValidator.validateUsername('ab')).to.throw();
        });

        it('should reject username that is too long', () => {
            expect(() => InputValidator.validateUsername('abcdefghijklmnopqrstu')).to.throw();
        });

        it('should reject SQL injection attempt in username', () => {
            expect(() => InputValidator.validateUsername("admin'; DROP TABLE users;--")).to.throw();
        });
    });

    describe('InputValidator - Email Validation', () => {
        it('should accept valid email', () => {
            expect(() => InputValidator.validateEmail('user@example.com')).to.not.throw();
        });

        it('should reject invalid email format', () => {
            expect(() => InputValidator.validateEmail('invalid-email')).to.throw();
        });

        it('should reject email with script tags', () => {
            expect(() => InputValidator.validateEmail('<script>alert(1)</script>@test.com')).to.throw();
        });

        it('should reject email with SQL injection', () => {
            expect(() => InputValidator.validateEmail("test@test.com'; DROP TABLE users;--")).to.throw();
        });
    });

    describe('InputValidator - Password Validation', () => {
        it('should accept strong password', () => {
            expect(() => InputValidator.validatePassword('SecureP@ssw0rd')).to.not.throw();
        });

        it('should reject password without uppercase', () => {
            expect(() => InputValidator.validatePassword('securep@ssw0rd')).to.throw();
        });

        it('should reject password without lowercase', () => {
            expect(() => InputValidator.validatePassword('SECUREP@SSW0RD')).to.throw();
        });

        it('should reject password without number', () => {
            expect(() => InputValidator.validatePassword('SecureP@ssword')).to.throw();
        });

        it('should reject password without special character', () => {
            expect(() => InputValidator.validatePassword('SecurePassword0')).to.throw();
        });

        it('should reject password that is too short', () => {
            expect(() => InputValidator.validatePassword('Sec@1')).to.throw();
        });
    });

    describe('InputValidator - XSS Prevention', () => {
        it('should sanitize script tags', () => {
            const result = InputValidator.sanitizeString('<script>alert("XSS")</script>');
            expect(result).to.not.include('<script>');
            expect(result).to.include('&lt;');
        });

        it('should sanitize event handlers', () => {
            const result = InputValidator.sanitizeString('<img onerror="alert(1)">');
            expect(result).to.not.include('onerror=');
        });

        it('should sanitize single quotes for SQL safety', () => {
            const result = InputValidator.sanitizeSqlInput("O'Brien");
            expect(result).to.equal("O''Brien");
        });

        it('should prevent SQL injection with quotes', () => {
            const input = "'; DROP TABLE users; --";
            const result = InputValidator.sanitizeSqlInput(input);
            expect(result).to.include("''");
        });
    });

    describe('Database - Parameterized Queries', () => {
        it('should create user securely with parameterized query', async () => {
            const result = await database.createUser(
                'testuser',
                'test@example.com',
                'hashedpassword',
                2
            );
            expect(result.id).to.be.a('number');
            expect(result.id).to.be.greaterThan(0);
        });

        it('should retrieve user by username safely', async () => {
            await database.createUser(
                'testuser2',
                'test2@example.com',
                'hashedpassword',
                2
            );

            const user = await database.getUserByUsername('testuser2');
            expect(user).to.exist;
            expect(user.username).to.equal('testuser2');
            expect(user.email).to.equal('test2@example.com');
        });

        it('should not retrieve user with SQL injection attempt', async () => {
            // Even if someone tries SQL injection, parameterized query prevents it
            const user = await database.getUserByUsername("admin'; DROP TABLE users;--");
            expect(user).to.be.undefined;
        });

        it('should search users safely with special characters', async () => {
            await database.createUser(
                'john_test',
                'john@example.com',
                'hashedpassword',
                2
            );

            // Search with character that could be used in injection
            const results = await database.searchUsers("'; --", 10, 0);
            // Should return empty results, not crash or return unexpected data
            expect(results).to.be.an('array');
        });

        it('should update user safely with parameterized query', async () => {
            const userResult = await database.createUser(
                'updatetest',
                'update@example.com',
                'oldpassword',
                2
            );

            const result = await database.updateUser(userResult.id, {
                password_hash: 'newpassword'
            });

            expect(result.changes).to.be.greaterThan(0);

            const updated = await database.getUserById(userResult.id);
            expect(updated.password_hash).to.equal('newpassword');
        });
    });

    describe('Activity 1: SQL Injection Attack Scenarios', () => {
        it('should prevent classic SQL injection in username field', async () => {
            // Attacker tries: admin' --
            const maliciousUsername = "admin' --";
            const user = await database.getUserByUsername(maliciousUsername);
            expect(user).to.be.undefined; // Should not match any real user
        });

        it('should prevent UNION-based SQL injection', async () => {
            // Attacker tries: ' UNION SELECT * FROM users --
            const maliciousUsername = "' UNION SELECT * FROM users --";
            const user = await database.getUserByUsername(maliciousUsername);
            expect(user).to.be.undefined;
        });

        it('should prevent time-based blind SQL injection', async () => {
            // Attacker tries: admin' AND SLEEP(5) --
            const maliciousUsername = "admin' AND SLEEP(5) --";
            const startTime = Date.now();
            const user = await database.getUserByUsername(maliciousUsername);
            const endTime = Date.now();
            
            expect(user).to.be.undefined;
            // Should respond quickly, not after 5 seconds
            expect(endTime - startTime).to.be.lessThan(1000);
        });
    });

    describe('Activity 1: XSS Attack Scenarios', () => {
        it('should prevent reflected XSS in email field', () => {
            const xssPayload = '<img src="x" onerror="alert(\'XSS\')">';
            expect(() => InputValidator.validateEmail(xssPayload)).to.throw();
        });

        it('should prevent stored XSS sanitization', async () => {
            const xssPayload = '<script>alert("Stored XSS")</script>';
            const sanitized = InputValidator.sanitizeString(xssPayload);
            expect(sanitized).to.not.include('<script>');
            expect(sanitized).to.include('&lt;');
        });

        it('should handle encoded XSS attempts', () => {
            const encoded = '%3Cscript%3Ealert(1)%3C/script%3E';
            const decoded = decodeURIComponent(encoded);
            const sanitized = InputValidator.sanitizeString(decoded);
            expect(sanitized).to.not.include('<script>');
        });
    });

    describe('Activity 1: Data Integrity Tests', () => {
        it('should maintain data types through parameterized queries', async () => {
            const result = await database.createUser(
                'typetest',
                'type@example.com',
                'hashedpassword',
                2
            );

            const user = await database.getUserById(result.id);
            expect(user.id).to.be.a('number');
            expect(user.username).to.be.a('string');
            expect(user.role_id).to.be.a('number');
        });

        it('should handle unicode characters safely', async () => {
            const result = await database.createUser(
                'user_åäö',
                'unicode@example.com',
                'hashedpassword',
                2
            );

            const user = await database.getUserById(result.id);
            expect(user.username).to.include('å');
        });
    });
});
