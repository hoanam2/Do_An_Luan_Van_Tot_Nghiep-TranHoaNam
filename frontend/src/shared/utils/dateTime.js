import dayjs from 'dayjs';

export const DEFAULT_HOURLY_OPEN_HOUR = 8; // 08:00
export const DEFAULT_HOURLY_CLOSE_HOUR = 22; // 22:00

export const HOURLY_START_SLOTS = [
  '06:00', '06:30', '07:00', '07:30', '08:00', '08:30',
  '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
  '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
  '18:00', '18:30', '19:00', '19:30', '20:00', '20:30',
  '21:00', '21:30', '22:00',
];

export const HOURLY_DURATION_OPTIONS = [1, 2, 3, 4, 6, 8];

export const toLocalDateStr = (d = new Date()) => {
  const parsed = dayjs(d);
  return parsed.isValid() ? parsed.format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD');
};

export const getTodayDateStr = () => dayjs().format('YYYY-MM-DD');

export const getNextDayStr = (dateStr, offsetDays = 1) => {
  const base = dateStr ? dayjs(dateStr) : dayjs();
  if (!base.isValid()) return getTodayDateStr();
  return base.add(offsetDays, 'day').format('YYYY-MM-DD');
};

export const getDefaultDates = () => ({
  checkIn: dayjs().format('YYYY-MM-DD'),
});

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const parsed = dayjs(dateStr);
  if (!parsed.isValid()) return String(dateStr).slice(0, 10);
  return parsed.format('DD/MM/YYYY');
};

export const formatDayMonth = (dateStr) => {
  if (!dateStr) return '--/--';
  const parsed = dayjs(dateStr);
  if (!parsed.isValid()) return String(dateStr).slice(0, 10);
  return parsed.format('DD/MM');
};

export const getDefaultHourlySlot = (
  openHour = DEFAULT_HOURLY_OPEN_HOUR,
  closeHour = DEFAULT_HOURLY_CLOSE_HOUR
) => {
  const openMins = openHour * 60;
  const closeMins = closeHour * 60;
  const now = dayjs();
  const totalMins = now.hour() * 60 + now.minute();
  const roundedMins = Math.ceil((totalMins + 15) / 30) * 30;
  const effectiveStart = Math.max(openMins, roundedMins);
  if (effectiveStart + 2 * 60 <= closeMins) {
    const h = Math.floor(effectiveStart / 60);
    const m = effectiveStart % 60;
    return {
      date: now.format('YYYY-MM-DD'),
      startTime: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`,
      hours: 2,
    };
  }
  return {
    date: now.add(1, 'day').format('YYYY-MM-DD'),
    startTime: `${String(openHour).padStart(2, '0')}:00`,
    hours: 2,
  };
};

export const isHourlySlotOutsideHours = (
  startTime,
  openHour = DEFAULT_HOURLY_OPEN_HOUR,
  closeHour = DEFAULT_HOURLY_CLOSE_HOUR
) => {
  const [h = 9, m = 0] = String(startTime || '09:00').split(':').map(Number);
  const startMinutes = h * 60 + m;
  return startMinutes < openHour * 60 || startMinutes + 60 > closeHour * 60;
};

export const computeHourlyCheckoutTime = (
  startTime,
  hours,
  openHour = DEFAULT_HOURLY_OPEN_HOUR,
  closeHour = DEFAULT_HOURLY_CLOSE_HOUR
) => {
  const [h = 9, m = 0] = String(startTime || '09:00').split(':').map(Number);
  const startMinutes = h * 60 + m;
  const endMinutes = startMinutes + (Number(hours) || 2) * 60;
  if (startMinutes < openHour * 60 || endMinutes > closeHour * 60) {
    return null;
  }
  const endH = Math.floor(endMinutes / 60);
  const endM = endMinutes % 60;
  return `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;
};

export const isHourlySlotInPast = (dateStr, startTime) => {
  const todayStr = getTodayDateStr();
  if (!dateStr || dateStr < todayStr) return true;
  if (dateStr > todayStr) return false;
  const [h = 0, m = 0] = String(startTime || '00:00').split(':').map(Number);
  const slotTime = dayjs(`${dateStr} ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
  return slotTime.isBefore(dayjs());
};

/**
 * Tính số đêm giữa checkIn và checkOut bằng dayjs (trả về >= 0).
 */
export const calculateNights = (checkInStr, checkOutStr) => {
  if (!checkInStr || !checkOutStr) return 0;
  const start = dayjs(checkInStr).startOf('day');
  const end = dayjs(checkOutStr).startOf('day');
  if (!start.isValid() || !end.isValid()) return 0;
  const diff = end.diff(start, 'day');
  return diff > 0 ? diff : 0;
};
