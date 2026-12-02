import { useEffect, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  addDaysToIso,
  formatIsoDateReadable,
  getDayOfWeekFromIso,
  parseIsoDateParts,
} from '../data/clinicData';

interface DatePickerFieldProps {
  id: string;
  value: string;
  minIso: string;
  onChange: (isoDate: string) => void;
  error?: string;
}

const MONTH_NAMES = [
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

const WEEKDAY_HEADERS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function DatePickerField({
  id,
  value,
  minIso,
  onChange,
  error,
}: DatePickerFieldProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const initialParts = parseIsoDateParts(value) ?? parseIsoDateParts(minIso) ?? {
    year: 2026,
    month: 12,
    day: 2,
  };

  const [viewYear, setViewYear] = useState(initialParts.year);
  const [viewMonth, setViewMonth] = useState(initialParts.month); // 1..12

  useEffect(() => {
    const parts = parseIsoDateParts(value);
    if (parts) {
      setViewYear(parts.year);
      setViewMonth(parts.month);
    }
  }, [value]);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isOpen]);

  // Quick open-day pills (next 3 open days from minIso)
  const quickOpenDays: { iso: string; shortLabel: string }[] = [];
  for (let offset = 0; offset < 7 && quickOpenDays.length < 3; offset++) {
    const candidate = addDaysToIso(minIso, offset);
    const dow = getDayOfWeekFromIso(candidate);
    if (dow !== null && dow !== 0) {
      let shortLabel = formatIsoDateReadable(candidate).split(',')[0];
      if (offset === 0) shortLabel = 'Today';
      else if (offset === 1) shortLabel = 'Tomorrow';
      else {
        const parts = parseIsoDateParts(candidate);
        shortLabel = parts
          ? `${WEEKDAY_HEADERS[dow]}, ${parts.day} ${MONTH_NAMES[parts.month - 1].slice(0, 3)}`
          : candidate;
      }
      quickOpenDays.push({ iso: candidate, shortLabel });
    }
  }

  const firstDayDow = new Date(Date.UTC(viewYear, viewMonth - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth, 0)).getUTCDate();

  const minParts = parseIsoDateParts(minIso);
  const canGoPrev =
    minParts !== null &&
    (viewYear > minParts.year || (viewYear === minParts.year && viewMonth > minParts.month));

  function handlePrevMonth() {
    if (!canGoPrev) return;
    if (viewMonth === 1) {
      setViewYear((y) => y - 1);
      setViewMonth(12);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function handleNextMonth() {
    if (viewMonth === 12) {
      setViewYear((y) => y + 1);
      setViewMonth(1);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  const calendarCells: Array<{ day: number | null; iso: string | null }> = [];
  for (let i = 0; i < firstDayDow; i++) {
    calendarCells.push({ day: null, iso: null });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${String(viewYear).padStart(4, '0')}-${String(viewMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    calendarCells.push({ day: d, iso });
  }

  return (
    <div ref={containerRef} className="relative">
      {/* Quick open day selector buttons */}
      <div className="flex flex-wrap gap-1.5 sm:gap-2 mb-2" role="group" aria-label="Quick date selection">
        {quickOpenDays.map((item) => {
          const isSelected = value === item.iso;
          return (
            <button
              key={item.iso}
              type="button"
              onClick={() => {
                onChange(item.iso);
                setIsOpen(false);
              }}
              className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                isSelected
                  ? 'bg-[#F0FDFA] border-[#0D9488] text-[#0F766E]'
                  : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:text-[#0F172A]'
              }`}
            >
              {item.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Date picker trigger button */}
      <button
        id={id}
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-3 px-3 py-2 sm:px-4 sm:py-3 rounded-xl border bg-white text-left text-[13px] sm:text-sm transition-colors cursor-pointer min-h-[40px] sm:min-h-[46px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] ${
          error ? 'border-red-400' : 'border-slate-200 hover:border-slate-300'
        }`}
      >
        <span className="font-medium text-[#0F172A] tabular-nums">
          {value ? formatIsoDateReadable(value) : 'Select preferred date'}
        </span>
        <Calendar className="w-4 h-4 text-[#0D9488] shrink-0" aria-hidden="true" />
      </button>

      <p className="mt-1 sm:mt-1.5 text-[11px] sm:text-xs text-slate-500">
        Mon–Sat open · Sundays are closed and disabled
      </p>

      {error && (
        <p role="alert" className="mt-1 text-xs font-medium text-red-600">
          {error}
        </p>
      )}

      {/* Calendar Popover */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Choose appointment date"
          className="absolute left-0 right-0 sm:right-auto sm:w-80 mt-2 z-30 rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 shadow-lg"
        >
          <div className="flex items-center justify-between mb-2.5 sm:mb-3">
            <button
              type="button"
              onClick={handlePrevMonth}
              disabled={!canGoPrev}
              aria-label="Previous month"
              className="p-1.5 sm:p-2 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="text-xs sm:text-sm font-semibold text-[#0F172A]">
              {MONTH_NAMES[viewMonth - 1]} {viewYear}
            </span>

            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Next month"
              className="p-1.5 sm:p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center mb-1">
            {WEEKDAY_HEADERS.map((wd, idx) => (
              <span
                key={wd}
                className={`text-[11px] font-semibold py-1 ${
                  idx === 0 ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {wd}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((cell, index) => {
              if (!cell.day || !cell.iso) {
                return <span key={`empty-${index}`} className="h-8 sm:h-9" />;
              }

              const dow = getDayOfWeekFromIso(cell.iso);
              const isSunday = dow === 0;
              const isPast = cell.iso < minIso;
              const isDisabled = isSunday || isPast;
              const isSelected = cell.iso === value;

              return (
                <button
                  key={cell.iso}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => {
                    onChange(cell.iso!);
                    setIsOpen(false);
                  }}
                  title={isSunday ? 'Closed on Sundays' : formatIsoDateReadable(cell.iso)}
                  className={`h-8 sm:h-9 rounded-lg text-xs font-medium tabular-nums transition-colors ${
                    isSelected
                      ? 'bg-[#0D9488] text-white font-semibold cursor-pointer'
                      : isDisabled
                      ? 'text-slate-300 bg-slate-50/70 line-through cursor-not-allowed'
                      : 'text-[#0F172A] hover:bg-[#F0FDFA] hover:text-[#0F766E] cursor-pointer'
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
