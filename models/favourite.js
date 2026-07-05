const mongoose = require('mongoose');

const favouriteSchema = new mongoose.Schema({
  houseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Home',
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

// Each user can favourite a home only once
favouriteSchema.index({ userId: 1, houseId: 1 }, { unique: true });

module.exports = mongoose.model('Favourite', favouriteSchema);
