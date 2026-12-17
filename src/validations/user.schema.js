const Joi = require('joi');

const getUsersQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  search: Joi.string().trim().allow('').optional(),
  role: Joi.string().trim().optional(),
  status: Joi.string().valid('active', 'pending', 'inactive').optional(),
});

const createUserSchema = Joi.object({
  name: Joi.string().trim().required().messages({
    'string.empty': 'Nama tidak boleh kosong',
    'any.required': 'Nama wajib diisi',
  }),
  email: Joi.string().trim().email().required().messages({
    'string.email': 'Format email tidak valid',
    'string.empty': 'Email tidak boleh kosong',
    'any.required': 'Email wajib diisi',
  }),
  role: Joi.string().valid('owner', 'spv', 'staff').required().messages({
    'any.only': 'Role harus salah satu dari: owner, spv, staff',
    'any.required': 'Role wajib diisi',
  }),
});

const userIdParamSchema = Joi.object({
  id: Joi.string().uuid().required().messages({
    'string.guid': 'ID user harus berupa format UUID yang valid',
    'string.empty': 'ID user tidak boleh kosong',
    'any.required': 'ID user wajib diisi',
  }),
});

const updateUserSchema = Joi.object({
  name: Joi.string().trim().messages({
    'string.empty': 'Nama tidak boleh kosong',
  }),
  email: Joi.string().trim().email().messages({
    'string.email': 'Format email tidak valid',
    'string.empty': 'Email tidak boleh kosong',
  }),
  role: Joi.string().valid('owner', 'spv', 'staff').messages({
    'any.only': 'Role harus salah satu dari: owner, spv, staff',
  }),
  is_active: Joi.boolean(),
})
  .min(1)
  .messages({
    'object.min': 'Setidaknya satu field harus diisi untuk memperbarui user',
  });

module.exports = {
  getUsersQuerySchema,
  createUserSchema,
  userIdParamSchema,
  updateUserSchema,
};
