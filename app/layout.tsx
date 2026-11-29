import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "./atlas.css";
import { ThemeProvider } from "@/components/theme-provider";
import { SiteHeader } from "@/components/site-header";
import { RouteContent } from "@/components/route-content";
import { SiteFooter } from "@/components/site-footer";

const inter = Geist({ subsets: ["latin", "cyrillic"], variable: "--font-inter" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono" });
export const metadata: Metadata = { title: { default: "KAIZ", template: "%s · KAIZ" }, description: "AI olympiad preparation and discovery for school students in Kazakhstan.", applicationName: "KAIZ", openGraph: { title: "KAIZ", description: "AI olympiad preparation and discovery for school students in Kazakhstan.", type: "website" }, icons: { icon: "/favicon.svg" } };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning><body className={`${inter.variable} ${mono.variable} min-h-screen bg-background antialiased`}><ThemeProvider><SiteHeader/><RouteContent>{children}</RouteContent><SiteFooter/></ThemeProvider></body></html>;
}
