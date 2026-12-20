import { describe, it, expect, vi, beforeEach } from "vitest";
import { verifyAppleToken } from "../src/apple/verifyAppleToken.js";
import { SocialAuth } from "../src/SocialAuth.js";
import { AuthError } from "../src/errors/AuthError.js";
import { AUTH_ERRORS } from "../src/errors/codes.js";

const mockJwtVerify = vi.fn();

vi.mock("jose", () => ({
  createRemoteJWKSet: vi.fn(() => vi.fn()),
  jwtVerify: (...args) => mockJwtVerify(...args)
}));

describe("Apple Sign In (verifyAppleToken)", () => {
  const validToken = "header.payload.signature";
  const clientId = "com.example.app";

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should verify a valid Apple ID token", async () => {
    mockJwtVerify.mockResolvedValue({
      payload: {
        sub: "apple-user-123",
        email: "user@privaterelay.appleid.com",
        email_verified: "true",
        iss: "https://appleid.apple.com",
        aud: clientId
      }
    });

    const user = await verifyAppleToken(validToken, clientId);
    expect(user).toEqual({
      id: "apple-user-123",
      email: "user@privaterelay.appleid.com",
      name: undefined,
      picture: undefined,
      provider: "apple",
      raw: expect.objectContaining({ sub: "apple-user-123" })
    });
    expect(Object.isFrozen(user)).toBe(true);
  });

  it("should reject missing or malformed tokens", async () => {
    await expect(verifyAppleToken("", clientId)).rejects.toThrowError(
      new AuthError("Apple ID Token must be a non-empty string", AUTH_ERRORS.MISSING_TOKEN, 401)
    );
    await expect(verifyAppleToken("not-a-jwt", clientId)).rejects.toThrowError(
      new AuthError("Invalid token format", AUTH_ERRORS.INVALID_TOKEN_FORMAT, 400)
    );
    await expect(verifyAppleToken("a.".repeat(2600), clientId)).rejects.toThrowError(
      new AuthError("Token size exceeds maximum allowed length", AUTH_ERRORS.TOKEN_TOO_LARGE, 400)
    );
  });

  it("should reject invalid clientId, timeout, or clockTolerance", async () => {
    await expect(verifyAppleToken(validToken, "")).rejects.toThrowError(AuthError);
    await expect(verifyAppleToken(validToken, validToken, { timeout: -1 })).rejects.toThrowError(
      new AuthError("Timeout must be a positive finite number", AUTH_ERRORS.INVALID_CONFIG, 400)
    );
    await expect(verifyAppleToken(validToken, clientId, { clockTolerance: -5 })).rejects.toThrowError(
      new AuthError("Clock tolerance must be a non-negative finite number", AUTH_ERRORS.INVALID_CONFIG, 400)
    );
  });

  it("should reject unverified email when email is present", async () => {
    mockJwtVerify.mockResolvedValue({
      payload: {
        sub: "apple-user-123",
        email: "user@example.com",
        email_verified: false
      }
    });

    await expect(verifyAppleToken(validToken, clientId)).rejects.toThrowError(
      new AuthError("User email is not verified by Apple", AUTH_ERRORS.EMAIL_NOT_VERIFIED, 401)
    );
  });

  it("should reject expired tokens", async () => {
    const err = new Error("JWT expired");
    // @ts-ignore
    err.code = "ERR_JWT_EXPIRED";
    mockJwtVerify.mockRejectedValue(err);

    await expect(verifyAppleToken(validToken, clientId)).rejects.toThrowError(
      new AuthError("Apple session has expired", AUTH_ERRORS.TOKEN_EXPIRED, 401)
    );
  });

  it("should work via SocialAuth.verify('apple', ...)", async () => {
    mockJwtVerify.mockResolvedValue({
      payload: {
        sub: "apple-user-456",
        email: "dev@example.com",
        email_verified: true
      }
    });

    const auth = new SocialAuth({ apple: { clientId } });
    const user = await auth.verify("apple", validToken);
    expect(user.id).toBe("apple-user-456");
    expect(user.provider).toBe("apple");

    const unconfigured = new SocialAuth({});
    await expect(unconfigured.verify("apple", validToken)).rejects.toThrowError(
      new AuthError("Apple Client ID not configured", AUTH_ERRORS.MISSING_CONFIG, 500)
    );
  });

  it("should support array of clientIds and reject invalid arrays", async () => {
    mockJwtVerify.mockResolvedValue({
      payload: { sub: "apple-user-123" }
    });

    const user = await verifyAppleToken(validToken, ["com.example.web", "com.example.ios"]);
    expect(user.id).toBe("apple-user-123");
    expect(user.email).toBeUndefined();

    await expect(verifyAppleToken(validToken, [])).rejects.toThrowError(
      new AuthError("At least one Apple Client ID must be provided", AUTH_ERRORS.MISSING_CLIENT_ID, 400)
    );
    await expect(verifyAppleToken(validToken, ["com.example.web", ""])).rejects.toThrowError(
      new AuthError("Invalid Apple Client ID at index 1", AUTH_ERRORS.MISSING_CLIENT_ID, 400)
    );
  });

  it("should reject missing sub, invalid issuer, audience mismatch, timeout, and unexpected errors", async () => {
    mockJwtVerify.mockResolvedValueOnce({ payload: {} });
    await expect(verifyAppleToken(validToken, clientId)).rejects.toThrowError(
      new AuthError("Invalid Apple token: user id missing", AUTH_ERRORS.INVALID_USER_ID, 401)
    );

    const issErr = new Error('unexpected "iss" claim value');
    // @ts-ignore
    issErr.code = "ERR_JWT_CLAIM_VALIDATION_FAILED";
    mockJwtVerify.mockRejectedValueOnce(issErr);
    await expect(verifyAppleToken(validToken, clientId)).rejects.toThrowError(
      new AuthError("Security Alert: Invalid token issuer", AUTH_ERRORS.INVALID_ISSUER, 403)
    );

    const audErr = new Error('unexpected "aud" claim value');
    // @ts-ignore
    audErr.code = "ERR_JWT_CLAIM_VALIDATION_FAILED";
    mockJwtVerify.mockRejectedValueOnce(audErr);
    await expect(verifyAppleToken(validToken, clientId)).rejects.toThrowError(
      new AuthError("Token audience mismatch", AUTH_ERRORS.AUDIENCE_MISMATCH, 401)
    );

    mockJwtVerify.mockImplementationOnce(() => new Promise(() => {}));
    await expect(verifyAppleToken(validToken, clientId, { timeout: 20 })).rejects.toThrowError(
      new AuthError("Token verification timeout. Please try again.", AUTH_ERRORS.VERIFICATION_TIMEOUT, 500)
    );

    mockJwtVerify.mockRejectedValueOnce(new Error("internal crypto failure"));
    await expect(verifyAppleToken(validToken, clientId)).rejects.toThrowError(
      new AuthError("Apple authentication failed. Please check your credentials.", AUTH_ERRORS.INVALID_TOKEN, 401)
    );
  });
});
