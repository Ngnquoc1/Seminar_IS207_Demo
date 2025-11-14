"""
API DỰ ĐOÁN Ý ĐỊNH MUA HÀNG
Flask REST API
"""

import joblib
import numpy as np
import pandas as pd
from flask import Flask, request, jsonify, render_template
from flask_cors import CORS

app = Flask(__name__)
CORS(app)  # Cho phép CORS

# Load mô hình đã train
model = joblib.load('purchase_prediction_model.pkl')
scaler = joblib.load('scaler.pkl')

@app.route('/')
def home():
    """Trang chủ - render HTML UI"""
    return render_template('index.html')

@app.route('/api')
def api_info():
    """API documentation"""
    return """
    <h1>🛒 Purchase Prediction API</h1>
    <p>POST /predict - Dự đoán ý định mua hàng</p>
    <p>POST /predict_batch - Dự đoán nhiều sessions</p>
    <p><a href="/">Go to Web Interface</a></p>
    """

@app.route('/predict', methods=['POST'])
def predict():
    """
    Dự đoán 1 session
    Input JSON: {
        "view": 5,
        "cart": 2,
        "remove_from_cart": 0,
        "duration_sec": 120,
        "unique_products": 3,
        "unique_categories": 2,
        "unique_brands": 2,
        "avg_price": 150.5,
        "total_price": 751.5
    }
    """
    try:
        data = request.get_json()
        
        # Tạo DataFrame với thứ tự feature đúng
        features = pd.DataFrame([{
            'view': data['view'],
            'cart': data['cart'],
            'remove_from_cart': data.get('remove_from_cart', 0),
            'duration_sec': data['duration_sec'],
            'unique_products': data['unique_products'],
            'unique_categories': data['unique_categories'],
            'unique_brands': data.get('unique_brands', 0),
            'avg_price': data['avg_price'],
            'total_price': data['total_price'],
            'cart_rate': data['cart'] / (data['view'] + 1),
            'view_per_sec': data['view'] / (data['duration_sec'] + 1)
        }])
        
        # Scale và predict
        features_scaled = scaler.transform(features)
        prediction = model.predict(features_scaled)[0]
        probability = model.predict_proba(features_scaled)[0]
        
        return jsonify({
            'success': True,
            'prediction': int(prediction),
            'probability': {
                'no_purchase': float(probability[0]),
                'purchase': float(probability[1])
            },
            'confidence': float(max(probability)),
            'recommendation': 'Likely to purchase' if prediction == 1 else 'Unlikely to purchase'
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 400

@app.route('/predict_batch', methods=['POST'])
def predict_batch():
    """Dự đoán nhiều sessions cùng lúc"""
    try:
        data = request.get_json()
        sessions = data['sessions']
        
        # Tạo DataFrame
        df = pd.DataFrame(sessions)
        df['cart_rate'] = df['cart'] / (df['view'] + 1)
        df['view_per_sec'] = df['view'] / (df['duration_sec'] + 1)
        
        # Predict
        features_scaled = scaler.transform(df)
        predictions = model.predict(features_scaled)
        probabilities = model.predict_proba(features_scaled)
        
        results = []
        for i, (pred, prob) in enumerate(zip(predictions, probabilities)):
            results.append({
                'session_id': i,
                'prediction': int(pred),
                'purchase_probability': float(prob[1])
            })
        
        return jsonify({
            'success': True,
            'count': len(results),
            'results': results
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 400

if __name__ == '__main__':
    print("🚀 Starting Purchase Prediction API...")
    print("📍 Web UI: http://localhost:5000")
    print("📍 API Docs: http://localhost:5000/api")
    app.run(debug=True, host='0.0.0.0', port=5000)