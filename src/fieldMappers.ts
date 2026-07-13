import { NAO_ENCONTRADO, OutputField, RawFields } from "./types";

function marca(raw: RawFields): string {
  if (raw.marcaModelo === NAO_ENCONTRADO) return NAO_ENCONTRADO;
  const parts = raw.marcaModelo.split("/");
  return parts[0]?.trim() || NAO_ENCONTRADO;
}

function modelo(raw: RawFields): string {
  if (raw.marcaModelo === NAO_ENCONTRADO) return NAO_ENCONTRADO;
  const idx = raw.marcaModelo.indexOf("/");
  if (idx === -1) return NAO_ENCONTRADO;
  const rest = raw.marcaModelo.slice(idx + 1).trim();
  return rest || NAO_ENCONTRADO;
}

function isReboque(tipo: string): boolean {
  return tipo.includes("CARGA SEMI-REBOQUE");
}

function isCavalo(tipo: string): boolean {
  return (
    tipo.includes("TRACAO CAMINHAO TRATOR") ||
    tipo.includes("TRAÇÃO CAMINHÃO TRATOR") ||
    tipo.includes("CAVALO CAMINHAO TRATOR") ||
    tipo.includes("CAVALO CAMINHÃO TRATOR")
  );
}

function combustivelPrincipal(raw: RawFields): string {
  const tipo = raw.especieTipo.toUpperCase();
  if (isReboque(tipo)) return "5";
  if (isCavalo(tipo)) return "1";
  return NAO_ENCONTRADO;
}

function tanqueLitros(raw: RawFields): string {
  const tipo = raw.especieTipo.toUpperCase();
  if (isReboque(tipo)) return "0";
  if (isCavalo(tipo)) return "500";
  return NAO_ENCONTRADO;
}

function qtdePneus(raw: RawFields): string {
  const eixosNum = parseInt(raw.eixos.replace(/\D/g, ""), 10);
  if (isNaN(eixosNum)) return NAO_ENCONTRADO;
  return String(eixosNum * 2 + 4);
}

// Rótulo do card: "PLACA • CAVALO" ou "PLACA • REBOQUE"
export function buildCardLabel(raw: RawFields | null, fallback: string): string {
  if (!raw) return fallback || "Novo CRLV";

  const placa = raw.placa !== NAO_ENCONTRADO ? raw.placa : fallback || "SEM PLACA";
  const tipo = raw.especieTipo.toUpperCase();

  let tipoLabel = "";
  if (isReboque(tipo)) tipoLabel = "REBOQUE";
  else if (isCavalo(tipo)) tipoLabel = "CAVALO";

  return tipoLabel ? `${placa} • ${tipoLabel}` : placa;
}

export function buildRodoparFields(raw: RawFields, antt: string): OutputField[] {
  return [
    { key: "placa", label: "PLACA", value: raw.placa },
    { key: "anoFab", label: "ANO FABRICAÇÃO", value: raw.anoFab },
    { key: "anoModelo", label: "ANO MODELO", value: raw.anoModelo },
    { key: "marca", label: "MARCA", value: marca(raw) },
    { key: "modelo", label: "MODELO", value: modelo(raw) },
    { key: "eixos", label: "QUANTIDADE DE EIXOS", value: raw.eixos },
    { key: "chassi", label: "CHASSI", value: raw.chassi },
    { key: "local", label: "MUNICÍPIO DE REGISTRO", value: raw.local },
    { key: "cpfCnpj", label: "PROPRIETÁRIO (CPF/CNPJ)", value: raw.cpfCnpj },
    { key: "antt", label: "ANTT", value: antt || NAO_ENCONTRADO },
    { key: "renavam", label: "RENAVAM", value: raw.renavam },
    { key: "especieTipo", label: "TIPO DE CARGA", value: raw.especieTipo },
    { key: "tara", label: "TARA", value: "15000" },
    { key: "lotacao", label: "LOTAÇÃO", value: "30000" },
    { key: "combustivel", label: "COMBUSTÍVEL PRINCIPAL", value: combustivelPrincipal(raw) },
    { key: "tanqueLitros", label: "TANQUE LITROS", value: tanqueLitros(raw) },
    { key: "qtdePneus", label: "QTDE. PNEUS", value: qtdePneus(raw) },
  ];
}

export function buildKomandoFields(raw: RawFields, antt: string): OutputField[] {
  return [
    { key: "placa", label: "PLACA", value: raw.placa },
    { key: "marca", label: "MARCA", value: marca(raw) },
    { key: "modelo", label: "MODELO", value: modelo(raw) },
    { key: "renavam", label: "RENAVAM", value: raw.renavam },
    { key: "chassi", label: "CHASSI", value: raw.chassi },
    { key: "local", label: "MUNICÍPIO DE REGISTRO", value: raw.local },
    { key: "cpfCnpj", label: "CNPJ", value: raw.cpfCnpj },
    { key: "nome", label: "NOME DO PROPRIETÁRIO", value: raw.nome },
    { key: "antt", label: "ANTT", value: antt || NAO_ENCONTRADO },
  ];
}
