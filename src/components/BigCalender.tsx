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

// Custom Mon–Sat view built on TimeGrid
const sixDayRange = (date: Date) => {
  const m = moment(date).startOf("week"); // with dow:1 this is Monday
  const range: Date[] = [];
  for (let i = 0; i < 6; i++) range.push(m.clone().add(i, "days").toDate());
  return range;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const SixDayWeek: any = (props: any) => {
  const { date } = props;
  const range = sixDayRange(date);
  return <TimeGrid {...props} range={range} eventOffset={15} />;
};
SixDayWeek.range = sixDayRange;
SixDayWeek.navigate = (date: Date, action: string) => {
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
SixDayWeek.title = (date: Date, { localizer, culture, formats }: { localizer: any; culture?: string; formats?: any }) => {
  const range = sixDayRange(date);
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
  // Fixed visible hours: 9:00 AM to 5:00 PM
  const baseDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const min = new Date(baseDay.getFullYear(), baseDay.getMonth(), baseDay.getDate(), 9, 0, 0);
  const max = new Date(baseDay.getFullYear(), baseDay.getMonth(), baseDay.getDate(), 18, 0, 0);

  const scrollToTime = useMemo(() => new Date(1970, 1, 1, 9, 0, 0), []);
  const formats = useMemo(
    () => ({
      dayFormat: "dddd",
      dayHeaderFormat: "dddd, MMM D",
      weekdayFormat: "ddd",
    }),
    []
  );
  const formatYMD = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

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

  const eventPropGetter = (event: { title: string }) => {
    const bg = getColorForKey(event.title || "");
    return {
      style: {
        backgroundColor: bg,
        border: "1px solid rgba(0,0,0,0.06)",
        color: "#111827",
        borderRadius: 8,
      },
    };
  };

  return (
    <div style={{ height: "98%", overflow: "hidden" }}>
      <Calendar
        localizer={localizer}
        events={data}
        startAccessor="start"
        endAccessor="end"
        views={{ week: SixDayWeek as any, day: true }}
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
        eventPropGetter={eventPropGetter}
      />
    </div>
  );
};

export default BigCalendar;
