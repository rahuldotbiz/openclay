import { useState, useCallback } from "react";
import { Upload, X, FileSpreadsheet, ArrowRight, Check } from "lucide-react";
import * as XLSX from "xlsx";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface FileImportProps {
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

type FileType = "csv" | "xlsx";

export function FileImport({ tableId, onClose, onSuccess }: FileImportProps) {
  const [file, setFile] = useState<File | null>(null);
  const [fileType, setFileType] = useState<FileType>("csv");
  const [previewData, setPreviewData] = useState<PreviewData | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [sheets, setSheets] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState<string>("");
  const [workbook, setWorkbook] = useState<XLSX.WorkBook | null>(null);

  const isValidFile = (fileName: string): FileType | null => {
    const lower = fileName.toLowerCase();
    if (lower.endsWith(".csv")) return "csv";
    if (lower.endsWith(".xlsx") || lower.endsWith(".xls")) return "xlsx";
    return null;
  };

  const handleFileDrop = useCallback(
    async (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragOver(false);

      const droppedFile = e.dataTransfer.files[0];
      const type = isValidFile(droppedFile?.name || "");
      if (droppedFile && type) {
        setFileType(type);
        await handleFileSelect(droppedFile, type);
      } else {
        setError("Please drop a CSV or Excel file");
      }
    },
    []
  );

  const parseXLSXFile = async (file: File): Promise<{ wb: XLSX.WorkBook; sheetNames: string[] }> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target?.result as ArrayBuffer);
          const wb = XLSX.read(data, { type: "array" });
          resolve({ wb, sheetNames: wb.SheetNames });
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    });
  };

  const getSheetData = (wb: XLSX.WorkBook, sheetName: string): { headers: string[]; data: Record<string, string>[] } => {
    const sheet = wb.Sheets[sheetName];
    const json = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1 }) as unknown[][];

    if (json.length === 0) return { headers: [], data: [] };

    const headers = (json[0] as unknown[]).map((h, i) => (h as string)?.toString() || `Column ${i + 1}`);
    const data = json.slice(1).map((row) => {
      const obj: Record<string, string> = {};
      const rowArray = row as unknown[];
      headers.forEach((header, i) => {
        obj[header] = (rowArray[i] as string)?.toString() || "";
      });
      return obj;
    });

    return { headers, data };
  };

  const handleFileSelect = async (selectedFile: File, type: FileType) => {
    setFile(selectedFile);
    setLoading(true);
    setError(null);

    try {
      if (type === "xlsx") {
        // Parse Excel file on frontend
        const { wb, sheetNames } = await parseXLSXFile(selectedFile);
        setWorkbook(wb);
        setSheets(sheetNames);

        if (sheetNames.length === 1) {
          // Only one sheet, auto-select and preview
          setSelectedSheet(sheetNames[0]);
          await loadSheetPreview(wb, sheetNames[0]);
        } else {
          // Multiple sheets, let user select
          setSelectedSheet(sheetNames[0]);
          setLoading(false);
        }
      } else {
        // Use server-side CSV parsing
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
        autoMapColumns(data);
      }
    } catch (err) {
      setError(`Failed to parse ${type.toUpperCase()} file`);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadSheetPreview = async (wb: XLSX.WorkBook, sheetName: string) => {
    setLoading(true);
    try {
      const { headers, data } = getSheetData(wb, sheetName);

      // Fetch existing columns from API
      const response = await fetch(`/api/tables/${tableId}`, {
        credentials: "include",
      });
      const tableData = await response.json();

      const previewData: PreviewData = {
        headers,
        preview: data.slice(0, 5),
        existingColumns: tableData.columns || [],
        totalRows: data.length,
      };

      setPreviewData(previewData);
      autoMapColumns(previewData);
    } catch (err) {
      setError("Failed to load sheet preview");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const autoMapColumns = (data: PreviewData) => {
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
  };

  const handleSheetSelect = async (sheetName: string) => {
    setSelectedSheet(sheetName);
    if (workbook) {
      await loadSheetPreview(workbook, sheetName);
    }
  };

  const handleImport = async () => {
    if (!file) return;

    setImporting(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("mapping", JSON.stringify(mapping));

      if (fileType === "xlsx" && workbook && selectedSheet) {
        // Convert sheet to CSV and send
        const { headers, data } = getSheetData(workbook, selectedSheet);
        const csvContent = [
          headers.join(","),
          ...data.map((row) => headers.map((h) => `"${(row[h] || "").replace(/"/g, '""')}"`).join(","))
        ].join("\n");

        const csvBlob = new Blob([csvContent], { type: "text/csv" });
        formData.append("file", csvBlob, file.name.replace(/\.(xlsx|xls)$/i, ".csv"));
      } else {
        formData.append("file", file);
      }

      const response = await fetch(`/api/tables/${tableId}/import`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Import failed");
      }

      const result = await response.json();
      toast.success(`Imported ${result.rowsImported || previewData?.totalRows} rows`);
      onSuccess();
      onClose();
    } catch (err) {
      setError("Failed to import file");
      toast.error("Import failed");
      console.error(err);
    } finally {
      setImporting(false);
    }
  };

  const resetFile = () => {
    setFile(null);
    setPreviewData(null);
    setMapping({});
    setSheets([]);
    setSelectedSheet("");
    setWorkbook(null);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Import Data</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
          >
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {error && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-md text-sm">
              {error}
            </div>
          )}

          {!file ? (
            // File drop zone
            <div
              className={cn(
                "border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors",
                isDragOver
                  ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20"
                  : "border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500"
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
                input.accept = ".csv,.xlsx,.xls";
                input.onchange = (e) => {
                  const file = (e.target as HTMLInputElement).files?.[0];
                  if (file) {
                    const type = isValidFile(file.name);
                    if (type) {
                      setFileType(type);
                      handleFileSelect(file, type);
                    }
                  }
                };
                input.click();
              }}
            >
              {loading ? (
                <div className="flex flex-col items-center">
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600 mb-4"></div>
                  <p className="text-gray-600 dark:text-gray-400">Parsing file...</p>
                </div>
              ) : (
                <>
                  <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 dark:text-gray-300 mb-2">
                    Drop your file here, or click to browse
                  </p>
                  <p className="text-sm text-gray-400 dark:text-gray-500">
                    Supports CSV and Excel (.xlsx, .xls) files
                  </p>
                </>
              )}
            </div>
          ) : sheets.length > 1 && !previewData ? (
            // Sheet selection
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                <FileSpreadsheet className="h-5 w-5" />
                <span className="font-medium text-gray-900 dark:text-white">{file.name}</span>
                <button
                  className="ml-auto text-indigo-600 hover:text-indigo-700"
                  onClick={resetFile}
                >
                  Change file
                </button>
              </div>

              <div>
                <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  Select a sheet to import
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {sheets.map((sheet) => (
                    <button
                      key={sheet}
                      className={cn(
                        "p-3 rounded-lg border text-left transition-colors",
                        selectedSheet === sheet
                          ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300"
                          : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                      )}
                      onClick={() => setSelectedSheet(sheet)}
                    >
                      <FileSpreadsheet className="h-4 w-4 mb-1" />
                      <span className="text-sm font-medium">{sheet}</span>
                    </button>
                  ))}
                </div>
                <div className="mt-4 flex justify-end">
                  <Button onClick={() => handleSheetSelect(selectedSheet)} disabled={loading}>
                    {loading ? "Loading..." : "Continue"}
                  </Button>
                </div>
              </div>
            </div>
          ) : previewData ? (
            // Column mapping
            <div className="space-y-6">
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                <FileSpreadsheet className="h-5 w-5" />
                <span className="font-medium text-gray-900 dark:text-white">{file.name}</span>
                {sheets.length > 1 && (
                  <span className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-xs">
                    {selectedSheet}
                  </span>
                )}
                <span className="text-gray-400">
                  ({previewData.totalRows} rows)
                </span>
                <button
                  className="ml-auto text-indigo-600 hover:text-indigo-700"
                  onClick={resetFile}
                >
                  Change file
                </button>
              </div>

              {/* Column mapping */}
              <div>
                <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  Map file columns to table columns
                </h3>
                <div className="space-y-2">
                  {previewData.headers.map((header) => (
                    <div
                      key={header}
                      className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-md"
                    >
                      <div className="w-1/3 text-sm font-medium text-gray-700 dark:text-gray-300 truncate">
                        {header}
                      </div>
                      <ArrowRight className="h-4 w-4 text-gray-400 flex-shrink-0" />
                      <select
                        className="flex-1 px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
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
                <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  Preview (first 5 rows)
                </h3>
                <div className="border border-gray-200 dark:border-gray-700 rounded-md overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50 dark:bg-gray-700">
                        {previewData.headers.map((header) => (
                          <th
                            key={header}
                            className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider border-b border-gray-200 dark:border-gray-600"
                          >
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {previewData.preview.map((row, i) => (
                        <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                          {previewData.headers.map((header) => (
                            <td
                              key={header}
                              className="px-3 py-2 text-gray-700 dark:text-gray-300 border-b border-gray-100 dark:border-gray-700 truncate max-w-xs"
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
          ) : null}
        </div>

        {/* Footer */}
        {previewData && (
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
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
