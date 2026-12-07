/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-empty-object-type */
/* eslint-disable @typescript-eslint/no-explicit-any */
import CheckoutView from '@/components/views/checkout'
import productServices from '@/services/product'
import userServices from '@/services/user'
import { useSession } from 'next-auth/react'
import Head from 'next/head'
import { useEffect, useState } from 'react'

const CartPage = () => {
    const { data: sessionData, status } = useSession()
    const [products, setProducts] = useState([])
    const [profile, setProfile] = useState(null)

    const isAuthenticated =
        status === 'authenticated' &&
        Boolean((sessionData as any)?.accessToken)
    const userId =
        ((sessionData?.user as any)?.id as string | undefined) ||
        ((sessionData?.user as any)?.email as string | undefined) ||
        ''

    const getProfile = async () => {
        try {
            const { data } = await userServices.getProfile()
            setProfile(data?.data ?? null)
        } catch (error) {
            console.error('Failed to load profile:', error)
            setProfile(null)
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
        if (isAuthenticated) {
            getProfile()
        }
    }, [isAuthenticated, userId])

    return (
        <>
            <Head>
                <title>Checkout | Comms Store</title>
            </Head>

            <CheckoutView
                profile={profile}
                products={products}
                setProfile={setProfile}
            />
        </>
    )
}

export default CartPage
