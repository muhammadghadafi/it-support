const router = require('express').Router();
const TicketController = require('../controllers/ticketController');
const CommentController = require('../controllers/commentController');
const authentication = require('../middlewares/authentication');
const authorization = require('../middlewares/authorization');
const upload = require('../middlewares/upload');
const { onlyRole } = authorization;

router.use(authentication);
router.get('/', TicketController.list);
router.post('/', upload.single('attachment'), TicketController.create);
router.get('/:id', authorization('ticket'), TicketController.detail);
router.put('/:id', authorization('ticket', 'edit'), upload.single('attachment'), TicketController.update);
router.delete('/:id', authorization('ticket', 'edit'), TicketController.delete);
router.patch('/:id/assign', onlyRole('admin'), TicketController.assign);
router.patch('/:id/status', authorization('ticket'), TicketController.updateStatus);
router.get('/:id/comments', authorization('ticket'), CommentController.list);
router.post('/:id/comments', authorization('ticket'), CommentController.create);

module.exports = router;
