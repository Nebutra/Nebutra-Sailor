import { EmptyState } from "@nebutra/ui/layout";
import { Badge, Button, Card, Skeleton } from "@nebutra/ui/primitives";
import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useFormatter } from "next-intl";
import { useAppCopy } from "@/vite-app/i18n/use-app-copy";
import { authRequest } from "./auth-api";
import { parseDevice } from "./devices";

interface AuthSession {
  id: string;
  token: string;
  createdAt: string;
  updatedAt: string;
  ipAddress?: string | null;
  userAgent?: string | null;
}

interface SessionsView {
  sessions: AuthSession[];
  currentToken: string | null;
}

const SESSIONS_KEY = ["settings", "sessions"] as const;

async function loadSessions(): Promise<SessionsView> {
  const [sessions, current] = await Promise.all([
    authRequest<AuthSession[]>("list-sessions"),
    authRequest<{ session?: { token?: string } } | null>("get-session"),
  ]);
  const currentToken = current?.session?.token ?? null;
  // This device first, then the most recently active.
  const sorted = [...sessions].sort((a, b) => {
    if (a.token === currentToken) return -1;
    if (b.token === currentToken) return 1;
    return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
  });
  return { sessions: sorted, currentToken };
}

/** Read by the panel and prefetched by the settings route's loader. */
export function signedInSessionsQueryOptions() {
  return queryOptions({ queryKey: SESSIONS_KEY, queryFn: loadSessions });
}

function SessionsSkeleton() {
  return (
    <div className="divide-y divide-border rounded-lg border border-border">
      {[0, 1, 2].map((index) => (
        <div key={index} className="flex items-center justify-between gap-4 px-4 py-3.5">
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton width={172} height={15} />
            <Skeleton width={236} height={13} />
          </div>
          <Skeleton width={68} height={28} className="rounded-md" />
        </div>
      ))}
    </div>
  );
}

export function SecurityPanel() {
  const queryClient = useQueryClient();
  const sessions = useQuery(signedInSessionsQueryOptions());
  const t = useAppCopy("settings.security");
  const tDevice = useAppCopy("settings.devices");
  const format = useFormatter();

  const revokeOne = useMutation({
    mutationFn: (token: string) =>
      authRequest("revoke-session", { method: "POST", body: { token } }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: SESSIONS_KEY }),
  });
  const revokeOthers = useMutation({
    mutationFn: () => authRequest("revoke-other-sessions", { method: "POST", body: {} }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: SESSIONS_KEY }),
  });

  const others =
    sessions.data?.sessions.filter((session) => session.token !== sessions.data?.currentToken) ??
    [];
  const failure = revokeOne.error ?? revokeOthers.error;

  const formatDate = (value: string): string => {
    const time = Date.parse(value);
    if (Number.isNaN(time)) return "";
    return format.dateTime(new Date(time), { dateStyle: "medium", timeStyle: "short" });
  };

  const formatDeviceLabel = (userAgent: string | null | undefined): string => {
    const parsed = parseDevice(userAgent);
    if (parsed.kind === "unknown") return tDevice("unknown");
    const browser =
      parsed.browser === "Command line"
        ? tDevice("commandLine")
        : parsed.browser === "Browser"
          ? tDevice("browser")
          : parsed.browser;
    return parsed.os ? tDevice("onOs", { browser, os: parsed.os }) : browser;
  };

  return (
    <Card padding="md">
      <Card.Header className="sm:flex-row sm:items-start sm:justify-between sm:gap-6">
        <div className="min-w-0 space-y-1.5">
          <Card.Title as="h2" className="text-base">
            {t("title")}
          </Card.Title>
          <Card.Description>{t("description")}</Card.Description>
        </div>
        {others.length > 0 ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0 whitespace-nowrap"
            loading={revokeOthers.isPending}
            disabled={revokeOthers.isPending}
            onClick={() => revokeOthers.mutate()}
          >
            {revokeOthers.isPending ? t("signingOutOthers") : t("signOutOthers")}
          </Button>
        ) : null}
      </Card.Header>
      <Card.Content>
        {sessions.isPending ? <SessionsSkeleton /> : null}
        {sessions.isError ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3">
            <p role="alert" className="text-sm text-destructive-strong">
              {t("loadError")} {sessions.error.message}
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void sessions.refetch()}
            >
              {t("retry")}
            </Button>
          </div>
        ) : null}
        {sessions.data && sessions.data.sessions.length === 0 ? (
          <EmptyState preview="list" title={t("emptyTitle")} description={t("emptyBody")} />
        ) : null}
        {sessions.data && sessions.data.sessions.length > 0 ? (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {sessions.data.sessions.map((session) => {
              const current = session.token === sessions.data.currentToken;
              const signedInDate = formatDate(session.createdAt);
              return (
                <li key={session.id} className="flex items-center gap-4 px-4 py-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
                      <span className="truncate">{formatDeviceLabel(session.userAgent)}</span>
                      {current ? (
                        <Badge
                          variant="green-subtle"
                          size="sm"
                          className="shrink-0 whitespace-nowrap"
                        >
                          {t("thisDevice")}
                        </Badge>
                      ) : null}
                    </p>
                    <p className="mt-0.5 truncate text-xs tabular-nums text-neutral-11">
                      {[
                        session.ipAddress,
                        signedInDate ? t("signedInAt", { date: signedInDate }) : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  {current ? null : (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="shrink-0 whitespace-nowrap"
                      loading={revokeOne.isPending && revokeOne.variables === session.token}
                      disabled={revokeOne.isPending && revokeOne.variables === session.token}
                      onClick={() => revokeOne.mutate(session.token)}
                    >
                      {t("signOutOne")}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        ) : null}
        {failure ? (
          <p role="alert" className="mt-3 text-sm text-destructive-strong">
            {t("revokeError")} {failure.message}
          </p>
        ) : null}
        {revokeOthers.isSuccess && others.length === 0 ? (
          <p role="status" className="mt-3 text-sm text-neutral-11">
            {t("signedOutOthers")}
          </p>
        ) : null}
      </Card.Content>
    </Card>
  );
}
