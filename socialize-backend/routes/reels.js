const express = require('express');
const Reel = require('../models/Reel');
const User = require('../models/User');
const Notification = require('../models/Notification');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// Create reel
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { videoUrl, thumbnailUrl, caption } = req.body;

    if (!videoUrl) {
      return res.status(400).json({ message: 'Video URL is required' });
    }

    const hashtagRegex = /#(\w+)/g;
    const hashtags = [];
    let match;

    if (caption) {
      while ((match = hashtagRegex.exec(caption)) !== null) {
        hashtags.push(match[1].toLowerCase());
      }
    }

    const mentionRegex = /@(\w+)/g;
    const mentionUsernames = [];

    if (caption) {
      while ((match = mentionRegex.exec(caption)) !== null) {
        mentionUsernames.push(match[1].toLowerCase());
      }
    }

    const mentionedUsers = await User.find({
      username: { $in: mentionUsernames }
    });

    const reel = new Reel({
      author: req.userId,
      videoUrl,
      thumbnailUrl: thumbnailUrl || '',
      caption: caption || '',
      hashtags: [...new Set(hashtags)],
      mentions: mentionedUsers.map(u => u._id)
    });

    await reel.save();

    for (const mentionedUser of mentionedUsers) {
      if (mentionedUser._id.toString() !== req.userId) {
        const notification = new Notification({
          recipient: mentionedUser._id,
          sender: req.userId,
          type: 'mention',
          post: reel._id
        });
        await notification.save();
      }
    }

    const populatedReel = await Reel.findById(reel._id)
      .populate('author', 'username fullName profilePic');

    res.status(201).json({
      message: 'Reel created successfully',
      reel: populatedReel
    });
  } catch (error) {
    console.error('Create reel error:', error);
    res.status(500).json({ message: 'Error creating reel' });
  }
});

// Get all reels (discover feed) - WITH PAGINATION
router.get('/', authMiddleware, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const totalReels = await Reel.countDocuments();
    const totalPages = Math.ceil(totalReels / limit);

    const reels = await Reel.find()
      .populate('author', 'username fullName profilePic')
      .populate('comments.user', 'username fullName profilePic')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.json({
      reels,
      pagination: {
        currentPage: page,
        totalPages,
        totalReels,
        hasMore: page < totalPages
      }
    });
  } catch (error) {
    console.error('Get reels error:', error);
    res.status(500).json({ message: 'Error fetching reels' });
  }
});

// Get reels by user - WITH PAGINATION
router.get('/user/:userId', authMiddleware, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const skip = (page - 1) * limit;

    const totalReels = await Reel.countDocuments({ author: req.params.userId });
    const totalPages = Math.ceil(totalReels / limit);

    const reels = await Reel.find({ author: req.params.userId })
      .populate('author', 'username fullName profilePic')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.json({
      reels,
      pagination: {
        currentPage: page,
        totalPages,
        totalReels,
        hasMore: page < totalPages
      }
    });
  } catch (error) {
    console.error('Get user reels error:', error);
    res.status(500).json({ message: 'Error fetching user reels' });
  }
});

// Like/Unlike reel
router.post('/:reelId/like', authMiddleware, async (req, res) => {
  try {
    const reel = await Reel.findById(req.params.reelId);

    if (!reel) {
      return res.status(404).json({ message: 'Reel not found' });
    }

    const likeIndex = reel.likes.indexOf(req.userId);

    if (likeIndex === -1) {
      reel.likes.push(req.userId);

      if (reel.author.toString() !== req.userId) {
        const notification = new Notification({
          recipient: reel.author,
          sender: req.userId,
          type: 'like',
          post: reel._id
        });
        await notification.save();
      }
    } else {
      reel.likes.splice(likeIndex, 1);

      await Notification.deleteOne({
        recipient: reel.author,
        sender: req.userId,
        type: 'like',
        post: reel._id
      });
    }

    await reel.save();

    res.json({
      message: likeIndex === -1 ? 'Reel liked' : 'Reel unliked',
      likes: reel.likes.length,
      isLiked: likeIndex === -1
    });
  } catch (error) {
    console.error('Like reel error:', error);
    res.status(500).json({ message: 'Error liking reel' });
  }
});

// Add comment to reel
router.post('/:reelId/comment', authMiddleware, async (req, res) => {
  try {
    const { text } = req.body;

    if (!text || text.trim() === '') {
      return res.status(400).json({ message: 'Comment text is required' });
    }

    const reel = await Reel.findById(req.params.reelId);

    if (!reel) {
      return res.status(404).json({ message: 'Reel not found' });
    }

    reel.comments.push({
      user: req.userId,
      text: text.trim()
    });

    await reel.save();

    if (reel.author.toString() !== req.userId) {
      const notification = new Notification({
        recipient: reel.author,
        sender: req.userId,
        type: 'comment',
        post: reel._id
      });
      await notification.save();
    }

    const updatedReel = await Reel.findById(reel._id)
      .populate('comments.user', 'username fullName profilePic');

    res.json({
      message: 'Comment added',
      comment: updatedReel.comments[updatedReel.comments.length - 1]
    });
  } catch (error) {
    console.error('Comment error:', error);
    res.status(500).json({ message: 'Error adding comment' });
  }
});

// Increment view count
router.post('/:reelId/view', authMiddleware, async (req, res) => {
  try {
    await Reel.findByIdAndUpdate(req.params.reelId, {
      $inc: { views: 1 }
    });

    res.json({ message: 'View counted' });
  } catch (error) {
    console.error('View reel error:', error);
    res.status(500).json({ message: 'Error counting view' });
  }
});

// Delete reel
router.delete('/:reelId', authMiddleware, async (req, res) => {
  try {
    const reel = await Reel.findById(req.params.reelId);

    if (!reel) {
      return res.status(404).json({ message: 'Reel not found' });
    }

    if (reel.author.toString() !== req.userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    await Reel.findByIdAndDelete(req.params.reelId);

    res.json({ message: 'Reel deleted successfully' });
  } catch (error) {
    console.error('Delete reel error:', error);
    res.status(500).json({ message: 'Error deleting reel' });
  }
});

// Delete comment from reel
router.delete('/:reelId/comment/:commentId', authMiddleware, async (req, res) => {
  try {
    const reel = await Reel.findById(req.params.reelId);

    if (!reel) {
      return res.status(404).json({ message: 'Reel not found' });
    }

    const commentIndex = reel.comments.findIndex(
      c => c._id.toString() === req.params.commentId
    );

    if (commentIndex === -1) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    const comment = reel.comments[commentIndex];
    if (comment.user.toString() !== req.userId && reel.author.toString() !== req.userId) {
      return res.status(403).json({ message: 'Not authorized to delete this comment' });
    }

    reel.comments.splice(commentIndex, 1);
    await reel.save();

    res.json({ message: 'Comment deleted successfully' });
  } catch (error) {
    console.error('Delete reel comment error:', error);
    res.status(500).json({ message: 'Error deleting comment' });
  }
});

module.exports = router;
