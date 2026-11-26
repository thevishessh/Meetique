"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { AppointmentStatus } from "@/generated/prisma/enums";
import { api } from "./client-api";
import { Button, type ButtonProps } from "./ui";

const LABEL: Partial<Record<AppointmentStatus, string>> = {
  BOOKED: "Approve",
  DECLINED: "Decline",
  CHECKED_IN: "Mark arrived",
  WAITING: "Mark waiting",
  IN_PROGRESS: "Start meeting",
  COMPLETED: "Finish meeting",
  CANCELLED: "Cancel meeting",
  NO_SHOW: "Didn't come",
};
/** The forward step is solid, everything else quiet */
const VARIANT: Partial<Record<AppointmentStatus, ButtonProps["variant"]>> = {
  BOOKED: "success",
  DECLINED: "ghost",
  CHECKED_IN: "secondary",
  WAITING: "secondary",
  IN_PROGRESS: "success",
  COMPLETED: "primary",
  CANCELLED: "ghost",
  NO_SHOW: "ghost",
};
const CONFIRM: Partial<Record<AppointmentStatus, string>> = {
  CANCELLED: "Cancel this meeting? The time will be freed.",
  DECLINED: "Decline this request? The person will be told.",
  NO_SHOW: "Mark that this person didn't come?",
};

/**
 * Buttons that move a meeting along. `actions` are shown as buttons;
 * `more` (rarely needed ones) hide behind a small "More" link so each row has one clear next step.
 */
export function StatusActions({ id, actions, more = [], size = "sm" }: { id: string; actions: AppointmentStatus[]; more?: AppointmentStatus[]; size?: "sm" | "md" | "lg" }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const run = async (s: AppointmentStatus) => {
    if (CONFIRM[s] && !confirm(CONFIRM[s])) return;
    setBusy(s);
    setErr(null);
    try {
      await api(`/api/appointments/${id}/status`, { method: "PATCH", body: { status: s } });
      router.refresh();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(null);
    }
  };
  const button = (s: AppointmentStatus, variant = VARIANT[s]) => (
    <Button key={s} type="button" size={size} variant={variant} disabled={!!busy} onClick={() => run(s)}>
      {busy === s ? "Saving…" : LABEL[s]}
    </Button>
  );

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {actions.map((s) => button(s))}
        {more.length > 0 && !open && (
          <button type="button" className="link px-2 text-sm" onClick={() => setOpen(true)}>
            More
          </button>
        )}
        {open && more.map((s) => button(s, "ghost"))}
      </div>
      {err && <p role="alert" className="mt-1 text-sm text-error">{err}</p>}
    </div>
  );
}
