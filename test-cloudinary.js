require('dotenv').config();
const cloudinary = require('cloudinary').v2;

// Direct config for testing
cloudinary.config({
  cloud_name: 'drmpv5vne',
  api_key: '813952346151633',
  api_secret: 'KZ8LdYhFZrK0zCT7wG4loF3ijL4',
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
