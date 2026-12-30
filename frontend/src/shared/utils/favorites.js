const favKey = (userId) => `staywithus_favorites_${userId || 'guest'}`;
const extraProfileKey = (userId) => `staywithus_profile_extra_${userId || 'guest'}`;
const invoicePrefsKey = (userId) => `staywithus_invoice_prefs_${userId || 'guest'}`;

export const getFavoriteHotels = (userId) => {
  try {
    const raw = JSON.parse(localStorage.getItem(favKey(userId)) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
};

export const isFavoriteHotel = (userId, hotelId) =>
  getFavoriteHotels(userId).some((h) => Number(h.id_khachsan) === Number(hotelId));

export const toggleFavoriteHotel = (userId, hotel) => {
  if (!hotel?.id_khachsan) return getFavoriteHotels(userId);
  const list = getFavoriteHotels(userId);
  const exists = list.some((h) => Number(h.id_khachsan) === Number(hotel.id_khachsan));
  const next = exists
    ? list.filter((h) => Number(h.id_khachsan) !== Number(hotel.id_khachsan))
    : [
        {
          id_khachsan: Number(hotel.id_khachsan),
          ten_khachsan: hotel.ten_khachsan,
          quan_huyen: hotel.quan_huyen || '',
          tinh_thanh: hotel.tinh_thanh || 'TP. Hồ Chí Minh',
          loai_hinh: hotel.loai_hinh || 'KHACH_SAN',
          diem_danh_gia: Number(hotel.diem_danh_gia || 4.8),
          so_luot_danh_gia: Number(hotel.so_luot_danh_gia || 0),
        },
        ...list,
      ];
  try {
    localStorage.setItem(favKey(userId), JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
};

export const removeFavoriteHotel = (userId, hotelId) => {
  const next = getFavoriteHotels(userId).filter(
    (h) => Number(h.id_khachsan) !== Number(hotelId)
  );
  try {
    localStorage.setItem(favKey(userId), JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
};

export const getProfileExtras = (userId) => {
  try {
    return (
      JSON.parse(localStorage.getItem(extraProfileKey(userId)) || 'null') || {
        sdt: '',
        ngay_sinh: '',
        gioi_tinh: '',
        dia_chi: '',
      }
    );
  } catch {
    return { sdt: '', ngay_sinh: '', gioi_tinh: '', dia_chi: '' };
  }
};

export const saveProfileExtras = (userId, data) => {
  try {
    localStorage.setItem(extraProfileKey(userId), JSON.stringify(data));
  } catch {
    // ignore
  }
};

export const getInvoicePrefs = (userId) => {
  try {
    return (
      JSON.parse(localStorage.getItem(invoicePrefsKey(userId)) || 'null') || {
        loai_khach: 'CA_NHAN', // 'CA_NHAN' | 'DOANH_NGHIEP'
        ma_so: '',
        ho_ten_nguoi_mua: '',
        dia_chi: '',
        email_nhan_hd: '',
        sdt: '',
      }
    );
  } catch {
    return {
      loai_khach: 'CA_NHAN',
      ma_so: '',
      ho_ten_nguoi_mua: '',
      dia_chi: '',
      email_nhan_hd: '',
      sdt: '',
    };
  }
};

export const saveInvoicePrefs = (userId, data) => {
  try {
    localStorage.setItem(invoicePrefsKey(userId), JSON.stringify(data));
  } catch {
    // ignore
  }
};
