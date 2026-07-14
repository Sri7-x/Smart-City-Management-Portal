import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import path from 'path';
import fs from 'fs';
import { promisify } from 'util';

// 1. Configure Local Disk Storage as fallback
const UPLOAD_DIR = './public/uploads';

// Ensure upload directory exists
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const localDiskStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

// Create Multer instance
export const upload = multer({
  storage: multer.memoryStorage(), // Use memory storage so we can decide to upload to Cloudinary or write to disk
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png|webp|gif|pdf|mp4/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only images, PDFs, or MP4 video files are allowed!'));
    }
  }
});

// Configure Cloudinary if credentials exist
const isCloudinaryConfigured =
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET;

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  });
}

/**
 * Uploads a single file (either to Cloudinary or Local Server Disk)
 * Returns the URL of the uploaded resource
 */
export async function uploadFile(file) {
  if (!file) return null;

  if (isCloudinaryConfigured) {
    try {
      console.log('Uploading file to Cloudinary...');
      return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            folder: 'smartcity_complaints',
            resource_type: file.mimetype.startsWith('video') ? 'video' : 'auto'
          },
          (error, result) => {
            if (error) {
              console.error('Cloudinary upload error, saving locally instead:', error);
              // Fallback to local storage on error
              resolve(saveFileLocally(file));
            } else {
              resolve(result.secure_url);
            }
          }
        );
        uploadStream.end(file.buffer);
      });
    } catch (error) {
      console.error('Cloudinary upload exception, fallback to local storage:', error);
      return saveFileLocally(file);
    }
  } else {
    // Cloudinary not configured, save locally
    return saveFileLocally(file);
  }
}

/**
 * Saves a file to local public/uploads directory
 */
function saveFileLocally(file) {
  console.log('Saving file locally to public/uploads...');
  const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
  const fileName = `${file.fieldname}-${uniqueSuffix}${path.extname(file.originalname)}`;
  const filePath = path.join(UPLOAD_DIR, fileName);

  fs.writeFileSync(filePath, file.buffer);
  
  // Return the public web URL path
  return `/uploads/${fileName}`;
}
