import type { Metadata } from "next";
import { CartProvider } from '@/contexts/CartContext'
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Private Marketplace",
  description: "RASUL - SHIRKHAN",
  keywords: ["test"],
  authors: [{ name: "RA" }],
  openGraph: {
    title: "Private Marketplace",
    description: "your private marketplace",
    url: "x",
    siteName: "x",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Private Marketplace",
    description: "your private marketplace",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
              <CartProvider>
                  {children}
              </CartProvider>
        <Toaster />
      </body>
    </html>
  );
}
