# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.5.0] - 2026-12-20
### Added
- **Apple Sign In Support**: Added `verifyAppleToken` and `SocialAuth.verify("apple", token)` using `jose` and Apple's public JWKS (`https://appleid.apple.com/auth/keys`).
- **ESLint**: Added ESLint flat config (`eslint.config.js`) and CI lint check.

### Fixed
- **JWT Format Validation**: Tightened `verifyGoogleToken` format check to require 3 dot-separated JWT segments.

## [1.4.0] - 2026-12-13
### Added
- **Dual CJS & ESM Support**: Added `tsup` build pipeline outputting both CommonJS (`.cjs`) and ESM (`.js`) bundles with conditional `exports` for `.` and `./middlewares`.
- **Configurable Clock Tolerance**: Added `clockTolerance` option (default `300` seconds) to `verifyGoogleToken`.
- **Input Validation**: Added validation for `timeout` and `clockTolerance` options, introducing `AUTH_ERRORS.INVALID_CONFIG` (`400`).
- **Open-Source Setup**: Added `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, GitHub Issue/PR templates, and `author` metadata.

### Fixed
- **Case-Insensitive Bearer Parsing**: `extractToken` now matches `Bearer`, `bearer`, and `BEARER` case-insensitively.
- **Accurate HTTP Error Labels**: Express and Next.js middlewares now return `"Forbidden"` for `403` and `"Internal Server Error"` for `500` instead of `"Unauthorized"`.
- **Domain Normalization**: `allowedDomains` and `payload.hd` are now trimmed and compared case-insensitively.

## [1.3.2] - 2026-07-23
### Fixed
- **TypeScript Exports**: Exposed `./dist/types/*.d.ts` in `package.json` `exports`.

## [1.3.1] - 2026-07-23
### Improved
- **Enterprise-Grade Testing**: Completely overhauled test suite with `vitest` to rigorously mock Google Auth Library. Added deep security validation tests simulating DoS payloads, network lag timeouts, and forged tokens.
- **Documentation**: Updated README to prominently feature zero-boilerplate middlewares for Next.js and Express.

## [1.3.0] - 2026-07-23
### Added
- **Native Next.js Support**: Added the `nextGoogleAuth` Higher-Order Function (HOF) to natively protect Next.js App Router API endpoints with zero boilerplate.

## [1.2.3] - 2026-07-22
### Fixed
- **Types**: Added `raw` property to `SocialUser` and `allowedDomains` to `VerifyOptions` in the main JSDoc exports so they appear in TypeScript autocomplete.

## [1.2.2] - 2026-07-22
### Added
- **CI/CD**: Added GitHub Action (`publish.yml`) for automated NPM publishing and GitHub Release generation upon pushing new tags.
### Improved
- **Documentation**: Updated `README.md` examples to showcase how to use the `allowedDomains` feature with the Express middleware and the `SocialAuth` class.

## [1.2.1] - 2026-07-22
### Fixed
- **API Consistency**: Exposed the `allowedDomains` option to the Express middleware (`expressGoogleAuth`) and the `SocialAuth` class so it can be utilized globally.

## [1.2.0] - 2026-07-22
### Added
- **Enterprise Hosted Domain Validation**: Support for `allowedDomains` configuration to restrict login to specific Google Workspace domains (hd claim).
- **Raw Payload Access**: The returned user object now automatically includes a `raw` property containing the full, unparsed Google payload, allowing access to custom fields (e.g., `given_name`, `locale`).
- **New error code**: `DOMAIN_NOT_ALLOWED` for when a user's domain is not in the `allowedDomains` list.

## [1.1.0] - 2026-03-25
### Added
- **Thread-safe OAuth2Client singleton**: Promise-based lazy initialization prevents race conditions under high concurrency
- **Request timeout handling**: Configurable timeout (default 5 seconds) for token verification to prevent hanging requests
- **Token size validation**: DoS protection with 5KB max token size check
- **Clock skew tolerance**: 5-minute tolerance for distributed systems with clock drift
- **Enhanced Client ID validation**: Robust validation for string and array client ID formats
- **Lightweight logger support**: Optional logger object for error tracking and debugging
- **Express middleware options**:
  - `required` (boolean, default: true): Make authentication optional
  - `property` (string, default: "user"): Customize where user is attached (e.g., req.authUser)
  - `timeout` (number, default: 5000): Custom verification timeout
  - `logger` (object): Pass custom logger for audit trails
- **Enhanced token extraction**: Improved regex-based extraction with better edge case handling
- **New error code**: `VERIFICATION_TIMEOUT` for timeout scenarios

### Improved
- Optional authentication mode: Skip token verification if `required: false` in middleware
- Error handling consistency: All errors properly use AuthError with code and statusCode
- SocialAuth class: Now supports logger and timeout configuration
- Documentation: Enhanced JSDoc with examples and detailed parameter descriptions
- Bearer token extraction: Handles multiple spaces and format variations

### Fixed
- Race condition in OAuth2Client singleton initialization
- Missing timeout handling for verification requests
- Insufficient input validation for token size and client ID
- Token expiration check too strict (now allows clock skew)

### Security
- Token size validation prevents potential DoS attacks
- Strong Client ID validation prevents malformed configurations
- Request timeout prevents resource exhaustion
- Better error messages don't leak sensitive details

## [1.0.0] - 2026-03-04
### Added
- Initial release
- Google OAuth 2.0 token verification
- Explicit checking of `aud`, `iss`, and `email_verified`
- Expiry, sub, and email validation built-in
- Support for `String | String[]` Client IDs
- Exposes `SocialAuth` class for scalable future provider additions
- Express middleware for automated token extraction and validation
- Typed JSDoc configurations exporting TypeScript definitions
