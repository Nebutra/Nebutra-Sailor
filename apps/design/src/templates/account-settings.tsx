"use client";

import { DeviceDesktop, DevicePhone, Download, LogoVisa } from "@nebutra/icons";
import { PageHeader, SettingsSection, SettingsSectionFooter } from "@nebutra/ui/layout";
import {
  Avatar,
  Badge,
  Button,
  Checkbox,
  ConfirmDialog,
  Field,
  Input,
  Progress,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Toggle,
  toast,
} from "@nebutra/ui/primitives";
import { useState } from "react";

/** Profile, security, notifications and billing as tabs; each section saves on its own. */
export function AccountSettingsPage() {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 pb-10">
      <PageHeader
        description="Your profile and sign-in, and the Acme Robotics plan you pay for."
        title="Settings"
      />
      <Tabs defaultValue="profile">
        <TabsList className="w-full justify-start overflow-x-auto" variant="line">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="billing">Billing</TabsTrigger>
        </TabsList>
        <TabsContent className="pt-8" value="profile">
          <Profile />
        </TabsContent>
        <TabsContent className="pt-8" value="security">
          <Security />
        </TabsContent>
        <TabsContent className="pt-8" value="notifications">
          <Notifications />
        </TabsContent>
        <TabsContent className="pt-8" value="billing">
          <Billing />
        </TabsContent>
      </Tabs>
    </div>
  );
}

const SAVED_PROFILE = { name: "Mei Lin", email: "mei@acme.com", zone: "Asia/Singapore" };

function Profile() {
  const [saved, setSaved] = useState(SAVED_PROFILE);
  const [draft, setDraft] = useState(SAVED_PROFILE);
  const [leaving, setLeaving] = useState(false);
  const dirty = JSON.stringify(saved) !== JSON.stringify(draft);
  const error = draft.name.trim() === "" ? "Your name can't be empty." : undefined;

  return (
    <>
      <SettingsSection description="How you appear to everyone in Acme Robotics." title="Profile">
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-4">
            <Avatar size={56} username={draft.name || "?"} />
            <div className="flex flex-col gap-1">
              <Button size="sm" variant="outline">
                Upload a photo
              </Button>
              <span className="text-muted-foreground text-xs">PNG or JPG, at least 256 px.</span>
            </div>
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <Input
              error={error ?? false}
              id="profile-name"
              label="Full name"
              onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              value={draft.name}
            />
            <Input
              description="Changing it sends a link to the new address first."
              id="profile-email"
              label="Email"
              onChange={(event) => setDraft({ ...draft, email: event.target.value })}
              type="email"
              value={draft.email}
            />
          </div>
          <Field
            description="Times in logs and emails use it."
            htmlFor="profile-zone"
            label="Time zone"
          >
            <Select
              onValueChange={(zone) => zone && setDraft({ ...draft, zone })}
              value={draft.zone}
            >
              <SelectTrigger className="sm:max-w-xs" id="profile-zone">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["America/New_York", "Europe/Berlin", "Asia/Singapore", "Asia/Tokyo"].map(
                  (zone) => (
                    <SelectItem key={zone} value={zone}>
                      {zone.replace("_", " ")}
                    </SelectItem>
                  ),
                )}
              </SelectContent>
            </Select>
          </Field>
        </div>
        <SettingsSectionFooter
          hint={dirty ? "You have unsaved changes." : "Visible to the workspace."}
        >
          <Button disabled={!dirty} onClick={() => setDraft(saved)} size="sm" variant="ghost">
            Discard
          </Button>
          <Button
            disabled={!dirty || Boolean(error)}
            onClick={() => {
              setSaved(draft);
              toast.success("Profile saved");
            }}
            size="sm"
          >
            Save
          </Button>
        </SettingsSectionFooter>
      </SettingsSection>

      <SettingsSection
        description="You lose access to its projects at once. An Owner can invite you back."
        title="Leave Acme Robotics"
        tone="danger"
      >
        <SettingsSectionFooter hint="Your personal account stays.">
          <Button onClick={() => setLeaving(true)} size="sm" variant="destructive">
            Leave workspace
          </Button>
        </SettingsSectionFooter>
      </SettingsSection>
      <ConfirmDialog
        confirmText="Leave"
        description="You stop seeing its projects, deployments and logs right away."
        onConfirm={() => {
          setLeaving(false);
          toast.success("You left Acme Robotics", { description: "An Owner can invite you back." });
        }}
        onOpenChange={setLeaving}
        open={leaving}
        title="Leave Acme Robotics?"
        variant="destructive"
      />
    </>
  );
}

const SESSIONS = [
  {
    id: "s1",
    device: "Chrome on macOS",
    icon: DeviceDesktop,
    place: "Singapore",
    last: "Active now",
    current: true,
  },
  {
    id: "s2",
    device: "Safari on iPhone",
    icon: DevicePhone,
    place: "Singapore",
    last: "2 hours ago",
    current: false,
  },
  {
    id: "s3",
    device: "Firefox on Ubuntu",
    icon: DeviceDesktop,
    place: "Frankfurt, Germany",
    last: "12 days ago",
    current: false,
  },
];

function Security() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [tried, setTried] = useState(false);
  const [twoFactor, setTwoFactor] = useState(true);
  const [sessions, setSessions] = useState(SESSIONS);
  const [revoking, setRevoking] = useState<(typeof SESSIONS)[number] | null>(null);

  const errors = {
    current: tried && !current ? "Enter your current password." : undefined,
    next:
      tried && next.length < 12
        ? "Use at least 12 characters."
        : tried && next === current
          ? "Choose a password you have not used here."
          : undefined,
  };

  const changePassword = () => {
    setTried(true);
    if (!current || next.length < 12 || next === current) return;
    setCurrent("");
    setNext("");
    setTried(false);
    toast.success("Password changed", { description: "Other sessions stay signed in." });
  };

  return (
    <>
      <SettingsSection
        description="Used with your email when single sign-on is not available."
        title="Password"
      >
        <div className="grid gap-6 sm:grid-cols-2">
          <Input
            autoComplete="current-password"
            error={errors.current ?? false}
            id="current-password"
            label="Current password"
            onChange={(event) => setCurrent(event.target.value)}
            revealable
            type="password"
            value={current}
          />
          <Input
            autoComplete="new-password"
            description="At least 12 characters. A passphrase works well."
            error={errors.next ?? false}
            id="new-password"
            label="New password"
            onChange={(event) => setNext(event.target.value)}
            revealable
            type="password"
            value={next}
          />
        </div>
        <SettingsSectionFooter hint="Last changed 3 months ago.">
          <Button onClick={changePassword} size="sm">
            Change password
          </Button>
        </SettingsSectionFooter>
      </SettingsSection>

      <SettingsSection
        badge={
          <Badge size="sm" variant={twoFactor ? "green-subtle" : "amber-subtle"}>
            {twoFactor ? "On" : "Off"}
          </Badge>
        }
        description="A code from an authenticator app at every sign-in, on top of your password."
        title="Two-factor authentication"
      >
        <Toggle
          checked={twoFactor}
          onCheckedChange={(on) => {
            setTwoFactor(on);
            toast(on ? "Two-factor authentication on" : "Two-factor authentication off");
          }}
        >
          Require an authenticator code
        </Toggle>
      </SettingsSection>

      <SettingsSection
        description="Devices signed in to your account. Revoke any you don't recognise."
        title="Sessions"
      >
        <div className="overflow-hidden rounded-[var(--radius-lg)] border border-border">
          <Table bare>
            <TableHeader>
              <TableRow>
                <TableHead>Device</TableHead>
                <TableHead className="hidden sm:table-cell">Location</TableHead>
                <TableHead className="hidden sm:table-cell">Last active</TableHead>
                <TableHead alignment="end">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sessions.map((session) => (
                <TableRow key={session.id}>
                  <TableCell>
                    <span className="flex items-center gap-2">
                      <session.icon
                        aria-hidden="true"
                        className="size-4 shrink-0 text-muted-foreground"
                      />
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-foreground">{session.device}</span>
                        <span className="text-muted-foreground text-xs sm:hidden">
                          {session.place} · {session.last}
                        </span>
                      </span>
                      {session.current ? (
                        <Badge size="sm" variant="gray-subtle">
                          This device
                        </Badge>
                      ) : null}
                    </span>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">{session.place}</TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell">
                    {session.last}
                  </TableCell>
                  <TableCell alignment="end">
                    {session.current ? null : (
                      <Button onClick={() => setRevoking(session)} size="sm" variant="ghost">
                        Revoke<span className="sr-only"> {session.device}</span>
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </SettingsSection>

      <ConfirmDialog
        confirmText="Revoke"
        description="That device is signed out on its next request and has to sign in again."
        onConfirm={() => {
          setSessions((all) => all.filter((s) => s.id !== revoking?.id));
          toast.success(`${revoking?.device} signed out`);
          setRevoking(null);
        }}
        onOpenChange={(open) => !open && setRevoking(null)}
        open={revoking !== null}
        title={`Revoke ${revoking?.device ?? "session"}?`}
        variant="destructive"
      />
    </>
  );
}

const EVENTS = [
  {
    id: "deploy-failed",
    label: "A deployment fails",
    detail: "Only for projects you deployed to.",
  },
  {
    id: "promote",
    label: "Someone asks you to approve a promote",
    detail: "Production promotes need a reviewer.",
  },
  {
    id: "usage",
    label: "Usage passes 80% of the plan",
    detail: "Sent to Owners and Billing admins.",
  },
  { id: "member", label: "A member joins or leaves", detail: "Workspace-wide." },
  { id: "weekly", label: "Weekly summary", detail: "Mondays, 09:00 in your time zone." },
];
const CHANNELS = [
  { id: "email", label: "Email" },
  { id: "app", label: "In app" },
];
const DEFAULT_ON = new Set([
  "deploy-failed:email",
  "deploy-failed:app",
  "promote:email",
  "promote:app",
  "usage:email",
  "weekly:email",
]);

function Notifications() {
  const [on, setOn] = useState(DEFAULT_ON);
  const [saved, setSaved] = useState(DEFAULT_ON);
  const dirty = on.size !== saved.size || [...on].some((key) => !saved.has(key));
  const flip = (key: string, value: boolean) =>
    setOn((all) => {
      const next = new Set(all);
      if (value) next.add(key);
      else next.delete(key);
      return next;
    });

  return (
    <SettingsSection
      description="Choose where each kind of event reaches you."
      title="Notifications"
    >
      <div className="overflow-hidden rounded-[var(--radius-lg)] border border-border">
        <Table bare>
          <TableHeader>
            <TableRow>
              <TableHead>Event</TableHead>
              {CHANNELS.map((channel) => (
                <TableHead alignment="center" className="w-20" key={channel.id}>
                  {channel.label}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {EVENTS.map((event) => (
              <TableRow key={event.id}>
                <TableCell>
                  <span className="flex flex-col gap-0.5">
                    <span className="text-foreground">{event.label}</span>
                    <span className="text-muted-foreground text-xs">{event.detail}</span>
                  </span>
                </TableCell>
                {CHANNELS.map((channel) => {
                  const key = `${event.id}:${channel.id}`;
                  return (
                    <TableCell alignment="center" key={channel.id}>
                      <span className="inline-flex justify-center">
                        <Checkbox
                          aria-label={`${channel.label}: ${event.label}`}
                          checked={on.has(key)}
                          onCheckedChange={(value) => flip(key, value)}
                        />
                      </span>
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <SettingsSectionFooter hint="Security alerts are always emailed.">
        <Button
          disabled={!dirty}
          onClick={() => {
            setSaved(on);
            toast.success("Notification settings saved");
          }}
          size="sm"
        >
          Save
        </Button>
      </SettingsSectionFooter>
    </SettingsSection>
  );
}

const METERS = [
  { id: "build", label: "Build minutes", used: 3904, limit: 6000, unit: "min" },
  { id: "bandwidth", label: "Bandwidth", used: 412, limit: 1000, unit: "GB" },
  { id: "invocations", label: "Function invocations", used: 8.2, limit: 10, unit: "M" },
];

const INVOICES = [
  { id: "INV-2026-0011", date: "1 Nov 2026", amount: "$212.40" },
  { id: "INV-2026-0010", date: "1 Oct 2026", amount: "$198.00" },
  { id: "INV-2026-0009", date: "1 Sep 2026", amount: "$174.60" },
  { id: "INV-2026-0008", date: "1 Aug 2026", amount: "$140.00" },
];

const number = new Intl.NumberFormat("en-US");

function Billing() {
  return (
    <>
      <SettingsSection
        badge={
          <Badge size="sm" variant="blue-subtle">
            Pro
          </Badge>
        }
        description="$20 per seat a month, 7 seats, plus usage over the included amounts. Renews on 1 December."
        title="Plan"
      >
        <ul className="grid gap-5 sm:grid-cols-3">
          {METERS.map((meter) => {
            const share = Math.round((meter.used / meter.limit) * 100);
            return (
              <li className="flex flex-col gap-2" key={meter.id}>
                <span className="text-muted-foreground text-sm">{meter.label}</span>
                <span className="font-medium text-foreground text-sm tabular-nums">
                  {number.format(meter.used)} / {number.format(meter.limit)} {meter.unit}
                </span>
                <Progress
                  aria-label={`${meter.label}: ${share}% used`}
                  size="sm"
                  value={share}
                  {...(share >= 80 ? { type: "warning" as const } : {})}
                />
              </li>
            );
          })}
        </ul>
        <SettingsSectionFooter hint="Projected for this month: $236.">
          <Button size="sm" variant="outline">
            Compare plans
          </Button>
        </SettingsSectionFooter>
      </SettingsSection>

      <SettingsSection description="Charged on the first of each month." title="Payment method">
        <div className="flex flex-wrap items-center gap-3 rounded-[var(--radius-lg)] border border-border p-4">
          <span className="flex h-8 w-12 items-center justify-center rounded-[var(--radius-sm)] border border-border bg-background">
            <LogoVisa aria-hidden="true" className="h-4 w-auto" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-foreground text-sm">Visa ending in 4242</span>
            <span className="text-muted-foreground text-xs">
              Expires 08/2028 · billing@acme.com
            </span>
          </span>
          <Button size="sm" variant="outline">
            Update
          </Button>
        </div>
      </SettingsSection>

      <SettingsSection description="Every charge to the workspace, as PDF." title="Invoices">
        <div className="overflow-hidden rounded-[var(--radius-lg)] border border-border">
          <Table bare>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead>
                <TableHead className="hidden sm:table-cell">Date</TableHead>
                <TableHead numeric>Amount</TableHead>
                <TableHead className="hidden sm:table-cell">Status</TableHead>
                <TableHead alignment="end">
                  <span className="sr-only">Download</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {INVOICES.map((invoice) => (
                <TableRow key={invoice.id}>
                  <TableCell>
                    <span className="flex flex-col">
                      <span className="font-mono text-foreground text-xs">{invoice.id}</span>
                      <span className="text-muted-foreground text-xs sm:hidden">
                        {invoice.date}
                      </span>
                    </span>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">{invoice.date}</TableCell>
                  <TableCell numeric>{invoice.amount}</TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <Badge size="sm" variant="green-subtle">
                      Paid
                    </Badge>
                  </TableCell>
                  <TableCell alignment="end">
                    <Button
                      aria-label={`Download ${invoice.id}`}
                      onClick={() =>
                        toast(`${invoice.id}.pdf`, {
                          description: "The download starts in a moment.",
                        })
                      }
                      shape="square"
                      size="sm"
                      variant="ghost"
                    >
                      <Download aria-hidden="true" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </SettingsSection>
    </>
  );
}
