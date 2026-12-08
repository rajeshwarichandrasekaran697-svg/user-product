// const express = require('express');
// const router = express.Router();

// // const User = require('../models/User');

// const { addUser, getUsers, getUserById } = require('../controllers/userController');

// // router.post('/', async (req, res) => {
// //     try{
// //         const user = await User.create(req.body);

// //         res.status(201).json({
// //             message: 'User Created Successfully',
// //             user
// //         });
// //     } catch(error) {
// //         res.status(500).json({
// //             message:error.message
// //         });
// //     }
// // });

// // router.get('/', async (req, res) => {
// //     try {
// //         const users = await User.find().select('-password');

// //         res.status(200).json({
// //             message: 'Users fetched successfully',
// //             users
// //         });
// //     } catch(error) {
// //         res.status(500).json({
// //             message: error.message
// //         });
// //     }
// // });

// // router.get('/:id', async (req, res) => {
// //     try {
// //         const user = await User.findById(req.params.id)
// //             .select('-password');

// //         if (!user) {
// //             return res.status(404).json({
// //                 message: 'User not found'
// //             });
// //         }

// //         res.status(200).json({
// //             message: 'User fetched successfully',
// //             user
// //         });
// //     } catch (error) {
// //         res.status(500).json({
// //             message: error.message
// //         });
// //     }
// // });

// router.post('/', addUser);

// router.get('/', getUsers);

// router.get('/:id', getUserById);

// module.exports = router;

// const express = require('express');
// const router = express.Router();

// const { addUser, getUsers, getUserById, updateUser, deleteUser } = require('../controllers/userController');

// router.post('/', addUser);
// router.get('/', getUsers);
// router.get('/:id', getUserById);
// router.put('/:id', updateUser);
// router.delete('/:id', deleteUser);

// module.exports = router;

import express from "express";

import {
  register,
  login,
  getProfile,
  refreshAccessToken,
  logout,
} from "../controllers/userController.js";

import authmiddleware from "./middleware/authmiddleware.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);

router.post("/refresh", refreshAccessToken);
router.post("/logout", logout);

router.get("/profile", authmiddleware, getProfile);

export default router;
