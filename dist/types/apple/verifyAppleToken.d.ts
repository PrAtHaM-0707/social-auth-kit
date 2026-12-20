/**
 * Verifies an Apple ID token against Apple's public JWKS.
 *
 * @typedef {Object} AppleVerifyOptions
 * @property {number} [timeout=5000] - Verification timeout in milliseconds
 * @property {number} [clockTolerance=300] - Clock skew tolerance in seconds
 * @property {Object} [logger] - Optional logger object
 * @property {Function} [logger.error] - Error logging function
 * @property {Function} [logger.warn] - Warning logging function
 * @property {Function} [logger.info] - Info logging function
 * @property {Function} [logger.debug] - Debug logging function
 *
 * @param {string} token - The raw Apple ID token from the client.
 * @param {string | string[]} clientId - Your Apple Services ID or App Bundle ID(s).
 * @param {AppleVerifyOptions} [options={}] - Optional verification settings.
 * @returns {Promise<{id: string, email: string|undefined, name: undefined, picture: undefined, provider: "apple", raw: any}>}
 * @throws {AuthError} If validation or verification fails.
 */
export function verifyAppleToken(token: string, clientId: string | string[], options?: AppleVerifyOptions): Promise<{
    id: string;
    email: string | undefined;
    name: undefined;
    picture: undefined;
    provider: "apple";
    raw: any;
}>;
/**
 * Verifies an Apple ID token against Apple's public JWKS.
 */
export type AppleVerifyOptions = {
    /**
     * - Verification timeout in milliseconds
     */
    timeout?: number | undefined;
    /**
     * - Clock skew tolerance in seconds
     */
    clockTolerance?: number | undefined;
    /**
     * - Optional logger object
     */
    logger?: {
        /**
         * - Error logging function
         */
        error?: Function | undefined;
        /**
         * - Warning logging function
         */
        warn?: Function | undefined;
        /**
         * - Info logging function
         */
        info?: Function | undefined;
        /**
         * - Debug logging function
         */
        debug?: Function | undefined;
    } | undefined;
};
