"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/FormControls";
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
    <Button type="button" variant="secondary" onClick={handleLogout} className="w-full">
      {STRINGS.logout}
    </Button>
  );
}
