import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

/**
 * Dropdown chọn Loại đặt phòng bo tròn tùy chỉnh chuẩn Go2Joy (Ảnh 4)
 * thay cho thẻ <select> mặc định của trình duyệt.
 */
export default function BookingTypeDropdown({
  label = 'Loại đặt phòng',
  value,
  options = [],
  onChange,
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  const selected = options.find((o) => o.value === value) || options[0];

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
          <strong className="btd-value">{selected?.label || 'Qua đêm'}</strong>
        </div>
        {!disabled && (
          <ChevronDown
            size={16}
            className={`btd-chevron ${open ? 'rotated' : ''}`}
          />
        )}
      </button>

      {open && !disabled && (
        <div className="btd-menu" role="listbox">
          {options.map((opt) => {
            const active = opt.value === value;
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
