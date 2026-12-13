"use client";

import { useState } from "react";
import { CalendarRange, FileCheck2, FileDown, Upload } from "lucide-react";
import { Badge, Button, Modal, StatusBadge, formatDate } from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { MARKET_OPTIONS, valanRecords, type SettingsRecord } from "@/lib/mock/settings";
import { nowStamp, type FieldDef } from "./form-fields";
import { SettingsCrudView } from "./settings-crud-view";
import { orderCheck } from "./settings-screens";
import { UploadDropzone } from "./upload-dropzone";

const valanFields: FieldDef[] = [
  { name: "market", label: "Market", type: "select", options: MARKET_OPTIONS, required: true },
  { name: "name", label: "Valan Name", type: "text", placeholder: "e.g. NSE 15-19 Dec", required: true },
  { name: "status", label: "Valan Status", type: "radio", options: ["Open", "Close"] },
  { name: "startDate", label: "Start Date", type: "date", required: true },
  { name: "endDate", label: "End Date", type: "date", required: true },
];

const s = (v: SettingsRecord["values"][string] | undefined) => (Array.isArray(v) ? v.join(",") : (v ?? ""));

function downloadBill(r: SettingsRecord) {
  const lines = [
    "BULLNEX · VALAN BILL",
    `Market: ${s(r.values.market)}`,
    `Valan Name: ${s(r.values.name)}`,
    `Start: ${formatDate(s(r.values.startDate))}`,
    `End: ${formatDate(s(r.values.endDate))}`,
    `IP: ${r.ipAddress}`,
    `Added By: ${r.addedBy}`,
    `Generated: ${s(r.values.generatedAt) || nowStamp()}`,
  ];
  const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/plain" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `Bill_${s(r.values.market)}_${s(r.values.name).replace(/\s+/g, "_")}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

export function AddValanView() {
  const toast = useToast();
  const [uploadFor, setUploadFor] = useState<SettingsRecord | null>(null);
  const [file, setFile] = useState<File | null>(null);

  const closeUpload = () => {
    setUploadFor(null);
    setFile(null);
  };

  return (
    <SettingsCrudView
      section="Settings"
      title="Add Valan"
      description="Weekly settlement periods. Generate the bill once a valan is closed, and upload its closing rates."
      formTitle="New valan"
      formDescription="Start and end dates set the settlement window."
      formIcon={<CalendarRange />}
      fields={valanFields}
      formCols={3}
      submitLabel="Add Valan"
      entity="valan"
      initialRows={valanRecords}
      rowLabel={(r) => s(r.values.name)}
      tableTitle="Valans"
      tableFields={["market", "name", "startDate", "endDate", "status"]}
      cells={{
        market: (r) => <Badge tone="primary">{s(r.values.market)}</Badge>,
        name: (r) => <span className="font-medium text-fg">{s(r.values.name)}</span>,
        status: (r) => <StatusBadge status={s(r.values.status) === "Close" ? "Closed" : "Open"} />,
      }}
      extraColumns={[
        {
          key: "bill",
          header: "Bill",
          accessor: (r) => (r.values.generated === "Yes" ? "Generated" : "Pending"),
          cell: (r) =>
            r.values.generated === "Yes" ? <Badge tone="success" dot>Generated</Badge> : <Badge tone="warning" dot>Pending</Badge>,
        },
      ]}
      validate={(v) => orderCheck(v, "startDate", "endDate", "End date must be on or after the start date")}
      extraActions={(r, api) => [
        r.values.generated === "Yes"
          ? {
              label: "Download bill",
              icon: <FileDown />,
              onClick: () => {
                downloadBill(r);
                api.toast({ title: "Bill downloaded", description: s(r.values.name) });
              },
            }
          : {
              label: "Generate bill",
              icon: <FileCheck2 />,
              onClick: () => {
                api.update(r.id, (row) => ({ values: { ...row.values, generated: "Yes", status: "Close", generatedAt: nowStamp() } }));
                api.toast({ title: "Bill generated", description: `${s(r.values.name)} is now closed` });
              },
            },
        { label: "Upload rate", icon: <Upload />, onClick: () => setUploadFor(r) },
      ]}
    >
      <Modal
        open={!!uploadFor}
        onClose={closeUpload}
        title="Upload closing rates"
        description={uploadFor ? `${s(uploadFor.values.name)} · ${s(uploadFor.values.market)}` : undefined}
        footer={
          <>
            <Button variant="outline" onClick={closeUpload}>
              Cancel
            </Button>
            <Button
              disabled={!file}
              onClick={() => {
                toast({ title: "Rates uploaded", description: `${file?.name} for ${s(uploadFor?.values.name)}` });
                closeUpload();
              }}
            >
              <Upload />
              Upload
            </Button>
          </>
        }
      >
        <UploadDropzone accept=".csv,.txt,.pdf" file={file} onFile={setFile} hint="CSV, TXT or PDF with script-wise closing rates" />
      </Modal>
    </SettingsCrudView>
  );
}
