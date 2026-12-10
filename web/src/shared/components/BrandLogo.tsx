import Link from "next/link";
import { LogoMark } from "./LogoMark";
import { routes } from "@/routes";

export function BrandLogo({ size = "md" }: { size?: "md" | "lg" }) {
  return (
    <Link
      href={routes.home}
      aria-label="MobiFix - página inicial"
      className="inline-flex items-center justify-center gap-2 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
    >
      <LogoMark size={size === "lg" ? 44 : 36} />
      <span className={`${size === "lg" ? "text-3xl" : "text-2xl"} font-extrabold text-orange-500`}>MobiFix</span>
    </Link>
  );
}
