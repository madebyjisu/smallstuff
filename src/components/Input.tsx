import type { ChangeEvent } from 'react';
import { formatPhone, phoneDigits } from '../utils/phone';

interface InputProps {
  type?: 'text' | 'password' | 'email' | 'number' | 'tel' | 'search';
  variant?: 'default' | 'checkout' | 'measurement';
  id?: string;
  name?: string;
  value?: string | number;
  placeholder?: string;
  width?: string | number;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  onChange?: (e: ChangeEvent<HTMLInputElement>) => void;
}

export const Input = ({
  type = 'text',
  variant = 'default',
  id,
  name,
  value,
  placeholder,
  width = '100%',
  disabled = false,
  readOnly = false,
  required = false,
  onChange,
}: InputProps) => {

  // 입력창 종류에 따른 클래스명 설정
  const className = `
    field
    ${variant === 'checkout' ? 'field--checkout' : ''}
    ${variant === 'measurement' ? 'field--measurement' : ''}
  `;

  return (
    <input
      className={className}
      id={id}
      name={name}
      type={type}
      value={type === 'tel' && value !== undefined ? formatPhone(value) : value}
      inputMode={type === 'tel' ? 'numeric' : undefined}
      maxLength={type === 'tel' ? 13 : undefined}
      autoComplete={type === 'tel' ? 'tel' : undefined}
      placeholder={placeholder}
      style={{ width: width }}
      disabled={disabled}
      readOnly={readOnly}
      required={required}
      onChange={type === 'tel' ? (e) => {
        const input = e.currentTarget;
        const before = value === undefined ? '' : phoneDigits(value);
        let digits = phoneDigits(input.value);
        // A backspace on a separator should delete the adjacent digit, not restore the separator forever.
        const inputType = (e.nativeEvent as InputEvent).inputType;
        if (digits === before && inputType === 'deleteContentBackward' && input.value.length < formatPhone(before).length) {
          const at = phoneDigits(input.value.slice(0, input.selectionStart ?? input.value.length)).length;
          if (at > 0) digits = digits.slice(0, at - 1) + digits.slice(at);
        }
        input.value = digits;
        onChange?.(e);
        // React restores the controlled formatted value; also support unchanged state/extra-digit attempts.
        input.value = formatPhone(digits);
      } : onChange}
    />
  );
};
// SMALLSTUFF_FEEDBACK_V2_20261211
