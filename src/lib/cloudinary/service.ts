import { getCloudinary } from './init'

export type CloudinaryCollection = 'products' | 'users'

export function buildCloudinaryPublicId(
    collection: CloudinaryCollection,
    id: string,
    assetName?: string
): string {
    const resolvedAsset =
        assetName || (collection === 'users' ? 'profile' : 'main')
    return `comms-store/${collection}/${id}/${resolvedAsset}`
}

export function extractCloudinaryPublicId(url: string): string | null {
    const match = url.match(/\/upload\/(?:v\d+\/)?(.+?)(?:\.[^./?#]+)?(?:\?.*)?$/)
    return match?.[1] ?? null
}

/**
 * Uploads a validated image data URI to Cloudinary and returns its secure HTTPS URL.
 */
export async function uploadImageToCloudinary(
    fileDataUrl: string,
    collection: CloudinaryCollection,
    id: string,
    assetName?: string
): Promise<string> {
    const cloudinary = getCloudinary()
    const publicId = buildCloudinaryPublicId(collection, id, assetName)

    const result = await cloudinary.uploader.upload(fileDataUrl, {
        public_id: publicId,
        overwrite: true,
        invalidate: true,
        resource_type: 'image'
    })

    return result.secure_url
}

/**
 * Deletes an image from Cloudinary; skips non-Cloudinary URLs (such as legacy Firebase URLs) gracefully.
 */
export async function deleteImageFromCloudinary(
    collection: CloudinaryCollection,
    id: string,
    url?: string | null
): Promise<boolean> {
    if (url && !url.includes('res.cloudinary.com')) {
        return true
    }

    const cloudinary = getCloudinary()
    const publicId =
        (url ? extractCloudinaryPublicId(url) : null) ??
        buildCloudinaryPublicId(collection, id)

    const result = await cloudinary.uploader.destroy(publicId, {
        resource_type: 'image',
        invalidate: true
    })

    return result?.result === 'ok' || result?.result === 'not found'
}
