export const clampPercentage = (value) => {
    const numeric = Number(value) || 0;
    return Math.max(0, Math.min(100, Math.round(numeric)));
};

const padDatePart = (value) => String(value).padStart(2, '0');

const buildDateFromParts = (year, month, day) => {
    const parsed = new Date(year, month - 1, day);

    if (
        Number.isNaN(parsed.getTime())
        || parsed.getFullYear() !== year
        || parsed.getMonth() !== month - 1
        || parsed.getDate() !== day
    ) {
        return null;
    }

    return parsed;
};

export const parseDateValue = (value) => {
    if (!value) {
        return null;
    }

    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? null : new Date(value.getTime());
    }

    if (typeof value === 'string') {
        const trimmedValue = value.trim();
        const dateOnlyMatch = trimmedValue.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        const displayDateMatch = trimmedValue.match(/^(\d{1,2})([\/.-])(\d{1,2})\2(\d{4})$/);

        if (dateOnlyMatch) {
            const [, year, month, day] = dateOnlyMatch;
            return buildDateFromParts(Number(year), Number(month), Number(day));
        }

        if (displayDateMatch) {
            const [, day, , month, year] = displayDateMatch;
            return buildDateFromParts(Number(year), Number(month), Number(day));
        }
    }

    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export const formatHours = (value) => {
    const numeric = Number(value) || 0;
    return `${numeric.toFixed(1)}h`;
};

export const formatHourValue = (value) => {
    const numeric = Number(value) || 0;

    if (!numeric) {
        return '0h';
    }

    if (numeric < 1) {
        return `${Math.round(numeric * 60)}m`;
    }

    return `${numeric.toFixed(1)}h`;
};

export const formatMinutes = (value) => {
    const numeric = Number(value) || 0;

    if (numeric < 60) {
        return `${numeric}m`;
    }

    const hours = Math.floor(numeric / 60);
    const minutes = numeric % 60;

    if (!minutes) {
        return `${hours}h`;
    }

    return `${hours}h ${minutes}m`;
};

export const formatClockTime = (seconds) => {
    const hrs = Math.floor(seconds / 3600).toString().padStart(2, '0');
    const mins = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
    const secs = Math.floor(seconds % 60).toString().padStart(2, '0');

    return `${hrs}:${mins}:${secs}`;
};

export const formatPomodoroTime = (seconds) => {
    const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
    const secs = Math.floor(seconds % 60).toString().padStart(2, '0');

    return `${mins}:${secs}`;
};

export const formatDate = (value, separator = '/') => {
    const parsed = parseDateValue(value);

    if (!parsed) {
        return 'TBD';
    }

    return `${padDatePart(parsed.getDate())}${separator}${padDatePart(parsed.getMonth() + 1)}${separator}${parsed.getFullYear()}`;
};

export const formatDateForApi = (value) => {
    const parsed = parseDateValue(value);

    if (!parsed) {
        return undefined;
    }

    return `${parsed.getFullYear()}-${padDatePart(parsed.getMonth() + 1)}-${padDatePart(parsed.getDate())}`;
};

export const formatTime = (value, locale = 'en-IN') => {
    const parsed = parseDateValue(value);

    if (!parsed) {
        return 'TBD';
    }

    return parsed.toLocaleTimeString(locale, {
        hour: '2-digit',
        minute: '2-digit',
    });
};

export const formatDateTime = (value, locale = 'en-IN') => {
    const parsed = parseDateValue(value);

    if (!parsed) {
        return 'TBD';
    }

    return `${formatDate(parsed)} ${parsed.toLocaleTimeString(locale, {
        hour: '2-digit',
        minute: '2-digit',
    })}`;
};

export const getDaysUntil = (value) => {
    if (!value) {
        return null;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const target = new Date(value);
    target.setHours(0, 0, 0, 0);

    return Math.round((target - today) / (1000 * 60 * 60 * 24));
};

export const formatRiskLabel = (value) => {
    const labels = {
        ahead: 'Ahead',
        'on-track': 'On track',
        'at-risk': 'At risk',
        behind: 'Behind',
    };

    return labels[value] || value || 'On track';
};
