require('dotenv').config();
const express=require('express');const cors=require('cors');const path=require('path');const connectDB=require('./config/db');
const app=express();app.use(cors());app.use(express.json());app.use(express.static(path.join(__dirname,'../frontend')));
app.get('/api/health',(req,res)=>res.json({status:'ok',message:'Campus Lost and Found API is running'}));
app.use('/api/auth',require('./routes/auth'));app.use('/api/items',require('./routes/items'));app.use('/api/claims',require('./routes/claims'));
app.get('*',(req,res)=>res.sendFile(path.join(__dirname,'../frontend/index.html')));
const PORT=process.env.PORT||3000;
connectDB().then(()=>app.listen(PORT,()=>console.log(`Server running at http://localhost:${PORT}`))).catch(err=>{console.error('Database connection failed:',err.message);process.exit(1)});
