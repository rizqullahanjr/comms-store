import type { NextApiRequest, NextApiResponse } from 'next'
import { signUp } from '@/services/auth/services'
import { response } from '@/utils/responseApi'

export default async function handler(
    req: NextApiRequest,
    res: NextApiResponse
) {
    if (req.method === 'POST') {
        try {
            await signUp(req.body, (status: boolean) => {
                response(
                    res,
                    status,
                    status ? 200 : 400,
                    status ? 'success' : 'failed'
                )
            })
        } catch (error) {
            console.error('POST /api/user/register error:', error)
            response(res, false, 500, 'Internal Server Error')
        }
    } else {
        response(res, false, 405, 'Method Not Allowed')
    }
}
