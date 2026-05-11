import { NextResponse } from "next/server";
import { callService } from "@/lib/api";

export async function POST(req: Request) {
  const body = await req.json();
  try {
    const data = await callService<{
      accessToken: string;
      user: { id: string; name?: string; email: string; role: string; hotelId?: string; hotelSlug?: string };
    }>("auth", "/api/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    });

    const res = NextResponse.json({ success: true, data });
    const isProd = process.env.NODE_ENV === "production";
    res.cookies.set("atithira_access", data.accessToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: isProd,
      path: "/",
      maxAge: 15 * 60,
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      { success: false, error: { code: "AUTH_FAILED", message: (err as Error).message } },
      { status: 401 },
    );
  }
}
