"use client";

import { ToastProvider } from "@wizeworks/silicaui-react";
import { UpdatePrompt } from "./shell/update-prompt";

/** Client-side providers for the whole app. Toasts render bottom-right, above the dock on mobile, and above the update card. */
export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider timeout={5000}>
      {children}
      <UpdatePrompt />
    </ToastProvider>
  );
}
