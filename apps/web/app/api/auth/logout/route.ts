import { NextResponse } from "next/server";

/**
 * Clears the session cookie and redirects to the login page.
 * Handles both POST (sidebar form button) and GET (link).
 */
function makeLogoutResponse(req: Request) {
  const url = new URL("/auth/login", req.url);
  const res = NextResponse.redirect(url, { status: 303 });
  res.cookies.delete("atithira_access");
  return res;
}

export async function POST(req: Request) {
  return makeLogoutResponse(req);
}
export async function GET(req: Request) {
  return makeLogoutResponse(req);
}
