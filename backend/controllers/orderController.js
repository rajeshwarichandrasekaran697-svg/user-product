import Product from "../models/Product.js";
import Order from "../models/order.js";

const getIndiaCalendarDay = (value) => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(value));

  const year = Number(parts.find((part) => part.type === "year").value);

  const month = Number(parts.find((part) => part.type === "month").value);

  const day = Number(parts.find((part) => part.type === "day").value);

  return Math.floor(Date.UTC(year, month - 1, day) / 86400000);
};

// ========================================
// AUTOMATIC DELIVERY TIMELINE
// ========================================

const orderStages = [
  {
    days: 0,
    status: "Placed",
    message: "Your order has been placed successfully.",
  },
  {
    days: 1,
    status: "Processing",
    message: "Your order is being prepared.",
  },
  {
    days: 2,
    status: "Shipped",
    message: "Your order has been shipped and is on the way.",
  },
  {
    days: 4,
    status: "Out for Delivery",
    message: "Your order is out for delivery today.",
  },
  {
    days: 5,
    status: "Delivered",
    message: "Your order has been delivered successfully.",
  },
];

// ========================================
// SYNC ORDER STATUS USING CALENDAR DATE
// ========================================

const syncOrderStatuses = async (orders) => {
  const today = getIndiaCalendarDay(new Date());

  for (const order of orders) {
    // Do not update cancelled orders
    if (order.status === "Cancelled") {
      continue;
    }

    const orderDay = getIndiaCalendarDay(order.createdAt);

    const daysPassed = today - orderDay;

    let currentStage = orderStages[0];

    // Find current delivery stage
    for (const stage of orderStages) {
      if (daysPassed >= stage.days) {
        currentStage = stage;
      }
    }

    let changed = false;

    if (order.status !== currentStage.status) {
      order.status = currentStage.status;
      changed = true;
    }

    if (order.deliveryMessage !== currentStage.message) {
      order.deliveryMessage = currentStage.message;
      changed = true;
    }

    // Set expected delivery date if missing
    if (!order.expectedDeliveryDate) {
      order.expectedDeliveryDate = new Date((orderDay + 5) * 86400000);

      changed = true;
    }

    if (changed) {
      await order.save();
    }
  }
};

// ========================================
// USER - PURCHASE PRODUCT
// ========================================

export const purchaseProduct = async (req, res) => {
  const { productId, quantity } = req.body;

  const qty = Number(quantity);

  let stockReduced = false;

  try {
    if (!productId || !Number.isInteger(qty) || qty < 1) {
      return res.status(400).json({
        message: "Valid product ID and quantity are required",
      });
    }

    // Check stock and reduce quantity
    const product = await Product.findOneAndUpdate(
      {
        _id: productId,
        stock: { $gte: qty },
      },
      {
        $inc: { stock: -qty },
      },
      {
        new: true,
      },
    );

    if (!product) {
      const existingProduct = await Product.findById(productId);

      if (!existingProduct) {
        return res.status(404).json({
          message: "Product not found",
        });
      }

      return res.status(400).json({
        message: "Insufficient stock!",
      });
    }

    stockReduced = true;

    const unitPrice = Number(product.price);

    // Expected delivery: 5 Indian calendar days
    const orderDay = getIndiaCalendarDay(new Date());

    const expectedDeliveryDate = new Date((orderDay + 5) * 86400000);

    // Save order in MongoDB
    const order = await Order.create({
      productId: product._id,

      buyerId: req.user.id,

      productName: product.name,

      unitPrice,

      quantity: qty,

      totalAmount: unitPrice * qty,

      status: "Placed",

      expectedDeliveryDate,

      deliveryMessage: "Your order has been placed successfully.",
    });

    res.status(201).json({
      message: "Purchase successful!",
      order,
      remainingStock: product.stock,
    });
  } catch (error) {
    // Restore stock if order creation fails
    if (stockReduced) {
      try {
        await Product.findByIdAndUpdate(productId, {
          $inc: { stock: qty },
        });
      } catch (rollbackError) {
        console.error("Stock rollback failed:", rollbackError);
      }
    }

    res.status(500).json({
      message: error.message || "Purchase failed",
    });
  }
};

// ========================================
// ADMIN - GET ALL ORDERS
// ========================================

export const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("buyerId", "name email")
      .populate("productId", "name");

    await syncOrderStatuses(orders);

    res.status(200).json({
      message: "Orders fetched successfully",
      orders,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// ========================================
// ADMIN - UPDATE ORDER STATUS
// Kept for existing route compatibility
// ========================================

export const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const messages = {
      Placed: "Your order has been placed successfully.",
      Processing: "Your order is being prepared.",
      Shipped: "Your order has been shipped and is on the way.",
      "Out for Delivery": "Your order is out for delivery today.",
      Delivered: "Your order has been delivered successfully.",
    };

    if (!messages[status]) {
      return res.status(400).json({
        message: "Invalid order status",
      });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          status,
          deliveryMessage: messages[status],
        },
      },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    res.status(200).json({
      message: "Order status updated successfully",
      order,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// ========================================
// USER - GET MY ORDERS
// ========================================

export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      buyerId: req.user.id,
      status: { $ne: "Cancelled" },
    }).sort({
      createdAt: -1,
    });

    await syncOrderStatuses(orders);

    res.status(200).json({
      message: "My orders fetched successfully",
      orders,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// ========================================
// USER - CANCEL ORDER
// ========================================

export const cancelOrder = async (req, res) => {
  try {
    const order = await Order.findOneAndUpdate(
      {
        _id: req.params.id,
        buyerId: req.user.id,
        status: "Placed",
      },
      {
        $set: {
          status: "Cancelled",
          deliveryMessage: "Your order has been cancelled.",
        },
      },
      {
        new: true,
      },
    );

    if (!order) {
      return res.status(404).json({
        message: "Order not found or cannot be cancelled",
      });
    }

    // Restore product stock
    const product = await Product.findByIdAndUpdate(
      order.productId,
      {
        $inc: {
          stock: order.quantity,
        },
      },
      {
        new: true,
      },
    );

    if (!product) {
      return res.status(404).json({
        message: "Order cancelled, but product stock could not be restored",
      });
    }

    res.status(200).json({
      message: "Order cancelled successfully",
      order,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};
