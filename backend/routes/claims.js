
const router = require('express').Router();
const Claim = require('../models/Claim');
const Item = require('../models/Item');
const { auth, admin } = require('../middleware/auth');

router.post('/', auth, async (req, res) => {
    try {
        const { itemId, description } = req.body;

        const item = await Item.findById(itemId);

        if (!item) {
            return res.status(404).json({ message: 'Item not found' });
        }

        if (item.userId.equals(req.user._id)) {
            return res.status(400).json({
                message: 'You cannot claim your own item'
            });
        }

        if (item.status !== 'open') {
            return res.status(400).json({
                message: 'This item is not open for claims'
            });
        }

        const exists = await Claim.findOne({
            itemId,
            claimantId: req.user._id,
            status: 'pending'
        });

        if (exists) {
            return res.status(409).json({
                message: 'You already submitted a pending claim'
            });
        }

        const claim = await Claim.create({
            itemId,
            claimantId: req.user._id,
            description
        });

        res.status(201).json({ claim });

    } catch (e) {
        console.error('Claim submission error:', e);

        res.status(400).json({
            message: 'Could not submit claim',
            error: e.message
        });
    }
});

router.get('/mine', auth, async (req, res) => {
    const claims = await Claim.find({
        claimantId: req.user._id
    }).populate('itemId', 'itemName').sort({ createdAt: -1 });

    const owned = await Item.find({
        userId: req.user._id
    }).select('_id');

    const ownerClaims = await Claim.find({
        itemId: { $in: owned.map(x => x._id) }
    })
    .populate('itemId', 'itemName')
    .populate('claimantId', 'name email')
    .sort({ createdAt: -1 });

    res.json({ claims: [...claims, ...ownerClaims] });
});

router.patch('/:id/status', auth, admin, async (req, res) => {
    try {
        const { status } = req.body;

        if (!['approved', 'rejected'].includes(status)) {
            return res.status(400).json({
                message: 'Invalid status'
            });
        }

        const claim = await Claim.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true }
        );

        if (!claim) {
            return res.status(404).json({
                message: 'Claim not found'
            });
        }

        if (status === 'approved') {
            await Item.findByIdAndUpdate(claim.itemId, {
                status: 'claimed'
            });
        }

        res.json({ claim });

    } catch (e) {
        console.error('Claim update error:', e);

        res.status(400).json({
            message: 'Could not update claim',
            error: e.message
        });
    }
});

module.exports = router;
