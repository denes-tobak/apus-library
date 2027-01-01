"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function MaintenanceRefreshButton({ label }: { label: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return <Button type="button" variant="outline" disabled={pending} className="rounded-xl bg-white" onClick={() => startTransition(() => router.refresh())}>
    <RefreshCw className={`size-4 ${pending ? "animate-spin" : ""}`} />{label}
  </Button>;
}
