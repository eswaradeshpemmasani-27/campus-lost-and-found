const jwt=require('jsonwebtoken');
const User=require('../models/User');
async function auth(req,res,next){try{const h=req.headers.authorization;if(!h||!h.startsWith('Bearer '))return res.status(401).json({message:'Please login first'});const payload=jwt.verify(h.slice(7),process.env.JWT_SECRET);req.user=await User.findById(payload.id).select('-password');if(!req.user)return res.status(401).json({message:'User not found'});next()}catch(e){res.status(401).json({message:'Invalid or expired token'})}}
function admin(req,res,next){if(req.user?.role!=='admin')return res.status(403).json({message:'Admin access required'});next()}
module.exports={auth,admin};
