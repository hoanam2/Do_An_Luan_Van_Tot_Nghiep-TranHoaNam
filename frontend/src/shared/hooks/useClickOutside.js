import { useEffect } from 'react';

/**
 * Gọi callback `onOutside` khi người dùng bấm chuột bên ngoài phần tử `ref`.
 * Dùng chung cho dropdown, combobox và popover (DRY).
 */
export default function useClickOutside(ref, onOutside, enabled = true) {
  useEffect(() => {
    if (!enabled) return undefined;
    const handleMouseDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        onOutside();
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, [ref, onOutside, enabled]);
}
