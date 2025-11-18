"use client";

import { useState, useEffect } from "react";

interface Event {
  id: string;
  title: string;
  description: string;
  startTime: string | Date;
  date: string | Date;
}

const EventList = ({ dateParam }: { dateParam: string | undefined }) => {
  const [events, setEvents] = useState<Event[]>([]);
  
  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const response = await fetch("/api/dashboard/events");
        const data = await response.json();
        
        // Filter events for the selected date if dateParam is provided
        const date = dateParam ? new Date(dateParam) : new Date();
        const filteredEvents = data.filter((event: Event) => {
          const eventDate = new Date(event.date);
          return eventDate.toDateString() === date.toDateString();
        });
        
        setEvents(filteredEvents.length > 0 ? filteredEvents : data.slice(0, 3));
      } catch (error) {
        console.error("Error fetching events:", error);
        // Fallback data
        setEvents([
          {
            id: "1",
            title: "Teacher Meeting",
            description: "Discussion about new curriculum",
            startTime: new Date(),
            date: new Date()
          },
          {
            id: "2",
            title: "Parent Conference",
            description: "Annual parent-teacher conference",
            startTime: new Date(new Date().setHours(14, 0)),
            date: new Date()
          }
        ]);
      }
    };
    
    fetchEvents();
  }, [dateParam]);

  if (events.length === 0) {
    return <div className="text-center p-4">No events found</div>;
  }

  return (
    <div className="flex flex-col gap-4">
      {events.map((event) => (
        <div
          className="p-5 rounded-md border-2 border-gray-100 border-t-4 odd:border-t-lamaSky even:border-t-lamaPurple"
          key={event.id}
        >
          <div className="flex items-center justify-between">
            <h1 className="font-semibold text-gray-600">{event.title}</h1>
            <span className="text-gray-300 text-xs">
              {new Date(event.startTime).toLocaleTimeString("en-UK", {
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
              })}
            </span>
          </div>
          <p className="mt-2 text-gray-400 text-sm">{event.description}</p>
        </div>
      ))}
    </div>
  );
};

export default EventList;
