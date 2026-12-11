import { redirect } from "next/navigation";
import { getSessionUser, type SessionPayload } from "@/lib/auth/session";

export async function requireAuthenticatedPage(): Promise<SessionPayload> {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export async function requireBuilderPage(): Promise<SessionPayload> {
  const user = await requireAuthenticatedPage();
  if (user.role !== "BUILDER") {
    redirect("/buyer/projects");
  }
  return user;
}

export async function requireBuyerPage(): Promise<SessionPayload> {
  const user = await requireAuthenticatedPage();
  if (user.role !== "BUYER") {
    redirect("/builder/dashboard");
  }
  return user;
}
