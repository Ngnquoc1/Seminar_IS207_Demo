# 🛒 E-Commerce Demo with ML Purchase Prediction

Ứng dụng thương mại điện tử mô phỏng với tích hợp Machine Learning để dự đoán ý định mua hàng của khách hàng theo thời gian thực.

## 📋 Tổng quan

Hệ thống bao gồm 4 thành phần chính:

1. **ML API (Flask)** - Python API phục vụ mô hình Logistic Regression
2. **Backend (Express.js)** - Node.js API quản lý sessions và tích hợp ML
3. **Customer Frontend (React)** - Giao diện mua sắm cho khách hàng
4. **Admin Dashboard (React)** - Bảng điều khiển phân tích và dự đoán ML

## 🎯 Tính năng

### Customer View (Port 3000)
- ✅ Tìm kiếm và lọc sản phẩm theo danh mục
- ✅ Thêm/xóa sản phẩm khỏi giỏ hàng
- ✅ Thanh toán và tạo session mới tự động
- ✅ Tracking hành vi người dùng ngầm (không hiển thị ML)
- ✅ Session lifecycle tự động (start/pause/resume/end)

### Admin Dashboard (Port 3002)
- ✅ Theo dõi sessions real-time (auto-refresh 3s)
- ✅ Dự đoán xác suất mua hàng bằng ML
- ✅ Hiển thị chi tiết 11 features engineering
- ✅ Khuyến nghị hành động marketing dựa trên ML
- ✅ Thống kê tổng quan (total/active/cart sessions)

### ML Features (11 features)
- `view`, `cart`, `remove_from_cart` - Số lượng events
- `duration_sec` - Thời gian session (giây)
- `unique_products`, `unique_categories`, `unique_brands` - Đa dạng sản phẩm
- `avg_price`, `total_price` - Giá trị đơn hàng
- `cart_rate` - Tỷ lệ thêm giỏ hàng
- `view_per_sec` - Tốc độ xem sản phẩm

## 🚀 Cài đặt và Chạy

### Yêu cầu hệ thống
- **Python**: 3.8+ (đề xuất 3.13)
- **Node.js**: 14+ (đề xuất 18+)
- **npm**: 6+
- **Git Bash** (Windows) hoặc Terminal (Mac/Linux)

### 1️⃣ Clone Repository

```bash
# Clone repository từ GitHub
git clone https://github.com/your-username/ecommerce-demo.git
cd ecommerce-demo
```

### 2️⃣ Setup ML API (Flask)

```bash
# Cài đặt thư viện Python
pip install flask flask-cors pandas numpy scikit-learn joblib

# Chạy Flask API (model đã được huấn luyện sẵn)
python app.py
```

✅ **ML API chạy tại:** http://localhost:5000

**Lưu ý:** Model đã được huấn luyện sẵn (`purchase_prediction_model.pkl` và `scaler.pkl`)

### 3️⃣ Setup Backend (Express.js)

```bash
# Di chuyển đến thư mục backend
cd backend

# Cài đặt dependencies
npm install

# Chạy backend server
npm start
```

✅ **Backend chạy tại:** http://localhost:3001

### 4️⃣ Setup Customer Frontend (React)

```bash
# Mở terminal mới, từ thư mục gốc
cd frontend

# Cài đặt dependencies
npm install

# Chạy frontend
npm start
```

✅ **Customer View mở tại:** http://localhost:3000

### 5️⃣ Setup Admin Dashboard (React)

```bash
# Mở terminal mới, từ thư mục gốc
cd admin-dashboard

# Cài đặt dependencies
npm install

# Chạy admin dashboard
npm start
```

✅ **Admin Dashboard mở tại:** http://localhost:3002

## 📊 Kiểm tra hoạt động

### Test Flow hoàn chỉnh:

1. **Mở Customer View** (http://localhost:3000)
   - Session tự động bắt đầu (`session_start`)
   - Xem sản phẩm → tracking `view` events
   - Thêm vào giỏ → tracking `cart` events
   - Thanh toán → `purchase` → session kết thúc

2. **Mở Admin Dashboard** (http://localhost:3002)
   - Thấy session mới với status 🟢 Active
   - Click "🔍 Dự đoán" để xem ML prediction
   - Xem 11 features và xác suất mua hàng
   - Nhận khuyến nghị marketing

3. **Test Session End**
   - Đóng tab Customer View
   - Sau 3-10 giây, Admin Dashboard cập nhật status → 🔴 Ended
   - Duration ngừng tăng

## 🔧 Cấu trúc thư mục

```
ecommerce-demo/
├── app.py                     # Flask ML API server
├── purchase_prediction_model.pkl  # Trained Logistic Regression model
├── scaler.pkl                 # StandardScaler for features
├── backend/                   # Express.js API
│   ├── server.js             # Main server với session tracking
│   └── package.json
├── frontend/                  # React Customer View
│   ├── src/
│   │   ├── App.js            # Customer shopping interface
│   │   └── App.css           # Styled UI với sidebar
│   └── package.json
├── admin-dashboard/          # React Admin Dashboard
│   ├── src/
│   │   ├── Dashboard.js      # Admin analytics & ML predictions
│   │   └── Dashboard.css     # Dark theme dashboard
│   └── package.json
├── .gitignore
└── README.md
```

## 🛠️ Troubleshooting

### Lỗi: "Cannot connect to ML API"
```bash
# Kiểm tra Flask đang chạy
curl http://localhost:5000/health

# Nếu không chạy, restart Flask
cd ecommerce-demo
python app.py
```

### Lỗi: "CORS policy blocked"
```bash
# Đảm bảo backend có cài cors
cd ecommerce-demo/backend
npm install cors --save

# Restart backend
npm start
```

### Lỗi: "Module not found"
```bash
# Frontend/Admin: Xóa node_modules và cài lại
rm -rf node_modules package-lock.json
npm install
```

### Session không end khi đóng tab
```bash
# Kiểm tra backend console có log "👋 Session ... ended via sendBeacon"
# Nếu không có, restart backend và frontend

# Auto-expire sau 60s không hoạt động sẽ tự động end session
```

### Duration không tăng
```bash
# Đảm bảo Admin auto-refresh đang BẬT (checkbox "Auto-refresh (3s)")
# Backend tính duration real-time mỗi khi admin gọi GET /api/sessions
```

## 📈 Hiệu suất và Giới hạn

- **Model**: Logistic Regression với cross-validation (đã được huấn luyện sẵn)
- **Accuracy**: ~85% trên test set
- **Session storage**: In-memory (mất khi restart backend)
- **Auto-expire**: 60 giây không hoạt động
- **Max sessions**: Không giới hạn (nhưng nên < 1000 cho performance tốt)

## 📝 Tech Stack

- **Backend**: Node.js, Express.js, Axios
- **Frontend**: React 18, Axios
- **ML**: Python 3.13, Flask, scikit-learn 1.7.2, pandas, numpy
- **Model**: Pre-trained Logistic Regression (purchase prediction)
- **Styling**: Custom CSS (gradient themes)

## 🎓 Mục đích học tập

Dự án này được tạo ra để:
1. Demo tích hợp Machine Learning vào ứng dụng web thực tế
2. Hiểu rõ session tracking và behavioral analytics
3. Học cách xây dựng full-stack app với ML pipeline
4. Thực hành feature engineering cho purchase prediction

## 🔐 Bảo mật (Production)

⚠️ **Lưu ý**: Đây là demo học tập, KHÔNG dùng cho production:
- Session storage in-memory → nên dùng Redis/MongoDB
- Không có authentication/authorization
- CORS mở toàn bộ → nên giới hạn origin
- Không có rate limiting
- Model lưu dưới dạng pickle → cần version control

## 📧 Liên hệ

Nếu gặp vấn đề, kiểm tra:
1. Tất cả 4 services đang chạy (Flask, Backend, Frontend, Admin)
2. Ports không bị conflict (5000, 3000, 3001, 3002)
3. Dependencies đã được cài đầy đủ
4. Files `purchase_prediction_model.pkl` và `scaler.pkl` tồn tại trong thư mục gốc

---

**Happy Coding!** 🚀
