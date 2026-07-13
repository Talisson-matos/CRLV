import React, { useRef } from "react";
import { Check, ChevronDown, Clipboard, ExternalLink, File, GripVertical, Trash2, Upload } from "lucide-react";
import { CrlvEntry, NAO_ENCONTRADO, OutputField } from "../types";
import { buildCardLabel } from "../fieldMappers";

interface Props {
  entry: CrlvEntry;
  index: number;
  fields: OutputField[] | null;
  isOpen: boolean;
  loading: boolean;
  isDragging: boolean;
  isDragOver: boolean;
  onToggle: () => void;
  onFileSelect: (file: File) => void;
  onAnttChange: (value: string) => void;
  onRemove: () => void;
  onCopyField: (fieldIndex: number, value: string, label: string) => void;
  copiedFieldIndex: number | null;
  onDragStart: (e: React.DragEvent) => void;
  onDragEnd: (e: React.DragEvent) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => void;
}

const ANTT_URL = "https://consultapublica.antt.gov.br/Site/ConsultaRNTRC.aspx/consultapublica";
const CNPJA_URL = "https://cnpja.com/";

export default function CrlvCard({
  entry,
  index,
  fields,
  isOpen,
  loading,
  isDragging,
  isDragOver,
  onToggle,
  onFileSelect,
  onAnttChange,
  onRemove,
  onCopyField,
  copiedFieldIndex,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) onFileSelect(f);
    e.target.value = "";
  };

  return (
    <div
      className={`crlv-card ${isOpen ? "open" : ""} ${isDragging ? "dragging" : ""} ${isDragOver ? "drag-over" : ""}`}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <div className="crlv-card-header" onClick={onToggle}>
        <div className="crlv-card-header-left">
          <span
            className="drag-handle"
            draggable
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            onClick={(e) => e.stopPropagation()}
            title="Arraste para reordenar"
          >
            <GripVertical size={16} />
          </span>
          <ChevronDown size={18} className={`chevron ${isOpen ? "rotated" : ""}`} />
          <span className="crlv-card-title">
            CRLV #{index + 1} — {buildCardLabel(entry.raw, entry.fileName)}
          </span>
        </div>
        <div className="crlv-card-header-right">
          {entry.raw && <span className="badge-ok">Extraído</span>}
          <span
            className="icon-btn danger"
            role="button"
            aria-label="Remover"
            onClick={(e) => {
              e.stopPropagation();
              onRemove();
            }}
          >
            <Trash2 size={16} />
          </span>
        </div>
      </div>

      {isOpen && (
        <div className="crlv-card-body">
          <div className="crlv-card-actions">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf"
              onChange={onInputChange}
              style={{ display: "none" }}
            />
            <button className="btn btn-upload-sm" onClick={() => fileInputRef.current?.click()}>
              <Upload size={14} />
              Trocar PDF
            </button>

            {entry.fileName && (
              <div className="file-chip">
                <File size={14} />
                <span>{entry.fileName}</span>
              </div>
            )}

            <a className="btn btn-link" href={ANTT_URL} target="_blank" rel="noreferrer">
              <ExternalLink size={16} />
              Consulta ANTT
            </a>

            <a className="btn btn-link" href={CNPJA_URL} target="_blank" rel="noreferrer">
              <ExternalLink size={16} />
              CNPJA
            </a>
          </div>

          <div className="antt-input-row">
            <label htmlFor={`antt-${entry.id}`}>NÚMERO DA ANTT</label>
            <input
              id={`antt-${entry.id}`}
              type="text"
              className="antt-input"
              placeholder="Digite o número da ANTT"
              value={entry.antt}
              onChange={(e) => onAnttChange(e.target.value)}
            />
          </div>

          {loading && (
            <div className="loading">
              <div className="spinner" />
              Processando PDF...
            </div>
          )}

          {fields && (
            <div className="field-grid">
              {fields.map((f, i) => (
                <button
                  key={f.key}
                  className={`field-card ${copiedFieldIndex === i ? "copied" : ""} ${
                    f.value === NAO_ENCONTRADO ? "not-found" : ""
                  }`}
                  onClick={() => onCopyField(i, f.value, f.label)}
                  disabled={f.value === NAO_ENCONTRADO}
                >
                  <span className="field-label">{f.label}</span>
                  <div className="value-box">
                    <span className="field-value">{f.value}</span>
                    {copiedFieldIndex === i ? (
                      <Check size={16} className="check-icon" />
                    ) : (
                      <Clipboard size={16} className="clipboard-icon" />
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}

          {!fields && !loading && (
            <p className="empty-hint">Selecione o PDF do CRLV para extrair os dados.</p>
          )}
        </div>
      )}
    </div>
  );
}
