import { DEMO_STORAGE_KEYS, readDemoStorage, writeDemoStorage } from "@/src/services/demoStorage.service";
import type { DemoBooking } from "@/src/types/models";

const seedBookings: DemoBooking[] = [
  {
    id: "demo-booking-seed",
    reference: "GH-DEMO-4821",
    experienceId: "experience-jaipur-heritage",
    guideId: "guide-aarav",
    date: "2026-11-15",
    time: "08:00 AM",
    travellers: 2,
    specialRequirements: "One traveller prefers a gentle walking pace.",
    subtotal: 2400,
    serviceFee: 120,
    taxes: 216,
    total: 2736,
    currency: "INR",
    status: "confirmed-demo",
    createdAt: "2026-10-28T10:30:00.000Z",
    travellerName: "Ananya Sharma",
    travellerEmail: "ananya@example.com",
    demo: true,
  },
  {
    id: "demo-booking-completed",
    reference: "GH-DEMO-3916",
    experienceId: "experience-varanasi-dawn",
    guideId: "guide-priya",
    date: "2026-10-10",
    time: "05:30 AM",
    travellers: 1,
    specialRequirements: "",
    subtotal: 1350,
    serviceFee: 68,
    taxes: 122,
    total: 1540,
    currency: "INR",
    status: "completed",
    createdAt: "2026-09-24T09:00:00.000Z",
    travellerName: "Ananya Sharma",
    travellerEmail: "ananya@example.com",
    demo: true,
  },
];

let cachedBookings: DemoBooking[] | null = null;

export const demoBookingService = {
  list() {
    if (!cachedBookings) cachedBookings = readDemoStorage<DemoBooking[]>(DEMO_STORAGE_KEYS.bookings, seedBookings);
    return cachedBookings;
  },

  get(id: string) {
    return this.list().find((booking) => booking.id === id);
  },

  create(
    booking: Omit<DemoBooking, "id" | "reference" | "createdAt" | "demo" | "status">,
  ) {
    const created: DemoBooking = {
      ...booking,
      id: `demo-booking-${Date.now()}`,
      reference: `GH-DEMO-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: new Date().toISOString(),
      status: "pending",
      demo: true,
    };
    cachedBookings = [created, ...this.list()];
    writeDemoStorage(DEMO_STORAGE_KEYS.bookings, cachedBookings);
    return created;
  },

  cancel(id: string) {
    const updated = this.list().map((booking) =>
      booking.id === id ? { ...booking, status: "cancelled" as const } : booking,
    );
    cachedBookings = updated;
    writeDemoStorage(DEMO_STORAGE_KEYS.bookings, updated);
    return updated.find((booking) => booking.id === id);
  },

  respond(id: string, status: "confirmed-demo" | "declined") {
    const updated = this.list().map((booking) => booking.id === id ? { ...booking, status } : booking);
    cachedBookings = updated;
    writeDemoStorage(DEMO_STORAGE_KEYS.bookings, updated);
    return updated.find((booking) => booking.id === id);
  },
};
