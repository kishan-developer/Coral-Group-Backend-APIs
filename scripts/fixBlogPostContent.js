const mongoose = require('mongoose');
const BlogPost = require('../model/BlogPost.model');
const connectDB = require('../config/connectDb');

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

async function fixBlogPostContent() {
  try {
    // Connect to MongoDB
    await connectDB();
    console.log('Connected to MongoDB');

    // Find and update all blog posts with malformed content
    const posts = await BlogPost.find({});
    console.log(`Found ${posts.length} blog posts`);

    let updatedCount = 0;
    for (const post of posts) {
      const originalContent = post.content;
      const cleanedContent = cleanContentBlocks(post.content);
      
      if (originalContent !== cleanedContent) {
        post.content = cleanedContent;
        await post.save();
        console.log(`Updated post: ${post.title} (${post.slug})`);
        updatedCount++;
      }
    }

    console.log(`\nUpdated ${updatedCount} blog posts`);
    console.log('Migration completed successfully');
    
    process.exit(0);
  } catch (error) {
    console.error('Error during migration:', error);
    process.exit(1);
  }
}

fixBlogPostContent();
