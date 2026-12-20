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

// src/middlewares.js
var middlewares_exports = {};
__export(middlewares_exports, {
  expressGoogleAuth: () => expressGoogleAuth,
  nextGoogleAuth: () => nextGoogleAuth
});
module.exports = __toCommonJS(middlewares_exports);

// src/utils/token.js
function extractToken(authHeader) {
  if (!authHeader || typeof authHeader !== "string") {
    return null;
  }
  const match = authHeader.trim().match(/^bearer\s+(\S+)$/i);
  return match ? match[1] : null;
}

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

// src/middlewares/express.js
var expressGoogleAuth = (options) => {
  if (!options || !options.clientId) {
    throw new Error(
      "['social-auth-kit/middlewares'] `clientId` is required. Usage: expressGoogleAuth({ clientId: 'your-client-id' })"
    );
  }
  const {
    clientId,
    required = true,
    property = "user",
    timeout = 5e3,
    allowedDomains = null,
    logger = null
  } = options;
  if (typeof property !== "string" || property.trim() === "") {
    throw new Error("['social-auth-kit/middlewares'] `property` must be a non-empty string.");
  }
  return async (req, res, next) => {
    try {
      const authHeader = req.headers.authorization;
      const token = extractToken(authHeader);
      if (!token) {
        if (required) {
          logger?.warn?.(
            "[social-auth-kit] Missing authentication token",
            { path: req.path }
          );
          return res.status(401).json({
            error: "Unauthorized",
            message: "Missing or invalid Authorization header. Expected format: 'Bearer <token>'",
            code: AUTH_ERRORS.MISSING_BEARER_TOKEN
          });
        }
        req[property] = null;
        logger?.debug?.(
          "[social-auth-kit] Optional authentication - no token provided",
          { path: req.path }
        );
        return next();
      }
      const user = await verifyGoogleToken(token, clientId, {
        timeout,
        logger: logger || void 0,
        allowedDomains: allowedDomains || void 0
      });
      req[property] = user;
      logger?.debug?.(
        "[social-auth-kit] User authenticated successfully",
        { email: user.email }
      );
      next();
    } catch (error) {
      const err = (
        /** @type {any} */
        error
      );
      const statusCode = err.statusCode || 401;
      const errorCode = err.code || AUTH_ERRORS.AUTHENTICATION_FAILED;
      const message = err.message || "Failed to authenticate token.";
      const errorLabel = statusCode === 403 ? "Forbidden" : statusCode >= 500 ? "Internal Server Error" : "Unauthorized";
      logger?.warn?.(
        "[social-auth-kit] Authentication failed",
        { code: errorCode, statusCode, path: req.path }
      );
      return res.status(statusCode).json({
        error: errorLabel,
        message,
        code: errorCode
      });
    }
  };
};

// src/middlewares/next.js
var nextGoogleAuth = (options) => {
  if (!options || !options.clientId) {
    throw new Error(
      "['social-auth-kit/middlewares'] `clientId` is required. Usage: nextGoogleAuth({ clientId: 'your-client-id' })(handler)"
    );
  }
  const {
    clientId,
    required = true,
    property = "user",
    timeout = 5e3,
    allowedDomains = null,
    logger = null
  } = options;
  if (typeof property !== "string" || property.trim() === "") {
    throw new Error("['social-auth-kit/middlewares'] `property` must be a non-empty string.");
  }
  return (handler) => {
    return async (req, context) => {
      try {
        const authHeader = req.headers.get("authorization");
        const token = extractToken(authHeader);
        if (!token) {
          if (required) {
            logger?.warn?.(
              "[social-auth-kit] Missing authentication token",
              { url: req.url }
            );
            return new Response(
              JSON.stringify({
                error: "Unauthorized",
                message: "Missing or invalid Authorization header. Expected format: 'Bearer <token>'",
                code: AUTH_ERRORS.MISSING_BEARER_TOKEN
              }),
              {
                status: 401,
                headers: { "Content-Type": "application/json" }
              }
            );
          }
          req[property] = null;
          logger?.debug?.(
            "[social-auth-kit] Optional authentication - no token provided",
            { url: req.url }
          );
          return handler(req, context);
        }
        const user = await verifyGoogleToken(token, clientId, {
          timeout,
          logger: logger || void 0,
          allowedDomains: allowedDomains || void 0
        });
        req[property] = user;
        logger?.debug?.(
          "[social-auth-kit] User authenticated successfully",
          { email: user.email }
        );
        return handler(req, context);
      } catch (error) {
        const err = (
          /** @type {any} */
          error
        );
        const statusCode = err.statusCode || 401;
        const errorCode = err.code || AUTH_ERRORS.AUTHENTICATION_FAILED;
        const message = err.message || "Failed to authenticate token.";
        const errorLabel = statusCode === 403 ? "Forbidden" : statusCode >= 500 ? "Internal Server Error" : "Unauthorized";
        logger?.warn?.(
          "[social-auth-kit] Authentication failed",
          { code: errorCode, statusCode, url: req.url }
        );
        return new Response(
          JSON.stringify({
            error: errorLabel,
            message,
            code: errorCode
          }),
          {
            status: statusCode,
            headers: { "Content-Type": "application/json" }
          }
        );
      }
    };
  };
};
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  expressGoogleAuth,
  nextGoogleAuth
});
//# sourceMappingURL=middlewares.cjs.map