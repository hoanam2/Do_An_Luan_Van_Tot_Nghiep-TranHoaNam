/**
 * Theo dõi hành vi xem & tương tác khách sạn của người dùng (lưu trên localStorage theo userId/guest)
 * để cá nhân hóa:
 * 1. "Bạn đã xem gần đây" (Recently Viewed)
 * 2. "StayWithUs gợi ý" (dựa trên loại hình, quận/tỉnh, yêu thích & lượt xem của chính user)
 * 3. "Top được bình chọn" (kết hợp Bayesian Rating từ bảng danh_gia + hành vi tương tác người dùng)
 */
import { getFavoriteHotels } from './favorites';

const RECENT_KEY_PREFIX = 'staywithus_recent_hotels_';
const CAT_CLICKS_KEY_PREFIX = 'staywithus_cat_clicks_';
const VIEW_STATS_KEY = 'staywithus_hotel_view_stats';
const MAX_RECENT = 8;

const safeParse = (raw, fallback) => {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const getRecentKey = (userId) => `${RECENT_KEY_PREFIX}${userId || 'guest'}`;
const getCatClicksKey = (userId) => `${CAT_CLICKS_KEY_PREFIX}${userId || 'guest'}`;

const getCategoryClickStats = (userId) => {
  const data = safeParse(localStorage.getItem(getCatClicksKey(userId)), {});
  return data && typeof data === 'object' ? data : {};
};

export const recordCategoryClick = (userId, catId) => {
  if (!catId || catId === 'all') return;
  try {
    const stats = getCategoryClickStats(userId);
    stats[catId] = Number(stats[catId] || 0) + 1;
    localStorage.setItem(getCatClicksKey(userId), JSON.stringify(stats));
  } catch {
    // ignore storage quota errors
  }
};

/**
 * Sắp xếp danh sách category chọn nhanh (dữ liệu thực từ DB) theo hành vi người dùng:
 * - Giữ 'all' (Tất cả phòng) luôn ở vị trí đầu tiên.
 * - Các category còn lại xếp hạng theo số lần user bấm + loại hình khách sạn user hay xem/yêu thích.
 * - Gắn badge "HAY CHỌN" cho tối đa 2 category có tương tác cao nhất.
 */
export const rankQuickCategories = (categories = [], userId) => {
  if (!Array.isArray(categories) || categories.length === 0) return [];
  const resetItem = categories.find((c) => c.id === 'all');
  const others = categories.filter((c) => c.id !== 'all');

  const clickStats = getCategoryClickStats(userId);
  const profile = buildPreferenceProfile(userId);

  const scored = others.map((cat, idx) => {
    const clicks = Number(clickStats[cat.id] || 0);
    let score = clicks * 5;
    if (cat.behaviorKey === 'HOURLY' && profile.prefersHourly > 0) {
      score += profile.prefersHourly * 1.5;
    } else if (cat.behaviorKey && profile.typeWeights[cat.behaviorKey]) {
      score += profile.typeWeights[cat.behaviorKey] * 1.4;
    }
    return { cat, score, idx };
  });

  scored.sort((a, b) => b.score - a.score || a.idx - b.idx);

  const rankedOthers = scored.map((item, rankIdx) => ({
    ...item.cat,
    badge: item.score > 0 && rankIdx < 2 ? 'HAY CHỌN' : item.cat.badge,
  }));

  return resetItem ? [resetItem, ...rankedOthers] : rankedOthers;
};

const getHotelViewStats = () => {
  const data = safeParse(localStorage.getItem(VIEW_STATS_KEY), {});
  return data && typeof data === 'object' ? data : {};
};

export const getRecentlyViewedHotels = (userId) => {
  const list = safeParse(localStorage.getItem(getRecentKey(userId)), []);
  return Array.isArray(list) ? list : [];
};

/**
 * Ghi nhận sự kiện người dùng mở xem chi tiết một khách sạn.
 */
export const recordHotelView = (userId, hotel) => {
  if (!hotel?.id_khachsan) return;
  const hotelId = Number(hotel.id_khachsan);
  if (!Number.isFinite(hotelId) || hotelId <= 0) return;

  const prices = Array.isArray(hotel.loai_phong)
    ? hotel.loai_phong.map((lp) => Number(lp.gia_moi_dem)).filter((p) => p > 0)
    : [];
  const hourlyPrices = Array.isArray(hotel.loai_phong)
    ? hotel.loai_phong
        .map((lp) => Number(lp.gia_theo_gio || Math.round(Number(lp.gia_moi_dem || 0) * 0.25)))
        .filter((p) => p > 0)
    : [];

  const minNight =
    Number(hotel.gia_thap_nhat) || (prices.length > 0 ? Math.min(...prices) : 0);
  const minHourly =
    Number(hotel.gia_theo_gio_thap_nhat) ||
    (hotel.cho_phep_dat_theo_gio && hourlyPrices.length > 0 ? Math.min(...hourlyPrices) : null);

  const entry = {
    id_khachsan: hotelId,
    ten_khachsan: hotel.ten_khachsan || 'Khách sạn',
    quan_huyen: hotel.quan_huyen || hotel.dia_diem?.quan_huyen || '',
    tinh_thanh: hotel.tinh_thanh || hotel.dia_diem?.tinh_thanh || '',
    loai_hinh: hotel.loai_hinh || 'KHACH_SAN',
    diem_danh_gia: Number(hotel.diem_danh_gia || hotel.thong_ke_danh_gia?.diem_trung_binh || 0),
    so_luot_danh_gia: Number(hotel.so_luot_danh_gia || hotel.thong_ke_danh_gia?.tong_danh_gia || 0),
    cho_phep_dat_theo_gio: Boolean(hotel.cho_phep_dat_theo_gio),
    gia_thap_nhat: minNight,
    gia_theo_gio_thap_nhat: minHourly,
    viewedAt: Date.now(),
  };

  try {
    // 1. Cập nhật danh sách "Bạn đã xem gần đây"
    const prev = getRecentlyViewedHotels(userId).filter(
      (x) => Number(x.id_khachsan) !== hotelId
    );
    const next = [entry, ...prev].slice(0, MAX_RECENT);
    localStorage.setItem(getRecentKey(userId), JSON.stringify(next));

    // 2. Cộng dồn thống kê lượt xem toàn trình duyệt phục vụ chấm điểm hành vi
    const stats = getHotelViewStats();
    const cur = stats[String(hotelId)] || { views: 0, lastViewedAt: 0 };
    stats[String(hotelId)] = {
      views: Number(cur.views || 0) + 1,
      lastViewedAt: Date.now(),
    };
    localStorage.setItem(VIEW_STATS_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage quota errors
  }
};

/**
 * Xây dựng hồ sơ sở thích từ lịch sử xem + khách sạn yêu thích của người dùng.
 */
const buildPreferenceProfile = (userId) => {
  const recent = getRecentlyViewedHotels(userId);
  const favorites = getFavoriteHotels(userId);

  const typeWeights = {};
  const districtWeights = {};
  const favIds = new Set();
  const recentIds = new Set();
  let prefersHourly = 0;

  recent.forEach((h, idx) => {
    const recencyBoost = Math.max(1, MAX_RECENT - idx);
    recentIds.add(Number(h.id_khachsan));
    if (h.loai_hinh) typeWeights[h.loai_hinh] = (typeWeights[h.loai_hinh] || 0) + recencyBoost * 1.2;
    if (h.quan_huyen) districtWeights[h.quan_huyen] = (districtWeights[h.quan_huyen] || 0) + recencyBoost;
    if (h.cho_phep_dat_theo_gio) prefersHourly += recencyBoost;
  });

  favorites.forEach((h) => {
    favIds.add(Number(h.id_khachsan));
    if (h.loai_hinh) typeWeights[h.loai_hinh] = (typeWeights[h.loai_hinh] || 0) + 6;
    if (h.quan_huyen) districtWeights[h.quan_huyen] = (districtWeights[h.quan_huyen] || 0) + 5;
  });

  return { typeWeights, districtWeights, favIds, recentIds, prefersHourly };
};

/**
 * "StayWithUs gợi ý": Xếp hạng cá nhân hóa theo hành vi xem/yêu thích + chất lượng đánh giá DB.
 */
export const rankRecommendedHotels = (hotels = [], userId, limit = 10) => {
  if (!Array.isArray(hotels) || hotels.length === 0) return [];
  const profile = buildPreferenceProfile(userId);
  const stats = getHotelViewStats();

  return [...hotels]
    .map((h) => {
      const id = Number(h.id_khachsan);
      const rating = Number(h.diem_danh_gia) || 4.0;
      const reviews = Number(h.so_luot_danh_gia) || 0;
      const views = Number(stats[String(id)]?.views || 0);

      let score = rating * 10 + Math.min(reviews, 30) * 0.45;
      if (profile.typeWeights[h.loai_hinh]) score += profile.typeWeights[h.loai_hinh] * 1.8;
      if (profile.districtWeights[h.quan_huyen]) score += profile.districtWeights[h.quan_huyen] * 1.4;
      if (profile.prefersHourly > 0 && h.cho_phep_dat_theo_gio) score += 5;
      if (profile.favIds.has(id)) score += 9;
      if (views > 0) score += Math.min(views, 10) * 1.5;

      return { hotel: h, score };
    })
    .sort((a, b) => b.score - a.score || Number(b.hotel.id_khachsan) - Number(a.hotel.id_khachsan))
    .slice(0, limit)
    .map((x) => x.hotel);
};

/**
 * "Top được bình chọn": Xếp hạng theo công thức Bayesian Weighted Rating từ bảng danh_gia
 * kết hợp tín hiệu hành vi thực tế (lượt xem chi tiết + lượt yêu thích của người dùng).
 */
export const rankTopVotedHotels = (hotels = [], userId, limit = 10) => {
  if (!Array.isArray(hotels) || hotels.length === 0) return [];
  const stats = getHotelViewStats();
  const favIds = new Set(getFavoriteHotels(userId).map((f) => Number(f.id_khachsan)));

  // Trung bình toàn tập C và ngưỡng làm mượt m = 3 cho Bayesian Average
  const rated = hotels.filter((h) => Number(h.so_luot_danh_gia) > 0);
  const globalMean =
    rated.length > 0
      ? rated.reduce((s, h) => s + Number(h.diem_danh_gia || 0), 0) / rated.length
      : 4.5;
  const m = 3;

  return [...hotels]
    .map((h) => {
      const id = Number(h.id_khachsan);
      const v = Number(h.so_luot_danh_gia) || 0;
      const R = Number(h.diem_danh_gia) || globalMean;
      const bayesianRating = (v / (v + m)) * R + (m / (v + m)) * globalMean;

      const userViews = Number(stats[String(id)]?.views || 0);
      const favBoost = favIds.has(id) ? 0.35 : 0;
      const viewBoost = Math.min(userViews, 15) * 0.08;
      const volumeBoost = Math.log10(v + 1) * 0.45;

      const totalScore = bayesianRating + volumeBoost + viewBoost + favBoost;
      return { hotel: h, totalScore };
    })
    .sort(
      (a, b) =>
        b.totalScore - a.totalScore ||
        (Number(b.hotel.so_luot_danh_gia) || 0) - (Number(a.hotel.so_luot_danh_gia) || 0)
    )
    .slice(0, limit)
    .map((x) => x.hotel);
};
