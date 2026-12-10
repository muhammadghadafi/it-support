const router = require('express').Router();
const ArticleController = require('../controllers/articleController');
const authentication = require('../middlewares/authentication');
const authorization = require('../middlewares/authorization');
const { onlyRole } = authorization;

router.use(authentication);
router.get('/', ArticleController.list);
router.post('/', onlyRole('technician', 'admin'), ArticleController.create);
router.get('/:id', authorization('article'), ArticleController.detail);
router.put('/:id', authorization('article', 'edit'), ArticleController.update);
router.delete('/:id', authorization('article', 'edit'), ArticleController.delete);

module.exports = router;
