import Link from "next/link";
import { AuthLayout } from "@/components/auth-layout";
import { ForgotForm } from "@/components/auth-forms";
import { emailConfigured } from "@/lib/mailer";

export const dynamic = "force-dynamic";
export const metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  // Without an email service a reset link could never arrive, so say who can help instead of pretending to send one
  const canEmail = emailConfigured() || (process.env.DEV_SHOW_RESET_LINK === "true" && process.env.NODE_ENV !== "production");
  if (!canEmail) {
    return (
      <AuthLayout title="Forgot your password" lead="Your campus IT admin can set a temporary password for you." foot={<Link href="/login" className="link">Back to sign in</Link>}>
        <h2 className="text-section text-ink">Ask the IT admin</h2>
        <p className="mt-4 text-md text-ink-2">
          Email reset is not switched on yet. Ask the IT admin to reset your password from the Staff or Officers page. You will choose your own password the next time you sign in.
        </p>
      </AuthLayout>
    );
  }
  return (
    <AuthLayout title="Forgot your password" lead="We’ll email you a link to set a new one. It works once, for 30 minutes." foot={<Link href="/login" className="link">Back to sign in</Link>}>
      <h2 className="text-section text-ink">Your campus email</h2>
      <ForgotForm />
    </AuthLayout>
  );
}
