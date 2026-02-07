import { useState, useRef, useEffect } from "react";
import {
  Plus,
  Type,
  Hash,
  Link,
  Mail,
  Phone,
  Calendar,
  CheckSquare,
  List,
  Brain,
  PenTool,
  Tags,
  Globe,
  Plug,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { DATA_COLUMN_TYPES, ENRICHMENT_COLUMN_TYPES, type ColumnType } from "@clayflow/shared";

interface ColumnTypeOption {
  type: ColumnType;
  label: string;
  icon: React.ReactNode;
  category: "data" | "enrichment";
}

const COLUMN_TYPE_OPTIONS: ColumnTypeOption[] = [
  // Data columns
  { type: "text", label: "Text", icon: <Type className="h-4 w-4" />, category: "data" },
  { type: "number", label: "Number", icon: <Hash className="h-4 w-4" />, category: "data" },
  { type: "url", label: "URL", icon: <Link className="h-4 w-4" />, category: "data" },
  { type: "email", label: "Email", icon: <Mail className="h-4 w-4" />, category: "data" },
  { type: "phone", label: "Phone", icon: <Phone className="h-4 w-4" />, category: "data" },
  { type: "date", label: "Date", icon: <Calendar className="h-4 w-4" />, category: "data" },
  { type: "boolean", label: "Checkbox", icon: <CheckSquare className="h-4 w-4" />, category: "data" },
  { type: "select", label: "Select", icon: <List className="h-4 w-4" />, category: "data" },
  // Enrichment columns
  { type: "ai_research", label: "AI Research", icon: <Brain className="h-4 w-4 text-indigo-500" />, category: "enrichment" },
  { type: "ai_write", label: "AI Writer", icon: <PenTool className="h-4 w-4 text-indigo-500" />, category: "enrichment" },
  { type: "ai_categorize", label: "AI Categorize", icon: <Tags className="h-4 w-4 text-indigo-500" />, category: "enrichment" },
  { type: "web_scrape", label: "Web Scraper", icon: <Globe className="h-4 w-4 text-emerald-500" />, category: "enrichment" },
  { type: "api_enrichment", label: "Custom API", icon: <Plug className="h-4 w-4 text-amber-500" />, category: "enrichment" },
];

interface AddColumnDropdownProps {
  onAddColumn: (type: ColumnType, name: string) => void;
}

export function AddColumnDropdown({ onAddColumn }: AddColumnDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedType, setSelectedType] = useState<ColumnType | null>(null);
  const [columnName, setColumnName] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setSelectedType(null);
        setColumnName("");
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  useEffect(() => {
    if (selectedType && inputRef.current) {
      inputRef.current.focus();
    }
  }, [selectedType]);

  const handleSelectType = (type: ColumnType) => {
    setSelectedType(type);
    setColumnName(COLUMN_TYPE_OPTIONS.find((o) => o.type === type)?.label || "");
  };

  const handleSubmit = () => {
    if (selectedType && columnName.trim()) {
      onAddColumn(selectedType, columnName.trim());
      setIsOpen(false);
      setSelectedType(null);
      setColumnName("");
    }
  };

  const dataColumns = COLUMN_TYPE_OPTIONS.filter((o) => o.category === "data");
  const enrichmentColumns = COLUMN_TYPE_OPTIONS.filter((o) => o.category === "enrichment");

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        className="p-2 hover:bg-gray-100 rounded"
        onClick={() => setIsOpen(!isOpen)}
        title="Add column"
      >
        <Plus className="h-4 w-4 text-gray-400" />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-1 w-56 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
          {selectedType ? (
            // Name input step
            <div className="p-3">
              <label className="block text-xs font-medium text-gray-600 mb-1.5">
                Column name
              </label>
              <input
                ref={inputRef}
                type="text"
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                value={columnName}
                onChange={(e) => setColumnName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSubmit();
                  if (e.key === "Escape") {
                    setSelectedType(null);
                    setColumnName("");
                  }
                }}
                placeholder="Enter column name"
              />
              <div className="flex gap-2 mt-3">
                <button
                  className="flex-1 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-md"
                  onClick={() => {
                    setSelectedType(null);
                    setColumnName("");
                  }}
                >
                  Back
                </button>
                <button
                  className="flex-1 px-3 py-1.5 text-sm text-white bg-indigo-600 hover:bg-indigo-700 rounded-md"
                  onClick={handleSubmit}
                >
                  Add
                </button>
              </div>
            </div>
          ) : (
            // Type selection step
            <div className="py-2">
              <div className="px-3 py-1.5 text-xs font-medium text-gray-400 uppercase tracking-wider">
                Data
              </div>
              {dataColumns.map((option) => (
                <button
                  key={option.type}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  onClick={() => handleSelectType(option.type)}
                >
                  {option.icon}
                  {option.label}
                </button>
              ))}

              <div className="my-2 border-t border-gray-100" />

              <div className="px-3 py-1.5 text-xs font-medium text-gray-400 uppercase tracking-wider">
                Enrichment
              </div>
              {enrichmentColumns.map((option) => (
                <button
                  key={option.type}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  onClick={() => handleSelectType(option.type)}
                >
                  {option.icon}
                  {option.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
