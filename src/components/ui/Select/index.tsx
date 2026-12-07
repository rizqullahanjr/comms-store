/* eslint-disable @typescript-eslint/no-explicit-any */
import { ChangeEvent } from 'react'
import styles from './Select.module.scss'

type Option = {
    value: string
    label: string
    selected?: boolean
}

type PropTypes = {
    label?: string
    name: string
    defaultValue?: string
    value?: string
    disabled?: boolean
    onChange?: (e: ChangeEvent<HTMLSelectElement>) => void
    className?: string
    options: Option[] | any
}

const Select = (props: PropTypes) => {
    const {
        label,
        name,
        defaultValue,
        value,
        disabled,
        onChange,
        className,
        options
    } = props

    const resolvedDefaultValue =
        value === undefined
            ? (defaultValue ??
              options?.find((option: Option) => option.selected)?.value)
            : undefined

    return (
        <div className={`${styles.container} ${className || ''}`}>
            {label && <label htmlFor={name}>{label}</label>}
            <select
                name={name}
                id={name}
                value={value}
                defaultValue={resolvedDefaultValue}
                disabled={disabled}
                onChange={onChange}
                className={styles.container__select}
            >
                {options.map((option: Option) => (
                    <option key={option.value ?? option.label} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
        </div>
    )
}

export default Select
