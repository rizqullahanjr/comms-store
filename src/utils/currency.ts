/* eslint-disable @typescript-eslint/no-explicit-any */
const convertIDR = (value: number | any) => {
    const numericValue = Number(value)
    const safeValue = Number.isFinite(numericValue) ? numericValue : 0
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0
    }).format(safeValue)
}

export default convertIDR
