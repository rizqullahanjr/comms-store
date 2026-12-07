/* eslint-disable @typescript-eslint/no-explicit-any */
import {
    Dispatch,
    SetStateAction,
    createContext,
    useCallback,
    useEffect,
    useMemo,
    useState
} from 'react'
import { useSession } from 'next-auth/react'
import { setAuthToken } from '@/lib/axios/instance'
import userServices from '@/services/user'

type CartContextValue = {
    cart: any[]
    setCart: Dispatch<SetStateAction<any[]>>
    cartCount: number
    refreshCart: () => Promise<void>
}

const CartContext = createContext<CartContextValue>({
    cart: [],
    setCart: () => {},
    cartCount: 0,
    refreshCart: async () => {}
})

const CartProvider = ({ children }: { children: React.ReactNode }) => {
    const { data: sessionData, status } = useSession()
    const [cart, setCart] = useState<any[]>([])

    const accessToken = (sessionData as any)?.accessToken as string | undefined
    const userId =
        ((sessionData?.user as any)?.id as string | undefined) ||
        ((sessionData?.user as any)?.email as string | undefined) ||
        ''
    const hasToken = Boolean(accessToken)

    useEffect(() => {
        if (status !== 'loading') {
            setAuthToken(accessToken ?? null)
        }
    }, [status, accessToken])

    const refreshCart = useCallback(async () => {
        if (status !== 'authenticated' || !hasToken) {
            setCart([])
            return
        }
        try {
            const { data } = await userServices.getCart()
            setCart(Array.isArray(data?.data) ? data.data : [])
        } catch (error) {
            console.error('Failed to load cart:', error)
            setCart([])
        }
    }, [status, hasToken])

    useEffect(() => {
        if (status === 'authenticated' && hasToken) {
            refreshCart()
        } else if (status === 'unauthenticated') {
            setCart([])
        }
    }, [status, userId, hasToken, refreshCart])

    const cartCount = useMemo(
        () =>
            cart.reduce(
                (sum: number, item: { qty?: number }) =>
                    sum + (Number(item?.qty) || 0),
                0
            ),
        [cart]
    )

    return (
        <CartContext.Provider
            value={{ cart, setCart, cartCount, refreshCart }}
        >
            {children}
        </CartContext.Provider>
    )
}

export { CartContext, CartProvider }
