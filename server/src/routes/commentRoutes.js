const router = require('express').Router();
const CommentController = require('../controllers/commentController');
const authentication = require('../middlewares/authentication');
const authorization = require('../middlewares/authorization');

router.use(authentication);
router.delete('/:id', authorization('comment', 'edit'), CommentController.delete);

module.exports = router;
