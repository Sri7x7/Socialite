const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');
const User = require('../models/User');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

const ensureUploadDir = (folderName) => {
  const dest = path.join(__dirname, '..', 'uploads', folderName);
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }
  return dest;
};

const uniqueName = (prefix, ext) => {
  const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
  return `${prefix}-${uniqueSuffix}${ext}`;
};

// Helper to create disk storage for videos
const createDiskStorage = (folderName, prefix) => {
  return multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, ensureUploadDir(folderName));
    },
    filename: (req, file, cb) => {
      cb(null, uniqueName(prefix, path.extname(file.originalname) || '.mp4'));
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

// Video (+ optional thumbnail image) file filter for reels
const reelFileFilter = (req, file, cb) => {
  if (file.fieldname === 'thumbnail') {
    return imageFileFilter(req, file, cb);
  }
  const allowedTypes = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-matroska'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only MP4, WebM, QuickTime, and MKV videos are allowed.'), false);
  }
};

// Upload configurations: images use memoryStorage so Sharp can resize/optimize directly to disk
const memoryStorage = multer.memoryStorage();

const profileUpload = multer({
  storage: memoryStorage,
  fileFilter: imageFileFilter,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB
});

const postImageUpload = multer({
  storage: memoryStorage,
  fileFilter: imageFileFilter,
  limits: { fileSize: 15 * 1024 * 1024 } // 15MB
});

const storyImageUpload = multer({
  storage: memoryStorage,
  fileFilter: imageFileFilter,
  limits: { fileSize: 15 * 1024 * 1024 } // 15MB
});

// Reels accept video + optional thumbnail image; save both under uploads/reels
const reelUpload = multer({
  storage: createDiskStorage('reels', 'reel'),
  fileFilter: reelFileFilter,
  limits: { fileSize: 100 * 1024 * 1024 } // 100MB
});

/**
 * Optimize an uploaded image buffer with Sharp (or preserve animated GIF) and write to uploads/<folder>.
 */
async function processAndSaveImage(file, folderName, prefix, resizeOptions) {
  const dir = ensureUploadDir(folderName);
  if (file.mimetype === 'image/gif') {
    const filename = uniqueName(prefix, '.gif');
    fs.writeFileSync(path.join(dir, filename), file.buffer);
    return `/uploads/${folderName}/${filename}`;
  }

  const filename = uniqueName(prefix, '.webp');
  await sharp(file.buffer)
    .rotate()
    .resize(resizeOptions)
    .webp({ quality: 84 })
    .toFile(path.join(dir, filename));

  return `/uploads/${folderName}/${filename}`;
}

/**
 * Generate a clean coral-themed fallback reel poster thumbnail via Sharp when no frame thumbnail was supplied.
 */
async function generateFallbackReelThumbnail() {
  const dir = ensureUploadDir('reels');
  const filename = uniqueName('reel-thumb', '.webp');
  const svg = `
    <svg width="720" height="1280" viewBox="0 0 720 1280" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#1E1E1E" />
          <stop offset="55%" stop-color="#2D2321" />
          <stop offset="100%" stop-color="#E8634A" />
        </linearGradient>
      </defs>
      <rect width="720" height="1280" fill="url(#bg)" />
      <circle cx="360" cy="600" r="84" fill="#FFFFFF" fill-opacity="0.16" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="4" />
      <polygon points="338,560 408,600 338,640" fill="#FFFFFF" />
      <text x="360" y="740" text-anchor="middle" fill="#FFFFFF" fill-opacity="0.9" font-family="Georgia, serif" font-style="italic" font-size="44">Socialite Reel</text>
    </svg>
  `;

  await sharp(Buffer.from(svg))
    .webp({ quality: 82 })
    .toFile(path.join(dir, filename));

  return `/uploads/reels/${filename}`;
}

// Upload profile photo
router.post('/profile-photo', authMiddleware, profileUpload.single('photo'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    const photoUrl = await processAndSaveImage(req.file, 'profiles', 'profile', {
      width: 400,
      height: 400,
      fit: 'cover',
      position: 'centre'
    });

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

    const imageUrl = await processAndSaveImage(req.file, 'posts', 'post', {
      width: 1440,
      height: 1800,
      fit: 'inside',
      withoutEnlargement: true
    });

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

    const imageUrl = await processAndSaveImage(req.file, 'stories', 'story', {
      width: 1080,
      height: 1920,
      fit: 'inside',
      withoutEnlargement: true
    });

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

// Upload reel video (+ optional thumbnail image; generates a fallback poster thumbnail with Sharp if omitted)
router.post(
  '/reel-video',
  authMiddleware,
  reelUpload.fields([
    { name: 'video', maxCount: 1 },
    { name: 'thumbnail', maxCount: 1 }
  ]),
  async (req, res) => {
    try {
      const videoFile = req.files?.video?.[0];
      if (!videoFile) {
        return res.status(400).json({ success: false, message: 'No file uploaded' });
      }

      const videoUrl = `/uploads/reels/${videoFile.filename}`;
      let thumbnailUrl = '';

      const thumbFile = req.files?.thumbnail?.[0];
      if (thumbFile) {
        const optimizedName = uniqueName('reel-thumb', '.webp');
        const optimizedPath = path.join(ensureUploadDir('reels'), optimizedName);
        await sharp(thumbFile.path)
          .rotate()
          .resize({ width: 720, height: 1280, fit: 'cover' })
          .webp({ quality: 82 })
          .toFile(optimizedPath);
        try {
          fs.unlinkSync(thumbFile.path);
        } catch (_) {
          // Ignore non-fatal temp file cleanup errors
        }
        thumbnailUrl = `/uploads/reels/${optimizedName}`;
      } else {
        thumbnailUrl = await generateFallbackReelThumbnail();
      }

      res.json({
        success: true,
        message: 'Reel video uploaded successfully',
        url: videoUrl,
        videoUrl,
        thumbnailUrl
      });
    } catch (error) {
      console.error('Reel video upload error:', error);
      res.status(500).json({ success: false, message: error.message || 'Error uploading reel video' });
    }
  }
);

module.exports = router;
