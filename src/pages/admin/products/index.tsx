import ProductsAdminView from '@/components/views/admin/Products'
import productServices from '@/services/product'
import { useEffect, useState } from 'react'

const AdminProductsPage = () => {
    const [products, setProducts] = useState([])
    const getAllProducts = async () => {
        try {
            const { data } = await productServices.getAllProducts()
            setProducts(data?.data ?? [])
        } catch (error) {
            console.error('Failed to load admin products:', error)
            setProducts([])
        }
    }
    useEffect(() => {
        getAllProducts()
    }, [])

    return <ProductsAdminView products={products} />
}

export default AdminProductsPage
