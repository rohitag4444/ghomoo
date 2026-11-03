import type { Metadata } from "next";
import PlatformShell from "@/src/components/layout/PlatformShell";
import { TravellerWishlistView } from "@/src/features/dashboard/TravellerViews";
export const metadata: Metadata = { title: "Wishlist | Ghoomo" };
export default function WishlistPage() { return <PlatformShell><main className="platform-container wishlist-page"><TravellerWishlistView /></main></PlatformShell>; }
