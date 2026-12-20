const express = require('express');
const {
  createArticle,
  getArticles,
  getArticle,
  updateArticle,
  deleteArticle
} = require('../controllers/article.controllers.js');

const {
  validateArticle,
  validateUpdateArticle
} = require('../validations/post.validation.js');

const requireAuth = require('../middleware/requireAuth.js');
const upload = require('../middleware/upload.js');

const router = express.Router();

// Public routes
router.get('/articles', getArticles);
router.get('/articles/:id', getArticle);

// Protected routes
router.post(
  '/articles',
  requireAuth,
  upload.single('coverImage'),
  validateArticle,
  createArticle
);

router.put(
  '/articles/:id',
  requireAuth,
  upload.single('coverImage'),
  validateUpdateArticle,
  updateArticle
);

router.delete('/articles/:id', requireAuth, deleteArticle);

module.exports = router;