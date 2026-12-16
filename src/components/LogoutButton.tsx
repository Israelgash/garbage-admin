"use client";

import { useRouter } from "next/navigation";
import { API_ROUTES, ROUTES } from "@/lib/roles";
import { STRINGS } from "@/lib/strings";

export default function LogoutButton() {
  const router = useRouter();

  async function handleLogout() {
    await fetch(API_ROUTES.logout, { method: "POST" });
    router.push(ROUTES.login);
    router.refresh();
  }

  return (
    <button type="button" onClick={handleLogout} className="rounded border px-3 py-1">
      {STRINGS.logout}
    </button>
  );
}
