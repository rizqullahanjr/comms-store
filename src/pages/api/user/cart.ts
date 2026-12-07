/* eslint-disable @typescript-eslint/no-explicit-any */
import type { NextApiRequest, NextApiResponse } from 'next'
import { retrieveDataById, updateData } from '@/lib/firebase/service'
import { verify } from '@/utils/verifyToken'
import { response } from '@/utils/responseApi'

export default async function handler(
    req: NextApiRequest,
    res: NextApiResponse
) {
    if (req.method === 'GET') {
        verify(req, res, false, async (decoded: { id: string }) => {
            try {
                const user: any = await retrieveDataById('users', decoded.id)
                response(res, true, 200, 'success', user?.carts ?? [])
            } catch (error) {
                console.error('GET /api/user/cart error:', error)
                response(res, false, 500, 'Internal Server Error', [])
            }
        })
    } else if (req.method === 'PUT') {
        const { data } = req.body
        verify(req, res, false, async (decoded: { id: string }) => {
            try {
                await updateData('users', decoded.id, data, (result: boolean) => {
                    if (result) {
                        response(res, true, 200, 'success', data)
                    } else {
                        response(res, false, 400, 'failed', [])
                    }
                })
            } catch (error) {
                console.error('PUT /api/user/cart error:', error)
                response(res, false, 500, 'Internal Server Error', [])
            }
        })
    } else {
        response(res, false, 405, 'Method Not Allowed')
    }
}

export const config = {
    api: {
        externalResolver: true
    }
}
