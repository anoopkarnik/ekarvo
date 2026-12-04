import { isPulseDemoSignInEnabled } from "@/lib/pulse/demo-sign-in-enabled";
import LoginContent from "./LoginContent";

export default function SignInPage() {
  return <LoginContent showDemoAccounts={isPulseDemoSignInEnabled()} />;
}
