# Email normalization, Turnstile and passkeys

## Prototype changes
- Add a shared provider-aware email normalization helper with NFC Unicode handling, Punycode domains, and preserved original addresses.
- Use normalized email identity in customer and admin sign-in, with clear feedback when an email variation maps to the same identity.
- Add a reusable Cloudflare Turnstile widget to customer OTP and admin login, using environment site keys and Cloudflare's preview test key by default.
- Add passkey availability checks, registration/login interactions, and a Security Settings management section; unsupported devices hide the controls.
- Keep email + OTP fallback and existing admin prototype authentication intact.

## Verification
- Unit-test every provider rule, Unicode policy, unknown-domain behavior, and passkey storage behavior.
- Exercise customer/admin verification and passkey fallback in the preview, including unsupported-device behavior.

## Technical boundaries
- This React prototype will not claim production security: normalized-email database uniqueness, Cloudflare siteverify, and WebAuthn challenge/signature verification require the production Spring Boot backend described in the uploaded PRD.
- Document those backend requirements without adding a second backend stack to this project.
