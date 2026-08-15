import { NextRequest, NextResponse } from "next/server";

/**
 * Simple HTTP Basic Auth gate for the whole app. Deliberately does NOT read
 * credentials from the database (unlike the rest of the app's settings) —
 * this needs to keep working even if Turso is down or misconfigured, since
 * it's the front door, not a feature.
 *
 * Configure via Vercel env vars: APP_USERNAME / APP_PASSWORD.
 * If either is unset, the gate is skipped entirely (fails open, not closed —
 * so a missing env var doesn't accidentally lock everyone out including you).
 */
export function middleware(req: NextRequest) {
  const user = process.env.APP_USERNAME;
  const pass = process.env.APP_PASSWORD;

  if (!user || !pass) {
    return NextResponse.next();
  }

  const auth = req.headers.get("authorization");

  if (auth?.startsWith("Basic ")) {
    const decoded = atob(auth.slice(6));
    const separatorIndex = decoded.indexOf(":");
    const suppliedUser = decoded.slice(0, separatorIndex);
    const suppliedPass = decoded.slice(separatorIndex + 1);

    if (suppliedUser === user && suppliedPass === pass) {
      return NextResponse.next();
    }
  }

  return new NextResponse("Potrebna je prijava.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Zlatarnica CRM"' },
  });
}

export const config = {
  // Everything except Next's own static assets — the login prompt itself
  // still needs its page shell/CSS to render once authenticated.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
