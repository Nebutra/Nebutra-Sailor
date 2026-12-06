/** Account and workspace navigation inside the canonical chart toolbar. */
import type { BrowserAuthContext } from "@nebutra/auth/browser";
import { brand } from "@nebutra/brand/metadata";
import {
  Agents,
  ArrowGlobe,
  ArrowUpRightSmall,
  BookOpen,
  Check,
  Logout,
  Message,
  SettingsGear,
  SignIn,
} from "@nebutra/icons";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@nebutra/ui/primitives/canonical";
import { useRef } from "react";
import { IdentityAvatar } from "./identity-avatar";
import type { HelpSection } from "./workbench-support";

/** Produce a clean 1–2 character monogram without mixing Latin and CJK glyphs. */
export function workspaceMonogram(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "U";
  const words = trimmed.split(/[\s._-]+/).filter(Boolean);
  const asciiWords = words.filter((word) => /^[A-Za-z0-9]/.test(word));
  if (asciiWords.length >= 2) {
    return `${asciiWords[0]?.[0] ?? ""}${asciiWords[1]?.[0] ?? ""}`.toUpperCase();
  }
  if (/^[A-Za-z0-9]/.test(trimmed)) {
    const asciiPrefix = /^([A-Za-z0-9]{1,2})/.exec(trimmed)?.[1] ?? trimmed[0] ?? "U";
    return asciiPrefix.length === 2 && trimmed.length <= 3
      ? asciiPrefix.toUpperCase()
      : (asciiPrefix[0] ?? "U").toUpperCase();
  }
  return Array.from(trimmed)[0] ?? "U";
}

export interface WorkbenchHeaderProps {
  context: BrowserAuthContext | null;
  busy: boolean;
  signInUrl: string;
  onSwitch: (id: string | null) => Promise<void>;
  onSignOut: () => Promise<void>;
  onHelp?: (section: HelpSection, returnFocus?: HTMLElement) => void;
}

export function WorkbenchHeader({
  context,
  busy,
  signInUrl,
  onSwitch,
  onSignOut,
  onHelp,
}: WorkbenchHeaderProps) {
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const active = context?.workspaces.find(
    (workspace) => workspace.id === context.activeWorkspaceId,
  );
  const userSeed = context ? context.user.email || context.user.id || context.user.name : null;
  const activeSeed = active
    ? active.slug || active.id || active.name
    : (userSeed ?? "nebutra-guest");

  return (
    <nav className="workbench-navigation" aria-label="账户与工作区">
      <DropdownMenu>
        <DropdownMenuTrigger
          ref={menuTrigger}
          className="account-trigger"
          aria-label="账户与工作区菜单"
          disabled={busy}
          render={
            <Button type="button" variant="ghost" shape="circle" iconSize="sm">
              <IdentityAvatar
                size={28}
                className="account-avatar"
                src={context ? (active?.image ?? context.user.image) : undefined}
                seed={activeSeed}
                title={context ? (active?.name ?? context.user.name) : `访客 · ${brand.name}`}
                decorative
              />
            </Button>
          }
        />
        <DropdownMenuContent align="start" sideOffset={6} className="kcq-menu w-[236px]">
          {context ? (
            <>
              <div className="kcq-menu-head">
                <IdentityAvatar
                  size={28}
                  className="kcq-menu-user-avatar"
                  src={context.user.image}
                  seed={userSeed}
                  title={context.user.name}
                />
                <div className="kcq-menu-meta">
                  <strong>{context.user.name}</strong>
                  <span>{context.user.email}</span>
                </div>
              </div>
              <DropdownMenuSeparator />
              <div className="kcq-menu-section-label" role="presentation">
                工作区
              </div>
              <DropdownMenuItem disabled={busy} onClick={() => void onSwitch(null)}>
                <IdentityAvatar
                  size={18}
                  className="kcq-menu-ws-avatar"
                  src={context.user.image}
                  seed={userSeed}
                  title="个人工作区"
                  decorative
                />
                <span className="min-w-0 truncate">个人工作区</span>
                {!active && <Check className="kcq-menu-check" aria-hidden="true" />}
              </DropdownMenuItem>
              {context.workspaces.map((workspace) => (
                <DropdownMenuItem
                  key={workspace.id}
                  disabled={busy}
                  onClick={() => void onSwitch(workspace.id)}
                >
                  <IdentityAvatar
                    size={18}
                    className="kcq-menu-ws-avatar"
                    src={workspace.image}
                    seed={workspace.slug || workspace.id || workspace.name}
                    title={workspace.name}
                    decorative
                  />
                  <span className="min-w-0 truncate">{workspace.name}</span>
                  {workspace.id === context.activeWorkspaceId && (
                    <Check className="kcq-menu-check" aria-hidden="true" />
                  )}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                render={
                  <a href="/settings/profile">
                    <SettingsGear aria-hidden="true" />
                    <span>账户设置</span>
                    <ArrowUpRightSmall className="kcq-menu-trailing" aria-hidden="true" />
                  </a>
                }
              />
            </>
          ) : (
            <DropdownMenuItem
              render={
                <a href={signInUrl}>
                  <SignIn aria-hidden="true" />
                  <span>登录 {brand.name}</span>
                  <ArrowUpRightSmall className="kcq-menu-trailing" aria-hidden="true" />
                </a>
              }
            />
          )}
          {onHelp && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onHelp("sync", menuTrigger.current ?? undefined)}>
                <ArrowGlobe aria-hidden="true" />
                <span>云端跨端同步</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onHelp("mcp", menuTrigger.current ?? undefined)}>
                <Agents aria-hidden="true" />
                <span>接入外部 AI (MCP)</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onHelp("guide", menuTrigger.current ?? undefined)}>
                <BookOpen aria-hidden="true" />
                <span>开始研究与使用帮助</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onHelp("roadmap", menuTrigger.current ?? undefined)}>
                <ArrowUpRightSmall aria-hidden="true" />
                <span>超级图表实验室 (Labs)</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onHelp("feedback", menuTrigger.current ?? undefined)}
              >
                <Message aria-hidden="true" />
                <span>反馈与建议</span>
              </DropdownMenuItem>
            </>
          )}
          {context && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem disabled={busy} onClick={() => void onSignOut()}>
                <Logout aria-hidden="true" />
                <span>退出登录</span>
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </nav>
  );
}
