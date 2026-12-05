import sqlite from "@prisma/orm-sqlite/runtime"
import { contractFromJson } from "@prisma/orm-sqlite/static"
import type { Contract } from "../../prisma/contract.d"
import contractJson from "../../prisma/contract.json" with { type: "json" }

export const contract = contractFromJson<Contract>(contractJson)

/** SQLite file path from DATABASE_URL, which may carry a `file:` prefix. */
export function databasePath(url = process.env.DATABASE_URL ?? "") {
  return url.replace(/^file:/, "")
}

export const db = sqlite({ contract, path: databasePath() })
