declare namespace _default {
    export { verifyGoogle as verifyGoogleToken };
    export { AuthError };
    export { AUTH_ERRORS };
    export { extractToken };
    export { SocialAuth };
}
export default _default;
/**
 * Cleaned user data object returned by successful authentication.
 */
export type SocialUser = {
    /**
     * - The provider-specific unique user ID.
     */
    id: string;
    /**
     * - The user email address.
     */
    email: string | undefined;
    /**
     * - The full name of the user.
     */
    name: string | undefined;
    /**
     * - URL to the user profile photo.
     */
    picture: string | undefined;
    /**
     * - The authentication provider name.
     */
    provider: "google" | "apple";
    /**
     * - The original, unparsed payload from the authentication provider.
     */
    raw: any;
};
/**
 * High-performance Google ID Token verification with optional timeout and logging support.
 *
 * **Security Features**:
 * - Validates token issuer (iss), audience (aud), and email verification status
 * - Cryptographic signature verification via Google's official library
 * - Token size validation to prevent DoS attacks
 * - Clock skew tolerance (5 minutes) for distributed systems
 *
 * **Performance**:
 * - Reuses OAuth2Client singleton (thread-safe lazy initialization)
 * - Optional async timeout handling (default: 5 seconds)
 */
export type VerifyOptions = {
    /**
     * - Verification timeout in milliseconds
     */
    timeout?: number | undefined;
    /**
     * - Optional logger object with error, warn, info, debug methods
     */
    logger?: Object | undefined;
    /**
     * - Optional list of allowed hosted domains (hd claim)
     */
    allowedDomains?: string[] | undefined;
    /**
     * - Clock skew tolerance in seconds
     */
    clockTolerance?: number | undefined;
};
/**
 * Cleaned user data object returned by successful authentication.
 * @typedef {Object} SocialUser
 * @property {string} id - The provider-specific unique user ID.
 * @property {string|undefined} email - The user email address.
 * @property {string|undefined} name - The full name of the user.
 * @property {string|undefined} picture - URL to the user profile photo.
 * @property {"google" | "apple"} provider - The authentication provider name.
 * @property {any} raw - The original, unparsed payload from the authentication provider.
 */
/**
 * High-performance Google ID Token verification with optional timeout and logging support.
 *
 * **Security Features**:
 * - Validates token issuer (iss), audience (aud), and email verification status
 * - Cryptographic signature verification via Google's official library
 * - Token size validation to prevent DoS attacks
 * - Clock skew tolerance (5 minutes) for distributed systems
 *
 * **Performance**:
 * - Reuses OAuth2Client singleton (thread-safe lazy initialization)
 * - Optional async timeout handling (default: 5 seconds)
 *
 * @typedef {Object} VerifyOptions
 * @property {number} [timeout=5000] - Verification timeout in milliseconds
 * @property {Object} [logger] - Optional logger object with error, warn, info, debug methods
 * @property {string[]} [allowedDomains] - Optional list of allowed hosted domains (hd claim)
 * @property {number} [clockTolerance=300] - Clock skew tolerance in seconds
 *
 * @param {string} token - The raw ID token received from the frontend.
 * @param {string|string[]} clientId - Your Google OAuth 2.0 Web Client ID(s).
 * @param {VerifyOptions} [options] - Optional verification settings.
 * @returns {Promise<SocialUser>} The verified and cleaned user profile.
 *
 * @throws {AuthError}
 * Rejects with specific error codes:
 * - "MISSING_TOKEN" (401) - No token provided
 * - "INVALID_TOKEN_FORMAT" (400) - Token format is invalid
 * - "INVALID_TOKEN" (401) - Token signature or structure is invalid
 * - "TOKEN_EXPIRED" (401) - Token has expired
 * - "VERIFICATION_TIMEOUT" (500) - Verification took too long
 * - "INVALID_ISSUER" (403) - Token issuer is not Google
 * - "EMAIL_NOT_VERIFIED" (401) - User email is not verified
 * - "AUDIENCE_MISMATCH" (401) - Token audience doesn't match clientId
 * - "INVALID_CONFIG" (400) - Invalid timeout or clockTolerance option
 * - "GOOGLE_AUTH_FAILED" (401) - Generic authentication failure
 *
 * @example
 * ```javascript
 * import { verifyGoogleToken } from "social-auth-kit";
 *
 * // Basic usage
 * try {
 *   const user = await verifyGoogleToken(idToken, process.env.GOOGLE_CLIENT_ID);
 *   console.log(`Welcome, ${user.name}!`);
 * } catch (error) {
 *   console.error(error.code, error.message);
 * }
 * ```
 *
 * @example
 * ```javascript
 * // With timeout and logging
 * const user = await verifyGoogleToken(idToken, clientId, {
 *   timeout: 3000,
 *   logger: console
 * });
 * ```
 *
 * @example
 * ```javascript
 * // Multiple Client IDs (e.g., web and mobile)
 * const user = await verifyGoogleToken(idToken, [
 *   process.env.GOOGLE_WEB_CLIENT_ID,
 *   process.env.GOOGLE_MOBILE_CLIENT_ID
 * ]);
 * ```
 */
declare function verifyGoogle(token: string, clientId: string | string[], options?: VerifyOptions): Promise<SocialUser>;
import { verifyAppleToken } from "./apple/verifyAppleToken.js";
import { AuthError } from "./errors/AuthError.js";
import { AUTH_ERRORS } from "./errors/codes.js";
import { extractToken } from "./utils/token.js";
import { SocialAuth } from "./SocialAuth.js";
export { verifyGoogle as verifyGoogleToken, verifyAppleToken, AuthError, AUTH_ERRORS, extractToken, SocialAuth };
