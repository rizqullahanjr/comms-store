/* eslint-disable @typescript-eslint/no-empty-object-type */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import styles from './ModalDeleteProduct.module.scss'
import { Dispatch, SetStateAction, useContext, useState } from 'react'
import { Product } from '@/types/product.type'
import productServices from '@/services/product'
import uploadService from '@/services/upload'
import { ToasterContext } from '@/contexts/ToasterContext'

type PropTypes = {
    setProductsData: Dispatch<SetStateAction<Product[]>>
    deletedProduct: Product | any
    setDeletedProduct: Dispatch<SetStateAction<{}>>
}

const ModalDeleteProduct = (props: PropTypes) => {
    const { setToaster } = useContext(ToasterContext)
    const { deletedProduct, setDeletedProduct, setProductsData } = props
    const [isLoading, setIsLoading] = useState(false)
    const handleDelete = async () => {
        setIsLoading(true)
        try {
            const result = await productServices.deleteProduct(
                deletedProduct.id
            )
            if (result.status === 200) {
                try {
                    const urlsToDelete = [
                        deletedProduct.image,
                        ...(Array.isArray(deletedProduct.gallery)
                            ? deletedProduct.gallery
                            : [])
                    ].filter(Boolean)

                    await Promise.all(
                        urlsToDelete.map(url =>
                            uploadService.deleteImage(
                                'products',
                                deletedProduct.id,
                                url
                            )
                        )
                    )
                } catch (err) {
                    console.error('Failed to delete product image:', err)
                }
                setIsLoading(false)
                setDeletedProduct({})
                const { data } = await productServices.getAllProducts()
                setProductsData(data.data)
                setToaster({
                    variant: 'success',
                    message: 'Product Deleted Successfully'
                })
            } else {
                setIsLoading(false)
                setToaster({
                    variant: 'danger',
                    message: 'Product Failed to Delete'
                })
            }
        } catch (error) {
            console.error(error)
            setIsLoading(false)
            setToaster({
                variant: 'danger',
                message: 'Product Failed to Delete'
            })
        }
    }
    return (
        <Modal onClose={() => setDeletedProduct({})}>
            <h1 className={styles.modal__title}>Are you sure?</h1>
            <Button
                type='button'
                onClick={() => {
                    handleDelete()
                }}
            >
                {isLoading ? 'Deleting...' : 'Yes, Delete'}
            </Button>
        </Modal>
    )
}

export default ModalDeleteProduct
