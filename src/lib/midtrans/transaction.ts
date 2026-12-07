/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unsafe-function-type */
import snap from './init'

const createTransaction = async (params: any, callback: Function) => {
    try {
        const transaction = await snap.createTransaction(params)
        return callback(transaction)
    } catch (error) {
        console.error('Midtrans createTransaction error:', error)
        return callback(null, error)
    }
}

const getTransaction = async (order_id: string, callback: Function) => {
    try {
        const res = await snap.transaction.status(order_id)
        return callback(res)
    } catch (error) {
        console.error('Midtrans getTransaction error:', error)
        return callback(null, error)
    }
}

export { createTransaction, getTransaction }
