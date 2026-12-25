import type { Metadata } from "next"
import { Archivo, Barlow_Condensed } from "next/font/google"
import "./globals.css"

import Header from "@/components/layout/header/header"
import { MobileTabBar } from "@/components/layout/header/mobile-tab-bar"
import { Footer } from "@/components/layout/footer"
import { Providers } from "./providers"
import { SpeedInsights } from "@vercel/speed-insights/next"

const archivo = Archivo({ subsets: ["latin"], variable: "--font-archivo", display: "swap" })
const barlow = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-barlow",
  display: "swap",
})

export const metadata: Metadata = {
  title: {
    default: "MJD Football Scout",
    template: "%s | MJD Football Scout",
  },
  description:
    "Discover, compare, and shortlist football talent with player intelligence, Squad Builder, and structured recruitment workflows.",
  icons: {
    icon: "/favicon/favicon-96x96.png",
    apple: "/favicon/apple-touch-icon-180x180.png",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${archivo.variable} ${barlow.variable}`}
    >
      <body className="min-h-screen font-sans antialiased">
        <a
          href="#main-content"
          className="fixed top-3 left-3 z-[100] -translate-y-20 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-emerald-950 transition-transform focus:translate-y-0"
        >
          Skip to Content
        </a>
        <Providers>
          <Header />
          <main
            id="main-content"
            className="min-h-[calc(100dvh-4rem-1px)] pb-(--mobile-tab-offset) lg:min-h-[calc(100vh-7.5rem)] lg:pb-0"
          >
            {children}
          </main>
          <MobileTabBar />
          <Footer />
        </Providers>
        <SpeedInsights />
      </body>
    </html>
  )
}
