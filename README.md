# Extrator CRLV

Aplicação Vite + React + TypeScript para extrair dados de CRLV (PDF) e preencher rapidamente os sistemas **Rodopar** e **Komando**.

## Como rodar

```bash
npm install
npm run dev
```

Abra o endereço mostrado no terminal (geralmente http://localhost:5173).

## Build de produção

```bash
npm run build
npm run preview
```

Os arquivos finais ficam em `dist/`.

## Funcionalidades

- Abas **Rodopar** e **Komando**, cada uma com seus próprios campos calculados.
- Upload de PDF do CRLV por "sanfona" (accordion): é possível processar vários CRLVs ao mesmo tempo, cada um em seu próprio card. Clicar em um card abre suas informações e fecha as dos demais.
- Botão **"+ Adicionar outro CRLV"** para criar mais cards de upload.
- Campo **NÚMERO DA ANTT** por CRLV e botão de link para a consulta pública da ANTT.
- Sistema de cópia sequencial por teclado: com um card aberto, qualquer tecla alfanumérica/símbolo copia o campo destacado no momento e avança para o próximo; **Enter** volta ao campo anterior sem copiar.
- Também é possível copiar clicando diretamente em qualquer campo.
- Persistência automática em `localStorage`.
- Botão **LIMPAR TUDO** para resetar toda a aplicação.

## Estrutura

```
src/
  App.tsx            Orquestração geral, abas, estado, atalhos de teclado
  App.css            Estilos (CSS separado)
  types.ts           Tipos compartilhados
  pdfUtils.ts         Extração de texto do PDF com pdfjs-dist
  fieldMappers.ts     Regras de negócio Rodopar / Komando
  components/
    CrlvCard.tsx      Card (accordion) de um CRLV
```
