"use server";

import { cookies } from "next/headers";

import {
  ADMIN_COOKIE,
  checkCredentials,
  createSessionToken,
  isAdminConfigured,
} from "@/lib/admin-auth";

type LoginState = { error?: string; username?: string } | undefined;

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  if (!isAdminConfigured()) {
    return { error: "Admin login is not set up. Set ADMIN_USERNAME and ADMIN_PASSWORD." };
  }

  const username = String(formData.get("username") || "");
  const password = String(formData.get("password") || "");

  if (!checkCredentials(username, password)) {
    // Slow down guessing a little.
    await new Promise((resolve) => setTimeout(resolve, 800));
    // Return the username so the form can keep it after React resets the inputs.
    return { error: "Wrong username or password", username };
  }

  const remember = formData.get("remember") === "on";
  const token = createSessionToken(remember);
  const store = await cookies();
  store.set(ADMIN_COOKIE, token.value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    // Without "Remember me" this is a browser-session cookie.
    ...(remember ? { maxAge: token.maxAge } : {}),
  });
  return {};
}

export async function logout() {
  const store = await cookies();
  store.delete(ADMIN_COOKIE);
}
