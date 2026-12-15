const express = require('express');
const {
  login,
  getMe,
  changePassword,
  getActivation,
  activateAccount,
  createStreamlitTicket,
  exchangeStreamlitTicket,
} = require('../controllers/auth.controller');

const validate = require('../middlewares/validate');
const authenticate = require('../middlewares/authenticate');

const {
  loginSchema,
  changePasswordSchema,
  activationQuerySchema,
  activateAccountSchema,
} = require('../validations/auth.schema');

const router = express.Router();

router.post('/login', validate(loginSchema), login);

router.get('/activation', validate(activationQuerySchema), getActivation);
router.post('/activate', validate(activateAccountSchema), activateAccount);

router.get('/me', authenticate, getMe);

router.patch(
  '/password',
  authenticate,
  validate(changePasswordSchema),
  changePassword
);

// Membuat tiket dari sesi login website.
router.post('/streamlit-ticket', authenticate, createStreamlitTicket);

// Menukar tiket menjadi identitas pengguna untuk Streamlit.
router.post('/streamlit-ticket/exchange', exchangeStreamlitTicket);

module.exports = router;
