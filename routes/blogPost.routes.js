const express = require('express');
const router = express.Router();
const {
  createBlogPost,
  getAllBlogPosts,
  getBlogPostById,
  getBlogPostBySlug,
  updateBlogPost,
  deleteBlogPost,
  uploadImage,
  uploadContentImage,
  getPublishedPosts
} = require('../controller/blogPost.controller');
const { protect } = require('../middleware/auth.middleware');

// Public routes
router.get('/public', getPublishedPosts);
router.get('/public/:slug', getBlogPostBySlug);

// Admin routes (protected)
router.get('/', protect, getAllBlogPosts);
router.get('/:id', protect, getBlogPostById);
router.post('/', protect, createBlogPost);
router.put('/:id', protect, updateBlogPost);
router.delete('/:id', protect, deleteBlogPost);

// Image upload (protected)
router.post('/upload', protect, uploadImage);
router.post('/upload-content', protect, uploadContentImage);

module.exports = router;
