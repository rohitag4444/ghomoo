import "@/src/styles/platform.css";
import { DemoAuthProvider } from "@/src/context/DemoAuthContext";
import { DemoToastProvider } from "@/src/context/DemoToastContext";

export default function PlatformRouteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <DemoAuthProvider><DemoToastProvider>{children}</DemoToastProvider></DemoAuthProvider>;
}
