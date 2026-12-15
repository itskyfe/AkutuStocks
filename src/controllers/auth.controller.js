const jwt = require('jsonwebtoken');
const jwtConfig = require('../config/jwt');

const {
  login: loginService,
  changePassword: changePasswordService,
  getActivation: getActivationService,
  activateAccount: activateAccountService,
} = require('../services/auth.service');

const {
  createTicket,
  consumeTicket,
} = require('../services/streamlit-auth.service');

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const result = await loginService(email, password);

    return res.status(200).json({
      success: true,
      message: 'Login berhasil',
      data: {
        token: result.token,
        user: result.user,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      message: 'Data user berhasil didapatkan',
      data: {
        id: req.user.id,
        role: req.user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { current_password, new_password } = req.body;

    await changePasswordService(
      req.user.id,
      current_password,
      new_password
    );

    return res.status(200).json({
      success: true,
      message: 'Password berhasil diubah',
      data: null,
    });
  } catch (error) {
    next(error);
  }
};

const getActivation = async (req, res, next) => {
  try {
    const { token } = req.query;
    const data = await getActivationService(token);

    return res.status(200).json({
      success: true,
      message: 'Data aktivasi berhasil didapatkan',
      data,
    });
  } catch (error) {
    next(error);
  }
};

const activateAccount = async (req, res, next) => {
  try {
    const { token, password } = req.body;
    const data = await activateAccountService(token, password);

    return res.status(200).json({
      success: true,
      message: 'Akun berhasil diaktifkan',
      data,
    });
  } catch (error) {
    next(error);
  }
};

const createStreamlitTicket = async (req, res, next) => {
  try {
    const ticket = await createTicket(req.user);

    return res.status(200).json({
      success: true,
      message: 'Tiket Streamlit berhasil dibuat',
      data: { ticket },
    });
  } catch (error) {
    next(error);
  }
};

const exchangeStreamlitTicket = async (req, res, next) => {
  try {
    const { ticket } = req.body;
    const user = await consumeTicket(ticket);

    if (!user) {
      return res.status(401).json({
        success: false,
        code: 'INVALID_STREAMLIT_TICKET',
        message: 'Tiket tidak valid, sudah digunakan, atau kedaluwarsa',
      });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      jwtConfig.secret || process.env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    return res.status(200).json({
      success: true,
      message: 'Tiket Streamlit berhasil ditukar',
      data: { token },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  login,
  getMe,
  changePassword,
  getActivation,
  activateAccount,
  createStreamlitTicket,
  exchangeStreamlitTicket,
};
