const router = require('express').Router();
const CategoryController = require('../controllers/categoryController');
const authentication = require('../middlewares/authentication');
const { onlyRole } = require('../middlewares/authorization');

router.use(authentication);
router.get('/', CategoryController.list);
router.post('/', onlyRole('admin'), CategoryController.create);
router.put('/:id', onlyRole('admin'), CategoryController.update);
router.delete('/:id', onlyRole('admin'), CategoryController.delete);

module.exports = router;
