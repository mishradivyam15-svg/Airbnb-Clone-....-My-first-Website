const Favourite = require('../models/favourite');
const Home = require('../models/home');
const Booking = require('../models/booking');

const ITEMS_PER_PAGE = 12;

// GET /
exports.getIndex = async (req, res) => {
  try {
    const homes = await Home.find({ isHidden: false })
      .sort({ createdAt: -1 })
      .limit(8)
      .populate('host', 'firstName lastName');

    // Get user's favourites if logged in
    let userFavourites = [];
    if (req.user) {
      const favs = await Favourite.find({ userId: req.user._id });
      userFavourites = favs.map(f => f.houseId.toString());
    }

    res.render('store/index', {
      registeredHomes: homes,
      userFavourites,
      pageTitle: 'Airbnb — Find Your Next Stay',
      currentPage: 'index'
    });
  } catch (err) {
    console.error('Index error:', err);
    res.render('store/index', {
      registeredHomes: [],
      userFavourites: [],
      pageTitle: 'Airbnb — Find Your Next Stay',
      currentPage: 'index'
    });
  }
};

// GET /homes
exports.getHomes = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const search = req.query.search || '';
    const location = req.query.location || '';
    const minPrice = parseFloat(req.query.minPrice) || 0;
    const maxPrice = parseFloat(req.query.maxPrice) || Infinity;
    const sortBy = req.query.sortBy || 'newest';
    const propertyType = req.query.propertyType || '';

    // Build query
    const query = { isHidden: false };

    if (search) {
      query.$or = [
        { houseName: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    if (location) {
      query.location = { $regex: location, $options: 'i' };
    }
    if (maxPrice < Infinity) {
      query.price = { $gte: minPrice, $lte: maxPrice };
    } else if (minPrice > 0) {
      query.price = { $gte: minPrice };
    }
    if (propertyType) {
      query.propertyType = propertyType;
    }

    // Sort options
    let sortOption = {};
    switch (sortBy) {
      case 'price-low': sortOption = { price: 1 }; break;
      case 'price-high': sortOption = { price: -1 }; break;
      case 'rating': sortOption = { rating: -1 }; break;
      case 'newest': sortOption = { createdAt: -1 }; break;
      default: sortOption = { createdAt: -1 };
    }

    const totalHomes = await Home.countDocuments(query);
    const totalPages = Math.ceil(totalHomes / ITEMS_PER_PAGE);

    const homes = await Home.find(query)
      .sort(sortOption)
      .skip((page - 1) * ITEMS_PER_PAGE)
      .limit(ITEMS_PER_PAGE)
      .populate('host', 'firstName lastName');

    // Get user's favourites
    let userFavourites = [];
    if (req.user) {
      const favs = await Favourite.find({ userId: req.user._id });
      userFavourites = favs.map(f => f.houseId.toString());
    }

    // Store in recently viewed (session)
    if (!req.session.recentlyViewed) {
      req.session.recentlyViewed = [];
    }

    res.render('store/home-list', {
      registeredHomes: homes,
      userFavourites,
      pageTitle: 'Browse Homes',
      currentPage: 'Home',
      pagination: {
        currentPage: page,
        totalPages,
        totalItems: totalHomes,
        hasNext: page < totalPages,
        hasPrev: page > 1
      },
      filters: { search, location, minPrice, maxPrice: maxPrice === Infinity ? '' : maxPrice, sortBy, propertyType }
    });
  } catch (err) {
    console.error('Homes error:', err);
    req.flash('error', 'Failed to load homes.');
    res.redirect('/');
  }
};

// GET /homes/:homeId
exports.getHomeDetails = async (req, res) => {
  try {
    const homeId = req.params.homeId;
    const home = await Home.findById(homeId).populate('host', 'firstName lastName email createdAt bio');

    if (!home || home.isHidden) {
      req.flash('error', 'Home not found.');
      return res.redirect('/homes');
    }

    // Check if user has favourited this home
    let isFavourited = false;
    if (req.user) {
      const fav = await Favourite.findOne({ userId: req.user._id, houseId: homeId });
      isFavourited = !!fav;
    }

    // Get bookings for this home (to show availability)
    const bookings = await Booking.find({
      home: homeId,
      status: { $in: ['confirmed', 'pending'] },
      checkOut: { $gte: new Date() }
    }).select('checkIn checkOut');

    // Add to recently viewed
    if (req.session) {
      if (!req.session.recentlyViewed) req.session.recentlyViewed = [];
      req.session.recentlyViewed = req.session.recentlyViewed.filter(id => id !== homeId);
      req.session.recentlyViewed.unshift(homeId);
      req.session.recentlyViewed = req.session.recentlyViewed.slice(0, 10);
    }

    res.render('store/home-detail', {
      home,
      isFavourited,
      existingBookings: bookings,
      pageTitle: home.houseName,
      currentPage: 'Home',
      successMessage: req.flash('success')[0] || null,
      errorMessage: req.flash('error')[0] || null
    });
  } catch (err) {
    console.error('Home detail error:', err);
    req.flash('error', 'Failed to load home details.');
    res.redirect('/homes');
  }
};

// GET /bookings
exports.getBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate('home')
      .sort({ createdAt: -1 });

    res.render('store/bookings', {
      bookings,
      pageTitle: 'My Bookings',
      currentPage: 'bookings',
      successMessage: req.flash('success')[0] || null,
      errorMessage: req.flash('error')[0] || null
    });
  } catch (err) {
    console.error('Bookings error:', err);
    res.render('store/bookings', {
      bookings: [],
      pageTitle: 'My Bookings',
      currentPage: 'bookings',
      successMessage: null,
      errorMessage: 'Failed to load bookings.'
    });
  }
};

// GET /favourites
exports.getFavouriteList = async (req, res) => {
  try {
    const favourites = await Favourite.find({ userId: req.user._id })
      .populate('houseId');

    const favouriteHomes = favourites
      .map(fav => fav.houseId)
      .filter(home => home !== null);

    res.render('store/favourite-list', {
      favouriteHomes,
      pageTitle: 'My Favourites',
      currentPage: 'favourites',
      successMessage: req.flash('success')[0] || null,
      errorMessage: req.flash('error')[0] || null
    });
  } catch (err) {
    console.error('Favourites error:', err);
    res.render('store/favourite-list', {
      favouriteHomes: [],
      pageTitle: 'My Favourites',
      currentPage: 'favourites',
      successMessage: null,
      errorMessage: 'Failed to load favourites.'
    });
  }
};

// POST /favourites
exports.postAddToFavourite = async (req, res) => {
  try {
    const homeId = req.body.id;

    const existing = await Favourite.findOne({ userId: req.user._id, houseId: homeId });
    if (existing) {
      req.flash('error', 'Already in your favourites.');
      return res.redirect('/favourites');
    }

    const fav = new Favourite({ houseId: homeId, userId: req.user._id });
    await fav.save();
    req.flash('success', 'Added to favourites!');
    res.redirect('/favourites');
  } catch (err) {
    console.error('Add favourite error:', err);
    req.flash('error', 'Failed to add to favourites.');
    res.redirect('/homes');
  }
};

// POST /favourites/delete/:homeId
exports.postRemoveFromFavourite = async (req, res) => {
  try {
    const homeId = req.params.homeId;
    await Favourite.findOneAndDelete({ userId: req.user._id, houseId: homeId });
    req.flash('success', 'Removed from favourites.');
    res.redirect('/favourites');
  } catch (err) {
    console.error('Remove favourite error:', err);
    req.flash('error', 'Failed to remove from favourites.');
    res.redirect('/favourites');
  }
};

// POST /book/:homeId
exports.postBookHome = async (req, res) => {
  try {
    const homeId = req.params.homeId;
    const { checkIn, checkOut, guests } = req.body;

    const home = await Home.findById(homeId);
    if (!home) {
      req.flash('error', 'Home not found.');
      return res.redirect('/homes');
    }

    // Calculate nights and total price
    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkOut);
    const nights = Math.ceil((checkOutDate - checkInDate) / (1000 * 60 * 60 * 24));

    if (nights < 1) {
      req.flash('error', 'Check-out must be after check-in.');
      return res.redirect(`/homes/${homeId}`);
    }

    const totalPrice = nights * home.price;

    const booking = new Booking({
      home: homeId,
      user: req.user._id,
      checkIn: checkInDate,
      checkOut: checkOutDate,
      guests: parseInt(guests) || 1,
      totalPrice,
      status: 'confirmed'
    });

    await booking.save();
    req.flash('success', `Booking confirmed! ${nights} night(s) for ₹${totalPrice.toLocaleString()}`);
    res.redirect('/bookings');
  } catch (err) {
    console.error('Booking error:', err);
    req.flash('error', 'Failed to create booking.');
    res.redirect('/homes');
  }
};

// POST /bookings/cancel/:bookingId
exports.postCancelBooking = async (req, res) => {
  try {
    const bookingId = req.params.bookingId;
    const booking = await Booking.findById(bookingId);

    if (!booking || booking.user.toString() !== req.user._id.toString()) {
      req.flash('error', 'Booking not found.');
      return res.redirect('/bookings');
    }

    booking.status = 'cancelled';
    await booking.save();
    req.flash('success', 'Booking cancelled.');
    res.redirect('/bookings');
  } catch (err) {
    console.error('Cancel booking error:', err);
    req.flash('error', 'Failed to cancel booking.');
    res.redirect('/bookings');
  }
};

// POST /report/:homeId
exports.postReportHome = async (req, res) => {
  try {
    const homeId = req.params.homeId;
    const { reason, description } = req.body;
    const Report = require('../models/report');

    // Check for duplicate report
    const existing = await Report.findOne({ home: homeId, reportedBy: req.user._id });
    if (existing) {
      req.flash('error', 'You have already reported this listing.');
      return res.redirect(`/homes/${homeId}`);
    }

    const report = new Report({
      home: homeId,
      reportedBy: req.user._id,
      reason,
      description
    });

    await report.save();

    // Increment report count on the home
    await Home.findByIdAndUpdate(homeId, { $inc: { reportCount: 1 } });

    req.flash('success', 'Report submitted. Our team will review it.');
    res.redirect(`/homes/${homeId}`);
  } catch (err) {
    console.error('Report error:', err);
    req.flash('error', 'Failed to submit report.');
    res.redirect('/homes');
  }
};
