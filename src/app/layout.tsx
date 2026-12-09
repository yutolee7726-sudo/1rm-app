import IosInstallPrompt from "@/components/IosInstallPrompt";
import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'LIKE 1RM',
  description: 'CREATED BY JAEHYO · 크로스핏 1RM 트래커',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'LIKE 1RM',
  },
};

export const viewport: Viewport = {
  themeColor: '#090D16',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className="bg-[#090D16] text-slate-50 antialiased selection:bg-sky-500/30">
        {children}
        <IosInstallPrompt />
      </body>
    </html>
  );
}
