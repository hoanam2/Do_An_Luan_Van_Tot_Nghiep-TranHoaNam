export const ROOM_FEATURE_OPTIONS = [
  'Máy lạnh',
  'Smart TV / Netflix',
  'Wi-Fi tốc độ cao',
  'Cửa sổ hướng phố',
  'Cửa sổ hướng vườn',
  'Cửa sổ hướng biển',
  'Ban công thoáng',
  'Bồn tắm nằm',
  'Máy chiếu 4K',
  'Tủ lạnh mini',
  'Máy sấy tóc',
  'Bàn làm việc',
  'Cách âm tốt',
  'Bếp mini',
];

const FEATURE_KEYWORDS = {
  'Máy lạnh': ['máy lạnh', 'điều hòa', 'inverter'],
  'Smart TV / Netflix': ['smart tv', 'netflix', 'tivi'],
  'Wi-Fi tốc độ cao': ['wi-fi', 'wifi'],
  'Cửa sổ hướng phố': ['cửa sổ hướng phố', 'view phố', 'hướng phố'],
  'Cửa sổ hướng vườn': ['cửa sổ hướng vườn', 'view vườn', 'hướng vườn'],
  'Cửa sổ hướng biển': ['cửa sổ hướng biển', 'view biển', 'hướng biển'],
  'Ban công thoáng': ['ban công'],
  'Bồn tắm nằm': ['bồn tắm', 'bathtub', 'jacuzzi'],
  'Máy chiếu 4K': ['máy chiếu'],
  'Tủ lạnh mini': ['tủ lạnh'],
  'Máy sấy tóc': ['máy sấy'],
  'Bàn làm việc': ['bàn làm việc'],
  'Cách âm tốt': ['cách âm'],
  'Bếp mini': ['bếp mini', 'bếp riêng', 'khu bếp'],
};

/**
 * Tách chuỗi mo_ta_lp thành danh sách tiện ích đã chọn và mô tả thêm.
 * Hỗ trợ cả định dạng chuẩn ("Máy lạnh, Smart TV / Netflix · Mô tả thêm")
 * lẫn dữ liệu mô tả tự do có sẵn trong database.
 */
export function parseRoomDescription(moTaLp = '') {
  const raw = String(moTaLp || '').trim();
  if (!raw) {
    return { selectedFeatures: [], extraNote: '' };
  }

  const featureSet = new Set(ROOM_FEATURE_OPTIONS);
  const parts = raw.split(' · ');
  const firstTokens = parts[0]
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const isStructuredPrefix =
    firstTokens.length > 0 && firstTokens.every((token) => featureSet.has(token));

  if (isStructuredPrefix) {
    return {
      selectedFeatures: firstTokens,
      extraNote: parts.slice(1).join(' · ').trim(),
    };
  }

  // Fallback: tự động nhận diện các tiện ích có nhắc tới trong mô tả cũ
  const lower = raw.toLowerCase();
  const detected = ROOM_FEATURE_OPTIONS.filter((feat) => {
    const keywords = FEATURE_KEYWORDS[feat] || [feat.toLowerCase()];
    return keywords.some((kw) => lower.includes(kw));
  });

  return {
    selectedFeatures: detected,
    extraNote: raw,
  };
}

export function buildRoomDescription(selectedFeatures = [], extraNote = '') {
  const cleanFeatures = selectedFeatures.filter(Boolean);
  const cleanNote = String(extraNote || '').trim();
  return [cleanFeatures.length ? cleanFeatures.join(', ') : '', cleanNote]
    .filter(Boolean)
    .join(' · ');
}
