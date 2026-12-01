"use client";

import { useEffect, useRef } from "react";

export default function PrintResumeButton() {
    const printed = useRef(false);

    useEffect(() => {
        const url = new URL(window.location.href);
        if (url.searchParams.get("print") !== "1" || printed.current) {
            return;
        }

        let cancelled = false;
        document.fonts.ready.then(() => {
            if (cancelled || printed.current) {
                return;
            }

            printed.current = true;
            url.searchParams.delete("print");
            window.history.replaceState(window.history.state, "", url);
            window.print();
        });

        return () => {
            cancelled = true;
        };
    }, []);

    return (
        <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex cursor-pointer items-center rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-400 hover:bg-slate-100"
        >
            Print Résumé
        </button>
    );
}
