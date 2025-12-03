
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/hooks/use-auth';
import { Toaster } from '@/components/ui/toaster';
import { FirebaseProvider } from '@/firebase/provider';
import { CartProvider } from '@/context/cart-context';
import { ThemeProvider } from '@/components/theme-provider';
import { InventoryProvider } from '@/contexts/inventory-context';
import AppContent from './app-content';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Soporte Mutual Ser',
  description: 'Portal de Soporte y Gestión de TI',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <FirebaseProvider>
            <AuthProvider>
              <InventoryProvider>
                <CartProvider>
                  <AppContent>
                    {children}
                  </AppContent>
                  <Toaster />
                </CartProvider>
              </InventoryProvider>
            </AuthProvider>
          </FirebaseProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
