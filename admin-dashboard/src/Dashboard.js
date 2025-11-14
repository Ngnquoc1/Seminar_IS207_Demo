import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './Dashboard.css';

const API_URL = 'http://localhost:3001/api';

function Dashboard() {
  const [sessions, setSessions] = useState([]);
  const [selectedSession, setSelectedSession] = useState(null);
  const [stats, setStats] = useState({
    totalSessions: 0,
    activeSessions: 0,
    avgPurchaseProbability: 0,
    highRiskSessions: 0
  });
  const [autoRefresh, setAutoRefresh] = useState(true);

  useEffect(() => {
    loadSessions();
    
    if (autoRefresh) {
      const interval = setInterval(loadSessions, 3000);
      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  const loadSessions = async () => {
    try {
      const response = await axios.get(`${API_URL}/sessions`);
      if (response.data.success) {
        const sessionData = response.data.sessions;
        setSessions(sessionData);
        calculateStats(sessionData);
      }
    } catch (error) {
      console.error('Failed to load sessions:', error);
    }
  };

  const calculateStats = (sessionData) => {
    const total = sessionData.length;
    const active = sessionData.filter(s => s.status === 'active').length;
    const ended = sessionData.filter(s => s.status === 'ended').length;
    
    setStats({
      totalSessions: total,
      activeSessions: active,
      avgPurchaseProbability: 0,
      highRiskSessions: sessionData.filter(s => s.cartItems > 0 && s.status === 'active').length
    });
  };

  const predictSession = async (session) => {
    try {
      const response = await axios.post('http://localhost:5000/predict', session.features);
      return response.data;
    } catch (error) {
      console.error('Prediction failed:', error);
      return null;
    }
  };

  const viewSessionDetail = async (session) => {
    const prediction = await predictSession(session);
    setSelectedSession({ ...session, prediction });
  };

  const getProbabilityColor = (prob) => {
    if (prob >= 0.7) return '#28a745';
    if (prob >= 0.4) return '#ffc107';
    return '#dc3545';
  };

  const getProbabilityLabel = (prob) => {
    if (prob >= 0.7) return 'Cao';
    if (prob >= 0.4) return 'Trung bình';
    return 'Thấp';
  };

  const getStatusBadge = (status) => {
    const badges = {
      'active': { text: '🟢 Active', color: '#28a745' },
      'paused': { text: '🟡 Paused', color: '#ffc107' },
      'ended': { text: '🔴 Ended', color: '#dc3545' }
    };
    return badges[status] || badges['active'];
  };

  return (
    <div className="dashboard">
      {/* Header */}
      <header className="dashboard-header">
        <div className="header-content">
          <h1>📊 Admin Dashboard</h1>
          <p>ML Purchase Prediction Analytics</p>
        </div>
        <div className="header-actions">
          <label className="auto-refresh">
            <input 
              type="checkbox" 
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
            />
            Auto-refresh (3s)
          </label>
          <button className="btn-refresh" onClick={loadSessions}>
            🔄 Refresh
          </button>
        </div>
      </header>

      {/* Stats Cards */}
      <section className="stats-section">
        <div className="stat-card">
          <div className="stat-icon">👥</div>
          <div className="stat-content">
            <h3>{stats.totalSessions}</h3>
            <p>Tổng Sessions</p>
          </div>
        </div>
        
        <div className="stat-card active">
          <div className="stat-icon">🟢</div>
          <div className="stat-content">
            <h3>{stats.activeSessions}</h3>
            <p>Sessions Hoạt động</p>
          </div>
        </div>
        
        <div className="stat-card warning">
          <div className="stat-icon">🛒</div>
          <div className="stat-content">
            <h3>{stats.highRiskSessions}</h3>
            <p>Sessions có Giỏ hàng</p>
          </div>
        </div>
        
        <div className="stat-card success">
          <div className="stat-icon">🎯</div>
          <div className="stat-content">
            <h3>{stats.avgPurchaseProbability}%</h3>
            <p>Xác suất TB</p>
          </div>
        </div>
      </section>

      <div className="dashboard-content">
        {/* Sessions List */}
        <section className="sessions-list">
          <h2>📋 Active Sessions</h2>
          {sessions.length === 0 ? (
            <p className="no-data">Chưa có session nào</p>
          ) : (
            <div className="sessions-table">
              <table>
                <thead>
                  <tr>
                    <th>Session ID</th>
                    <th>Status</th>
                    <th>Events</th>
                    <th>Views</th>
                    <th>Cart</th>
                    <th>Duration</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((session, idx) => {
                    const statusBadge = getStatusBadge(session.status);
                    const duration = session.duration || session.features?.duration_sec || 0;
                    return (
                      <tr key={idx}>
                        <td className="session-id">{session.id.substring(0, 15)}...</td>
                        <td>
                          <span 
                            className="badge status-badge"
                            style={{ backgroundColor: statusBadge.color }}
                          >
                            {statusBadge.text}
                          </span>
                        </td>
                        <td><span className="badge">{session.eventCount}</span></td>
                        <td>{session.features.view}</td>
                        <td>{session.features.cart}</td>
                        <td>{duration}s</td>
                        <td>
                          <button 
                            className="btn-predict"
                            onClick={() => viewSessionDetail(session)}
                          >
                            🔍 Dự đoán
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Session Detail & Prediction */}
        {selectedSession && (
          <section className="session-detail">
            <div className="detail-header">
              <h2>🎯 Chi tiết Session & Dự đoán</h2>
              <button 
                className="btn-close"
                onClick={() => setSelectedSession(null)}
              >
                ✕
              </button>
            </div>

            <div className="detail-content">
              {/* Session Info */}
              <div className="info-section">
                <h3>📊 Thông tin Session</h3>
                <div className="info-grid">
                  <div className="info-item">
                    <span>Session ID:</span>
                    <strong>{selectedSession.id.substring(0, 30)}...</strong>
                  </div>
                  <div className="info-item">
                    <span>Status:</span>
                    <strong style={{ color: getStatusBadge(selectedSession.status).color }}>
                      {getStatusBadge(selectedSession.status).text}
                    </strong>
                  </div>
                  <div className="info-item">
                    <span>Tổng Events:</span>
                    <strong>{selectedSession.eventCount}</strong>
                  </div>
                  <div className="info-item">
                    <span>Số lượt xem:</span>
                    <strong>{selectedSession.features.view}</strong>
                  </div>
                  <div className="info-item">
                    <span>Thêm giỏ hàng:</span>
                    <strong>{selectedSession.features.cart}</strong>
                  </div>
                  <div className="info-item">
                    <span>Xóa khỏi giỏ:</span>
                    <strong>{selectedSession.features.remove_from_cart}</strong>
                  </div>
                  <div className="info-item">
                    <span>Sản phẩm khác nhau:</span>
                    <strong>{selectedSession.features.unique_products}</strong>
                  </div>
                  <div className="info-item">
                    <span>Danh mục khác nhau:</span>
                    <strong>{selectedSession.features.unique_categories}</strong>
                  </div>
                  <div className="info-item">
                    <span>Thương hiệu:</span>
                    <strong>{selectedSession.features.unique_brands}</strong>
                  </div>
                  <div className="info-item">
                    <span>Giá TB:</span>
                    <strong>${selectedSession.features.avg_price.toFixed(0)}</strong>
                  </div>
                  <div className="info-item">
                    <span>Tổng giá trị:</span>
                    <strong>${selectedSession.features.total_price.toFixed(0)}</strong>
                  </div>
                  <div className="info-item">
                    <span>Thời gian:</span>
                    <strong>{selectedSession.features.duration_sec}s</strong>
                  </div>
                </div>
              </div>

              {/* ML Prediction */}
              {selectedSession.prediction && (
                <div className="prediction-section">
                  <h3>🤖 Kết quả Dự đoán ML</h3>
                  
                  {selectedSession.prediction.success ? (
                    <>
                      <div className="prediction-result-large">
                        <div 
                          className="probability-circle"
                          style={{ 
                            borderColor: getProbabilityColor(selectedSession.prediction.probability.purchase)
                          }}
                        >
                          <span className="percentage">
                            {(selectedSession.prediction.probability.purchase * 100).toFixed(1)}%
                          </span>
                          <span className="label">Khả năng mua</span>
                        </div>
                      </div>

                      <div className="prediction-details">
                        <div className="prediction-item">
                          <span>Dự đoán:</span>
                          <strong style={{ 
                            color: selectedSession.prediction.prediction === 1 ? '#28a745' : '#dc3545' 
                          }}>
                            {selectedSession.prediction.prediction === 1 ? '✅ Sẽ mua' : '❌ Không mua'}
                          </strong>
                        </div>
                        <div className="prediction-item">
                          <span>Mức độ:</span>
                          <strong style={{ 
                            color: getProbabilityColor(selectedSession.prediction.probability.purchase)
                          }}>
                            {getProbabilityLabel(selectedSession.prediction.probability.purchase)}
                          </strong>
                        </div>
                        <div className="prediction-item">
                          <span>Độ tin cậy:</span>
                          <strong>{(selectedSession.prediction.confidence * 100).toFixed(1)}%</strong>
                        </div>
                        <div className="prediction-item full-width">
                          <span>Khuyến nghị:</span>
                          <strong>{selectedSession.prediction.recommendation}</strong>
                        </div>
                      </div>

                      {/* Action Recommendations */}
                      <div className="recommendations">
                        <h4>💡 Khuyến nghị hành động</h4>
                        {selectedSession.prediction.probability.purchase >= 0.7 ? (
                          <ul>
                            <li>✅ Khách hàng có ý định mua rất cao</li>
                            <li>📧 Gửi email xác nhận đơn hàng</li>
                            <li>🎁 Đề xuất sản phẩm liên quan</li>
                          </ul>
                        ) : selectedSession.prediction.probability.purchase >= 0.4 ? (
                          <ul>
                            <li>⚠️ Khách hàng đang cân nhắc</li>
                            <li>💰 Hiển thị mã giảm giá</li>
                            <li>🚚 Nhấn mạnh miễn phí vận chuyển</li>
                            <li>⏰ Tạo cảm giác khan hiếm (giới hạn thời gian)</li>
                          </ul>
                        ) : (
                          <ul>
                            <li>👀 Khách hàng chỉ đang xem</li>
                            <li>🔔 Gửi thông báo giảm giá sau này</li>
                            <li>📱 Retargeting qua Facebook/Google Ads</li>
                          </ul>
                        )}
                      </div>
                    </>
                  ) : (
                    <p className="error-message">❌ Không thể dự đoán: {selectedSession.prediction.error}</p>
                  )}
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export default Dashboard;
