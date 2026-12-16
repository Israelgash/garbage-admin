import { redirect } from "next/navigation";
import { ROUTES } from "@/lib/roles";

export default function Home() {
  redirect(ROUTES.dashboard);
}
