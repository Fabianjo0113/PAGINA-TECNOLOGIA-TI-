import type { Metadata } from 'next';
import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import AppShell from '@/components/app-shell';
import { CartProvider } from '@/context/cart-context';

export const metadata: Metadata = {
  title: 'Gerencia de T.I.',
  description: 'Aplicación para la gestión de actas de la Gerencia de T.I.',
  icons: {
    icon: 'https://i.ibb.co/sxPm1Kj/logo-ti.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=PT+Sans:wght@400;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased">
        <CartProvider>
          <AppShell>
            {children}
          </AppShell>
        </CartProvider>
        <Toaster />
      </body>
    </html>
  );
}
