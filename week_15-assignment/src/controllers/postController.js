const Post = require('../models/Post');
const Comment = require('../models/Comment');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const createPost = asyncHandler(async (req, res) => {
  const { title, content, excerpt, tags, status } = req.body;

  const post = await Post.create({
    title, content, excerpt, tags, status,
    author: req.user._id,
  });

  return ApiResponse.created(res, post, 'Post created');
});

const listPosts = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, status = 'published', author, tag, q } = req.query;
  const filter = {};

  if (status) filter.status = status;
  if (author) filter.author = author;
  if (tag) filter.tags = tag.toLowerCase();
  if (q) filter.$text = { $search: q };

  if (!req.user || req.user.role !== 'admin') {
    if (author) {
      const isOwn = req.user && req.user._id.toString() === author;
      if (!isOwn) filter.status = 'published';
    } else {
      filter.status = 'published';
    }
  }

  const skip = (page - 1) * limit;
  const [posts, total] = await Promise.all([
    Post.find(filter)
      .populate('author', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Post.countDocuments(filter),
  ]);

  return ApiResponse.ok(res, {
    posts,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

const getPost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id).populate('author', 'name email');
  if (!post) throw new ApiError(404, 'Post not found');

  if (post.status === 'draft') {
    const isAuthor = req.user && req.user._id.toString() === post.author._id.toString();
    const isAdmin = req.user && req.user.role === 'admin';
    if (!isAuthor && !isAdmin) throw new ApiError(404, 'Post not found');
  } else {
    Post.updateOne({ _id: post._id }, { $inc: { views: 1 } }).exec();
  }

  return ApiResponse.ok(res, post);
});

const getPostBySlug = asyncHandler(async (req, res) => {
  const post = await Post.findOne({ slug: req.params.slug }).populate('author', 'name email');
  if (!post) throw new ApiError(404, 'Post not found');
  if (post.status === 'draft') throw new ApiError(404, 'Post not found');

  Post.updateOne({ _id: post._id }, { $inc: { views: 1 } }).exec();
  return ApiResponse.ok(res, post);
});

const updatePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) throw new ApiError(404, 'Post not found');

  const isAuthor = post.author.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';
  if (!isAuthor && !isAdmin) throw new ApiError(403, 'Not authorized to update this post');

  ['title', 'content', 'excerpt', 'tags', 'status'].forEach((field) => {
    if (req.body[field] !== undefined) post[field] = req.body[field];
  });

  if (post.status === 'published' && !post.publishedAt) post.publishedAt = new Date();

  await post.save();
  return ApiResponse.ok(res, post, 'Post updated');
});

const deletePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) throw new ApiError(404, 'Post not found');

  const isAuthor = post.author.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';
  if (!isAuthor && !isAdmin) throw new ApiError(403, 'Not authorized to delete this post');

  await Promise.all([Comment.deleteMany({ post: post._id }), post.deleteOne()]);
  return ApiResponse.ok(res, null, 'Post deleted');
});

module.exports = {
  createPost, listPosts, getPost, getPostBySlug, updatePost, deletePost,
};