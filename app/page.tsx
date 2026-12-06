import { Suspense } from "react";
import { HomeDashboard } from "@/components/editor/home-dashboard";

export const metadata = {
  title: { absolute: "CPForm by IRS" },
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-sand" />}>
      <HomeDashboard />
    </Suspense>
  );
}
