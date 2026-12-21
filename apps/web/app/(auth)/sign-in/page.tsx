import { localPulsePreview } from "@workspace/auth/better-auth/cookies";
import { isPulseDemoSignInEnabled } from "@/lib/pulse/demo-sign-in-enabled";
import LoginContent from "./LoginContent";

export default function SignInPage() {
  return (
    <LoginContent
      localPreview={localPulsePreview}
      showDemoAccounts={!localPulsePreview && isPulseDemoSignInEnabled()}
    />
  );
}
