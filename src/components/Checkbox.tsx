import type { ChangeEvent } from 'react';

import { ICONS } from '../constants/icons';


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

            <span className="checkbox-control">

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

                {shape === 'square' && (
                    <img
                        className="checkbox-mark"
                        src={ICONS.check}
                        alt=""
                        aria-hidden="true"
                    />
                )}

            </span>

            {label && <span>{label}</span>}

        </label>

    );

};