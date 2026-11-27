import { HttpException, HttpStatus, Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createRemoteJWKSet, jwtVerify, JWTPayload } from "jose";

export type SsoIdentity = {
    keycloakId: string;
    email: string;
    name: string;
    roles: string[];
};

type KeycloakClaims = JWTPayload & {
    email?: string;
    email_verified?: boolean;
    name?: string;
    preferred_username?: string;
    azp?: string;
    realm_access?: { roles?: string[] };
};

@Injectable()
export class SsoService {
    private jwks?: ReturnType<typeof createRemoteJWKSet>;

    constructor(private readonly config: ConfigService) { }

    get enabled() {
        return Boolean(this.config.get("KEYCLOAK_ISSUER"));
    }

    async verify(token: string): Promise<SsoIdentity> {
        const issuer = this.config.get<string>("KEYCLOAK_ISSUER");
        if (!issuer) throw new HttpException("Single sign-on is not configured", HttpStatus.SERVICE_UNAVAILABLE);

        this.jwks ??= createRemoteJWKSet(
            new URL(this.config.get<string>("KEYCLOAK_JWKS_URI") ?? `${issuer}/protocol/openid-connect/certs`),
        );

        let claims: KeycloakClaims;
        try {
            ({ payload: claims } = await jwtVerify(token, this.jwks, { issuer }));
        } catch {
            throw new UnauthorizedException("Invalid single sign-on token");
        }

        const clientId = this.config.get<string>("KEYCLOAK_CLIENT_ID") ?? "alumni-web";
        if (claims.azp !== clientId) throw new UnauthorizedException("Token was issued for a different client");
        if (!claims.sub) throw new UnauthorizedException("Token has no subject. Assign the basic client scope to the Keycloak client.");
        if (!claims.email) throw new UnauthorizedException("Token has no email claim. Request the openid, email and profile scopes.");
        if (claims.email_verified !== true) {
            throw new HttpException("Verify your email with your identity provider first", HttpStatus.FORBIDDEN);
        }

        return {
            keycloakId: claims.sub,
            email: claims.email,
            name: claims.name?.trim() || claims.preferred_username || claims.email.split("@")[0],
            roles: claims.realm_access?.roles ?? [],
        };
    }
}
