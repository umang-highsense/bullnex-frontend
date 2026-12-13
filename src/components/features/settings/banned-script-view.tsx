"use client";

import { useState } from "react";
import { Ban, FileSpreadsheet, Plus, Trash2, Upload } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  ConfirmDialog,
  DataTable,
  Field,
  FormGrid,
  Input,
  PageHeader,
  Select,
  StatCard,
  TabPanel,
  Tabs,
  Tooltip,
  type Column,
  useInitialLoad,
  useSimulatedAction,
} from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { BLOCK_SOURCES, MARKET_OPTIONS, blockedScripts, type BlockedScript } from "@/lib/mock/settings";
import type { Segment } from "@/lib/mock/common";
import { nowStamp } from "./form-fields";
import { UploadDropzone } from "./upload-dropzone";

const today = () => nowStamp().split(",")[0];

/** Parses "SCRIPT,BLOCKED BY[,SEGMENT]" lines; a header line is skipped. */
function parseList(text: string): Omit<BlockedScript, "id">[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.split(/[,;\t]/).map((c) => c.trim().replace(/^"|"$/g, "")))
    .filter((c) => c[0] && !/^script/i.test(c[0]))
    .map((c) => ({
      script: c[0].toUpperCase(),
      blockedBy: (c[1] || "BLOCKED BY NSE").toUpperCase(),
      segment: (MARKET_OPTIONS as readonly string[]).includes((c[2] ?? "").toUpperCase()) ? ((c[2] ?? "").toUpperCase() as Segment) : "NSE",
      addedOn: today(),
    }));
}

export function BannedScriptView() {
  const toast = useToast();
  const [rows, setRows] = useState(blockedScripts);
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<"merge" | "replace">("merge");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState("all");
  const [script, setScript] = useState("");
  const [source, setSource] = useState(BLOCK_SOURCES[0]);
  const [segment, setSegment] = useState<string>("NSE");
  const [toDelete, setToDelete] = useState<BlockedScript | null>(null);

  // Simulated loading, scoped per card: Upload button + list table while
  // uploading, Add button while adding, table skeleton on first load and dimmed
  // while the list changes.
  const initialLoad = useInitialLoad(600);
  const uploading = useSimulatedAction(800);
  const adding = useSimulatedAction(450);
  const removing = useSimulatedAction(450);
  const tableBusy = uploading.pending || adding.pending || removing.pending;

  const upload = async () => {
    if (!file || busy || uploading.pending) return;
    setBusy(true);
    try {
      const parsed = parseList(await file.text());
      if (!parsed.length) {
        toast({ title: "No scripts found", description: "Use one script per line: SCRIPT,BLOCKED BY,SEGMENT", tone: "error" });
        return;
      }
      const stamped = parsed.map((p, i) => ({ ...p, id: `u${Date.now()}-${i}` }));
      const how = mode;
      uploading.run(() => {
        setRows((list) =>
          how === "replace" ? stamped : [...stamped, ...list.filter((r) => !stamped.some((p) => p.script === r.script))],
        );
        toast({ title: "List uploaded", description: `${parsed.length} scripts ${how === "replace" ? "replaced the list" : "merged"}` });
        setFile(null);
      });
    } catch {
      toast({ title: "Could not read the file", tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  const addOne = () => {
    const name = script.trim().toUpperCase();
    if (!name) {
      toast({ title: "Enter a script name", tone: "error" });
      return;
    }
    if (rows.some((r) => r.script === name)) {
      toast({ title: "Already in the list", description: name, tone: "error" });
      return;
    }
    if (adding.pending) return;
    const by = source;
    const seg = segment as Segment;
    adding.run(() => {
      setRows((list) => (list.some((r) => r.script === name) ? list : [{ id: `m${Date.now()}`, script: name, blockedBy: by, segment: seg, addedOn: today() }, ...list]));
      setScript("");
      toast({ title: "Script blocked", description: `${name} · ${by}` });
    });
  };

  const tabs = [
    { value: "all", label: "All", count: rows.length },
    { value: "banned", label: "Banned", count: rows.filter((r) => r.blockedBy.startsWith("BANNED")).length },
    { value: "blocked", label: "Blocked", count: rows.filter((r) => r.blockedBy.startsWith("BLOCKED")).length },
  ];
  const visible = rows.filter((r) => tab === "all" || r.blockedBy.toLowerCase().startsWith(tab));

  const columns: Column<BlockedScript>[] = [
    { key: "script", header: "Script", sortable: true, cell: (r) => <span className="font-medium text-fg">{r.script}</span> },
    { key: "segment", header: "Segment", sortable: true, cell: (r) => <Badge tone="primary">{r.segment}</Badge> },
    {
      key: "blockedBy",
      header: "Blocked By",
      sortable: true,
      cell: (r) => <Badge tone={r.blockedBy.startsWith("BANNED") ? "danger" : "warning"} dot>{r.blockedBy}</Badge>,
    },
    { key: "addedOn", header: "Added On", className: "text-muted whitespace-nowrap" },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (r) => (
        <Tooltip content="Unblock script">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Unblock ${r.script}`}
            className="hover:bg-danger-soft hover:text-danger"
            onClick={() => setToDelete(r)}
          >
            <Trash2 />
          </Button>
        </Tooltip>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Banned and Blocked Script"
        description="Scripts that clients cannot open new positions in. Upload the exchange ban list or add scripts by hand."
        breadcrumbs={[{ label: "Settings" }, { label: "Banned and Blocked Script" }]}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total scripts" value={rows.length} icon={<Ban />} loading={initialLoad || tableBusy} />
        <StatCard label="Banned (F&O ban)" value={tabs[1].count} icon={<Ban />} tone="danger" loading={initialLoad || tableBusy} />
        <StatCard label="Blocked" value={tabs[2].count} icon={<Ban />} tone="warning" loading={initialLoad || tableBusy} />
      </div>

      <div className="mt-6 grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-4">
          <Card>
            <CardHeader title="Upload list" description="CSV or TXT, one script per line" icon={<FileSpreadsheet />} />
            <CardBody className="space-y-4">
              <UploadDropzone accept=".csv,.txt" file={file} onFile={setFile} hint="Format: SCRIPT,BLOCKED BY,SEGMENT" />
              <Field label="When uploading">
                <Select
                  options={[
                    { value: "merge", label: "Merge with the current list" },
                    { value: "replace", label: "Replace the current list" },
                  ]}
                  value={mode}
                  onChange={(v) => setMode(v as "merge" | "replace")}
                />
              </Field>
            </CardBody>
            <CardFooter>
              <Button onClick={upload} disabled={!file} loading={busy || uploading.pending}>
                {!(busy || uploading.pending) && <Upload />}
                Upload
              </Button>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader title="Block a script" icon={<Plus />} />
            <CardBody>
              <div>
                <FormGrid cols={1}>
                  <Field label="Script" htmlFor="bs-script" required>
                    <Input
                      id="bs-script"
                      data-autofocus
                      placeholder="e.g. IDEA"
                      value={script}
                      onChange={(e) => setScript(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && addOne()}
                    />
                  </Field>
                  <Field label="Segment">
                    <Select options={MARKET_OPTIONS} value={segment} onChange={setSegment} />
                  </Field>
                  <Field label="Blocked By">
                    <Select options={BLOCK_SOURCES} value={source} onChange={setSource} />
                  </Field>
                </FormGrid>
              </div>
            </CardBody>
            <CardFooter>
              <Button onClick={addOne} loading={adding.pending}>
                {!adding.pending && <Plus />}
                Add to list
              </Button>
            </CardFooter>
          </Card>
        </div>

        <div className="min-w-0 space-y-4 xl:col-span-8">
          <Tabs variant="pill" items={tabs} value={tab} onChange={setTab} />
          <TabPanel value={tab}>
          <DataTable
            title="Script list"
            description={`${visible.length} scripts`}
            columns={columns}
            data={visible}
            rowKey={(r) => r.id}
            emptyTitle="No scripts here"
            emptyDescription="Upload a list or block a script."
            loading={initialLoad ? "skeleton" : tableBusy}
          />
          </TabPanel>
        </div>
      </div>

      {toDelete && (
        <ConfirmDialog
          open
          onClose={() => setToDelete(null)}
          title="Unblock script?"
          confirmLabel="Unblock"
          description={
            <>
              <span className="font-medium text-fg">{toDelete.script}</span> will be removed from the list and clients can trade it again.
            </>
          }
          onConfirm={() => {
            const target = toDelete;
            removing.run(() => {
              setRows((list) => list.filter((r) => r.id !== target.id));
              toast({ title: "Script unblocked", description: target.script });
            });
          }}
        />
      )}
    </>
  );
}
