const express = require('express');
const authRouter = express.Router();
const authController = require('../controllers/authController');
const hostAppController = require('../controllers/hostApplicationController');
const { isAuthenticated } = require('../middleware/auth');
const { signupValidation, loginValidation } = require('../middleware/validation');

// Auth routes
authRouter.get('/login', authController.getLogin);
authRouter.post('/login', loginValidation, authController.postLogin);
authRouter.post('/logout', authController.postLogout);
authRouter.get('/signup', authController.getSignup);
authRouter.post('/signup', signupValidation, authController.postSignup);

// Profile routes
authRouter.get('/profile', isAuthenticated, authController.getProfile);
authRouter.post('/profile/edit', isAuthenticated, authController.postUpdateProfile);

// Host application routes
authRouter.get('/apply-host', isAuthenticated, hostAppController.getApplyHost);
authRouter.post('/apply-host', isAuthenticated, hostAppController.postApplyHost);
authRouter.get('/host-application-status', isAuthenticated, hostAppController.getApplicationStatus);

module.exports = authRouter;