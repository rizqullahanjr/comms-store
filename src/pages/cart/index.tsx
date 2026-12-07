/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-empty-object-type */
import CartView from '@/components/views/cart'
import { CartContext } from '@/contexts/CartContext'
import productServices from '@/services/product'
import Head from 'next/head'
import { useContext, useEffect, useState } from 'react'

const CartPage = () => {
    const { cart, setCart } = useContext(CartContext)
    const [products, setProducts] = useState([])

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
