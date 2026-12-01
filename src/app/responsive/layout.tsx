import type { ReactNode } from "react";
import Link from "next/link";
import { Geist } from "next/font/google";
import { Explorer100 } from "@react95/icons/Explorer100";

const geist = Geist({ subsets: ["latin"], variable: "--portfolio-font" });

export default function ResponsiveLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div
      className={`${geist.variable} web-portfolio min-h-screen bg-slate-50 text-slate-900`}
    >
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-6 py-3">
          <Link href="/responsive" className="font-semibold tracking-tight">
            Lucas Machado
          </Link>
          <Link
            href="/"
            className="flex items-center gap-2 text-sm font-medium underline-offset-4 hover:underline"
          >
            <Explorer100 variant="16x16_4" />
            Back to desktop
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl px-6 py-10 lg:px-8">
        {children}
      </main>
    </div>
  );
}
