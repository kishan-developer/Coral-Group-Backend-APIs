require('dotenv').config();
const cloudinary = require('cloudinary').v2;

// Load Cloudinary credentials from environment variables
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

async function testCloudinaryConnection() {
  try {
    console.log('Testing Cloudinary connection...');
    console.log('Cloud Name:', cloudinary.config().cloud_name);
    console.log('API Key:', cloudinary.config().api_key ? 'Set' : 'Not set');
    console.log('API Secret:', cloudinary.config().api_secret ? 'Set' : 'Not set');
    
    // Test by trying to get account info
    const result = await cloudinary.api.ping();
    
    console.log('✅ Cloudinary connection successful!');
    console.log('Response:', result);
  } catch (error) {
    console.error('❌ Cloudinary connection failed!');
    console.error('Error:', error.message);
    
    if (error.message.includes('credentials')) {
      console.error('Please check your Cloudinary credentials in .env file');
    }
  }
}

testCloudinaryConnection();
