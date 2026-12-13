"use client";

import { Bell, Megaphone } from "lucide-react";
import { Badge, formatDate } from "@/components/ui";
import { ACCOUNT_ROLES, notificationRecords, type FieldValue, type FormValues } from "@/lib/mock/settings";
import type { FieldDef } from "./form-fields";
import { SettingsCrudView } from "./settings-crud-view";
import { orderCheck } from "./settings-screens";

const s = (v: FieldValue | undefined) => (Array.isArray(v) ? v.join(", ") : (v ?? ""));

const fields: FieldDef[] = [
  { name: "type", label: "Type", type: "segmented", options: ["Notification", "Marquee"] },
  { name: "mode", label: "Mode", type: "segmented", options: ["Normal", "Pro"] },
  { name: "accountTypes", label: "Account Types", type: "multiselect", options: ACCOUNT_ROLES, required: true, placeholder: "Select account types" },
  { name: "title", label: "Title", type: "text", placeholder: "Enter title", required: true },
  { name: "startDate", label: "Start Date", type: "date", required: true },
  { name: "endDate", label: "End Date", type: "date", required: true },
  { name: "message", label: "Message", type: "textarea", placeholder: "Enter message", required: true, full: true },
];

function Preview({ values }: { values: FormValues }) {
  const title = s(values.title) || "Your title";
  const message = s(values.message) || "Your message will scroll here as you type.";
  const audience = Array.isArray(values.accountTypes) ? values.accountTypes : [];
  const range =
    values.startDate || values.endDate ? `${formatDate(s(values.startDate)) || "…"} – ${formatDate(s(values.endDate)) || "…"}` : "No dates yet";

  return (
    <div className="rounded-xl border border-dashed border-line-strong bg-subtle/50 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Live preview</p>
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone={values.mode === "Pro" ? "warning" : "info"}>{s(values.mode) || "Normal"}</Badge>
          {audience.length ? audience.map((a) => <Badge key={a}>{a}</Badge>) : <Badge>No audience</Badge>}
        </div>
      </div>

      {values.type === "Marquee" ? (
        <div key="marquee" className="animate-fade-in overflow-hidden rounded-lg border border-line bg-surface">
          <div className="flex items-center">
            <span className="flex shrink-0 items-center gap-1.5 self-stretch bg-primary px-3 py-2 text-xs font-semibold text-primary-fg">
              <Megaphone className="size-3.5" />
              {title}
            </span>
            <div className="min-w-0 flex-1 overflow-hidden py-2">
              <span className="animate-marquee inline-block min-w-full whitespace-nowrap pl-4 text-sm text-fg">
                {message}
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div key="notification" className="animate-rise-in flex max-w-md items-start gap-3 rounded-xl border border-line bg-surface p-4 shadow-card">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
            <Bell className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-fg">{title}</p>
            <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-muted">{message}</p>
            <p className="mt-2 text-xs text-faint">{range}</p>
          </div>
        </div>
      )}
    </div>
  );
}

export function NotificationMarqueeView() {
  return (
    <SettingsCrudView
      section="Settings"
      title="Add Notification Marquee"
      description="Announcements shown to users as a notification or as the scrolling marquee in the header."
      formTitle="New announcement"
      formDescription="Pick who sees it and for how long. The preview updates as you type."
      formIcon={<Megaphone />}
      fields={fields}
      formCols={4}
      submitLabel="Save"
      entity="announcement"
      initialRows={notificationRecords}
      rowLabel={(r) => s(r.values.title)}
      tableTitle="Announcements"
      tableFields={["type", "title", "message", "accountTypes", "mode"]}
      renderPreview={(values) => <Preview values={values} />}
      cells={{
        type: (r) => (
          <Badge tone={r.values.type === "Marquee" ? "primary" : "info"} dot>
            {s(r.values.type)}
          </Badge>
        ),
        title: (r) => <span className="font-medium text-fg">{s(r.values.title)}</span>,
        message: (r) => <p className="line-clamp-2 max-w-sm whitespace-pre-wrap text-muted">{s(r.values.message)}</p>,
        accountTypes: (r) => (
          <div className="flex max-w-56 flex-wrap gap-1">
            {(Array.isArray(r.values.accountTypes) ? r.values.accountTypes : []).map((a) => (
              <Badge key={a}>{a}</Badge>
            ))}
          </div>
        ),
        mode: (r) => <Badge tone={r.values.mode === "Pro" ? "warning" : "neutral"}>{s(r.values.mode)}</Badge>,
      }}
      extraColumns={[
        {
          key: "range",
          header: "Start To End Date",
          className: "whitespace-nowrap",
          accessor: (r) => s(r.values.startDate),
          sortable: true,
          cell: (r) => `${formatDate(s(r.values.startDate))} – ${formatDate(s(r.values.endDate))}`,
        },
      ]}
      validate={(v) => orderCheck(v, "startDate", "endDate", "End date must be on or after the start date")}
    />
  );
}
