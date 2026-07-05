const User = require('../models/user');

// GET /apply-host
exports.getApplyHost = (req, res) => {
  res.render('auth/apply-host', {
    pageTitle: 'Apply to Become a Host',
    currentPage: 'apply-host',
    successMessage: req.flash('success')[0] || null,
    errorMessage: req.flash('error')[0] || null
  });
};

// POST /apply-host
exports.postApplyHost = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user.hostApplicationStatus === 'pending') {
      req.flash('error', 'You already have a pending host application.');
      return res.redirect('/host-application-status');
    }

    if (user.role === 'host' && user.isHostApproved) {
      req.flash('error', 'You are already an approved host!');
      return res.redirect('/host/host-home-list');
    }

    const { note } = req.body;
    user.hostApplicationStatus = 'pending';
    user.hostApplicationNote = note || '';
    user.hostApplicationDate = new Date();
    await user.save();

    req.flash('success', 'Your host application has been submitted! We will review it shortly.');
    res.redirect('/host-application-status');
  } catch (err) {
    console.error('Host application error:', err);
    req.flash('error', 'Failed to submit application. Please try again.');
    res.redirect('/apply-host');
  }
};

// GET /host-application-status
exports.getApplicationStatus = (req, res) => {
  res.render('auth/host-status', {
    pageTitle: 'Host Application Status',
    currentPage: 'host-status',
    applicationStatus: req.user.hostApplicationStatus,
    applicationDate: req.user.hostApplicationDate,
    successMessage: req.flash('success')[0] || null,
    errorMessage: req.flash('error')[0] || null
  });
};
