import "dotenv/config";
import mongoose from "mongoose";
import fs from "fs";
import path from "path";
import Product from "./models/Product.js";
import cloudinary from "./config/cloudinary.js";

const migrateImages = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB Connected");

    const products = await Product.find({
      image: { $regex: "^/uploads/" },
    });

    console.log(`Found ${products.length} old images`);

    for (const product of products) {
      const imagePath = path.join(
        process.cwd(),
        product.image.replace(/^\/uploads\//, "uploads/"),
      );

      if (!fs.existsSync(imagePath)) {
        console.log(`File missing: ${product.name}`);
        continue;
      }

      const result = await cloudinary.uploader.upload(imagePath, {
        folder: "user-product",
      });

      product.image = result.secure_url;
      await product.save();

      console.log(`Migrated: ${product.name}`);
    }

    console.log("Image migration completed");
  } catch (error) {
    console.error("Migration error:", error);
  } finally {
    await mongoose.disconnect();
  }
};

migrateImages();
