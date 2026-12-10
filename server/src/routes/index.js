const router = require('express').Router();

router.use('/auth', require('./authRoutes'));
router.use('/categories', require('./categoryRoutes'));
router.use('/tickets', require('./ticketRoutes'));
router.use('/comments', require('./commentRoutes'));
router.use('/articles', require('./articleRoutes'));
router.use('/users', require('./userRoutes'));
router.use('/dashboard', require('./dashboardRoutes'));
router.use('/ai', require('./aiRoutes'));

module.exports = router;
