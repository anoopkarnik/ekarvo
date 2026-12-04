import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderWithIntl } from "../../test/intl";
import LoginCard from "./LoginCard";
import RegisterCard from "./RegisterCard";

const loginProps = {
  showEmail: true, showGoogleProvider: true, showGithubProvider: false, showLinkedinProvider: false,
  onEmailSubmit: vi.fn(), onGoogleProviderSubmit: vi.fn(), onGithubProviderSubmit: vi.fn(),
  onLinkedinProviderSubmit: vi.fn(), onSignUpClick: vi.fn(), onForgotPasswordClick: vi.fn(),
};

describe("auth cards", () => {
  it("render in Spanish", () => {
    renderWithIntl(<LoginCard {...loginProps} />, { locale: "es" });
    expect(screen.getByRole("heading", { name: "Iniciar sesión" })).toBeTruthy();
    expect(screen.getByText("¿Olvidaste tu contraseña?")).toBeTruthy();
    expect(screen.getByTitle("Iniciar sesión con Google")).toBeTruthy();
  });

  it("show validation errors in the active language", async () => {
    renderWithIntl(<LoginCard {...loginProps} />, { locale: "es" });
    fireEvent.click(screen.getByRole("button", { name: "Iniciar sesión" }));
    await waitFor(() => expect(screen.getByText("El correo electrónico es obligatorio")).toBeTruthy());
  });

  it("announces demo loading below the regular sign-in controls", () => {
    renderWithIntl(<LoginCard {...loginProps} demoAccountsStatus="loading" />);

    const status = screen.getByRole("status");
    const signUp = screen.getByRole("button", { name: "Sign up" });
    expect(status.textContent).toBe("Loading Demo Accounts");
    expect(signUp.compareDocumentPosition(status) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole("button", { name: "Sign in" })).toBeTruthy();
  });

  it("fills both login fields from a named demo account without submitting", async () => {
    const onEmailSubmit = vi.fn();
    renderWithIntl(
      <LoginCard
        {...loginProps}
        onEmailSubmit={onEmailSubmit}
        demoLogin={{
          password: "demo-password",
          groups: [
            { roleLabel: "IT Admin", users: [{ name: "Demo Admin", email: "admin@example.test" }] },
            { roleLabel: "Team Lead", users: [{ name: "Demo Lead", email: "lead@example.test" }] },
          ],
        }}
      />,
    );

    const demoAccounts = screen.getByRole("region", { name: "Demo accounts" });
    const lead = within(demoAccounts).getByRole("button", { name: "Demo Lead" });
    expect(lead.getAttribute("aria-description")).toBe("Team Lead");
    fireEvent.click(lead);
    expect((screen.getByLabelText("Email") as HTMLInputElement).value).toBe("lead@example.test");
    expect((screen.getByLabelText("Password") as HTMLInputElement).value).toBe("demo-password");
    expect(onEmailSubmit).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    await waitFor(() => expect(onEmailSubmit).toHaveBeenCalledWith({
      email: "lead@example.test",
      password: "demo-password",
    }));
  });

  it("keep the terms links clickable inside the translated sentence", () => {
    const onTermsOfServiceClick = vi.fn();
    renderWithIntl(
      <RegisterCard {...loginProps} onSignInClick={vi.fn()} onTermsOfServiceClick={onTermsOfServiceClick} onPrivacyPolicyClick={vi.fn()} onEmailSubmit={vi.fn()} />,
      { locale: "es" },
    );
    fireEvent.click(screen.getByRole("button", { name: "Términos del servicio" }));
    expect(onTermsOfServiceClick).toHaveBeenCalled();
  });
});
