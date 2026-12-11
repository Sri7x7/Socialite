const express = require('express');
const User = require('../models/User');
const Notification = require('../models/Notification');
const authMiddleware = require('../middleware/auth');
const { followLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

// Get user profile by username
router.get('/:username', authMiddleware, async (req, res) => {
  try {
    const user = await User.findOne({ username: req.params.username })
      .select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const isFollowing = user.followers.includes(req.userId);
    const isOwnProfile = user._id.toString() === req.userId;

    res.json({ 
      user: {
        id: user._id,
        username: user.username,
        fullName: user.fullName,
        bio: user.bio,
        profilePic: user.profilePic,
        followersCount: user.followers.length,
        followingCount: user.following.length,
        isFollowing,
        isOwnProfile
      }
    });
  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({ message: 'Error fetching user profile' });
  }
});

// Follow user
router.post('/:userId/follow', authMiddleware, followLimiter, async (req, res) => {
  try {
    const userToFollow = await User.findById(req.params.userId);
    const currentUser = await User.findById(req.userId);

    if (!userToFollow) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (req.params.userId === req.userId) {
      return res.status(400).json({ message: 'Cannot follow yourself' });
    }

    // Check if already following
    if (currentUser.following.includes(req.params.userId)) {
      return res.status(400).json({ message: 'Already following this user' });
    }

    // Add to following and followers
    currentUser.following.push(req.params.userId);
    userToFollow.followers.push(req.userId);

    await currentUser.save();
    await userToFollow.save();

    // Create notification
    const notification = new Notification({
      recipient: req.params.userId,
      sender: req.userId,
      type: 'follow'
    });
    await notification.save();

    res.json({ 
      message: 'User followed successfully',
      followersCount: userToFollow.followers.length
    });
  } catch (error) {
    console.error('Follow user error:', error);
    res.status(500).json({ message: 'Error following user' });
  }
});

// Unfollow user
router.delete('/:userId/follow', authMiddleware, followLimiter, async (req, res) => {
  try {
    const userToUnfollow = await User.findById(req.params.userId);
    const currentUser = await User.findById(req.userId);

    if (!userToUnfollow) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Remove from following and followers
    currentUser.following = currentUser.following.filter(
      id => id.toString() !== req.params.userId
    );
    userToUnfollow.followers = userToUnfollow.followers.filter(
      id => id.toString() !== req.userId
    );

    await currentUser.save();
    await userToUnfollow.save();

    // Remove follow notification
    await Notification.deleteOne({
      recipient: req.params.userId,
      sender: req.userId,
      type: 'follow'
    });

    res.json({ 
      message: 'User unfollowed successfully',
      followersCount: userToUnfollow.followers.length
    });
  } catch (error) {
    console.error('Unfollow user error:', error);
    res.status(500).json({ message: 'Error unfollowing user' });
  }
});

// Get followers list
router.get('/:userId/followers', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.params.userId)
      .populate('followers', 'username fullName profilePic');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ followers: user.followers });
  } catch (error) {
    console.error('Get followers error:', error);
    res.status(500).json({ message: 'Error fetching followers' });
  }
});

// Get following list
router.get('/:userId/following', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.params.userId)
      .populate('following', 'username fullName profilePic');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ following: user.following });
  } catch (error) {
    console.error('Get following error:', error);
    res.status(500).json({ message: 'Error fetching following' });
  }
});

// Get suggested users
router.get('/suggestions/list', authMiddleware, async (req, res) => {
  try {
    const currentUser = await User.findById(req.userId);
    
    // Find users not followed by current user, excluding self
    const suggestions = await User.find({
      _id: { 
        $nin: [...currentUser.following, req.userId] 
      }
    })
    .select('username fullName profilePic followers')
    .limit(10)
    .sort({ followers: -1 }); // Sort by most followers

    const suggestionsWithFollowers = suggestions.map(user => ({
      id: user._id,
      username: user.username,
      fullName: user.fullName,
      profilePic: user.profilePic,
      followersCount: user.followers.length
    }));

    res.json({ suggestions: suggestionsWithFollowers });
  } catch (error) {
    console.error('Get suggestions error:', error);
    res.status(500).json({ message: 'Error fetching suggestions' });
  }
});

module.exports = router;