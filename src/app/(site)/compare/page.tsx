import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { CompareView } from "@/components/compare/compare-view";
import { CompareSkeleton } from "@/components/compare/compare-skeleton";
import { getCompareData } from "@/lib/compare-queries";

export const metadata: Metadata = {
  title:
    "Compare Indian Prop Firms – Fees, Drawdown & Profit Split | IndianProps",
  description:
    "Compare challenge fees, profit targets, daily and maximum drawdowns, profit splits, payout rules and coupons across Indian prop firms. All figures in INR from official sources.",
};

export default function ComparePage() {
  return (
    <Suspense fallback={<CompareSkeleton />}>
      <CompareContent />
    </Suspense>
  );
}

async function CompareContent() {
  await connection();
  const dataset = await getCompareData();
  return <CompareView dataset={dataset} />;
}
