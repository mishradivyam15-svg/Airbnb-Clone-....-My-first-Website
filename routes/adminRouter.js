const express = require('express');
const adminRouter = express.Router();
const adminController = require('../controllers/adminController');
const { isAuthenticated, isAdmin } = require('../middleware/auth');

// All admin routes require authentication + admin role
adminRouter.use(isAuthenticated, isAdmin);

// Dashboard
adminRouter.get('/dashboard', adminController.getDashboard);

// User Management
adminRouter.get('/users', adminController.getUsers);
adminRouter.post('/users/ban/:userId', adminController.postBanUser);
adminRouter.post('/users/unban/:userId', adminController.postUnbanUser);
adminRouter.post('/users/delete/:userId', adminController.postDeleteUser);
adminRouter.post('/users/promote/:userId', adminController.postPromoteUser);
adminRouter.post('/users/demote/:userId', adminController.postDemoteUser);
adminRouter.post('/users/warn/:userId', adminController.postWarnUser);

// Host Requests
adminRouter.get('/host-requests', adminController.getPendingHosts);
adminRouter.post('/hosts/approve/:userId', adminController.postApproveHost);
adminRouter.post('/hosts/reject/:userId', adminController.postRejectHost);

// Property Management
adminRouter.get('/properties', adminController.getProperties);
adminRouter.post('/properties/hide/:homeId', adminController.postHideListing);
adminRouter.post('/properties/restore/:homeId', adminController.postRestoreListing);
adminRouter.post('/properties/delete/:homeId', adminController.postDeleteListing);

// Reports
adminRouter.get('/reports', adminController.getReports);
adminRouter.post('/reports/resolve/:reportId', adminController.postResolveReport);
adminRouter.post('/reports/dismiss/:reportId', adminController.postDismissReport);

module.exports = adminRouter;
