import { cn } from "@/app/lib/utils";

const COLORS: Record<string, string> = {
    Paystack: "#0AA5DB",
    Flutterwave: "#F2920A",
    Shopify: "#4F8A2E",
    Andela: "#3949B8",
    Vercel: "#0B0B0D",
    Moniepoint: "#0357EE",
    Interswitch: "#C8102E",
    Kuda: "#5B21B6",
    Stripe: "#635BFF",
};

/** A company's initial on a tile in that company's colour. */
export function CompanyTile({ name, size = 36, className }: { name: string; size?: number; className?: string }) {
    return (
        <span
            aria-hidden
            style={{ width: size, height: size, fontSize: size * 0.46, borderRadius: size * 0.27, backgroundColor: COLORS[name] ?? "#2350F0" }}
            className={cn("flex shrink-0 items-center justify-center font-sans font-semibold leading-none text-white", className)}
        >
            {name[0]}
        </span>
    );
}
