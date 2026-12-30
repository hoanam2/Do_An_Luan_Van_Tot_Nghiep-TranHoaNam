import { AlertTriangle, HelpCircle, X } from 'lucide-react';

/**
 * Component giao diện thuần (UI Layer) cho hộp thoại xác nhận căn giữa, bo tròn.
 */
export default function ConfirmDialog({ dialog, onConfirm, onCancel }) {
  if (!dialog) return null;

  return (
    <div
      onClick={onCancel}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.5)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        zIndex: 9999,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 420,
          background: '#ffffff',
          borderRadius: 22,
          padding: '26px 24px 22px',
          boxShadow: '0 24px 48px rgba(15, 23, 42, 0.22)',
          border: '1px solid #e2e8f0',
          textAlign: 'center',
          position: 'relative',
        }}
      >
        <button
          type="button"
          onClick={onCancel}
          aria-label="Đóng"
          style={{
            position: 'absolute',
            top: 14,
            right: 14,
            width: 30,
            height: 30,
            borderRadius: '50%',
            border: 'none',
            background: '#f1f5f9',
            color: '#64748b',
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
          }}
        >
          <X size={16} />
        </button>

        <div
          style={{
            width: 54,
            height: 54,
            borderRadius: '50%',
            margin: '0 auto 14px',
            display: 'grid',
            placeItems: 'center',
            background: dialog.danger ? '#fef2f2' : '#eff6ff',
            color: dialog.danger ? '#dc2626' : '#2563eb',
          }}
        >
          {dialog.danger ? <AlertTriangle size={26} /> : <HelpCircle size={26} />}
        </div>

        <h3
          style={{
            fontSize: 18,
            fontWeight: 800,
            color: '#0f172a',
            marginBottom: 8,
          }}
        >
          {dialog.title}
        </h3>

        <p
          style={{
            fontSize: 14,
            color: '#475569',
            lineHeight: 1.55,
            marginBottom: 22,
          }}
        >
          {dialog.message}
        </p>

        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          <button
            type="button"
            className="btn btn-outline"
            style={{ minWidth: 120, borderRadius: 999 }}
            onClick={onCancel}
          >
            {dialog.cancelText}
          </button>
          <button
            type="button"
            className={`btn ${dialog.danger ? 'btn-danger' : 'btn-primary'}`}
            style={{
              minWidth: 130,
              borderRadius: 999,
              ...(dialog.danger
                ? { background: '#dc2626', color: '#ffffff', borderColor: '#dc2626' }
                : {}),
            }}
            onClick={onConfirm}
          >
            {dialog.confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
