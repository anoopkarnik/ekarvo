import { isPulseDemoSignInEnabled } from "@/lib/pulse/demo-sign-in-enabled";
import LoginContent from "./LoginContent";

export default function SignInPage() {
  // The isolated preview uses pre-verified accounts without an outbound mail service.
  const localPreview =
    process.env.NODE_ENV === "development" &&
    process.env.PULSE_LOCAL_PREVIEW === "true" &&
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?$/.test(process.env.NEXT_PUBLIC_URL ?? "");
  return (
    <LoginContent
      localPreview={localPreview}
      showDemoAccounts={!localPreview && isPulseDemoSignInEnabled()}
    />
  );
}
