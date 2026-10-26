
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ghoomo — Explore India Differently",
  description:
    "Discover authentic local experiences, hidden gems, and trusted local guides across India with Ghoomo.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
