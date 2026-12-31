import { Request } from 'express';

export const ACCESS_TOKEN_COOKIE = 'tss_jwt';
export const REFRESH_TOKEN_COOKIE = 'tss_refresh_jwt';

export function extractBearerToken(request: Request): string | null {
    const authHeader = request?.headers?.authorization;
    if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
        const token = authHeader.substring(7).trim();
        return token || null;
    }
    return null;
}

export function extractCookieToken(
    request: Request,
    cookieName: string,
): string | null {
    const token = request?.cookies?.[cookieName];
    return token ? token : null;
}

export function extractAccessToken(request: Request): string | null {
    // The client app stores the refresh token and sends it as Bearer.
    // Prefer that header so an expired or blocked cookie cannot hide a valid token.
    return (
        extractBearerToken(request) ||
        extractCookieToken(request, ACCESS_TOKEN_COOKIE)
    );
}

export function extractRefreshToken(request: Request): string | null {
    return (
        extractBearerToken(request) ||
        extractCookieToken(request, REFRESH_TOKEN_COOKIE)
    );
}
