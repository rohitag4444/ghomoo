"use client";

import { useState } from "react";

const notifications = [
  { id: "booking", title: "Demo booking ready", detail: "Your Jaipur day is waiting for a guide response.", time: "Just now" },
  { id: "application", title: "Application under review", detail: "Your guide application is saved locally in demo mode.", time: "Earlier" },
  { id: "platform", title: "A new way to wander", detail: "Explore experiences shaped by local hosts.", time: "Earlier" },
];

export default function DemoNotifications() {
  const [open, setOpen] = useState(false);
  const [read, setRead] = useState(false);
  return <div className="notification-center"><button className="notification-button" type="button" aria-label="Open demo notifications" aria-expanded={open} onClick={() => { setOpen((value) => !value); setRead(true); }}><span aria-hidden="true">♧</span>{!read ? <i /> : null}</button>{open ? <div className="notification-popover" role="dialog" aria-label="Demo notifications"><div className="notification-popover-heading"><div><span className="platform-eyebrow">Demo notices</span><h2>Updates for your space</h2></div><span>Not real-time</span></div>{notifications.map((notification) => <div className="notification-item" key={notification.id}><span className="notification-item-dot" aria-hidden="true" /><div><strong>{notification.title}</strong><p>{notification.detail}</p><small>{notification.time}</small></div></div>)}<p className="notification-footnote">Live booking and application notifications will be connected to the backend later.</p></div> : null}</div>;
}
