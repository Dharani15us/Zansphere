const Joi = require('joi');
const AppError = require('../utils/appError');

const createGroupSchema = Joi.object({
  name: Joi.string().trim().min(1).max(255).required().messages({
    'any.required': 'Group name is required',
    'string.empty': 'Group name cannot be empty'
  }),
  description: Joi.string().trim().max(1000).allow('', null)
});

const updateGroupSchema = Joi.object({
  name: Joi.string().trim().min(1).max(255).optional(),
  description: Joi.string().trim().max(1000).allow('', null)
});

const createMemberSchema = Joi.object({
  name: Joi.string().trim().min(1).max(255).required().messages({
    'any.required': 'Member name is required',
    'string.empty': 'Member name cannot be empty'
  }),
  email: Joi.string().trim().email().required().messages({
    'any.required': 'Member email is required',
    'string.email': 'Please provide a valid email address'
  })
});

const createExpenseSchema = Joi.object({
  description: Joi.string().trim().min(1).max(255).required().messages({
    'any.required': 'Expense description is required'
  }),
  amount: Joi.number().greater(0).required().messages({
    'number.greater': 'Expense amount must be greater than 0',
    'any.required': 'Expense amount is required'
  }),
  payerId: Joi.number().integer().positive().required().messages({
    'any.required': 'payerId is required'
  }),
  splitType: Joi.string().valid('equal', 'percentage', 'exact').required().messages({
    'any.only': 'splitType must be one of: equal, percentage, exact',
    'any.required': 'splitType is required'
  }),
  splitData: Joi.array().min(1).required().messages({
    'array.min': 'splitData must contain at least one participant',
    'any.required': 'splitData is required'
  })
});

const validateBody = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, { abortEarly: false });
    if (error) {
      const errorMessage = error.details.map(detail => detail.message).join(', ');
      return next(AppError.badRequest(errorMessage));
    }
    req.body = value;
    next();
  };
};

module.exports = {
  validateGroup: validateBody(createGroupSchema),
  validateGroupUpdate: validateBody(updateGroupSchema),
  validateMember: validateBody(createMemberSchema),
  validateExpense: validateBody(createExpenseSchema)
};
