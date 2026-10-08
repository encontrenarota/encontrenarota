import {
  BedDouble, UtensilsCrossed, Pizza, Wine, Bus, Sailboat, Scissors, Warehouse, Store, Beef, Pill, Car, Wrench, MapPin,
  type LucideIcon,
} from "lucide-react";
import { getCategory } from "@/lib/constants";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = { BedDouble, UtensilsCrossed, Pizza, Wine, Bus, Sailboat, Scissors, Warehouse, Store, Beef, Pill, Car, Wrench };

const TONES: Record<number, string> = {
  1: "bg-cat-1", 2: "bg-cat-2", 3: "bg-cat-3", 4: "bg-cat-4", 5: "bg-cat-5", 6: "bg-cat-6",
};

export function CategoryIcon({ slug, className, size = "md" }: { slug: string; className?: string; size?: "sm" | "md" | "lg" }) {
  const c = getCategory(slug);
  const Icon = (c && ICONS[c.icon]) || MapPin;
  const dims = size === "lg" ? "h-20 w-20 [&_svg]:size-9" : size === "sm" ? "h-9 w-9 [&_svg]:size-4" : "h-14 w-14 [&_svg]:size-6";
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-full text-primary-dark", TONES[c?.tone ?? 1], dims, className)} aria-hidden>
      <Icon />
    </span>
  );
}
