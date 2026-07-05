// Authentication & Authorization Middleware

// Check if user is logged in
exports.isAuthenticated = (req, res, next) => {
  if (req.session && req.session.userId) {
    return next();
  }
  req.flash('error', 'Please log in to access this page.');
  return res.redirect('/login');
};

// Check if user is admin
exports.isAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    return next();
  }
  req.flash('error', 'Access denied. Admin privileges required.');
  return res.redirect('/');
};

// Check if user is an approved host
exports.isHost = (req, res, next) => {
  if (req.user && req.user.role === 'host' && req.user.isHostApproved) {
    return next();
  }
  if (req.user && req.user.role === 'admin') {
    return next();
  }
  req.flash('error', 'Access denied. Approved host status required.');
  return res.redirect('/');
};

// Check if user is NOT banned
exports.isNotBanned = (req, res, next) => {
  if (req.user && req.user.isBanned) {
    req.session.destroy();
    return res.redirect('/login');
  }
  return next();
};

// Role-based authorization factory
exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      req.flash('error', 'You do not have permission to perform this action.');
      return res.redirect('/');
    }
    next();
  };
};
