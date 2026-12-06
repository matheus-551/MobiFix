import type { Metadata } from "next";
import Assistant from "@/features/cliente/pages/Assistant";

export const metadata: Metadata = { title: "Assistente | MobiFix" };

export default function Page() {
  return <Assistant />;
}
