const express = require('express');
const auth = require('../controllers/authController');
const router = express.Router();

router.get('/login', auth.login);
router.get('/callback', auth.callback);

module.exports = router;
