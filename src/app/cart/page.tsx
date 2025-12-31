import { CartPageComponent } from '@/components/cart-page';
import { CartProvider } from '@/context/cart-context';
import { AppShell } from '@/components/app-shell';

export default function CartPage() {
    return (
        <AppShell>
            <CartProvider>
                <CartPageComponent />
            </CartProvider>
        </AppShell>
    )
}
