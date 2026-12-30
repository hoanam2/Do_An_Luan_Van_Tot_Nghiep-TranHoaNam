const { prisma } = require('../config/prisma');
const { generateText } = require('../config/gemini');
const aiService = require('../services/ai.service.js');
const { assertHotelOwnership } = require('../../vendor/controllers/hotel.controller.js');
const { validateDateRange } = require('../utils/helpers');

const syncAllEmbeddings = async (req, res, next) => {
  try {
    const onlyMissing = Boolean(req.body?.only_missing);
    const report = await aiService.syncAllHotelEmbeddings({ onlyMissing });

    return res.status(200).json({
      success: true,
      message: `Đã đồng bộ vector embedding cho ${report.synced_count}/${report.total_candidates} khách sạn.`,
      data: report,
    });
  } catch (error) {
    return next(error);
  }
};

const syncHotelEmbedding = async (req, res, next) => {
  try {
    const hotelId = Number(req.params.id);
    await assertHotelOwnership(hotelId, req.user);

    const synced = await aiService.syncSingleHotelEmbedding(hotelId);
    return res.status(200).json({
      success: true,
      message: 'Cập nhật vector embedding cho khách sạn thành công.',
      data: synced,
    });
  } catch (error) {
    return next(error);
  }
};

const semanticSearch = async (req, res, next) => {
  try {
    const queryText = String(req.body.query || '').trim();
    if (!queryText) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập nội dung tìm kiếm (query).',
      });
    }

    const {
      limit = 8,
      min_similarity = 0.25,
      checkIn = null,
      checkOut = null,
      ngay_nhan_phong = null,
      ngay_tra_phong = null,
      tinh_thanh,
      hang_sao_min,
      min_price,
      max_price,
      so_khach,
      user_city = null,
    } = req.body;

    const resolvedCheckIn = String(checkIn || ngay_nhan_phong || '').trim() || null;
    const resolvedCheckOut = String(checkOut || ngay_tra_phong || '').trim() || null;

    if (resolvedCheckIn || resolvedCheckOut) {
      const dateErr = validateDateRange(resolvedCheckIn, resolvedCheckOut, { forbidPast: true });
      if (dateErr) {
        return res.status(400).json({
          success: false,
          message: dateErr,
        });
      }
    }

    const searchResult = await aiService.runSemanticHotelSearch({
      queryText,
      limit,
      minSimilarity: min_similarity,
      ngay_nhan_phong: resolvedCheckIn,
      ngay_tra_phong: resolvedCheckOut,
      userCity: String(user_city || '').trim() || null,
      overrideFilters: { tinh_thanh, hang_sao_min, min_price, max_price, so_khach },
    });

    return res.status(200).json({
      success: true,
      mode: searchResult.mode,
      extracted_filters: searchResult.extracted_filters,
      total: searchResult.hotels.length,
      data: searchResult.hotels,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/ai/hotels/:id/similar
 */
const getSimilarHotels = async (req, res, next) => {
  try {
    const hotelId = BigInt(req.params.id);
    const limit = Math.min(12, Math.max(1, Number(req.query.limit) || 4));

    const target = await prisma.khach_san.findUnique({
      where: { id_khachsan: hotelId },
      select: { id_khachsan: true, ten_khachsan: true, id_diadiem: true, hang_sao: true, embedding: true },
    });

    if (!target) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy khách sạn.' });
    }

    const candidates = await prisma.khach_san.findMany({
      where: {
        id_khachsan: { not: hotelId },
        trang_thai_duyet: 'DA_DUYET',
      },
      include: {
        dia_diem: true,
        loai_phong: { select: { gia_moi_dem: true } },
        danh_gia: { where: { trang_thai_duyet: 'HIEN_THI' }, select: { so_sao: true } },
      },
    });

    const hasTargetEmbedding = Array.isArray(target.embedding) && target.embedding.length > 0;
    const formatCandidate = (h, sim = 0) => {
      const prices = h.loai_phong.map((lp) => Number(lp.gia_moi_dem));
      const revCount = h.danh_gia.length;
      const avgRating =
        revCount > 0
          ? Math.round((h.danh_gia.reduce((s, r) => s + r.so_sao, 0) / revCount) * 100) / 100
          : 0;
      return {
        id_khachsan: Number(h.id_khachsan),
        ten_khachsan: h.ten_khachsan,
        dia_chi: h.dia_chi,
        hang_sao: h.hang_sao,
        tinh_thanh: h.dia_diem.tinh_thanh,
        quan_huyen: h.dia_diem.quan_huyen,
        gia_thap_nhat: prices.length > 0 ? Math.min(...prices) : 0,
        diem_danh_gia: avgRating,
        ...(hasTargetEmbedding ? { similarity_score: sim } : {}),
      };
    };

    if (hasTargetEmbedding) {
      const withVectors = candidates
        .filter((h) => Array.isArray(h.embedding) && h.embedding.length === target.embedding.length)
        .map((h) => {
          const sim = aiService.computeCosineSimilarity(h.embedding, target.embedding);
          return formatCandidate(h, Math.round(sim * 10000) / 10000);
        })
        .sort((a, b) => b.similarity_score - a.similarity_score || b.diem_danh_gia - a.diem_danh_gia)
        .slice(0, limit);

      if (withVectors.length > 0) {
        return res.status(200).json({
          success: true,
          mode: 'COSINE_SIMILARITY',
          data: withVectors,
        });
      }
    }

    const fallback = candidates
      .map((h) => ({
        row: formatCandidate(h),
        sameLoc: h.id_diadiem === target.id_diadiem ? 1 : 0,
        starDiff: Math.abs((h.hang_sao || 3) - (target.hang_sao || 3)),
      }))
      .sort(
        (a, b) =>
          b.sameLoc - a.sameLoc ||
          a.starDiff - b.starDiff ||
          b.row.diem_danh_gia - a.row.diem_danh_gia
      )
      .slice(0, limit)
      .map((x) => x.row);

    return res.status(200).json({
      success: true,
      mode: 'LOCATION_STAR_FALLBACK',
      data: fallback,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/ai/chat
 */
const chatAdvisor = async (req, res, next) => {
  try {
    const message = String(req.body.message || '').trim();
    const history = Array.isArray(req.body.history) ? req.body.history.slice(-6) : [];
    const { ngay_nhan_phong = null, ngay_tra_phong = null } = req.body;

    if (!message) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập nội dung tin nhắn (message).',
      });
    }

    const retrieval = await aiService.runSemanticHotelSearch({
      queryText: message,
      limit: 5,
      minSimilarity: 0.2,
      ngay_nhan_phong,
      ngay_tra_phong,
    });

    const hotelsContext =
      retrieval.hotels.length > 0
        ? retrieval.hotels
            .map(
              (h, idx) =>
                `${idx + 1}. [ID: ${h.id_khachsan}] ${h.ten_khachsan} (${h.hang_sao || 'N/A'} sao) - ${h.quan_huyen}, ${h.tinh_thanh} | Giá từ ${h.gia_thap_nhat.toLocaleString('vi-VN')} VNĐ/đêm | Đánh giá: ${h.diem_danh_gia}/5 (${h.so_luot_danh_gia} lượt) | Tiện ích: ${Array.isArray(h.tien_ich) ? h.tien_ich.join(', ') : 'Chưa cập nhật'} | Mô tả: ${h.mo_ta || 'Không có'}`
            )
            .join('\n')
        : 'Hiện chưa tìm thấy khách sạn nào khớp chính xác tiêu chí trong hệ thống.';

    const conversationContext = history
      .map((item) => `${item.role === 'assistant' ? 'Trợ lý' : 'Khách hàng'}: ${item.text}`)
      .join('\n');

    let reply;
    const hasGeminiKey = Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key'
    );

    if (hasGeminiKey) {
      const prompt = `${conversationContext ? `Lịch sử trò chuyện gần đây:\n${conversationContext}\n\n` : ''}Danh sách khách sạn thực tế truy xuất từ cơ sở dữ liệu StayWithUs:
${hotelsContext}

Câu hỏi hiện tại của khách hàng: "${message}"

Hãy tư vấn ngắn gọn, thân thiện, tiếng Việt tự nhiên, nêu rõ tên khách sạn, hạng sao, khoảng giá và lý do phù hợp. Nếu chưa có khách sạn khớp, hãy gợi ý khách mở rộng tiêu chí (địa điểm, ngân sách hoặc ngày nhận/trả phòng).`;

      reply = await generateText(prompt, {
        systemInstruction:
          'Bạn là trợ lý đặt phòng khách sạn thông minh của hệ thống StayWithUs. Chỉ sử dụng thông tin khách sạn có trong dữ liệu được cung cấp, tuyệt đối không bịa ra khách sạn hoặc giá phòng không tồn tại.',
        temperature: 0.5,
      });
    } else {
      reply =
        retrieval.hotels.length > 0
          ? `Tôi tìm thấy ${retrieval.hotels.length} khách sạn phù hợp với yêu cầu của bạn: ${retrieval.hotels.map((h) => `${h.ten_khachsan} (từ ${h.gia_thap_nhat.toLocaleString('vi-VN')} VNĐ/đêm)`).join(', ')}. (Hãy cấu hình GEMINI_API_KEY trong .env để bật hội thoại tư vấn AI chi tiết).`
          : 'Hiện chưa tìm thấy khách sạn phù hợp với tiêu chí của bạn. Hãy thử thay đổi địa điểm hoặc khoảng giá nhé!';
    }

    return res.status(200).json({
      success: true,
      data: {
        reply,
        search_mode: retrieval.mode,
        extracted_filters: retrieval.extracted_filters,
        suggested_hotels: retrieval.hotels,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/ai/hotels/:id/review-summary
 */
const summarizeHotelReviews = async (req, res, next) => {
  try {
    const hotelId = Number(req.params.id);
    const hotelBigId = BigInt(hotelId);

    const [hotel, reviews] = await Promise.all([
      prisma.khach_san.findUnique({
        where: { id_khachsan: hotelBigId },
        select: { id_khachsan: true, ten_khachsan: true },
      }),
      prisma.danh_gia.findMany({
        where: {
          id_khachsan: hotelBigId,
          trang_thai_duyet: { equals: 'HIEN_THI', mode: 'insensitive' },
          noi_dung: { not: null },
        },
        select: { so_sao: true, noi_dung: true },
        orderBy: { id_danhgia: 'desc' },
        take: 30,
      }),
    ]);

    if (!hotel) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy khách sạn.' });
    }

    const nonEmptyReviews = reviews.filter((r) => String(r.noi_dung || '').trim() !== '');
    if (nonEmptyReviews.length === 0) {
      return res.status(200).json({
        success: true,
        data: {
          id_khachsan: hotelId,
          so_danh_gia_phan_tich: 0,
          tom_tat: 'Khách sạn hiện chưa có đánh giá dạng văn bản nào để tóm tắt.',
          diem_noi_bat: [],
          diem_can_cai_thien: [],
          phu_hop_voi: [],
          cam_xuc_tong_the: 'TRUNG_TINH',
        },
      });
    }

    const reviewsText = nonEmptyReviews
      .map((r, idx) => `${idx + 1}. (${r.so_sao}/5 sao): ${r.noi_dung}`)
      .join('\n');

    const prompt = `Hãy phân tích và tóm tắt các đánh giá sau của khách sạn "${hotel.ten_khachsan}" và trả về JSON đúng cấu trúc:
{
  "tom_tat": "Đoạn tóm tắt tổng quan 2-3 câu bằng tiếng Việt",
  "diem_noi_bat": ["Ưu điểm 1", "Ưu điểm 2"],
  "diem_can_cai_thien": ["Nhược điểm 1"],
  "phu_hop_voi": ["Gia đình", "Cặp đôi", "Công tác"],
  "cam_xuc_tong_the": "TICH_CUC" | "TRUNG_TINH" | "TIEU_CUC"
}

Danh sách đánh giá:
${reviewsText}`;

    const rawJson = await generateText(prompt, {
      temperature: 0.3,
      responseMimeType: 'application/json',
    });

    const summary = JSON.parse(rawJson);
    return res.status(200).json({
      success: true,
      data: {
        id_khachsan: hotelId,
        ten_khachsan: hotel.ten_khachsan,
        so_danh_gia_phan_tich: nonEmptyReviews.length,
        ...summary,
      },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  syncAllEmbeddings,
  syncHotelEmbedding,
  semanticSearch,
  getSimilarHotels,
  chatAdvisor,
  summarizeHotelReviews,
};
