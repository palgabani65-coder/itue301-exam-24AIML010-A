const User = require('../models/User');

exports.getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 }).lean();
    return res.status(200).json({
      success: true,
      users,
    });
  } catch (err) {
    return next(err);
  }
};
