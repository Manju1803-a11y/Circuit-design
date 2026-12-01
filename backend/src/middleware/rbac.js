const { AppError } = require('./errorHandler');

function requireRoles(...allowedSlugs) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError(401, 'Authentication required'));
    }
    if (
      req.user.roleSlug === 'super_admin' ||
      allowedSlugs.includes(req.user.roleSlug)
    ) {
      return next();
    }
    return next(new AppError(403, 'You do not have role access to this resource'));
  };
}

function requirePermissions(...requiredPerms) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError(401, 'Authentication required'));
    }
    if (req.user.roleSlug === 'super_admin') {
      return next();
    }
    const userPerms = new Set(req.user.permissions || []);
    const hasAll = requiredPerms.every((perm) => userPerms.has(perm));
    if (!hasAll) {
      return next(new AppError(403, `Missing required permission: ${requiredPerms.join(', ')}`));
    }
    return next();
  };
}

module.exports = {
  requireRoles,
  requirePermissions,
};
