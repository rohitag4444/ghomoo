import "@/src/styles/platform.css";
import { DemoToastProvider } from "@/src/context/DemoToastContext";

export default function PlatformRouteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <DemoToastProvider>{children}</DemoToastProvider>;
}
