import type { Metadata } from "next";
import PlatformShell from "@/src/components/layout/PlatformShell";
import UnifiedSearchView from "@/src/features/search/UnifiedSearchView";
export const metadata: Metadata = { title: "Search Ghoomo" };
export const instant = false;
export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) { const params = await searchParams; return <PlatformShell><UnifiedSearchView initialQuery={typeof params.q === "string" ? params.q : ""} /></PlatformShell>; }
