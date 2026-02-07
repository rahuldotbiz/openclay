import { useState, useEffect } from "react";
import { X, Play, Sparkles, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { useTableStore } from "@/stores/tableStore";
import { useEnrichmentStore } from "@/stores/enrichmentStore";
import { useSelectionStore } from "@/stores/selectionStore";
import type { Column } from "@clayflow/shared";

interface EnrichmentSidebarProps {
  column: Column;
  onClose: () => void;
}

interface Provider {
  id: string;
  name: string;
  description: string;
}

interface EnrichmentConfig {
  provider: string;
  providerConfig: Record<string, unknown>;
  inputMapping: Record<string, string>;
}

export function EnrichmentSidebar({ column, onClose }: EnrichmentSidebarProps) {
  const { activeTableId, columns, rows } = useTableStore();
  const { configureEnrichment, runEnrichment } = useEnrichmentStore();
  const { selectedRowIds } = useSelectionStore();

  const [providers, setProviders] = useState<Provider[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<string>("");
  const [prompt, setPrompt] = useState("");
  const [categories, setCategories] = useState<string[]>([]);
  const [sourceColumnId, setSourceColumnId] = useState("");
  const [loading, setLoading] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Fetch providers
  useEffect(() => {
    async function fetchProviders() {
      try {
        const data = await api.get("enrichment/providers").json<Provider[]>();
        setProviders(data);
      } catch (err) {
        console.error("Failed to fetch providers:", err);
      }
    }
    fetchProviders();
  }, []);

  // Fetch existing config
  useEffect(() => {
    async function fetchConfig() {
      try {
        const config = await api
          .get(`enrichment/config/${column.id}`)
          .json<EnrichmentConfig | null>();
        if (config) {
          setSelectedProvider(config.provider);
          if (config.providerConfig.prompt) {
            setPrompt(config.providerConfig.prompt as string);
          }
          if (config.providerConfig.categories) {
            setCategories(config.providerConfig.categories as string[]);
          }
          if (config.providerConfig.sourceColumnId) {
            setSourceColumnId(config.providerConfig.sourceColumnId as string);
          }
        } else {
          // Set default provider based on column type
          const defaultProviders: Record<string, string> = {
            ai_research: "claude_research",
            ai_write: "claude_writer",
            ai_categorize: "claude_categorizer",
            web_scrape: "web_scraper",
            api_enrichment: "custom_http",
          };
          setSelectedProvider(defaultProviders[column.type] || "claude_research");
        }
      } catch (err) {
        console.error("Failed to fetch config:", err);
      }
    }
    fetchConfig();
  }, [column.id, column.type]);

  const handleSave = async () => {
    if (!activeTableId) return;

    setLoading(true);
    setError(null);

    try {
      const providerConfig: Record<string, unknown> = { prompt };
      if (selectedProvider === "claude_categorizer") {
        providerConfig.categories = categories;
      }
      if (selectedProvider === "web_scraper") {
        providerConfig.sourceColumnId = sourceColumnId;
      }

      await configureEnrichment(
        activeTableId,
        column.id,
        selectedProvider,
        providerConfig,
        {}
      );
    } catch (err) {
      setError("Failed to save configuration");
    } finally {
      setLoading(false);
    }
  };

  const handleRunAll = async () => {
    if (!activeTableId) return;

    setLoading(true);
    setError(null);

    try {
      await handleSave();
      await runEnrichment(activeTableId, column.id);
    } catch (err) {
      setError("Failed to run enrichment");
    } finally {
      setLoading(false);
    }
  };

  const handleRunSelected = async () => {
    if (!activeTableId || selectedRowIds.size === 0) return;

    setLoading(true);
    setError(null);

    try {
      await handleSave();
      await runEnrichment(activeTableId, column.id, Array.from(selectedRowIds));
    } catch (err) {
      setError("Failed to run enrichment");
    } finally {
      setLoading(false);
    }
  };

  const handleTest = async () => {
    if (!activeTableId || rows.length === 0) return;

    setLoading(true);
    setError(null);
    setTestResult(null);

    try {
      await handleSave();
      // Run on first row only
      await runEnrichment(activeTableId, column.id, [rows[0].id]);
      setTestResult("Test started - check the table for results");
    } catch (err) {
      setError("Failed to run test");
    } finally {
      setLoading(false);
    }
  };

  // Get available columns for variable substitution
  const availableColumns = columns.filter((c) => c.id !== column.id);

  const insertVariable = (colName: string) => {
    setPrompt((prev) => prev + `{{${colName}}}`);
  };

  return (
    <div className="fixed right-0 top-0 bottom-0 w-[400px] bg-white border-l border-gray-200 shadow-xl z-50 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-indigo-500" />
          <h2 className="font-semibold text-gray-900">Configure Enrichment</h2>
        </div>
        <button
          onClick={onClose}
          className="p-1 hover:bg-gray-100 rounded"
        >
          <X className="h-5 w-5 text-gray-500" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {error && (
          <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 text-red-700 rounded-md text-sm">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            {error}
          </div>
        )}

        {/* Column info */}
        <div>
          <Label className="text-xs text-gray-500 uppercase tracking-wider">
            Column
          </Label>
          <p className="mt-1 font-medium text-gray-900">{column.name}</p>
        </div>

        {/* Provider selection */}
        <div>
          <Label htmlFor="provider">Enrichment Provider</Label>
          <select
            id="provider"
            className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            value={selectedProvider}
            onChange={(e) => setSelectedProvider(e.target.value)}
          >
            {providers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-gray-500">
            {providers.find((p) => p.id === selectedProvider)?.description}
          </p>
        </div>

        {/* Prompt editor */}
        {["claude_research", "claude_writer", "claude_categorizer", "web_scraper"].includes(
          selectedProvider
        ) && (
          <div>
            <Label htmlFor="prompt">Prompt</Label>
            <textarea
              id="prompt"
              className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              rows={4}
              placeholder="Enter your prompt. Use {{Column Name}} to reference data."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            />
            <div className="mt-2">
              <p className="text-xs text-gray-500 mb-1">Insert variable:</p>
              <div className="flex flex-wrap gap-1">
                {availableColumns.map((col) => (
                  <button
                    key={col.id}
                    className="px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded"
                    onClick={() => insertVariable(col.name)}
                  >
                    {col.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Categories for categorizer */}
        {selectedProvider === "claude_categorizer" && (
          <div>
            <Label>Categories</Label>
            <div className="mt-1 space-y-2">
              {categories.map((cat, i) => (
                <div key={i} className="flex gap-2">
                  <Input
                    value={cat}
                    onChange={(e) => {
                      const newCats = [...categories];
                      newCats[i] = e.target.value;
                      setCategories(newCats);
                    }}
                    placeholder={`Category ${i + 1}`}
                  />
                  <button
                    className="px-2 text-red-500 hover:text-red-700"
                    onClick={() => {
                      setCategories(categories.filter((_, j) => j !== i));
                    }}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCategories([...categories, ""])}
              >
                Add Category
              </Button>
            </div>
          </div>
        )}

        {/* Source column for web scraper */}
        {selectedProvider === "web_scraper" && (
          <div>
            <Label htmlFor="sourceColumn">URL Source Column</Label>
            <select
              id="sourceColumn"
              className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={sourceColumnId}
              onChange={(e) => setSourceColumnId(e.target.value)}
            >
              <option value="">Select column...</option>
              {availableColumns
                .filter((c) => c.type === "url")
                .map((col) => (
                  <option key={col.id} value={col.id}>
                    {col.name}
                  </option>
                ))}
            </select>
          </div>
        )}

        {/* Test result */}
        {testResult && (
          <div className="p-3 bg-green-50 border border-green-200 text-green-700 rounded-md text-sm">
            {testResult}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-gray-200 p-4 space-y-3">
        <Button
          variant="outline"
          className="w-full"
          onClick={handleTest}
          disabled={loading}
        >
          Test on first row
        </Button>
        <div className="flex gap-2">
          {selectedRowIds.size > 0 && (
            <Button
              variant="outline"
              className="flex-1"
              onClick={handleRunSelected}
              disabled={loading}
            >
              <Play className="h-4 w-4 mr-1.5" />
              Run Selected ({selectedRowIds.size})
            </Button>
          )}
          <Button
            className="flex-1"
            onClick={handleRunAll}
            disabled={loading}
          >
            <Play className="h-4 w-4 mr-1.5" />
            Run All
          </Button>
        </div>
      </div>
    </div>
  );
}
