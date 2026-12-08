import { useState, useEffect, useCallback } from "react";
import axios from "axios";

// Order tracking stages
const trackingStages = [
  { status: "Placed", label: "Order Placed", days: 0 },
  { status: "Processing", label: "Processing", days: 1 },
  { status: "Shipped", label: "Shipped", days: 2 },
  { status: "Out for Delivery", label: "Out for Delivery", days: 4 },
  { status: "Delivered", label: "Delivered", days: 5 },
];

function UserDashboard({ products, API, token, onPurchaseSuccess }) {
  const [quantities, setQuantities] = useState({});
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const productsPerPage = 4;
  const totalPages = Math.ceil(products.length / productsPerPage);
  const startIndex = (currentPage - 1) * productsPerPage;
  const currentProducts = products.slice(
    startIndex,
    startIndex + productsPerPage,
  );
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState("");
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  // Image URL
  const imageBase = API.replace(/\/api\/?$/, "");

  const getImageUrl = (image) => {
    if (!image) return "";

    return image.startsWith("http") ? image : `${imageBase}${image}`;
  };

  // Get timeline date using Indian calendar
  const getTimelineDate = (createdAt, days) => {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date(createdAt));

    const year = Number(parts.find((p) => p.type === "year").value);

    const month = Number(parts.find((p) => p.type === "month").value);

    const day = Number(parts.find((p) => p.type === "day").value);

    const date = new Date(Date.UTC(year, month - 1, day + days));

    return date.toLocaleDateString("en-IN", {
      timeZone: "UTC",
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Fetch user's orders
  const fetchOrders = useCallback(async () => {
    try {
      const response = await axios.get(`${API}/orders/my-orders`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const updatedOrders = response.data.orders || [];

      // Avoid unnecessary webpage re-rendering
      setOrders((previousOrders) => {
        if (JSON.stringify(previousOrders) === JSON.stringify(updatedOrders)) {
          return previousOrders;
        }

        return updatedOrders;
      });
    } catch (error) {
      console.log("Orders error:", error.response?.data || error.message);
    } finally {
      setOrdersLoading(false);
    }
  }, [API, token]);

  // Initial fetch and background refresh
  useEffect(() => {
    if (!token) return;

    fetchOrders();

    const intervalId = setInterval(() => {
      fetchOrders();
    }, 60000);

    return () => clearInterval(intervalId);
  }, [token, fetchOrders]);

  useEffect(() => {
    if (totalPages === 0) {
      setCurrentPage(1);
    } else if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  // Update product quantity
  const updateQuantity = (product, change) => {
    const current = quantities[product._id] || 1;
    const next = current + change;

    if (next >= 1 && next <= Number(product.stock)) {
      setQuantities((prev) => ({
        ...prev,
        [product._id]: next,
      }));
    }
  };

  // Purchase product
  const handlePurchase = async (product) => {
    const quantity = quantities[product._id] || 1;

    if (quantity > product.stock || product.stock <= 0) {
      setMessage("Insufficient stock!");
      return;
    }

    try {
      setLoading(product._id);
      setMessage("");

      const response = await axios.post(
        `${API}/orders/purchase`,
        {
          productId: product._id,
          quantity,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      setMessage(response.data.message || "Purchase successful!");

      setQuantities((prev) => ({
        ...prev,
        [product._id]: 1,
      }));

      await onPurchaseSuccess();
      await fetchOrders();
    } catch (error) {
      setMessage(error.response?.data?.message || "Purchase failed");
    } finally {
      setLoading("");
    }
  };

  // Cancel order
  const handleCancelOrder = async (order) => {
    if (!window.confirm("Are you sure you want to cancel this order?")) {
      return;
    }

    try {
      const response = await axios.patch(
        `${API}/orders/${order._id}/cancel`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      setMessage(response.data.message || "Order cancelled successfully");

      await fetchOrders();
      await onPurchaseSuccess();
    } catch (error) {
      setMessage(error.response?.data?.message || "Order cancellation failed");
    }
  };

  return (
    <main className="main-content user-content">
      {/* Dashboard Heading */}

      <div className="dashboard-heading">
        <div>
          <p className="eyebrow">SHOPPING</p>

          <h1>Discover Products</h1>

          <p className="dashboard-subtitle">
            Browse available products and place your order.
          </p>
        </div>

        <span className="admin-label">{products.length} Products</span>
      </div>

      {/* Available Products */}

      <section className="products-section">
        {products.length === 0 ? (
          <div className="empty-products">No products available right now.</div>
        ) : (
          <div className="product-grid">
            {currentProducts.map((product) => {
              const quantity = quantities[product._id] || 1;

              const productStock = Number(product.stock) || 0;

              return (
                <div
                  className="product-card user-product-card"
                  key={product._id}
                >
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
                          ? "Only Few Left"
                          : "Available"}
                    </span>
                  </div>

                  {/* Product Details */}

                  <div className="product-details">
                    <h3>{product.name}</h3>

                    <p>{product.description || "No description available"}</p>

                    <h2>₹{Number(product.price).toLocaleString("en-IN")}</h2>

                    <p className="stock-text">{productStock} units available</p>

                    {productStock > 0 ? (
                      <>
                        {/* Quantity */}

                        <div className="quantity-row">
                          <span>Quantity</span>

                          <div className="quantity-control">
                            <button
                              onClick={() => updateQuantity(product, -1)}
                              disabled={quantity <= 1}
                            >
                              −
                            </button>

                            <strong>{quantity}</strong>

                            <button
                              onClick={() => updateQuantity(product, 1)}
                              disabled={quantity >= productStock}
                            >
                              +
                            </button>
                          </div>
                        </div>

                        {/* Total */}

                        <div className="purchase-total">
                          <span>Total Amount</span>

                          <strong>
                            ₹
                            {(Number(product.price) * quantity).toLocaleString(
                              "en-IN",
                            )}
                          </strong>
                        </div>

                        {/* Purchase */}

                        <button
                          className="primary-btn"
                          onClick={() => handlePurchase(product)}
                          disabled={loading === product._id}
                        >
                          {loading === product._id
                            ? "Processing..."
                            : "Purchase Now"}
                        </button>
                      </>
                    ) : (
                      <p className="out-of-stock">Currently unavailable</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">
            Showing {startIndex + 1}–
            {Math.min(startIndex + productsPerPage, products.length)} of{" "}
            {products.length} products
          </span>

          <button
            onClick={() => setCurrentPage(currentPage - 1)}
            disabled={currentPage === 1}
          >
            Previous
          </button>

          <span>
            Page {currentPage} of {totalPages}
          </span>

          <button
            onClick={() => setCurrentPage(currentPage + 1)}
            disabled={currentPage === totalPages}
          >
            Next
          </button>
        </div>
      )}

      {/* My Orders */}

      <section className="products-section my-orders-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">ORDER HISTORY</p>

            <h2>My Orders</h2>

            <p>Track your purchases and delivery updates.</p>
          </div>

          <span className="admin-label">{orders.length} Active Orders</span>
        </div>

        {ordersLoading ? (
          <p>Loading orders...</p>
        ) : orders.length === 0 ? (
          <div className="empty-products">No active orders available.</div>
        ) : (
          <div className="my-order-list">
            {orders.map((order) => {
              const currentIndex = trackingStages.findIndex(
                (stage) => stage.status === order.status,
              );

              const progress =
                currentIndex >= 0
                  ? (currentIndex / (trackingStages.length - 1)) * 100
                  : 0;

              return (
                <div className="tracking-card" key={order._id}>
                  {/* Order Header */}

                  <div className="tracking-header">
                    <div>
                      <p className="tracking-label">YOUR ORDER</p>

                      <h3>{order.productName}</h3>

                      <span className="tracking-order-id">
                        Order ID: {order._id.slice(-8)}
                      </span>
                    </div>

                    <span
                      className={`order-status ${
                        order.status === "Delivered"
                          ? "delivered"
                          : order.status === "Out for Delivery"
                            ? "out-for-delivery"
                            : order.status === "Shipped"
                              ? "shipped"
                              : order.status === "Processing"
                                ? "processing"
                                : "placed"
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>

                  {/* Order Information */}

                  <div className="tracking-info">
                    <div>
                      <span>Order Date</span>

                      <strong>
                        {new Date(order.createdAt).toLocaleDateString("en-IN", {
                          timeZone: "Asia/Kolkata",
                        })}
                      </strong>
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
                      <span>Expected Delivery</span>

                      <strong>
                        {order.expectedDeliveryDate
                          ? new Date(
                              order.expectedDeliveryDate,
                            ).toLocaleDateString("en-IN", {
                              timeZone: "Asia/Kolkata",
                            })
                          : getTimelineDate(order.createdAt, 5)}
                      </strong>
                    </div>
                  </div>

                  {/* Order Notification */}

                  <div className="tracking-notification">
                    <div className="notification-icon">💬</div>
                    <div>
                      <strong>Order Update</strong>
                      <p>
                        {order.deliveryMessage ||
                          "Your order has been placed successfully."}
                      </p>
                    </div>
                  </div>

                  {/* Delivery Timeline */}

                  <div className="tracking-timeline-section">
                    <div className="tracking-title">
                      <h3>Delivery Timeline</h3>

                      <span>
                        {currentIndex >= 0
                          ? `${currentIndex + 1} of ${trackingStages.length} stages`
                          : "Tracking update"}
                      </span>
                    </div>

                    <div className="tracking-progress">
                      <div
                        className="tracking-progress-fill"
                        style={{
                          width: `${progress}%`,
                        }}
                      />
                    </div>

                    <div className="tracking-stages">
                      {trackingStages.map((stage, index) => {
                        const completed = currentIndex >= index;

                        const current = currentIndex === index;

                        return (
                          <div
                            className={`tracking-stage ${
                              completed ? "completed" : ""
                            } ${current ? "current" : ""}`}
                            key={stage.status}
                          >
                            <div className="stage-marker">
                              {completed ? "✓" : index + 1}
                            </div>

                            <div className="stage-content">
                              <strong>{stage.label}</strong>

                              <span>
                                {getTimelineDate(order.createdAt, stage.days)}
                              </span>

                              {current && <small>Current Status</small>}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Cancel Order */}

                  {order.status === "Placed" && (
                    <button
                      className="cancel-order-btn"
                      onClick={() => handleCancelOrder(order)}
                    >
                      Cancel Order
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Message */}

      <p className="message">{message}</p>
    </main>
  );
}

export default UserDashboard;

// multer  form data -> image data [formdata.append] -> response(formdata) backend -> same handle with multer
// method -> set(field), get(value) has(field existing), delete(field), append(add field)
//Image extension -> jpeg jpg png
// file -> pdf doc txt
// video -> mp4 size 5mb
//cloudinary -> FE -> cloud -> BE -> DB(url)
// Img storage FE -> BE(server - public) DB(url)
