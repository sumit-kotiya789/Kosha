import type { Metadata } from "next";
import { Eczar, Mukta } from "next/font/google";
import type { ReactNode } from "react";
import { Alerts } from "@/components/Alerts";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { VaultProvider } from "@/lib/vault";
import { WalletProvider } from "@/lib/wallet";
import "./globals.css";

const eczar = Eczar({ subsets: ["latin", "devanagari"], variable: "--font-eczar" });
const mukta = Mukta({ subsets: ["latin"], weight: ["400", "600"], variable: "--font-mukta" });

export const metadata: Metadata = {
  title: { default: "Kosha", template: "%s | Kosha" },
  description: "A demo ERC-4626 yield vault on BNB Smart Chain. Tokens have no value and the yield is simulated.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${eczar.variable} ${mukta.variable}`} suppressHydrationWarning>
      <body className="font-sans text-base leading-relaxed">
        <WalletProvider>
          <VaultProvider>
            <Header />
            <Alerts />
            <main id="main" className="mx-auto max-w-7xl px-4 pt-8 pb-16 sm:px-6">
              {children}
            </main>
            <Footer />
          </VaultProvider>
        </WalletProvider>
      </body>
    </html>
  );
}
