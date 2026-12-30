const cosineSimilarity = require('compute-cosine-similarity');
const { z } = require('zod');
const { prisma } = require('../config/prisma');
const {
  generateText,
  createEmbedding,
  createBatchEmbeddings,
  validateVector,
} = require('../config/gemini');
const { getEffectiveHourlyPrice, getVietnamNow, validateDateRange } = require('../utils/helpers');
const {
  buildLocalSemanticVector,
  extractFiltersLocally,
} = require('../utils/localSemantic.util.js');

const ensureEmbeddingColumn = async () => true;

const PROPERTY_TYPE_LABELS = {
  KHACH_SAN_MINI: 'Khách sạn mini / Nhà nghỉ',
  HOMESTAY: 'Homestay / Căn hộ dịch vụ',
  BOUTIQUE: 'Boutique Hotel',
  KHACH_SAN: 'Khách sạn tiêu chuẩn',
  RESORT: 'Resort / Khu nghỉ dưỡng',
  VILLA: 'Villa nguyên căn',
};

const extractedFiltersSchema = z.object({
  tinh_thanh: z.string().trim().min(1).nullable().optional().catch(null),
  hang_sao_min: z.coerce.number().int().min(1).max(5).nullable().optional().catch(null),
  min_price: z.coerce.number().positive().nullable().optional().catch(null),
  max_price: z.coerce.number().positive().nullable().optional().catch(null),
  price_unit: z.enum(['THEO_GIO', 'THEO_DEM']).nullable().optional().catch(null),
  so_khach: z.coerce.number().int().positive().nullable().optional().catch(null),
  cho_phep_dat_theo_gio: z.boolean().nullable().optional().catch(null),
  ngay_nhan_phong: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional().catch(null),
  ngay_tra_phong: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional().catch(null),
  tien_ich: z.array(z.string().trim().min(1)).optional().catch([]),
  semantic_query: z.string().trim().min(1).optional(),
});

/**
 * Tính độ tương đồng Cosin giữa 2 vector số thực bằng thư viện compute-cosine-similarity.
 */
const computeCosineSimilarity = (a, b) => {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length === 0 || a.length !== b.length) return 0;
  const score = cosineSimilarity(a, b);
  return Number.isFinite(score) ? score : 0;              
};

const buildHotelSemanticText = (hotel) => {
  const amenities = (hotel.khach_san_tien_ich || []).map((x) => x.tien_ich.ten_tienich).join(', ');
  const roomTypes = (hotel.loai_phong || [])
    .map((lp) => {
      const hourly = hotel.cho_phep_dat_theo_gio ? `, theo giờ ${getEffectiveHourlyPrice(lp)} VND` : '';
      const desc = lp.mo_ta_lp ? `, đặc điểm: ${lp.mo_ta_lp}` : '';
      return `${lp.ten_loaiphong} (sức chứa ${lp.suc_chua} người, giá ${Number(lp.gia_moi_dem)} VND/đêm${hourly}${desc})`;
    })
    .join('; ');
  const prices = (hotel.loai_phong || []).map((lp) => Number(lp.gia_moi_dem));
  const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
  const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;
  const services = (hotel.dich_vu || []).map((dv) => dv.ten_dichvu).join(', ');
  const propertyLabel = PROPERTY_TYPE_LABELS[hotel.loai_hinh] || hotel.loai_hinh || '';

  const parts = [
    `Tên khách sạn: ${hotel.ten_khachsan}`,
    propertyLabel ? `Loại hình: ${propertyLabel}` : '',
    hotel.hang_sao ? `Hạng sao: ${hotel.hang_sao} sao` : '',
    hotel.cho_phep_dat_theo_gio ? 'Hỗ trợ đặt phòng theo giờ và qua đêm linh hoạt' : 'Đặt phòng theo đêm',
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

const generateHotelEmbeddingVector = async (text) => {
  const hasGeminiKey = Boolean(
    process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key'
  );
  if (hasGeminiKey) {
    try {
      const vec = validateVector(await createEmbedding(text));
      return { vector: vec, provider: 'GEMINI' };
    } catch (_err) {
      // Fallback sang Local Semantic Vector 256 chiều khi Gemini hết quota / lỗi mạng
    }
  }
  return { vector: buildLocalSemanticVector(text), provider: 'LOCAL_SEMANTIC' };
};

const syncSingleHotelEmbedding = async (hotelId) => {
  const rows = await fetchHotelsForEmbedding(hotelId);
  if (rows.length === 0) {
    const err = new Error('Không tìm thấy khách sạn để tạo embedding.');
    err.statusCode = 404;
    throw err;
  }

  const hotel = rows[0];
  const { vector, provider } = await generateHotelEmbeddingVector(buildHotelSemanticText(hotel));

  await prisma.khach_san.update({
    where: { id_khachsan: hotel.id_khachsan },
    data: { embedding: vector },
  });

  return {
    id_khachsan: Number(hotel.id_khachsan),
    ten_khachsan: hotel.ten_khachsan,
    dimensions: vector.length,
    provider,
  };
};

/**
 * Tự động đồng bộ Vector Embedding ngầm (không chặn response HTTP)
 * khi Nhà cung cấp tạo mới hoặc cập nhật thông tin khách sạn.
 */
const triggerHotelEmbeddingSyncAsync = (hotelId) => {
  const hasGeminiKey = Boolean(
    process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key'
  );
  if (!hasGeminiKey || !hotelId) return;

  setImmediate(async () => {
    try {
      await syncSingleHotelEmbedding(hotelId);
    } catch (err) {
      console.warn(`[AI Auto-Sync] Không thể tạo embedding cho KS #${hotelId}:`, err.message);
    }
  });
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const extractRetryDelayMs = (errMsg) => {
  const m = String(errMsg || '').match(/retry in\s+(\d+(?:\.\d+)?)s/i);
  if (m) return Math.min(65000, Math.ceil(Number(m[1]) * 1000) + 2000);
  const m2 = String(errMsg || '').match(/"retryDelay"\s*:\s*"(\d+)s"/i);
  if (m2) return Math.min(65000, Number(m2[1]) * 1000 + 2000);
  return 32000;
};

const syncAllHotelEmbeddings = async ({ onlyMissing = false } = {}) => {
  const allHotels = await fetchHotelsForEmbedding();
  const targetHotels = onlyMissing
    ? allHotels.filter((h) => !Array.isArray(h.embedding) || h.embedding.length <= 256)
    : allHotels;

  const hasGeminiKey = Boolean(
    process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key'
  );
  const BATCH_SIZE = 20;
  const synced = [];
  const failed = [];

  for (let i = 0; i < targetHotels.length; i += BATCH_SIZE) {
    const batch = targetHotels.slice(i, i + BATCH_SIZE);
    const texts = batch.map((h) => buildHotelSemanticText(h));
    let vectors = null;
    let provider = 'LOCAL_SEMANTIC_VECTOR';

    if (hasGeminiKey) {
      for (let attempt = 1; attempt <= 3; attempt += 1) {
        try {
          const rawVectors = await createBatchEmbeddings(texts);
          vectors = rawVectors.map((v) => validateVector(v));
          provider = 'GEMINI_EMBEDDING';
          break;
        } catch (err) {
          const isRateLimit = String(err.message || '').includes('429') || String(err.message || '').includes('RESOURCE_EXHAUSTED');
          if (isRateLimit && attempt < 3) {
            const waitMs = extractRetryDelayMs(err.message);
            console.warn(`[AI Batch Sync] Lô ${i / BATCH_SIZE + 1} chạm hạn mức phút Free Tier (429), chờ ${Math.round(waitMs / 1000)}s rồi thử lại...`);
            await sleep(waitMs);
            continue;
          }
          console.warn(`[AI Batch Sync] Lô ${i / BATCH_SIZE + 1} lỗi Gemini, dùng Local Vector:`, err.message);
          break;
        }
      }
    }

    if (!vectors) {
      vectors = texts.map((t) => buildLocalSemanticVector(t));
      provider = 'LOCAL_SEMANTIC_VECTOR';
    }

    await Promise.all(
      batch.map(async (hotel, idx) => {
        try {
          const vector = vectors[idx];
          await prisma.khach_san.update({
            where: { id_khachsan: hotel.id_khachsan },
            data: { embedding: vector },
          });
          synced.push({
            id_khachsan: Number(hotel.id_khachsan),
            ten_khachsan: hotel.ten_khachsan,
            dimensions: vector.length,
            provider,
          });
        } catch (err) {
          failed.push({
            id_khachsan: Number(hotel.id_khachsan),
            ten_khachsan: hotel.ten_khachsan,
            error: err.message,
          });
        }
      })
    );
  }

  return {
    total_candidates: targetHotels.length,
    synced_count: synced.length,
    failed_count: failed.length,
    synced,
    failed,
  };
};

const GEMINI_FILTER_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    tinh_thanh: { type: 'STRING', nullable: true },
    hang_sao_min: { type: 'INTEGER', nullable: true },
    min_price: { type: 'NUMBER', nullable: true },
    max_price: { type: 'NUMBER', nullable: true },
    price_unit: { type: 'STRING', enum: ['THEO_GIO', 'THEO_DEM'], nullable: true },
    so_khach: { type: 'INTEGER', nullable: true },
    cho_phep_dat_theo_gio: { type: 'BOOLEAN', nullable: true },
    ngay_nhan_phong: { type: 'STRING', nullable: true },
    ngay_tra_phong: { type: 'STRING', nullable: true },
    tien_ich: { type: 'ARRAY', items: { type: 'STRING' } },
    semantic_query: { type: 'STRING' },
  },
  required: ['semantic_query'],
};

const extractFiltersFromNaturalQuery = async (userQuery) => {
  const fallback = extractFiltersLocally(userQuery);
  const { todayStr } = getVietnamNow();

  try {
    const prompt = `Hôm nay là ngày ${todayStr} (múi giờ Việt Nam). Phân tích câu tìm kiếm khách sạn tiếng Việt tự nhiên sau thành bộ lọc JSON:
Quy tắc:
- Hiểu cả tiếng lóng tiền Việt Nam và quy đổi sang VNĐ: "củ" = 1000000 ("củ rưỡi" -> 1500000, "nửa củ" -> 500000, "2 củ" -> 2000000), "xị"/"lít" = 100000 ("5 xị" -> 500000), "k"/"ngàn"/"nghìn"/"cành" = 1000 ("200 ngàn" -> 200000).
- price_unit: nếu giá tính theo giờ ("200 ngàn 1 giờ", "150k/giờ", "200k 1 tiếng") thì trả "THEO_GIO" và đặt cho_phep_dat_theo_gio = true; nếu giá theo đêm/ngày hoặc ngân sách chung ("500 ngàn 1 đêm", "tầm củ rưỡi") thì trả "THEO_DEM"; nếu không có giá thì null.
- Hiểu cách nói số khách tự nhiên: "2 vợ chồng"/"cặp đôi"/"người yêu" -> so_khach = 2; "gia đình" -> 4.
- Hiểu ngày tương đối từ hôm nay (${todayStr}): "cuối tuần này", "cuối tuần sau", "ngày mai", "từ mai 2 đêm" -> quy đổi chính xác sang YYYY-MM-DD; nếu không đề cập thì null.
- Nếu người dùng nhắc "theo giờ", "nghỉ trưa", "vài tiếng", "1 giờ", "1 tiếng" thì cho_phep_dat_theo_gio = true, ngược lại null.
- tien_ich: các tiện ích/đặc điểm được nhắc (VD: ["bồn tắm", "máy chiếu", "ban công", "hồ bơi"]). Không có trả [].
- semantic_query: giữ ý định ngữ nghĩa (không gian, đổi gió, thư giãn, lãng mạn, view, tiện ích, địa điểm).

Câu truy vấn: "${userQuery}"`;

    const raw = await generateText(prompt, {
      temperature: 0.1,
      responseMimeType: 'application/json',
      responseSchema: GEMINI_FILTER_RESPONSE_SCHEMA,
    });

    const parsed = extractedFiltersSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return fallback;

    const resolvedPriceUnit = parsed.data.price_unit || fallback.price_unit || null;
    const resolvedHourly =
      parsed.data.cho_phep_dat_theo_gio === true || resolvedPriceUnit === 'THEO_GIO'
        ? true
        : parsed.data.cho_phep_dat_theo_gio ?? fallback.cho_phep_dat_theo_gio ?? null;

    return {
      tinh_thanh: parsed.data.tinh_thanh || null,
      hang_sao_min: parsed.data.hang_sao_min ?? null,
      min_price: parsed.data.min_price ?? fallback.min_price ?? null,
      max_price: parsed.data.max_price ?? fallback.max_price ?? null,
      price_unit: resolvedPriceUnit,
      so_khach: parsed.data.so_khach ?? null,
      cho_phep_dat_theo_gio: resolvedHourly,
      ngay_nhan_phong: parsed.data.ngay_nhan_phong || fallback.ngay_nhan_phong || null,
      ngay_tra_phong: parsed.data.ngay_tra_phong || fallback.ngay_tra_phong || null,
      tien_ich: parsed.data.tien_ich || [],
      semantic_query: parsed.data.semantic_query || userQuery,
    };
  } catch (_err) {
    return fallback;
  }
};

/**
 * Tìm kiếm khách sạn lai (Hybrid Semantic Search) bằng Prisma ORM + Gemini AI Embedding + compute-cosine-similarity.
 */
const runSemanticHotelSearch = async ({
  queryText,
  limit = 6,
  minSimilarity = 0.25,
  ngay_nhan_phong = null,
  ngay_tra_phong = null,
  userCity = null,
  overrideFilters = {},
}) => {
  const hasGeminiKey = Boolean(
    process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key'
  );

  let extracted = extractFiltersLocally(queryText);
  let queryVector = null;
  let searchMode;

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
      console.warn('[AI Search] Gemini không khả dụng, dùng Local Semantic Vector:', err.message);
      queryVector = buildLocalSemanticVector(queryText);
      searchMode = 'LOCAL_SEMANTIC_COSINE_SIMILARITY';
    }
  } else {
    queryVector = buildLocalSemanticVector(queryText);
    searchMode = 'LOCAL_SEMANTIC_COSINE_SIMILARITY';
  }

  // Ưu tiên ngày người dùng truyền trực tiếp từ request; nếu không có thì dùng ngày trích xuất từ câu tự nhiên
  const effectiveCheckIn = ngay_nhan_phong || extracted.ngay_nhan_phong || null;
  const effectiveCheckOut = ngay_tra_phong || extracted.ngay_tra_phong || null;
  const hasValidDateRange =
    Boolean(effectiveCheckIn && effectiveCheckOut) &&
    !validateDateRange(effectiveCheckIn, effectiveCheckOut, { forbidPast: true });

  const resolvedPriceUnit =
    overrideFilters.price_unit ??
    extracted.price_unit ??
    ((overrideFilters.cho_phep_dat_theo_gio ?? extracted.cho_phep_dat_theo_gio) === true &&
    (overrideFilters.min_price ?? extracted.min_price ?? overrideFilters.max_price ?? extracted.max_price)
      ? 'THEO_GIO'
      : (overrideFilters.min_price ?? extracted.min_price ?? overrideFilters.max_price ?? extracted.max_price)
      ? 'THEO_DEM'
      : null);

  const filters = {
    tinh_thanh: overrideFilters.tinh_thanh ?? extracted.tinh_thanh,
    hang_sao_min: overrideFilters.hang_sao_min ?? extracted.hang_sao_min,
    min_price: overrideFilters.min_price ?? extracted.min_price,
    max_price: overrideFilters.max_price ?? extracted.max_price,
    price_unit: resolvedPriceUnit,
    so_khach: overrideFilters.so_khach ?? extracted.so_khach,
    cho_phep_dat_theo_gio:
      resolvedPriceUnit === 'THEO_GIO'
        ? true
        : overrideFilters.cho_phep_dat_theo_gio ?? extracted.cho_phep_dat_theo_gio,
    ngay_nhan_phong: hasValidDateRange ? effectiveCheckIn : null,
    ngay_tra_phong: hasValidDateRange ? effectiveCheckOut : null,
    tien_ich: extracted.tien_ich || [],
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
  if (filters.cho_phep_dat_theo_gio === true) {
    andConditions.push({ cho_phep_dat_theo_gio: true });
  }
  // Lọc giá theo đêm trực tiếp tại DB; riêng giá theo giờ sẽ lọc theo getEffectiveHourlyPrice() sau khi tải loại phòng
  if (filters.price_unit !== 'THEO_GIO') {
    const nightlyPriceCond = {};
    if (filters.min_price) nightlyPriceCond.gte = Number(filters.min_price);
    if (filters.max_price) nightlyPriceCond.lte = Number(filters.max_price);
    if (Object.keys(nightlyPriceCond).length > 0) {
      andConditions.push({ loai_phong: { some: { gia_moi_dem: nightlyPriceCond } } });
    }
  }

  // Pre-filtering phòng trống chỉ chạy khi có khoảng ngày hợp lệ; nếu để trống ngày thì bỏ qua kiểm tra trùng lịch
  if (hasValidDateRange) {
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
                    ngay_nhan_phong: { lt: new Date(`${effectiveCheckOut}T00:00:00.000Z`) },
                    ngay_tra_phong: { gt: new Date(`${effectiveCheckIn}T00:00:00.000Z`) },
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

  let hotels = await prisma.khach_san.findMany({
    where: { AND: andConditions },
    include: {
      dia_diem: true,
      loai_phong: { select: { gia_moi_dem: true, gia_theo_gio: true, mo_ta_lp: true } },
      danh_gia: { where: { trang_thai_duyet: 'HIEN_THI' }, select: { so_sao: true } },
      khach_san_tien_ich: {
        include: { tien_ich: true },
        orderBy: { tien_ich: { ten_tienich: 'asc' } },
      },
    },
  });

  // Nếu người dùng tìm theo giá giờ (VD: "200 ngàn 1 giờ"), lọc dựa trên giá theo giờ thực tế (gia_theo_gio hoặc fallback 25% giá đêm)
  if (filters.price_unit === 'THEO_GIO' && (filters.min_price || filters.max_price)) {
    const minP = filters.min_price ? Number(filters.min_price) : null;
    const maxP = filters.max_price ? Number(filters.max_price) : null;
    hotels = hotels.filter((h) =>
      h.loai_phong.some((lp) => {
        const hp = getEffectiveHourlyPrice(lp);
        if (minP && hp < minP) return false;
        if (maxP && hp > maxP) return false;
        return true;
      })
    );
  }

  const hasAnyEmbeddings = hotels.some((h) => Array.isArray(h.embedding) && h.embedding.length > 0);
  const useVector = Boolean(queryVector && hasAnyEmbeddings);
  if (queryVector && !hasAnyEmbeddings) {
    searchMode = 'FILTER_FALLBACK_NO_EMBEDDINGS_YET';
  }

  const kwLower = String(queryText || '').trim().toLowerCase();
  const maxResults = Math.min(30, Math.max(1, Number(limit) || 6));

  // Khi câu truy vấn không nhắc thành phố cụ thể, cộng điểm ưu tiên nhẹ (+0.025) cho khách sạn gần vị trí người dùng
  const normalizedUserCity =
    !filters.tinh_thanh && userCity
      ? String(userCity)
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/đ/gi, 'd')
          .toLowerCase()
          .trim()
      : '';
  const isNearUserCity = (hotel) => {
    if (!normalizedUserCity) return false;
    const hLoc = `${hotel.dia_diem.tinh_thanh} ${hotel.dia_diem.quan_huyen}`
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/gi, 'd')
      .toLowerCase();
    return hLoc.includes(normalizedUserCity) || normalizedUserCity.includes(
      hotel.dia_diem.tinh_thanh.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase()
    );
  };

  let results = hotels.map((h) => {
    const prices = h.loai_phong.map((lp) => Number(lp.gia_moi_dem));
    const hourlyPrices = h.cho_phep_dat_theo_gio
      ? h.loai_phong.map((lp) => getEffectiveHourlyPrice(lp)).filter((p) => p > 0)
      : [];
    const reviewCount = h.danh_gia.length;
    const avgRating =
      reviewCount > 0
        ? Math.round((h.danh_gia.reduce((s, r) => s + r.so_sao, 0) / reviewCount) * 100) / 100
        : 0;
    const simScore =
      useVector && Array.isArray(h.embedding) && h.embedding.length === queryVector.length
        ? Math.round(computeCosineSimilarity(h.embedding, queryVector) * 10000) / 10000
        : 0;
    const nearUser = isNearUserCity(h);

    return {
      id_khachsan: Number(h.id_khachsan),
      ten_khachsan: h.ten_khachsan,
      dia_chi: h.dia_chi,
      mo_ta: h.mo_ta,
      hang_sao: h.hang_sao,
      loai_hinh: h.loai_hinh,
      cho_phep_dat_theo_gio: Boolean(h.cho_phep_dat_theo_gio),
      tinh_thanh: h.dia_diem.tinh_thanh,
      quan_huyen: h.dia_diem.quan_huyen,
      similarity_score: simScore,
      _rank_score: simScore + (nearUser ? 0.025 : 0),
      gan_vi_tri_nguoi_dung: nearUser,
      gia_thap_nhat: prices.length > 0 ? Math.min(...prices) : 0,
      gia_cao_nhat: prices.length > 0 ? Math.max(...prices) : 0,
      gia_theo_gio_thap_nhat: hourlyPrices.length > 0 ? Math.min(...hourlyPrices) : null,
      diem_danh_gia: avgRating,
      so_luot_danh_gia: reviewCount,
      tien_ich: h.khach_san_tien_ich.map((x) => x.tien_ich.ten_tienich),
    };
  });

  if (useVector) {
    const sorted = [...results].sort(
      (a, b) =>
        b._rank_score - a._rank_score ||
        b.diem_danh_gia - a.diem_danh_gia ||
        b.id_khachsan - a.id_khachsan
    );
    const aboveThreshold = sorted.filter((r) => r.similarity_score >= Number(minSimilarity));
    // Nếu câu hỏi đời thường / tiếng lóng khiến điểm cosin hơi thấp hơn ngưỡng nhưng đã khớp bộ lọc giá/ngày/số khách,
    // vẫn giữ top kết quả phù hợp nhất thay vì trả danh sách rỗng
    results = aboveThreshold.length > 0 ? aboveThreshold : sorted;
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
        Number(b.gan_vi_tri_nguoi_dung) - Number(a.gan_vi_tri_nguoi_dung) ||
        b.diem_danh_gia - a.diem_danh_gia ||
        (b.hang_sao || 0) - (a.hang_sao || 0) ||
        b.id_khachsan - a.id_khachsan
    );
  }

  return {
    mode: searchMode,
    extracted_filters: filters,
    hotels: results.slice(0, maxResults).map(({ _rank_score, ...clean }) => clean),
  };
};

module.exports = {
  ensureEmbeddingColumn,
  computeCosineSimilarity,
  buildHotelSemanticText,
  syncSingleHotelEmbedding,
  triggerHotelEmbeddingSyncAsync,
  syncAllHotelEmbeddings,
  extractFiltersFromNaturalQuery,
  runSemanticHotelSearch,
};
