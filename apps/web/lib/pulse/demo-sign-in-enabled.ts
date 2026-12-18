export function isPulseDemoSignInEnabled(): boolean {
  const setting = process.env.PULSE_DEMO_SIGN_IN?.trim();
  return setting ? setting === "true" : process.env.NODE_ENV === "development";
}
