import type { ChangeEvent } from 'react';

interface CheckboxProps {
    checked: boolean;
    label?: string;
    id?: string;
    name?: string;
    disabled?: boolean;
    ariaLabel?: string;
    shape?: 'square' | 'circle';
    onChange: (e: ChangeEvent<HTMLInputElement>) => void;
}

export const Checkbox = ({
    checked,
    label,
    id,
    name,
    disabled = false,
    ariaLabel,
    shape = 'square',
    onChange,
}: CheckboxProps) => {

    return (
        <label
            className={`checkbox-wrap checkbox-wrap--${shape}`}
        >
            <input
                type="checkbox"
                className="checkbox"
                id={id}
                name={name}
                checked={checked}
                disabled={disabled}
                aria-label={ariaLabel}
                onChange={onChange}
            />

            {label && <span>{label}</span>}

        </label>
    );
};