import './globals.css';
import { Inter } from 'next/font/google';
import { AppProviders } from '@/components/app-providers';
import { AppShell } from '@/components/app-shell';
import { Toaster } from '@/components/ui/toaster';

const inter = Inter({ subsets: ['latin'] });

export const metadata = {
  title: 'Soporte Mutual SER',
  description: 'Portal de Soporte y Operaciones de TI',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className={inter.className}>
        <AppProviders>
          <AppShell>{children}</AppShell>
          <Toaster />
        </AppProviders>
      </body>
    </html>
  );
}
