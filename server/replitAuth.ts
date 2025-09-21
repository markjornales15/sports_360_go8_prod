import * as client from "openid-client";
import { Strategy, type VerifyFunction, type VerifyFunctionWithRequest } from "openid-client/passport";

import passport from "passport";
import session from "express-session";
import type { Express, RequestHandler } from "express";
import memoize from "memoizee";
import connectPg from "connect-pg-simple";
import { storage } from "./storage";

if (!process.env.REPLIT_DOMAINS) {
  throw new Error("Environment variable REPLIT_DOMAINS not provided");
}

const getOidcConfig = memoize(
  async () => {
    return await client.discovery(
      new URL(process.env.ISSUER_URL ?? "https://replit.com/oidc"),
      process.env.REPL_ID!
    );
  },
  { maxAge: 3600 * 1000 }
);

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  
  // Conditional session store - use PostgreSQL if available, otherwise MemoryStore
  let sessionStore;
  if (process.env.DATABASE_URL) {
    const pgStore = connectPg(session);
    sessionStore = new pgStore({
      conString: process.env.DATABASE_URL,
      createTableIfMissing: true, // Allow table creation for convenience
      ttl: sessionTtl,
      tableName: "sessions",
    });
  } else {
    // Use default MemoryStore for development
    sessionStore = new session.MemoryStore();
  }
  
  return session({
    secret: process.env.SESSION_SECRET!,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production', // Only secure in production
      sameSite: 'lax', // CSRF protection
      maxAge: sessionTtl,
    },
  });
}

function updateUserSession(
  user: any,
  tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers
) {
  // Safely handle claims (id_token may not be present on refresh)
  try {
    if (tokens.id_token) {
      user.claims = tokens.claims();
      user.id_token = tokens.id_token;
    }
  } catch (error) {
    console.warn('Failed to parse claims from id_token:', error);
  }
  
  user.access_token = tokens.access_token;
  // Only update refresh token if provider returns one (many don't rotate on refresh)
  if (tokens.refresh_token) {
    user.refresh_token = tokens.refresh_token;
  }
  
  // Prefer access token expiry, fall back to id_token exp
  if (tokens.expires_at) {
    user.expires_at = tokens.expires_at;
  } else if (tokens.expires_in) {
    user.expires_at = Math.floor(Date.now() / 1000) + tokens.expires_in;
  } else if (user.claims?.exp) {
    user.expires_at = user.claims.exp;
  }
}

async function upsertUser(
  claims: any,
) {
  // Extract role from various possible claim formats
  let role = "user"; // default role
  
  // Check for role in different claim formats used by OIDC providers
  if (claims["role"]) {
    role = claims["role"];
  } else if (claims["roles"] && Array.isArray(claims["roles"]) && claims["roles"].length > 0) {
    // If roles is an array, take the first one or find admin/super_admin
    const roles = claims["roles"];
    if (roles.includes("super_admin")) {
      role = "super_admin";
    } else if (roles.includes("admin")) {
      role = "admin";
    } else {
      role = roles[0];
    }
  } else if (claims["realm_access"] && claims["realm_access"]["roles"]) {
    // Keycloak-style nested roles
    const realmRoles = claims["realm_access"]["roles"];
    if (Array.isArray(realmRoles)) {
      if (realmRoles.includes("super_admin")) {
        role = "super_admin";
      } else if (realmRoles.includes("admin")) {
        role = "admin";
      } else if (realmRoles.length > 0) {
        role = realmRoles[0];
      }
    }
  }

  // Validate role against allowed values
  const allowedRoles = ["user", "admin", "super_admin"];
  if (!allowedRoles.includes(role)) {
    console.warn(`Invalid role '${role}' in claims, defaulting to 'user'`);
    role = "user";
  }

  console.log(`Upserting user with role: ${role} from claims:`, JSON.stringify(claims, null, 2));

  await storage.upsertUser({
    id: claims["sub"],
    email: claims["email"],
    firstName: claims["first_name"],
    lastName: claims["last_name"],
    profileImageUrl: claims["profile_image_url"],
    role: role,
  });
}

export async function setupAuth(app: Express) {
  app.set("trust proxy", 1);
  app.use(getSession());
  app.use(passport.initialize());
  app.use(passport.session());

  const config = await getOidcConfig();

  const verify: VerifyFunctionWithRequest = async (
    req: any,
    tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers,
    verified: passport.AuthenticateCallback
  ) => {
    try {
      // Regenerate session to prevent session fixation
      if (req && req.session && req.session.regenerate) {
        req.session.regenerate((err: any) => {
          if (err) {
            console.error('Session regeneration failed:', err);
            return verified(err);
          }
          
          const user = {};
          updateUserSession(user, tokens);
          upsertUser(tokens.claims()).then(() => {
            verified(null, user);
          }).catch((error) => {
            console.error('User upsert failed:', error);
            verified(error);
          });
        });
      } else {
        // Fallback for cases where session regeneration isn't available
        const user = {};
        updateUserSession(user, tokens);
        await upsertUser(tokens.claims());
        verified(null, user);
      }
    } catch (error) {
      console.error('Authentication verification failed:', error);
      verified(error);
    }
  };

  for (const domain of process.env
    .REPLIT_DOMAINS!.split(",")) {
    const strategy = new Strategy(
      {
        name: `replitauth:${domain}`,
        config,
        scope: "openid email profile offline_access",
        callbackURL: `https://${domain}/api/callback`,
        passReqToCallback: true, // Enable request object in verify function
      },
      verify,
    );
    passport.use(strategy);
  }

  passport.serializeUser((user: Express.User, cb) => cb(null, user));
  passport.deserializeUser((user: Express.User, cb) => cb(null, user));

  app.get("/api/login", (req, res, next) => {
    passport.authenticate(`replitauth:${req.hostname}`, {
      prompt: "login consent",
      scope: ["openid", "email", "profile", "offline_access"],
    })(req, res, next);
  });

  app.get("/api/callback", (req, res, next) => {
    passport.authenticate(`replitauth:${req.hostname}`, {
      successReturnToOrRedirect: "/",
      failureRedirect: "/api/login",
    })(req, res, next);
  });

  app.get("/api/logout", (req, res) => {
    // Capture id_token before req.logout() clears req.user
    const idToken = (req.user as any)?.id_token;
    
    req.logout(() => {
      // Prepare end-session parameters with id_token_hint
      const endSessionParams: any = {
        client_id: process.env.REPL_ID!,
        post_logout_redirect_uri: `${req.protocol}://${req.hostname}`,
      };
      
      // Add id_token_hint for proper OP session clearing
      if (idToken) {
        endSessionParams.id_token_hint = idToken;
      }
      
      // Destroy session and clear cookies for security
      if (req.session && req.session.destroy) {
        req.session.destroy((err: any) => {
          if (err) {
            console.error('Session destruction failed:', err);
          }
          // Clear session cookie
          res.clearCookie('connect.sid');
          // Redirect to OIDC end-session URL
          res.redirect(
            client.buildEndSessionUrl(config, endSessionParams).href
          );
        });
      } else {
        // Fallback if session destruction isn't available
        res.clearCookie('connect.sid');
        res.redirect(
          client.buildEndSessionUrl(config, endSessionParams).href
        );
      }
    });
  });
}

export const isAuthenticated: RequestHandler = async (req, res, next) => {
  const user = req.user as any;

  if (!req.isAuthenticated() || !user.expires_at) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const now = Math.floor(Date.now() / 1000);
  if (now <= user.expires_at) {
    return next();
  }

  const refreshToken = user.refresh_token;
  if (!refreshToken) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  try {
    const config = await getOidcConfig();
    const tokenResponse = await client.refreshTokenGrant(config, refreshToken);
    updateUserSession(user, tokenResponse);
    
    // Save session to persist refreshed tokens
    if (req.session && req.session.save) {
      req.session.save((err: any) => {
        if (err) {
          console.error('Session save failed after token refresh:', err);
        }
        return next();
      });
    } else {
      return next();
    }
  } catch (error) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }
};