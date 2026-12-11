const express = require('express');
const Story = require('../models/Story');
const User = require('../models/User');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// Create story
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { imageUrl, caption } = req.body;

    if (!imageUrl) {
      return res.status(400).json({ message: 'Image URL is required' });
    }

    // Set expiration to 24 hours from now
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);

    const story = new Story({
      author: req.userId,
      imageUrl,
      caption: caption || '',
      expiresAt
    });

    await story.save();

    const populatedStory = await Story.findById(story._id)
      .populate('author', 'username fullName profilePic');

    res.status(201).json({ 
      message: 'Story created successfully',
      story: populatedStory 
    });
  } catch (error) {
    console.error('Create story error:', error);
    res.status(500).json({ message: 'Error creating story' });
  }
});

// Get all active stories (from following + own)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const currentUser = await User.findById(req.userId);
    
    // Get stories from users you follow + yourself
    const userIds = [...currentUser.following, req.userId];
    
    const stories = await Story.find({
      author: { $in: userIds },
      expiresAt: { $gt: new Date() }
    })
    .populate('author', 'username fullName profilePic')
    .sort({ createdAt: -1 });

    // Group stories by author
    const groupedStories = {};
    
    stories.forEach(story => {
      const authorId = story.author._id.toString();
      
      if (!groupedStories[authorId]) {
        groupedStories[authorId] = {
          author: story.author,
          stories: [],
          hasUnviewed: false
        };
      }
      
      // Check if current user has viewed this story
      const hasViewed = story.viewers.some(
        v => v.user.toString() === req.userId
      );
      
      if (!hasViewed && authorId !== req.userId) {
        groupedStories[authorId].hasUnviewed = true;
      }
      
      groupedStories[authorId].stories.push({
        _id: story._id,
        imageUrl: story.imageUrl,
        caption: story.caption,
        createdAt: story.createdAt,
        expiresAt: story.expiresAt,
        viewersCount: story.viewers.length,
        hasViewed
      });
    });

    // Convert to array and sort (own stories first, then unviewed, then viewed)
    const storiesArray = Object.values(groupedStories).sort((a, b) => {
      const aIsOwn = a.author._id.toString() === req.userId;
      const bIsOwn = b.author._id.toString() === req.userId;
      
      if (aIsOwn && !bIsOwn) return -1;
      if (!aIsOwn && bIsOwn) return 1;
      if (a.hasUnviewed && !b.hasUnviewed) return -1;
      if (!a.hasUnviewed && b.hasUnviewed) return 1;
      
      return 0;
    });

    res.json({ stories: storiesArray });
  } catch (error) {
    console.error('Get stories error:', error);
    res.status(500).json({ message: 'Error fetching stories' });
  }
});

// Get stories by user
router.get('/user/:userId', authMiddleware, async (req, res) => {
  try {
    const stories = await Story.find({
      author: req.params.userId,
      expiresAt: { $gt: new Date() }
    })
    .populate('author', 'username fullName profilePic')
    .sort({ createdAt: 1 });

    res.json({ stories });
  } catch (error) {
    console.error('Get user stories error:', error);
    res.status(500).json({ message: 'Error fetching user stories' });
  }
});

// Mark story as viewed
router.post('/:storyId/view', authMiddleware, async (req, res) => {
  try {
    const story = await Story.findById(req.params.storyId);
    
    if (!story) {
      return res.status(404).json({ message: 'Story not found' });
    }

    // Don't count views on own stories
    if (story.author.toString() === req.userId) {
      return res.json({ message: 'Own story - view not counted' });
    }

    // Check if already viewed
    const alreadyViewed = story.viewers.some(
      v => v.user.toString() === req.userId
    );

    if (!alreadyViewed) {
      story.viewers.push({ user: req.userId });
      await story.save();
    }

    res.json({ message: 'Story viewed' });
  } catch (error) {
    console.error('View story error:', error);
    res.status(500).json({ message: 'Error viewing story' });
  }
});

// Delete story (only author can delete)
router.delete('/:storyId', authMiddleware, async (req, res) => {
  try {
    const story = await Story.findById(req.params.storyId);
    
    if (!story) {
      return res.status(404).json({ message: 'Story not found' });
    }

    if (story.author.toString() !== req.userId) {
      return res.status(403).json({ message: 'Not authorized to delete this story' });
    }

    await Story.findByIdAndDelete(req.params.storyId);

    res.json({ message: 'Story deleted successfully' });
  } catch (error) {
    console.error('Delete story error:', error);
    res.status(500).json({ message: 'Error deleting story' });
  }
});

// Get story viewers (only for own stories)
router.get('/:storyId/viewers', authMiddleware, async (req, res) => {
  try {
    const story = await Story.findById(req.params.storyId)
      .populate('viewers.user', 'username fullName profilePic');
    
    if (!story) {
      return res.status(404).json({ message: 'Story not found' });
    }

    if (story.author.toString() !== req.userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    res.json({ viewers: story.viewers });
  } catch (error) {
    console.error('Get viewers error:', error);
    res.status(500).json({ message: 'Error fetching viewers' });
  }
});

module.exports = router;