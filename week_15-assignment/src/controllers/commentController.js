const Comment = require('../models/Comment');
const Post = require('../models/Post');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const createComment = asyncHandler(async (req, res) => {
  const { content, postId, parent } = req.body;

  const post = await Post.findById(postId);
  if (!post || post.status !== 'published') throw new ApiError(404, 'Post not found');

  if (parent) {
    const parentComment = await Comment.findById(parent);
    if (!parentComment || parentComment.post.toString() !== postId) {
      throw new ApiError(400, 'Invalid parent comment');
    }
  }

  const comment = await Comment.create({
    content,
    post: postId,
    parent: parent || null,
    author: req.user._id,
  });

  await Post.updateOne({ _id: postId }, { $inc: { commentCount: 1 } });
  const populated = await comment.populate('author', 'name');
  return ApiResponse.created(res, populated, 'Comment created');
});

const listComments = asyncHandler(async (req, res) => {
  const { postId } = req.query;
  if (!postId) throw new ApiError(400, 'postId query is required');

  const comments = await Comment.find({ post: postId, isDeleted: false })
    .populate('author', 'name')
    .sort({ createdAt: 1 });

  return ApiResponse.ok(res, comments);
});

const deleteComment = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.id);
  if (!comment || comment.isDeleted) throw new ApiError(404, 'Comment not found');

  const isAuthor = comment.author.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';
  const post = await Post.findById(comment.post);
  const isPostOwner = post && post.author.toString() === req.user._id.toString();

  if (!isAuthor && !isAdmin && !isPostOwner) {
    throw new ApiError(403, 'Not authorized to delete this comment');
  }

  comment.isDeleted = true;
  comment.content = '[deleted]';
  await comment.save();

  await Post.updateOne({ _id: comment.post }, { $inc: { commentCount: -1 } });
  return ApiResponse.ok(res, null, 'Comment deleted');
});

module.exports = { createComment, listComments, deleteComment };