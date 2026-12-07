/* eslint-disable @typescript-eslint/no-empty-object-type */
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import Select from '@/components/ui/Select'
import {
    Dispatch,
    FormEvent,
    SetStateAction,
    useContext,
    useState
} from 'react'
import styles from './ModalAddProduct.module.scss'
import { Product } from '@/types/product.type'
import InputFile from '@/components/ui/InputFile'
import productServices from '@/services/product'
import uploadService from '@/services/upload'
import { ToasterContext } from '@/contexts/ToasterContext'

type Proptypes = {
    setModalAddProducts: Dispatch<SetStateAction<boolean>>
    setProductsData: Dispatch<SetStateAction<Product[]>>
}

const ModalAddProduct = (props: Proptypes) => {
    const { setToaster } = useContext(ToasterContext)
    const { setModalAddProducts, setProductsData } = props
    const [isLoading, setIsLoading] = useState(false)
    const [stockCount, setStockCount] = useState([{ type: '', qty: 0 }])
    const [uploadedImage, setUploadedImage] = useState<File | null>(null)
    const [galleryFiles, setGalleryFiles] = useState<File[]>([])

    const handleStock = (e: any, i: number, type: string) => {
        const newStockCount: any = [...stockCount]
        newStockCount[i][type] =
            type === 'qty' ? Number(e.target.value) : e.target.value
        setStockCount(newStockCount)
    }

    const validateImageSize = (file: File) => {
        const maxSize = 1 * 1024 * 1024 // 1MB in bytes
        if (file.size >= maxSize) {
            setToaster({
                variant: 'danger',
                message: 'Image size should not exceed 1MB'
            })
            return false
        }
        return true
    }

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        setIsLoading(true)
        const form: any = event.target as HTMLFormElement

        const file = form.image.files[0]
        if (file && !validateImageSize(file)) {
            setIsLoading(false)
            return
        }

        if (galleryFiles.some(galleryFile => !validateImageSize(galleryFile))) {
            setIsLoading(false)
            return
        }

        const data = {
            name: form.name.value,
            price: Number(form.price.value),
            category: form.category.value,
            availability: form.availability.value,
            stock: stockCount.map(stock => ({
                type: stock.type,
                qty: Number(stock.qty)
            })),
            description: form.description.value, // Add description
            image: null,
            gallery: [] as string[]
        }

        try {
            const result = await productServices.addProduct(data)
            if (result.status !== 200) {
                throw new Error('Failed to add product')
            }

            const productId = result.data.data.id
            const updatePayload: { image?: string; gallery?: string[] } = {}

            if (file) {
                updatePayload.image = await uploadService.uploadImage(
                    file,
                    'products',
                    productId
                )
            }

            if (galleryFiles.length > 0) {
                const timestamp = Date.now()
                updatePayload.gallery = await Promise.all(
                    galleryFiles.map((galleryFile, index) =>
                        uploadService.uploadImage(
                            galleryFile,
                            'products',
                            productId,
                            `gallery-${timestamp}-${index}`
                        )
                    )
                )
            }

            if (updatePayload.image || updatePayload.gallery) {
                const updateResult = await productServices.updateProduct(
                    productId,
                    updatePayload
                )
                if (updateResult.status !== 200) {
                    throw new Error('Failed to save product image')
                }
            }

            setIsLoading(false)
            setUploadedImage(null)
            setGalleryFiles([])
            form.reset()
            setModalAddProducts(false)
            const { data: productsResponse } =
                await productServices.getAllProducts()
            setProductsData(productsResponse.data)
            setToaster({
                variant: 'success',
                message: 'Successfully Added New Product'
            })
        } catch (error) {
            console.error(error)
            setIsLoading(false)
            setToaster({
                variant: 'danger',
                message: 'Failed to Add Product'
            })
        }
    }

    return (
        <Modal onClose={() => setModalAddProducts(false)}>
            <h1>Add Product</h1>
            <form className={styles.form} onSubmit={handleSubmit}>
                <Input
                    label='Name'
                    name='name'
                    type='text'
                    placeholder='Insert Product Name'
                />
                <Input
                    label='Price'
                    name='price'
                    type='number'
                    placeholder='Product Price'
                />
                <Input
                    label='Description'
                    name='description'
                    type='text'
                    placeholder='Insert Product Description'
                />
                <Select
                    label='Category'
                    name='category'
                    options={[
                        { value: 'Keychain', label: 'Keychain' },
                        { value: 'Artprint', label: 'Artprint' },
                        { value: 'Services', label: 'Services' }
                    ]}
                />
                <Select
                    label='Availability'
                    name='availability'
                    options={[
                        { value: 'Available', label: 'Available' },
                        { value: 'Sold', label: 'Out Of Stock' },
                        { value: 'Unavailable', label: 'Unavailable' }
                    ]}
                />
                <label htmlFor='stock'>Stock</label>
                {stockCount.map(
                    (item: { type: string; qty: number }, i: number) => (
                        <div className={styles.form__stock} key={i}>
                            <div className={styles.form__stock__item}>
                                <Input
                                    label='Type'
                                    name='type'
                                    type='text'
                                    placeholder='Insert Stock Type'
                                    onChange={e => handleStock(e, i, 'type')}
                                />
                            </div>
                            <div className={styles.form__stock__item}>
                                <Input
                                    label='QTY'
                                    name='qty'
                                    type='number'
                                    placeholder='Insert Stock QTY'
                                    onChange={e => handleStock(e, i, 'qty')}
                                />
                            </div>
                        </div>
                    )
                )}
                <Button
                    type='button'
                    className={styles.form__stock_button}
                    onClick={() =>
                        setStockCount([...stockCount, { type: '', qty: 0 }])
                    }
                >
                    Add New Stock
                </Button>
                <label htmlFor='image'>Image</label>
                <InputFile
                    name='image'
                    uploadedImage={uploadedImage}
                    setUploadedImage={setUploadedImage}
                />
                <div className={styles.form__gallery}>
                    <label htmlFor='gallery'>
                        Gallery Images (optional, max 4)
                    </label>
                    <input
                        id='gallery'
                        name='gallery'
                        type='file'
                        accept='image/*'
                        multiple
                        onChange={e => {
                            const selected = Array.from(
                                e.currentTarget.files ?? []
                            ).slice(0, 4)
                            setGalleryFiles(selected)
                        }}
                    />
                    {galleryFiles.length > 0 && (
                        <span className={styles.form__gallery__hint}>
                            {galleryFiles.length} image(s) selected
                        </span>
                    )}
                </div>
                <Button type='submit' disabled={isLoading}>
                    {isLoading ? 'Adding Product...' : 'Add Product'}
                </Button>
            </form>
        </Modal>
    )
}

export default ModalAddProduct
