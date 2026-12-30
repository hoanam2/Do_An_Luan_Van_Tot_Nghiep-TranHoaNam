import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Clock, LogIn, LogOut, Moon, Sun } from 'lucide-react';
import useClickOutside from '../hooks/useClickOutside';
import {
  calculateNights,
  computeHourlyCheckoutTime,
  DEFAULT_HOURLY_CLOSE_HOUR,
  DEFAULT_HOURLY_OPEN_HOUR,
  formatDayMonth,
  getNextDayStr,
  getTodayDateStr,
  HOURLY_DURATION_OPTIONS,
  HOURLY_START_SLOTS,
  isHourlySlotInPast,
  isHourlySlotOutsideHours,
  toLocalDateStr,
} from '../utils/format';

const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const NIGHT_QUICK_OPTIONS = [1, 2, 3, 5];
const OVERNIGHT_DAY_SLOTS = [
  '14:00', '14:30', '15:00', '15:30', '16:00', '16:30',
  '17:00', '17:30', '18:00', '18:30', '19:00', '19:30', '20:00', '20:30',
];
const OVERNIGHT_NIGHT_SLOTS = ['21:00', '21:30', '22:00', '22:30', '23:00', '23:30'];
const ALL_OVERNIGHT_SLOTS = [...OVERNIGHT_DAY_SLOTS, ...OVERNIGHT_NIGHT_SLOTS];

const pickValidOvernightSlot = (dateStr, preferred = '14:00') => {
  if (preferred && !isHourlySlotInPast(dateStr, preferred)) return preferred;
  return ALL_OVERNIGHT_SLOTS.find((s) => !isHourlySlotInPast(dateStr, s)) || '';
};

/**
 * Bộ chọn ngày & giờ lưu trú dạng Popover 2 cột chuẩn Go2Joy (tông StayWithUs Emerald-Teal):
 * - Cột trái: Lịch tháng tương tác, khóa hoàn toàn ngày trong quá khứ (< hôm nay).
 * - Cột phải: Chọn Giờ nhận phòng (cuộn ngang) + Thời lượng lưu trú (1h, 2h, 3h, 4h, 6h, 8h)
 *   hoặc chọn nhanh số đêm (Qua đêm) + tóm tắt Giờ trả phòng & nút Áp dụng.
 */
export default function BookingTimePicker({
  bookingMode = 'THEO_DEM',
  checkIn,
  checkOut,
  hourlyDate,
  hourlyStart,
  hourlyHours,
  onApply,
  align = 'right',
  allowAny = false,
  openHour = DEFAULT_HOURLY_OPEN_HOUR,
  closeHour = DEFAULT_HOURLY_CLOSE_HOUR,
}) {
  const openLabel = `${String(openHour).padStart(2, '0')}:00`;
  const closeLabel = `${String(closeHour).padStart(2, '0')}:00`;
  const todayStr = getTodayDateStr();
  const wrapRef = useRef(null);
  const timeRailRef = useRef(null);
  const durRailRef = useRef(null);

  const [open, setOpen] = useState(false);

  // Draft state bên trong popover (chỉ commit khi bấm "Áp dụng")
  const [draftCheckIn, setDraftCheckIn] = useState(checkIn || todayStr);
  const [draftCheckOut, setDraftCheckOut] = useState(checkOut || getNextDayStr(todayStr, 1));
  const [draftHourlyDate, setDraftHourlyDate] = useState(hourlyDate || todayStr);
  const [draftStartTime, setDraftStartTime] = useState(hourlyStart || '09:00');
  const [draftHours, setDraftHours] = useState(Number(hourlyHours) || 2);
  const [overnightCheckInTime, setOvernightCheckInTime] = useState(() =>
    pickValidOvernightSlot(checkIn || todayStr, '14:00')
  );
  const [selectingOut, setSelectingOut] = useState(false);

  const initialMonthDate = useMemo(() => {
    const baseStr = bookingMode === 'THEO_GIO' ? hourlyDate || todayStr : checkIn || todayStr;
    const d = new Date(`${baseStr}T00:00:00`);
    return Number.isNaN(d.getTime()) ? new Date() : new Date(d.getFullYear(), d.getMonth(), 1);
  }, [bookingMode, checkIn, hourlyDate, todayStr]);

  const [viewYear, setViewYear] = useState(initialMonthDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialMonthDate.getMonth());

  // Đồng bộ draft mỗi khi mở popover hoặc props thay đổi
  useEffect(() => {
    const nextIn = checkIn || todayStr;
    setDraftCheckIn(nextIn);
    setDraftCheckOut(checkOut || getNextDayStr(nextIn, 1));
    setDraftHourlyDate(hourlyDate || todayStr);
    setDraftStartTime(hourlyStart || '09:00');
    setDraftHours(Number(hourlyHours) || 2);
    setOvernightCheckInTime((prev) => pickValidOvernightSlot(nextIn, prev || '14:00'));
    setSelectingOut(false);
  }, [checkIn, checkOut, hourlyDate, hourlyStart, hourlyHours, bookingMode, open, todayStr]);

  const closePicker = useCallback(() => setOpen(false), []);
  useClickOutside(wrapRef, closePicker, open);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startOffset = firstDay.getDay(); // 0 = Sunday
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthLast = new Date(viewYear, viewMonth, 0).getDate();

    const cells = [];
    for (let i = startOffset - 1; i >= 0; i -= 1) {
      const d = new Date(viewYear, viewMonth - 1, prevMonthLast - i);
      cells.push({ dateStr: toLocalDateStr(d), day: d.getDate(), outside: true });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const d = new Date(viewYear, viewMonth, day);
      cells.push({ dateStr: toLocalDateStr(d), day, outside: false });
    }
    while (cells.length < 42) {
      const nextDayNum = cells.length - (startOffset + daysInMonth) + 1;
      const d = new Date(viewYear, viewMonth + 1, nextDayNum);
      cells.push({ dateStr: toLocalDateStr(d), day: d.getDate(), outside: true });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const nowDate = new Date();
  const canGoPrevMonth =
    viewYear > nowDate.getFullYear() ||
    (viewYear === nowDate.getFullYear() && viewMonth > nowDate.getMonth());

  const handlePrevMonth = () => {
    if (!canGoPrevMonth) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleDayClick = (dateStr) => {
    if (dateStr < todayStr) return;

    if (bookingMode === 'THEO_GIO') {
      setDraftHourlyDate(dateStr);
      if (
        isHourlySlotInPast(dateStr, draftStartTime) ||
        isHourlySlotOutsideHours(draftStartTime, openHour, closeHour)
      ) {
        const firstValid = HOURLY_START_SLOTS.find(
          (s) =>
            !isHourlySlotInPast(dateStr, s) &&
            !isHourlySlotOutsideHours(s, openHour, closeHour)
        );
        if (firstValid) setDraftStartTime(firstValid);
      }
      return;
    }

    // Chế độ THEO_DEM: chọn khoảng Nhận -> Trả
    if (!selectingOut || dateStr <= draftCheckIn) {
      setDraftCheckIn(dateStr);
      setDraftCheckOut(getNextDayStr(dateStr, 1));
      setOvernightCheckInTime((prev) => pickValidOvernightSlot(dateStr, prev || '14:00'));
      setSelectingOut(true);
    } else {
      setDraftCheckOut(dateStr);
      setSelectingOut(false);
    }
  };

  const scrollRail = (ref, dir) => {
    if (!ref.current) return;
    ref.current.scrollBy({ left: dir === 'left' ? -150 : 150, behavior: 'smooth' });
  };

  const draftEndTime = computeHourlyCheckoutTime(draftStartTime, draftHours, openHour, closeHour);
  const draftNights = useMemo(
    () => Math.max(1, calculateNights(draftCheckIn, draftCheckOut)),
    [draftCheckIn, draftCheckOut]
  );

  const appliedEndTime = computeHourlyCheckoutTime(hourlyStart, hourlyHours, openHour, closeHour);

  const isOvernightSlotInvalid =
    bookingMode !== 'THEO_GIO' &&
    (!overnightCheckInTime || isHourlySlotInPast(draftCheckIn, overnightCheckInTime));

  const renderOvernightSlotBtn = (slot) => {
    const past = isHourlySlotInPast(draftCheckIn, slot);
    return (
      <button
        key={slot}
        type="button"
        disabled={past}
        title={past ? 'Khung giờ này đã trôi qua' : `Nhận phòng lúc ${slot}`}
        className={`btp-pill ${overnightCheckInTime === slot && !past ? 'active' : ''}`}
        onClick={() => setOvernightCheckInTime(slot)}
      >
        {slot}
      </button>
    );
  };

  const handleApplyClick = () => {
    if (bookingMode === 'THEO_GIO') {
      if (
        isHourlySlotInPast(draftHourlyDate, draftStartTime) ||
        isHourlySlotOutsideHours(draftStartTime, openHour, closeHour) ||
        !draftEndTime
      ) {
        return;
      }
      onApply?.({
        bookingMode: 'THEO_GIO',
        hourlyDate: draftHourlyDate,
        hourlyStart: draftStartTime,
        hourlyHours: draftHours,
      });
    } else {
      if (isOvernightSlotInvalid) return;
      onApply?.({
        bookingMode: 'THEO_DEM',
        checkIn: draftCheckIn,
        checkOut: draftCheckOut > draftCheckIn ? draftCheckOut : getNextDayStr(draftCheckIn, 1),
      });
    }
    setOpen(false);
  };

  const isAnyDate =
    allowAny &&
    (bookingMode === 'THEO_GIO' ? !hourlyDate : !checkIn || !checkOut);

  return (
    <div className="btp-wrap" ref={wrapRef}>
      {/* Ô hiển thị Nhận phòng | Trả phòng (hỗ trợ chế độ Bất kỳ khi allowAny=true) */}
      <button
        type="button"
        className={`btp-trigger ${open ? 'active' : ''}`}
        onClick={() => setOpen((v) => !v)}
      >
        <div className="btp-trigger-col">
          <span className="btp-trigger-lbl">Nhận phòng</span>
          <strong className="btp-trigger-val">
            {isAnyDate
              ? 'Bất kỳ'
              : bookingMode === 'THEO_GIO'
              ? `${hourlyStart}, ${formatDayMonth(hourlyDate)}`
              : `${overnightCheckInTime}, ${formatDayMonth(checkIn)}`}
          </strong>
        </div>
        <span className="btp-trigger-sep" />
        <div className="btp-trigger-col">
          <span className="btp-trigger-lbl">Trả phòng</span>
          <strong className="btp-trigger-val">
            {isAnyDate
              ? 'Bất kỳ'
              : bookingMode === 'THEO_GIO'
              ? `${appliedEndTime || '--:--'}, ${formatDayMonth(hourlyDate)}`
              : `12:00, ${formatDayMonth(checkOut)}`}
          </strong>
        </div>
      </button>

      {/* Popover 2 cột: Lịch tháng (trái) + Giờ nhận & Thời lượng (phải) */}
      {open && (
        <div className={`btp-popover ${align === 'left' ? 'align-left' : 'align-right'}`}>
          {/* CỘT TRÁI: LỊCH THÁNG */}
          <div className="btp-cal-col">
            <div className="btp-cal-head">
              <strong>
                Tháng {viewMonth + 1}, {viewYear}
              </strong>
              <div className="btp-cal-nav">
                <button
                  type="button"
                  className="btp-icon-btn"
                  disabled={!canGoPrevMonth}
                  onClick={handlePrevMonth}
                  aria-label="Tháng trước"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  className="btp-icon-btn"
                  onClick={handleNextMonth}
                  aria-label="Tháng sau"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            <div className="btp-weekdays">
              {WEEKDAYS.map((w) => (
                <span key={w}>{w}</span>
              ))}
            </div>

            <div className="btp-days-grid">
              {calendarCells.map((cell) => {
                const isPast = cell.dateStr < todayStr;
                const isToday = cell.dateStr === todayStr;
                const isSelectedStart =
                  bookingMode === 'THEO_GIO'
                    ? cell.dateStr === draftHourlyDate
                    : cell.dateStr === draftCheckIn;
                const isSelectedEnd =
                  bookingMode === 'THEO_DEM' && cell.dateStr === draftCheckOut;
                const isInRange =
                  bookingMode === 'THEO_DEM' &&
                  cell.dateStr > draftCheckIn &&
                  cell.dateStr < draftCheckOut;

                return (
                  <button
                    key={cell.dateStr}
                    type="button"
                    disabled={isPast}
                    className={[
                      'btp-day',
                      cell.outside ? 'outside' : '',
                      isPast ? 'past' : '',
                      isToday ? 'today' : '',
                      isSelectedStart || isSelectedEnd ? 'selected' : '',
                      isInRange ? 'in-range' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => handleDayClick(cell.dateStr)}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>
          </div>

          {/* CỘT PHẢI: GIỜ NHẬN PHÒNG & THỜI LƯỢNG */}
          <div className="btp-time-col">
            {bookingMode === 'THEO_GIO' ? (
              <>
                <div className="btp-section">
                  <div className="btp-sec-title">
                    <LogIn size={15} color="#0f766e" /> Giờ nhận phòng
                  </div>
                  <div className="btp-rail-row">
                    <button
                      type="button"
                      className="btp-icon-btn"
                      onClick={() => scrollRail(timeRailRef, 'left')}
                    >
                      <ChevronLeft size={15} />
                    </button>
                    <div className="btp-pill-rail" ref={timeRailRef}>
                      {HOURLY_START_SLOTS.map((slot) => {
                        const past = isHourlySlotInPast(draftHourlyDate, slot);
                        const outside = isHourlySlotOutsideHours(slot, openHour, closeHour);
                        const locked = past || outside;
                        const active = draftStartTime === slot && !locked;
                        return (
                          <button
                            key={slot}
                            type="button"
                            disabled={locked}
                            title={
                              outside
                                ? `Ngoài giờ hoạt động (${openLabel} – ${closeLabel})`
                                : past
                                ? 'Khung giờ đã qua'
                                : `Nhận phòng lúc ${slot}`
                            }
                            className={`btp-pill ${active ? 'active' : ''}`}
                            onClick={() => {
                              setDraftStartTime(slot);
                              if (!computeHourlyCheckoutTime(slot, draftHours, openHour, closeHour)) {
                                const fallbackDur = HOURLY_DURATION_OPTIONS.find((h) =>
                                  Boolean(computeHourlyCheckoutTime(slot, h, openHour, closeHour))
                                );
                                if (fallbackDur) setDraftHours(fallbackDur);
                              }
                            }}
                          >
                            {slot}
                          </button>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      className="btp-icon-btn"
                      onClick={() => scrollRail(timeRailRef, 'right')}
                    >
                      <ChevronRight size={15} />
                    </button>
                  </div>
                </div>

                <div className="btp-section">
                  <div className="btp-sec-title">
                    <Clock size={15} color="#0f766e" /> Thời lượng lưu trú
                  </div>
                  <div className="btp-rail-row">
                    <button
                      type="button"
                      className="btp-icon-btn"
                      onClick={() => scrollRail(durRailRef, 'left')}
                    >
                      <ChevronLeft size={15} />
                    </button>
                    <div className="btp-pill-rail" ref={durRailRef}>
                      {HOURLY_DURATION_OPTIONS.map((h) => {
                        const valid = Boolean(
                          computeHourlyCheckoutTime(draftStartTime, h, openHour, closeHour)
                        );
                        const active = Number(draftHours) === h;
                        return (
                          <button
                            key={h}
                            type="button"
                            disabled={!valid}
                            title={!valid ? `Vượt quá giờ đóng cửa (${closeLabel})` : `Lưu trú ${h} giờ`}
                            className={`btp-pill ${active ? 'active' : ''}`}
                            onClick={() => setDraftHours(h)}
                          >
                            {h} giờ
                          </button>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      className="btp-icon-btn"
                      onClick={() => scrollRail(durRailRef, 'right')}
                    >
                      <ChevronRight size={15} />
                    </button>
                  </div>
                </div> 

                <div className="btp-summary-row">
                <span style={{ display: 'inline-flex',  alignItems: 'center', gap: 6, fontWeight: 'bold' }}>
                    <LogOut size={15} color="#0f766e" /> Trả phòng
                  </span>
                  <strong>
                    {draftEndTime || `Quá ${closeLabel}`}, {formatDayMonth(draftHourlyDate)}
                  </strong>
                </div>
              </>
            ) : (
              <>
                <div className="btp-section">
                  <div className="btp-sec-title">
                    <LogIn size={15} color="#0f766e" /> Giờ nhận phòng dự kiến
                  </div>
                  <div className="btp-sub-title">
                    <Sun size={14} color="#ef4444" /> Ban ngày
                  </div>
                  <div className="btp-pill-rail">
                    {OVERNIGHT_DAY_SLOTS.map(renderOvernightSlotBtn)}
                  </div>
                  <div className="btp-sub-title">
                    <Moon size={14} color="#6366f1" /> Ban đêm
                  </div>
                  <div className="btp-pill-rail">
                    {OVERNIGHT_NIGHT_SLOTS.map(renderOvernightSlotBtn)}
                  </div>
                </div>

                <div className="btp-section">
                  <div className="btp-sec-title">
                    <Clock size={15} color="#0f766e" /> Số đêm lưu trú
                  </div>
                  <div className="btp-pill-rail">
                    {NIGHT_QUICK_OPTIONS.map((n) => (
                      <button
                        key={n}
                        type="button"
                        className={`btp-pill ${draftNights === n ? 'active' : ''}`}
                        onClick={() => {
                          setDraftCheckOut(getNextDayStr(draftCheckIn, n));
                          setSelectingOut(false);
                        }}
                      >
                        {n} đêm
                      </button>
                    ))}
                  </div>
                </div>

                <div className="btp-summary-row">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#475569' }}>
                    <LogOut size={15} color="#0f766e" /> Trả phòng
                  </span>
                  <strong>
                    12:00, {formatDayMonth(draftCheckOut)} ({draftNights} đêm)
                  </strong>
                </div>
              </>
            )}

            <div className="btp-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              {allowAny && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ padding: '8px 14px' }}
                  onClick={() => {
                    onApply?.({
                      bookingMode,
                      isAny: true,
                      checkIn: '',
                      checkOut: '',
                      hourlyDate: '',
                      hourlyStart: '',
                    });
                    setOpen(false);
                  }}
                >
                  Bất kỳ
                </button>
              )}
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ padding: '8px 22px' }}
                disabled={
                  bookingMode === 'THEO_GIO'
                    ? isHourlySlotInPast(draftHourlyDate, draftStartTime) || !draftEndTime
                    : isOvernightSlotInvalid
                }
                onClick={handleApplyClick}
              >
                Áp dụng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
