const Home = require('../models/home');
const { validationResult } = require('express-validator');

// GET /host/add-home
exports.getAddHome = (req, res) => {
  res.render('host/edit-home', {
    pageTitle: 'Add Home to Airbnb',
    currentPage: 'addHome',
    editing: false,
    errorMessage: req.flash('error')[0] || null,
    successMessage: req.flash('success')[0] || null
  });
};

// GET /host/edit-home/:homeId
exports.getEditHome = async (req, res) => {
  try {
    const homeId = req.params.homeId;
    const editing = req.query.editing === 'true';

    const home = await Home.findById(homeId);
    if (!home) {
      req.flash('error', 'Home not found.');
      return res.redirect('/host/host-home-list');
    }

    // Ensure host owns this property (admins can also edit)
    if (home.host.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      req.flash('error', 'You can only edit your own properties.');
      return res.redirect('/host/host-home-list');
    }

    res.render('host/edit-home', {
      home,
      pageTitle: 'Edit your Home',
      currentPage: 'host-homes',
      editing,
      errorMessage: req.flash('error')[0] || null,
      successMessage: req.flash('success')[0] || null
    });
  } catch (err) {
    console.error('Edit home error:', err);
    req.flash('error', 'Something went wrong.');
    res.redirect('/host/host-home-list');
  }
};

// GET /host/host-home-list
exports.getHostHomes = async (req, res) => {
  try {
    // Only show the logged-in host's properties
    const registeredHomes = await Home.find({ host: req.user._id }).sort({ createdAt: -1 });
    res.render('host/host-home-list', {
      registeredHomes,
      pageTitle: 'My Listings',
      currentPage: 'host-homes',
      successMessage: req.flash('success')[0] || null,
      errorMessage: req.flash('error')[0] || null
    });
  } catch (err) {
    console.error('Host homes error:', err);
    req.flash('error', 'Failed to load your listings.');
    res.redirect('/');
  }
};

// POST /host/add-home
exports.postAddHome = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    req.flash('error', errors.array()[0].msg);
    return res.redirect('/host/add-home');
  }

  try {
    const { houseName, price, location, rating, photoUrl, description, propertyType, maxGuests, bedrooms, bathrooms, amenities } = req.body;

    const home = new Home({
      houseName,
      price: parseFloat(price),
      location,
      rating: parseFloat(rating) || 0,
      photoUrl: photoUrl || '',
      description: description || '',
      propertyType: propertyType || 'apartment',
      maxGuests: parseInt(maxGuests) || 2,
      bedrooms: parseInt(bedrooms) || 1,
      bathrooms: parseInt(bathrooms) || 1,
      amenities: amenities ? (Array.isArray(amenities) ? amenities : [amenities]) : [],
      host: req.user._id
    });

    await home.save();
    req.flash('success', 'Home listed successfully!');
    res.redirect('/host/host-home-list');
  } catch (err) {
    console.error('Add home error:', err);
    req.flash('error', 'Failed to add home. Please try again.');
    res.redirect('/host/add-home');
  }
};

// POST /host/edit-home
exports.postEditHome = async (req, res) => {
  try {
    const { id, houseName, price, location, rating, photoUrl, description, propertyType, maxGuests, bedrooms, bathrooms, amenities } = req.body;

    const home = await Home.findById(id);
    if (!home) {
      req.flash('error', 'Home not found.');
      return res.redirect('/host/host-home-list');
    }

    // Ensure host owns this property
    if (home.host.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      req.flash('error', 'You can only edit your own properties.');
      return res.redirect('/host/host-home-list');
    }

    home.houseName = houseName;
    home.price = parseFloat(price);
    home.location = location;
    home.rating = parseFloat(rating) || home.rating;
    home.photoUrl = photoUrl || home.photoUrl;
    home.description = description || home.description;
    home.propertyType = propertyType || home.propertyType;
    home.maxGuests = parseInt(maxGuests) || home.maxGuests;
    home.bedrooms = parseInt(bedrooms) || home.bedrooms;
    home.bathrooms = parseInt(bathrooms) || home.bathrooms;
    home.amenities = amenities ? (Array.isArray(amenities) ? amenities : [amenities]) : home.amenities;

    await home.save();
    req.flash('success', 'Home updated successfully!');
    res.redirect('/host/host-home-list');
  } catch (err) {
    console.error('Edit home error:', err);
    req.flash('error', 'Failed to update home.');
    res.redirect('/host/host-home-list');
  }
};

// POST /host/delete-home/:homeId
exports.postDeleteHome = async (req, res) => {
  try {
    const homeId = req.params.homeId;
    const home = await Home.findById(homeId);

    if (!home) {
      req.flash('error', 'Home not found.');
      return res.redirect('/host/host-home-list');
    }

    // Ensure host owns this property
    if (home.host.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      req.flash('error', 'You can only delete your own properties.');
      return res.redirect('/host/host-home-list');
    }

    await Home.findByIdAndDelete(homeId);
    req.flash('success', 'Home deleted successfully.');
    res.redirect('/host/host-home-list');
  } catch (err) {
    console.error('Delete home error:', err);
    req.flash('error', 'Failed to delete home.');
    res.redirect('/host/host-home-list');
  }
};