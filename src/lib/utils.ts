// IT APPEARS THAT BIG CALENDAR SHOWS THE LAST WEEK WHEN THE CURRENT DAY IS A WEEKEND.
// FOR THIS REASON WE'LL GET THE LAST WEEK AS THE REFERENCE WEEK.
// IN THE TUTORIAL WE'RE TAKING THE NEXT WEEK AS THE REFERENCE WEEK.

import moment from "moment-timezone";

const getMondayOfWeek = (base: Date): Date => {
  const d = new Date(base);
  const dayOfWeek = d.getDay();
  const daysSinceMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - daysSinceMonday);
  return d;
};

export const adjustScheduleToCurrentWeek = (
  lessons: { title: string; start: Date; end: Date }[]
): { title: string; start: Date; end: Date }[] => {
  return adjustScheduleToWeek(lessons, new Date());
};

export const adjustScheduleToWeek = (
  lessons: { title: string; start: Date; end: Date }[],
  baseDate: Date
): { title: string; start: Date; end: Date }[] => {
  const monday = getMondayOfWeek(baseDate);

  return lessons.map((lesson) => {
    // Interpret stored lesson start/end as Asia/Kolkata wall-clock (keepLocalTime=true)
    // This prevents 3 PM turning into 9:30 AM or similar due to timezone conversion
    const mStart = moment(lesson.start).tz("Asia/Kolkata", true);
    const mEnd = moment(lesson.end).tz("Asia/Kolkata", true);
    const lessonDayOfWeek = mStart.toDate().getDay();
    const daysFromMonday = lessonDayOfWeek === 0 ? 6 : lessonDayOfWeek - 1;

    const adjustedStartDate = new Date(monday);
    adjustedStartDate.setDate(monday.getDate() + daysFromMonday);
    adjustedStartDate.setHours(mStart.hours(), mStart.minutes(), mStart.seconds(), 0);
    const adjustedEndDate = new Date(adjustedStartDate);
    adjustedEndDate.setHours(mEnd.hours(), mEnd.minutes(), mEnd.seconds(), 0);

    return { title: lesson.title, start: adjustedStartDate, end: adjustedEndDate };
  });
};
