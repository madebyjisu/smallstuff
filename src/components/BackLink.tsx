import { Link } from 'react-router-dom';
import { ICONS } from '../constants/icons';
import './scss/BackLink.scss';

interface BackLinkProps {
    to: string;
    label: string;
    disabled?: boolean;
}

export const BackLink = ({
    to,
    label,
    disabled = false,
}: BackLinkProps) => {

    const content = (
        <>
            <img
                src={ICONS.chevronLeft}
                alt=""
                aria-hidden="true"
            />

            <span>{label}</span>
        </>
    );

    if (disabled) {
        return (
            <span
                className="back-link is-disabled"
                aria-disabled="true"
            >
                {content}
            </span>
        );
    }

    return (
        <Link
            to={to}
            className="back-link"
        >
            {content}
        </Link>
    );
};