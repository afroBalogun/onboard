const express = require('express');
const router = express.Router();
const { registerUser, getUser } = require('./user.controller');

// Register a new user
router.post('/register', registerUser);
router.get('/:id', getUser);

module.exports = router;