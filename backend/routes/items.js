
const router = require('express').Router();
const Item = require('../models/Item');
const { auth } = require('../middleware/auth');

// =====================================
// GET ALL ITEMS
// =====================================
router.get('/', async (req, res) => {
  try {
    const filter = {};

    if (req.query.type) {
      filter.type = req.query.type;
    }

    if (req.query.category) {
      filter.category = req.query.category;
    }

    if (req.query.location) {
      filter.location = {
        $regex: req.query.location,
        $options: 'i'
      };
    }

    const items = await Item.find(filter)
      .populate('userId', 'name')
      .sort({ createdAt: -1 });

    res.json({ items });

  } catch (e) {
    console.error('GET ITEMS ERROR:', e);

    res.status(500).json({
      message: 'Could not load items',
      error: e.message
    });
  }
});

// =====================================
// GET MY ITEMS
// =====================================
router.get('/mine', auth, async (req, res) => {
  try {
    const items = await Item.find({
      userId: req.user._id
    }).sort({ createdAt: -1 });

    res.json({ items });

  } catch (e) {
    console.error('GET MY ITEMS ERROR:', e);

    res.status(500).json({
      message: 'Could not load your items',
      error: e.message
    });
  }
});

// =====================================
// CREATE NEW ITEM
// =====================================
router.post('/', auth, async (req, res) => {
  try {
    const {
      itemName,
      category,
      description,
      location,
      date,
      type,
      imageUrl = ''
    } = req.body;

    if (
      !itemName ||
      !category ||
      !description ||
      !location ||
      !date ||
      !['lost', 'found'].includes(type)
    ) {
      return res.status(400).json({
        message: 'Please complete all required fields'
      });
    }

    const item = await Item.create({
      itemName,
      category,
      description,
      location,
      date,
      type,
      imageUrl,
      userId: req.user._id
    });

    res.status(201).json({ item });

  } catch (e) {
    console.error('CREATE ITEM ERROR:', e);

    res.status(500).json({
      message: 'Could not create item',
      error: e.message
    });
  }
});

// =====================================
// DELETE ITEM
// Only the owner can delete their item
// =====================================
router.delete('/:id', auth, async (req, res) => {
  try {
    const item = await Item.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!item) {
      return res.status(404).json({
        message: 'Item not found or you are not authorized to delete it'
      });
    }

    res.json({
      message: 'Listing deleted successfully'
    });

  } catch (e) {
    console.error('DELETE ITEM ERROR:', e);

    res.status(400).json({
      message: 'Could not delete item',
      error: e.message
    });
  }
});

// =====================================
// GET SINGLE ITEM
// =====================================
router.get('/:id', async (req, res) => {
  try {
    const item = await Item.findById(req.params.id)
      .populate('userId', 'name');

    if (!item) {
      return res.status(404).json({
        message: 'Item not found'
      });
    }

    res.json({ item });

  } catch (e) {
    console.error('GET SINGLE ITEM ERROR:', e);

    res.status(400).json({
      message: 'Invalid item ID',
      error: e.message
    });
  }
});

// =====================================
// EXPORT ROUTER
// =====================================
module.exports = router;
