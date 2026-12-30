const { prisma } = require('../../shared/config/prisma');
const { toSlug } = require('../../shared/utils/helpers');

// ============================================
// ĐỊA ĐIỂM (dia_diem)
// ============================================

/**
 * GET /api/categories/locations
 * Lọc địa điểm theo tinh_thanh hoặc từ khóa tìm kiếm (kèm số lượng khách sạn đã duyệt).
 */
const listLocations = async (req, res, next) => {
  try {
    const { tinh_thanh, keyword } = req.query;
    const where = {};

    if (tinh_thanh) {
      where.tinh_thanh = { contains: String(tinh_thanh).trim(), mode: 'insensitive' };
    }
    if (keyword) {
      const kw = String(keyword).trim();
      where.OR = [
        { tinh_thanh: { contains: kw, mode: 'insensitive' } },
        { quan_huyen: { contains: kw, mode: 'insensitive' } },
        { slug: { contains: kw, mode: 'insensitive' } },
      ];
    }

    const rows = await prisma.dia_diem.findMany({
      where,
      include: {
        _count: {
          select: {
            khach_san: { where: { trang_thai_duyet: 'DA_DUYET' } },
          },
        },
      },
      orderBy: [{ tinh_thanh: 'asc' }, { quan_huyen: 'asc' }],
    });

    return res.status(200).json({
      success: true,
      data: rows.map((r) => ({
        id_diadiem: Number(r.id_diadiem),
        tinh_thanh: r.tinh_thanh,
        quan_huyen: r.quan_huyen,
        slug: r.slug,
        so_khach_san: r._count.khach_san,
      })),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/categories/locations (Admin)
 */
const createLocation = async (req, res, next) => {
  try {
    const { tinh_thanh, quan_huyen, slug } = req.body;
    if (!String(tinh_thanh || '').trim() || !String(quan_huyen || '').trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập đầy đủ Tỉnh/Thành phố và Quận/Huyện.',
      });
    }

    const finalSlug = String(slug || '').trim() || toSlug(`${tinh_thanh}-${quan_huyen}`);
    const created = await prisma.dia_diem.create({
      data: {
        tinh_thanh: String(tinh_thanh).trim(),
        quan_huyen: String(quan_huyen).trim(),
        slug: finalSlug,
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Thêm địa điểm thành công.',
      data: { ...created, id_diadiem: Number(created.id_diadiem) },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PUT /api/categories/locations/:id (Admin)
 */
const updateLocation = async (req, res, next) => {
  try {
    const locationId = BigInt(req.params.id);
    const { tinh_thanh, quan_huyen, slug } = req.body;

    const current = await prisma.dia_diem.findUnique({ where: { id_diadiem: locationId } });
    if (!current) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy địa điểm.' });
    }

    const nextTinh = tinh_thanh !== undefined ? String(tinh_thanh).trim() : current.tinh_thanh;
    const nextQuan = quan_huyen !== undefined ? String(quan_huyen).trim() : current.quan_huyen;
    const nextSlug =
      slug !== undefined
        ? String(slug).trim() || toSlug(`${nextTinh}-${nextQuan}`)
        : current.slug;

    const updated = await prisma.dia_diem.update({
      where: { id_diadiem: locationId },
      data: { tinh_thanh: nextTinh, quan_huyen: nextQuan, slug: nextSlug },
    });

    return res.status(200).json({
      success: true,
      message: 'Cập nhật địa điểm thành công.',
      data: { ...updated, id_diadiem: Number(updated.id_diadiem) },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/categories/locations/:id (Admin)
 */
const deleteLocation = async (req, res, next) => {
  try {
    const locationId = BigInt(req.params.id);
    const existing = await prisma.dia_diem.findUnique({
      where: { id_diadiem: locationId },
      select: { id_diadiem: true },
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy địa điểm.' });
    }

    await prisma.dia_diem.delete({ where: { id_diadiem: locationId } });
    return res.status(200).json({
      success: true,
      message: 'Xóa địa điểm thành công.',
    });
  } catch (error) {
    return next(error);
  }
};

// ============================================
// TIỆN ÍCH (tien_ich)
// ============================================

/**
 * GET /api/categories/amenities
 */
const listAmenities = async (req, res, next) => {
  try {
    const { loai_tienich, keyword } = req.query;
    const where = {};

    if (loai_tienich) {
      where.loai_tienich = { equals: String(loai_tienich).trim(), mode: 'insensitive' };
    }
    if (keyword) {
      where.ten_tienich = { contains: String(keyword).trim(), mode: 'insensitive' };
    }

    const rows = await prisma.tien_ich.findMany({
      where,
      orderBy: [{ loai_tienich: 'asc' }, { ten_tienich: 'asc' }],
    });

    return res.status(200).json({
      success: true,
      data: rows.map((r) => ({ ...r, id_tienich: Number(r.id_tienich) })),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/categories/amenities (Admin)
 */
const createAmenity = async (req, res, next) => {
  try {
    const { ten_tienich, loai_tienich, icon = null } = req.body;
    if (!String(ten_tienich || '').trim() || !String(loai_tienich || '').trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập đầy đủ ten_tienich và loai_tienich.',
      });
    }

    const created = await prisma.tien_ich.create({
      data: {
        ten_tienich: String(ten_tienich).trim(),
        loai_tienich: String(loai_tienich).trim(),
        icon,
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Thêm tiện ích thành công.',
      data: { ...created, id_tienich: Number(created.id_tienich) },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PUT /api/categories/amenities/:id (Admin)
 */
const updateAmenity = async (req, res, next) => {
  try {
    const amenityId = BigInt(req.params.id);
    const { ten_tienich, loai_tienich, icon } = req.body;

    const current = await prisma.tien_ich.findUnique({ where: { id_tienich: amenityId } });
    if (!current) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tiện ích.' });
    }

    const updated = await prisma.tien_ich.update({
      where: { id_tienich: amenityId },
      data: {
        ten_tienich: ten_tienich !== undefined ? String(ten_tienich).trim() : current.ten_tienich,
        loai_tienich: loai_tienich !== undefined ? String(loai_tienich).trim() : current.loai_tienich,
        icon: icon !== undefined ? icon : current.icon,
      },
    });

    return res.status(200).json({
      success: true,
      message: 'Cập nhật tiện ích thành công.',
      data: { ...updated, id_tienich: Number(updated.id_tienich) },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/categories/amenities/:id (Admin)
 */
const deleteAmenity = async (req, res, next) => {
  try {
    const amenityId = BigInt(req.params.id);
    const existing = await prisma.tien_ich.findUnique({
      where: { id_tienich: amenityId },
      select: { id_tienich: true },
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tiện ích.' });
    }

    await prisma.tien_ich.delete({ where: { id_tienich: amenityId } });
    return res.status(200).json({
      success: true,
      message: 'Xóa tiện ích thành công.',
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  listLocations,
  createLocation,
  updateLocation,
  deleteLocation,
  listAmenities,
  createAmenity,
  updateAmenity,
  deleteAmenity,
};
