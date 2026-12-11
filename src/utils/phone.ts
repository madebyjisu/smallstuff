// SMALLSTUFF_FEEDBACK_V2_20261211
export const phoneDigits = (value: string | number): string => String(value).replace(/\D/g, '').slice(0, 11);
export function formatPhone(value: string | number): string {
    const digits = phoneDigits(value);
    if (digits.startsWith('02')) {
        if (digits.length <= 2) return digits;
        if (digits.length <= 6) return digits.slice(0, 2) + '-' + digits.slice(2);
        const split = digits.length > 9 ? digits.length - 4 : 5;
        return [digits.slice(0, 2), digits.slice(2, split), digits.slice(split)].join('-');
    }
    if (digits.length <= 3) return digits;
    if (digits.length <= 7) return digits.slice(0, 3) + '-' + digits.slice(3);
    const split = digits.startsWith('010') || digits.length === 11 ? 7 : 6;
    return [digits.slice(0, 3), digits.slice(3, split), digits.slice(split)].join('-');
}
