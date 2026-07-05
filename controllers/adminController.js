const User = require('../models/user');
const Home = require('../models/home');
const Booking = require('../models/booking');
const Report = require('../models/report');

// GET /admin/dashboard
exports.getDashboard = async (req, res) => {
  try {
    const [
      totalUsers,
      totalHosts,
      pendingHosts,
      totalListings,
      activeListings,
      hiddenListings,
      totalBookings,
      pendingReports,
      bannedUsers
    ] = await Promise.all([
      User.countDocuments({ role: { $ne: 'admin' } }),
      User.countDocuments({ role: 'host', isHostApproved: true }),
      User.countDocuments({ hostApplicationStatus: 'pending' }),
      Home.countDocuments(),
      Home.countDocuments({ isHidden: false }),
      Home.countDocuments({ isHidden: true }),
      Booking.countDocuments(),
      Report.countDocuments({ status: 'pending' }),
      User.countDocuments({ isBanned: true })
    ]);

    // Calculate revenue
    const revenueResult = await Booking.aggregate([
      { $match: { status: { $in: ['confirmed', 'completed'] } } },
      { $group: { _id: null, total: { $sum: '$totalPrice' } } }
    ]);
    const totalRevenue = revenueResult.length > 0 ? revenueResult[0].total : 0;

    // Monthly growth (users created in last 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const newUsersThisMonth = await User.countDocuments({ createdAt: { $gte: thirtyDaysAgo } });

    // Recent activity
    const recentUsers = await User.find().sort({ createdAt: -1 }).limit(5).select('firstName lastName email role createdAt');
    const recentBookings = await Booking.find().sort({ createdAt: -1 }).limit(5).populate('user', 'firstName lastName').populate('home', 'houseName');

    res.render('admin/dashboard', {
      pageTitle: 'Admin Dashboard',
      currentPage: 'admin-dashboard',
      stats: {
        totalUsers,
        totalHosts,
        pendingHosts,
        totalListings,
        activeListings,
        hiddenListings,
        totalBookings,
        pendingReports,
        totalRevenue,
        bannedUsers,
        newUsersThisMonth
      },
      recentUsers,
      recentBookings
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    req.flash('error', 'Failed to load dashboard.');
    res.redirect('/');
  }
};

// GET /admin/users
exports.getUsers = async (req, res) => {
  try {
    const search = req.query.search || '';
    const role = req.query.role || '';
    const status = req.query.status || '';
    const page = parseInt(req.query.page) || 1;
    const limit = 20;

    const query = { role: { $ne: 'admin' } };

    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    if (role) query.role = role;
    if (status === 'banned') query.isBanned = true;
    if (status === 'active') query.isBanned = false;

    const total = await User.countDocuments(query);
    const users = await User.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.render('admin/users', {
      pageTitle: 'User Management',
      currentPage: 'admin-users',
      users,
      filters: { search, role, status },
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalItems: total
      },
      successMessage: req.flash('success')[0] || null,
      errorMessage: req.flash('error')[0] || null
    });
  } catch (err) {
    console.error('Users list error:', err);
    req.flash('error', 'Failed to load users.');
    res.redirect('/admin/dashboard');
  }
};

// POST /admin/users/ban/:userId
exports.postBanUser = async (req, res) => {
  try {
    const { reason } = req.body;
    await User.findByIdAndUpdate(req.params.userId, {
      isBanned: true,
      banReason: reason || 'Violation of terms'
    });
    req.flash('success', 'User has been banned.');
    res.redirect('/admin/users');
  } catch (err) {
    console.error('Ban user error:', err);
    req.flash('error', 'Failed to ban user.');
    res.redirect('/admin/users');
  }
};

// POST /admin/users/unban/:userId
exports.postUnbanUser = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.params.userId, {
      isBanned: false,
      banReason: ''
    });
    req.flash('success', 'User has been unbanned.');
    res.redirect('/admin/users');
  } catch (err) {
    console.error('Unban user error:', err);
    req.flash('error', 'Failed to unban user.');
    res.redirect('/admin/users');
  }
};

// POST /admin/users/delete/:userId
exports.postDeleteUser = async (req, res) => {
  try {
    const userId = req.params.userId;
    // Delete user's properties, bookings, favourites, then user
    await Home.deleteMany({ host: userId });
    await Booking.deleteMany({ user: userId });
    const Favourite = require('../models/favourite');
    await Favourite.deleteMany({ userId });
    await Report.deleteMany({ reportedBy: userId });
    await User.findByIdAndDelete(userId);

    req.flash('success', 'User and all associated data deleted.');
    res.redirect('/admin/users');
  } catch (err) {
    console.error('Delete user error:', err);
    req.flash('error', 'Failed to delete user.');
    res.redirect('/admin/users');
  }
};

// POST /admin/users/promote/:userId
exports.postPromoteUser = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.params.userId, {
      role: 'host',
      isHostApproved: true,
      hostApplicationStatus: 'approved'
    });
    req.flash('success', 'User promoted to Host.');
    res.redirect('/admin/users');
  } catch (err) {
    console.error('Promote user error:', err);
    req.flash('error', 'Failed to promote user.');
    res.redirect('/admin/users');
  }
};

// POST /admin/users/demote/:userId
exports.postDemoteUser = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.params.userId, {
      role: 'user',
      isHostApproved: false,
      hostApplicationStatus: 'none'
    });
    req.flash('success', 'Host demoted to User.');
    res.redirect('/admin/users');
  } catch (err) {
    console.error('Demote user error:', err);
    req.flash('error', 'Failed to demote user.');
    res.redirect('/admin/users');
  }
};

// GET /admin/host-requests
exports.getPendingHosts = async (req, res) => {
  try {
    const pendingUsers = await User.find({ hostApplicationStatus: 'pending' }).sort({ hostApplicationDate: 1 });

    res.render('admin/host-requests', {
      pageTitle: 'Host Requests',
      currentPage: 'admin-hosts',
      pendingUsers,
      successMessage: req.flash('success')[0] || null,
      errorMessage: req.flash('error')[0] || null
    });
  } catch (err) {
    console.error('Host requests error:', err);
    req.flash('error', 'Failed to load host requests.');
    res.redirect('/admin/dashboard');
  }
};

// POST /admin/hosts/approve/:userId
exports.postApproveHost = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.params.userId, {
      role: 'host',
      isHostApproved: true,
      hostApplicationStatus: 'approved'
    });
    req.flash('success', 'Host application approved!');
    res.redirect('/admin/host-requests');
  } catch (err) {
    console.error('Approve host error:', err);
    req.flash('error', 'Failed to approve host.');
    res.redirect('/admin/host-requests');
  }
};

// POST /admin/hosts/reject/:userId
exports.postRejectHost = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.params.userId, {
      hostApplicationStatus: 'rejected',
      isHostApproved: false
    });
    req.flash('success', 'Host application rejected.');
    res.redirect('/admin/host-requests');
  } catch (err) {
    console.error('Reject host error:', err);
    req.flash('error', 'Failed to reject host.');
    res.redirect('/admin/host-requests');
  }
};

// GET /admin/properties
exports.getProperties = async (req, res) => {
  try {
    const search = req.query.search || '';
    const status = req.query.status || '';
    const page = parseInt(req.query.page) || 1;
    const limit = 20;

    const query = {};
    if (search) {
      query.$or = [
        { houseName: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } }
      ];
    }
    if (status === 'hidden') query.isHidden = true;
    if (status === 'active') query.isHidden = false;
    if (status === 'reported') query.reportCount = { $gt: 0 };

    const total = await Home.countDocuments(query);
    const properties = await Home.find(query)
      .populate('host', 'firstName lastName email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.render('admin/properties', {
      pageTitle: 'Property Management',
      currentPage: 'admin-properties',
      properties,
      filters: { search, status },
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalItems: total
      },
      successMessage: req.flash('success')[0] || null,
      errorMessage: req.flash('error')[0] || null
    });
  } catch (err) {
    console.error('Properties error:', err);
    req.flash('error', 'Failed to load properties.');
    res.redirect('/admin/dashboard');
  }
};

// POST /admin/properties/hide/:homeId
exports.postHideListing = async (req, res) => {
  try {
    await Home.findByIdAndUpdate(req.params.homeId, { isHidden: true });
    req.flash('success', 'Listing hidden.');
    res.redirect('/admin/properties');
  } catch (err) {
    req.flash('error', 'Failed to hide listing.');
    res.redirect('/admin/properties');
  }
};

// POST /admin/properties/restore/:homeId
exports.postRestoreListing = async (req, res) => {
  try {
    await Home.findByIdAndUpdate(req.params.homeId, { isHidden: false });
    req.flash('success', 'Listing restored.');
    res.redirect('/admin/properties');
  } catch (err) {
    req.flash('error', 'Failed to restore listing.');
    res.redirect('/admin/properties');
  }
};

// POST /admin/properties/delete/:homeId
exports.postDeleteListing = async (req, res) => {
  try {
    await Home.findByIdAndDelete(req.params.homeId);
    req.flash('success', 'Listing deleted permanently.');
    res.redirect('/admin/properties');
  } catch (err) {
    req.flash('error', 'Failed to delete listing.');
    res.redirect('/admin/properties');
  }
};

// GET /admin/reports
exports.getReports = async (req, res) => {
  try {
    const status = req.query.status || 'pending';
    const reports = await Report.find({ status })
      .populate('home', 'houseName location photoUrl')
      .populate('reportedBy', 'firstName lastName email')
      .sort({ createdAt: -1 });

    res.render('admin/reports', {
      pageTitle: 'Reports',
      currentPage: 'admin-reports',
      reports,
      filterStatus: status,
      successMessage: req.flash('success')[0] || null,
      errorMessage: req.flash('error')[0] || null
    });
  } catch (err) {
    console.error('Reports error:', err);
    req.flash('error', 'Failed to load reports.');
    res.redirect('/admin/dashboard');
  }
};

// POST /admin/reports/resolve/:reportId
exports.postResolveReport = async (req, res) => {
  try {
    const report = await Report.findById(req.params.reportId);
    if (report) {
      report.status = 'resolved';
      report.adminNote = req.body.note || '';
      report.resolvedBy = req.user._id;
      await report.save();

      // Hide the reported listing
      await Home.findByIdAndUpdate(report.home, { isHidden: true });
    }
    req.flash('success', 'Report resolved and listing hidden.');
    res.redirect('/admin/reports');
  } catch (err) {
    req.flash('error', 'Failed to resolve report.');
    res.redirect('/admin/reports');
  }
};

// POST /admin/reports/dismiss/:reportId
exports.postDismissReport = async (req, res) => {
  try {
    await Report.findByIdAndUpdate(req.params.reportId, {
      status: 'dismissed',
      adminNote: req.body.note || '',
      resolvedBy: req.user._id
    });
    req.flash('success', 'Report dismissed.');
    res.redirect('/admin/reports');
  } catch (err) {
    req.flash('error', 'Failed to dismiss report.');
    res.redirect('/admin/reports');
  }
};

// POST /admin/users/warn/:userId
exports.postWarnUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    if (user) {
      user.warningCount += 1;
      // Auto-ban after 3 warnings
      if (user.warningCount >= 3) {
        user.isBanned = true;
        user.banReason = 'Banned after 3 warnings for repeated violations.';
      }
      await user.save();
    }
    req.flash('success', `Warning issued. Total warnings: ${user.warningCount}`);
    res.redirect('/admin/reports');
  } catch (err) {
    req.flash('error', 'Failed to warn user.');
    res.redirect('/admin/reports');
  }
};
