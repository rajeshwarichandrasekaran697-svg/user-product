// // import express from 'express';
// // import cors from 'cors';
// // import dotenv from 'dotenv';
// // import User from './models/User.js';

// // dotenv.config();

// // const app = express();

// // // Middleware
// // app.use(cors());
// // app.use(express.json());

// // // Test route
// // app.get('/', (req, res) => {
// //     res.send('User Product API is running');
// // });

// // // Server
// // const PORT = process.env.PORT || 3000;
// // // app.get('/api/users', (req, res) => {
// // //     res.json([
// // //         { id: 1, user_name: 'Akshaya' },
// // //         { id: 2, user_name: 'Rajesh' }
// // //     ]);
// // // });
// // app.get('/api/users', async (req, res) => {
// //     try {
// //         const users = await User.find();

// //         res.status(200).json(users);
// //     } catch (error) {
// //         res.status(500).json({
// //             message: error.message
// //         });
// //     }
// // });
// // app.listen(PORT, () => {
// //     console.log(`Server running on port ${PORT}`);
// // });

// import express from 'express';
// import cors from 'cors';
// import dotenv from 'dotenv';

// import connectDB from './config/db.mjs';
// import User from './models/User.js';

// dotenv.config();

// const app = express();

// app.use(cors());
// app.use(express.json());

// app.get('/', (req, res) => {
//     res.send('User Product API is running');
// });

// app.get('/api/users', async (req, res) => {
//     try {
//         const users = await User.find().select('-password');
//         res.status(200).json(users);
//     } catch (error) {
//         res.status(500).json({ message: error.message });
//     }
// });

// app.post('/api/users',async(req,res)=>{
//     try{
//         const user = await User.create(req.body);
//         res.status(201).json(user);
//     }
//     catch(error){
//         res.status(500).json({
//             message: error.message
//         });
//     }
// });

// const PORT = process.env.PORT || 3000;

// connectDB().then(() => {
//     app.listen(PORT, () => {
//         console.log(`Server running on port ${PORT}`);
//     });
// });


import dotenv from 'dotenv';
dotenv.config();

import app from './app.js';
import connectDB from './config/db.mjs';

const PORT = process.env.PORT || 3002;

const startServer = async () => {
    try {
        await connectDB();

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });

    } catch (error) {
        console.log('Server startup error:', error.message);
        process.exit(1);
    }
};

startServer();
