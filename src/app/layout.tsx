import type { Metadata } from "next";
import "./globals.css";
import { Analytics } from '@vercel/analytics/next';

export const metadata: Metadata = {
  title: "Cluster Grand Kencana One",
  description: "Portal warga Cluster Grand Kencana One",
  icons: {
    icon: "/logo-gko.png",
    shortcut: "/logo-gko.png",
    apple: "/logo-gko.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
