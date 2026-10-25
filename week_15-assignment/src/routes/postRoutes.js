const express = require('express');
const postController = require('../controllers/postController');
const commentController = require('../controllers/commentController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  createPostValidation,
  updatePostValidation,
  idParamValidation,
  listPostsValidation,
} = require('../validations/postValidation');
const { createCommentValidation } = require('../validations/commentValidation');

const router = express.Router();

router
  .route('/')
  .get(listPostsValidation, validate, postController.listPosts)
  .post(protect, createPostValidation, validate, postController.createPost);

router.get('/slug/:slug', postController.getPostBySlug);

router.get('/:id/comments', commentController.listComments);
router.post(
  '/:id/comments',
  protect,
  [...idParamValidation, ...createCommentValidation],
  validate,
  (req, res, next) => {
    req.body.postId = req.params.id;
    next();
  },
  commentController.createComment
);

router
  .route('/:id')
  .get(idParamValidation, validate, postController.getPost)
  .patch(protect, updatePostValidation, validate, postController.updatePost)
  .delete(protect, idParamValidation, validate, postController.deletePost);

module.exports = router;