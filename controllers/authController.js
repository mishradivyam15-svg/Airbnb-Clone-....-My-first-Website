const { validationResult } = require('express-validator');
const User = require('../models/user');

// GET /login
exports.getLogin = (req, res) => {
  res.render('auth/login', {
    pageTitle: 'Login',
    currentPage: 'login',
    errorMessage: req.flash('error')[0] || null,
    successMessage: req.flash('success')[0] || null,
    oldInput: { email: '' }
  });
};

// GET /signup
exports.getSignup = (req, res) => {
  res.render('auth/signup', {
    pageTitle: 'Sign Up',
    currentPage: 'signup',
    errorMessage: req.flash('error')[0] || null,
    oldInput: { firstName: '', lastName: '', email: '' }
  });
};

// POST /signup
exports.postSignup = async (req, res) => {
  const { firstName, lastName, email, password } = req.body;
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(422).render('auth/signup', {
      pageTitle: 'Sign Up',
      currentPage: 'signup',
      errorMessage: errors.array()[0].msg,
      oldInput: { firstName, lastName, email }
    });
  }

  try {
    // Check if email already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(422).render('auth/signup', {
        pageTitle: 'Sign Up',
        currentPage: 'signup',
        errorMessage: 'An account with this email already exists.',
        oldInput: { firstName, lastName, email }
      });
    }

    // Create new user
    const user = new User({
      firstName,
      lastName,
      email: email.toLowerCase(),
      password,
      role: 'user'
    });

    await user.save();
    req.flash('success', 'Account created successfully! Please log in.');
    res.redirect('/login');
  } catch (err) {
    console.error('Signup error:', err);
    req.flash('error', 'Something went wrong. Please try again.');
    res.redirect('/signup');
  }
};

// POST /login
exports.postLogin = async (req, res) => {
  const { email, password } = req.body;
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(422).render('auth/login', {
      pageTitle: 'Login',
      currentPage: 'login',
      errorMessage: errors.array()[0].msg,
      successMessage: null,
      oldInput: { email }
    });
  }

  try {
    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      return res.status(401).render('auth/login', {
        pageTitle: 'Login',
        currentPage: 'login',
        errorMessage: 'Invalid email or password.',
        successMessage: null,
        oldInput: { email }
      });
    }

    // Check if banned
    if (user.isBanned) {
      return res.status(403).render('auth/login', {
        pageTitle: 'Login',
        currentPage: 'login',
        errorMessage: `Your account has been suspended. ${user.banReason ? 'Reason: ' + user.banReason : ''}`,
        successMessage: null,
        oldInput: { email }
      });
    }

    // Verify password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).render('auth/login', {
        pageTitle: 'Login',
        currentPage: 'login',
        errorMessage: 'Invalid email or password.',
        successMessage: null,
        oldInput: { email }
      });
    }

    // Set session
    req.session.userId = user._id;
    req.session.isLoggedIn = true;
    req.session.save((err) => {
      if (err) console.error('Session save error:', err);
      res.redirect('/');
    });
  } catch (err) {
    console.error('Login error:', err);
    req.flash('error', 'Something went wrong. Please try again.');
    res.redirect('/login');
  }
};

// POST /logout
exports.postLogout = (req, res) => {
  req.session.destroy(err => {
    if (err) {
      console.error('Logout error:', err);
    }
    res.redirect('/login');
  });
};

// GET /profile
exports.getProfile = (req, res) => {
  res.render('auth/profile', {
    pageTitle: 'My Profile',
    currentPage: 'profile',
    profileUser: req.user,
    successMessage: req.flash('success')[0] || null,
    errorMessage: req.flash('error')[0] || null
  });
};

// POST /profile/edit
exports.postUpdateProfile = async (req, res) => {
  try {
    const { firstName, lastName, phone, bio } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) {
      req.flash('error', 'User not found.');
      return res.redirect('/profile');
    }

    user.firstName = firstName || user.firstName;
    user.lastName = lastName || user.lastName;
    user.phone = phone || '';
    user.bio = bio || '';

    await user.save();
    req.flash('success', 'Profile updated successfully!');
    res.redirect('/profile');
  } catch (err) {
    console.error('Profile update error:', err);
    req.flash('error', 'Failed to update profile.');
    res.redirect('/profile');
  }
};
