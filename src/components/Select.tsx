import type { ChangeEvent } from 'react';

import { ICONS } from '../constants/icons';


interface SelectOption {
    value: string;
    label: string;
    disabled?: boolean;
}

interface SelectProps {
    options: SelectOption[];
    value: string;
    placeholder?: string;
    variant?: 'default' | 'measurement' | 'reason';
    width?: string | number;
    id?: string;
    name?: string;
    disabled?: boolean;
    required?: boolean;
    onChange: (e: ChangeEvent<HTMLSelectElement>) => void;
}


export const Select = ({
    options,
    value,
    placeholder = '선택해 주세요.',
    variant = 'default',
    width = '100%',
    id,
    name,
    disabled = false,
    required = false,
    onChange,
}: SelectProps) => {

    const className = `
        field
        select-field
        ${variant === 'measurement' ? 'field--measurement' : ''}
        ${variant === 'reason' ? 'field--reason' : ''}
    `;

    return (

        <div
            className="select-wrap"
            style={{ width }}
        >

            <select
                className={className}
                id={id}
                name={name}
                value={value}
                disabled={disabled}
                required={required}
                onChange={onChange}
            >

                <option value="" disabled>
                    {placeholder}
                </option>

                {options.map((item) => (

                    <option
                        key={item.value}
                        value={item.value}
                        disabled={item.disabled}
                    >
                        {item.label}
                    </option>

                ))}

            </select>

            {/* 드롭다운 화살표 */}
            <img
                className="select-arrow"
                src={ICONS.chevronDown}
                alt=""
                aria-hidden="true"
            />

        </div>

    );

};