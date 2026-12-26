import { createRemoteJWKSet, errors, jwtVerify } from 'jose';
import { ApiError } from '../common/api-error';

/** Supabase signs with these; anything else, such as an unsigned token, is refused. */
const ALGORITHMS = ['ES256', 'RS256', 'EdDSA'];

/** Failures that say nothing about the token itself: the public keys couldn't be fetched. */
function isAboutTheKeys(error: unknown): boolean {
  if (!(error instanceof errors.JOSEError)) return true;
  // jose throws its base error when the keys' address answers with something other than keys.
  return error instanceof errors.JWKSTimeout || error.code === errors.JOSEError.code;
}

/**
 * Checks a token's signature, issuer, audience and expiry against the project's public keys.
 * The keys are kept for a while, and fetched again when a token names one that isn't known.
 */
export class TokenVerifier {
  private readonly issuer: string;
  private readonly keys: ReturnType<typeof createRemoteJWKSet>;

  constructor(authUrl: string) {
    this.issuer = `${authUrl}/auth/v1`;
    this.keys = createRemoteJWKSet(new URL(`${this.issuer}/.well-known/jwks.json`));
  }

  async verify(token: string): Promise<{ id: string; email: string }> {
    try {
      const { payload } = await jwtVerify(token, this.keys, {
        issuer: this.issuer,
        audience: 'authenticated',
        algorithms: ALGORITHMS,
        requiredClaims: ['sub', 'exp'],
      });
      return { id: payload.sub!, email: typeof payload.email === 'string' ? payload.email : '' };
    } catch (error) {
      if (isAboutTheKeys(error)) throw new ApiError(503, "Can't reach the sign-in service");
      throw new ApiError(401, 'Sign in to continue');
    }
  }
}
