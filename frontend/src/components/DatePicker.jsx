import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react';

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

const PANEL_WIDTH = 300;
const PANEL_ESTIMATED_HEIGHT = 340;

const pad = (value) => String(value).padStart(2, '0');

const toDateValue = (year, month, day) =>
  `${year}-${pad(month + 1)}-${pad(day)}`;

const parseDateValue = (value) => {
  if (!value) return null;

  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);

  if (
    Number.isNaN(date.getTime()) ||
    date.getFullYear() !== year ||
    date.getMonth() !== month ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
};

const formatDisplayDate = (value) => {
  const date = parseDateValue(value);
  if (!date) return '';

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const isSameDay = (a, b) =>
  a &&
  b &&
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

export default function DatePicker({
  value = '',
  onChange,
  placeholder = 'Select date',
  disabled = false,
  className = '',
  allowClear = true,
  min,
  max,
}) {
  const selectedDate = useMemo(() => parseDateValue(value), [value]);
  const minDate = useMemo(() => parseDateValue(min), [min]);
  const maxDate = useMemo(() => parseDateValue(max), [max]);

  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(
    () => selectedDate?.getFullYear() || new Date().getFullYear()
  );
  const [viewMonth, setViewMonth] = useState(
    () => selectedDate?.getMonth() ?? new Date().getMonth()
  );
  const [panelStyle, setPanelStyle] = useState({});

  const containerRef = useRef(null);
  const buttonRef = useRef(null);
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return;

    if (selectedDate) {
      setViewYear(selectedDate.getFullYear());
      setViewMonth(selectedDate.getMonth());
    }
  }, [open, selectedDate]);

  useLayoutEffect(() => {
    if (!open || !buttonRef.current) return;

    const updatePosition = () => {
      const rect = buttonRef.current.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const gap = 6;

      let left = rect.left;
      if (left + PANEL_WIDTH > viewportWidth - 12) {
        left = Math.max(12, rect.right - PANEL_WIDTH);
      }

      const spaceBelow = viewportHeight - rect.bottom;
      const openUpward = spaceBelow < PANEL_ESTIMATED_HEIGHT && rect.top > spaceBelow;

      const top = openUpward
        ? Math.max(12, rect.top - PANEL_ESTIMATED_HEIGHT - gap)
        : rect.bottom + gap;

      setPanelStyle({
        position: 'fixed',
        top,
        left,
        width: Math.min(PANEL_WIDTH, viewportWidth - 24),
        zIndex: 100000,
      });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      const inTrigger = containerRef.current?.contains(event.target);
      const inPanel = panelRef.current?.contains(event.target);

      if (!inTrigger && !inPanel) {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startWeekday = firstDay.getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const cells = [];

    for (let i = startWeekday - 1; i >= 0; i -= 1) {
      const day = daysInPrevMonth - i;
      const date = new Date(viewYear, viewMonth - 1, day);
      cells.push({ day, date, outside: true });
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const date = new Date(viewYear, viewMonth, day);
      cells.push({ day, date, outside: false });
    }

    const trailing = 42 - cells.length;
    for (let day = 1; day <= trailing; day += 1) {
      const date = new Date(viewYear, viewMonth + 1, day);
      cells.push({ day, date, outside: true });
    }

    return cells;
  }, [viewYear, viewMonth]);

  const isDisabledDay = (date) => {
    if (minDate && date < minDate) return true;
    if (maxDate && date > maxDate) return true;
    return false;
  };

  const goToPrevMonth = () => {
    setViewMonth((prev) => {
      if (prev === 0) {
        setViewYear((year) => year - 1);
        return 11;
      }
      return prev - 1;
    });
  };

  const goToNextMonth = () => {
    setViewMonth((prev) => {
      if (prev === 11) {
        setViewYear((year) => year + 1);
        return 0;
      }
      return prev + 1;
    });
  };

  const selectDate = (date) => {
    if (isDisabledDay(date)) return;

    onChange?.(toDateValue(date.getFullYear(), date.getMonth(), date.getDate()));
    setOpen(false);
  };

  const clearDate = (event) => {
    event.stopPropagation();
    onChange?.('');
  };

  const handleKeyDown = (event) => {
    if (disabled) return;

    if (!open) {
      if (['Enter', ' ', 'ArrowDown'].includes(event.key)) {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
    }
  };

  const displayValue = formatDisplayDate(value);

  const panel = open
    ? ReactDOM.createPortal(
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Choose date"
          style={panelStyle}
          className="bg-white border border-slate-200 rounded-xl shadow-lg p-3 animate-fade-in"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <button
              type="button"
              onClick={goToPrevMonth}
              className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition-colors"
              aria-label="Previous month"
            >
              <ChevronLeft size={16} />
            </button>

            <p className="text-sm font-semibold text-slate-800">
              {MONTHS[viewMonth]} {viewYear}
            </p>

            <button
              type="button"
              onClick={goToNextMonth}
              className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition-colors"
              aria-label="Next month"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <div className="grid grid-cols-7 mb-1">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="h-8 flex items-center justify-center text-[11px] font-medium text-slate-400"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-0.5">
            {calendarDays.map(({ day, date, outside }) => {
              const selected = isSameDay(date, selectedDate);
              const isToday = isSameDay(date, today);
              const dayDisabled = isDisabledDay(date);

              return (
                <button
                  key={`${date.getFullYear()}-${date.getMonth()}-${day}`}
                  type="button"
                  disabled={dayDisabled}
                  onClick={() => selectDate(date)}
                  className={`h-9 w-full rounded-lg text-sm transition-colors ${
                    selected
                      ? 'bg-blue-600 text-white font-semibold shadow-sm shadow-blue-600/20'
                      : isToday
                        ? 'bg-blue-50 text-blue-600 font-semibold'
                        : outside
                          ? 'text-slate-300 hover:bg-slate-50'
                          : 'text-slate-700 hover:bg-slate-50'
                  } ${dayDisabled ? 'opacity-40 cursor-not-allowed hover:bg-transparent' : ''}`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => selectDate(today)}
              disabled={isDisabledDay(today)}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-blue-600 hover:bg-blue-50 transition-colors disabled:opacity-40"
            >
              Today
            </button>

            {allowClear && (
              <button
                type="button"
                onClick={() => {
                  onChange?.('');
                  setOpen(false);
                }}
                className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:bg-slate-50 transition-colors"
              >
                Clear
              </button>
            )}
          </div>
        </div>,
        document.body
      )
    : null;

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`w-full flex items-center justify-between gap-2 px-4 py-2.5 bg-white border rounded-lg text-sm text-left outline-none transition-all ${
          open
            ? 'border-blue-500 ring-4 ring-blue-500/10'
            : 'border-slate-200 hover:border-slate-300'
        } ${disabled ? 'opacity-50 cursor-not-allowed bg-slate-50' : ''}`}
      >
        <span className={displayValue ? 'text-slate-700' : 'text-slate-400'}>
          {displayValue || placeholder}
        </span>

        <span className="flex items-center gap-1 shrink-0">
          {allowClear && displayValue && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              onClick={clearDate}
              className="h-6 w-6 rounded-md flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
              aria-label="Clear date"
            >
              <X size={14} />
            </span>
          )}
          <CalendarDays size={16} className="text-slate-400" />
        </span>
      </button>

      {panel}
    </div>
  );
}
