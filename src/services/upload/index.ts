import instance from '@/lib/axios/instance'

export type UploadCollection = 'products' | 'users'

const MAX_IMAGE_SIZE_BYTES = 1048576 // 1MB

function fileToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => {
            if (typeof reader.result === 'string') {
                resolve(reader.result)
            } else {
                reject(new Error('Failed to read file'))
            }
        }
        reader.onerror = () => reject(reader.error ?? new Error('File read error'))
        reader.readAsDataURL(file)
    })
}

const uploadService = {
    /**
     * Validates and uploads an image file to Cloudinary via /api/upload, returning the secure image URL.
     */
    uploadImage: async (
        file: File,
        collection: UploadCollection,
        id: string,
        assetName?: string
    ): Promise<string> => {
        if (!file.type.startsWith('image/')) {
            throw new Error('File must be an image')
        }
        if (file.size >= MAX_IMAGE_SIZE_BYTES) {
            throw new Error('Image size should not exceed 1MB')
        }

        const dataUrl = await fileToDataUrl(file)
        const { data } = await instance.post('/api/upload', {
            file: dataUrl,
            collection,
            id,
            ...(assetName ? { assetName } : {})
        })

        if (!data?.status || !data?.data?.url) {
            throw new Error(data?.message || 'Failed to upload image')
        }

        return data.data.url
    },

    /**
     * Deletes a previously uploaded Cloudinary image via /api/upload.
     */
    deleteImage: async (
        collection: UploadCollection,
        id: string,
        url?: string | null
    ): Promise<boolean> => {
        const { data } = await instance.delete('/api/upload', {
            params: {
                collection,
                id,
                url: url ?? ''
            }
        })
        return Boolean(data?.status)
    }
}

export default uploadService
