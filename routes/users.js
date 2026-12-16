const router = require('express').Router();
const auth = require('../middleware/auth');
const User = require('../models/User');

// Get a user's profile (password is never returned)
router.get('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate('followers following', 'username');
    if (!user) return res.status(404).json({ msg: 'User not found' });
    res.json(user);
  } catch (e) {
    res.status(500).json({ msg: e.message });
  }
});

// Update own profile (bio)
router.put('/me', auth, async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.userId,
      { bio: req.body.bio },
      { new: true }
    ).select('-password');
    res.json(user);
  } catch (e) {
    res.status(500).json({ msg: e.message });
  }
});

// Follow a user
router.put('/:id/follow', auth, async (req, res) => {
  try {
    if (req.params.id === req.userId)
      return res.status(400).json({ msg: 'You cannot follow yourself' });
    const target = await User.findById(req.params.id);
    if (!target) return res.status(404).json({ msg: 'User not found' });
    await User.findByIdAndUpdate(req.userId, { $addToSet: { following: target._id } });
    await User.findByIdAndUpdate(target._id, { $addToSet: { followers: req.userId } });
    res.json({ msg: 'Followed successfully' });
  } catch (e) {
    res.status(500).json({ msg: e.message });
  }
});

// Unfollow a user
router.put('/:id/unfollow', auth, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.userId, { $pull: { following: req.params.id } });
    await User.findByIdAndUpdate(req.params.id, { $pull: { followers: req.userId } });
    res.json({ msg: 'Unfollowed successfully' });
  } catch (e) {
    res.status(500).json({ msg: e.message });
  }
});

module.exports = router;