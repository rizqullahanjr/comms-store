import ProductsView from '@/components/views/products'
import productServices from '@/services/product'
import Head from 'next/head'
import { useEffect, useState } from 'react'

const ProductsPage = () => {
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
                <title>Products | Comms Store</title>
            </Head>
            
            <ProductsView products={products} />
        </>
    )
}

export default ProductsPage
