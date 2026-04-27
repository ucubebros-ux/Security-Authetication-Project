/**
 * Activity 1: Input Validation Module
 * 
 * This module provides comprehensive input validation functions to prevent:
 * - SQL Injection attacks
 * - Cross-Site Scripting (XSS) attacks
 * - Data integrity issues
 */

const validator = require('validator');

class InputValidator {
    /**
     * Validate username
     * Prevents SQL injection and XSS by checking format and sanitizing
     */
    static validateUsername(username) {
        if (!username || typeof username !== 'string') {
            throw new Error('Username must be a non-empty string');
        }

        const trimmed = username.trim();

        // Check length constraints
        if (trimmed.length < 3 || trimmed.length > 20) {
            throw new Error('Username must be between 3 and 20 characters');
        }

        // Only allow alphanumeric characters, underscores, and hyphens
        // This is a whitelist approach, rejecting anything that doesn't match
        if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
            throw new Error('Username can only contain letters, numbers, underscores, and hyphens');
        }

        return trimmed;
    }

    /**
     * Validate email
     * Uses validator library to ensure proper email format
     */
    static validateEmail(email) {
        if (!email || typeof email !== 'string') {
            throw new Error('Email must be a non-empty string');
        }

        const trimmed = email.trim().toLowerCase();

        // Check length
        if (trimmed.length > 254) {
            throw new Error('Email is too long');
        }

        // Validate email format
        if (!validator.isEmail(trimmed)) {
            throw new Error('Invalid email format');
        }

        return trimmed;
    }

    /**
     * Validate password
     * Enforces strong password requirements
     */
    static validatePassword(password) {
        if (!password || typeof password !== 'string') {
            throw new Error('Password must be a non-empty string');
        }

        // Check minimum length
        if (password.length < 8) {
            throw new Error('Password must be at least 8 characters long');
        }

        // Check maximum length to prevent DOS attacks
        if (password.length > 128) {
            throw new Error('Password is too long');
        }

        // Require uppercase letter
        if (!/[A-Z]/.test(password)) {
            throw new Error('Password must contain at least one uppercase letter');
        }

        // Require lowercase letter
        if (!/[a-z]/.test(password)) {
            throw new Error('Password must contain at least one lowercase letter');
        }

        // Require number
        if (!/[0-9]/.test(password)) {
            throw new Error('Password must contain at least one number');
        }

        // Require special character
        if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
            throw new Error('Password must contain at least one special character');
        }

        return password;
    }

    /**
     * Sanitize string input to prevent XSS
     * Escapes special characters that could be used in attacks
     */
    static sanitizeString(input) {
        if (typeof input !== 'string') {
            return '';
        }

        return validator.escape(input.trim());
    }

    /**
     * Sanitize SQL-like input
     * Additional layer of protection against SQL injection
     */
    static sanitizeSqlInput(input) {
        if (typeof input !== 'string') {
            return '';
        }

        // Remove or escape dangerous SQL characters
        // This complements parameterized queries
        return input
            .replace(/'/g, "''")  // Escape single quotes
            .replace(/"/g, '""')  // Escape double quotes
            .trim();
    }

    /**
     * Validate data type and length
     * Generic validation for various input types
     */
    static validateLength(input, minLength, maxLength) {
        if (typeof input !== 'string') {
            throw new Error('Input must be a string');
        }

        const trimmed = input.trim();

        if (trimmed.length < minLength) {
            throw new Error(`Input must be at least ${minLength} characters`);
        }

        if (trimmed.length > maxLength) {
            throw new Error(`Input must not exceed ${maxLength} characters`);
        }

        return trimmed;
    }

    /**
     * Validate alphanumeric input
     * Useful for IDs and codes
     */
    static validateAlphanumeric(input) {
        if (!input || typeof input !== 'string') {
            throw new Error('Input must be a non-empty string');
        }

        if (!/^[a-zA-Z0-9]+$/.test(input.trim())) {
            throw new Error('Input must contain only alphanumeric characters');
        }

        return input.trim();
    }

    /**
     * Validate numeric input
     * Prevents non-numeric strings from being treated as numbers
     */
    static validateNumeric(input) {
        if (input === null || input === undefined || input === '') {
            throw new Error('Input must not be empty');
        }

        const num = Number(input);

        if (isNaN(num)) {
            throw new Error('Input must be a valid number');
        }

        return num;
    }

    /**
     * Validate URL
     * Prevents malicious URLs
     */
    static validateUrl(url) {
        if (!url || typeof url !== 'string') {
            throw new Error('URL must be a non-empty string');
        }

        if (!validator.isURL(url.trim())) {
            throw new Error('Invalid URL format');
        }

        return url.trim();
    }

    /**
     * Validate phone number
     * Basic international phone number validation
     */
    static validatePhoneNumber(phone) {
        if (!phone || typeof phone !== 'string') {
            throw new Error('Phone number must be a non-empty string');
        }

        // Remove spaces and hyphens for validation
        const cleaned = phone.trim().replace(/[\s\-]/g, '');

        // Check if it contains only digits and optional + at the start
        if (!/^\+?[0-9]{7,15}$/.test(cleaned)) {
            throw new Error('Invalid phone number format');
        }

        return phone.trim();
    }

    /**
     * Validate search query
     * Prevents injection attacks in search functionality
     */
    static validateSearchQuery(query) {
        if (!query || typeof query !== 'string') {
            throw new Error('Search query must be a non-empty string');
        }

        const trimmed = query.trim();

        if (trimmed.length > 255) {
            throw new Error('Search query is too long');
        }

        // Allow only alphanumeric, spaces, and safe characters
        if (!/^[a-zA-Z0-9\s\-_.@+]+$/.test(trimmed)) {
            throw new Error('Search query contains invalid characters');
        }

        return trimmed;
    }

    /**
     * Batch validation function
     * Validates multiple fields at once
     */
    static validateRegistrationData(data) {
        const errors = [];

        try {
            data.username = this.validateUsername(data.username);
        } catch (error) {
            errors.push(error.message);
        }

        try {
            data.email = this.validateEmail(data.email);
        } catch (error) {
            errors.push(error.message);
        }

        try {
            data.password = this.validatePassword(data.password);
        } catch (error) {
            errors.push(error.message);
        }

        if (errors.length > 0) {
            throw new Error(errors.join('; '));
        }

        return data;
    }
}

module.exports = InputValidator;
