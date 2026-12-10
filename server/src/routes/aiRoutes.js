const router = require('express').Router();
const AiController = require('../controllers/aiController');
const authentication = require('../middlewares/authentication');

router.post('/triage', authentication, AiController.triage);

module.exports = router;
