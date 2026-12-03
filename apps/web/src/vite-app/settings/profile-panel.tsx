import { useAuthContext } from "@nebutra/auth/react/context";
import { Avatar, Button, Card, Field, Input } from "@nebutra/ui/primitives";
import { type FormEvent, useEffect, useState } from "react";
import { useReloadSession } from "@/vite-app/auth-provider";
import { useAppCopy } from "@/vite-app/i18n/use-app-copy";
import { authRequest } from "./auth-api";

const NAME_MAX = 64;

type Status = { kind: "saved" } | { kind: "error"; message: string } | null;

export function ProfilePanel() {
  const { user } = useAuthContext();
  const reloadSession = useReloadSession();
  const t = useAppCopy("settings.profile");
  const savedName = user?.name ?? "";
  const [name, setName] = useState(savedName);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  // Follow the session when it changes underneath the form (another tab, a reload).
  useEffect(() => {
    setName(savedName);
  }, [savedName]);

  const trimmed = name.trim();
  const invalid = trimmed.length === 0 ? t("nameRequired") : null;
  const unchanged = trimmed === savedName;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (invalid || unchanged || saving) return;
    setSaving(true);
    setStatus(null);
    try {
      await authRequest("update-user", { method: "POST", body: { name: trimmed } });
      await reloadSession();
      setStatus({ kind: "saved" });
    } catch (error) {
      setStatus({
        kind: "error",
        message: `${t("saveFailed")} ${error instanceof Error ? error.message : ""}`.trim(),
      });
    } finally {
      setSaving(false);
    }
  }

  const displayName = savedName || user?.email || t("accountFallback");

  return (
    <div className="space-y-6">
      <Card padding="md">
        <div className="flex items-center gap-4">
          <Avatar
            size="lg"
            title={displayName}
            {...(user?.imageUrl ? { src: user.imageUrl } : {})}
            className="shrink-0"
          />
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-foreground">{displayName}</p>
            {user?.email ? <p className="truncate text-sm text-neutral-11">{user.email}</p> : null}
          </div>
        </div>
      </Card>

      <Card padding="md">
        <form onSubmit={onSubmit} noValidate>
          <Card.Header>
            <Card.Title as="h2" className="text-base">
              {t("displayNameTitle")}
            </Card.Title>
            <Card.Description>{t("displayNameDescription")}</Card.Description>
          </Card.Header>
          <Card.Content>
            <Field
              label={t("nameLabel")}
              htmlFor="profile-name"
              {...(!unchanged && invalid ? { error: invalid } : {})}
            >
              <Input
                id="profile-name"
                name="name"
                autoComplete="name"
                maxLength={NAME_MAX}
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setStatus(null);
                }}
                className="max-w-sm"
              />
            </Field>
          </Card.Content>
          <Card.Footer className="justify-between gap-4">
            <div className="min-h-5 text-sm">
              {status?.kind === "saved" ? (
                <p role="status" className="text-success-strong">
                  {t("saved")}
                </p>
              ) : null}
              {status?.kind === "error" ? (
                <p role="alert" className="text-destructive-strong">
                  {status.message}
                </p>
              ) : null}
            </div>
            <Button
              type="submit"
              variant="ink"
              size="sm"
              loading={saving}
              disabled={saving || unchanged || Boolean(invalid)}
              className="shrink-0 whitespace-nowrap"
            >
              {saving ? t("saving") : t("save")}
            </Button>
          </Card.Footer>
        </form>
      </Card>

      <Card padding="md">
        <Card.Header>
          <Card.Title as="h2" className="text-base">
            {t("emailTitle")}
          </Card.Title>
          <Card.Description>{t("emailDescription")}</Card.Description>
        </Card.Header>
        <Card.Content>
          <p className="text-sm font-medium text-foreground">{user?.email ?? "—"}</p>
        </Card.Content>
      </Card>
    </div>
  );
}
