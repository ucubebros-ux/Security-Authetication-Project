/**
 * Form Validation Module
 * Activity 1: Input Validation
 * 
 * This module provides client-side input validation to prevent malicious inputs.
 * It complements server-side validation for comprehensive security.
 */

class FormValidator {
    constructor(formId) {
        this.form = document.getElementById(formId);
        this.form.addEventListener('submit', (e) => this.handleSubmit(e));
    }

    /**
     * Validate username against security rules
     */
    validateUsername(username) {
        const errors = [];
        
        // Check length
        if (username.length < 3 || username.length > 20) {
            errors.push('Username must be between 3 and 20 characters');
        }
        
        // Check for invalid characters - only alphanumeric, underscore, hyphen allowed
        if (!/^[a-zA-Z0-9_-]+$/.test(username)) {
            errors.push('Username can only contain letters, numbers, underscores, and hyphens');
        }
        
        return errors;
    }

    /**
     * Validate email format
     */
    validateEmail(email) {
        const errors = [];
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        
        if (!emailRegex.test(email)) {
            errors.push('Please enter a valid email address');
        }
        
        return errors;
    }

    /**
     * Validate password strength
     */
    validatePassword(password) {
        const errors = [];
        
        if (password.length < 8) {
            errors.push('Password must be at least 8 characters long');
        }
        
        if (!/[a-z]/.test(password)) {
            errors.push('Password must contain lowercase letters');
        }
        
        if (!/[A-Z]/.test(password)) {
            errors.push('Password must contain uppercase letters');
        }
        
        if (!/[0-9]/.test(password)) {
            errors.push('Password must contain numbers');
        }
        
        if (!/[!@#$%^&*]/.test(password)) {
            errors.push('Password must contain special characters (!@#$%^&*)');
        }
        
        return errors;
    }

    /**
     * Validate password confirmation
     */
    validatePasswordConfirmation(password, confirmPassword) {
        const errors = [];
        
        if (password !== confirmPassword) {
            errors.push('Passwords do not match');
        }
        
        return errors;
    }

    /**
     * Display validation errors
     */
    displayError(elementId, message) {
        const errorElement = document.getElementById(elementId);
        if (errorElement) {
            errorElement.textContent = message;
            errorElement.style.display = message ? 'block' : 'none';
        }
    }

    /**
     * Handle form submission with validation
     */
    handleSubmit(e) {
        e.preventDefault();
        
        // Clear all previous errors
        const errorElements = this.form.querySelectorAll('.error');
        errorElements.forEach(el => el.style.display = 'none');
        
        let isValid = true;
        
        // Validate based on form type
        if (this.form.id === 'registrationForm') {
            isValid = this.validateRegistration();
        } else if (this.form.id === 'loginForm') {
            isValid = this.validateLogin();
        }
        
        if (isValid) {
            // Submit form via AJAX
            this.submitForm();
        }
    }

    /**
     * Validate registration form
     */
    validateRegistration() {
        const username = document.getElementById('username').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        
        let isValid = true;
        
        // Validate username
        const usernameErrors = this.validateUsername(username);
        if (usernameErrors.length > 0) {
            this.displayError('usernameError', usernameErrors[0]);
            isValid = false;
        }
        
        // Validate email
        const emailErrors = this.validateEmail(email);
        if (emailErrors.length > 0) {
            this.displayError('emailError', emailErrors[0]);
            isValid = false;
        }
        
        // Validate password
        const passwordErrors = this.validatePassword(password);
        if (passwordErrors.length > 0) {
            this.displayError('passwordError', passwordErrors[0]);
            isValid = false;
        }
        
        // Validate password confirmation
        const confirmErrors = this.validatePasswordConfirmation(password, confirmPassword);
        if (confirmErrors.length > 0) {
            this.displayError('confirmPasswordError', confirmErrors[0]);
            isValid = false;
        }
        
        return isValid;
    }

    /**
     * Validate login form
     */
    validateLogin() {
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        
        let isValid = true;
        
        // Check fields are not empty
        if (!username) {
            this.displayError('usernameError', 'Username is required');
            isValid = false;
        }
        
        if (!password) {
            this.displayError('passwordError', 'Password is required');
            isValid = false;
        }
        
        return isValid;
    }

    /**
     * Submit form via AJAX
     */
    submitForm() {
        const formData = new FormData(this.form);
        const url = this.form.action;
        const method = this.form.method.toUpperCase();
        
        fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(Object.fromEntries(formData))
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                document.getElementById('successMessage').style.display = 'block';
                setTimeout(() => {
                    window.location.href = data.redirect || '/dashboard.html';
                }, 2000);
            } else {
                const errorMessage = document.getElementById('errorMessage');
                if (errorMessage) {
                    errorMessage.textContent = data.message || 'An error occurred';
                    errorMessage.style.display = 'block';
                }
            }
        })
        .catch(error => {
            console.error('Error:', error);
            const errorMessage = document.getElementById('errorMessage');
            if (errorMessage) {
                errorMessage.textContent = 'An error occurred. Please try again.';
                errorMessage.style.display = 'block';
            }
        });
    }
}

// Initialize forms when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('registrationForm')) {
        new FormValidator('registrationForm');
    }
    
    if (document.getElementById('loginForm')) {
        new FormValidator('loginForm');
    }
});
