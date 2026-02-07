import { useState, useRef, useEffect } from "react";
import { Check, ExternalLink, Mail, Phone, Loader2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Column, Row } from "@clayflow/shared";
import { isEnrichmentColumn, type EnrichmentStatus } from "@clayflow/shared";

interface CellRendererProps {
  column: Column;
  value: unknown;
  row: Row;
  isEditing: boolean;
  onStartEdit: () => void;
  onSave: (value: unknown) => void;
  onCancel: () => void;
}

export function CellRenderer({
  column,
  value,
  row,
  isEditing,
  onStartEdit,
  onSave,
  onCancel,
}: CellRendererProps) {
  const [editValue, setEditValue] = useState(String(value ?? ""));
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  useEffect(() => {
    setEditValue(String(value ?? ""));
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      onSave(editValue);
    } else if (e.key === "Escape") {
      onCancel();
    } else if (e.key === "Tab") {
      e.preventDefault();
      onSave(editValue);
    }
  };

  if (isEditing) {
    return (
      <input
        ref={inputRef}
        type={column.type === "number" ? "number" : "text"}
        className="w-full h-full px-3 py-2 text-sm border-2 border-indigo-500 outline-none bg-white"
        value={editValue}
        onChange={(e) => setEditValue(e.target.value)}
        onBlur={() => onSave(editValue)}
        onKeyDown={handleKeyDown}
      />
    );
  }

  // Check if this is an enrichment column
  if (isEnrichmentColumn(column.type)) {
    const status = row.enrichmentStatus?.[column.id] as EnrichmentStatus | undefined;
    return (
      <EnrichmentCell
        value={value}
        status={status}
        onStartEdit={onStartEdit}
      />
    );
  }

  // Regular cell types
  switch (column.type) {
    case "url":
      return (
        <UrlCell value={value as string} onStartEdit={onStartEdit} />
      );
    case "email":
      return (
        <EmailCell value={value as string} onStartEdit={onStartEdit} />
      );
    case "phone":
      return (
        <PhoneCell value={value as string} onStartEdit={onStartEdit} />
      );
    case "boolean":
      return (
        <BooleanCell
          value={value as boolean}
          onToggle={() => onSave(!value)}
        />
      );
    case "select":
      return (
        <SelectCell
          value={value as string}
          options={(column.config as { options?: string[] })?.options || []}
          onStartEdit={onStartEdit}
        />
      );
    case "number":
      return (
        <NumberCell value={value as number} onStartEdit={onStartEdit} />
      );
    default:
      return (
        <TextCell value={value as string} onStartEdit={onStartEdit} />
      );
  }
}

function TextCell({
  value,
  onStartEdit,
}: {
  value: string;
  onStartEdit: () => void;
}) {
  return (
    <div
      className="w-full h-full px-3 py-2 text-sm truncate cursor-text"
      onClick={onStartEdit}
    >
      {value || <span className="text-gray-400">-</span>}
    </div>
  );
}

function NumberCell({
  value,
  onStartEdit,
}: {
  value: number;
  onStartEdit: () => void;
}) {
  return (
    <div
      className="w-full h-full px-3 py-2 text-sm text-right truncate cursor-text"
      onClick={onStartEdit}
    >
      {value != null ? value.toLocaleString() : <span className="text-gray-400">-</span>}
    </div>
  );
}

function UrlCell({
  value,
  onStartEdit,
}: {
  value: string;
  onStartEdit: () => void;
}) {
  if (!value) {
    return (
      <div
        className="w-full h-full px-3 py-2 text-sm text-gray-400 cursor-text"
        onClick={onStartEdit}
      >
        -
      </div>
    );
  }

  return (
    <div className="w-full h-full px-3 py-2 text-sm flex items-center gap-1">
      <a
        href={value}
        target="_blank"
        rel="noopener noreferrer"
        className="text-indigo-600 hover:underline truncate"
        onClick={(e) => e.stopPropagation()}
      >
        {value.replace(/^https?:\/\//, "")}
      </a>
      <ExternalLink className="h-3 w-3 text-gray-400 flex-shrink-0" />
    </div>
  );
}

function EmailCell({
  value,
  onStartEdit,
}: {
  value: string;
  onStartEdit: () => void;
}) {
  if (!value) {
    return (
      <div
        className="w-full h-full px-3 py-2 text-sm text-gray-400 cursor-text"
        onClick={onStartEdit}
      >
        -
      </div>
    );
  }

  return (
    <div className="w-full h-full px-3 py-2 text-sm flex items-center gap-1">
      <Mail className="h-3 w-3 text-gray-400 flex-shrink-0" />
      <a
        href={`mailto:${value}`}
        className="text-indigo-600 hover:underline truncate"
        onClick={(e) => e.stopPropagation()}
      >
        {value}
      </a>
    </div>
  );
}

function PhoneCell({
  value,
  onStartEdit,
}: {
  value: string;
  onStartEdit: () => void;
}) {
  if (!value) {
    return (
      <div
        className="w-full h-full px-3 py-2 text-sm text-gray-400 cursor-text"
        onClick={onStartEdit}
      >
        -
      </div>
    );
  }

  return (
    <div className="w-full h-full px-3 py-2 text-sm flex items-center gap-1">
      <Phone className="h-3 w-3 text-gray-400 flex-shrink-0" />
      <a
        href={`tel:${value}`}
        className="text-indigo-600 hover:underline"
        onClick={(e) => e.stopPropagation()}
      >
        {value}
      </a>
    </div>
  );
}

function BooleanCell({
  value,
  onToggle,
}: {
  value: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      className="w-full h-full px-3 py-2 flex items-center justify-center cursor-pointer"
      onClick={onToggle}
    >
      <div
        className={cn(
          "w-5 h-5 rounded border-2 flex items-center justify-center",
          value
            ? "bg-indigo-600 border-indigo-600"
            : "bg-white border-gray-300"
        )}
      >
        {value && <Check className="h-3 w-3 text-white" />}
      </div>
    </div>
  );
}

function SelectCell({
  value,
  options,
  onStartEdit,
}: {
  value: string;
  options: string[];
  onStartEdit: () => void;
}) {
  const colors = [
    "bg-blue-100 text-blue-700",
    "bg-green-100 text-green-700",
    "bg-yellow-100 text-yellow-700",
    "bg-purple-100 text-purple-700",
    "bg-pink-100 text-pink-700",
  ];

  const index = options.indexOf(value);
  const colorClass = index >= 0 ? colors[index % colors.length] : "bg-gray-100 text-gray-700";

  if (!value) {
    return (
      <div
        className="w-full h-full px-3 py-2 text-sm text-gray-400 cursor-pointer"
        onClick={onStartEdit}
      >
        -
      </div>
    );
  }

  return (
    <div
      className="w-full h-full px-3 py-2 cursor-pointer"
      onClick={onStartEdit}
    >
      <span
        className={cn(
          "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium",
          colorClass
        )}
      >
        {value}
      </span>
    </div>
  );
}

function EnrichmentCell({
  value,
  status,
  onStartEdit,
}: {
  value: unknown;
  status?: EnrichmentStatus;
  onStartEdit: () => void;
}) {
  return (
    <div
      className="w-full h-full px-3 py-2 text-sm flex items-center gap-2 cursor-pointer"
      onClick={onStartEdit}
    >
      {status === "running" && (
        <Loader2 className="h-4 w-4 text-indigo-500 animate-spin flex-shrink-0" />
      )}
      {status === "done" && (
        <div className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
      )}
      {status === "error" && (
        <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0" />
      )}
      {(!status || status === "pending") && !value && (
        <div className="w-2 h-2 rounded-full bg-gray-300 flex-shrink-0" />
      )}
      <span className="truncate">
        {value ? String(value) : <span className="text-gray-400">-</span>}
      </span>
    </div>
  );
}
