const express = require('express');
const Post = require('../models/Post');
const User = require('../models/User');
const Notification = require('../models/Notification');
const Hashtag = require('../models/Hashtag');
const authMiddleware = require('../middleware/auth');

// Import validators and rate limiters
const {
  createPostValidator,
  commentValidator,
  postIdValidator,
  userIdValidator,
  paginationValidator
} = require('../middleware/validators');

const {
  createPostLimiter,
  commentLimiter
} = require('../middleware/rateLimiter');

const router = express.Router();

// Get all posts (feed) - WITH PAGINATION
router.get('/', authMiddleware, paginationValidator, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const totalPosts = await Post.countDocuments();
    const totalPages = Math.ceil(totalPosts / limit);

    const posts = await Post.find()
      .populate('author', 'username fullName profilePic')
      .populate('comments.user', 'username fullName profilePic')
      .populate({
        path: 'originalPost',
        populate: { path: 'author', select: 'username fullName profilePic' }
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Check if posts are saved by current user
    const user = await User.findById(req.userId).select('savedPosts');
    const postsWithSaveStatus = posts.map(post => ({
      ...post,
      isSaved: user.savedPosts.includes(post._id.toString())
    }));
    
    res.json({ 
      success: true,
      posts: postsWithSaveStatus,
      pagination: {
        currentPage: page,
        totalPages,
        totalPosts,
        hasMore: page < totalPages
      }
    });
  } catch (error) {
    console.error('Get posts error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Error fetching posts' 
    });
  }
});

// Create a post
router.post('/', authMiddleware, createPostLimiter, createPostValidator, async (req, res) => {
  try {
    const { caption, imageUrl, location } = req.body;

    if (!caption && !imageUrl) {
      return res.status(400).json({ 
        success: false,
        message: 'Post must have caption or image' 
      });
    }

    // Extract hashtags
    const hashtagRegex = /#(\w+)/g;
    const hashtags = [];
    let match;
    
    if (caption) {
      while ((match = hashtagRegex.exec(caption)) !== null) {
        hashtags.push(match[1].toLowerCase());
      }
    }

    // Extract mentions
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

    const post = new Post({
      author: req.userId,
      caption,
      imageUrl: imageUrl || '',
      location: location ? String(location).trim().slice(0, 120) : '',
      hashtags: [...new Set(hashtags)],
      mentions: mentionedUsers.map(u => u._id)
    });

    await post.save();

    // Update hashtags
    for (const tag of hashtags) {
      await Hashtag.findOneAndUpdate(
        { tag },
        { 
          $addToSet: { posts: post._id },
          $inc: { postsCount: 1 }
        },
        { upsert: true, new: true }
      );
    }

    // Create mention notifications
    for (const mentionedUser of mentionedUsers) {
      if (mentionedUser._id.toString() !== req.userId) {
        await new Notification({
          recipient: mentionedUser._id,
          sender: req.userId,
          type: 'mention',
          post: post._id
        }).save();
      }
    }
    
    const populatedPost = await Post.findById(post._id)
      .populate('author', 'username fullName profilePic');

    res.status(201).json({ 
      success: true,
      message: 'Post created successfully',
      post: populatedPost 
    });
  } catch (error) {
    console.error('Create post error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Error creating post' 
    });
  }
});

// Like/Unlike a post
router.post('/:postId/like', authMiddleware, postIdValidator, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);
    
    if (!post) {
      return res.status(404).json({ 
        success: false,
        message: 'Post not found' 
      });
    }

    const likeIndex = post.likes.indexOf(req.userId);
    
    if (likeIndex === -1) {
      post.likes.push(req.userId);
      if (post.author.toString() !== req.userId) {
        await new Notification({
          recipient: post.author,
          sender: req.userId,
          type: 'like',
          post: post._id
        }).save();
      }
    } else {
      post.likes.splice(likeIndex, 1);
      await Notification.deleteOne({
        recipient: post.author,
        sender: req.userId,
        type: 'like',
        post: post._id
      });
    }

    await post.save();

    res.json({ 
      success: true,
      message: likeIndex === -1 ? 'Post liked' : 'Post unliked',
      likes: post.likes.length,
      isLiked: likeIndex === -1
    });
  } catch (error) {
    console.error('Like post error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Error liking post' 
    });
  }
});

// Add comment to post
router.post('/:postId/comment', authMiddleware, commentLimiter, postIdValidator, commentValidator, async (req, res) => {
  try {
    const { text } = req.body;

    const post = await Post.findById(req.params.postId);
    
    if (!post) {
      return res.status(404).json({ 
        success: false,
        message: 'Post not found' 
      });
    }

    post.comments.push({
      user: req.userId,
      text: text.trim()
    });

    await post.save();

    if (post.author.toString() !== req.userId) {
      await new Notification({
        recipient: post.author,
        sender: req.userId,
        type: 'comment',
        post: post._id
      }).save();
    }

    const updatedPost = await Post.findById(post._id)
      .populate('comments.user', 'username fullName profilePic');

    res.json({ 
      success: true,
      message: 'Comment added',
      comment: updatedPost.comments[updatedPost.comments.length - 1]
    });
  } catch (error) {
    console.error('Comment error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Error adding comment' 
    });
  }
});

// Delete post
router.delete('/:postId', authMiddleware, postIdValidator, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);
    
    if (!post) {
      return res.status(404).json({ 
        success: false,
        message: 'Post not found' 
      });
    }

    if (post.author.toString() !== req.userId) {
      return res.status(403).json({ 
        success: false,
        message: 'Not authorized to delete this post' 
      });
    }

    await Post.findByIdAndDelete(req.params.postId);

    res.json({ 
      success: true,
      message: 'Post deleted successfully' 
    });
  } catch (error) {
    console.error('Delete post error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Error deleting post' 
    });
  }
});

// Get user posts - WITH PAGINATION
router.get('/user/:userId', authMiddleware, userIdValidator, paginationValidator, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const skip = (page - 1) * limit;

    const totalPosts = await Post.countDocuments({ author: req.params.userId });
    const totalPages = Math.ceil(totalPosts / limit);

    const posts = await Post.find({ author: req.params.userId })
      .populate('author', 'username fullName profilePic')
      .populate('comments.user', 'username fullName profilePic')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Check save status
    const user = await User.findById(req.userId).select('savedPosts');
    const postsWithSaveStatus = posts.map(post => ({
      ...post,
      isSaved: user.savedPosts.includes(post._id.toString())
    }));
    
    res.json({ 
      success: true,
      posts: postsWithSaveStatus,
      pagination: {
        currentPage: page,
        totalPages,
        totalPosts,
        hasMore: page < totalPages
      }
    });
  } catch (error) {
    console.error('Get user posts error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Error fetching user posts' 
    });
  }
});

// Get explore posts - WITH PAGINATION
router.get('/explore', authMiddleware, paginationValidator, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 30;
    const skip = (page - 1) * limit;

    const currentUser = await User.findById(req.userId);

    const totalPosts = await Post.countDocuments({
      author: { 
        $nin: [...currentUser.following, req.userId] 
      }
    });
    const totalPages = Math.ceil(totalPosts / limit);

    const explorePosts = await Post.find({
      author: { 
        $nin: [...currentUser.following, req.userId] 
      }
    })
      .populate('author', 'username fullName profilePic')
      .populate('comments.user', 'username fullName profilePic')
      .sort({ likes: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Check save status
    const postsWithSaveStatus = explorePosts.map(post => ({
      ...post,
      isSaved: currentUser.savedPosts.includes(post._id.toString())
    }));

    res.json({ 
      success: true,
      posts: postsWithSaveStatus,
      pagination: {
        currentPage: page,
        totalPages,
        totalPosts,
        hasMore: page < totalPages
      }
    });
  } catch (error) {
    console.error('Get explore posts error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Error fetching explore posts' 
    });
  }
});

// Save/Unsave a post (FIXED - removed duplicate)
router.post('/:postId/save', authMiddleware, postIdValidator, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);
    
    if (!post) {
      return res.status(404).json({ 
        success: false,
        message: 'Post not found' 
      });
    }

    const user = await User.findById(req.userId);
    const savedIndex = user.savedPosts.indexOf(req.params.postId);
    
    if (savedIndex === -1) {
      // Save post
      user.savedPosts.push(req.params.postId);
      post.savedCount += 1;
      await user.save();
      await post.save();
      
      res.json({ 
        success: true,
        message: 'Post saved',
        isSaved: true
      });
    } else {
      // Unsave post
      user.savedPosts.splice(savedIndex, 1);
      post.savedCount = Math.max(0, post.savedCount - 1);
      await user.save();
      await post.save();
      
      res.json({ 
        success: true,
        message: 'Post unsaved',
        isSaved: false
      });
    }
  } catch (error) {
    console.error('Save post error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Error saving post' 
    });
  }
});

// Get saved posts
router.get('/saved', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId)
      .populate({
        path: 'savedPosts',
        populate: [
          { path: 'author', select: 'username fullName profilePic' },
          { path: 'comments.user', select: 'username fullName profilePic' }
        ]
      });

    const savedPosts = user.savedPosts.filter(post => post !== null).map(post => ({
      ...post.toObject(),
      isSaved: true
    }));

    res.json({ 
      success: true,
      posts: savedPosts 
    });
  } catch (error) {
    console.error('Get saved posts error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Error fetching saved posts' 
    });
  }
});

// Repost/Share a post
router.post('/:postId/repost', authMiddleware, postIdValidator, async (req, res) => {
  try {
    const { caption } = req.body;
    const originalPost = await Post.findById(req.params.postId);
    
    if (!originalPost) {
      return res.status(404).json({ 
        success: false,
        message: 'Post not found' 
      });
    }

    const existingRepost = await Post.findOne({
      author: req.userId,
      originalPost: req.params.postId,
      isRepost: true
    });

    if (existingRepost) {
      return res.status(400).json({ 
        success: false,
        message: 'You already reposted this' 
      });
    }

    const repost = new Post({
      author: req.userId,
      isRepost: true,
      originalPost: req.params.postId,
      repostCaption: caption || '',
      imageUrl: originalPost.imageUrl,
      caption: originalPost.caption,
      hashtags: originalPost.hashtags
    });

    await repost.save();

    originalPost.repostCount += 1;
    await originalPost.save();

    if (originalPost.author.toString() !== req.userId) {
      await new Notification({
        recipient: originalPost.author,
        sender: req.userId,
        type: 'repost',
        post: originalPost._id
      }).save();
    }

    const populatedRepost = await Post.findById(repost._id)
      .populate('author', 'username fullName profilePic')
      .populate({
        path: 'originalPost',
        populate: { path: 'author', select: 'username fullName profilePic' }
      });

    res.status(201).json({ 
      success: true,
      message: 'Post reposted successfully',
      post: populatedRepost 
    });
  } catch (error) {
    console.error('Repost error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Error reposting post' 
    });
  }
});

// Delete repost
router.delete('/:postId/repost', authMiddleware, postIdValidator, async (req, res) => {
  try {
    const repost = await Post.findOne({
      _id: req.params.postId,
      author: req.userId,
      isRepost: true
    });

    if (!repost) {
      return res.status(404).json({ 
        success: false,
        message: 'Repost not found' 
      });
    }

    if (repost.originalPost) {
      await Post.findByIdAndUpdate(repost.originalPost, {
        $inc: { repostCount: -1 }
      });
    }

    await Post.findByIdAndDelete(req.params.postId);

    await Notification.deleteOne({
      recipient: repost.originalPost?.author,
      sender: req.userId,
      type: 'repost',
      post: repost.originalPost
    });

    res.json({ 
      success: true,
      message: 'Repost removed successfully' 
    });
  } catch (error) {
    console.error('Delete repost error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Error removing repost' 
    });
  }
});

// Track post view
router.post('/:postId/view', authMiddleware, postIdValidator, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);
    
    if (!post) {
      return res.status(404).json({ 
        success: false,
        message: 'Post not found' 
      });
    }

    if (post.author.toString() === req.userId) {
      return res.json({ 
        success: true,
        message: 'Own post - view not counted' 
      });
    }

    const alreadyViewed = post.viewedBy.some(
      v => v.user.toString() === req.userId
    );

    if (!alreadyViewed) {
      post.viewedBy.push({ user: req.userId });
      post.views += 1;
      await post.save();
    }

    res.json({ 
      success: true,
      message: 'View counted' 
    });
  } catch (error) {
    console.error('View post error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Error counting view' 
    });
  }
});

// Get post analytics (only for post author)
router.get('/:postId/analytics', authMiddleware, postIdValidator, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId)
      .populate('author', 'username fullName')
      .populate('likes', 'username fullName')
      .populate('viewedBy.user', 'username fullName')
      .populate('comments.user', 'username fullName');
    
    if (!post) {
      return res.status(404).json({ 
        success: false,
        message: 'Post not found' 
      });
    }

    if (post.author._id.toString() !== req.userId) {
      return res.status(403).json({ 
        success: false,
        message: 'Not authorized to view analytics' 
      });
    }

    const totalEngagements =
      post.likes.length +
      post.comments.length +
      post.repostCount +
      post.savedCount;

    const engagementRate =
      post.views > 0
        ? ((totalEngagements / post.views) * 100).toFixed(2)
        : 0;

    const topLikers = post.likes.slice(0, 10);

    const commentCounts = {};
    post.comments.forEach(comment => {
      const username = comment.user.username;
      commentCounts[username] = (commentCounts[username] || 0) + 1;
    });

    const topCommenters = Object.entries(commentCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([username, count]) => ({ username, count }));

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const viewsByDay = {};
    post.viewedBy.forEach(view => {
      if (view.viewedAt >= sevenDaysAgo) {
        const day = view.viewedAt.toISOString().split('T')[0];
        viewsByDay[day] = (viewsByDay[day] || 0) + 1;
      }
    });

    const analytics = {
      postId: post._id,
      createdAt: post.createdAt,
      overview: {
        views: post.views,
        likes: post.likes.length,
        comments: post.comments.length,
        reposts: post.repostCount,
        saves: post.savedCount,
        engagementRate: parseFloat(engagementRate)
      },
      engagement: {
        totalEngagements,
        likesPercentage:
          post.views > 0
            ? ((post.likes.length / post.views) * 100).toFixed(1)
            : 0,
        commentsPercentage:
          post.views > 0
            ? ((post.comments.length / post.views) * 100).toFixed(1)
            : 0,
        savesPercentage:
          post.views > 0
            ? ((post.savedCount / post.views) * 100).toFixed(1)
            : 0
      },
      topLikers: topLikers.map(user => ({
        id: user._id,
        username: user.username,
        fullName: user.fullName
      })),
      topCommenters,
      viewsByDay,
      recentViewers: post.viewedBy
        .sort((a, b) => b.viewedAt - a.viewedAt)
        .slice(0, 10)
        .map(v => ({
          username: v.user.username,
          viewedAt: v.viewedAt
        }))
    };

    res.json({ 
      success: true,
      analytics 
    });
  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Error fetching analytics' 
    });
  }
});

// Get single post by ID
router.get('/:postId', authMiddleware, postIdValidator, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId)
      .populate('author', 'username fullName profilePic')
      .populate('comments.user', 'username fullName profilePic')
      .populate({
        path: 'originalPost',
        populate: { path: 'author', select: 'username fullName profilePic' }
      })
      .lean();

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    const user = await User.findById(req.userId).select('savedPosts');
    const isSaved = user?.savedPosts?.includes(post._id.toString()) || false;

    res.json({
      success: true,
      post: {
        ...post,
        isSaved
      }
    });
  } catch (error) {
    console.error('Get single post error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching post'
    });
  }
});

// Delete comment from post
router.delete('/:postId/comment/:commentId', authMiddleware, postIdValidator, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    const commentIndex = post.comments.findIndex(
      c => c._id.toString() === req.params.commentId
    );

    if (commentIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found'
      });
    }

    const comment = post.comments[commentIndex];
    // Allow either the comment author or the post author to delete the comment
    if (comment.user.toString() !== req.userId && post.author.toString() !== req.userId) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this comment'
      });
    }

    post.comments.splice(commentIndex, 1);
    await post.save();

    res.json({
      success: true,
      message: 'Comment deleted successfully'
    });
  } catch (error) {
    console.error('Delete comment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting comment'
    });
  }
});

module.exports = router;