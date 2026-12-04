export function isPulseDemoSignInEnabled(): boolean {
  const setting = process.env.PULSE_DEMO_SIGN_IN?.trim();
  // eslint-disable-next-line turbo/no-undeclared-env-vars -- Next.js sets NODE_ENV.
  return setting ? setting === "true" : process.env.NODE_ENV === "development";
}
