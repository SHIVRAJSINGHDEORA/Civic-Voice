const express = require('express');
const router = express.Router();
const { register, login, getMe, updateLanguage } = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth');
const { validateRegister, validateLogin, handleValidationErrors } = require('../middleware/validate');

router.post('/register', validateRegister, handleValidationErrors, register);
router.post('/login', validateLogin, handleValidationErrors, login);
router.get('/me', authenticate, getMe);
router.patch('/language', authenticate, updateLanguage);

module.exports = router;
