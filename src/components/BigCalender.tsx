"use client";

import { Calendar, momentLocalizer, View, Views } from "react-big-calendar";
import moment from "moment";
import "moment-timezone";
import "react-big-calendar/lib/css/react-big-calendar.css";
import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
// @ts-ignore: TimeGrid is not typed in main exports, import from internal path
import TimeGrid from "react-big-calendar/lib/TimeGrid";

moment.tz.setDefault("Asia/Kolkata");
moment.updateLocale("en", { week: { dow: 1 } });

const localizer = momentLocalizer(moment);

// Custom WorkWeek (Mon–Fri) view built on TimeGrid
const workWeekRange = (date: Date) => {
  const m = moment(date).startOf("week"); // with dow:1 this is Monday
  const range: Date[] = [];
  for (let i = 0; i < 5; i++) range.push(m.clone().add(i, "days").toDate());
  return range;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const WorkWeek: any = (props: any) => {
  const { date } = props;
  const range = workWeekRange(date);
  return <TimeGrid {...props} range={range} eventOffset={12} />;
};
WorkWeek.range = workWeekRange;
WorkWeek.navigate = (date: Date, action: string) => {
  switch (action) {
    case "PREV":
      return moment(date).add(-1, "week").toDate();
    case "NEXT":
      return moment(date).add(1, "week").toDate();
    default:
      return date;
  }
};
// Title used by the toolbar for this view
WorkWeek.title = (date: Date, { localizer, culture, formats }: { localizer: any; culture?: string; formats?: any }) => {
  const range = workWeekRange(date);
  const start = range[0];
  const end = range[range.length - 1];
  return localizer.format({ start, end }, (formats && formats.dayRangeHeaderFormat) || "dayRangeHeaderFormat", culture);
};

const BigCalendar = ({
  data,
  baseDate,
}: {
  data: { title: string; start: Date; end: Date }[];
  baseDate?: Date;
}) => {
  const [view, setView] = useState<View>(Views.WEEK);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const handleOnChangeView = (selectedView: View) => {
    setView(selectedView);
  };

  const today = new Date();
  // Determine which day the calendar is showing and compute min/max hours
  // relative to that day. If `baseDate` (from server) is provided we use it,
  // otherwise fall back to today. This avoids hiding events when navigating
  // to a different date because react-big-calendar compares full Date objects
  // (including year/month/day) when applying `min`/`max`.
  const visibleDay = baseDate ?? today;
  const baseDay = new Date(visibleDay.getFullYear(), visibleDay.getMonth(), visibleDay.getDate());
  // Fixed visible hours: 8:00 AM to 4:00 PM (timetable window)
  const min = new Date(baseDay.getFullYear(), baseDay.getMonth(), baseDay.getDate(), 8, 0, 0);
  const max = new Date(baseDay.getFullYear(), baseDay.getMonth(), baseDay.getDate(), 16, 0, 0);

  const scrollToTime = useMemo(() => new Date(1970, 1, 1, 8, 0, 0), []);
  const formats = useMemo(
    () => ({
      dayFormat: "dddd",
      dayHeaderFormat: "dddd, MMM D",
      weekdayFormat: "ddd",
      // Only show an entry in the left time gutter for whole hours (minutes === 0)
      timeGutterFormat: (date: Date, culture?: string) => {
        return moment(date).minutes() === 0 ? moment(date).format("h:00a") : "";
      },
    }),
    []
  );
  const formatYMD = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  // Ensure start/end are Date objects (Next.js serializes Dates to strings
  // when passing from server -> client). Convert back to Date on the client.
  const events = data.map((ev) => ({
    ...ev,
    start: ev.start instanceof Date ? ev.start : new Date(ev.start as any),
    end: ev.end instanceof Date ? ev.end : new Date(ev.end as any),
  }));

  const handleNavigate = (newDate: Date) => {
    // Update the URL ?date=YYYY-MM-DD and preserve other params
    const params = new URLSearchParams(searchParams?.toString());
    params.set("date", formatYMD(newDate));
    router.push(`${pathname}?${params.toString()}`);
  };

  // Use default event rendering so time appears once and title is shown.
  const colorPalette = useMemo(
    () => [
      "#e3f2fd",
      "#e8f5e9",
      "#fff3e0",
      "#f3e5f5",
      "#e0f7fa",
      "#fce4ec",
      "#ede7f6",
      "#f1f8e9",
    ],
    []
  );

  const getColorForKey = (key: string) => {
    let hash = 0;
    for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
    return colorPalette[hash % colorPalette.length];
  };

  const eventPropGetter = (event: any) => {
    // Lunch events are styled differently (neutral gray) and slightly
    // translucent so they read as a break rather than a regular lesson.
    if (event.isLunch) {
      return ({
        style: {
          backgroundColor: "rgba(0,0,0,0.06)",
          border: "1px solid rgba(0,0,0,0.04)",
          color: "#374151",
          borderRadius: 6,
          textAlign: "center",
        },
        className: "rbc-lunch-event",
      } as any);
    }

    const bg = getColorForKey(event.title || "");
    return ({
      style: {
        backgroundColor: bg,
        border: "1px solid rgba(0,0,0,0.06)",
        color: "#111827",
        borderRadius: 8,
      },
    } as any);
  };

  // Render event block with clearer label and smaller padding
  const EventComponent = ({ event }: { event: any }) => {
    // Format time range once so the viewer can see it even if the event
    // block is small. Use moment to format consistently with the calendar.
    const start = moment(event.start).format("h:mm A");
    const end = moment(event.end).format("h:mm A");
    const timeLabel = `${start} — ${end}`;

    // Shared styles for event content to allow wrapping and readable text.
    const baseStyle: React.CSSProperties = {
      padding: 8,
      lineHeight: 1.1,
      minHeight: 40,
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      whiteSpace: "normal",
      wordBreak: "break-word",
      overflow: "visible",
    };

    if (event.isLunch) {
      return (
        <div className="rbc-event-content" style={{ ...baseStyle, paddingTop: 6, paddingBottom: 6, textAlign: "center" }}>
          <div style={{ fontWeight: 600, fontSize: 12, opacity: 0.95 }}>{event.title}</div>
          <div style={{ fontSize: 11, color: "#475569", marginTop: 2 }}>{timeLabel}</div>
        </div>
      );
    }

    return (
      <div className="rbc-event-content" style={baseStyle}>
        <div style={{ fontSize: 11, color: "#374151", marginBottom: 4 }}>{timeLabel}</div>
        <div style={{ fontWeight: 700, fontSize: 13 }}>{event.title}</div>
      </div>
    );
  };

  return (
    <div style={{ height: "98%", overflow: "hidden" }}>
      <style jsx global>{`
        /* Hide the small default time label rendered by react-big-calendar
           because we render the time inside the custom event component. */
        .rbc-event .rbc-event-label {
          display: none !important;
        }

        /* Make each timeslot taller so event boxes have more vertical space. */
        .rbc-time-slot {
          height: 60px !important;
        }

        /* Ensure event blocks are taller and allow wrapping. */
        .rbc-event, .rbc-time-content .rbc-event {
          min-height: 56px !important;
          white-space: normal !important;
        }

        /* Center lunch event content and slightly dim the text. */
        .rbc-lunch-event .rbc-event-content {
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
        }
      `}</style>
      <Calendar
        localizer={localizer}
        events={events}
        startAccessor="start"
        endAccessor="end"
        views={{ week: WorkWeek as any, day: true }}
        view={view}
        defaultDate={baseDate}
        style={{ height: "100%" }}
        className="rbc-grid-enhanced"
        onView={handleOnChangeView}
        onNavigate={handleNavigate}
        min={min}
        max={max}
        scrollToTime={scrollToTime}
        formats={formats}
        showMultiDayTimes
        popup
        dayLayoutAlgorithm="no-overlap"
        step={60}
        timeslots={1}
        components={{ event: EventComponent }}
        // Shade lunch hour (13:00-14:00) to visually indicate break time
        slotPropGetter={(date: Date) => {
          const h = date.getHours();
          if (h === 13) {
            return { style: { backgroundColor: "rgba(0,0,0,0.03)" } };
          }
          return {} as any;
        }}
        eventPropGetter={eventPropGetter}
      />
      {/* debug panel removed */}
    </div>
  );
};

export default BigCalendar;
