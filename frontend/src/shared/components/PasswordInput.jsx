import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

/**
 * Ô nhập mật khẩu dùng chung, luôn có nút con mắt để Hiện / Ẩn mật khẩu.
 * Nhận mọi props của thẻ <input> (value, onChange, placeholder, autoComplete, className...).
 */
export default function PasswordInput({ className = 'input', style, ...props }) {
  const [visible, setVisible] = useState(false);

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <input
        {...props}
        type={visible ? 'text' : 'password'}
        className={className}
        style={{ ...style, width: '100%', paddingRight: 44 }}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
        title={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
        style={{
          position: 'absolute',
          right: 6,
          top: '50%',
          transform: 'translateY(-50%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 6,
          border: 'none',
          background: 'transparent',
          color: visible ? '#0f766e' : '#64748b',
          cursor: 'pointer',
        }}
      >
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

