"use client";

import {
  getContentBlockSchema,
  type PageKey,
} from "@missao-servos/contracts";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  History,
  Loader2,
  RefreshCw,
  Save,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { safeJson } from "@/lib/formatters";
import { useUnsavedChangesGuard } from "@/lib/use-unsaved-changes";
import { cn } from "@/lib/utils";
import { PAGE_CATALOG, sectionName } from "./block-catalog";
import { BlockFormFields } from "./BlockFormFields";
import { FaqStructuredEditor } from "./FaqStructuredEditor";
import { RevisionsDialog } from "./RevisionsDialog";

interface BlockRecord {
  id: string;
  pageKey: PageKey;
  blockKey: string;
  schemaVersion: number;
  draftData: Record<string, unknown>;
  publishedData: Record<string, unknown>;
  hasUnpublishedChanges: boolean;
  updatedAt: string;
  publishedAt: string | null;
}

type LoadState =
  | { status: "loading" }
  | { status: "unauthenticated" }
  | { status: "error"; message: string }
  | { status: "ready"; blocks: BlockRecord[] };

interface PageBlocksEditorProps {
  pageKey: PageKey;
}

export function PageBlocksEditor({ pageKey }: PageBlocksEditorProps) {
  const pageMeta = PAGE_CATALOG[pageKey];
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [activeBlockKey, setActiveBlockKey] = useState<string>("");
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [dirty, setDirty] = useState(false);
  useUnsavedChangesGuard(dirty);
  const [saving, setSaving] = useState(false);
  const [invalidPath, setInvalidPath] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [revisionsOpen, setRevisionsOpen] = useState(false);

  const loadBlocks = useCallback(
    async (signal?: AbortSignal) => {
      setState({ status: "loading" });
      try {
        const res = await fetch(
          `/api/v1/admin/pages/${encodeURIComponent(pageKey)}`,
          { signal, cache: "no-store" },
        );
        if (res.status === 401) {
          setState({ status: "unauthenticated" });
          return;
        }
        const payload = await safeJson<{
          blocks?: BlockRecord[];
          error?: { message?: string };
        }>(res);
        if (!res.ok || !payload?.blocks) {
          setState({
            status: "error",
            message:
              payload?.error?.message ??
              "Não foi possível carregar as seções desta página.",
          });
          return;
        }
        setState({ status: "ready", blocks: payload.blocks });
        const first = payload.blocks[0];
        if (first) {
          setActiveBlockKey((prev) =>
            payload.blocks?.some((b) => b.blockKey === prev)
              ? prev
              : first.blockKey,
          );
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setState({
          status: "error",
          message: "Erro de conexão ao carregar as seções.",
        });
      }
    },
    [pageKey],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadBlocks(controller.signal);
    return () => controller.abort();
  }, [loadBlocks]);

  const activeBlock =
    state.status === "ready"
      ? (state.blocks.find((b) => b.blockKey === activeBlockKey) ?? null)
      : null;

  useEffect(() => {
    if (!activeBlock) return;
    setDraft(structuredClone(activeBlock.draftData));
    setDirty(false);
    setValidationError(null);
  }, [activeBlock]);

  function handleSelectBlock(nextKey: string) {
    if (nextKey === activeBlockKey) return;
    if (
      dirty &&
      !window.confirm(
        "Há alterações não salvas nesta seção. Deseja descartá-las?",
      )
    ) {
      return;
    }
    setActiveBlockKey(nextKey);
    setFeedback(null);
    setValidationError(null);
  }

  function handleDraftChange(next: Record<string, unknown>) {
    setDraft(next);
    setDirty(true);
    if (validationError) setValidationError(null);
    if (feedback) setFeedback(null);
  }

  async function handleSave() {
    if (!activeBlock) return;
    setValidationError(null);
    setFeedback(null);

    const schema = getContentBlockSchema(pageKey, activeBlock.blockKey);
    if (schema) {
      const checked = schema.safeParse(draft);
      if (!checked.success) {
        const firstIssue = checked.error.issues[0];
        setInvalidPath(firstIssue?.path.join(".") ?? "");
        setValidationError(
          firstIssue
            ? `${firstIssue.message} (${firstIssue.path.join(".") || "bloco"})`
            : "Revise os campos obrigatórios antes de salvar.",
        );
        return;
      }
    }

    setSaving(true);
    try {
      const res = await fetch(
        `/api/v1/admin/pages/${encodeURIComponent(pageKey)}/blocks/${encodeURIComponent(activeBlock.blockKey)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(draft),
        },
      );
      const payload = await safeJson<{
        block?: BlockRecord;
        error?: { message?: string };
      }>(res);
      if (!res.ok || !payload?.block) {
        setFeedback({
          type: "error",
          message:
            payload?.error?.message ?? "Não foi possível salvar o rascunho.",
        });
        return;
      }

      setState((prev) =>
        prev.status === "ready"
          ? {
              ...prev,
              blocks: prev.blocks.map((b) =>
                b.blockKey === payload.block!.blockKey ? payload.block! : b,
              ),
            }
          : prev,
      );
      setDirty(false);
      setFeedback({
        type: "success",
        message: "Rascunho salvo.",
      });
      window.dispatchEvent(new CustomEvent("cms:pending-changed"));
    } catch {
      setFeedback({
        type: "error",
        message: "Erro de conexão ao salvar o rascunho.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-[1320px] flex-col gap-6 px-4 py-7 sm:px-6 lg:px-8">
      <header>
        <Link
          href="/paginas"
          className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#9e9ea9] hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Páginas
        </Link>
        <h1 className="text-[1.85rem] font-bold tracking-[-0.03em] text-[#f4f4f6]">
          {pageMeta.label}
        </h1>
      </header>

      {state.status === "loading" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[240px_minmax(0,1fr)]">
          <Skeleton className="h-72 w-full rounded-[18px]" />
          <Skeleton className="h-96 w-full rounded-[18px]" />
        </div>
      )}

      {state.status === "unauthenticated" && (
        <Card className="items-start p-6">
          <p className="text-sm text-[#9e9ea9]">Faça login para editar.</p>
          <Button asChild>
            <Link href="/login">Ir para o login</Link>
          </Button>
        </Card>
      )}

      {state.status === "error" && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Erro ao carregar página</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{state.message}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadBlocks()}
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Tentar novamente
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {state.status === "ready" && state.blocks.length === 0 && (
        <Card>
          <CardContent className="py-10 text-sm text-[#9e9ea9]">
            Nenhuma seção configurada para esta página.
          </CardContent>
        </Card>
      )}

      {state.status === "ready" && state.blocks.length > 0 && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[240px_minmax(0,1fr)]">
          <nav
            aria-label="Seções editáveis da página"
            className="flex flex-row gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0"
          >
            {state.blocks.map((block) => {
              const blockLabel =
                sectionName(pageMeta, block.blockKey, block.draftData);
              const isActive = block.blockKey === activeBlock?.blockKey;
              return (
                <button
                  key={block.blockKey} aria-current={isActive ? "page" : undefined} title={blockLabel}
                  type="button"
                  data-testid={`block-tab-${block.blockKey}`}
                  onClick={() => handleSelectBlock(block.blockKey)}
                  className={cn(
                    "flex min-h-12 max-w-full shrink-0 items-center justify-between gap-2 rounded-[10px] px-3.5 text-left text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-ring lg:w-full",
                    isActive
                      ? "bg-[#ffd500] font-semibold text-[#0a0a0c]"
                      : "text-[#9e9ea9] hover:bg-white/[0.06] hover:text-foreground",
                  )}
                >
                  <span className="truncate">{blockLabel}</span>
                  {block.hasUnpublishedChanges && (
                    <span
                      aria-label="Alteração em rascunho"
                      className={cn(
                        "size-2 shrink-0 rounded-full",
                        isActive ? "bg-[#0a0a0c]" : "bg-[#ffd500]",
                      )}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {activeBlock && (
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <CardTitle className="text-lg">
                      {sectionName(pageMeta, activeBlock.blockKey, activeBlock.draftData)}
                    </CardTitle>
                    {activeBlock.hasUnpublishedChanges && (
                      <Badge variant="default">Rascunho</Badge>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setRevisionsOpen(true)}
                  >
                    <History className="size-3.5" aria-hidden="true" />
                    Histórico
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="flex flex-col gap-5">
                {validationError && (
                  <Alert floating key={validationError} variant="destructive">
                    <AlertCircle aria-hidden="true" />
                    <AlertTitle>Revise os dados</AlertTitle>
                    <AlertDescription>{validationError}</AlertDescription>
                  </Alert>
                )}

                {feedback && (
                  <Alert floating key={feedback.message}
                    variant={
                      feedback.type === "error" ? "destructive" : "success"
                    }
                  >
                    {feedback.type === "success" ? (
                      <CheckCircle2 aria-hidden="true" />
                    ) : (
                      <AlertCircle aria-hidden="true" />
                    )}
                    <AlertTitle>
                      {feedback.type === "success" ? "Salvo" : "Erro"}
                    </AlertTitle>
                    <AlertDescription>{feedback.message}</AlertDescription>
                  </Alert>
                )}

                {pageKey === "cessao" && activeBlock.blockKey === "faq" ? (
                  <FaqStructuredEditor
                    value={draft}
                    onChange={handleDraftChange}
                  />
                ) : (
                  <BlockFormFields
                    invalidPath={validationError ? invalidPath : ""}
                    validationError={validationError}
                    pageKey={pageKey}
                    blockKey={activeBlock.blockKey}
                    value={draft}
                    onChange={handleDraftChange}
                  />
                )}

                <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-white/[0.07] pt-5">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!dirty || saving}
                    onClick={() => {
                      setDraft(structuredClone(activeBlock.draftData));
                      setDirty(false);
                      setValidationError(null);
                    }}
                  >
                    Descartar
                  </Button>
                  <Button
                    type="button"
                    data-testid="save-block-btn"
                    disabled={saving}
                    onClick={() => void handleSave()}
                  >
                    {saving ? (
                      <Loader2 className="animate-spin" aria-hidden="true" />
                    ) : (
                      <Save className="size-4" aria-hidden="true" />
                    )}
                    {saving ? "Salvando..." : "Salvar rascunho"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {activeBlock && (
        <RevisionsDialog
          open={revisionsOpen}
          onOpenChange={setRevisionsOpen}
          pageKey={pageKey}
          blockKey={activeBlock.blockKey}
          blockLabel={
            sectionName(pageMeta, activeBlock.blockKey, activeBlock.draftData)
          }
          onRestored={(restoredDraft) => {
            setDraft(structuredClone(restoredDraft));
            setDirty(false);
            setState((prev) =>
              prev.status === "ready"
                ? {
                    ...prev,
                    blocks: prev.blocks.map((b) =>
                      b.blockKey === activeBlock.blockKey
                        ? {
                            ...b,
                            draftData: restoredDraft,
                            hasUnpublishedChanges: true,
                          }
                        : b,
                    ),
                  }
                : prev,
            );
            setFeedback({
              type: "success",
              message: "Versão restaurada no rascunho.",
            });
            window.dispatchEvent(new CustomEvent("cms:pending-changed"));
          }}
        />
      )}
    </main>
  );
}
