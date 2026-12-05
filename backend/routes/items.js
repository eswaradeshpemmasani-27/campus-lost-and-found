
const router = require('express').Router();
const Item = require('../models/Item');
const { auth } = require('../middleware/auth');

// MODEL CHECK
console.log(
  'ITEM MODEL CHECK:',
  typeof Item,
  typeof Item.find
);

// GET ALL ITEMS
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

  } catch (error) {
    console.error('GET ITEMS ERROR:', error);

    res.status(500).json({
      message: 'Could not load items',
      error: error.message
    });
  }
});

// GET MY ITEMS
router.get('/mine', auth, async (req, res) => {
  try {
    const items = await Item.find({
      userId: req.user._id
    }).sort({ createdAt: -1 });

    res.json({ items });

  } catch (error) {
    console.error('GET MY ITEMS ERROR:', error);

    res.status(500).json({
      message: 'Could not load your items',
      error: error.message
    });
  }
});

// CREATE NEW ITEM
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

  } catch (error) {
    console.error('CREATE ITEM ERROR:', error);

    res.status(500).json({
      message: 'Could not create item',
      error: error.message
    });
  }
});

// DELETE ALL ITEMS - ADMIN ONLY
router.delete('/delete-all', auth, async (req, res) => {
  try {
    const adminId = process.env.ADMIN_USER_ID;

    if (!adminId) {
      return res.status(500).json({
        message: 'ADMIN_USER_ID is not configured'
      });
    }

    if (req.user._id.toString() !== adminId.toString()) {
      return res.status(403).json({
        message: 'Admin access required'
      });
    }

    const result = await Item.deleteMany({});

    res.json({
      message: 'All items deleted successfully',
      deletedCount: result.deletedCount
    });

  } catch (error) {
    console.error('DELETE ALL ITEMS ERROR:', error);

    res.status(500).json({
      message: 'Could not delete all items',
      error: error.message
    });
  }
});

// DELETE ONE ITEM - OWNER ONLY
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

  } catch (error) {
    console.error('DELETE ITEM ERROR:', error);

    res.status(400).json({
      message: 'Could not delete item',
      error: error.message
    });
  }
});

// GET SINGLE ITEM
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

  } catch (error) {
    console.error('GET SINGLE ITEM ERROR:', error);

    res.status(400).json({
      message: 'Invalid item ID',
      error: error.message
    });
  }
});

module.exports = router;
