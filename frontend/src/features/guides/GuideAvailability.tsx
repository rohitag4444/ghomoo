"use client";

import { useState } from "react";
import type { Guide } from "@/src/types/models";

export default function GuideAvailability({ guide }: { guide: Guide }) {
  const [selectedDate, setSelectedDate] = useState(guide.availability[0] ?? "");
  const [selectedTime, setSelectedTime] = useState("09:00 AM");

  return <div className="guide-availability"><div className="guide-availability-heading"><div><span className="platform-eyebrow">Find a good time</span><h3>Availability</h3></div><span className="detail-section-index">Local time</span></div><div className="guide-date-list" aria-label="Available dates">{guide.availability.map((date) => <button className={date === selectedDate ? "guide-date-selected" : ""} key={date} type="button" aria-pressed={date === selectedDate} onClick={() => setSelectedDate(date)}><strong>{new Date(`${date}T12:00:00`).toLocaleDateString("en-IN", { weekday: "short" })}</strong><span>{new Date(`${date}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span></button>)}</div><label className="platform-field-label" htmlFor="guide-time">Preferred time<select id="guide-time" value={selectedTime} onChange={(event) => setSelectedTime(event.target.value)}><option>09:00 AM</option><option>11:00 AM</option><option>03:00 PM</option><option>05:00 PM</option></select></label><p className="guide-availability-selection">Selected: <strong>{selectedDate ? new Date(`${selectedDate}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "Choose a date"}</strong> at <strong>{selectedTime}</strong></p></div>;
}
