const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const jwtConfig = require('../config/jwt');

const login = async (emailOrData, maybePassword) => {
  let email;
  let password;

  if (typeof emailOrData === 'object' && emailOrData !== null) {
    email = emailOrData.email;
    password = emailOrData.password;
  } else {
    email = emailOrData;
    password = maybePassword;
  }

  const query = 'SELECT * FROM users WHERE email = $1 LIMIT 1';
  const result = await pool.query(query, [email]);
  const user = result.rows[0];

  if (!user) {
    const error = new Error('User tidak ditemukan');
    error.statusCode = 401;
    throw error;
  }

  if (user.is_active === false) {
    const error = new Error('User tidak aktif');
    error.statusCode = 403;
    throw error;
  }

  const passwordHash = user.password_hash || user.password;
  const isPasswordMatch = await bcrypt.compare(password, passwordHash);

  if (!isPasswordMatch) {
    const error = new Error('Password salah');
    error.statusCode = 401;
    throw error;
  }

  const token = jwt.sign(
    {
      id: user.id,
      role: user.role,
    },
    jwtConfig.secret,
    {
      expiresIn: jwtConfig.expiresIn,
    }
  );

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

const changePassword = async (userId, currentPassword, newPassword) => {
  const result = await pool.query(
    'SELECT id, password_hash FROM users WHERE id = $1 LIMIT 1',
    [userId]
  );

  const user = result.rows[0];

  if (!user) {
    const error = new Error('User tidak ditemukan');
    error.statusCode = 404;
    throw error;
  }

  const isPasswordMatch = await bcrypt.compare(
    currentPassword,
    user.password_hash
  );

  if (!isPasswordMatch) {
    const error = new Error('Password lama salah');
    error.statusCode = 400;
    throw error;
  }

  const newPasswordHash = await bcrypt.hash(newPassword, 10);

  await pool.query(
    'UPDATE users SET password_hash = $1 WHERE id = $2',
    [newPasswordHash, userId]
  );
};

module.exports = {
  login,
  changePassword,
};
