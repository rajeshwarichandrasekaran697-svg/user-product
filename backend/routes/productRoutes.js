// const express = require('express');
// const router = express.Router();

// const { addProduct, getProducts, getProductById, getProductsByUser, updateProduct, deleteProduct } = require('../controllers/productController');

// router.post('/', addProduct);

// router.get('/', getProducts);

// router.get('/user/:userId', getProductsByUser);

// router.get('/:id', getProductById);

// router.put('/:id', updateProduct);

// router.delete('/:id', deleteProduct);

// module.exports = router;

import express from "express";

import {
  addProduct,
  getProducts,
  getProductById,
  getMyProducts,
  updateProduct,
  deleteProduct,
} from "../controllers/productController.js";
import authmiddleware from "./middleware/authmiddleware.js";
import adminMiddleware from "./middleware/adminMiddleware.js";
import upload from "./middleware/uploadMiddleware.js";
const router = express.Router();

router.get("/", getProducts);

router.get("/my-products", authMiddleware, getMyProducts);

router.post(
  "/",
  authMiddleware,
  adminMiddleware,
  upload.single("image"),
  addProduct,
);

router.get("/:id", getProductById);

router.put(
  "/:id",
  authmiddleware,
  adminMiddleware,
  upload.single("image"),
  updateProduct,
);

router.delete("/:id", authmiddleware, adminMiddleware, deleteProduct);

export default router;
