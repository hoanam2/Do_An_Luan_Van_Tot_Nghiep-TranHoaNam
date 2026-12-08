const { prisma } = require('../config/prisma');
const { generateText, createEmbedding, validateVector } = require('../config/gemini');

const ensureEmbeddingColumn = async () => true;

/**
 * Tính độ tương đồng Cosin giữa 2 vector số thực.
 */
const computeCosineSimilarity = (a, b) => {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
};

const buildHotelSemanticText = (hotel) => {
  const amenities = (hotel.khach_san_tien_ich || []).map((x) => x.tien_ich.ten_tienich).join(', ');
  const roomTypes = (hotel.loai_phong || [])
    .map((lp) => `${lp.ten_loaiphong} (sức chứa ${lp.suc_chua} người, giá ${Number(lp.gia_moi_dem)} VND)`)
    .join('; ');
  const prices = (hotel.loai_phong || []).map((lp) => Number(lp.gia_moi_dem));
  const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
  const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;
  const services = (hotel.dich_vu || []).map((dv) => dv.ten_dichvu).join(', ');

  const parts = [
    `Tên khách sạn: ${hotel.ten_khachsan}`,
    hotel.hang_sao ? `Hạng sao: ${hotel.hang_sao} sao` : '',
    `Địa điểm: ${hotel.dia_diem.quan_huyen}, ${hotel.dia_diem.tinh_thanh}`,
    `Địa chỉ: ${hotel.dia_chi}`,
    hotel.mo_ta ? `Mô tả: ${hotel.mo_ta}` : '',
    amenities ? `Tiện ích nổi bật: ${amenities}` : '',
    roomTypes ? `Các loại phòng: ${roomTypes}` : '',
    minPrice
      ? `Giá phòng mỗi đêm từ ${minPrice.toLocaleString('vi-VN')} đến ${maxPrice.toLocaleString('vi-VN')} VNĐ`
      : '',
    services ? `Dịch vụ đi kèm: ${services}` : '',
  ];

  return parts.filter(Boolean).join('. ');
};

const fetchHotelsForEmbedding = async (hotelId = null) => {
  return prisma.khach_san.findMany({
    where: hotelId ? { id_khachsan: BigInt(hotelId) } : {},
    include: {
      dia_diem: true,
      khach_san_tien_ich: { include: { tien_ich: true } },
      loai_phong: true,
      dich_vu: true,
    },
    orderBy: { id_khachsan: 'asc' },
  });
};

const syncSingleHotelEmbedding = async (hotelId) => {
  const rows = await fetchHotelsForEmbedding(hotelId);
  if (rows.length === 0) {
    const err = new Error('Không tìm thấy khách sạn để tạo embedding.');
    err.statusCode = 404;
    throw err;
  }

  const hotel = rows[0];
  const vector = validateVector(await createEmbedding(buildHotelSemanticText(hotel)));

  await prisma.khach_san.update({
    where: { id_khachsan: hotel.id_khachsan },
    data: { embedding: vector },
  });

  return {
    id_khachsan: Number(hotel.id_khachsan),
    ten_khachsan: hotel.ten_khachsan,
    dimensions: vector.length,
  };
};

const syncAllHotelEmbeddings = async ({ onlyMissing = false } = {}) => {
  const allHotels = await fetchHotelsForEmbedding();
  const targetHotels = onlyMissing
    ? allHotels.filter((h) => !Array.isArray(h.embedding) || h.embedding.length === 0)
    : allHotels;

  const synced = [];
  const failed = [];

  for (const hotel of targetHotels) {
    try {
      const vector = validateVector(await createEmbedding(buildHotelSemanticText(hotel)));
      await prisma.khach_san.update({
        where: { id_khachsan: hotel.id_khachsan },
        data: { embedding: vector },
      });
      synced.push({
        id_khachsan: Number(hotel.id_khachsan),
        ten_khachsan: hotel.ten_khachsan,
        dimensions: vector.length,
      });
    } catch (err) {
      failed.push({
        id_khachsan: Number(hotel.id_khachsan),
        ten_khachsan: hotel.ten_khachsan,
        error: err.message,
      });
    }
  }

  return {
    total_candidates: targetHotels.length,
    synced_count: synced.length,
    failed_count: failed.length,
    synced,
    failed,
  };
};

const extractFiltersFromNaturalQuery = async (userQuery) => {
  try {
    const prompt = `Phân tích câu tìm kiếm khách sạn sau của người dùng và trả về JSON thuần đúng cấu trúc:
{
  "tinh_thanh": string | null,
  "hang_sao_min": number | null,
  "min_price": number | null,
  "max_price": number | null,
  "so_khach": number | null,
  "semantic_query": string
}
Quy tắc:
- Quy đổi giá tiền sang VNĐ (ví dụ: "2 triệu" -> 2000000, "500k" -> 500000).
- Nếu không đề cập thì trả về null.
- semantic_query giữ lại toàn bộ ý định ngữ nghĩa (không gian, view, tiện ích, phong cách, địa điểm).
- Chỉ trả JSON hợp lệ, không thêm giải thích.

Câu truy vấn: "${userQuery}"`;

    const raw = await generateText(prompt, {
      temperature: 0.1,
      responseMimeType: 'application/json',
    });

    const parsed = JSON.parse(raw);
    return {
      tinh_thanh: parsed.tinh_thanh || null,
      hang_sao_min: Number.isInteger(Number(parsed.hang_sao_min)) ? Number(parsed.hang_sao_min) : null,
      min_price:
        Number.isFinite(Number(parsed.min_price)) && Number(parsed.min_price) > 0
          ? Number(parsed.min_price)
          : null,
      max_price:
        Number.isFinite(Number(parsed.max_price)) && Number(parsed.max_price) > 0
          ? Number(parsed.max_price)
          : null,
      so_khach:
        Number.isInteger(Number(parsed.so_khach)) && Number(parsed.so_khach) > 0
          ? Number(parsed.so_khach)
          : null,
      semantic_query: parsed.semantic_query || userQuery,
    };
  } catch (_err) {
    return {
      tinh_thanh: null,
      hang_sao_min: null,
      min_price: null,
      max_price: null,
      so_khach: null,
      semantic_query: userQuery,
    };
  }
};

/**
 * Tìm kiếm khách sạn lai (Hybrid Semantic Search) bằng Prisma ORM + Gemini AI Embedding.
 */
const runSemanticHotelSearch = async ({
  queryText,
  limit = 6,
  minSimilarity = 0.25,
  ngay_nhan_phong = null,
  ngay_tra_phong = null,
  overrideFilters = {},
}) => {
  const hasGeminiKey = Boolean(
    process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key'
  );

  let extracted = {
    tinh_thanh: null,
    hang_sao_min: null,
    min_price: null,
    max_price: null,
    so_khach: null,
    semantic_query: queryText,
  };
  let queryVector = null;
  let searchMode = 'KEYWORD_FALLBACK';

  if (hasGeminiKey) {
    try {
      const [parsedFilters, vector] = await Promise.all([
        extractFiltersFromNaturalQuery(queryText),
        createEmbedding(queryText),
      ]);
      extracted = parsedFilters;
      queryVector = validateVector(vector);
      searchMode = 'SEMANTIC_COSINE_SIMILARITY';
    } catch (err) {
      console.warn('[AI Search] Chuyển sang fallback tìm kiếm từ khóa do lỗi Gemini:', err.message);
    }
  }

  const filters = {
    tinh_thanh: overrideFilters.tinh_thanh ?? extracted.tinh_thanh,
    hang_sao_min: overrideFilters.hang_sao_min ?? extracted.hang_sao_min,
    min_price: overrideFilters.min_price ?? extracted.min_price,
    max_price: overrideFilters.max_price ?? extracted.max_price,
    so_khach: overrideFilters.so_khach ?? extracted.so_khach,
  };

  const andConditions = [{ trang_thai_duyet: 'DA_DUYET' }];

  if (filters.tinh_thanh) {
    const loc = String(filters.tinh_thanh).trim();
    andConditions.push({
      OR: [
        { dia_diem: { tinh_thanh: { contains: loc, mode: 'insensitive' } } },
        { dia_diem: { quan_huyen: { contains: loc, mode: 'insensitive' } } },
      ],
    });
  }

  if (filters.hang_sao_min) {
    andConditions.push({ hang_sao: { gte: Number(filters.hang_sao_min) } });
  }
  if (filters.min_price) {
    andConditions.push({ loai_phong: { some: { gia_moi_dem: { gte: Number(filters.min_price) } } } });
  }
  if (filters.max_price) {
    andConditions.push({ loai_phong: { some: { gia_moi_dem: { lte: Number(filters.max_price) } } } });
  }

  if (ngay_nhan_phong && ngay_tra_phong) {
    andConditions.push({
      loai_phong: {
        some: {
          ...(filters.so_khach ? { suc_chua: { gte: Number(filters.so_khach) } } : {}),
          phong: {
            some: {
              trang_thai_phong: { notIn: ['BAO_TRI', 'TAM_NGUNG'] },
              chi_tiet_dat_phong: {
                none: {
                  don_dat_phong: {
                    trang_thai_don: { notIn: ['DA_HUY', 'TU_CHOI'] },
                    ngay_nhan_phong: { lt: new Date(`${ngay_tra_phong}T00:00:00.000Z`) },
                    ngay_tra_phong: { gt: new Date(`${ngay_nhan_phong}T00:00:00.000Z`) },
                  },
                },
              },
            },
          },
        },
      },
    });
  } else if (filters.so_khach) {
    andConditions.push({ loai_phong: { some: { suc_chua: { gte: Number(filters.so_khach) } } } });
  }

  const hotels = await prisma.khach_san.findMany({
    where: { AND: andConditions },
    include: {
      dia_diem: true,
      loai_phong: { select: { gia_moi_dem: true } },
      danh_gia: { where: { trang_thai_duyet: 'HIEN_THI' }, select: { so_sao: true } },
      khach_san_tien_ich: {
        include: { tien_ich: true },
        orderBy: { tien_ich: { ten_tienich: 'asc' } },
      },
    },
  });

  const hasAnyEmbeddings = hotels.some((h) => Array.isArray(h.embedding) && h.embedding.length > 0);
  const useVector = Boolean(queryVector && hasAnyEmbeddings);
  if (queryVector && !hasAnyEmbeddings) {
    searchMode = 'FILTER_FALLBACK_NO_EMBEDDINGS_YET';
  }

  const kwLower = String(queryText || '').trim().toLowerCase();
  const maxResults = Math.min(30, Math.max(1, Number(limit) || 6));

  let results = hotels.map((h) => {
    const prices = h.loai_phong.map((lp) => Number(lp.gia_moi_dem));
    const reviewCount = h.danh_gia.length;
    const avgRating =
      reviewCount > 0
        ? Math.round((h.danh_gia.reduce((s, r) => s + r.so_sao, 0) / reviewCount) * 100) / 100
        : 0;
    const simScore =
      useVector && Array.isArray(h.embedding) && h.embedding.length === queryVector.length
        ? Math.round(computeCosineSimilarity(h.embedding, queryVector) * 10000) / 10000
        : 0;

    return {
      id_khachsan: Number(h.id_khachsan),
      ten_khachsan: h.ten_khachsan,
      dia_chi: h.dia_chi,
      mo_ta: h.mo_ta,
      hang_sao: h.hang_sao,
      tinh_thanh: h.dia_diem.tinh_thanh,
      quan_huyen: h.dia_diem.quan_huyen,
      similarity_score: simScore,
      gia_thap_nhat: prices.length > 0 ? Math.min(...prices) : 0,
      gia_cao_nhat: prices.length > 0 ? Math.max(...prices) : 0,
      diem_danh_gia: avgRating,
      so_luot_danh_gia: reviewCount,
      tien_ich: h.khach_san_tien_ich.map((x) => x.tien_ich.ten_tienich),
    };
  });

  if (useVector) {
    results = results
      .filter((r) => r.similarity_score >= Number(minSimilarity))
      .sort(
        (a, b) =>
          b.similarity_score - a.similarity_score ||
          b.diem_danh_gia - a.diem_danh_gia ||
          b.id_khachsan - a.id_khachsan
      );
  } else {
    if (kwLower && !filters.tinh_thanh) {
      const matched = results.filter((r) =>
        `${r.ten_khachsan} ${r.mo_ta || ''} ${r.dia_chi} ${r.tinh_thanh} ${r.quan_huyen} ${r.tien_ich.join(' ')}`
          .toLowerCase()
          .includes(kwLower)
      );
      if (matched.length > 0) results = matched;
    }
    results.sort(
      (a, b) =>
        b.diem_danh_gia - a.diem_danh_gia ||
        (b.hang_sao || 0) - (a.hang_sao || 0) ||
        b.id_khachsan - a.id_khachsan
    );
  }

  return {
    mode: searchMode,
    extracted_filters: filters,
    hotels: results.slice(0, maxResults),
  };
};

module.exports = {
  ensureEmbeddingColumn,
  computeCosineSimilarity,
  buildHotelSemanticText,
  syncSingleHotelEmbedding,
  syncAllHotelEmbeddings,
  extractFiltersFromNaturalQuery,
  runSemanticHotelSearch,
};
