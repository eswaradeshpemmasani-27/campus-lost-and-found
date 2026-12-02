const router=require('express').Router();
const Claim=require('../models/Claim');
const Item=require('../models/Item');
const {auth}=require('../middleware/auth');

// Submit a claim for an item that is still open.
router.post('/',auth,async(req,res)=>{
  try{
    const {itemId,description}=req.body;
    if(!itemId||!description?.trim())return res.status(400).json({message:'Item and claim description are required'});
    const item=await Item.findById(itemId);
    if(!item)return res.status(404).json({message:'Item not found'});
    if(item.userId.equals(req.user._id))return res.status(400).json({message:'You cannot claim your own item'});
    if(item.status!=='open')return res.status(400).json({message:'This item is not open for claims'});
    const exists=await Claim.findOne({itemId,claimantId:req.user._id,status:'pending'});
    if(exists)return res.status(409).json({message:'You already submitted a pending claim'});
    const claim=await Claim.create({itemId,claimantId:req.user._id,description:description.trim()});
    res.status(201).json({claim});
  }catch(e){res.status(400).json({message:'Could not submit claim'});}
});

// Return submitted claims and claims on the current user's own listings separately.
router.get('/mine',auth,async(req,res)=>{
  try{
    const myClaims=await Claim.find({claimantId:req.user._id})
      .populate('itemId','itemName type location status')
      .sort({createdAt:-1});
    const owned=await Item.find({userId:req.user._id}).select('_id');
    const claimsToReview=await Claim.find({itemId:{$in:owned.map(x=>x._id)}})
      .populate('itemId','itemName type location status')
      .populate('claimantId','name email')
      .sort({createdAt:-1});
    res.json({myClaims,claimsToReview});
  }catch(e){res.status(500).json({message:'Could not load claims'});}
});

// The owner of the listed item (or an admin) can approve/reject a claim.
router.patch('/:id/status',auth,async(req,res)=>{
  try{
    const {status}=req.body;
    if(!['approved','rejected'].includes(status))return res.status(400).json({message:'Status must be approved or rejected'});
    const claim=await Claim.findById(req.params.id).populate('itemId');
    if(!claim)return res.status(404).json({message:'Claim not found'});
    const isOwner=claim.itemId.userId.equals(req.user._id);
    if(!isOwner&&req.user.role!=='admin')return res.status(403).json({message:'Only the item owner or an admin can review this claim'});
    if(claim.status!=='pending')return res.status(409).json({message:'This claim has already been reviewed'});
    if(status==='approved'){
      if(claim.itemId.status!=='open')return res.status(409).json({message:'This item is no longer open'});
      claim.itemId.status='claimed';
      await claim.itemId.save();
      await Claim.updateMany({_id:{$ne:claim._id},itemId:claim.itemId._id,status:'pending'},{$set:{status:'rejected'}});
    }
    claim.status=status;
    await claim.save();
    res.json({claim});
  }catch(e){res.status(400).json({message:'Could not update claim'});}
});
module.exports=router;
