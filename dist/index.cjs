"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.js
var index_exports = {};
__export(index_exports, {
  AUTH_ERRORS: () => AUTH_ERRORS,
  AuthError: () => AuthError,
  SocialAuth: () => SocialAuth,
  default: () => index_default,
  extractToken: () => extractToken,
  verifyAppleToken: () => verifyAppleToken,
  verifyGoogleToken: () => verifyGoogle
});
module.exports = __toCommonJS(index_exports);

// src/google/verifyGoogleToken.js
var import_google_auth_library = require("google-auth-library");

// src/errors/AuthError.js
var AuthError = class _AuthError extends Error {
  /**
   * @param {string} message - Human-readable error message.
   * @param {string} [code="SOCIAL_AUTH_ERROR"] - Machine-readable error code.
   * @param {number} [statusCode=401] - Suggested HTTP status code.
   */
  constructor(message, code = "SOCIAL_AUTH_ERROR", statusCode = 401) {
    super(message);
    this.name = "AuthError";
    this.code = code;
    this.statusCode = statusCode;
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, _AuthError);
    }
  }
};

// src/errors/codes.js
var AUTH_ERRORS = Object.freeze({
  MISSING_TOKEN: "MISSING_TOKEN",
  MISSING_CLIENT_ID: "MISSING_CLIENT_ID",
  INVALID_TOKEN_FORMAT: "INVALID_TOKEN_FORMAT",
  TOKEN_TOO_LARGE: "TOKEN_TOO_LARGE",
  INVALID_TOKEN: "INVALID_TOKEN",
  INVALID_USER_ID: "INVALID_USER_ID",
  EMAIL_MISSING: "EMAIL_MISSING",
  EMAIL_NOT_VERIFIED: "EMAIL_NOT_VERIFIED",
  INVALID_ISSUER: "INVALID_ISSUER",
  AUDIENCE_MISMATCH: "AUDIENCE_MISMATCH",
  TOKEN_EXPIRED: "TOKEN_EXPIRED",
  GOOGLE_AUTH_FAILED: "GOOGLE_AUTH_FAILED",
  MISSING_CONFIG: "MISSING_CONFIG",
  UNSUPPORTED_PROVIDER: "UNSUPPORTED_PROVIDER",
  MISSING_BEARER_TOKEN: "MISSING_BEARER_TOKEN",
  AUTHENTICATION_FAILED: "AUTHENTICATION_FAILED",
  VERIFICATION_TIMEOUT: "VERIFICATION_TIMEOUT",
  DOMAIN_NOT_ALLOWED: "DOMAIN_NOT_ALLOWED",
  INVALID_CONFIG: "INVALID_CONFIG"
});

// src/errors/TimeoutError.js
var TimeoutError = class extends Error {
  /**
   * @param {string} [message] - Error message
   */
  constructor(message = "Token verification timeout") {
    super(message);
    this.name = "TimeoutError";
  }
};

// src/google/verifyGoogleToken.js
var clientPromise = null;
async function getOAuthClient() {
  if (!clientPromise) {
    clientPromise = Promise.resolve(new import_google_auth_library.OAuth2Client());
  }
  return clientPromise;
}
function validateClientId(clientId) {
  if (!clientId) {
    throw new AuthError(
      "Google Client ID must be provided",
      AUTH_ERRORS.MISSING_CLIENT_ID,
      400
    );
  }
  if (typeof clientId === "string") {
    if (clientId.trim() === "") {
      throw new AuthError(
        "Google Client ID cannot be empty",
        AUTH_ERRORS.MISSING_CLIENT_ID,
        400
      );
    }
    return;
  }
  if (Array.isArray(clientId)) {
    if (clientId.length === 0) {
      throw new AuthError(
        "At least one Client ID must be provided",
        AUTH_ERRORS.MISSING_CLIENT_ID,
        400
      );
    }
    clientId.forEach((id, index) => {
      if (typeof id !== "string" || id.trim() === "") {
        throw new AuthError(
          `Invalid Client ID at index ${index}`,
          AUTH_ERRORS.MISSING_CLIENT_ID,
          400
        );
      }
    });
    return;
  }
  throw new AuthError(
    "Google Client ID must be a string or an array of strings",
    AUTH_ERRORS.MISSING_CLIENT_ID,
    400
  );
}
async function verifyGoogleToken(token, clientId, options = {}) {
  const {
    timeout = 5e3,
    logger = null,
    allowedDomains = null,
    clockTolerance = 300
  } = options;
  if (typeof timeout !== "number" || !Number.isFinite(timeout) || timeout <= 0) {
    throw new AuthError(
      "Timeout must be a positive finite number",
      AUTH_ERRORS.INVALID_CONFIG || "INVALID_CONFIG",
      400
    );
  }
  if (typeof clockTolerance !== "number" || !Number.isFinite(clockTolerance) || clockTolerance < 0) {
    throw new AuthError(
      "Clock tolerance must be a non-negative finite number",
      AUTH_ERRORS.INVALID_CONFIG || "INVALID_CONFIG",
      400
    );
  }
  if (!token || typeof token !== "string") {
    throw new AuthError(
      "Google ID Token must be a non-empty string",
      AUTH_ERRORS.MISSING_TOKEN,
      401
    );
  }
  const MAX_TOKEN_LENGTH = 5e3;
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
    const client = await getOAuthClient();
    const verificationPromise = client.verifyIdToken({
      idToken: token,
      audience: clientId
    });
    let timeoutId;
    const timeoutPromise = new Promise((_, reject) => {
      timeoutId = setTimeout(
        () => reject(new TimeoutError("Token verification timeout")),
        timeout
      );
    });
    let ticket;
    try {
      ticket = await Promise.race([verificationPromise, timeoutPromise]);
    } finally {
      clearTimeout(timeoutId);
    }
    const payload = ticket.getPayload();
    if (!payload) {
      throw new AuthError(
        "Invalid Google token: payload missing",
        AUTH_ERRORS.INVALID_TOKEN,
        401
      );
    }
    if (!payload.sub) {
      throw new AuthError(
        "Invalid Google token: user id missing",
        AUTH_ERRORS.INVALID_USER_ID,
        401
      );
    }
    if (!payload.email) {
      throw new AuthError(
        "Google account email missing",
        AUTH_ERRORS.EMAIL_MISSING,
        401
      );
    }
    const expirationTime = (payload.exp + clockTolerance) * 1e3;
    if (expirationTime < Date.now()) {
      throw new AuthError(
        "Google session has expired",
        AUTH_ERRORS.TOKEN_EXPIRED,
        401
      );
    }
    const validIssuers = [
      "accounts.google.com",
      "https://accounts.google.com"
    ];
    if (!validIssuers.includes(payload.iss)) {
      logger?.warn?.(
        "Security Alert: Invalid token issuer detected",
        { issuer: payload.iss }
      );
      throw new AuthError(
        "Security Alert: Invalid token issuer",
        AUTH_ERRORS.INVALID_ISSUER,
        403
      );
    }
    if (payload.email_verified !== true) {
      throw new AuthError(
        "User email is not verified by Google",
        AUTH_ERRORS.EMAIL_NOT_VERIFIED,
        401
      );
    }
    if (allowedDomains && Array.isArray(allowedDomains)) {
      const normalizedAllowed = allowedDomains.filter((d) => typeof d === "string" && d.trim() !== "").map((d) => d.trim().toLowerCase());
      const userDomain = typeof payload.hd === "string" ? payload.hd.trim().toLowerCase() : "";
      if (!userDomain || !normalizedAllowed.includes(userDomain)) {
        logger?.warn?.("Security Alert: User domain is not allowed", { hd: payload.hd });
        throw new AuthError(
          "User domain is not authorized",
          AUTH_ERRORS.DOMAIN_NOT_ALLOWED,
          403
        );
      }
    }
    const audiences = Array.isArray(clientId) ? clientId : [clientId];
    if (!audiences.includes(payload.aud)) {
      throw new AuthError(
        "Token audience mismatch",
        AUTH_ERRORS.AUDIENCE_MISMATCH,
        401
      );
    }
    logger?.info?.(
      "Token verified successfully",
      { email: payload.email }
    );
    return Object.freeze({
      id: payload.sub,
      email: payload.email,
      name: payload.name,
      picture: payload.picture,
      provider: "google",
      raw: payload
    });
  } catch (error) {
    if (error instanceof AuthError) throw error;
    const err = (
      /** @type {Error | any} */
      error
    );
    if (err instanceof TimeoutError) {
      logger?.warn?.("Token verification timeout", { timeout });
      throw new AuthError(
        "Token verification timeout. Please try again.",
        AUTH_ERRORS.VERIFICATION_TIMEOUT,
        500
      );
    }
    const msg = err.message?.toLowerCase?.() || "";
    if (msg.includes("expired")) {
      throw new AuthError(
        "Google session has expired",
        AUTH_ERRORS.TOKEN_EXPIRED,
        401
      );
    }
    logger?.error?.(
      "Unexpected error during token verification",
      { originalError: err.message }
    );
    throw new AuthError(
      "Google authentication failed. Please check your credentials.",
      AUTH_ERRORS.GOOGLE_AUTH_FAILED,
      401
    );
  }
}

// src/apple/verifyAppleToken.js
var import_jose = require("jose");
var APPLE_JWKS_URL = "https://appleid.apple.com/auth/keys";
var APPLE_ISSUER = "https://appleid.apple.com";
var appleJwks = null;
function getAppleJWKS() {
  if (!appleJwks) {
    appleJwks = (0, import_jose.createRemoteJWKSet)(new URL(APPLE_JWKS_URL));
  }
  return appleJwks;
}
function validateClientId2(clientId) {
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
async function verifyAppleToken(token, clientId, options = {}) {
  const {
    timeout = 5e3,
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
  const MAX_TOKEN_LENGTH = 5e3;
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
  validateClientId2(clientId);
  try {
    const jwks = getAppleJWKS();
    const verificationPromise = (0, import_jose.jwtVerify)(token, jwks, {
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
    const payload = (
      /** @type {any} */
      result?.payload
    );
    if (!payload || !payload.sub) {
      throw new AuthError(
        "Invalid Apple token: user id missing",
        AUTH_ERRORS.INVALID_USER_ID,
        401
      );
    }
    if (payload.email && payload.email_verified !== true && payload.email_verified !== "true") {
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
      name: void 0,
      picture: void 0,
      provider: "apple",
      raw: payload
    });
  } catch (error) {
    if (error instanceof AuthError) throw error;
    const err = (
      /** @type {Error | any} */
      error
    );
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

// src/utils/token.js
function extractToken(authHeader) {
  if (!authHeader || typeof authHeader !== "string") {
    return null;
  }
  const match = authHeader.trim().match(/^bearer\s+(\S+)$/i);
  return match ? match[1] : null;
}

// src/SocialAuth.js
var SocialAuth = class {
  /**
   * @param {SocialAuthConfig} [config={}] Configuration object
   */
  constructor(config = {}) {
    this.config = config;
    this.logger = config.logger || null;
    this.timeout = config.timeout || 5e3;
  }
  /**
   * Verify an authentication token for a specific provider.
   * 
   * @param {"google" | "apple"} provider - The provider name (e.g. "google", "apple")
   * @param {string} token - The raw ID token from the frontend
   * @param {VerifyOptions} [options] - Additional verification options
   * @returns {Promise<SocialUser>} The verified user profile
   * 
   * @throws {AuthError} If provider is not configured or verification fails
   * 
   * @example
   * ```javascript
   * try {
   *   const user = await auth.verify("google", idToken);
   *   console.log(user.email);
   * } catch (error) {
   *   console.error(error.code);
   * }
   * ```
   */
  async verify(provider, token, options = {}) {
    if (provider === "google") {
      if (!this.config.google?.clientId) {
        throw new AuthError(
          "Google Client ID not configured",
          AUTH_ERRORS.MISSING_CONFIG,
          500
        );
      }
      const verifyOptions = {
        timeout: options.timeout ?? this.timeout,
        logger: (options.logger ?? this.logger) || void 0,
        allowedDomains: options.allowedDomains || void 0,
        clockTolerance: options.clockTolerance
      };
      return await verifyGoogleToken(
        token,
        this.config.google.clientId,
        verifyOptions
      );
    }
    if (provider === "apple") {
      if (!this.config.apple?.clientId) {
        throw new AuthError(
          "Apple Client ID not configured",
          AUTH_ERRORS.MISSING_CONFIG,
          500
        );
      }
      const verifyOptions = {
        timeout: options.timeout ?? this.timeout,
        logger: (options.logger ?? this.logger) || void 0,
        clockTolerance: options.clockTolerance
      };
      return await verifyAppleToken(
        token,
        this.config.apple.clientId,
        verifyOptions
      );
    }
    throw new AuthError(
      `Provider '${provider}' is not supported yet`,
      AUTH_ERRORS.UNSUPPORTED_PROVIDER,
      400
    );
  }
};

// src/index.js
async function verifyGoogle(token, clientId, options = {}) {
  return await verifyGoogleToken(token, clientId, options);
}
var index_default = {
  verifyGoogleToken: verifyGoogle,
  AuthError,
  AUTH_ERRORS,
  extractToken,
  SocialAuth
};
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  AUTH_ERRORS,
  AuthError,
  SocialAuth,
  extractToken,
  verifyAppleToken,
  verifyGoogleToken
});
//# sourceMappingURL=index.cjs.map