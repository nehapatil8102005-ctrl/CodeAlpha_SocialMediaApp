const router = require('express').Router();
const auth = require('../middleware/auth');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const User = require('../models/User');

// Create a post
router.post('/', auth, async (req, res) => {
  try {
    const post = await Post.create({ author: req.userId, text: req.body.text });
    res.status(201).json(post);
  } catch (e) {
    res.status(500).json({ msg: e.message });
  }
});

// Get all posts (newest first)
router.get('/', async (req, res) => {
  try {
    const posts = await Post.find().sort({ createdAt: -1 }).populate('author', 'username');
    res.json(posts);
  } catch (e) {
    res.status(500).json({ msg: e.message });
  }
});

// Feed: posts from people I follow + my own posts
router.get('/feed', auth, async (req, res) => {
  try {
    const me = await User.findById(req.userId);
    const posts = await Post.find({ author: { $in: [...me.following, req.userId] } })
      .sort({ createdAt: -1 })
      .populate('author', 'username');
    res.json(posts);
  } catch (e) {
    res.status(500).json({ msg: e.message });
  }
});

// Get posts of one user
router.get('/user/:userId', async (req, res) => {
  try {
    const posts = await Post.find({ author: req.params.userId })
      .sort({ createdAt: -1 })
      .populate('author', 'username');
    res.json(posts);
  } catch (e) {
    res.status(500).json({ msg: e.message });
  }
});

// Delete my own post
router.delete('/:id', auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ msg: 'Post not found' });
    if (post.author.toString() !== req.userId)
      return res.status(403).json({ msg: 'Not allowed' });
    await post.deleteOne();
    await Comment.deleteMany({ post: post._id });
    res.json({ msg: 'Post deleted' });
  } catch (e) {
    res.status(500).json({ msg: e.message });
  }
});

// Like / unlike a post (toggle)
router.put('/:id/like', auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ msg: 'Post not found' });
    const liked = post.likes.some(id => id.toString() === req.userId);
    if (liked) post.likes.pull(req.userId);
    else post.likes.push(req.userId);
    await post.save();
    res.json({ likes: post.likes.length, liked: !liked });
  } catch (e) {
    res.status(500).json({ msg: e.message });
  }
});

// Add a comment to a post
router.post('/:id/comments', auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ msg: 'Post not found' });
    const comment = await Comment.create({
      post: post._id,
      author: req.userId,
      text: req.body.text
    });
    res.status(201).json(comment);
  } catch (e) {
    res.status(500).json({ msg: e.message });
  }
});

// Get comments of a post
router.get('/:id/comments', async (req, res) => {
  try {
    const comments = await Comment.find({ post: req.params.id })
      .sort({ createdAt: 1 })
      .populate('author', 'username');
    res.json(comments);
  } catch (e) {
    res.status(500).json({ msg: e.message });
  }
});

module.exports = router;