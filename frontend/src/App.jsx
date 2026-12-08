import { useEffect, useState, useRef, useCallback } from "react";
import axios from "axios";
import "./App.css";

import AdminDashboard from "./components/Admin";
import UserDashboard from "./components/User";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useDispatch, useSelector } from "react-redux";
import {
  loginUser,
  setUser,
  setToken,
  logout,
} from "./features/auth/authSlice";
import { getCache, setCache, clearCache } from "./utils/cache";
// import TestRedux from './components/TestRedux';

const API = "https://user-product-ypqz.onrender.com/api";

function App() {
  const [page, setPage] = useState("login");

  // const [token, setToken] = useState('');
  // const [user, setUser] = useState(null);
  const dispatch = useDispatch();
  const { user, token, isLoggedIn, loading, error } = useSelector(
    (state) => state.auth,
  );
  const [authLoading, setAuthLoading] = useState(true);

  // Authentication states
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("user");

  // Product states
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [productName, setProductName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [imageFile, setImageFile] = useState(null);

  const [message, setMessage] = useState("");
  const isRefreshing = useRef(false);
  const pendingRequests = useRef([]);

  // Register
  const handleRegister = async (e) => {
    e.preventDefault();

    try {
      const response = await axios.post(`${API}/users/register`, {
        name,
        email,
        password,
      });

      setMessage(response.data.message);
      setPage("login");
      setPassword("");
    } catch (error) {
      setMessage(error.response?.data?.message || "Registration failed");
    }
  };

  // Login
  const handleLogin = async (e) => {
    e.preventDefault();

    const result = await dispatch(loginUser({ email, password, role }));

    console.log("Login result:", result);

    if (loginUser.fulfilled.match(result)) {
      setPassword("");
      setMessage("");

      toast.success("Login successful!");
    } else {
      setMessage("");
      toast.error(result.payload || "Login failed!");
    }
  };
  // Get logged-in user profile
  const fetchProfile = async () => {
    try {
      const response = await axios.get(`${API}/users/profile`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      console.log("Profile User:", response.data);
      dispatch(setUser(response.data.user));
    } catch (error) {
      console.log("Profile error:", error.response?.data || error.message);
      dispatch(setUser(null));
    }
  };

  const refreshToken = async () => {
    try {
      const response = await axios.post(
        `${API}/users/refresh`,
        {},
        { withCredentials: true },
      );

      dispatch(setToken(response.data.token));
      return true;
    } catch (error) {
      console.log("Refresh error:", error.response?.data || error.message);
      dispatch(setToken(""));
      dispatch(setUser(null));
      return false;
    }
  };

  const fetchProducts = async () => {
    try {
      // Step 1: Check cache
      const cachedProducts = getCache("products");

      if (cachedProducts !== null) {
        console.log("Cache Hit");
        setProducts(cachedProducts);
        return;
      }

      // Step 2: Cache miss
      console.log("Cache Miss");

      const response = await axios.get(`${API}/products`);

      const productData = response.data.products || [];

      // Step 3: Store in cache
      setCache("products", productData);

      setProducts(productData);
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to fetch products");
    }
  };

  // Admin - Fetch all orders
  const fetchAllOrders = useCallback(async () => {
    try {
      const response = await axios.get(`${API}/orders`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setOrders(response.data.orders || []);
    } catch (error) {
      console.log("Fetch Orders Error:", error.response?.data || error.message);
    }
  }, [API, token]);

  // Admin - Update order status
  const handleUpdateOrderStatus = async (orderId, status) => {
    try {
      const response = await axios.patch(
        `${API}/orders/${orderId}/status`,
        { status },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      setMessage(response.data.message);
      await fetchAllOrders();
    } catch (error) {
      setMessage(error.response?.data?.message || "Status update failed");
    }
  };

  useEffect(() => {
    const restoreSession = async () => {
      const success = await refreshToken();

      if (!success) {
        setAuthLoading(false);
      }
    };

    restoreSession();
  }, []);

  useEffect(() => {
    if (!token) return;

    const loadDashboard = async () => {
      await Promise.all([fetchProfile(), fetchProducts()]);

      setAuthLoading(false);
    };

    loadDashboard();
  }, [token]);

  useEffect(() => {
    if (token && user?.role === "admin") {
      fetchAllOrders();
    }
  }, [token, user?.role, fetchAllOrders]);

  // Request Interceptor
  useEffect(() => {
    const interceptor = axios.interceptors.request.use(
      (config) => {
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
      },
      (error) => {
        return Promise.reject(error);
      },
    );

    return () => {
      axios.interceptors.request.eject(interceptor);
    };
  }, [token]);

  useEffect(() => {
    const interceptor = axios.interceptors.response.use(
      (response) => response,

      async (error) => {
        const originalRequest = error.config;

        if (
          error.response?.status !== 401 ||
          !originalRequest ||
          originalRequest._retry ||
          originalRequest.url?.includes("/users/refresh") ||
          originalRequest.url?.includes("/users/login")
        ) {
          return Promise.reject(error);
        }

        originalRequest._retry = true;

        // If refresh is already running, wait for it
        if (isRefreshing.current) {
          return new Promise((resolve, reject) => {
            pendingRequests.current.push({
              resolve,
              reject,
            });
          }).then((newToken) => {
            originalRequest.headers.Authorization = `Bearer ${newToken}`;

            return axios(originalRequest);
          });
        }

        isRefreshing.current = true;

        try {
          const response = await axios.post(
            `${API}/users/refresh`,
            {},
            { withCredentials: true },
          );

          const newToken = response.data.token;

          dispatch(setToken(newToken));

          // Retry waiting requests
          pendingRequests.current.forEach((request) => {
            request.resolve(newToken);
          });

          pendingRequests.current = [];

          originalRequest.headers.Authorization = `Bearer ${newToken}`;

          return axios(originalRequest);
        } catch (refreshError) {
          pendingRequests.current.forEach((request) => {
            request.reject(refreshError);
          });

          pendingRequests.current = [];

          dispatch(setToken(""));
          dispatch(setUser(null));
          setProducts([]);
          setPage("login");

          return Promise.reject(refreshError);
        } finally {
          isRefreshing.current = false;
        }
      },
    );

    return () => {
      axios.interceptors.response.eject(interceptor);
    };
  }, []);

  // Add product
  const handleAddProduct = async (e) => {
    e.preventDefault();

    try {
      const formData = new FormData();

      formData.append("name", productName);
      formData.append("description", description);
      formData.append("price", price);
      formData.append("stock", stock);

      if (imageFile) {
        formData.append("image", imageFile);
      }

      const response = await axios.post(`${API}/products`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setMessage(response.data.message);

      setProductName("");
      setDescription("");
      setPrice("");
      setStock("");
      setImageFile(null);

      e.target.reset();

      clearCache("products");
      fetchProducts();
    } catch (error) {
      setMessage(error.response?.data?.message || "Product adding failed");
    }
  };

  // Update product
  const handleUpdate = async (product) => {
    const newName = window.prompt("Enter product name", product.name);
    if (newName === null || !newName.trim()) return;

    const newDescription = window.prompt(
      "Enter description",
      product.description,
    );
    if (newDescription === null || !newDescription.trim()) return;

    const newPrice = window.prompt("Enter price", product.price);
    if (newPrice === null || newPrice.trim() === "") return;

    const newStock = window.prompt("Enter available stock", product.stock);
    if (newStock === null || newStock.trim() === "") return;

    if (
      !Number.isFinite(Number(newPrice)) ||
      Number(newPrice) < 0 ||
      !Number.isInteger(Number(newStock)) ||
      Number(newStock) < 0
    ) {
      setMessage("Enter valid price and stock");
      return;
    }

    try {
      await axios.put(`${API}/products/${product._id}`, {
        name: newName,
        description: newDescription,
        price: Number(newPrice),
        stock: Number(newStock),
      });

      setMessage("Product and stock updated successfully");
      clearCache("products");
      fetchProducts();
    } catch (error) {
      setMessage(error.response?.data?.message || "Update failed");
    }
  };

  const handleImageUpdate = async (product, file) => {
    if (!file) return;

    const formData = new FormData();
    formData.append("image", file);

    try {
      const response = await axios.put(
        `${API}/products/${product._id}`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      setMessage(response.data.message || "Product image updated successfully");

      clearCache("products");
      await fetchProducts();
    } catch (error) {
      setMessage(error.response?.data?.message || "Image upload failed");
    }
  };

  // Delete product
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this product?")) {
      return;
    }

    try {
      await axios.delete(`${API}/products/${id}`);
      setMessage("Product deleted successfully");
      clearCache("products");
      fetchProducts();
    } catch (error) {
      setMessage(error.response?.data?.message || "Delete failed");
    }
  };

  // Logout
  const handleLogout = async () => {
    try {
      await axios.post(`${API}/users/logout`, {}, { withCredentials: true });
    } catch (error) {
      console.log("Logout request failed", error);
    }

    dispatch(logout());
    setProducts([]);
    setPage("login");
    setAuthLoading(false);
    setMessage("");

    toast.dismiss();
    toast.success("Logged out successfully!");
  };
  // Render content while keeping ToastContainer mounted across page changes
  let pageContent;

  if (authLoading) {
    pageContent = <h2>Checking login session...</h2>;
  } else if (!isLoggedIn) {
    pageContent = (
      <div className="auth-container">
        <div className="auth-card">
          {/* <TestRedux /> */}

          <h1>User Product App</h1>
          <div className="tabs">
            <button
              onClick={() => {
                setPage("register");
                setMessage("");
              }}
            >
              Register
            </button>
            <button
              onClick={() => {
                setPage("login");
                setMessage("");
              }}
            >
              Login
            </button>
          </div>
          <form onSubmit={page === "register" ? handleRegister : handleLogin}>
            {page === "register" && (
              <input
                type="text"
                placeholder="Enter Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            )}
            <input
              type="email"
              placeholder="Enter Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              type="password"
              placeholder="Enter Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {page === "login" && (
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                required
              >
                <option value="user">User</option>
                <option value="admin">Admin</option>
              </select>
            )}
            <button type="submit" className="primary-btn">
              {page === "register" ? "Register" : "Login"}
            </button>
          </form>
          <p className="message">{message}</p>
        </div>
      </div>
    );
  } else if (!user) {
    pageContent = <h2>Loading Dashboard...</h2>;
  } else {
    pageContent = (
      <div className="dashboard">
        <header className="navbar">
          <h2>User Product</h2>

          <div className="user-info">
            <span>{user.name || "Welcome"}</span>

            <span className={`role-badge ${user.role}`}>
              {user.role?.toUpperCase()}
            </span>

            <button onClick={handleLogout}>Logout</button>
          </div>
        </header>
        <p className="message">{message}</p>

        {user.role === "admin" ? (
          <AdminDashboard
            products={products}
            API={API}
            productName={productName}
            setProductName={setProductName}
            description={description}
            setDescription={setDescription}
            price={price}
            setPrice={setPrice}
            stock={stock}
            setStock={setStock}
            setImageFile={setImageFile}
            handleAddProduct={handleAddProduct}
            handleUpdate={handleUpdate}
            orders={orders}
            handleUpdateOrderStatus={handleUpdateOrderStatus}
            handleImageUpdate={handleImageUpdate}
            handleDelete={handleDelete}
          />
        ) : (
          <UserDashboard
            products={products}
            API={API}
            token={token}
            user={user}
            onPurchaseSuccess={fetchProducts}
          />
        )}
      </div>
    );
  }

  return (
    <>
      <ToastContainer position="top-right" autoClose={3000} theme="colored" />
      {pageContent}
      {/* <button onClick={fetchProducts}>Test Cache</button> */}
    </>
  );
}
export default App;
