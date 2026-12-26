/**
 * Role-Based Access Control (RBAC) Middleware for MAINTHUB
 */

const ROLE_PERMISSIONS = {
  Owner: ['*'],
  Administrator: ['*'],
  'Maintenance Manager': [
    'machine:read', 'machine:write', 'machine:delete',
    'sensor:read', 'sensor:write',
    'ai:read', 'ai:execute',
    'alert:read', 'alert:write', 'alert:resolve',
    'maintenance:read', 'maintenance:write', 'maintenance:delete',
    'report:read', 'report:generate',
    'settings:read'
  ],
  Technician: [
    'machine:read',
    'sensor:read', 'sensor:write',
    'ai:read',
    'alert:read', 'alert:acknowledge', 'alert:resolve',
    'maintenance:read', 'maintenance:update_status', 'maintenance:upload_report',
    'report:read'
  ],
  'Machine Operator': [
    'machine:read',
    'sensor:read',
    'ai:read',
    'alert:read', 'alert:trigger',
    'maintenance:read'
  ]
};

const requireRole = (allowedRoles = []) => {
  return (req, res, next) => {
    const userRole = (req.user && req.user.role) || 'Technician';

    if (allowedRoles.includes(userRole) || userRole === 'Owner' || userRole === 'Administrator') {
      return next();
    }

    return res.status(403).json({
      success: false,
      message: `Access denied. Role '${userRole}' does not have sufficient permissions for this operation.`
    });
  };
};

module.exports = { requireRole, ROLE_PERMISSIONS };
