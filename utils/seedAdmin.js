const User = require('../models/user');

async function seedAdmin() {
  try {
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@airbnb.com';
    const existingAdmin = await User.findOne({ email: adminEmail });

    if (!existingAdmin) {
      const admin = new User({
        firstName: process.env.ADMIN_FIRST_NAME || 'Admin',
        lastName: process.env.ADMIN_LAST_NAME || 'User',
        email: adminEmail,
        password: process.env.ADMIN_PASSWORD || 'Admin123',
        role: 'admin',
        isHostApproved: true,
        hostApplicationStatus: 'approved'
      });

      await admin.save();
      console.log(`✅ Admin account seeded: ${adminEmail}`);
    }
  } catch (err) {
    console.error('Error seeding admin:', err.message);
  }
}

module.exports = seedAdmin;
