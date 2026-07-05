const express = require('express');
const hostRouter = express.Router();
const hostController = require('../controllers/hostController');
const { isAuthenticated, isHost } = require('../middleware/auth');
const { homeValidation } = require('../middleware/validation');

// All host routes require authentication + approved host status
hostRouter.use(isAuthenticated, isHost);

hostRouter.get('/add-home', hostController.getAddHome);
hostRouter.post('/add-home', homeValidation, hostController.postAddHome);
hostRouter.get('/host-home-list', hostController.getHostHomes);
hostRouter.get('/edit-home/:homeId', hostController.getEditHome);
hostRouter.post('/edit-home', homeValidation, hostController.postEditHome);
hostRouter.post('/delete-home/:homeId', hostController.postDeleteHome);

module.exports = hostRouter;
