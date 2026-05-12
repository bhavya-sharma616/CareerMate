const bcrypt = require('bcryptjs');
const User = require('../models/User');

const changePassword = async (
  req,
  res
) => {
  try {
    const {
      currentPassword,
      newPassword,
      confirmPassword,
    } = req.body;

    /**
     * Validation
     */
    if (
      !currentPassword ||
      !newPassword ||
      !confirmPassword
    ) {
      return res.status(400).json({
        message:
          'All fields are required',
      });
    }

    /**
     * Match confirm password
     */
    if (
      newPassword !==
      confirmPassword
    ) {
      return res.status(400).json({
        message:
          'Passwords do not match',
      });
    }

    /**
     * Password strength
     */
    const strongPassword =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

    if (
      !strongPassword.test(
        newPassword
      )
    ) {
      return res.status(400).json({
        message:
          'Password must contain at least 8 characters, one uppercase letter, one lowercase letter, and one number',
      });
    }

    /**
     * Get user
     */
    const user = await User.findById(
      req.user.id
    );

    if (!user) {
      return res.status(404).json({
        message: 'User not found',
      });
    }

    /**
     * Verify current password
     */
    const isMatch =
      await bcrypt.compare(
        currentPassword,
        user.password
      );

    if (!isMatch) {
      return res.status(401).json({
        message:
          'Current password is incorrect',
      });
    }

    /**
     * Prevent same password
     */
    const samePassword =
      await bcrypt.compare(
        newPassword,
        user.password
      );

    if (samePassword) {
      return res.status(400).json({
        message:
          'New password must be different from current password',
      });
    }

    /**
     * Hash password
     */
    const salt =
      await bcrypt.genSalt(10);

    const hashedPassword =
      await bcrypt.hash(
        newPassword,
        salt
      );

    user.password =
      hashedPassword;

    await user.save();

    res.status(200).json({
      success: true,
      message:
        'Password updated successfully. Please login again.',
    });
  } catch (error) {
    console.error(
      'CHANGE PASSWORD ERROR:',
      error
    );

    res.status(500).json({
      success: false,
      message:
        'Server error while changing password',
    });
  }
};

module.exports = {
  registerUser,
  loginUser,
  getProfile,
  changePassword,
};