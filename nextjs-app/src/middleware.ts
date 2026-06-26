import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // 1. Initialize the response
  const response = NextResponse.next();

  // 2. Configure CORS for Partner APIs (Outbound Synchronization)
  if (pathname.startsWith("/api/partner")) {
    response.headers.set("Access-Control-Allow-Origin", "*");
    response.headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS, PUT, DELETE");
    response.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization, x-partner-key");
    
    // Handle CORS Preflight request (OPTIONS)
    if (request.method === "OPTIONS") {
      return new NextResponse(null, {
        status: 204,
        headers: response.headers,
      });
    }
  }

  // 3. Apply Production-Grade Security Headers (OWASP & PCI-DSS compliant)
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "SAMEORIGIN");
  response.headers.set("X-XSS-Protection", "1; mode=block");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  
  // Apply HSTS only in production (HTTPS)
  if (process.env.NODE_ENV === "production") {
    response.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
  }

  // 4. Robust Content Security Policy (CSP) for Vietsim integrations
  // Allows connections to safe partners (VietQR, Momo, Gemini, picsum images)
  const cspHeader = `
    default-src 'self';
    script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.picsum.photos;
    style-src 'self' 'unsafe-inline';
    img-src 'self' blob: data: https://*.picsum.photos https://images.unsplash.com https://img.vietqr.io;
    connect-src 'self' https://api.vietqr.io https://api.momo.vn https://api.partner.telecom https://generativelanguage.googleapis.com;
    font-src 'self' data:;
    object-src 'none';
    base-uri 'self';
    form-action 'self';
    frame-ancestors 'self';
    upgrade-insecure-requests;
  `.replace(/\s{2,}/g, " ").trim();
  
  response.headers.set("Content-Security-Policy", cspHeader);

  // 5. Admin security logs / identification
  if (pathname.startsWith("/api/admin")) {
    const clientIp = request.ip || request.headers.get("x-forwarded-for") || "127.0.0.1";
    response.headers.set("X-Admin-Client-IP", clientIp);
  }

  return response;
}

// Apply middleware to API and main routing views, avoiding assets
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)",
  ],
};
