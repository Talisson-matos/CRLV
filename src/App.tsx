import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, FileText, Trash2, Upload } from "lucide-react";
import "./App.css";
import CrlvCard from "./components/CrlvCard";
import { extractCrlvFields } from "./pdfUtils";
import { buildKomandoFields, buildRodoparFields } from "./fieldMappers";
import { CrlvEntry, PersistedState, TabId } from "./types";

const STORAGE_KEY = "crlv-extractor-state-v3";

function makeEntry(fileName = ""): CrlvEntry {
  return {
    id: (crypto as any).randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
    fileName,
    raw: null,
    antt: "",
  };
}

function makeEmptyState(): PersistedState {
  return { entries: [], openEntryId: null };
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) throw new Error("empty");
    const parsed = JSON.parse(raw) as PersistedState;
    if (!Array.isArray(parsed.entries)) throw new Error("invalid");
    return parsed;
  } catch {
    return makeEmptyState();
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>("rodopar");
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [loadingIds, setLoadingIds] = useState<Set<string>>(new Set());
  const [notification, setNotification] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [copiedInfo, setCopiedInfo] = useState<{ entryId: string; fieldIndex: number } | null>(null);
  const [isDragOverUploader, setIsDragOverUploader] = useState(false);
  const [dragEntryId, setDragEntryId] = useState<string | null>(null);
  const [dragOverEntryId, setDragOverEntryId] = useState<string | null>(null);
  const notifTimer = useRef<number | null>(null);
  const copiedTimer = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const showNotification = useCallback((message: string, type: "success" | "error" = "success") => {
    setNotification({ message, type });
    if (notifTimer.current) window.clearTimeout(notifTimer.current);
    notifTimer.current = window.setTimeout(() => setNotification(null), 2500);
  }, []);

  const flashCopied = useCallback((entryId: string, fieldIndex: number) => {
    setCopiedInfo({ entryId, fieldIndex });
    if (copiedTimer.current) window.clearTimeout(copiedTimer.current);
    copiedTimer.current = window.setTimeout(() => setCopiedInfo(null), 1200);
  }, []);

  const updateState = useCallback((updater: (s: PersistedState) => PersistedState) => {
    setState((prev) => updater(prev));
  }, []);

  const getFieldsForTab = useCallback((tab: TabId, entry: CrlvEntry) => {
    if (!entry.raw) return null;
    return tab === "rodopar" ? buildRodoparFields(entry.raw, entry.antt) : buildKomandoFields(entry.raw, entry.antt);
  }, []);

  const copyValue = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (err) {
      console.error("Erro ao copiar", err);
      return false;
    }
  }, []);

  const handleCopyField = useCallback(
    async (entryId: string, fieldIndex: number, value: string, label: string) => {
      const ok = await copyValue(value);
      if (ok) {
        flashCopied(entryId, fieldIndex);
        showNotification(`${label} copiado!`);
      } else {
        showNotification("Erro ao copiar", "error");
      }
    },
    [copyValue, flashCopied, showNotification]
  );

  const processFile = useCallback(
    async (entryId: string, file: File) => {
      setLoadingIds((prev) => new Set(prev).add(entryId));
      try {
        const raw = await extractCrlvFields(file);
        updateState((s) => ({
          ...s,
          entries: s.entries.map((e) => (e.id === entryId ? { ...e, raw } : e)),
        }));
      } catch (err) {
        console.error("Erro ao processar PDF", err);
        showNotification(`Erro ao processar ${file.name}`, "error");
      } finally {
        setLoadingIds((prev) => {
          const next = new Set(prev);
          next.delete(entryId);
          return next;
        });
      }
    },
    [updateState, showNotification]
  );

  const handleFilesSelected = useCallback(
    (fileList: FileList | File[]) => {
      const files = Array.from(fileList).filter((f) => f.type === "application/pdf");
      if (files.length === 0) {
        showNotification("Selecione arquivos PDF válidos", "error");
        return;
      }

      const newEntries = files.map((f) => makeEntry(f.name));
      updateState((s) => ({
        entries: [...s.entries, ...newEntries],
        openEntryId: s.openEntryId ?? newEntries[0]?.id ?? null,
      }));

      newEntries.forEach((entry, i) => {
        processFile(entry.id, files[i]);
      });

      showNotification(
        files.length === 1 ? "1 CRLV adicionado, processando..." : `${files.length} CRLVs adicionados, processando...`
      );
    },
    [updateState, processFile, showNotification]
  );

  const onUploaderInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFilesSelected(e.target.files);
    }
    e.target.value = "";
  };

  const onUploaderDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOverUploader(true);
  };

  const onUploaderDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOverUploader(false);
  };

  const onUploaderDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOverUploader(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFilesSelected(e.dataTransfer.files);
    }
  };

  const handleSingleFileReplace = useCallback(
    (entryId: string, file: File) => {
      updateState((s) => ({
        ...s,
        entries: s.entries.map((e) => (e.id === entryId ? { ...e, fileName: file.name, raw: null } : e)),
      }));
      processFile(entryId, file);
    },
    [updateState, processFile]
  );

  const handleAnttChange = useCallback(
    (entryId: string, value: string) => {
      updateState((s) => ({
        ...s,
        entries: s.entries.map((e) => (e.id === entryId ? { ...e, antt: value } : e)),
      }));
    },
    [updateState]
  );

  const handleToggle = useCallback(
    (entryId: string) => {
      updateState((s) => ({
        ...s,
        openEntryId: s.openEntryId === entryId ? null : entryId,
      }));
    },
    [updateState]
  );

  const handleRemoveEntry = useCallback(
    (entryId: string) => {
      updateState((s) => {
        const entries = s.entries.filter((e) => e.id !== entryId);
        const openEntryId = s.openEntryId === entryId ? null : s.openEntryId;
        return { entries, openEntryId };
      });
    },
    [updateState]
  );

  const handleClearAll = useCallback(() => {
    if (!window.confirm("Tem certeza que deseja limpar todos os dados?")) return;
    setState(makeEmptyState());
    localStorage.removeItem(STORAGE_KEY);
    showNotification("Tudo foi limpo!");
  }, [showNotification]);

  // ---- Drag & drop reorder of CRLV columns ----
  const handleCardDragStart = useCallback((entryId: string) => {
    setDragEntryId(entryId);
  }, []);

  const handleCardDragEnd = useCallback(() => {
    setDragEntryId(null);
    setDragOverEntryId(null);
  }, []);

  const handleCardDragOver = useCallback(
    (entryId: string) => {
      if (entryId !== dragOverEntryId) setDragOverEntryId(entryId);
    },
    [dragOverEntryId]
  );

  const handleCardDrop = useCallback(
    (targetEntryId: string) => {
      setDragOverEntryId(null);
      if (!dragEntryId || dragEntryId === targetEntryId) {
        setDragEntryId(null);
        return;
      }
      updateState((s) => {
        const entries = [...s.entries];
        const fromIdx = entries.findIndex((e) => e.id === dragEntryId);
        const toIdx = entries.findIndex((e) => e.id === targetEntryId);
        if (fromIdx === -1 || toIdx === -1) return s;
        const [moved] = entries.splice(fromIdx, 1);
        entries.splice(toIdx, 0, moved);
        return { ...s, entries };
      });
      setDragEntryId(null);
    },
    [dragEntryId, updateState]
  );

  const tabs: { id: TabId; label: string }[] = useMemo(
    () => [
      { id: "rodopar", label: "Rodopar" },
      { id: "komando", label: "Komando" },
    ],
    []
  );

  return (
    <div className="app">
      <h1>
        <FileText size={32} />
        Extrator CRLV
      </h1>
      <p className="subtitle">
        Extraia dados do CRLV rapidamente para cadastro nos sistemas Rodopar e Komando. Selecione vários PDFs de uma
        vez — eles aparecem automaticamente nas duas abas. Arraste os cards pelo ícone <b>⠿</b> para reordenar.
      </p>

      <div
        className={`uploader ${isDragOverUploader ? "drag-over" : ""}`}
        onDragOver={onUploaderDragOver}
        onDragLeave={onUploaderDragLeave}
        onDrop={onUploaderDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf"
          multiple
          onChange={onUploaderInputChange}
          style={{ display: "none" }}
        />
        <Upload size={26} color={isDragOverUploader ? "white" : "#6c757d"} />
        <div>
          <p className="uploader-text">
            {isDragOverUploader ? "Solte os PDFs aqui" : "Arraste um ou vários PDFs de CRLV aqui"}
          </p>
          <p className="uploader-subtext">ou clique para selecionar (pode escolher vários arquivos de uma vez)</p>
        </div>
      </div>

      <div className="tabs">
        {tabs.map((t) => (
          <button
            key={t.id}
            className={`tab-btn ${activeTab === t.id ? "active" : ""}`}
            onClick={() => setActiveTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {notification && (
        <div className={`notification ${notification.type === "error" ? "error" : ""}`}>
          <Check size={16} />
          {notification.message}
        </div>
      )}

      {state.entries.length === 0 ? (
        <p className="empty-hint" style={{ marginTop: 24 }}>
          Nenhum CRLV carregado ainda. Use a área acima para selecionar os PDFs.
        </p>
      ) : (
        <div className="tab-panel">
          {state.entries.map((entry, idx) => (
            <CrlvCard
              key={entry.id}
              entry={entry}
              index={idx}
              fields={getFieldsForTab(activeTab, entry)}
              isOpen={state.openEntryId === entry.id}
              loading={loadingIds.has(entry.id)}
              isDragging={dragEntryId === entry.id}
              isDragOver={dragOverEntryId === entry.id && dragEntryId !== entry.id}
              onToggle={() => handleToggle(entry.id)}
              onFileSelect={(file) => handleSingleFileReplace(entry.id, file)}
              onAnttChange={(value) => handleAnttChange(entry.id, value)}
              onRemove={() => handleRemoveEntry(entry.id)}
              onCopyField={(fieldIndex, value, label) => handleCopyField(entry.id, fieldIndex, value, label)}
              copiedFieldIndex={copiedInfo && copiedInfo.entryId === entry.id ? copiedInfo.fieldIndex : null}
              onDragStart={(e) => {
                e.dataTransfer.effectAllowed = "move";
                handleCardDragStart(entry.id);
              }}
              onDragEnd={handleCardDragEnd}
              onDragOver={(e) => {
                e.preventDefault();
                handleCardDragOver(entry.id);
              }}
              onDrop={(e) => {
                e.preventDefault();
                handleCardDrop(entry.id);
              }}
            />
          ))}
        </div>
      )}

      {state.entries.length > 0 && (
        <div className="footer-actions">
          <button className="btn btn-clear-all" onClick={handleClearAll}>
            <Trash2 size={16} />
            LIMPAR TUDO
          </button>
        </div>
      )}
    </div>
  );
}
