import { createContext, useCallback, useContext, useState } from 'react';
import ConfirmDialog from '../components/ConfirmDialog';

const ConfirmContext = createContext(null);

/**
 * Lớp quản lý trạng thái (State / Logic Layer) cho hộp thoại xác nhận toàn ứng dụng.
 * Giao diện hộp thoại được tách riêng tại components/ConfirmDialog.jsx.
 */
export function ConfirmProvider({ children }) {
  const [dialog, setDialog] = useState(null);

  const confirm = useCallback((options) => {
    const config = typeof options === 'string' ? { message: options } : options || {};

    return new Promise((resolve) => {
      setDialog({
        title: config.title || 'Xác nhận thao tác',
        message: config.message || 'Bạn có chắc chắn muốn thực hiện thao tác này không?',
        confirmText: config.confirmText || 'Có, chắc chắn',
        cancelText: config.cancelText || 'Không, quay lại',
        danger: Boolean(config.danger),
        resolve,
      });
    });
  }, []);

  const handleClose = (result) => {
    if (!dialog) return;
    const { resolve } = dialog;
    setDialog(null);
    resolve(result);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <ConfirmDialog
        dialog={dialog}
        onConfirm={() => handleClose(true)}
        onCancel={() => handleClose(false)}
      />
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    return (msg) =>
      Promise.resolve(window.confirm(typeof msg === 'string' ? msg : msg?.message || ''));
  }
  return ctx;
}
