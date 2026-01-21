"use client";

import './globals.css';
import { Inter } from 'next/font/google';
import { ClientProviders } from '@/components/client-providers';
import Script from 'next/script';

const inter = Inter({ subsets: ['latin'] });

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
        <ClientProviders>{children}</ClientProviders>
        <Script src="https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.1.68/pdfmake.min.js" strategy="beforeInteractive" />
        <Script src="https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.1.68/vfs_fonts.js" strategy="beforeInteractive" />
        <Script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js" strategy="beforeInteractive" />
        <Script src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js" strategy="beforeInteractive" />
        <Script src="https://www.gstatic.com/firebasejs/8.10.1/firebase-auth.js" strategy="beforeInteractive" />
      </body>
    </html>
  );
}
