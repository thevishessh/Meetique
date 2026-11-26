"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { DateTime } from "luxon";
import SlotPicker from "@/components/slot-picker";
import { api, formData } from "@/components/client-api";
import { Alert, Button, Card, Field, Input, Textarea } from "@/components/ui";
import { VisitorExtraFields, type VisitorFieldConfig } from "@/components/visitor-extra-fields";

type Identity = { name: string; email: string; lCode: string | null };

export default function BookingWizard({
  officerId,
  startDate,
  days,
  duration,
  fields,
  identity,
  requiresApproval,
}: {
  officerId: string;
  startDate: string;
  days: { date: string; open: number }[];
  duration: number;
  fields: VisitorFieldConfig;
  identity: Identity | null;
  requiresApproval: boolean;
}) {
  const router = useRouter();
  const [length, setLength] = useState(duration);
  const [slot, setSlot] = useState<{ start: string; label: string; date: string } | null>(null);
  const [step, setStep] = useState<1 | 2>(1);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pickerKey, setPickerKey] = useState(0);

  const endLabel = slot ? DateTime.fromISO(slot.start).plus({ minutes: length }).toFormat("h:mm a") : "";

  return (
    <div className="mt-8">
      <Card className="min-w-0 p-5 sm:p-6">
        {step === 1 ? (
          <>
            <h2 className="mb-4 text-section text-ink">Step 1: Pick a day and time</h2>
            <SlotPicker
              key={pickerKey}
              officerId={officerId}
              startDate={startDate}
              days={days}
              duration={length}
              onDuration={setLength}
              value={slot?.start ?? null}
              onChange={(start, label, date) => {
                setSlot(start ? { start, label: label!, date: date! } : null);
                // Picking a time is the choice: go straight to confirming
                if (start) {
                  setErr(null);
                  setStep(2);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}
            />
          </>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!slot) return;
              setBusy(true);
              setErr(null);
              try {
                const r = await api<{ manageCode: string }>("/api/appointments", { body: { ...formData(e.currentTarget), officerId, startAt: slot.start, durationMin: length } });
                router.push(`/a/${r.manageCode}?new=1`);
              } catch (e) {
                const msg = (e as Error).message;
                setErr(msg);
                setBusy(false);
                if (/booked|full|passed|notice|fit/i.test(msg)) {
                  // Slot got taken: send the booker back to pick another
                  setSlot(null);
                  setPickerKey((k) => k + 1);
                  setStep(1);
                }
              }
            }}
            className="space-y-4"
          >
            <h2 className="text-section text-ink">Step 2: {identity ? "Confirm" : "Your details"}</h2>
            {slot && (
              <div className="well flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div>
                  <div className="text-lg font-semibold text-ink">{DateTime.fromISO(slot.date).toFormat("cccc, d LLLL")}</div>
                  <div className="text-md text-ink-2">{slot.label} to {endLabel} ({length} min)</div>
                </div>
                <button type="button" className="link text-sm" onClick={() => setStep(1)}>Change time</button>
              </div>
            )}
            {err && <Alert>{err}</Alert>}
            {identity ? (
              <div className="space-y-4">
                <p className="text-sm text-muted">Booking as {identity.name}{identity.lCode ? ` (${identity.lCode})` : ""}</p>
                {!identity.lCode && (
                  <Field label="Your L Code" hint="Compulsory. Saved to your profile, asked only once.">
                    <Input name="lCode" required pattern="[A-Za-z0-9][A-Za-z0-9-]{1,19}" placeholder="e.g. L12345" className="uppercase" />
                  </Field>
                )}
                <Field label="What is the meeting about?"><Textarea name="purpose" rows={2} maxLength={300} required placeholder="e.g. Lab equipment budget" /></Field>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" className="sm:col-span-2"><Input name="name" required minLength={2} autoComplete="name" /></Field>
                <Field label="Mobile number" hint="Used to find your booking later"><Input name="phone" type="tel" required inputMode="tel" autoComplete="tel" placeholder="+91 98765 43210" /></Field>
                <Field label="Email (optional)" hint="We'll email your token"><Input name="email" type="email" autoComplete="email" /></Field>
                <VisitorExtraFields config={fields} />
                <Field label="Purpose of visit" className="sm:col-span-2"><Textarea name="purpose" rows={3} maxLength={300} placeholder="e.g. Transcript verification" /></Field>
              </div>
            )}
            {requiresApproval && <p className="text-sm text-ink-2">This office approves each request. You’ll get an alert when they reply.</p>}
            <Button size="lg" className="w-full" disabled={busy}>{busy ? "Please wait…" : requiresApproval ? "Send request" : "Book this meeting"}</Button>
          </form>
        )}
        {step === 1 && err && <div className="mt-4"><Alert>{err}</Alert></div>}
      </Card>
    </div>
  );
}
