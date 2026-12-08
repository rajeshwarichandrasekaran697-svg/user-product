function AdminDashboard({
  products,
  API,
  productName,
  setProductName,
  description,
  setDescription,
  price,
  setPrice,
  stock,
  setStock,
  setImageFile,
  handleAddProduct,
  handleUpdate,
  handleImageUpdate,
  handleDelete,
  orders = [],
}) {
  const safeProducts = Array.isArray(products) ? products : [];
  const safeOrders = Array.isArray(orders) ? orders : [];

  // Product statistics
  const totalProducts = safeProducts.length;

  const totalStock = safeProducts.reduce(
    (total, product) => total + (Number(product.stock) || 0),
    0,
  );

  const inventoryValue = safeProducts.reduce(
    (total, product) =>
      total + (Number(product.price) || 0) * (Number(product.stock) || 0),
    0,
  );

  const outOfStock = safeProducts.filter(
    (product) => Number(product.stock) <= 0,
  ).length;

  const lowStock = safeProducts.filter(
    (product) => Number(product.stock) > 0 && Number(product.stock) <= 5,
  ).length;

  const healthyStock = safeProducts.filter(
    (product) => Number(product.stock) > 5,
  ).length;

  const maxStock = Math.max(
    1,
    ...safeProducts.map((product) => Number(product.stock) || 0),
  );

  const chartProducts = [...safeProducts]
    .sort((a, b) => Number(b.stock) - Number(a.stock))
    .slice(0, 5);

  const totalStatus = Math.max(totalProducts, 1);

  const outPercent = (outOfStock / totalStatus) * 100;

  const lowPercent = (lowStock / totalStatus) * 100;

  const donutBackground =
    totalProducts === 0
      ? "#e2e8f0"
      : `conic-gradient(
                #ef4444 0% ${outPercent}%,
                #f59e0b ${outPercent}% ${outPercent + lowPercent}%,
                #10b981 ${outPercent + lowPercent}% 100%
            )`;

  // Product image URL
  const imageBase = API.replace(/\/api\/?$/, "");

  const getImageUrl = (image) => {
    if (!image) return "";

    return image.startsWith("http") ? image : `${imageBase}${image}`;
  };

  // Order status styling
  const getOrderStatusClass = (status) => {
    const statusClasses = {
      Placed: "placed",
      Processing: "processing",
      Shipped: "shipped",
      "Out for Delivery": "out-for-delivery",
      Delivered: "delivered",
      Cancelled: "cancelled",
    };

    return statusClasses[status] || "placed";
  };

  return (
    <main className="main-content admin-content">
      {/* Dashboard Heading */}

      <div className="dashboard-heading">
        <div>
          <p className="eyebrow">OVERVIEW</p>

          <h1>Admin Dashboard</h1>

          <p className="dashboard-subtitle">
            Manage your products and monitor inventory.
          </p>
        </div>

        <span className="admin-label">Administrator</span>
      </div>

      {/* Order Management */}

      <section className="products-section order-management">
        <div className="section-heading">
          <div>
            <h2>Order Management</h2>

            <p>{safeOrders.length} total orders</p>
          </div>
        </div>

        {safeOrders.length === 0 ? (
          <div className="empty-products">No orders available yet.</div>
        ) : (
          <div className="order-admin-grid">
            {safeOrders.map((order) => (
              <div className="order-admin-card" key={order._id}>
                <div className="order-admin-header">
                  <div>
                    <h3>{order.productName}</h3>

                    <p>Order ID: {order._id.slice(-8)}</p>
                  </div>

                  <span
                    className={`order-status ${getOrderStatusClass(
                      order.status,
                    )}`}
                  >
                    {order.status}
                  </span>
                </div>

                <div className="order-info-grid">
                  <div>
                    <span>Buyer</span>

                    <strong>{order.buyerId?.name || "Unknown"}</strong>
                  </div>

                  <div>
                    <span>Email</span>

                    <strong>{order.buyerId?.email || "N/A"}</strong>
                  </div>

                  <div>
                    <span>Quantity</span>

                    <strong>{order.quantity}</strong>
                  </div>

                  <div>
                    <span>Total Amount</span>

                    <strong>
                      ₹{Number(order.totalAmount).toLocaleString("en-IN")}
                    </strong>
                  </div>

                  <div>
                    <span>Order Date</span>

                    <strong>
                      {new Date(order.createdAt).toLocaleDateString("en-IN")}
                    </strong>
                  </div>

                  <div>
                    <span>Expected Delivery</span>

                    <strong>
                      {order.expectedDeliveryDate
                        ? new Date(
                            order.expectedDeliveryDate,
                          ).toLocaleDateString("en-IN")
                        : "Not scheduled"}
                    </strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Statistics */}

      <section className="stats">
        <div className="stat-card">
          <div className="stat-icon blue">▣</div>

          <p>Total Products</p>

          <h1>{totalProducts}</h1>

          <span>Products in catalogue</span>
        </div>

        <div className="stat-card">
          <div className="stat-icon green">▤</div>

          <p>Total Stock</p>

          <h1>{totalStock}</h1>

          <span>Available units</span>
        </div>

        <div className="stat-card">
          <div className="stat-icon orange">₹</div>

          <p>Inventory Value</p>

          <h1>₹{inventoryValue.toLocaleString("en-IN")}</h1>

          <span>Price × available stock</span>
        </div>
      </section>

      {/* Charts */}

      <section className="analytics-grid">
        {/* Stock Overview */}

        <div className="analytics-card">
          <div className="section-heading">
            <div>
              <h2>Stock Overview</h2>

              <p>Stock quantity by product</p>
            </div>
          </div>

          {chartProducts.length === 0 ? (
            <p className="empty-chart">Add products to view stock analytics.</p>
          ) : (
            <div className="bar-chart">
              {chartProducts.map((product) => {
                const productStock = Number(product.stock) || 0;

                return (
                  <div className="bar-item" key={product._id}>
                    <div className="bar-label">
                      <span>{product.name}</span>

                      <strong>{productStock}</strong>
                    </div>

                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{
                          width: `${(productStock / maxStock) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Stock Status */}

        <div className="analytics-card">
          <div className="section-heading">
            <div>
              <h2>Stock Status</h2>

              <p>Product availability</p>
            </div>
          </div>

          <div className="donut-layout">
            <div
              className="donut-chart"
              style={{
                background: donutBackground,
              }}
            >
              <div className="donut-hole">
                <strong>{totalProducts}</strong>

                <span>Products</span>
              </div>
            </div>

            <div className="chart-legend">
              <div>
                <span className="legend-dot green-dot" />
                Healthy Stock
                <strong>{healthyStock}</strong>
              </div>

              <div>
                <span className="legend-dot orange-dot" />
                Low Stock
                <strong>{lowStock}</strong>
              </div>

              <div>
                <span className="legend-dot red-dot" />
                Out of Stock
                <strong>{outOfStock}</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Add Product Form */}

      <section className="product-form">
        <div className="section-heading">
          <div>
            <h2>Add New Product</h2>

            <p>Enter product details and upload an image.</p>
          </div>
        </div>

        <form onSubmit={handleAddProduct}>
          <div className="form-grid">
            <input
              type="text"
              placeholder="Product Name"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              required
            />

            <input
              type="number"
              placeholder="Product Price"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              min="0"
              required
            />

            <input
              type="number"
              placeholder="Available Quantity"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              min="0"
              required
            />
          </div>

          <textarea
            placeholder="Product Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />

          <label className="image-label">Product Image</label>

          <input
            type="file"
            accept="image/*"
            onChange={(e) => setImageFile(e.target.files[0] || null)}
          />

          <button type="submit" className="primary-btn">
            + Add Product
          </button>
        </form>
      </section>

      {/* Manage Products */}

      <section className="products-section">
        <div className="section-heading">
          <div>
            <h2>Manage Products</h2>

            <p>{totalProducts} products available</p>
          </div>
        </div>

        {safeProducts.length === 0 ? (
          <div className="empty-products">
            No products available. Add your first product!
          </div>
        ) : (
          <div className="product-grid">
            {safeProducts.map((product) => {
              const productStock = Number(product.stock) || 0;

              return (
                <div className="product-card" key={product._id}>
                  {/* Product Image */}

                  <div className="product-image-wrap">
                    {product.image ? (
                      <img
                        src={getImageUrl(product.image)}
                        alt={product.name}
                        className="product-image"
                      />
                    ) : (
                      <div className="product-placeholder">📦</div>
                    )}

                    <span
                      className={`stock-tag ${
                        productStock <= 0
                          ? "out"
                          : productStock <= 5
                            ? "low"
                            : "available"
                      }`}
                    >
                      {productStock <= 0
                        ? "Out of Stock"
                        : productStock <= 5
                          ? "Low Stock"
                          : "In Stock"}
                    </span>
                  </div>

                  {/* Product Details */}

                  <div className="product-details">
                    <h3>{product.name}</h3>

                    <p>{product.description || "No description available"}</p>

                    <h2>₹{Number(product.price).toLocaleString("en-IN")}</h2>

                    <p className="stock-text">
                      Available: {productStock} units
                    </p>

                    {/* Product Actions */}

                    <div className="product-actions">
                      <button onClick={() => handleUpdate(product)}>
                        Edit
                      </button>

                      <label className="image-upload-btn">
                        Change Image
                        <input
                          type="file"
                          accept="image/*"
                          hidden
                          onChange={(e) => {
                            const file = e.target.files[0];

                            if (file) {
                              handleImageUpdate(product, file);
                            }

                            e.target.value = "";
                          }}
                        />
                      </label>

                      <button onClick={() => handleDelete(product._id)}>
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default AdminDashboard;
