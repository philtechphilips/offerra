import { CompanyTile } from "@/components/landing/bits";
import { PillLink, StartButton } from "@/components/landing/shared";
import { Logo } from "@/components/dashboard/Sidebar";

export default function NotFound() {
    return (
        <div className="flex min-h-dvh flex-col px-6 py-7 sm:px-12">
            <Logo />
            <main className="mx-auto flex w-full max-w-[1100px] flex-1 flex-col justify-center gap-14 py-16 lg:flex-row lg:items-end lg:justify-between">
                <div data-rise-group>
                    <h1 className="font-display text-[46px] font-medium leading-[50px] tracking-[-0.045em] text-ink sm:text-[72px] sm:leading-[75px]">
                        This page
                        <br />
                        got away.
                    </h1>
                    <p className="mt-6 max-w-[420px] text-[18px] leading-[28px] text-ink-3">The link may be old, or the page may have moved. Your jobs are right where you left them.</p>
                    <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                        <StartButton />
                        <PillLink href="/" tone="outline">
                            Back to the start
                        </PillLink>
                    </div>
                </div>
                <div aria-hidden data-rise className="flex items-end gap-3">
                    {[120, 180, 240, 300].map((height, i) => (
                        <span key={height} style={{ height }} className={`flex w-16 flex-col items-center rounded-[20px] pt-3 sm:w-24 ${i === 3 ? "border-2 border-dashed border-brand-300" : "bg-brand-50"}`}>
                            {i < 3 && <CompanyTile name={["Kuda", "Stripe", "Paystack"][i]} size={44} />}
                        </span>
                    ))}
                </div>
            </main>
        </div>
    );
}
