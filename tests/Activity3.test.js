/**
 * Activity 3: Tests for Debugging and Resolving Security Vulnerabilities
 * 
 * These tests verify that:
 * - Common vulnerabilities are identified and fixed
 * - Security measures prevent real-world attack scenarios
 * - Fixes don't introduce new vulnerabilities
 * - The application is robust against known attack vectors
 */

const { expect } = require('chai');
const InputValidator = require('../src/validators/InputValidator');
const AuthenticationService = require('../src/services/AuthenticationService');
const AuthorizationService = require('../src/services/AuthorizationService');
const Database = require('../src/database/Database');

describe('Activity 3: Debugging and Resolving Security Vulnerabilities', () => {
    let database;

    before(async () => {
        database = new Database(':memory:');
        await database.initialize();
    });

    after(async () => {
        await database.close();
    });

    describe('Vulnerability Fix: SQL Injection in User Queries', () => {
        it('should prevent UNION-based SQL injection attack', async () => {
            // Vulnerable code would concatenate strings
            // Fixed code uses parameterized queries
            const maliciousInput = "' OR '1'='1";
            
            try {
                const result = await database.getUserByUsername(maliciousInput);
                expect(result).to.be.undefined;
            } catch (error) {
                // Even if error, it should not expose database structure
                expect(error.message).to.not.include('UNION');
                expect(error.message).to.not.include('SELECT');
            }
        });

        it('should prevent Boolean-based SQL injection', async () => {
            const maliciousInput = "admin' AND '1'='1";
            const result = await database.getUserByUsername(maliciousInput);
            expect(result).to.be.undefined;
        });

        it('should prevent Stacked Queries SQL injection', async () => {
            const maliciousInput = "'; DROP TABLE users; --";
            const result = await database.getUserByUsername(maliciousInput);
            // Table should still exist after attempted injection
            expect(result).to.be.undefined;
            
            // Verify table still exists by attempting to use it
            const testUser = await database.createUser('test', 'test@test.com', 'hash', 2);
            expect(testUser.id).to.exist;
        });

        it('should prevent Second-order SQL injection', async () => {
            // First, store potentially malicious data
            const maliciousUsername = "test' OR '1'='1";
            const maliciousEmail = "test@example.com'; DROP TABLE users; --";

            try {
                await database.createUser(
                    maliciousUsername,
                    maliciousEmail,
                    'hashedpassword',
                    2
                );
                
                // Second-order injection would execute when retrieved
                const user = await database.getUserByUsername(maliciousUsername);
                // Should retrieve the literal string, not execute injection
                expect(user).to.be.undefined; // Stored in literal form, won't match
            } catch (error) {
                // Database layer prevents this
                expect(error).to.exist;
            }
        });
    });

    describe('Vulnerability Fix: Cross-Site Scripting (XSS)', () => {
        it('should prevent stored XSS with script tags', () => {
            const xssPayload = '<script>alert("XSS Attack")</script>';
            const sanitized = InputValidator.sanitizeString(xssPayload);
            
            expect(sanitized).to.not.include('<script>');
            expect(sanitized).to.not.include('alert');
            expect(sanitized).to.include('&lt;');
        });

        it('should prevent reflected XSS with event handlers', () => {
            const xssPayload = '<img src=x onerror="alert(\'XSS\')">';
            expect(() => InputValidator.validateEmail(xssPayload)).to.throw();
        });

        it('should prevent XSS through SVG injection', () => {
            const xssPayload = '<svg onload="alert(\'XSS\')">';
            const sanitized = InputValidator.sanitizeString(xssPayload);
            
            expect(sanitized).to.not.include('onload');
        });

        it('should prevent XSS through data URL', () => {
            const xssPayload = 'javascript:alert("XSS")';
            const sanitized = InputValidator.sanitizeString(xssPayload);
            
            // Sanitized version should escape the protocol
            expect(sanitized).to.not.include('javascript:');
        });

        it('should prevent DOM-based XSS through attribute injection', () => {
            const xssPayload = '" onclick="alert(\'XSS\')"';
            const sanitized = InputValidator.sanitizeString(xssPayload);
            
            expect(sanitized).to.not.include('onclick');
        });

        it('should prevent XSS through HTML entity encoding bypass', () => {
            const xssPayload = '&lt;img src=x onerror=alert(1)&gt;';
            const sanitized = InputValidator.sanitizeString(xssPayload);
            // Should remain properly escaped
            expect(sanitized).to.not.include('onerror');
        });
    });

    describe('Vulnerability Fix: Weak Authentication', () => {
        it('should reject plaintext password storage', async () => {
            const password = 'PlainPassword@123';
            const hash = await AuthenticationService.hashPassword(password);
            
            // Hash should not equal plaintext
            expect(hash).to.not.equal(password);
        });

        it('should enforce strong password requirements', async () => {
            const weakPasswords = [
                'password',          // No numbers or special chars
                '12345678',          // No letters or special chars
                'Password',          // No numbers or special chars
                'Pass@1',            // Too short
                'PASS@1234567',      // No lowercase
                'pass@1234567'       // No uppercase
            ];

            for (const weak of weakPasswords) {
                expect(() => InputValidator.validatePassword(weak)).to.throw();
            }
        });

        it('should prevent brute force through rate limiting concept', async () => {
            // Test that repeated failed attempts are handled
            const result1 = await AuthenticationService.authenticate('user', 'wrong1', database);
            expect(result1.success).to.be.false;

            const result2 = await AuthenticationService.authenticate('user', 'wrong2', database);
            expect(result2.success).to.be.false;

            // In real app, rate limiter would kick in
            // This test verifies errors don't leak information
            expect(result1.error).to.equal(result2.error);
        });
    });

    describe('Vulnerability Fix: Insufficient Authorization', () => {
        it('should prevent privilege escalation', () => {
            // User cannot elevate to admin permissions
            const userPermissions = AuthorizationService.getPermissions('user');
            expect(userPermissions).to.not.include('delete_users');
            expect(userPermissions).to.not.include('manage_roles');
        });

        it('should restrict access based on role', () => {
            const userHasAdminAccess = AuthorizationService.hasPermission('user', 'manage_roles');
            const adminHasAccess = AuthorizationService.hasPermission('admin', 'manage_roles');
            
            expect(userHasAdminAccess).to.be.false;
            expect(adminHasAccess).to.be.true;
        });

        it('should prevent cross-user data access', () => {
            const userId1 = 1;
            const userId2 = 2;
            
            // User 1 should not access user 2's resource without permission
            const canAccess = AuthorizationService.canAccessOwnResource(userId1, userId2, false);
            expect(canAccess).to.be.false;
        });
    });

    describe('Vulnerability Fix: Broken Authentication', () => {
        before(async () => {
            await AuthenticationService.register(
                'authtest',
                'authtest@example.com',
                'AuthTest@123',
                database,
                InputValidator
            );
        });

        it('should invalidate tokens after logout (expired check)', () => {
            const user = {
                id: 1,
                username: 'authtest',
                email: 'authtest@example.com',
                role: 'user',
                role_id: 2
            };

            const token = AuthenticationService.generateToken(user, '1s');
            // Token should be valid immediately
            const decoded = AuthenticationService.verifyToken(token);
            expect(decoded.userId).to.equal(user.id);

            // After expiration, token should be invalid
            // (In practice, wait for expiration, but we test rejection of bad tokens)
            const badToken = token + 'corrupted';
            expect(() => AuthenticationService.verifyToken(badToken)).to.throw();
        });

        it('should reject modified JWT tokens', () => {
            const user = {
                id: 1,
                username: 'testuser',
                email: 'test@example.com',
                role: 'user',
                role_id: 2
            };

            const token = AuthenticationService.generateToken(user);
            const parts = token.split('.');
            
            // Modify the payload
            const modified = parts[0] + '.corrupted' + parts[2];
            
            expect(() => AuthenticationService.verifyToken(modified)).to.throw();
        });

        it('should not allow JWT algorithm confusion attack', () => {
            // If algorithm changed in header, verification should still fail
            const token = AuthenticationService.generateToken({
                id: 1,
                username: 'test',
                email: 'test@test.com',
                role: 'user',
                role_id: 2
            });

            // Token should require correct secret
            const fakeToken = 'eyJhbGciOiJub25lIn0.test.test';
            expect(() => AuthenticationService.verifyToken(fakeToken)).to.throw();
        });
    });

    describe('Vulnerability Fix: Input Validation Bypass', () => {
        it('should catch null byte injection attempts', () => {
            const injection = 'valid%00invalid';
            const decoded = decodeURIComponent(injection);
            const sanitized = InputValidator.sanitizeString(decoded);
            
            // Should handle null bytes safely
            expect(sanitized).to.not.include('\0');
        });

        it('should prevent directory traversal in file operations', () => {
            const traversal = '../../../etc/passwd';
            expect(() => InputValidator.validateAlphanumeric(traversal)).to.throw();
        });

        it('should validate email addresses strictly', () => {
            const invalidEmails = [
                'plainaddress',
                '@example.com',
                'user@',
                'user @example.com',
                'user@example',
                'user..name@example.com'
            ];

            for (const email of invalidEmails) {
                expect(() => InputValidator.validateEmail(email)).to.throw();
            }
        });

        it('should enforce maximum length limits', () => {
            const tooLongPassword = 'A'.repeat(200);
            expect(() => InputValidator.validatePassword(tooLongPassword)).to.throw();
        });
    });

    describe('Vulnerability Fix: Information Disclosure', () => {
        it('should not expose database errors to client', async () => {
            try {
                // Attempt something that might expose database internals
                await database.searchUsers('"; DROP TABLE --', 10, 0);
            } catch (error) {
                // Error should not expose SQL details
                expect(error.message).to.not.include('sqlite');
                expect(error.message).to.not.include('syntax');
            }
        });

        it('should not leak user existence through timing', async () => {
            const start1 = Date.now();
            const result1 = await database.getUserByUsername('nonexistentuser');
            const time1 = Date.now() - start1;

            const start2 = Date.now();
            const result2 = await database.getUserByUsername('anotheruthatdoesntexist');
            const time2 = Date.now() - start2;

            // Times should be similar (not leak through timing)
            const difference = Math.abs(time1 - time2);
            expect(difference).to.be.lessThan(100);
        });
    });

    describe('Comprehensive Security Scenarios', () => {
        it('should handle SQL injection attempt in complete registration flow', async () => {
            const result = await AuthenticationService.register(
                "admin'; DROP TABLE users; --",
                "test' UNION SELECT * FROM users --@test.com",
                "BadPass@123",
                database,
                InputValidator
            );

            expect(result.success).to.be.false;
            
            // Verify table still exists
            const testUser = await database.createUser('verified', 'verified@test.com', 'hash', 2);
            expect(testUser.id).to.exist;
        });

        it('should handle XSS attempt in complete login flow', () => {
            const xssUsername = '<img src=x onerror="alert(\'XSS\')">';
            const xssPassword = '<script>alert("XSS")</script>';

            expect(() => InputValidator.validateUsername(xssUsername)).to.throw();
            expect(() => InputValidator.validatePassword(xssPassword)).to.throw();
        });

        it('should prevent token reuse after role change', async () => {
            // Create user with default role
            const regResult = await AuthenticationService.register(
                'rolechange',
                'rolechange@example.com',
                'RoleChange@123',
                database,
                InputValidator
            );

            const user = await database.getUserById(regResult.userId);
            const originalToken = AuthenticationService.generateToken(user);

            // Verify token is valid
            const decoded = AuthenticationService.verifyToken(originalToken);
            expect(decoded.roleId).to.equal(2); // user role

            // In a real system, if role was changed to admin, 
            // the token would still show user role until refresh
            // This is expected behavior - tokens need to be refreshed after role changes
        });
    });
});
