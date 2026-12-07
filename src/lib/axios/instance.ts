/* eslint-disable @typescript-eslint/no-explicit-any */
import axios from 'axios'
import { getSession } from 'next-auth/react'

const headers = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'Cache-Control': 'no-cache',
    Expires: 0
}

let cachedAccessToken: string | null = null
let tokenInitialized = false
let inflightSessionPromise: Promise<string | null> | null = null

export function setAuthToken(token: string | null) {
    cachedAccessToken = token
    tokenInitialized = true
}

async function resolveAccessToken(): Promise<string | null> {
    if (cachedAccessToken) {
        return cachedAccessToken
    }

    if (tokenInitialized && !cachedAccessToken) {
        return null
    }

    if (!inflightSessionPromise) {
        inflightSessionPromise = getSession({ broadcast: false })
            .then((session: any) => {
                const token = session?.accessToken ?? null
                cachedAccessToken = token
                tokenInitialized = true
                return token
            })
            .catch(() => null)
            .finally(() => {
                inflightSessionPromise = null
            })
    }

    return inflightSessionPromise
}

const instance = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL,
    headers,
    timeout: 60 * 1000
})

instance.interceptors.request.use(
    async request => {
        const accessToken = await resolveAccessToken()
        if (!accessToken) return request
        request.headers.Authorization = `Bearer ${accessToken}`
        return request
    },
    error => Promise.reject(error)
)

instance.interceptors.response.use(
    config => config,
    error => Promise.reject(error)
)

export default instance
