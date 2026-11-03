import PlatformShell from "@/src/components/layout/PlatformShell";
import DashboardFrame from "@/src/components/dashboard/DashboardFrame";
import { TravellerWishlistView } from "@/src/features/dashboard/TravellerViews";
export default function DashboardWishlistPage() { return <PlatformShell><DashboardFrame role="traveller" eyebrow="Ideas worth keeping" title="Wishlist"><TravellerWishlistView /></DashboardFrame></PlatformShell>; }
