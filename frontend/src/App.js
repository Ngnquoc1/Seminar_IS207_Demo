/**
 * CUSTOMER VIEW - E-COMMERCE WEBSITE
 * User shopping experience without ML visibility
 */

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

const API_URL = 'http://localhost:3001/api';

// Generate unique session ID (can be reset after purchase)
let SESSION_ID = 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);

function App() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [notification, setNotification] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Get unique categories
  const categories = ['All', ...new Set(products.map(p => p.category))];

  // Filter products
  const filteredProducts = products.filter(product => {
    const matchCategory = selectedCategory === 'All' || product.category === selectedCategory;
    const matchSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                       product.brand.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCategory && matchSearch;
  });

  // Load products on mount
  useEffect(() => {
    loadProducts();
    
    // Send "session_start" event
    trackEvent('session_start', null);
    
    // Detect when user closes tab/window
    const handleBeforeUnload = (e) => {
      // CRITICAL: Use sendBeacon for guaranteed delivery
      trackEvent('session_end', null, true);
    };
    
    const handleVisibilityChange = () => {
      if (document.hidden) {
        // User switched to another tab - possible session end
        trackEvent('session_pause', null, true);
      } else {
        trackEvent('session_resume', null);
      }
    };
    
    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const loadProducts = async () => {
    try {
      const response = await axios.get(`${API_URL}/products`);
      setProducts(response.data.products);
    } catch (error) {
      console.error('Failed to load products:', error);
    }
  };

  // Track event silently (customer doesn't see ML)
  const trackEvent = async (eventType, productId, useBeacon = false) => {
    try {
      const payload = {
        sessionId: SESSION_ID,
        eventType,
        productId
      };

      if (useBeacon) {
        // Use sendBeacon for critical events (guaranteed delivery on page unload)
        const blob = new Blob([JSON.stringify(payload)], { type: 'text/plain' });
        navigator.sendBeacon(`${API_URL}/track-beacon`, blob);
      } else {
        // Normal axios for regular events
        await axios.post(`${API_URL}/track`, payload);
      }
      
      // Show notification based on behavior
      if (eventType === 'cart') {
        showNotification('✅ Đã thêm vào giỏ hàng');
      } else if (eventType === 'purchase') {
        showNotification('🎉 Đặt hàng thành công!');
      }
    } catch (error) {
      console.error('Tracking failed:', error);
    }
  };

  const showNotification = (message) => {
    setNotification(message);
    setTimeout(() => setNotification(null), 3000);
  };

  // Event handlers
  const handleView = (productId) => {
    trackEvent('view', productId);
  };

  const handleAddToCart = (product) => {
    const existing = cart.find(item => item.id === product.id);
    if (!existing) {
      setCart([...cart, { ...product, quantity: 1 }]);
      trackEvent('cart', product.id);
    }
  };

  const handleRemoveFromCart = (productId) => {
    setCart(cart.filter(item => item.id !== productId));
    trackEvent('remove_from_cart', productId);
  };

  const handlePurchase = async () => {
    if (cart.length > 0) {
      // End current session with purchase
      await trackEvent('purchase', cart[0].id);
      setCart([]);
      
      // Generate new session ID for next shopping journey
      SESSION_ID = 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
      
      // Start new session
      trackEvent('session_start', null);
      
      console.log('🔄 New session started:', SESSION_ID);
    }
  };

  const getTotalPrice = () => {
    return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  };

  return (
    <div className="App">
      {/* Notification */}
      {notification && (
        <div className="notification">
          {notification}
        </div>
      )}

      {/* Header */}
      <header className="header">
        <div className="header-content">
          <h1>🛒 TechStore</h1>
          <p>Mua sắm công nghệ - Giá tốt nhất thị trường</p>
        </div>
        <div className="header-cart">
          <span className="cart-badge">{cart.length}</span>
          <span>Giỏ hàng</span>
        </div>
      </header>

      <div className="container">
        {/* Sidebar - Cart */}
        <aside className="sidebar-left">
          <section className="cart-section">
            <h2>🛒 Giỏ hàng</h2>
            {cart.length === 0 ? (
              <p className="empty-cart">Chưa có sản phẩm</p>
            ) : (
              <>
                <div className="cart-items">
                  {cart.map(item => (
                    <div key={item.id} className="cart-item">
                      <span className="cart-icon">{item.image}</span>
                      <div className="cart-item-info">
                        <strong>{item.name}</strong>
                        <span className="cart-price">${item.price}</span>
                      </div>
                      <button 
                        className="btn-remove"
                        onClick={() => handleRemoveFromCart(item.id)}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
                <div className="cart-total">
                  <strong>Tổng cộng:</strong>
                  <span className="total-price">${getTotalPrice()}</span>
                </div>
                <button className="btn-purchase" onClick={handlePurchase}>
                  💳 Thanh toán
                </button>
              </>
            )}
          </section>
        </aside>

        {/* Main Content */}
        <div className="main-content">
          {/* Filter Bar */}
          <section className="filter-section">
            <div className="search-box">
              <input 
                type="text"
                placeholder="🔍 Tìm kiếm sản phẩm..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="category-filters">
              {categories.map(category => (
                <button
                  key={category}
                  className={`filter-btn ${selectedCategory === category ? 'active' : ''}`}
                  onClick={() => setSelectedCategory(category)}
                >
                  {category}
                </button>
              ))}
            </div>
          </section>

          {/* Products Grid */}
          <section className="products-section">
            <div className="section-header">
              <h2>Sản phẩm ({filteredProducts.length})</h2>
            </div>
            <div className="products-grid">
              {filteredProducts.map(product => (
                <div 
                  key={product.id} 
                  className="product-card"
                  onClick={() => handleView(product.id)}
                >
                  <div className="product-image">{product.image}</div>
                  <div className="product-info">
                    <h3>{product.name}</h3>
                    <p className="brand">{product.brand}</p>
                    <div className="product-footer">
                      <p className="price">${product.price.toLocaleString()}</p>
                      <button 
                        className="btn-add-cart"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAddToCart(product);
                        }}
                      >
                        + Giỏ
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Footer */}
      <footer className="footer">
        <p>© 2025 TechStore - Website TMĐT giả lập</p>
        <p>Session ID: {SESSION_ID.substring(0, 20)}...</p>
      </footer>
    </div>
  );
}

export default App;
