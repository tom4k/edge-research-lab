import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { ToastProvider } from '@/context/ToastContext';
import { AuthProvider } from '@/context/AuthContext';
import { DataProvider } from '@/context/DataContext';
import { SiteHeader } from '@/components/SiteHeader';
import { NavigationProgress } from '@/components/NavigationProgress';
import { SiteFooter } from '@/components/SiteFooter';
import { StructuredData } from '@/components/StructuredData';
import { getLabData } from '@/lib/getLabData';
import { DEFAULT_THEME, visitorThemeScript } from '@/lib/theme';
import { SITE_DESCRIPTION, SITE_NAME, openGraph } from '@/lib/pageMetadata';
import { SITE_URL } from '@/lib/siteUrl';

export const revalidate = 0;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  // The canonical address is set on each page: here, pages without their own would point to the home page.
  openGraph,
  twitter: { card: 'summary_large_image' },
  robots: { index: true, follow: true },
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION || undefined }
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
        <StructuredData />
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
