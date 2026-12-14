const Joi = require('joi');

const askAISchema = Joi.object({
  question: Joi.string()
    .trim()
    .min(1)
    .max(500)
    .required()
    .messages({
      'string.empty': 'Pertanyaan tidak boleh kosong',
      'string.min': 'Pertanyaan tidak boleh kosong',
      'string.max': 'Pertanyaan maksimal 500 karakter',
      'any.required': 'Pertanyaan wajib diisi',
    }),
});

module.exports = {
  askAISchema,
};
