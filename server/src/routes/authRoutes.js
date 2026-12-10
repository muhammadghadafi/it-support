const router = require('express').Router();
const AuthController = require('../controllers/authController');
const authentication = require('../middlewares/authentication');

router.post('/register', AuthController.register);
router.post('/login', AuthController.login);
router.post('/google', AuthController.google);
router.get('/me', authentication, AuthController.me);

module.exports = router;
