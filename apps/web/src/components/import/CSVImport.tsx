import { useState, useCallback } from "react";
import { Upload, X, FileSpreadsheet, ArrowRight, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

interface CSVImportProps {
  tableId: string;
  onClose: () => void;
  onSuccess: () => void;
}

interface PreviewData {
  headers: string[];
  preview: Record<string, string>[];
  existingColumns: { id: string; name: string; type: string }[];
  totalRows: number;
}

export function CSVImport({ tableId, onClose, onSuccess }: CSVImportProps) {
  const [file, setFile] = useState<File | null>(null);
  const [previewData, setPreviewData] = useState<PreviewData | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const handleFileDrop = useCallback(
    async (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragOver(false);

      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile && droppedFile.name.endsWith(".csv")) {
        await handleFileSelect(droppedFile);
      } else {
        setError("Please drop a CSV file");
      }
    },
    []
  );

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch(`/api/tables/${tableId}/import/preview`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Failed to preview file");
      }

      const data: PreviewData = await response.json();
      setPreviewData(data);

      // Auto-map columns with matching names
      const autoMapping: Record<string, string> = {};
      data.headers.forEach((header) => {
        const match = data.existingColumns.find(
          (col) => col.name.toLowerCase() === header.toLowerCase()
        );
        if (match) {
          autoMapping[header] = match.name;
        }
      });
      setMapping(autoMapping);
    } catch (err) {
      setError("Failed to parse CSV file");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async () => {
    if (!file) return;

    setImporting(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("mapping", JSON.stringify(mapping));

      const response = await fetch(`/api/tables/${tableId}/import`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Import failed");
      }

      const result = await response.json();
      onSuccess();
      onClose();
    } catch (err) {
      setError("Failed to import CSV");
      console.error(err);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Import CSV</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded"
          >
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-md text-sm">
              {error}
            </div>
          )}

          {!previewData ? (
            // File drop zone
            <div
              className={cn(
                "border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors",
                isDragOver
                  ? "border-indigo-500 bg-indigo-50"
                  : "border-gray-300 hover:border-gray-400"
              )}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={handleFileDrop}
              onClick={() => {
                const input = document.createElement("input");
                input.type = "file";
                input.accept = ".csv";
                input.onchange = (e) => {
                  const file = (e.target as HTMLInputElement).files?.[0];
                  if (file) handleFileSelect(file);
                };
                input.click();
              }}
            >
              {loading ? (
                <div className="flex flex-col items-center">
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600 mb-4"></div>
                  <p className="text-gray-600">Parsing file...</p>
                </div>
              ) : (
                <>
                  <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 mb-2">
                    Drop your CSV file here, or click to browse
                  </p>
                  <p className="text-sm text-gray-400">
                    Supports .csv files
                  </p>
                </>
              )}
            </div>
          ) : (
            // Column mapping
            <div className="space-y-6">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <FileSpreadsheet className="h-5 w-5" />
                <span className="font-medium">{file?.name}</span>
                <span className="text-gray-400">
                  ({previewData.totalRows} rows)
                </span>
                <button
                  className="ml-auto text-indigo-600 hover:text-indigo-700"
                  onClick={() => {
                    setFile(null);
                    setPreviewData(null);
                    setMapping({});
                  }}
                >
                  Change file
                </button>
              </div>

              {/* Column mapping */}
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-3">
                  Map CSV columns to table columns
                </h3>
                <div className="space-y-2">
                  {previewData.headers.map((header) => (
                    <div
                      key={header}
                      className="flex items-center gap-3 p-3 bg-gray-50 rounded-md"
                    >
                      <div className="w-1/3 text-sm font-medium text-gray-700 truncate">
                        {header}
                      </div>
                      <ArrowRight className="h-4 w-4 text-gray-400 flex-shrink-0" />
                      <select
                        className="flex-1 px-3 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        value={mapping[header] || ""}
                        onChange={(e) =>
                          setMapping((prev) => ({
                            ...prev,
                            [header]: e.target.value,
                          }))
                        }
                      >
                        <option value="">Don't import</option>
                        {previewData.existingColumns.map((col) => (
                          <option key={col.id} value={col.name}>
                            {col.name}
                          </option>
                        ))}
                      </select>
                      {mapping[header] && (
                        <Check className="h-4 w-4 text-emerald-500 flex-shrink-0" />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Preview */}
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-3">
                  Preview (first 5 rows)
                </h3>
                <div className="border border-gray-200 rounded-md overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50">
                        {previewData.headers.map((header) => (
                          <th
                            key={header}
                            className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b border-gray-200"
                          >
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {previewData.preview.map((row, i) => (
                        <tr key={i} className="hover:bg-gray-50">
                          {previewData.headers.map((header) => (
                            <td
                              key={header}
                              className="px-3 py-2 text-gray-700 border-b border-gray-100 truncate max-w-xs"
                            >
                              {row[header] || "-"}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {previewData && (
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200 bg-gray-50">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={handleImport}
              disabled={
                importing || Object.values(mapping).filter(Boolean).length === 0
              }
            >
              {importing ? "Importing..." : `Import ${previewData.totalRows} rows`}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
