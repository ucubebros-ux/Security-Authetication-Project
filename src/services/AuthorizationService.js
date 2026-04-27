/**
 * Activity 2: Authorization Module (Role-Based Access Control)
 * 
 * This module implements:
 * - Role-based access control (RBAC)
 * - Permission checking
 * - Middleware for route protection
 */

class AuthorizationService {
    /**
     * Define role hierarchy and permissions
     * roles: admin has all permissions, user has standard permissions, viewer has read-only
     */
    static ROLES = {
        admin: {
            id: 1,
            name: 'admin',
            permissions: [
                'view_users',
                'create_users',
                'update_users',
                'delete_users',
                'view_audit_logs',
                'manage_roles',
                'view_dashboard',
                'manage_settings'
            ]
        },
        user: {
            id: 2,
            name: 'user',
            permissions: [
                'view_own_profile',
                'update_own_profile',
                'view_dashboard',
                'access_features'
            ]
        },
        viewer: {
            id: 3,
            name: 'viewer',
            permissions: [
                'view_dashboard',
                'view_reports'
            ]
        }
    };

    /**
     * Check if user has a specific permission
     */
    static hasPermission(userRole, requiredPermission) {
        if (!userRole || !this.ROLES[userRole]) {
            return false;
        }

        const role = this.ROLES[userRole];
        return role.permissions.includes(requiredPermission);
    }

    /**
     * Check if user has all required permissions
     */
    static hasAllPermissions(userRole, requiredPermissions) {
        if (!Array.isArray(requiredPermissions)) {
            requiredPermissions = [requiredPermissions];
        }

        return requiredPermissions.every(permission =>
            this.hasPermission(userRole, permission)
        );
    }

    /**
     * Check if user has any of the required permissions
     */
    static hasAnyPermission(userRole, requiredPermissions) {
        if (!Array.isArray(requiredPermissions)) {
            requiredPermissions = [requiredPermissions];
        }

        return requiredPermissions.some(permission =>
            this.hasPermission(userRole, permission)
        );
    }

    /**
     * Middleware: Check if user is authenticated
     * Verifies JWT token and attaches user info to request
     */
    static requireAuth(AuthenticationService) {
        return (req, res, next) => {
            try {
                const token = req.headers.authorization?.split(' ')[1];

                if (!token) {
                    return res.status(401).json({
                        success: false,
                        message: 'No token provided'
                    });
                }

                const decoded = AuthenticationService.verifyToken(token);
                req.user = decoded;
                next();
            } catch (error) {
                return res.status(401).json({
                    success: false,
                    message: 'Invalid or expired token'
                });
            }
        };
    }

    /**
     * Middleware: Check if user has required role
     */
    static requireRole(...allowedRoles) {
        return (req, res, next) => {
            if (!req.user) {
                return res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
            }

            const userRole = req.user.role || req.user.roleId;

            // Find role name from roleId if needed
            let roleName = null;
            for (const [name, roleInfo] of Object.entries(this.ROLES)) {
                if (roleInfo.id === userRole || name === userRole) {
                    roleName = name;
                    break;
                }
            }

            if (!allowedRoles.includes(roleName)) {
                return res.status(403).json({
                    success: false,
                    message: 'Insufficient permissions'
                });
            }

            next();
        };
    }

    /**
     * Middleware: Check if user has required permission
     */
    static requirePermission(...requiredPermissions) {
        return (req, res, next) => {
            if (!req.user) {
                return res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
            }

            const userRole = req.user.role || req.user.roleId;

            // Find role name from roleId if needed
            let roleName = null;
            for (const [name, roleInfo] of Object.entries(this.ROLES)) {
                if (roleInfo.id === userRole || name === userRole) {
                    roleName = name;
                    break;
                }
            }

            if (!this.hasAllPermissions(roleName, requiredPermissions)) {
                return res.status(403).json({
                    success: false,
                    message: 'You do not have permission to access this resource'
                });
            }

            next();
        };
    }

    /**
     * Check if user can access their own resource
     * Prevents unauthorized access to other users' data
     */
    static canAccessOwnResource(userId, targetUserId, isAdmin = false) {
        if (isAdmin) {
            return true; // Admins can access any resource
        }

        return userId === targetUserId;
    }

    /**
     * Get all permissions for a role
     */
    static getPermissions(role) {
        if (!this.ROLES[role]) {
            return [];
        }

        return this.ROLES[role].permissions;
    }

    /**
     * Get all roles
     */
    static getAllRoles() {
        return Object.values(this.ROLES);
    }

    /**
     * Check if role exists
     */
    static roleExists(role) {
        return !!this.ROLES[role];
    }
}

module.exports = AuthorizationService;
