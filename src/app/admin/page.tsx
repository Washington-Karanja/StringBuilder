import type { Metadata } from "next";

import { isAdmin } from "@/lib/admin-auth";

import AdminDashboard from "./admin-dashboard";
import { LoginForm } from "./login-form";

// Reached only through the secret ADMIN_PATH (see src/middleware.ts).
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  if (!(await isAdmin())) {
    return <LoginForm />;
  }
  return <AdminDashboard />;
}
