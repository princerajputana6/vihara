import type { Metadata } from "next";
import "./globals.css";
import { MotionProviders } from "@/components/motion/Providers";

export const metadata: Metadata = {
  title: "Atithira — Hotel & Restaurant ERP",
  description: "Multi-tenant SaaS platform for hotels and restaurants.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Cormorant+Garamond:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <MotionProviders>{children}</MotionProviders>
      </body>
    </html>
  );
}
