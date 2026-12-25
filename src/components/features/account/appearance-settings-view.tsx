"use client";

import { Palette } from "lucide-react";
import { Card, CardHeader, PageHeader } from "@/components/ui";
import { SettingsFooter, ThemeSettingsForm } from "@/components/layout/theme-settings";

/** Full-page version of the header's theme settings panel (same settings, saved per user). */
export function AppearanceSettingsView() {
  return (
    <>
      <PageHeader title="Appearance" description="Change how your dashboard looks. Saved to your account." breadcrumbs={[{ label: "Settings" }, { label: "Appearance" }]} />
      <Card className="mx-auto max-w-2xl">
        <CardHeader icon={<Palette />} title="Theme settings" description="Applied instantly across the whole app." />
        <div className="px-5 py-5">
          <ThemeSettingsForm />
        </div>
        <SettingsFooter />
      </Card>
    </>
  );
}
