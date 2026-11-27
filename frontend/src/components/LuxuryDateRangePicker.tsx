'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Moon } from 'lucide-react';

interface LuxuryDateRangePickerProps {
  checkIn: string;
  checkOut: string;
  onChange: (checkIn: string, checkOut: string) => void;
  disabledDates?: Set<string>;
  compact?: boolean;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function toDateStr(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function getTodayStr(): string {
  const now = new Date();
  return toDateStr(now.getFullYear(), now.getMonth(), now.getDate());
}

function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
    dt.getUTCDate()
  ).padStart(2, '0')}`;
}

function diffNights(start: string, end: string): number {
  const a = new Date(`${start}T00:00:00Z`).getTime();
  const b = new Date(`${end}T00:00:00Z`).getTime();
  return Math.max(1, Math.round((b - a) / 86_400_000));
}

function formatReadable(dateStr: string): string {
  if (!dateStr) return 'Select date';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

function buildMonthCells(year: number, monthIndex: number): Array<string | null> {
  const firstWeekday = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const cells: Array<string | null> = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(toDateStr(year, monthIndex, d));
  return cells;
}

export function LuxuryDateRangePicker({
  checkIn,
  checkOut,
  onChange,
  disabledDates,
  compact = false,
}: LuxuryDateRangePickerProps) {
  const todayStr = useMemo(() => getTodayStr(), []);
  const initialDate = checkIn || todayStr;
  const [initY, initM] = initialDate.split('-').map(Number);

  const [open, setOpen] = useState(false);
  const [selecting, setSelecting] = useState<'checkIn' | 'checkOut'>('checkIn');
  const [hoverDate, setHoverDate] = useState<string | null>(null);
  const [viewYear, setViewYear] = useState(initY);
  const [viewMonth, setViewMonth] = useState(initM - 1);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const nights = diffNights(checkIn, checkOut);

  const rangeHasBlockedNight = (start: string, end: string): boolean => {
    if (!disabledDates || disabledDates.size === 0) return false;
    let cursor = start;
    while (cursor < end) {
      if (disabledDates.has(cursor)) return true;
      cursor = addDays(cursor, 1);
    }
    return false;
  };

  const handleDayClick = (dateStr: string) => {
    if (dateStr < todayStr) return;
    const isSoldOut = Boolean(disabledDates?.has(dateStr));

    if (selecting === 'checkIn') {
      if (isSoldOut) return;
      const nextOut = dateStr >= checkOut ? addDays(dateStr, 1) : checkOut;
      onChange(dateStr, nextOut);
      setSelecting('checkOut');
    } else {
      if (dateStr <= checkIn) {
        if (isSoldOut) return;
        onChange(dateStr, addDays(dateStr, 1));
        setSelecting('checkOut');
        return;
      }
      if (rangeHasBlockedNight(checkIn, dateStr)) return;
      onChange(checkIn, dateStr);
      setSelecting('checkIn');
      setOpen(false);
    }
  };

  const shiftMonth = (delta: number) => {
    const dt = new Date(Date.UTC(viewYear, viewMonth + delta, 1));
    setViewYear(dt.getUTCFullYear());
    setViewMonth(dt.getUTCMonth());
  };

  const secondMonthDate = new Date(Date.UTC(viewYear, viewMonth + 1, 1));
  const secondYear = secondMonthDate.getUTCFullYear();
  const secondMonth = secondMonthDate.getUTCMonth();

  const renderMonth = (year: number, monthIndex: number) => {
    const cells = buildMonthCells(year, monthIndex);
    const previewEnd =
      selecting === 'checkOut' && hoverDate && hoverDate > checkIn ? hoverDate : checkOut;

    return (
      <div className="space-y-2.5">
        <div className="text-center font-serif font-bold text-sm text-ink-primary tracking-wide">
          {MONTHS[monthIndex]} {year}
        </div>

        <div className="grid grid-cols-7 gap-1 text-center">
          {WEEKDAYS.map((wd) => (
            <div
              key={wd}
              className="text-[10px] font-bold uppercase tracking-wider text-ink-muted py-1"
            >
              {wd}
            </div>
          ))}

          {cells.map((dateStr, idx) => {
            if (!dateStr) {
              return <div key={`empty-${idx}`} className="h-9" />;
            }

            const isPast = dateStr < todayStr;
            const isSoldOut = Boolean(disabledDates?.has(dateStr));
            const isBlocked = isPast || (selecting === 'checkIn' && isSoldOut);
            const isStart = dateStr === checkIn;
            const isEnd = dateStr === checkOut;
            const isInRange = dateStr > checkIn && dateStr < previewEnd;
            const isToday = dateStr === todayStr;

            return (
              <button
                key={dateStr}
                type="button"
                disabled={isBlocked}
                onMouseEnter={() => setHoverDate(dateStr)}
                onMouseLeave={() => setHoverDate(null)}
                onClick={() => handleDayClick(dateStr)}
                className={`h-9 rounded-xl text-xs font-semibold transition-all duration-150 relative flex items-center justify-center ${
                  isBlocked
                    ? 'text-ink-muted/40 cursor-not-allowed line-through'
                    : isStart || isEnd
                    ? 'bg-brand-action text-ink-inverse font-extrabold shadow-md scale-105 z-10'
                    : isInRange
                    ? 'bg-brand-action-subtle text-brand-action font-bold rounded-lg'
                    : isSoldOut
                    ? 'text-red-500/70 line-through hover:bg-surface-canvas'
                    : 'text-ink-primary hover:bg-brand-action-subtle hover:text-brand-action hover:scale-105'
                }`}
              >
                <span>{Number(dateStr.slice(8))}</span>
                {isToday && !isStart && !isEnd && (
                  <span className="absolute bottom-1 w-1.5 h-1.5 rounded-full bg-brand-action" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const applyPreset = (numNights: number) => {
    const base = checkIn >= todayStr ? checkIn : todayStr;
    onChange(base, addDays(base, numNights));
    setSelecting('checkIn');
    setOpen(false);
  };

  return (
    <div className="relative" ref={containerRef}>
      <div className={`grid grid-cols-2 ${compact ? 'gap-2' : 'gap-3'}`}>
        {/* Check-In Pill */}
        <div className="space-y-1">
          <label className="text-[10px] uppercase tracking-wider text-ink-muted font-bold flex items-center gap-1">
            <Calendar className="w-3 h-3 text-brand-action" /> Check-In
          </label>
          <button
            type="button"
            onClick={() => {
              setSelecting('checkIn');
              setOpen(true);
            }}
            className={`w-full min-h-[46px] rounded-xl px-3 text-left transition-all duration-200 border flex items-center justify-between gap-2 bg-surface-canvas ${
              open && selecting === 'checkIn'
                ? 'border-brand-action ring-2 ring-brand-action/25 bg-surface-card'
                : 'border-surface-border hover:border-brand-action'
            }`}
          >
            <span className="text-xs sm:text-sm font-semibold text-ink-primary truncate">
              {formatReadable(checkIn)}
            </span>
          </button>
        </div>

        {/* Check-Out Pill */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label className="text-[10px] uppercase tracking-wider text-ink-muted font-bold flex items-center gap-1">
              <Calendar className="w-3 h-3 text-brand-action" /> Check-Out
            </label>
            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-brand-action bg-brand-action-subtle border border-brand-action/25 px-1.5 py-0.5 rounded-full">
              <Moon className="w-2.5 h-2.5" /> {nights}N
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelecting('checkOut');
              setOpen(true);
            }}
            className={`w-full min-h-[46px] rounded-xl px-3 text-left transition-all duration-200 border flex items-center justify-between gap-2 bg-surface-canvas ${
              open && selecting === 'checkOut'
                ? 'border-brand-action ring-2 ring-brand-action/25 bg-surface-card'
                : 'border-surface-border hover:border-brand-action'
            }`}
          >
            <span className="text-xs sm:text-sm font-semibold text-ink-primary truncate">
              {formatReadable(checkOut)}
            </span>
          </button>
        </div>
      </div>

      {/* Animated Popover Calendar */}
      {open && (
        <div
          className={`animate-dropdown-reveal absolute z-50 top-[calc(100%+8px)] ${
            compact
              ? 'left-0 right-0 sm:right-0 sm:left-auto sm:w-[340px]'
              : 'left-0 right-0 md:w-[620px] md:left-1/2 md:-translate-x-1/2'
          } rounded-3xl bg-surface-card border border-surface-border shadow-2xl p-4 sm:p-5 space-y-4`}
        >
          {/* Top Navigation Bar */}
          <div className="flex items-center justify-between border-b border-surface-border pb-3">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              className="p-2 rounded-xl bg-surface-canvas hover:bg-brand-action-subtle text-ink-primary hover:text-brand-action transition"
              aria-label="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="text-center">
              <div className="text-[10px] uppercase tracking-[0.2em] text-brand-action font-bold">
                {selecting === 'checkIn' ? 'Select Check-In Date' : 'Select Check-Out Date'}
              </div>
              <div className="text-xs text-ink-muted mt-0.5 font-medium">
                {formatReadable(checkIn)} &rarr; {formatReadable(checkOut)} ({nights} night
                {nights > 1 ? 's' : ''})
              </div>
            </div>

            <button
              type="button"
              onClick={() => shiftMonth(1)}
              className="p-2 rounded-xl bg-surface-canvas hover:bg-brand-action-subtle text-ink-primary hover:text-brand-action transition"
              aria-label="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Calendar Grids */}
          <div className={compact ? 'grid grid-cols-1 gap-4' : 'grid grid-cols-1 md:grid-cols-2 gap-6'}>
            {renderMonth(viewYear, viewMonth)}
            {!compact && <div className="hidden md:block">{renderMonth(secondYear, secondMonth)}</div>}
          </div>

          {/* Quick Duration Presets + Done Button */}
          <div className="pt-3 border-t border-surface-border flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: '1 Night', n: 1 },
                { label: '2 Nights', n: 2 },
                { label: '3 Nights', n: 3 },
                { label: '1 Week', n: 7 },
              ].map((p) => (
                <button
                  key={p.n}
                  type="button"
                  onClick={() => applyPreset(p.n)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition ${
                    nights === p.n
                      ? 'bg-brand-action text-ink-inverse border-brand-action shadow-xs'
                      : 'bg-surface-canvas border-surface-border text-ink-primary hover:border-brand-action hover:text-brand-action'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-4 py-1.5 rounded-xl bg-brand-action text-ink-inverse text-xs font-bold hover:bg-brand-action-hover transition"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
