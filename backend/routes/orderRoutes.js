import express from "express";

import {
  purchaseProduct,
  getAllOrders,
  getMyOrders,
  cancelOrder,
  updateOrderStatus,
} from "../controllers/orderController.js";

import authMiddleware from "./middleware/authmiddleware.js";
import adminMiddleware from "./middleware/adminMiddleware.js";

const router = express.Router();

// User purchase product
router.post("/purchase", authMiddleware, purchaseProduct);

// Admin view all orders
router.get("/", authMiddleware, adminMiddleware, getAllOrders);

router.get("/my-orders", authMiddleware, getMyOrders);

router.patch("/:id/cancel", authMiddleware, cancelOrder);

router.patch("/:id/status", authMiddleware, adminMiddleware, updateOrderStatus);

export default router;
