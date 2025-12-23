
import './globals.css';
import { Inter } from 'next/font/google';
import { AppProviders } from '@/components/app-providers';

const inter = Inter({ subsets: ['latin'] });

export const metadata = {
  title: 'Soporte Mutual SER',
  description: 'Portal de Soporte y Operaciones de TI',
  icons: {
    icon: 'https://i.ibb.co/CkMz0JR/Logo-Gerencia-de-TI-Icono.png',
  },
};

// This is now a pure server component.
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <link rel="icon" href="https://i.ibb.co/CkMz0JR/Logo-Gerencia-de-TI-Icono.png" sizes="any" />
      </head>
      <body className={inter.className}>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
