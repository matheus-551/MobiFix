import { Bike, Bus, Car, Truck } from "lucide-react";

export function VehicleTypeIcon({ name, className = "h-4 w-4" }: { name: string; className?: string }) {
  const normalized = name.toLowerCase();
  if (normalized.includes("moto")) return <Bike aria-hidden className={className} />;
  if (normalized.includes("ônibus") || normalized.includes("onibus")) return <Bus aria-hidden className={className} />;
  if (normalized.includes("caminh")) return <Truck aria-hidden className={className} />;
  return <Car aria-hidden className={className} />;
}
