const { body, param } = require('express-validator');
const mongoose = require('mongoose');

const createCommentValidation = [
  body('content').trim().isLength({ min: 1, max: 1000 }).withMessage('Content must be 1-1000 characters'),
  body('postId').custom((v) => mongoose.Types.ObjectId.isValid(v)).withMessage('Invalid post ID'),
  body('parent').optional().custom((v) => v === null || mongoose.Types.ObjectId.isValid(v)),
];

const idParamValidation = [
  param('id').custom((v) => mongoose.Types.ObjectId.isValid(v)).withMessage('Invalid ID'),
];

module.exports = { createCommentValidation, idParamValidation };