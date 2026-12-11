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
const { protect, authorize } = require('../middleware/auth.middleware');

// Public routes
router.get('/public', getPublishedPosts);
router.get('/public/:slug', getBlogPostBySlug);

// Admin routes (protected + role-authorized)
const adminRoles = authorize('admin', 'manager', 'super_admin');
router.get('/', protect, adminRoles, getAllBlogPosts);
router.get('/:id', protect, adminRoles, getBlogPostById);
router.post('/', protect, adminRoles, createBlogPost);
router.put('/:id', protect, adminRoles, updateBlogPost);
router.delete('/:id', protect, adminRoles, deleteBlogPost);

// Image upload (protected + role-authorized)
router.post('/upload', protect, adminRoles, uploadImage);
router.post('/upload-content', protect, adminRoles, uploadContentImage);

module.exports = router;
