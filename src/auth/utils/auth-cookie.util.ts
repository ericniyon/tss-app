import { CookieOptions, Response } from 'express';
import {
    ACCESS_TOKEN_COOKIE,
    REFRESH_TOKEN_COOKIE,
} from './extract-token.util';

const DEFAULT_REFRESH_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export function parseDurationToMs(
    value: string | number | undefined,
    fallbackMs: number,
): number {
    if (typeof value === 'number' && Number.isFinite(value)) {
        return value * 1000;
    }
    if (!value || typeof value !== 'string') {
        return fallbackMs;
    }

    const trimmed = value.trim();
    if (/^\d+$/.test(trimmed)) {
        return parseInt(trimmed, 10) * 1000;
    }

    const match = /^(\d+)\s*([smhd])$/i.exec(trimmed);
    if (!match) {
        return fallbackMs;
    }

    const amount = parseInt(match[1], 10);
    const unit = match[2].toLowerCase();
    const multipliers: Record<string, number> = {
        s: 1000,
        m: 60 * 1000,
        h: 60 * 60 * 1000,
        d: 24 * 60 * 60 * 1000,
    };
    return amount * multipliers[unit];
}

export function getRefreshTokenExpiresIn(): string {
    return process.env.JWT_REFRESH_EXPIRES_IN || '7d';
}

export function getAuthCookieOptions(maxAgeMs: number): CookieOptions {
    return {
        httpOnly: true,
        path: '/',
        sameSite: 'none',
        secure: true,
        maxAge: maxAgeMs,
    };
}

/**
 * Express 4.17 ignores the Partitioned cookie flag. Admin and client apps
 * call this API from another site, and browsers now drop unpartitioned
 * third-party cookies, so Set-Cookie must include Partitioned explicitly.
 */
export function appendPartitionedCookieAttribute(response: Response): void {
    const header = response.getHeader('Set-Cookie');
    if (!header) {
        return;
    }

    const cookies = (Array.isArray(header) ? header : [String(header)]).map(
        (cookie) =>
            /(?:^|;\s*)Partitioned(?:;|$)/i.test(cookie)
                ? cookie
                : `${cookie}; Partitioned`,
    );
    response.setHeader('Set-Cookie', cookies);
}

export function getRefreshCookieMaxAgeMs(): number {
    return parseDurationToMs(
        getRefreshTokenExpiresIn(),
        DEFAULT_REFRESH_MAX_AGE_MS,
    );
}

export function setAuthCookies(
    response: Response,
    accessToken: string,
    refreshToken: string,
): void {
    response.cookie(
        ACCESS_TOKEN_COOKIE,
        accessToken,
        getAuthCookieOptions(getRefreshCookieMaxAgeMs()),
    );
    response.cookie(
        REFRESH_TOKEN_COOKIE,
        refreshToken,
        getAuthCookieOptions(getRefreshCookieMaxAgeMs()),
    );
    appendPartitionedCookieAttribute(response);
}

export function clearAuthCookies(response: Response): void {
    const options = getAuthCookieOptions(0);
    response.clearCookie(ACCESS_TOKEN_COOKIE, options);
    response.clearCookie(REFRESH_TOKEN_COOKIE, options);
    appendPartitionedCookieAttribute(response);
}
