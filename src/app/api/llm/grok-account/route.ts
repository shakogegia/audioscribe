import { getGrokStatus, getLoginState, logout, startLogin } from "@/lib/grok-cli"
import { NextRequest, NextResponse } from "next/server"

export const dynamic = "force-dynamic"

/** Sign-in state of the Grok account the Grok CLI uses, plus any device-code sign-in in progress. */
export async function GET() {
  const status = await getGrokStatus()
  return NextResponse.json({ ...status, login: getLoginState() })
}

/** `{ action: "login" }` starts a device-code sign-in; `{ action: "logout" }` signs out. */
export async function POST(request: NextRequest) {
  const { action } = (await request.json()) as { action?: string }

  if (action === "login") {
    const login = await startLogin()
    return NextResponse.json({ login }, { status: login.status === "error" ? 500 : 200 })
  }

  if (action === "logout") {
    await logout()
    return NextResponse.json({ login: getLoginState() })
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 })
}
