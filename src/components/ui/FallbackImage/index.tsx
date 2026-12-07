import Image, { ImageProps } from 'next/image'
import { useEffect, useState } from 'react'

type FallbackImageProps = ImageProps & {
    fallbackSrc?: string
}

/**
 * Renders a Next.js Image that gracefully falls back to a local placeholder if the remote asset fails to load.
 */
const FallbackImage = ({
    src,
    fallbackSrc = '/default-product.png',
    onError,
    alt,
    ...props
}: FallbackImageProps) => {
    const [imgSrc, setImgSrc] = useState(src || fallbackSrc)

    useEffect(() => {
        setImgSrc(src || fallbackSrc)
    }, [src, fallbackSrc])

    return (
        <Image
            {...props}
            src={imgSrc}
            alt={alt}
            onError={event => {
                if (imgSrc !== fallbackSrc) {
                    setImgSrc(fallbackSrc)
                }
                onError?.(event)
            }}
        />
    )
}

export default FallbackImage
