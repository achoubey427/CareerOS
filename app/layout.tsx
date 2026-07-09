import type { Metadata, Viewport } from 'next';
import { Inter, Space_Grotesk } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#020817',
};

export const metadata: Metadata = {
  title: 'Career OS — The AI-Powered Career Operating System',
  description:
    'Career OS is your AI-powered Career Operating System. Navigate your professional future with real-time insights, skill galaxies, and an intelligent AI navigator.',
  keywords: [
    'Career OS', 'AI Career', 'Career Planning', 'Skill Development',
    'AI Navigator', 'Career Intelligence', 'Professional Growth',
  ],
  robots: { index: true, follow: true },
  openGraph: {
    title: 'Career OS — The AI-Powered Career Operating System',
    description: 'Navigate your professional future with real-time AI insights.',
    type: 'website',
    url: 'https://careeros.ai',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Career OS — The AI-Powered Career Operating System',
    description: 'Navigate your professional future with real-time AI insights.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className={`${inter.variable} ${spaceGrotesk.variable} bg-space text-slate-200 antialiased`}>
        {/* Skip to main content — screen reader / keyboard accessibility */}
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}

