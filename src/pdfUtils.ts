// @ts-ignore
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf";
// @ts-ignore
import pdfjsWorker from "pdfjs-dist/legacy/build/pdf.worker.min.js?url";
import { NAO_ENCONTRADO, RawFieldKey, RawFields } from "./types";

(pdfjsLib as any).GlobalWorkerOptions.workerSrc = pdfjsWorker;

type PdfItem = { text: string; x: number; y: number };

const FIELD_ORDER: { key: RawFieldKey; label: string; searchLabel?: string }[] = [
  { key: "renavam", label: "CÓDIGO RENAVAM" },
  { key: "placa", label: "PLACA" },
  { key: "anoFab", label: "ANO FABRICAÇÃO" },
  { key: "anoModelo", label: "ANO MODELO" },
  { key: "marcaModelo", label: "MARCA / MODELO / VERSÃO" },
  { key: "especieTipo", label: "ESPÉCIE / TIPO" },
  { key: "chassi", label: "CHASSI" },
  { key: "cor", label: "COR PREDOMINANTE" },
  { key: "eixos", label: "EIXOS" },
  { key: "nome", label: "PROPRIETÁRIO", searchLabel: "NOME" },
  { key: "cpfCnpj", label: "CPF / CNPJ" },
  { key: "local", label: "LOCAL" },
];

async function extractPdfItems(file: File): Promise<PdfItem[]> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const items: PdfItem[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    (content.items as any[]).forEach((it) => {
      if (it.str?.trim()) {
        items.push({
          text: it.str.trim(),
          x: it.transform[4],
          y: it.transform[5],
        });
      }
    });
  }
  return items;
}

function findValueBelowLabel(items: PdfItem[], searchText: string, tolerance = 20): string {
  const labelItem = items.find((it) => it.text.toUpperCase().includes(searchText.toUpperCase()));
  if (!labelItem) return NAO_ENCONTRADO;

  const labelX = labelItem.x;
  const labelY = labelItem.y;

  const candidates = items.filter(
    (it) => it.y < labelY && Math.abs(it.x - labelX) < tolerance && it.text.trim() !== ""
  );

  if (candidates.length === 0) return NAO_ENCONTRADO;

  candidates.sort((a, b) => b.y - a.y);

  return candidates[0].text;
}

function extractFieldsFromItems(items: PdfItem[]): RawFields {
  const out = {} as RawFields;

  FIELD_ORDER.forEach(({ key, label, searchLabel }) => {
    out[key] = findValueBelowLabel(items, searchLabel || label);
  });

  if (out.cpfCnpj !== NAO_ENCONTRADO) {
    out.cpfCnpj = out.cpfCnpj.replace(/[.\-/]/g, "");
  }

  return out;
}

export async function extractCrlvFields(file: File): Promise<RawFields> {
  const items = await extractPdfItems(file);
  return extractFieldsFromItems(items);
}
