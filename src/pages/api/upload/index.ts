import type { NextApiRequest, NextApiResponse } from 'next'
import {
    CloudinaryCollection,
    deleteImageFromCloudinary,
    uploadImageToCloudinary
} from '@/lib/cloudinary/service'
import { response } from '@/utils/responseApi'
import { verify } from '@/utils/verifyToken'

const VALID_COLLECTIONS = new Set<CloudinaryCollection>(['products', 'users'])
const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/
const VALID_ASSET_NAME_REGEX = /^[a-zA-Z0-9_-]{1,40}$/
const VALID_IMAGE_DATA_URL_REGEX =
    /^data:image\/(png|jpe?g|webp|gif|avif);base64,([A-Za-z0-9+/=]+)$/i
const MAX_IMAGE_BYTES = 1048576 // 1MB

export const config = {
    api: {
        bodyParser: {
            sizeLimit: '4mb'
        }
    }
}

function isAuthorizedForCollection(
    decoded: { id?: string; role?: string },
    collection: CloudinaryCollection,
    id: string
): boolean {
    if (collection === 'products') {
        return decoded.role === 'admin'
    }
    return decoded.id === id || decoded.role === 'admin'
}

export default async function handler(
    req: NextApiRequest,
    res: NextApiResponse
) {
    if (req.method === 'POST') {
        verify(
            req,
            res,
            false,
            async (decoded: { id?: string; role?: string }) => {
                try {
                    const { file, collection, id, assetName } = req.body ?? {}

                    if (
                        !VALID_COLLECTIONS.has(collection) ||
                        typeof id !== 'string' ||
                        !VALID_ID_REGEX.test(id)
                    ) {
                        return response(res, false, 400, 'Invalid target')
                    }

                    if (
                        assetName !== undefined &&
                        (typeof assetName !== 'string' ||
                            !VALID_ASSET_NAME_REGEX.test(assetName))
                    ) {
                        return response(res, false, 400, 'Invalid asset name')
                    }

                    if (!isAuthorizedForCollection(decoded, collection, id)) {
                        return response(res, false, 403, 'Unauthorized')
                    }

                    if (typeof file !== 'string') {
                        return response(res, false, 400, 'Invalid image payload')
                    }

                    const match = file.match(VALID_IMAGE_DATA_URL_REGEX)
                    if (!match) {
                        return response(
                            res,
                            false,
                            400,
                            'Unsupported image format'
                        )
                    }

                    const byteLength = Buffer.from(match[2], 'base64').byteLength
                    if (byteLength > MAX_IMAGE_BYTES) {
                        return response(
                            res,
                            false,
                            400,
                            'Image size should not exceed 1MB'
                        )
                    }

                    const url = await uploadImageToCloudinary(
                        file,
                        collection,
                        id,
                        assetName
                    )
                    return response(res, true, 200, 'success', { url })
                } catch (error) {
                    console.error('POST /api/upload error:', error)
                    return response(res, false, 500, 'Failed to upload image')
                }
            }
        )
    } else if (req.method === 'DELETE') {
        verify(
            req,
            res,
            false,
            async (decoded: { id?: string; role?: string }) => {
                try {
                    const collection = req.query.collection?.toString() as
                        | CloudinaryCollection
                        | undefined
                    const id = req.query.id?.toString()
                    const url = req.query.url?.toString()

                    if (
                        !collection ||
                        !VALID_COLLECTIONS.has(collection) ||
                        !id ||
                        !VALID_ID_REGEX.test(id)
                    ) {
                        return response(res, false, 400, 'Invalid target')
                    }

                    if (!isAuthorizedForCollection(decoded, collection, id)) {
                        return response(res, false, 403, 'Unauthorized')
                    }

                    await deleteImageFromCloudinary(collection, id, url)
                    return response(res, true, 200, 'success')
                } catch (error) {
                    console.error('DELETE /api/upload error:', error)
                    return response(res, false, 500, 'Failed to delete image')
                }
            }
        )
    } else {
        return response(res, false, 405, 'Method Not Allowed')
    }
}
