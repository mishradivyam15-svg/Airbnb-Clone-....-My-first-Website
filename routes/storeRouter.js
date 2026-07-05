const express = require('express');
const storeRouter = express.Router();
const storeController = require('../controllers/storeController');
const { isAuthenticated } = require('../middleware/auth');

// Public routes
storeRouter.get('/', storeController.getIndex);
storeRouter.get('/homes', storeController.getHomes);
storeRouter.get('/homes/:homeId', storeController.getHomeDetails);

// Protected routes (require login)
storeRouter.get('/bookings', isAuthenticated, storeController.getBookings);
storeRouter.get('/favourites', isAuthenticated, storeController.getFavouriteList);
storeRouter.post('/favourites', isAuthenticated, storeController.postAddToFavourite);
storeRouter.post('/favourites/delete/:homeId', isAuthenticated, storeController.postRemoveFromFavourite);

// Booking routes
storeRouter.post('/book/:homeId', isAuthenticated, storeController.postBookHome);
storeRouter.post('/bookings/cancel/:bookingId', isAuthenticated, storeController.postCancelBooking);

// Report routes
storeRouter.post('/report/:homeId', isAuthenticated, storeController.postReportHome);

module.exports = storeRouter;
