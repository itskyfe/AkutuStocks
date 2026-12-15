const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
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

  const result = await pool.query(
    'SELECT * FROM users WHERE email = $1 LIMIT 1',
    [email]
  );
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
  const isPasswordMatch = passwordHash
    ? await bcrypt.compare(password, passwordHash)
    : false;

  if (!isPasswordMatch) {
    const error = new Error('Password salah');
    error.statusCode = 401;
    throw error;
  }

  const token = jwt.sign(
    { id: user.id, role: user.role },
    jwtConfig.secret,
    { expiresIn: jwtConfig.expiresIn }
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

const hashActivationToken = (token) =>
  crypto.createHash('sha256').update(token).digest('hex');

const getActivation = async (token) => {
  const tokenHash = hashActivationToken(token);

  const result = await pool.query(
    `SELECT id, name, email
     FROM users
     WHERE activation_token_hash = $1
       AND activation_expires_at > NOW()
       AND is_active = false
       AND deleted_at IS NULL
     LIMIT 1`,
    [tokenHash]
  );

  const user = result.rows[0];

  if (!user) {
    const error = new Error('Tautan aktivasi tidak valid atau sudah kedaluwarsa');
    error.statusCode = 400;
    throw error;
  }

  return { name: user.name, email: user.email };
};

const activateAccount = async (token, password) => {
  const tokenHash = hashActivationToken(token);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const result = await client.query(
      `SELECT id
       FROM users
       WHERE activation_token_hash = $1
         AND activation_expires_at > NOW()
         AND is_active = false
         AND deleted_at IS NULL
       LIMIT 1
       FOR UPDATE`,
      [tokenHash]
    );

    const user = result.rows[0];

    if (!user) {
      const error = new Error('Tautan aktivasi tidak valid atau sudah kedaluwarsa');
      error.statusCode = 400;
      throw error;
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await client.query(
      `UPDATE users
       SET password_hash = $1,
           is_active = true,
           activation_token_hash = NULL,
           activation_expires_at = NULL
       WHERE id = $2`,
      [passwordHash, user.id]
    );

    await client.query('COMMIT');

    return { message: 'Akun berhasil diaktifkan' };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

module.exports = {
  login,
  changePassword,
  getActivation,
  activateAccount,
};
