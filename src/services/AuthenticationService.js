/**
 * Activity 2: Authentication Module
 * 
 * This module implements secure user authentication including:
 * - Password hashing with bcrypt
 * - Secure password verification
 * - JWT token generation
 * - Session management
 */

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

class AuthenticationService {
    /**
     * Hash password securely using bcrypt with salt rounds
     * This prevents attackers from easily reversing passwords even if database is compromised
     */
    static async hashPassword(password) {
        try {
            // Use 12 salt rounds for strong security
            // Higher rounds = more secure but slower computation
            const saltRounds = 12;
            const hashedPassword = await bcrypt.hash(password, saltRounds);
            return hashedPassword;
        } catch (error) {
            throw new Error(`Failed to hash password: ${error.message}`);
        }
    }

    /**
     * Verify password against stored hash
     * Uses bcrypt's built-in comparison which is resistant to timing attacks
     */
    static async verifyPassword(plainPassword, hashedPassword) {
        try {
            const isValid = await bcrypt.compare(plainPassword, hashedPassword);
            return isValid;
        } catch (error) {
            throw new Error(`Failed to verify password: ${error.message}`);
        }
    }

    /**
     * Generate JWT token for authenticated user
     * Token includes user claims and has an expiration time
     */
    static generateToken(user, expiresIn = '24h') {
        const secret = process.env.JWT_SECRET || 'default-secret-key';
        
        const payload = {
            userId: user.id,
            username: user.username,
            email: user.email,
            role: user.role,
            roleId: user.role_id
        };

        try {
            const token = jwt.sign(payload, secret, { expiresIn });
            return token;
        } catch (error) {
            throw new Error(`Failed to generate token: ${error.message}`);
        }
    }

    /**
     * Verify and decode JWT token
     * Returns decoded payload or throws error if invalid
     */
    static verifyToken(token) {
        const secret = process.env.JWT_SECRET || 'default-secret-key';
        
        try {
            const decoded = jwt.verify(token, secret);
            return decoded;
        } catch (error) {
            throw new Error(`Invalid or expired token: ${error.message}`);
        }
    }

    /**
     * Authenticate user by username and password
     * This is the main authentication function
     */
    static async authenticate(username, password, database) {
        try {
            // Step 1: Find user by username (using parameterized query)
            const user = await database.getUserByUsername(username);

            if (!user) {
                throw new Error('User not found');
            }

            // Step 2: Check if user is active
            if (!user.is_active) {
                throw new Error('User account is deactivated');
            }

            // Step 3: Verify password using bcrypt
            const passwordValid = await this.verifyPassword(password, user.password_hash);

            if (!passwordValid) {
                throw new Error('Invalid credentials');
            }

            // Step 4: Generate JWT token
            const token = this.generateToken(user);

            return {
                success: true,
                userId: user.id,
                username: user.username,
                email: user.email,
                role: user.role,
                roleId: user.role_id,
                token
            };
        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Register new user
     * Validates input and creates account with hashed password
     */
    static async register(username, email, password, database, InputValidator) {
        try {
            // Step 1: Validate inputs
            const validatedData = InputValidator.validateRegistrationData({
                username,
                email,
                password
            });

            // Step 2: Check if user already exists
            const existingUser = await database.getUserByUsername(validatedData.username);
            if (existingUser) {
                throw new Error('Username already exists');
            }

            const existingEmail = await database.getUserByEmail(validatedData.email);
            if (existingEmail) {
                throw new Error('Email already registered');
            }

            // Step 3: Hash password
            const passwordHash = await this.hashPassword(validatedData.password);

            // Step 4: Create user with role_id = 2 (regular user)
            const result = await database.createUser(
                validatedData.username,
                validatedData.email,
                passwordHash,
                2 // user role
            );

            return {
                success: true,
                userId: result.id,
                message: 'User registered successfully'
            };
        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Change password for authenticated user
     */
    static async changePassword(userId, oldPassword, newPassword, database, InputValidator) {
        try {
            // Validate new password
            InputValidator.validatePassword(newPassword);

            // Get user
            const user = await database.getUserById(userId);
            if (!user) {
                throw new Error('User not found');
            }

            // Verify old password
            const passwordValid = await this.verifyPassword(oldPassword, user.password_hash);
            if (!passwordValid) {
                throw new Error('Current password is incorrect');
            }

            // Hash and update new password
            const newPasswordHash = await this.hashPassword(newPassword);
            await database.updateUser(userId, { password_hash: newPasswordHash });

            return {
                success: true,
                message: 'Password changed successfully'
            };
        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }
}

module.exports = AuthenticationService;
