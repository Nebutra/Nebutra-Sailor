import { CommandPaletteMount } from "@/app/providers/command-palette-mount";
import { DesignSystemShell } from "@/app/providers/design-system-shell";
import { AccountDialogMount } from "@/components/account/account-dialog";
import { AppearanceVarsProvider } from "@/components/appearance";
import { PlanBadge } from "@/components/billing/plan-badge";
import { FeedbackMount } from "@/components/feedback/feedback-mount";
import { OnboardingMount } from "@/components/onboarding/onboarding-mount";
import { resolveWebProductCapabilities } from "@/lib/product-capabilities";

/**
 * The signed-in product chrome — sidebar shell, command palette, account
 * dialog, onboarding and feedback — around a page. Server Component: the
 * caller has already established that someone is signed in.
 */
export function ProductChrome({ children }: { children: React.ReactNode }) {
  return (
    <OnboardingMount>
      <FeedbackMount>
        {/* PlanBadge depends on server-only modules; keep it in this Server Component. */}
        <AccountDialogMount planBadge={<PlanBadge />}>
          <CommandPaletteMount>
            <DesignSystemShell productCapabilities={resolveWebProductCapabilities()}>
              <AppearanceVarsProvider />
              {children}
            </DesignSystemShell>
          </CommandPaletteMount>
        </AccountDialogMount>
      </FeedbackMount>
    </OnboardingMount>
  );
}
