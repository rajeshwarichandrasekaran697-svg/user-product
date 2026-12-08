// const Product = require('../models/Product');

// const addProduct = async (req, res) => {
//     try {
//         const product = await Product.create(req.body);

//         res.status(201).json({
//             message: 'Product created successfully',
//             product
//         });

//     } catch (error) {
//         res.status(500).json({
//             message: error.message
//         });
//     }
// };

// const getProducts = async (req, res) => {
//     try {
//         const products = await Product.find()
//             .populate('userId', 'name email');

//         res.status(200).json({
//             message: 'Products fetched successfully',
//             products
//         });

//     } catch (error) {
//         res.status(500).json({
//             message: error.message
//         });
//     }
// };

// const getProductById = async (req, res) => {
//     try {
//         const product = await Product.findById(req.params.id)
//             .populate('userId', 'name email');

//         if (!product) {
//             return res.status(404).json({
//                 message: 'Product not found'
//             });
//         }

//         res.status(200).json({
//             message: 'Product fetched successfully',
//             product
//         });

//     } catch (error) {
//         res.status(500).json({
//             message: error.message
//         });
//     }
// };

// const getProductsByUser = async (req, res) => {
//     try {
//         const products = await Product.find({
//             userId: req.params.userId
//         }).populate('userId', 'name email');

//         res.status(200).json({
//             message: 'Products fetched successfully',
//             products
//         });

//     } catch (error) {
//         res.status(500).json({
//             message: error.message
//         });
//     }
// };

// const updateProduct = async (req, res) => {
//     try {
//         const product = await Product.findByIdAndUpdate(
//             req.params.id,
//             req.body,
//             {
//                 new: true,
//                 runValidators: true
//             }
//         ).populate('userId', 'name email');

//         if (!product) {
//             return res.status(404).json({
//                 message: 'Product not found'
//             });
//         }

//         res.status(200).json({
//             message: 'Product updated successfully',
//             product
//         });

//     } catch (error) {
//         res.status(500).json({
//             message: error.message
//         });
//     }
// };

// const deleteProduct = async (req, res) => {
//     try {
//         const product = await Product.findByIdAndDelete(
//             req.params.id
//         );

//         if (!product) {
//             return res.status(404).json({
//                 message: 'Product not found'
//             });
//         }

//         res.status(200).json({
//             message: 'Product deleted successfully',
//             product
//         });

//     } catch (error) {
//         res.status(500).json({
//             message: error.message
//         });
//     }
// };

// module.exports = { addProduct, getProducts, getProductById, getProductsByUser, updateProduct, deleteProduct };

import Product from "../models/Product.js";
import cloudinary from "../config/cloudinary.js";

const uploadToCloudinary = (buffer) => {
  return new Promise((resolve, reject) => {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });

    console.log("Upload API Key configured:", !!cloudinary.config().api_key);

    cloudinary.uploader
      .upload_stream({ folder: "user-product" }, (error, result) => {
        if (error) return reject(error);
        resolve(result.secure_url);
      })
      .end(buffer);
  });
};

// ADMIN - Add product
export const addProduct = async (req, res) => {
  try {
    const { name, description, price, stock, category } = req.body;

    if (!name || !description || price === undefined) {
      return res.status(400).json({
        message: "Name, description and price are required",
      });
    }

    const imageUrl = req.file ? await uploadToCloudinary(req.file.buffer) : "";
    const product = await Product.create({
      name,
      description,
      price: Number(price),
      stock: Number(stock ?? 0),
      category: category || "General",
      image: imageUrl,
      userId: req.user.id,
    });

    res.status(201).json({
      message: "Product added successfully",
      product,
    });
  } catch (error) {
    console.error("ADD PRODUCT ERROR:", error);
    res.status(500).json({ message: error.message });
  }
};

// USER & ADMIN - View all products
export const getProducts = async (req, res) => {
  try {
    const products = await Product.find().populate("userId", "name email");

    res.status(200).json({
      message: "Products fetched successfully",
      products,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get products created by logged-in user
export const getMyProducts = async (req, res) => {
  try {
    const products = await Product.find({
      userId: req.user.id,
    });

    res.status(200).json({
      message: "My products fetched successfully",
      products,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// View single product
export const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    res.status(200).json({ product });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// ADMIN - Update product

export const updateProduct = async (req, res) => {
  try {
    const { name, description, price, stock, category } = req.body;

    const updateData = {};

    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (price !== undefined) updateData.price = Number(price);
    if (stock !== undefined) updateData.stock = Number(stock);
    if (category !== undefined) updateData.category = category;

    if (req.file) {
      updateData.image = await uploadToCloudinary(req.file.buffer);
    }

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { $set: updateData },
      { new: true, runValidators: true },
    );

    if (!product) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    res.status(200).json({
      message: "Product updated successfully",
      product,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// ADMIN - Delete product
export const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    res.status(200).json({
      message: "Product deleted successfully",
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};
