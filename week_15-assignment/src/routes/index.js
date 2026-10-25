const express = require('express');
const authRoutes = require('./authRoutes');
const postRoutes = require('./postRoutes');
const commentRoutes = require('./commentRoutes');
const ApiResponse = require('../utils/ApiResponse');

const router = express.Router();

router.get('/', (req, res) =>
  ApiResponse.ok(res, {
    name: 'Blog API',
    version: '1.0.0',
    endpoints: {
      auth: '/api/v1/auth',
      posts: '/api/v1/posts',
      comments: '/api/v1/comments',
    },
  })
);

router.use('/auth', authRoutes);
router.use('/posts', postRoutes);
router.use('/comments', commentRoutes);

module.exports = router;