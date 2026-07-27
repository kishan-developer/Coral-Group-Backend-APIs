const BlogPost = require('../model/BlogPost.model');
const fs = require('fs');
const path = require('path');
const cloudinary = require('../config/cloudinary');
const sharp = require('sharp');

// Helper function to clean content blocks
const cleanContentBlocks = (content) => {
  if (!content) return '[]';
  
  try {
    const blocks = JSON.parse(content);
    const cleanedBlocks = blocks.map(block => {
      if (block.type === 'text') {
        // Remove character indices and ensure content is a string
        if (block.content === '' && Object.keys(block).some(key => /^\d+$/.test(key))) {
          const chars = Object.keys(block)
            .filter(key => /^\d+$/.test(key))
            .sort((a, b) => parseInt(a) - parseInt(b))
            .map(key => block[key])
            .join('');
          return { id: block.id, type: 'text', content: chars };
        }
        // Ensure content is a string
        return { id: block.id, type: 'text', content: String(block.content || '') };
      } else if (block.type === 'image') {
        // Ensure image block has proper structure
        return {
          id: block.id,
          type: 'image',
          url: block.url || '',
          alt: block.alt || ''
        };
      }
      return block;
    });
    return JSON.stringify(cleanedBlocks);
  } catch (e) {
    // If content is not valid JSON, return as is
    return content;
  }
};

// Helper function to compress image if it's too large
const compressImage = async (imagePath, maxSize = 2 * 1024 * 1024) => {
  try {
    const stats = fs.statSync(imagePath);
    
    // If file is already under the size limit, return original path
    if (stats.size <= maxSize) {
      return imagePath;
    }
    
    console.log(`Compressing image from ${(stats.size / 1024 / 1024).toFixed(2)}MB...`);
    
    // Compress the image
    const compressedPath = imagePath + '.compressed';
    await sharp(imagePath)
      .resize(1920, 1080, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 80 })
      .toFile(compressedPath);
    
    const compressedStats = fs.statSync(compressedPath);
    console.log(`Compressed to ${(compressedStats.size / 1024 / 1024).toFixed(2)}MB`);
    
    return compressedPath;
  } catch (error) {
    console.error('Error compressing image:', error);
    // If compression fails, return original path
    return imagePath;
  }
};

// Create blog post
exports.createBlogPost = async (req, res) => {
  try {
    const { title, slug, excerpt, content, author, category, tags, featuredImage, status, notes, followup, queryStatus, priority } = req.body;
    
    // Check if slug already exists
    const existingPost = await BlogPost.findOne({ slug });
    if (existingPost) {
      return res.status(400).json({
        success: false,
        message: 'A post with this slug already exists'
      });
    }

    const blogPost = await BlogPost.create({
      title,
      slug,
      excerpt,
      content: cleanContentBlocks(content),
      author,
      category,
      tags: Array.isArray(tags) ? tags : (tags ? tags.split(',').map(tag => tag.trim()) : []),
      featuredImage,
      status: status || 'draft',
      notes: notes || '',
      followup: followup || '',
      queryStatus: queryStatus || 'pending',
      priority: priority || 'medium',
      createdBy: req.user?.id,
    });

    res.status(201).json({
      success: true,
      message: 'Blog post created successfully',
      data: blogPost
    });
  } catch (error) {
    console.error('Error creating blog post:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating blog post',
      error: error.message
    });
  }
};

// Get all blog posts
exports.getAllBlogPosts = async (req, res) => {
  try {
    const { status, category, search } = req.query;
    
    const filter = {};
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (search) {
      filter.$text = { $search: search };
    }

    const blogPosts = await BlogPost.find(filter)
      .sort({ createdAt: -1 })
      .populate('createdBy', 'name email');

    res.status(200).json({
      success: true,
      data: blogPosts
    });
  } catch (error) {
    console.error('Error fetching blog posts:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching blog posts',
      error: error.message
    });
  }
};

// Get single blog post by ID
exports.getBlogPostById = async (req, res) => {
  try {
    const blogPost = await BlogPost.findById(req.params.id).populate('createdBy', 'name email');
    
    if (!blogPost) {
      return res.status(404).json({
        success: false,
        message: 'Blog post not found'
      });
    }

    // Increment view count
    blogPost.views += 1;
    await blogPost.save();

    res.status(200).json({
      success: true,
      data: blogPost
    });
  } catch (error) {
    console.error('Error fetching blog post:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching blog post',
      error: error.message
    });
  }
};

// Get blog post by slug
exports.getBlogPostBySlug = async (req, res) => {
  try {
    const blogPost = await BlogPost.findOne({ slug: req.params.slug }).populate('createdBy', 'name email');
    
    if (!blogPost) {
      return res.status(404).json({
        success: false,
        message: 'Blog post not found'
      });
    }

    // Increment view count
    blogPost.views += 1;
    await blogPost.save();

    res.status(200).json({
      success: true,
      data: blogPost
    });
  } catch (error) {
    console.error('Error fetching blog post:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching blog post',
      error: error.message
    });
  }
};

// Update blog post
exports.updateBlogPost = async (req, res) => {
  try {
    const { title, slug, excerpt, content, author, category, tags, featuredImage, status, notes, followup, queryStatus, priority } = req.body;
    
    const blogPost = await BlogPost.findById(req.params.id);
    
    if (!blogPost) {
      return res.status(404).json({
        success: false,
        message: 'Blog post not found'
      });
    }

    // Check if new slug conflicts with existing post
    if (slug && slug !== blogPost.slug) {
      const existingPost = await BlogPost.findOne({ slug });
      if (existingPost) {
        return res.status(400).json({
          success: false,
          message: 'A post with this slug already exists'
        });
      }
    }

    // Update fields
    if (title) blogPost.title = title;
    if (slug) blogPost.slug = slug;
    if (excerpt) blogPost.excerpt = excerpt;
    if (content) blogPost.content = cleanContentBlocks(content);
    if (author) blogPost.author = author;
    if (category) blogPost.category = category;
    if (tags) blogPost.tags = Array.isArray(tags) ? tags : tags.split(',').map(tag => tag.trim());
    if (featuredImage !== undefined) blogPost.featuredImage = featuredImage;
    if (status) {
      blogPost.status = status;
      if (status === 'published' && !blogPost.publishedAt) {
        blogPost.publishedAt = new Date();
      }
    }
    if (notes !== undefined) blogPost.notes = notes;
    if (followup !== undefined) blogPost.followup = followup;
    if (queryStatus !== undefined) blogPost.queryStatus = queryStatus;
    if (priority !== undefined) blogPost.priority = priority;

    await blogPost.save();

    res.status(200).json({
      success: true,
      message: 'Blog post updated successfully',
      data: blogPost
    });
  } catch (error) {
    console.error('Error updating blog post:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating blog post',
      error: error.message
    });
  }
};

// Delete blog post
exports.deleteBlogPost = async (req, res) => {
  try {
    const blogPost = await BlogPost.findById(req.params.id);
    
    if (!blogPost) {
      return res.status(404).json({
        success: false,
        message: 'Blog post not found'
      });
    }

    // Delete featured image from Cloudinary if exists
    if (blogPost.featuredImage) {
      try {
        const publicId = blogPost.featuredImage.split('/').slice(-1)[0].split('.')[0];
        if (publicId) {
          await cloudinary.uploader.destroy(`blog/${publicId}`);
        }
      } catch (error) {
        console.error('Error deleting image from Cloudinary:', error);
      }
    }

    await BlogPost.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Blog post deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting blog post:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting blog post',
      error: error.message
    });
  }
};

// Upload image
exports.uploadImage = async (req, res) => {
  try {
    if (!req.files || !req.files.image) {
      return res.status(400).json({
        success: false,
        message: 'No image file provided'
      });
    }

    const image = req.files.image;
    
    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(image.mimetype)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid file type. Only JPEG, PNG, GIF, and WebP are allowed'
      });
    }

    // Compress image if it's too large (max 10MB, compress if over 2MB)
    const imageToUpload = await compressImage(image.tempFilePath, 2 * 1024 * 1024);
    
    // Validate file size after compression (max 10MB)
    const maxSize = 10 * 1024 * 1024;
    const finalStats = fs.statSync(imageToUpload);
    if (finalStats.size > maxSize) {
      console.log('File size too large even after compression:', finalStats.size);
      // Clean up compressed file if it exists
      if (imageToUpload !== image.tempFilePath) {
        fs.unlinkSync(imageToUpload);
      }
      return res.status(400).json({
        success: false,
        message: 'File size too large even after compression. Maximum size is 10MB'
      });
    }

    // Upload to Cloudinary
    const result = await cloudinary.uploader.upload(imageToUpload, {
      folder: 'blog',
      resource_type: 'image',
      allowed_formats: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
      transformation: [
        { quality: 'auto', fetch_format: 'auto' },
        { width: 1920, height: 1080, crop: 'limit' }
      ]
    });

    // Clean up temp files
    fs.unlinkSync(image.tempFilePath);
    if (imageToUpload !== image.tempFilePath) {
      fs.unlinkSync(imageToUpload);
    }

    res.status(200).json({
      success: true,
      message: 'Image uploaded successfully',
      url: result.secure_url,
      publicId: result.public_id
    });
  } catch (error) {
    console.error('Error uploading image:', error);
    res.status(500).json({
      success: false,
      message: 'Error uploading image',
      error: error.message
    });
  }
};

// Upload content block image
exports.uploadContentImage = async (req, res) => {
  try {
    console.log('Upload content image request received');
    console.log('req.files:', req.files);
    console.log('req.body:', req.body);
    
    if (!req.files || !req.files.image) {
      console.log('No image file provided');
      return res.status(400).json({
        success: false,
        message: 'No image file provided'
      });
    }

    const image = req.files.image;
    console.log('Image details:', { name: image.name, size: image.size, mimetype: image.mimetype });
    
    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(image.mimetype)) {
      console.log('Invalid file type:', image.mimetype);
      return res.status(400).json({
        success: false,
        message: 'Invalid file type. Only JPEG, PNG, GIF, and WebP are allowed'
      });
    }

    // Compress image if it's too large (max 10MB, compress if over 2MB)
    const imageToUpload = await compressImage(image.tempFilePath, 2 * 1024 * 1024);
    
    // Validate file size after compression (max 10MB)
    const maxSize = 10 * 1024 * 1024;
    const finalStats = fs.statSync(imageToUpload);
    if (finalStats.size > maxSize) {
      console.log('File size too large even after compression:', finalStats.size);
      // Clean up compressed file if it exists
      if (imageToUpload !== image.tempFilePath) {
        fs.unlinkSync(imageToUpload);
      }
      return res.status(400).json({
        success: false,
        message: 'File size too large even after compression. Maximum size is 10MB'
      });
    }

    // Upload to Cloudinary with unique filename
    const timestamp = Date.now();
    const result = await cloudinary.uploader.upload(imageToUpload, {
      folder: 'blog-content',
      resource_type: 'image',
      allowed_formats: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
      public_id: `content-${timestamp}`,
      transformation: [
        { quality: 'auto', fetch_format: 'auto' },
        { width: 1920, height: 1080, crop: 'limit' }
      ]
    });

    // Clean up temp files
    fs.unlinkSync(image.tempFilePath);
    if (imageToUpload !== image.tempFilePath) {
      fs.unlinkSync(imageToUpload);
    }

    res.status(200).json({
      success: true,
      message: 'Content image uploaded successfully',
      url: result.secure_url
    });
  } catch (error) {
    console.error('Error uploading content image:', error);
    res.status(500).json({
      success: false,
      message: 'Error uploading content image',
      error: error.message
    });
  }
};

// Get published blog posts for public view
exports.getPublishedPosts = async (req, res) => {
  try {
    const { category, search, limit = 10, page = 1 } = req.query;
    
    const filter = { status: 'published' };
    if (category) filter.category = category;
    if (search) {
      filter.$text = { $search: search };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const blogPosts = await BlogPost.find(filter)
      .sort({ publishedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('createdBy', 'name email');

    const total = await BlogPost.countDocuments(filter);

    res.status(200).json({
      success: true,
      data: blogPosts,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching published posts:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching published posts',
      error: error.message
    });
  }
};
