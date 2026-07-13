export type RawFieldKey =
  | "renavam"
  | "placa"
  | "anoFab"
  | "anoModelo"
  | "marcaModelo"
  | "especieTipo"
  | "chassi"
  | "cor"
  | "eixos"
  | "nome"
  | "cpfCnpj"
  | "local";

export type RawFields = Record<RawFieldKey, string>;

export const NAO_ENCONTRADO = "NÃO ENCONTRADO";

export interface OutputField {
  key: string;
  label: string;
  value: string;
}

export interface CrlvEntry {
  id: string;
  fileName: string;
  raw: RawFields | null;
  antt: string;
}

export type TabId = "rodopar" | "komando";

export interface PersistedState {
  entries: CrlvEntry[];
  openEntryId: string | null;
}
