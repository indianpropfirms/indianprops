"use client";

import Link from "next/link";
import { AlertTriangle, ExternalLink, FileText } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDateValue } from "@/lib/format";
import type { ComparisonRow } from "@/lib/compare-types";

export function SourceDialog({
  row,
  onClose,
}: {
  row: ComparisonRow | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={row !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] max-w-2xl gap-0 overflow-y-auto p-6 sm:p-7">
        {row && (
          <>
            <DialogHeader className="gap-2">
              <span className="flex size-10 items-center justify-center rounded-xl bg-brand-green-soft text-brand-green">
                <FileText className="size-5" aria-hidden="true" />
              </span>
              <DialogTitle className="text-lg font-semibold text-slate-900">
                Sources &amp; Verification — {row.name}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-600">
                Verification status:{" "}
                <strong className="font-semibold text-slate-900">
                  {row.verificationStatus}
                </strong>{" "}
                · Last verified:{" "}
                <strong className="font-semibold text-slate-900">
                  {formatDateValue(row.lastVerifiedAt)}
                </strong>
              </DialogDescription>
            </DialogHeader>

            <div className="mt-5 space-y-4 text-xs">
              {row.hasConflict && row.conflictNotes && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-950">
                  <AlertTriangle
                    className="mt-0.5 size-4 shrink-0 text-amber-600"
                    aria-hidden="true"
                  />
                  <p>{row.conflictNotes}</p>
                </div>
              )}

              <div>
                <h3 className="font-semibold text-slate-900">
                  Official Source URLs
                </h3>
                {row.sourceUrls.length === 0 ? (
                  <p className="mt-1.5 text-slate-500">
                    No source URLs recorded for this firm.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {row.sourceUrls.map((url) => (
                      <li
                        key={url}
                        className="rounded-lg border border-slate-200 bg-slate-50 p-2.5"
                      >
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 break-all font-medium text-brand-green hover:underline"
                        >
                          {url}
                          <ExternalLink
                            className="size-3 shrink-0"
                            aria-hidden="true"
                          />
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {row.sourceDetails.length > 0 && (
                <div>
                  <h3 className="font-semibold text-slate-900">
                    Recorded Source Checks
                  </h3>
                  <ul className="mt-2 space-y-2">
                    {row.sourceDetails.map((s, idx) => (
                      <li
                        key={`${s.sourceUrl}-${s.sourceType}-${idx}`}
                        className="rounded-lg border border-slate-100 bg-white p-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-slate-800">
                            {s.sourceType}
                            {s.sourceTitle ? ` — ${s.sourceTitle}` : ""}
                          </span>
                          <span className="text-slate-500">
                            {s.verificationStatus} ·{" "}
                            {formatDateValue(s.extractedAt)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {row.verifications.length > 0 && (
                <div>
                  <h3 className="font-semibold text-slate-900">
                    Verification Log
                  </h3>
                  <ul className="mt-2 space-y-2">
                    {row.verifications.map((v, idx) => (
                      <li
                        key={`${v.verificationType}-${idx}`}
                        className="rounded-lg border border-slate-100 bg-white p-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-800">
                            {v.verificationType}
                          </span>
                          <span className="text-slate-500">
                            {v.status} · {formatDateValue(v.checkedAt)}
                          </span>
                        </div>
                        <p className="mt-1 text-slate-600">{v.summary}</p>
                        {v.discrepancyDetails && (
                          <p className="mt-1 text-amber-800">
                            {v.discrepancyDetails}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3">
                <p className="text-[11px] text-slate-500">
                  Figures are company-reported or information sourced, not
                  independently audited.
                </p>
                <Link
                  href={`/firms/${row.slug}`}
                  onClick={onClose}
                  className="inline-flex items-center gap-1 font-semibold text-brand-green hover:underline"
                >
                  Full firm profile
                  <ExternalLink className="size-3" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
