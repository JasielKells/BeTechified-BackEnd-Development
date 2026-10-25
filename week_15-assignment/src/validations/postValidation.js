const { body, param, query } = require('express-validator');
const mongoose = require('mongoose');

const createPostValidation = [
  body('title').trim().isLength({ min: 3, max: 200 }).withMessage('Title must be 3-200 characters'),
  body('content').isLength({ min: 10 }).withMessage('Content must be at least 10 characters'),
  body('excerpt').optional().isLength({ max: 500 }),
  body('tags').optional().isArray().withMessage('Tags must be an array'),
  body('status').optional().isIn(['draft', 'published']),
];

const updatePostValidation = [
  param('id').custom((v) => mongoose.Types.ObjectId.isValid(v)).withMessage('Invalid post ID'),
  body('title').optional().trim().isLength({ min: 3, max: 200 }),
  body('content').optional().isLength({ min: 10 }),
  body('excerpt').optional().isLength({ max: 500 }),
  body('tags').optional().isArray(),
  body('status').optional().isIn(['draft', 'published']),
];

const idParamValidation = [
  param('id').custom((v) => mongoose.Types.ObjectId.isValid(v)).withMessage('Invalid ID'),
];

const listPostsValidation = [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  query('status').optional().isIn(['draft', 'published']),
  query('author').optional().custom((v) => mongoose.Types.ObjectId.isValid(v)),
];

module.exports = { createPostValidation, updatePostValidation, idParamValidation, listPostsValidation };