const router = require('express').Router();
const DashboardController = require('../controllers/dashboardController');
const authentication = require('../middlewares/authentication');
const { onlyRole } = require('../middlewares/authorization');

router.get('/stats', authentication, onlyRole('technician', 'admin'), DashboardController.stats);

module.exports = router;
