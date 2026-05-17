import express from 'express';
import { register, login, getMe, updateProfile } from '../../controllers/authController.js';
import protect from '../../middleware/auth.js';
import { validateRegister, validateLogin } from '../../middleware/validation.js';
import { authLimiter } from '../../middleware/rateLimiter.js';

const router = express.Router();

router.post('/register', authLimiter, validateRegister, register);
router.post('/login',    authLimiter, validateLogin,    login);
router.get('/me',        protect, getMe);
router.put('/update-profile', protect, updateProfile);

export default router;