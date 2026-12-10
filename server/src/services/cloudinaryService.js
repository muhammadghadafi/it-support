const { v2: cloudinary } = require('cloudinary');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true
});

// file dari multer memoryStorage → URL gambar di Cloudinary
async function uploadImage(file) {
  const dataUri = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
  const result = await cloudinary.uploader.upload(dataUri, { folder: 'it-support/tickets', resource_type: 'image' });
  return result.secure_url;
}

module.exports = { uploadImage };
