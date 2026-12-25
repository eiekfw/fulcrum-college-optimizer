"use client";

import React, { useEffect, useRef } from "react";
import { Cpu, GitBranch, ShieldCheck, X } from "lucide-react";

interface MethodologyDialogProps {
  open: boolean;
  onClose: () => void;
}

export function MethodologyDialog({ open, onClose }: MethodologyDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Progressive fallback for Safari light-dismiss when closedby is unsupported
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => onClose();
    dialog.addEventListener("close", handleClose);

    if ("closedBy" in HTMLDialogElement.prototype) {
      return () => dialog.removeEventListener("close", handleClose);
    }

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    };

    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="methodology-title"
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <div className="p-6 flex flex-col gap-5">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
          <div>
            <h1 id="methodology-title" className="text-lg font-extrabold text-[var(--ink-primary)]">
              How Fulcrum solves college affordability
            </h1>
            <p className="text-xs text-[var(--ink-secondary)] mt-1">
              Cosmo Hacks 2026 (College+ Division) — Built live on the GradBuddy Plan API
            </p>
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close methodology dialog"
            className="p-1.5 rounded-lg border border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)] text-[var(--ink-secondary)] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 text-sm text-[var(--ink-secondary)] leading-relaxed">
          <div className="flex gap-3">
            <Cpu className="w-5 h-5 text-[var(--accent-signal)] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="font-bold text-[var(--ink-primary)] text-sm">
                Live HiGHS MILP/LP optimization (zero mock data)
              </h2>
              <p className="text-xs mt-1">
                Every cost, grant estimate, starting salary projection, loan schedule, and metro
                living-wage payment cap is computed in real time by{" "}
                <code className="font-mono text-[11px] bg-[var(--bg-subtle)] px-1 py-0.5 rounded">
                  plan.gradbuddy.io/v1/plan
                </code>
                . Fulcrum orchestrates requests through a server-side bounded concurrency pool
                (max 2 concurrent workers) with SHA-256 memoization and ETag caching across all
                6,000+ IPEDS institutions.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <GitBranch
              className="w-5 h-5 text-[var(--status-feasible)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <h2 className="font-bold text-[var(--ink-primary)] text-sm">
                Multi-lever sweep &amp; bounded binary search
              </h2>
              <p className="text-xs mt-1">
                When a student&apos;s dream offer returns{" "}
                <code className="font-mono text-[11px] bg-[var(--bg-subtle)] px-1 py-0.5 rounded">
                  no-plan
                </code>{" "}
                or heavy private loans, Fulcrum evaluates six structural strategies (including a
                two-stage 2+2 community college transfer carrying real{" "}
                <code className="font-mono text-[11px] bg-[var(--bg-subtle)] px-1 py-0.5 rounded">
                  preexisting_debt
                </code>
                ) and tags Pareto-optimal frontiers. The Break-Even Finder bisects additional annual
                grant aid while preserving GradBuddy&apos;s native estimated grant row.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <ShieldCheck
              className="w-5 h-5 text-[var(--ink-primary)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <h2 className="font-bold text-[var(--ink-primary)] text-sm">
                Privacy &amp; verifiable signed links
              </h2>
              <p className="text-xs mt-1">
                Family income is used solely to size grant estimates during live solves and is never
                persisted or embedded in URLs. Every pathway includes GradBuddy&apos;s
                cryptographically signed share link so students, families, and high school
                counselors can audit the exact numbers directly on GradBuddy.
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-[var(--border-hairline)]">
          <button
            type="button"
            autoFocus
            onClick={() => dialogRef.current?.close()}
            className="px-4 py-2 rounded-lg bg-[var(--ink-primary)] hover:bg-[#16365e] text-white text-xs font-semibold cursor-pointer"
          >
            Back to workbench
          </button>
        </div>
      </div>
    </dialog>
  );
}
