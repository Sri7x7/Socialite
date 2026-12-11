const express = require('express');
const Hashtag = require('../models/Hashtag');
const Post = require('../models/Post');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// Get trending hashtags
router.get('/trending', authMiddleware, async (req, res) => {
  try {
    const trending = await Hashtag.find()
      .sort({ postsCount: -1 })
      .limit(20);

    res.json({ hashtags: trending });
  } catch (error) {
    console.error('Get trending hashtags error:', error);
    res.status(500).json({ message: 'Error fetching trending hashtags' });
  }
});

// Get posts by hashtag
router.get('/:tag', authMiddleware, async (req, res) => {
  try {
    const tag = req.params.tag.toLowerCase().replace('#', '');
    
    const hashtag = await Hashtag.findOne({ tag });
    
    if (!hashtag) {
      return res.json({ posts: [], tag, postsCount: 0 });
    }

    const posts = await Post.find({ _id: { $in: hashtag.posts } })
      .populate('author', 'username fullName profilePic')
      .populate('comments.user', 'username fullName profilePic')
      .sort({ createdAt: -1 });

    res.json({ 
      posts, 
      tag,
      postsCount: hashtag.postsCount 
    });
  } catch (error) {
    console.error('Get hashtag posts error:', error);
    res.status(500).json({ message: 'Error fetching hashtag posts' });
  }
});

// Search hashtags
router.get('/search/:query', authMiddleware, async (req, res) => {
  try {
    const query = req.params.query.toLowerCase().replace('#', '');
    
    const hashtags = await Hashtag.find({
      tag: { $regex: query, $options: 'i' }
    })
    .sort({ postsCount: -1 })
    .limit(10);

    res.json({ hashtags });
  } catch (error) {
    console.error('Search hashtags error:', error);
    res.status(500).json({ message: 'Error searching hashtags' });
  }
});

module.exports = router;