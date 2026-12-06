import type { ReactNode } from "react";
import WebShell from "@/components/web/WebShell";
import "../web.css";

export default function WebLayout({ children }: { children: ReactNode }) {
  return <WebShell>{children}</WebShell>;
}
