import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { ToastProvider } from '@/context/ToastContext';
import { AuthProvider } from '@/context/AuthContext';
import { DataProvider } from '@/context/DataContext';
import { SiteHeader } from '@/components/SiteHeader';
import { NavigationProgress } from '@/components/NavigationProgress';
import { SiteFooter } from '@/components/SiteFooter';
import { getLabData } from '@/lib/getLabData';
import { DEFAULT_THEME, visitorThemeScript } from '@/lib/theme';

export const revalidate = 0;

export const metadata: Metadata = {
  title: 'PULSE Lab, IIIT Kottayam',
  description: 'PULSE (Pervasive Ubiquitous Learning Systems for Everyone) is a research lab at IIIT Kottayam.'
};

const display = localFont({
  src: [
    { path: './fonts/arch600.woff2', weight: '600' },
    { path: './fonts/arch800.woff2', weight: '800' }
  ],
  variable: '--font-display'
});
const body = localFont({
  src: [
    { path: './fonts/plex400.woff2', weight: '400' },
    { path: './fonts/plex600.woff2', weight: '600' }
  ],
  variable: '--font-body'
});
const mono = localFont({ src: './fonts/mono400.woff2', weight: '400', variable: '--font-mono', preload: false });

export default async function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const initialData = await getLabData();

  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} ${mono.variable}`}
      data-scroll-behavior="smooth"
      data-theme={initialData.settings.themeMode || DEFAULT_THEME}
      // The script below may change data-theme before React starts.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: visitorThemeScript }} />
      </head>
      <body>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <NavigationProgress />
        <ToastProvider>
          <AuthProvider>
            <DataProvider initialData={initialData}>
              <SiteHeader />
              <main id="main-content" tabIndex={-1}>
                {children}
              </main>
              <SiteFooter />
            </DataProvider>
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
