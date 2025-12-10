import { CartPageComponent } from '@/components/cart-page';
import { CartProvider } from '@/context/cart-context';

export default function CartPage() {
    return (
        <CartProvider>
            <CartPageComponent />
        </CartProvider>
    )
}
