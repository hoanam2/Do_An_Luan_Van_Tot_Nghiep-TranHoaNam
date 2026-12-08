import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

/**
 * Custom dropdown bo tròn thay thế <select> native (tránh khung xổ xuống vuông góc của trình duyệt).
 */
export default function RoundedSelect({
  value,
  options = [],
  onChange,
  compact = false,
  maxWidth,
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const current = options.find((o) => String(o.value) === String(value)) || options[0];

  return (
    <div
      className={`rs-wrap ${compact ? 'rs-compact' : ''}`}
      style={maxWidth ? { maxWidth, width: '100%' } : undefined}
      ref={wrapRef}
    >
      <button
        type="button"
        className={`rs-trigger ${open ? 'open' : ''}`}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="rs-value">{current?.label || 'Chọn...'}</span>
        <ChevronDown size={14} className={`rs-chevron ${open ? 'rotated' : ''}`} />
      </button>

      {open && (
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
