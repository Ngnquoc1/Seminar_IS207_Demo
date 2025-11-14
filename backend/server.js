
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const axios = require('axios');

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// In-memory storage for sessions
const sessions = {};

// Auto-expire inactive sessions after 5 minutes
setInterval(() => {
  const now = Date.now();
  Object.values(sessions).forEach(session => {
    if (session.status === 'active' || session.status === 'paused') {
      const lastEventTime = session.events.length > 0 
        ? session.events[session.events.length - 1].timestamp 
        : session.startTime;
      
      const inactiveTime = now - lastEventTime;
      
      // If no activity for 60 seconds, mark as ended
      if (inactiveTime > 60000) {
        session.status = 'ended';
        session.endTime = lastEventTime;
        console.log(`⏰ Session ${session.id.substring(0, 15)}... auto-expired after 60s inactivity`);
      }
    }
  });
}, 10000);

// Sample products database
const products = [
  // Smartphones
  { id: 1, name: "iPhone 15 Pro Max", price: 1199, category: "Smartphones", brand: "Apple", image: "📱" },
  { id: 2, name: "Samsung Galaxy S24 Ultra", price: 1299, category: "Smartphones", brand: "Samsung", image: "📱" },
  { id: 3, name: "Google Pixel 8 Pro", price: 999, category: "Smartphones", brand: "Google", image: "📱" },
  { id: 4, name: "OnePlus 12", price: 799, category: "Smartphones", brand: "OnePlus", image: "📱" },
  
  // Laptops
  { id: 5, name: "MacBook Pro 16\"", price: 2499, category: "Laptops", brand: "Apple", image: "💻" },
  { id: 6, name: "Dell XPS 15", price: 1799, category: "Laptops", brand: "Dell", image: "💻" },
  { id: 7, name: "HP Spectre x360", price: 1599, category: "Laptops", brand: "HP", image: "💻" },
  { id: 8, name: "Lenovo ThinkPad X1", price: 1899, category: "Laptops", brand: "Lenovo", image: "💻" },
  { id: 9, name: "ASUS ROG Zephyrus", price: 2299, category: "Laptops", brand: "ASUS", image: "💻" },
  
  // Audio
  { id: 10, name: "AirPods Pro 2", price: 249, category: "Audio", brand: "Apple", image: "🎧" },
  { id: 11, name: "Sony WH-1000XM5", price: 399, category: "Audio", brand: "Sony", image: "🎧" },
  { id: 12, name: "Bose QuietComfort", price: 349, category: "Audio", brand: "Bose", image: "🎧" },
  { id: 13, name: "JBL Flip 6", price: 129, category: "Audio", brand: "JBL", image: "🔊" },
  
  // Tablets
  { id: 14, name: "iPad Pro 12.9\"", price: 1099, category: "Tablets", brand: "Apple", image: "📲" },
  { id: 15, name: "iPad Air", price: 599, category: "Tablets", brand: "Apple", image: "📲" },
  { id: 16, name: "Samsung Galaxy Tab S9", price: 799, category: "Tablets", brand: "Samsung", image: "📲" },
  
  // Wearables
  { id: 17, name: "Apple Watch Ultra 2", price: 799, category: "Wearables", brand: "Apple", image: "⌚" },
  { id: 18, name: "Samsung Galaxy Watch 6", price: 399, category: "Wearables", brand: "Samsung", image: "⌚" },
  { id: 19, name: "Fitbit Charge 6", price: 159, category: "Wearables", brand: "Fitbit", image: "⌚" },
  
  // Cameras
  { id: 20, name: "Canon EOS R6", price: 2499, category: "Cameras", brand: "Canon", image: "📷" },
  { id: 21, name: "Sony A7 IV", price: 2499, category: "Cameras", brand: "Sony", image: "📷" },
  { id: 22, name: "Nikon Z6 III", price: 2299, category: "Cameras", brand: "Nikon", image: "📷" },
  
  // Gaming
  { id: 23, name: "Nintendo Switch OLED", price: 349, category: "Gaming", brand: "Nintendo", image: "🎮" },
  { id: 24, name: "PlayStation 5", price: 499, category: "Gaming", brand: "Sony", image: "🎮" },
  { id: 25, name: "Xbox Series X", price: 499, category: "Gaming", brand: "Microsoft", image: "🎮" },
  { id: 26, name: "Steam Deck", price: 399, category: "Gaming", brand: "Valve", image: "🎮" },
  
  // Accessories
  { id: 27, name: "Magic Mouse", price: 79, category: "Accessories", brand: "Apple", image: "🖱️" },
  { id: 28, name: "Logitech MX Master 3", price: 99, category: "Accessories", brand: "Logitech", image: "🖱️" },
  { id: 29, name: "Mechanical Keyboard", price: 149, category: "Accessories", brand: "Keychron", image: "⌨️" },
  { id: 30, name: "USB-C Hub", price: 49, category: "Accessories", brand: "Anker", image: "🔌" }
];

// Helper: Get or create session
function getSession(sessionId) {
  if (!sessions[sessionId]) {
    sessions[sessionId] = {
      id: sessionId,
      events: [],
      cart: [],
      startTime: Date.now(),
      endTime: null,
      status: 'active', 
      viewed: new Set(),
      categories: new Set(),
      brands: new Set()
    };
  }
  return sessions[sessionId];
}

// Helper: Calculate session features
function calculateFeatures(session) {
  const events = session.events;
  const viewCount = events.filter(e => e.type === 'view').length;
  const cartCount = events.filter(e => e.type === 'cart').length;
  const removeCount = events.filter(e => e.type === 'remove_from_cart').length;
  
  const prices = events.map(e => e.price).filter(p => p > 0);
  const avgPrice = prices.length > 0 ? prices.reduce((a, b) => a + b, 0) / prices.length : 0;
  const totalPrice = prices.reduce((a, b) => a + b, 0);
  
  const durationSec = Math.floor((Date.now() - session.startTime) / 1000);
  
  return {
    view: viewCount,
    cart: cartCount,
    remove_from_cart: removeCount,
    duration_sec: Math.max(durationSec, 1),
    unique_products: session.viewed.size,
    unique_categories: session.categories.size,
    unique_brands: session.brands.size,
    avg_price: avgPrice,
    total_price: totalPrice
  };
}

// ========== API ROUTES ==========

// Get all products
app.get('/api/products', (req, res) => {
  res.json({ success: true, products });
});

// Track event from sendBeacon (text/plain)
app.post('/api/track-beacon', express.text({ type: '*/*' }), async (req, res) => {
  try {
    const data = JSON.parse(req.body);
    const { sessionId, eventType, productId } = data;
    
    if (!sessionId || !eventType) {
      return res.status(400).send('Missing fields');
    }
    
    const session = getSession(sessionId);
    const product = products.find(p => p.id === productId);
    
    const event = {
      type: eventType,
      productId: productId,
      price: product ? product.price : 0,
      timestamp: Date.now()
    };
    session.events.push(event);
    
    if (eventType === 'session_end') {
      session.status = 'ended';
      session.endTime = Date.now();
      console.log(`👋 Session ${sessionId.substring(0, 15)}... ended via sendBeacon`);
    } else if (eventType === 'session_pause') {
      session.status = 'paused';
    } else if (eventType === 'purchase') {
      session.status = 'ended';
      session.endTime = Date.now();
    }
    
    res.status(204).send(); // sendBeacon doesn't care about response
  } catch (error) {
    console.error('Beacon track error:', error);
    res.status(500).send('Error');
  }
});

// Track event
app.post('/api/track', async (req, res) => {
  try {
    const { sessionId, eventType, productId } = req.body;
    
    if (!sessionId || !eventType) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }
    
    const session = getSession(sessionId);
    const product = products.find(p => p.id === productId);
    
    // Record event
    const event = {
      type: eventType,
      productId: productId,
      price: product ? product.price : 0,
      timestamp: Date.now()
    };
    session.events.push(event);
    
    // Update session metadata
    if (product) {
      session.viewed.add(productId);
      session.categories.add(product.category);
      session.brands.add(product.brand);
    }
    
    // Update cart
    if (eventType === 'cart' && product) {
      const existing = session.cart.find(item => item.id === productId);
      if (!existing) {
        session.cart.push({ ...product, quantity: 1 });
      }
    } else if (eventType === 'remove_from_cart') {
      session.cart = session.cart.filter(item => item.id !== productId);
    } else if (eventType === 'purchase') {
      session.cart = [];
      session.status = 'ended';
      session.endTime = Date.now();
    } else if (eventType === 'session_start') {
      session.status = 'active';
    } else if (eventType === 'session_end') {
      session.status = 'ended';
      session.endTime = Date.now();
    } else if (eventType === 'session_pause') {
      session.status = 'paused';
    } else if (eventType === 'session_resume') {
      session.status = 'active';
    }
    
    // Get prediction if enough data AND user hasn't purchased yet
    let prediction = null;
    const hasPurchased = session.events.some(e => e.type === 'purchase');
    
    if (session.events.length >= 3 && !hasPurchased) {
      const features = calculateFeatures(session);
      
      try {
        // Call Python ML API
        const mlResponse = await axios.post('http://localhost:5000/predict', features);
        prediction = mlResponse.data;
      } catch (error) {
        console.error('ML prediction failed:', error.message);
        prediction = { 
          success: false, 
          error: 'ML service unavailable',
          probability: { purchase: 0 }
        };
      }
    } else if (hasPurchased) {
      // User đã mua hàng → không cần dự đoán nữa
      prediction = {
        success: true,
        prediction: 1,
        probability: { no_purchase: 0, purchase: 1 },
        confidence: 1.0,
        recommendation: 'Purchased - Session completed',
        message: '✅ Khách hàng đã mua hàng!'
      };
    }
    
    res.json({
      success: true,
      session: {
        id: sessionId,
        eventCount: session.events.length,
        cartItems: session.cart.length,
        features: calculateFeatures(session)
      },
      prediction: prediction
    });
    
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get session info
app.get('/api/session/:sessionId', (req, res) => {
  const session = getSession(req.params.sessionId);
  const features = calculateFeatures(session);
  
  res.json({
    success: true,
    session: {
      id: session.id,
      events: session.events,
      cart: session.cart,
      features: features,
      startTime: session.startTime,
      duration: Math.floor((Date.now() - session.startTime) / 1000)
    }
  });
});

// Get all sessions (admin)
app.get('/api/sessions', (req, res) => {
  const sessionList = Object.values(sessions).map(s => ({
    id: s.id,
    eventCount: s.events.length,
    cartItems: s.cart.length,
    status: s.status,
    startTime: s.startTime,
    endTime: s.endTime,
    duration: s.endTime ? Math.floor((s.endTime - s.startTime) / 1000) : Math.floor((Date.now() - s.startTime) / 1000),
    features: calculateFeatures(s)
  }));
  
  res.json({ success: true, count: sessionList.length, sessions: sessionList });
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: Date.now(),
    activeSessions: Object.keys(sessions).length
  });
});

// Start server
app.listen(PORT, () => {
  console.log(' E-Commerce Backend Started');
  console.log(`API: http://localhost:${PORT}`);
  console.log(`Sessions: http://localhost:${PORT}/api/sessions`);
});
