import NextAuth, { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import GoogleProvider from 'next-auth/providers/google'

import jwt from 'jsonwebtoken'
import { compare } from 'bcryptjs'

import { signIn, signInWithGoogle } from '@/services/auth/services'
import { retrieveDataById } from '@/lib/firebase/service'
import { IUsers } from '@/types/database'

const authOptions: NextAuthOptions = {
    secret: process.env.NEXTAUTH_SECRET,
    providers: [
        CredentialsProvider({
            type: 'credentials',
            name: 'Credentials',
            credentials: {
                email: { label: 'Email', type: 'email' },
                password: { label: 'Password', type: 'password' }
            },
            async authorize(credentials) {
                try {
                    const { email, password } = credentials as {
                        email: string
                        password: string
                    }
                    const user = await signIn(email)
                    if (user) {
                        const passwordConfirm = await compare(
                            password,
                            user.password ?? ''
                        )
                        if (passwordConfirm) {
                            return user
                        }
                        return null
                    } else {
                        return null
                    }
                } catch (error) {
                    console.error('NextAuth authorize error:', error)
                    return null
                }
            }
        }),
        GoogleProvider({
            clientId: process.env.GOOGLE_OAUTH_CLIENT_ID || '',
            clientSecret: process.env.GOOGLE_OAUTH_CLIENT_SECRET || ''
        })
    ],
    session: {
        strategy: 'jwt'
    },
    pages: {
        signIn: '/auth/login'
    },
    callbacks: {
        async jwt({ token, account, user, trigger, session }) {
            if (account?.provider === 'credentials') {
                token.id = user.id
                token.fullname = user.name
                token.email = user.email
                token.image = user.image
                token.phone = user.phone
                token.role = user.role
            }

            if (account?.provider == 'google') {
                try {
                    await signInWithGoogle(user, (data: IUsers | null) => {
                        if (data) {
                            token.id = data?.id
                            token.fullname = data?.fullname
                            token.email = data?.email
                            token.image = data?.image
                            token.phone = data?.phone
                            token.role = data?.role
                        }
                    })
                } catch (error) {
                    console.error('NextAuth Google sign-in error:', error)
                }
            }

            if (trigger === 'update' && session) {
                if (typeof session.image === 'string') {
                    token.image = session.image
                }
                if (typeof session.fullname === 'string') {
                    token.fullname = session.fullname
                    token.name = session.fullname
                }
                if (typeof session.name === 'string') {
                    token.name = session.name
                }
                if (typeof session.phone === 'string') {
                    token.phone = session.phone
                }
            }

            return token
        },

        async session({ session, token }) {
            if (token.id) {
                try {
                    const latestUser = (await retrieveDataById(
                        'users',
                        token.id as string
                    )) as Partial<IUsers> | undefined
                    if (latestUser) {
                        if (typeof latestUser.image === 'string') {
                            token.image = latestUser.image
                        }
                        if (typeof latestUser.fullname === 'string') {
                            token.fullname = latestUser.fullname
                            token.name = latestUser.fullname
                        }
                        if (typeof latestUser.phone === 'string') {
                            token.phone = latestUser.phone
                        }
                        if (typeof latestUser.role === 'string') {
                            token.role = latestUser.role
                        }
                    }
                } catch (error) {
                    console.error('NextAuth session sync error:', error)
                }
            }

            if ('id' in token) {
                session.user.id = token.id as string
            }

            if ('name' in token) {
                session.user.name = token.name
            }

            if ('email' in token) {
                session.user.email = token.email
            }

            if ('image' in token) {
                session.user.image = token.image as string
            }

            if ('phone' in token) {
                session.user.phone = token.phone as string
            }

            if ('role' in token) {
                session.user.role = token.role as string
            }

            session.accessToken = jwt.sign(
                token,
                process.env.NEXTAUTH_SECRET || '',
                {
                    algorithm: 'HS256'
                }
            )

            return session
        }
    }
}

export default NextAuth(authOptions)
