const mongoose = require('mongoose');
const Favourite = require('./favourite');

const homeSchema = new mongoose.Schema({
  houseName: {
    type: String,
    required: [true, 'House name is required'],
    trim: true
  },
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative']
  },
  location: {
    type: String,
    required: [true, 'Location is required'],
    trim: true
  },
  rating: {
    type: Number,
    required: true,
    min: 0,
    max: 5,
    default: 0
  },
  photoUrl: {
    type: String,
    default: ''
  },
  description: {
    type: String,
    default: ''
  },
  host: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  amenities: {
    type: [String],
    default: []
  },
  maxGuests: {
    type: Number,
    default: 2,
    min: 1
  },
  bedrooms: {
    type: Number,
    default: 1,
    min: 0
  },
  bathrooms: {
    type: Number,
    default: 1,
    min: 0
  },
  propertyType: {
    type: String,
    enum: ['apartment', 'house', 'villa', 'cabin', 'cottage', 'loft', 'other'],
    default: 'apartment'
  },
  isHidden: {
    type: Boolean,
    default: false
  },
  reportCount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Clean up favourites and bookings when a home is deleted
homeSchema.pre('findOneAndDelete', async function(next) {
  const homeId = this.getQuery()["_id"];
  await Favourite.deleteMany({ houseId: homeId });
  // Also delete bookings (imported dynamically to avoid circular deps)
  const Booking = mongoose.model('Booking');
  await Booking.deleteMany({ home: homeId });
  const Report = mongoose.model('Report');
  await Report.deleteMany({ home: homeId });
  next();
});

module.exports = mongoose.model('Home', homeSchema);
