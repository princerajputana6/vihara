import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";

/**
 * Returns the decoded session payload. No microservice round-trip —
 * keeps the endpoint cheap and avoids depending on auth-service being
 * deployed. The cookie's JWT is the source of truth for hints; any
 * real action goes through middleware + service requireAuth.
 */
export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { success: false, error: { code: "UNAUTHORIZED", message: "Not signed in" } },
      { status: 401 },
    );
  }
  return NextResponse.json({
    success: true,
    data: {
      user: {
        id: session.sub,
        email: session.email,
        role: session.role,
        hotelId: session.hotelId,
        hotelSlug: session.hotelSlug,
      },
    },
  });
}
