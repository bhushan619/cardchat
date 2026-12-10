import { useRef, useState } from "react";
import { Download, FileUp } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  CUSTOMER_LIST_TEMPLATE,
  MAX_CUSTOMER_LIST_BYTES,
  mergeCustomerAliases,
  parseCustomerListCsv,
} from "@/lib/customerListUpload";

type Props = {
  aliases: string[];
  onChange: (aliases: string[]) => void;
};

export default function CustomerListUpload({ aliases, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");

  const downloadTemplate = () => {
    const blob = new Blob(["\uFEFF", CUSTOMER_LIST_TEMPLATE], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "cardchat-customers-template.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  };

  const importFile = (file?: File | null) => {
    if (!file) return;
    if (!/\.csv$/i.test(file.name) || file.size > MAX_CUSTOMER_LIST_BYTES) {
      toast.error("Choose a CSV file no larger than 1 MB");
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => toast.error("The customer list could not be read");
    reader.onload = () => {
      try {
        const result = parseCustomerListCsv(String(reader.result ?? ""));
        const merged = mergeCustomerAliases(aliases, result.aliases);
        onChange(merged);
        setFileName(file.name);
        toast.success(`Imported ${result.aliases.length} customer${result.aliases.length === 1 ? "" : "s"}; ${merged.length} selected`);
        if (result.invalidRows.length) {
          toast.warning(`Skipped ${result.invalidRows.length} invalid row${result.invalidRows.length === 1 ? "" : "s"}: ${result.invalidRows.slice(0, 8).join(", ")}${result.invalidRows.length > 8 ? "…" : ""}`);
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "The customer list is invalid");
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-2 rounded-lg border bg-muted/20 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" variant="outline" onClick={() => inputRef.current?.click()}>
          <FileUp className="mr-1.5 h-4 w-4" /> Upload customer list
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={downloadTemplate}>
          <Download className="mr-1.5 h-4 w-4" /> Download template
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          aria-label="Upload customer list CSV"
          onChange={(event) => {
            importFile(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        CSV with an <span className="font-mono">alias</span> header · one six-character alias per row · max 5,000 rows and 1 MB
      </p>
      <p className="text-xs" aria-live="polite">
        <span className="font-medium">{aliases.length} customer{aliases.length === 1 ? "" : "s"} selected</span>
        {fileName && <span className="text-muted-foreground"> · Last upload: {fileName}</span>}
      </p>
    </div>
  );
}
