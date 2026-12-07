/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-empty-object-type */
import DetailProductView from '@/components/views/detailProduct'
import { CartContext } from '@/contexts/CartContext'
import productServices from '@/services/product'
import { Product } from '@/types/product.type'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { useContext, useEffect, useState } from 'react'

const DetailProductPage = () => {
    const { id } = useRouter().query
    const { cart, setCart } = useContext(CartContext)
    const [product, setProduct] = useState<Product | {}>({})

    const getDetailProduct = async (productId: string) => {
        try {
            const { data } = await productServices.getDetailProduct(productId)
            setProduct(data?.data ?? {})
        } catch (error) {
            console.error('Failed to load product detail:', error)
            setProduct({})
        }
    }

    useEffect(() => {
        if (id) {
            getDetailProduct(id as string)
        }
    }, [id])

    return (
        <>
            <Head>
                <title>Detail Product | Comms Store</title>
            </Head>
            <DetailProductView
                product={product}
                cart={cart}
                setCart={setCart}
                productId={id}
            />
        </>
    )
}

export default DetailProductPage
