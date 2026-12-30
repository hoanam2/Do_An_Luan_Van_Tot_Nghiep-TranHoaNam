import { useCallback, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import useClickOutside from '../hooks/useClickOutside';

/**
 * Custom dropdown bo tròn thay thế <select> native.
 * - Mặc định: dạng 1 dòng gọn dùng cho bộ lọc bảng / trang quản trị (`.rs-*`).
 * - Khi truyền `label`: dạng 2 dòng (nhãn nhỏ trên + giá trị đậm dưới) dùng cho thanh tìm kiếm (`.btd-*`).
 */
export default function RoundedSelect({
  label,
  value,
  options = [],
  onChange,
  compact = false,
  disabled = false,
  maxWidth,
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const close = useCallback(() => setOpen(false), []);

  useClickOutside(wrapRef, close, open);

  const current = options.find((o) => String(o.value) === String(value)) || options[0];
  const isStacked = Boolean(label);

  if (isStacked) {
    return (
      <div className="btd-wrap" ref={wrapRef}>
        <button
          type="button"
          className={`btd-trigger ${open ? 'open' : ''}`}
          disabled={disabled}
          onClick={() => !disabled && setOpen((v) => !v)}
        >
          <div className="btd-trigger-text">
            <span className="btd-label">{label}</span>
            <strong className="btd-value">{current?.label || 'Chọn...'}</strong>
          </div>
          {!disabled && (
            <ChevronDown size={16} className={`btd-chevron ${open ? 'rotated' : ''}`} />
          )}
        </button>

        {open && !disabled && (
          <div className="btd-menu" role="listbox">
            {options.map((opt) => {
              const active = String(opt.value) === String(value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={active}
                  className={`btd-option ${active ? 'active' : ''}`}
                  onClick={() => {
                    onChange?.(opt.value);
                    setOpen(false);
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`rs-wrap ${compact ? 'rs-compact' : ''}`}
      style={maxWidth ? { width: maxWidth, maxWidth: '100%', flex: '0 0 auto' } : undefined}
      ref={wrapRef}
    >
      <button
        type="button"
        className={`rs-trigger ${open ? 'open' : ''}`}
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
      >
        <span className="rs-value">{current?.label || 'Chọn...'}</span>
        {!disabled && (
          <ChevronDown size={14} className={`rs-chevron ${open ? 'rotated' : ''}`} />
        )}
      </button>

      {open && !disabled && (
        <div className="rs-menu" role="listbox">
          {options.map((opt) => {
            const active = String(opt.value) === String(value);
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={active}
                className={`rs-option ${active ? 'active' : ''}`}
                onClick={() => {
                  onChange?.(opt.value);
                  setOpen(false);
                }}
              >
                <span>{opt.label}</span>
                {active && <Check size={14} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
