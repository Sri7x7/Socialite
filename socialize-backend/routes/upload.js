const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');
const User = require('../models/User');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// Helper to create disk storage for given folder and prefix
const createStorage = (folderName, prefix) => {
  return multer.diskStorage({
    destination: (req, file, cb) => {
      const dest = path.join(__dirname, '..', 'uploads', folderName);
      if (!fs.existsSync(dest)) {
        fs.mkdirSync(dest, { recursive: true });
      }
      cb(null, dest);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      cb(null, `${prefix}-${uniqueSuffix}${path.extname(file.originalname)}`);
    }
  });
};

// Image file filter
const imageFileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPEG, PNG, GIF, and WEBP images are allowed.'), false);
  }
};

// Video file filter
const videoFileFilter = (req, file, cb) => {
  const allowedTypes = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-matroska'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only MP4, WebM, QuickTime, and MKV videos are allowed.'), false);
  }
};

// Upload configurations
const profileUpload = multer({
  storage: createStorage('profiles', 'profile'),
  fileFilter: imageFileFilter,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB
});

const postImageUpload = multer({
  storage: createStorage('posts', 'post'),
  fileFilter: imageFileFilter,
  limits: { fileSize: 15 * 1024 * 1024 } // 15MB
});

const storyImageUpload = multer({
  storage: createStorage('stories', 'story'),
  fileFilter: imageFileFilter,
  limits: { fileSize: 15 * 1024 * 1024 } // 15MB
});

const reelVideoUpload = multer({
  storage: createStorage('reels', 'reel'),
  fileFilter: videoFileFilter,
  limits: { fileSize: 100 * 1024 * 1024 } // 100MB
});

// Upload profile photo
router.post('/profile-photo', authMiddleware, profileUpload.single('photo'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    const photoUrl = `/uploads/profiles/${req.file.filename}`;

    const user = await User.findByIdAndUpdate(
      req.userId,
      { profilePic: photoUrl },
      { new: true }
    ).select('-password');

    res.json({
      success: true,
      message: 'Profile photo uploaded successfully',
      photoUrl,
      user: {
        id: user._id,
        email: user.email,
        username: user.username,
        fullName: user.fullName,
        profilePic: user.profilePic,
        bio: user.bio
      }
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error uploading file' });
  }
});

// Delete profile photo
router.delete('/profile-photo', authMiddleware, async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.userId,
      { profilePic: '' },
      { new: true }
    ).select('-password');

    res.json({
      success: true,
      message: 'Profile photo removed',
      user: {
        id: user._id,
        email: user.email,
        username: user.username,
        fullName: user.fullName,
        profilePic: user.profilePic,
        bio: user.bio
      }
    });
  } catch (error) {
    console.error('Delete photo error:', error);
    res.status(500).json({ success: false, message: 'Error removing photo' });
  }
});

// Upload post image
router.post('/post-image', authMiddleware, postImageUpload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    const imageUrl = `/uploads/posts/${req.file.filename}`;

    res.json({
      success: true,
      message: 'Post image uploaded successfully',
      url: imageUrl,
      imageUrl
    });
  } catch (error) {
    console.error('Post image upload error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error uploading post image' });
  }
});

// Upload story image
router.post('/story-image', authMiddleware, storyImageUpload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    const imageUrl = `/uploads/stories/${req.file.filename}`;

    res.json({
      success: true,
      message: 'Story image uploaded successfully',
      url: imageUrl,
      imageUrl
    });
  } catch (error) {
    console.error('Story image upload error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error uploading story image' });
  }
});

// Upload reel video
router.post('/reel-video', authMiddleware, reelVideoUpload.single('video'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    const videoUrl = `/uploads/reels/${req.file.filename}`;
    
    // Generate a fallback placeholder thumbnail if needed or return videoUrl
    res.json({
      success: true,
      message: 'Reel video uploaded successfully',
      url: videoUrl,
      videoUrl,
      thumbnailUrl: ''
    });
  } catch (error) {
    console.error('Reel video upload error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error uploading reel video' });
  }
});

module.exports = router;