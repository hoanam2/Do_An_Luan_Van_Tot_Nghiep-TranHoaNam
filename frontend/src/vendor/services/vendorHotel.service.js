/**
 * Lớp xử lý nghiệp vụ & gọi API (Business Logic / Service Layer)
 * cho luồng Quản lý Khách sạn & Loại phòng của Nhà cung cấp.
 */
import imageCompression from 'browser-image-compression';
import apiClient from '../../shared/api/client';
import { saveCustomHotelImages } from '../../shared/utils/format';
import { buildRoomDescription } from '../../shared/utils/roomFeatures';
import {
  clampFloor,
  clampRoomCount,
  parseRoomNumbersInput,
} from '../validators/vendorHotel.validator.js';

export function generateRoomNumbers(floor, count) {
  const safeFloor = clampFloor(floor);
  const safeCount = clampRoomCount(count);
  return Array.from(
    { length: safeCount },
    (_, i) => `${safeFloor}${String(i + 1).padStart(2, '0')}`
  ).join(', ');
}

export function createEmptyRoomType(floor = 1, count = 3) {
  const safeFloor = clampFloor(floor);
  const safeCount = clampRoomCount(count);
  return {
    ten_loaiphong: '',
    suc_chua: '2',
    gia_moi_dem: '',
    gia_theo_gio: '',
    tang: String(safeFloor),
    so_luong_phong: safeCount,
    danh_sach_phong: generateRoomNumbers(safeFloor, safeCount),
    tien_ich_phong: ['Máy lạnh', 'Smart TV / Netflix'],
    mo_ta_lp: '',
    images: [],
    imageUrlInput: '',
    imageLabelInput: 'Phòng ngủ',
  };
}

export async function compressImageFile(file) {
  const compressed = await imageCompression(file, {
    maxSizeMB: 0.45,
    maxWidthOrHeight: 900,
    useWebWorker: true,
    initialQuality: 0.78,
  });
  return imageCompression.getDataUrlFromFile(compressed);
}

export async function fetchHotelMeta() {
  const [locRes, amRes] = await Promise.all([
    apiClient.get('/categories/locations'),
    apiClient.get('/categories/amenities'),
  ]);

  const locations = locRes.data?.data || [];
  const amenities = amRes.data?.data || [];
  const hcmFirst = locations.find((l) =>
    String(l.tinh_thanh || '').toLowerCase().includes('hồ chí minh')
  );
  const defaultLocationId = locations.length > 0
    ? String((hcmFirst || locations[0]).id_diadiem)
    : '';

  return { locations, amenities, defaultLocationId };
}

export async function createHotelWithRooms({ form, validRoomTypes, roomTypes, coverImage }) {
  const res = await apiClient.post('/hotels', {
    ten_khachsan: form.ten_khachsan.trim(),
    id_diadiem: Number(form.id_diadiem),
    dia_chi: form.dia_chi.trim(),
    loai_hinh: form.loai_hinh,
    hang_sao: null,
    cho_phep_dat_theo_gio: Boolean(form.cho_phep_dat_theo_gio),
    mo_ta: form.mo_ta.trim(),
    tien_ich_ids: form.tien_ich_ids,
  });

  const createdId = res.data?.data?.id_khachsan;
  const allRoomImages = roomTypes.flatMap((rt) => (rt.images || []).map((img) => img.url));

  if (createdId && (coverImage || allRoomImages.length > 0)) {
    saveCustomHotelImages(createdId, {
      cover: coverImage,
      roomImages: allRoomImages,
    });
  }

  let totalCreatedTypes = 0;
  let totalCreatedRooms = 0;

  if (createdId && validRoomTypes.length > 0) {
    for (const rt of validRoomTypes) {
      const combinedDesc = buildRoomDescription(rt.tien_ich_phong, rt.mo_ta_lp);

      const rtRes = await apiClient.post(`/hotels/${createdId}/room-types`, {
        ten_loaiphong: rt.ten_loaiphong.trim(),
        suc_chua: Math.max(1, Number(rt.suc_chua) || 2),
        gia_moi_dem: Number(rt.gia_moi_dem),
        gia_theo_gio:
          form.cho_phep_dat_theo_gio && Number(rt.gia_theo_gio) > 0
            ? Number(rt.gia_theo_gio)
            : null,
        dien_tich: null,
        mo_ta_lp: combinedDesc || null,
      });
      totalCreatedTypes += 1;

      const createdTypeId = rtRes.data?.data?.id_loaiphong;
      const roomNames = parseRoomNumbersInput(rt.danh_sach_phong);

      if (createdTypeId && roomNames.length > 0) {
        await apiClient.post(`/rooms/types/${createdTypeId}/rooms`, {
          rooms: roomNames.map((so_phong) => ({
            so_phong,
            tang: Number(rt.tang) > 0 ? Number(rt.tang) : null,
            ghi_chu: rt.ten_loaiphong.trim(),
          })),
        });
        totalCreatedRooms += roomNames.length;
      }
    }
  }

  return { createdId, totalCreatedTypes, totalCreatedRooms };
}

export async function fetchVendorRoomTypeById(roomTypeId) {
  const hotelsRes = await apiClient.get('/vendor/hotels');
  const hotelList = hotelsRes.data?.data || [];

  for (const hotel of hotelList) {
    const rtRes = await apiClient.get(`/hotels/${hotel.id_khachsan}/room-types`);
    const list = rtRes.data?.data || [];
    const match = list.find((item) => String(item.id_loaiphong) === String(roomTypeId));
    if (match) {
      return { roomType: match, hotel };
    }
  }
  return { roomType: null, hotel: null };
}

export async function updateVendorRoomType(roomTypeId, form) {
  const combinedDesc = buildRoomDescription(form.tien_ich_phong, form.mo_ta_them);
  await apiClient.put(`/rooms/types/${roomTypeId}`, {
    ten_loaiphong: form.ten_loaiphong.trim(),
    suc_chua: Math.max(1, Number(form.suc_chua) || 2),
    gia_moi_dem: Number(form.gia_moi_dem),
    gia_theo_gio: form.gia_theo_gio !== '' ? Number(form.gia_theo_gio) : null,
    dien_tich: form.dien_tich ? Number(form.dien_tich) : null,
    mo_ta_lp: combinedDesc || null,
  });
}

/**
 * Tự động sinh danh sách số phòng tiếp nối dựa trên các phòng hiện có & tầng đang chọn.
 * VD: Tầng 1 đã có 101, 102, 103 và cần thêm 3 phòng -> tự động trả về "104, 105, 106".
 */
export function generateNextRoomNumbers(existingRooms = [], floor = 1, count = 1) {
  const safeFloor = clampFloor(floor);
  const safeCount = clampRoomCount(count);
  const existingSet = new Set(
    existingRooms.map((r) => String(r.so_phong || '').trim().toLowerCase())
  );

  // Tìm số phòng dạng số lớn nhất hiện có trên cùng tầng (hoặc bắt đầu bằng số tầng)
  const floorPrefix = String(safeFloor);
  let maxNumOnFloor = safeFloor * 100;
  for (const r of existingRooms) {
    const raw = String(r.so_phong || '').trim();
    if (!/^\d+$/.test(raw)) continue;
    const num = Number(raw);
    const sameFloor =
      Number(r.tang) === safeFloor ||
      (raw.startsWith(floorPrefix) && num >= safeFloor * 100 && num < (safeFloor + 1) * 100);
    if (sameFloor && num > maxNumOnFloor) {
      maxNumOnFloor = num;
    }
  }

  const generated = [];
  let candidate = maxNumOnFloor + 1;
  while (generated.length < safeCount) {
    const label = String(candidate);
    if (!existingSet.has(label.toLowerCase())) {
      generated.push(label);
      existingSet.add(label.toLowerCase());
    }
    candidate += 1;
  }
  return generated.join(', ');
}

export async function createVendorRoomTypeWithRooms(hotelId, form) {
  const combinedDesc = buildRoomDescription(form.tien_ich_phong, form.mo_ta_them);
  const rtRes = await apiClient.post(`/hotels/${hotelId}/room-types`, {
    ten_loaiphong: form.ten_loaiphong.trim(),
    suc_chua: Math.max(1, Number(form.suc_chua) || 2),
    gia_moi_dem: Number(form.gia_moi_dem),
    gia_theo_gio: form.gia_theo_gio !== '' ? Number(form.gia_theo_gio) : null,
    dien_tich: form.dien_tich !== '' && Number(form.dien_tich) > 0 ? Number(form.dien_tich) : null,
    mo_ta_lp: combinedDesc || null,
  });

  const createdRtId = rtRes.data?.data?.id_loaiphong;
  const roomNames = parseRoomNumbersInput(form.danh_sach_phong);
  let createdRoomsCount = 0;

  if (createdRtId && roomNames.length > 0) {
    await apiClient.post(`/rooms/types/${createdRtId}/rooms`, {
      rooms: roomNames.map((so_phong) => ({
        so_phong,
        tang: Number(form.tang) > 0 ? Number(form.tang) : 1,
        ghi_chu: form.ghi_chu_phong?.trim() || form.ten_loaiphong.trim(),
      })),
    });
    createdRoomsCount = roomNames.length;
  }

  return { createdRtId, createdRoomsCount };
}
