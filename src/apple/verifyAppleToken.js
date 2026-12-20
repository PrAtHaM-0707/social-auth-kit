import { createRemoteJWKSet, jwtVerify } from "jose";
import { AuthError } from "../errors/AuthError.js";
import { AUTH_ERRORS } from "../errors/codes.js";
import { TimeoutError } from "../errors/TimeoutError.js";

const APPLE_JWKS_URL = "https://appleid.apple.com/auth/keys";
const APPLE_ISSUER = "https://appleid.apple.com";

/** @type {ReturnType<typeof createRemoteJWKSet> | null} */
let appleJwks = null;

function getAppleJWKS() {
  if (!appleJwks) {
    appleJwks = createRemoteJWKSet(new URL(APPLE_JWKS_URL));
  }
  return appleJwks;
}

/**
 * Validates Apple Client ID (Services ID / Bundle ID).
 *
 * @param {string | string[]} clientId
 * @throws {AuthError}
 */
function validateClientId(clientId) {
  if (!clientId) {
    throw new AuthError(
      "Apple Client ID must be provided",
      AUTH_ERRORS.MISSING_CLIENT_ID,
      400
    );
  }

  if (typeof clientId === "string") {
    if (clientId.trim() === "") {
      throw new AuthError(
        "Apple Client ID cannot be empty",
        AUTH_ERRORS.MISSING_CLIENT_ID,
        400
      );
    }
    return;
  }

  if (Array.isArray(clientId)) {
    if (clientId.length === 0) {
      throw new AuthError(
        "At least one Apple Client ID must be provided",
        AUTH_ERRORS.MISSING_CLIENT_ID,
        400
      );
    }
    clientId.forEach((id, index) => {
      if (typeof id !== "string" || id.trim() === "") {
        throw new AuthError(
          `Invalid Apple Client ID at index ${index}`,
          AUTH_ERRORS.MISSING_CLIENT_ID,
          400
        );
      }
    });
    return;
  }

  throw new AuthError(
    "Apple Client ID must be a string or an array of strings",
    AUTH_ERRORS.MISSING_CLIENT_ID,
    400
  );
}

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
export async function verifyAppleToken(token, clientId, options = {}) {
  const {
    timeout = 5000,
    logger = null,
    clockTolerance = 300
  } = options;

  if (typeof timeout !== "number" || !Number.isFinite(timeout) || timeout <= 0) {
    throw new AuthError(
      "Timeout must be a positive finite number",
      AUTH_ERRORS.INVALID_CONFIG,
      400
    );
  }

  if (typeof clockTolerance !== "number" || !Number.isFinite(clockTolerance) || clockTolerance < 0) {
    throw new AuthError(
      "Clock tolerance must be a non-negative finite number",
      AUTH_ERRORS.INVALID_CONFIG,
      400
    );
  }

  if (!token || typeof token !== "string") {
    throw new AuthError(
      "Apple ID Token must be a non-empty string",
      AUTH_ERRORS.MISSING_TOKEN,
      401
    );
  }

  const MAX_TOKEN_LENGTH = 5000;
  if (token.length > MAX_TOKEN_LENGTH) {
    logger?.warn?.("Token size exceeds maximum allowed length", { length: token.length });
    throw new AuthError(
      "Token size exceeds maximum allowed length",
      AUTH_ERRORS.TOKEN_TOO_LARGE,
      400
    );
  }

  if (token.split(".").length !== 3) {
    throw new AuthError(
      "Invalid token format",
      AUTH_ERRORS.INVALID_TOKEN_FORMAT,
      400
    );
  }

  validateClientId(clientId);

  try {
    const jwks = getAppleJWKS();
    const verificationPromise = jwtVerify(token, jwks, {
      issuer: APPLE_ISSUER,
      audience: clientId,
      clockTolerance
    });

    let timeoutId;
    const timeoutPromise = new Promise((_, reject) => {
      timeoutId = setTimeout(
        () => reject(new TimeoutError("Token verification timeout")),
        timeout
      );
    });

    let result;
    try {
      result = await Promise.race([verificationPromise, timeoutPromise]);
    } finally {
      clearTimeout(timeoutId);
    }

    const payload = /** @type {any} */ (result?.payload);

    if (!payload || !payload.sub) {
      throw new AuthError(
        "Invalid Apple token: user id missing",
        AUTH_ERRORS.INVALID_USER_ID,
        401
      );
    }

    if (
      payload.email &&
      payload.email_verified !== true &&
      payload.email_verified !== "true"
    ) {
      throw new AuthError(
        "User email is not verified by Apple",
        AUTH_ERRORS.EMAIL_NOT_VERIFIED,
        401
      );
    }

    logger?.info?.("Apple token verified successfully", { sub: payload.sub });

    return Object.freeze({
      id: payload.sub,
      email: payload.email,
      name: undefined,
      picture: undefined,
      provider: "apple",
      raw: payload
    });
  } catch (error) {
    if (error instanceof AuthError) throw error;

    const err = /** @type {Error | any} */ (error);

    if (err instanceof TimeoutError) {
      logger?.warn?.("Apple token verification timeout", { timeout });
      throw new AuthError(
        "Token verification timeout. Please try again.",
        AUTH_ERRORS.VERIFICATION_TIMEOUT,
        500
      );
    }

    const code = err?.code || "";
    const msg = err?.message?.toLowerCase?.() || "";

    if (code === "ERR_JWT_EXPIRED" || msg.includes("expired")) {
      throw new AuthError(
        "Apple session has expired",
        AUTH_ERRORS.TOKEN_EXPIRED,
        401
      );
    }

    if (code === "ERR_JWT_CLAIM_VALIDATION_FAILED") {
      if (msg.includes("iss")) {
        throw new AuthError(
          "Security Alert: Invalid token issuer",
          AUTH_ERRORS.INVALID_ISSUER,
          403
        );
      }
      if (msg.includes("aud")) {
        throw new AuthError(
          "Token audience mismatch",
          AUTH_ERRORS.AUDIENCE_MISMATCH,
          401
        );
      }
    }

    logger?.error?.("Unexpected error during Apple token verification", {
      originalError: err?.message
    });

    throw new AuthError(
      "Apple authentication failed. Please check your credentials.",
      AUTH_ERRORS.INVALID_TOKEN,
      401
    );
  }
}
