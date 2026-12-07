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
import styles from './ModalUpdateProduct.module.scss'
import { Product } from '@/types/product.type'
import InputFile from '@/components/ui/InputFile'
import productServices from '@/services/product'
import uploadService from '@/services/upload'
import FallbackImage from '@/components/ui/FallbackImage'
import { ToasterContext } from '@/contexts/ToasterContext'

type Proptypes = {
    updatedProduct: Product | any
    setUpdatedProduct: Dispatch<SetStateAction<boolean>>
    setProductsData: Dispatch<SetStateAction<Product[]>>
}

const ModalUpdateProduct = (props: Proptypes) => {
    const { setToaster } = useContext(ToasterContext)
    const { updatedProduct, setUpdatedProduct, setProductsData } = props
    const [isLoading, setIsLoading] = useState(false)
    const [stockCount, setStockCount] = useState(updatedProduct.stock)
    const [uploadedImage, setUploadedImage] = useState<File | null>(null)
    const [existingGallery, setExistingGallery] = useState<string[]>(
        Array.isArray(updatedProduct.gallery) ? updatedProduct.gallery : []
    )
    const [newGalleryFiles, setNewGalleryFiles] = useState<File[]>([])

    const handleStock = (e: any, i: number, type: string) => {
        const newStockCount: any = [...stockCount]
        newStockCount[i][type] =
            type === 'qty' ? Number(e.target.value) : e.target.value
        setStockCount(newStockCount)
    }

    const updateProduct = async (
        newImageURL: string = updatedProduct.image,
        form: any,
        galleryURLs: string[] = existingGallery
    ) => {
        const data = {
            name: form.name.value,
            price: Number(form.price.value),
            category: form.category.value,
            availability: form.availability.value,
            stock: stockCount,
            description: form.description.value, // Add description
            image: newImageURL,
            gallery: galleryURLs
        }
        const result = await productServices.updateProduct(
            updatedProduct.id,
            data
        )
        if (result.status === 200) {
            setIsLoading(false)
            setUploadedImage(null)
            setNewGalleryFiles([])
            form.reset()
            setUpdatedProduct(false)
            const { data } = await productServices.getAllProducts()
            setProductsData(data.data)
            setToaster({
                variant: 'success',
                message: 'Successfully Updated Product'
            })
        } else {
            setIsLoading(false)
            setToaster({
                variant: 'danger',
                message: 'Failed to Update Product'
            })
        }
    }

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        setIsLoading(true)
        const form: any = event.target as HTMLFormElement
        const file: File | undefined = form.image.files[0]

        try {
            if (file && file.size >= 1048576) {
                setIsLoading(false)
                setToaster({
                    variant: 'danger',
                    message: 'Image size should not exceed 1MB'
                })
                return
            }

            if (newGalleryFiles.some(gFile => gFile.size >= 1048576)) {
                setIsLoading(false)
                setToaster({
                    variant: 'danger',
                    message: 'Each gallery image should not exceed 1MB'
                })
                return
            }

            const newImageURL = file
                ? await uploadService.uploadImage(
                      file,
                      'products',
                      updatedProduct.id
                  )
                : updatedProduct.image

            let uploadedGallery: string[] = []
            if (newGalleryFiles.length > 0) {
                const timestamp = Date.now()
                uploadedGallery = await Promise.all(
                    newGalleryFiles.map((gFile, idx) =>
                        uploadService.uploadImage(
                            gFile,
                            'products',
                            updatedProduct.id,
                            `gallery-${timestamp}-${idx}`
                        )
                    )
                )
            }

            const combinedGallery = [...existingGallery, ...uploadedGallery].slice(
                0,
                4
            )
            await updateProduct(newImageURL, form, combinedGallery)
        } catch (error) {
            console.error(error)
            setIsLoading(false)
            setToaster({
                variant: 'danger',
                message: 'Failed to Update Product'
            })
        }
    }

    return (
        <Modal onClose={() => setUpdatedProduct(false)}>
            <h1>Edit Product</h1>
            <form className={styles.form} onSubmit={handleSubmit}>
                <Input
                    label='Name'
                    name='name'
                    type='text'
                    placeholder='Insert Product Name'
                    defaultValue={updatedProduct.name}
                />
                <Input
                    label='Price'
                    name='price'
                    type='number'
                    placeholder='Product Price'
                    defaultValue={updatedProduct.price}
                />
                <Input
                    label='Description'
                    name='description'
                    type='text'
                    placeholder='Insert Product Description'
                    defaultValue={updatedProduct.description}
                />
                <Select
                    label='Category'
                    name='category'
                    options={[
                        { value: 'Keychain', label: 'Keychain' },
                        { value: 'Artprint', label: 'Artprint' },
                        { value: 'Services', label: 'Services' }
                    ]}
                    defaultValue={updatedProduct.category}
                />
                <Select
                    label='Availability'
                    name='availability'
                    options={[
                        { value: 'Available', label: 'Available' },
                        { value: 'Sold', label: 'Out Of Stock' },
                        { value: 'Unavailable', label: 'Unavailable' }
                    ]}
                    defaultValue={updatedProduct.availability}
                />
                <label htmlFor='image'>Image</label>
                <div className={styles.form__image}>
                    <FallbackImage
                        width={200}
                        height={200}
                        src={
                            uploadedImage
                                ? URL.createObjectURL(uploadedImage)
                                : updatedProduct.image || '/default-product.png'
                        }
                        alt='image'
                        className={styles.form__image__preview}
                    />
                    <InputFile
                        name='image'
                        uploadedImage={uploadedImage}
                        setUploadedImage={setUploadedImage}
                    />
                </div>
                <div className={styles.form__gallery}>
                    <label htmlFor='update-gallery'>
                        Gallery Images (max 4 total)
                    </label>
                    {existingGallery.length > 0 && (
                        <div className={styles.form__gallery__grid}>
                            {existingGallery.map((url, idx) => (
                                <div
                                    key={`${url}-${idx}`}
                                    className={styles.form__gallery__item}
                                >
                                    <FallbackImage
                                        src={url}
                                        alt={`Gallery ${idx + 1}`}
                                        width={64}
                                        height={64}
                                    />
                                    <button
                                        type='button'
                                        aria-label='Remove gallery image'
                                        onClick={() =>
                                            setExistingGallery(prev =>
                                                prev.filter((_, i) => i !== idx)
                                            )
                                        }
                                    >
                                        ×
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                    <input
                        id='update-gallery'
                        name='gallery'
                        type='file'
                        accept='image/*'
                        multiple
                        onChange={e => {
                            const remainingSlots = Math.max(
                                0,
                                4 - existingGallery.length
                            )
                            const selected = Array.from(
                                e.currentTarget.files ?? []
                            ).slice(0, remainingSlots)
                            setNewGalleryFiles(selected)
                        }}
                    />
                    {newGalleryFiles.length > 0 && (
                        <span className={styles.form__gallery__hint}>
                            +{newGalleryFiles.length} new gallery image(s)
                            selected
                        </span>
                    )}
                </div>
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
                                    defaultValue={item.type}
                                />
                            </div>
                            <div className={styles.form__stock__item}>
                                <Input
                                    label='QTY'
                                    name='qty'
                                    type='number'
                                    placeholder='Insert Stock QTY'
                                    onChange={e => handleStock(e, i, 'qty')}
                                    defaultValue={item.qty}
                                />
                            </div>
                        </div>
                    )
                )}
                <Button
                    type='button'
                    className={styles.form__stock__button}
                    onClick={() =>
                        setStockCount([...stockCount, { type: '', qty: 0 }])
                    }
                >
                    Add New Stock
                </Button>
                <Button type='submit' disabled={isLoading}>
                    {isLoading ? 'Updating Product...' : 'Update Product'}
                </Button>
            </form>
        </Modal>
    )
}

export default ModalUpdateProduct
