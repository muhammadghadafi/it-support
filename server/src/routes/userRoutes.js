const router = require('express').Router();
const UserController = require('../controllers/userController');
const authentication = require('../middlewares/authentication');
const { onlyRole } = require('../middlewares/authorization');

router.use(authentication, onlyRole('admin'));
router.get('/', UserController.list);
router.get('/technicians', UserController.technicians);
router.patch('/:id/role', UserController.updateRole);

module.exports = router;
