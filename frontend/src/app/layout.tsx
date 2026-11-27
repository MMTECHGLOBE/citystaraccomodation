import type { Metadata } from 'next';
import { Outfit, Playfair_Display } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { SiteSettingsProvider } from '@/context/SiteSettingsContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { ErrorBoundary } from '@/components/ErrorBoundary';

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-outfit',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Travel View Hotel — Multi-Branch Luxury Hospitality',
  description:
    'Reserve luxury room categories across Damaturu, Gombe, and our expanding network of Travel View Hotel properties across Nigeria.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${outfit.variable} ${playfair.variable}`}>
      <body className="font-sans min-h-screen bg-surface-canvas text-ink-primary">
        <ThemeProvider>
          <ErrorBoundary>
            <SiteSettingsProvider>
              <AuthProvider>{children}</AuthProvider>
            </SiteSettingsProvider>
          </ErrorBoundary>
        </ThemeProvider>
      </body>
    </html>
  );
}
