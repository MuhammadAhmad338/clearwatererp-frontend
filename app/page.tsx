import { redirect } from "next/navigation";

// proxy.ts normally handles "/" (→ /dashboard or /login); this is a fallback.
export default function Home() {
  redirect("/dashboard");
}
