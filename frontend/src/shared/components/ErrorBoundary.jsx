import { Component } from 'react';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';

/**
 * Bắt lỗi runtime trong cây component React để tránh màn hình trắng,
 * hiển thị giao diện khôi phục thân thiện cho người dùng.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    if (import.meta.env.DEV) {
      console.error('[ErrorBoundary]', error, info?.componentStack);
    }
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    this.setState({ hasError: false });
    window.location.href = '/';
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        style={{
          minHeight: '100vh',
          background: '#f8fafc',
          display: 'grid',
          placeItems: 'center',
          padding: 24,
        }}
      >
        <div
          className="card"
          style={{
            maxWidth: 480,
            width: '100%',
            textAlign: 'center',
            padding: '36px 28px',
            borderRadius: 20,
            boxShadow: '0 12px 32px rgba(15, 23, 42, 0.08)',
          }}
        >
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              background: '#fef2f2',
              color: '#dc2626',
              display: 'grid',
              placeItems: 'center',
              margin: '0 auto 16px',
            }}
          >
            <AlertTriangle size={28} />
          </div>

          <h1 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', marginBottom: 8 }}>
            Đã xảy ra sự cố hiển thị
          </h1>
          <p style={{ fontSize: 14, color: '#64748b', lineHeight: 1.6, marginBottom: 24 }}>
            Trang vừa gặp lỗi ngoài ý muốn. Bạn có thể tải lại trang hoặc quay về trang chủ
            StayWithUs để tiếp tục sử dụng.
          </p>

          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={this.handleReload}
              style={{ borderRadius: 12 }}
            >
              <RefreshCw size={15} /> Tải lại trang
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={this.handleGoHome}
              style={{ borderRadius: 12 }}
            >
              <Home size={15} /> Về trang chủ
            </button>
          </div>
        </div>
      </div>
    );
  }
}
