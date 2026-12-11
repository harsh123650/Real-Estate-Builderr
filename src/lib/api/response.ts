import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { DomainError } from "@/lib/inventory/holds";

export function handleApiError(error: unknown, fallbackMessage = "Internal server error") {
  if (error instanceof DomainError) {
    return NextResponse.json(
      { error: error.message, ...(error.code ? { code: error.code } : {}) },
      { status: error.statusCode }
    );
  }

  if (error instanceof ZodError) {
    const firstIssue = error.issues[0];
    return NextResponse.json(
      {
        error: firstIssue?.message ?? "Invalid request payload",
        details: error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 }
    );
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return NextResponse.json(
        { error: "A record with this unique value already exists." },
        { status: 409 }
      );
    }
    if (error.code === "P2025") {
      return NextResponse.json({ error: "Requested record was not found." }, { status: 404 });
    }
    if (error.code === "P2003") {
      return NextResponse.json(
        { error: "Operation violates a database reference constraint." },
        { status: 409 }
      );
    }
  }

  // Handle PostgreSQL trigger / check constraint errors raised from raw SQL or Prisma
  if (error instanceof Error && error.message.includes("maximum of 2 active holds")) {
    return NextResponse.json(
      { error: "You can hold a maximum of 2 units at a time." },
      { status: 409 }
    );
  }

  console.error("[API Error]", error);
  return NextResponse.json({ error: fallbackMessage }, { status: 500 });
}
