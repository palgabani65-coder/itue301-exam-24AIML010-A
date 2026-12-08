const express = require('express');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const { getAllUsers } = require('../controllers/userController');

const router = express.Router();

router.get('/', authGuard, authorize('admin'), getAllUsers);

module.exports = router;
