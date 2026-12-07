/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-empty-object-type */
/* eslint-disable @typescript-eslint/no-explicit-any */
import CartView from '@/components/views/cart'
import productServices from '@/services/product'
import userServices from '@/services/user'
import { useSession } from 'next-auth/react'
import Head from 'next/head'
import { useEffect, useState } from 'react'

const CartPage = () => {
    const session: any = useSession()
    const [products, setProducts] = useState([])
    const [cart, setCart] = useState([])

    const getCart = async () => {
        try {
            const { data } = await userServices.getCart()
            setCart(data?.data ?? [])
        } catch (error) {
            console.error('Failed to load cart:', error)
            setCart([])
        }
    }

    const getAllProducts = async () => {
        try {
            const { data } = await productServices.getAllProducts()
            setProducts(data?.data ?? [])
        } catch (error) {
            console.error('Failed to load products:', error)
            setProducts([])
        }
    }

    useEffect(() => {
        getAllProducts()
    }, [])

    useEffect(() => {
        if (session.data?.accessToken) {
            getCart()
        }
    }, [session])

    return (
        <>
            <Head>
                <title>Cart | Comms Store</title>
            </Head>
            <CartView cart={cart} products={products} setCart={setCart} />
        </>
    )
}

export default CartPage
