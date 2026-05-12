const {
  registerUser,
  loginUser,
  getProfile,
  changePassword,
} = require('../controllers/userController');

router.put(
  '/change-password',
  protect,
  changePassword
);