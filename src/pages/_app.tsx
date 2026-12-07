import AppShell from '@/components/fragments/AppShell'
import { CartProvider } from '@/contexts/CartContext'
import { ToasterProvider } from '@/contexts/ToasterContext'
import '@/styles/globals.css'
import { SessionProvider } from 'next-auth/react'
import type { AppProps } from 'next/app'

export default function App({
    Component,
    pageProps: { session, ...pageProps }
}: AppProps) {
    return (
        <SessionProvider session={session} refetchOnWindowFocus={false}>
            <ToasterProvider>
                <CartProvider>
                    <AppShell>
                        <Component {...pageProps} />
                    </AppShell>
                </CartProvider>
            </ToasterProvider>
        </SessionProvider>
    )
}
