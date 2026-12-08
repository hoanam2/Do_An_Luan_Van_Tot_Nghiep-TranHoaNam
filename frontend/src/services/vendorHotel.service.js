/**
 * Lớp xử lý nghiệp vụ & gọi API (Business Logic / Service Layer)
 * cho luồng Quản lý Khách sạn & Loại phòng của Nhà cung cấp.
 */
import apiClient from '../api/client';
import { saveCustomHotelImages } from '../utils/format';
import { buildRoomDescription } from '../utils/roomFeatures';
import {
  clampFloor,
  clampRoomCount,
  parseRoomNumbersInput,
} from '../validators/vendorHotel.validator';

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

export function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 900;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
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
    dien_tich: null,
    mo_ta_lp: combinedDesc || null,
  });
}
