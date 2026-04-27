/**
 * Activity 2: Tests for Authentication and Authorization (RBAC)
 * 
 * These tests verify that:
 * - Users can authenticate with correct credentials
 * - Authentication fails with incorrect credentials
 * - Passwords are hashed securely with bcrypt
 * - JWT tokens are generated and validated correctly
 * - Role-based access control (RBAC) works properly
 * - Users can only access resources they have permission for
 */

const { expect } = require('chai');
const AuthenticationService = require('../src/services/AuthenticationService');
const AuthorizationService = require('../src/services/AuthorizationService');
const Database = require('../src/database/Database');
const InputValidator = require('../src/validators/InputValidator');

describe('Activity 2: Authentication and Authorization (RBAC)', () => {
    let database;
    const testPassword = 'TestPass@123';
    const testUser = {
        username: 'testuser',
        email: 'test@example.com',
        password: testPassword
    };

    before(async () => {
        database = new Database(':memory:');
        await database.initialize();
    });

    after(async () => {
        await database.close();
    });

    describe('Authentication Service - Password Hashing', () => {
        it('should hash password using bcrypt', async () => {
            const plainPassword = 'SecurePassword@123';
            const hashedPassword = await AuthenticationService.hashPassword(plainPassword);

            expect(hashedPassword).to.not.equal(plainPassword);
            expect(hashedPassword).to.include('$2a$'); // bcrypt hash signature
        });

        it('should hash same password differently each time', async () => {
            const plainPassword = 'SecurePassword@123';
            const hash1 = await AuthenticationService.hashPassword(plainPassword);
            const hash2 = await AuthenticationService.hashPassword(plainPassword);

            expect(hash1).to.not.equal(hash2); // Different salts produce different hashes
        });

        it('should verify correct password', async () => {
            const plainPassword = 'SecurePassword@123';
            const hashedPassword = await AuthenticationService.hashPassword(plainPassword);
            const isValid = await AuthenticationService.verifyPassword(plainPassword, hashedPassword);

            expect(isValid).to.be.true;
        });

        it('should reject incorrect password', async () => {
            const plainPassword = 'SecurePassword@123';
            const hashedPassword = await AuthenticationService.hashPassword(plainPassword);
            const isValid = await AuthenticationService.verifyPassword('WrongPassword@123', hashedPassword);

            expect(isValid).to.be.false;
        });

        it('should reject timing attacks by taking consistent time', async () => {
            const plainPassword = 'SecurePassword@123';
            const hashedPassword = await AuthenticationService.hashPassword(plainPassword);

            // Test correct password verification time
            const startCorrect = Date.now();
            await AuthenticationService.verifyPassword(plainPassword, hashedPassword);
            const timeCorrect = Date.now() - startCorrect;

            // Test incorrect password verification time
            // Should take similar time (not fail immediately)
            const startIncorrect = Date.now();
            await AuthenticationService.verifyPassword('WrongPass@123', hashedPassword);
            const timeIncorrect = Date.now() - startIncorrect;

            // Both should take similar time (within reasonable margin)
            const timeDifference = Math.abs(timeCorrect - timeIncorrect);
            expect(timeDifference).to.be.lessThan(500); // Allow 500ms variance
        });
    });

    describe('Authentication Service - JWT Tokens', () => {
        it('should generate JWT token', () => {
            const user = {
                id: 1,
                username: 'testuser',
                email: 'test@example.com',
                role: 'user',
                role_id: 2
            };

            const token = AuthenticationService.generateToken(user);
            expect(token).to.be.a('string');
            expect(token.split('.')).to.have.lengthOf(3); // JWT has 3 parts
        });

        it('should verify valid JWT token', () => {
            const user = {
                id: 1,
                username: 'testuser',
                email: 'test@example.com',
                role: 'user',
                role_id: 2
            };

            const token = AuthenticationService.generateToken(user);
            const decoded = AuthenticationService.verifyToken(token);

            expect(decoded.userId).to.equal(user.id);
            expect(decoded.username).to.equal(user.username);
            expect(decoded.email).to.equal(user.email);
        });

        it('should reject invalid JWT token', () => {
            const invalidToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.invalid.invalid';
            expect(() => AuthenticationService.verifyToken(invalidToken)).to.throw();
        });

        it('should reject tampered JWT token', () => {
            const user = {
                id: 1,
                username: 'testuser',
                email: 'test@example.com',
                role: 'user',
                role_id: 2
            };

            const token = AuthenticationService.generateToken(user);
            const tampered = token.substring(0, token.length - 5) + 'XXXXX'; // Tamper with signature

            expect(() => AuthenticationService.verifyToken(tampered)).to.throw();
        });
    });

    describe('Authentication Service - User Registration', () => {
        it('should register new user successfully', async () => {
            const result = await AuthenticationService.register(
                'newuser',
                'newuser@example.com',
                'NewPass@123',
                database,
                InputValidator
            );

            expect(result.success).to.be.true;
            expect(result.userId).to.be.a('number');
        });

        it('should reject registration with invalid username', async () => {
            const result = await AuthenticationService.register(
                'ab', // Too short
                'user@example.com',
                'ValidPass@123',
                database,
                InputValidator
            );

            expect(result.success).to.be.false;
            expect(result.error).to.exist;
        });

        it('should reject registration with invalid password', async () => {
            const result = await AuthenticationService.register(
                'validuser',
                'valid@example.com',
                'weak', // Too weak
                database,
                InputValidator
            );

            expect(result.success).to.be.false;
        });

        it('should reject registration with duplicate username', async () => {
            await AuthenticationService.register(
                'uniqueuser',
                'unique@example.com',
                'UniquePass@123',
                database,
                InputValidator
            );

            const result = await AuthenticationService.register(
                'uniqueuser', // Duplicate
                'another@example.com',
                'AnotherPass@123',
                database,
                InputValidator
            );

            expect(result.success).to.be.false;
            expect(result.error).to.include('already exists');
        });

        it('should reject registration with duplicate email', async () => {
            await AuthenticationService.register(
                'user1',
                'duplicate@example.com',
                'User1Pass@123',
                database,
                InputValidator
            );

            const result = await AuthenticationService.register(
                'user2',
                'duplicate@example.com', // Duplicate email
                'User2Pass@123',
                database,
                InputValidator
            );

            expect(result.success).to.be.false;
        });
    });

    describe('Authentication Service - User Login', () => {
        before(async () => {
            // Create test user
            await AuthenticationService.register(
                'logintest',
                'logintest@example.com',
                'LoginTest@123',
                database,
                InputValidator
            );
        });

        it('should authenticate user with correct credentials', async () => {
            const result = await AuthenticationService.authenticate(
                'logintest',
                'LoginTest@123',
                database
            );

            expect(result.success).to.be.true;
            expect(result.token).to.exist;
            expect(result.userId).to.be.a('number');
        });

        it('should reject login with incorrect password', async () => {
            const result = await AuthenticationService.authenticate(
                'logintest',
                'WrongPassword@123',
                database
            );

            expect(result.success).to.be.false;
            expect(result.error).to.exist;
        });

        it('should reject login with non-existent user', async () => {
            const result = await AuthenticationService.authenticate(
                'nonexistentuser',
                'Password@123',
                database
            );

            expect(result.success).to.be.false;
        });
    });

    describe('Authorization Service - RBAC', () => {
        it('should identify admin permissions correctly', () => {
            const hasPermission = AuthorizationService.hasPermission('admin', 'delete_users');
            expect(hasPermission).to.be.true;
        });

        it('should deny user permissions for admin actions', () => {
            const hasPermission = AuthorizationService.hasPermission('user', 'delete_users');
            expect(hasPermission).to.be.false;
        });

        it('should verify user has permission for their actions', () => {
            const hasPermission = AuthorizationService.hasPermission('user', 'view_dashboard');
            expect(hasPermission).to.be.true;
        });

        it('should deny viewer permission for write operations', () => {
            const hasPermission = AuthorizationService.hasPermission('viewer', 'create_users');
            expect(hasPermission).to.be.false;
        });

        it('should check if user has all required permissions', () => {
            const result = AuthorizationService.hasAllPermissions('admin', ['view_users', 'delete_users']);
            expect(result).to.be.true;
        });

        it('should deny if user lacks any required permission', () => {
            const result = AuthorizationService.hasAllPermissions('user', ['view_users', 'delete_users']);
            expect(result).to.be.false;
        });

        it('should check if user has any of the required permissions', () => {
            const result = AuthorizationService.hasAnyPermission('viewer', ['create_users', 'view_reports']);
            expect(result).to.be.true;
        });

        it('should deny if user lacks all required permissions', () => {
            const result = AuthorizationService.hasAnyPermission('viewer', ['delete_users', 'manage_roles']);
            expect(result).to.be.false;
        });
    });

    describe('Authorization Service - Resource Access Control', () => {
        it('should allow user to access their own resource', () => {
            const canAccess = AuthorizationService.canAccessOwnResource(1, 1, false);
            expect(canAccess).to.be.true;
        });

        it('should deny user from accessing other users resource', () => {
            const canAccess = AuthorizationService.canAccessOwnResource(1, 2, false);
            expect(canAccess).to.be.false;
        });

        it('should allow admin to access any resource', () => {
            const canAccess = AuthorizationService.canAccessOwnResource(1, 2, true);
            expect(canAccess).to.be.true;
        });
    });

    describe('Authorization Service - Role Management', () => {
        it('should return all permissions for a role', () => {
            const permissions = AuthorizationService.getPermissions('admin');
            expect(permissions).to.include('delete_users');
            expect(permissions).to.include('manage_roles');
        });

        it('should return empty array for invalid role', () => {
            const permissions = AuthorizationService.getPermissions('invalid_role');
            expect(permissions).to.be.an('array').that.is.empty;
        });

        it('should verify role exists', () => {
            expect(AuthorizationService.roleExists('admin')).to.be.true;
            expect(AuthorizationService.roleExists('user')).to.be.true;
            expect(AuthorizationService.roleExists('viewer')).to.be.true;
            expect(AuthorizationService.roleExists('invalid')).to.be.false;
        });

        it('should return all roles', () => {
            const roles = AuthorizationService.getAllRoles();
            expect(roles).to.have.lengthOf(3);
            expect(roles.map(r => r.name)).to.include('admin');
            expect(roles.map(r => r.name)).to.include('user');
            expect(roles.map(r => r.name)).to.include('viewer');
        });
    });
});
