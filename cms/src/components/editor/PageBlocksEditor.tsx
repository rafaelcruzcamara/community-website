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
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { safeJson } from "@/lib/formatters";
import { useUnsavedChangesGuard } from "@/lib/use-unsaved-changes";
import { PAGE_CATALOG } from "./block-catalog";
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
      ? state.blocks.find((b) => b.blockKey === activeBlockKey) ?? null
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
        "Há alterações não salvas nesta seção. Deseja descartá-las e trocar de seção?",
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
        message: "Rascunho salvo com segurança.",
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
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-8 px-6 py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            href="/paginas"
            className="inline-flex min-h-[36px] items-center gap-1.5 text-sm font-medium text-[var(--accent-on-light)] hover:underline"
          >
            <ArrowLeft className="size-4" />
            Voltar para páginas
          </Link>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.025em] text-[var(--black)]">
            {pageMeta.label}
          </h1>
          <p className="mt-1.5 max-w-[62ch] text-[0.94rem] leading-[1.6] text-[var(--text-soft)]">
            {pageMeta.description}
          </p>
        </div>
      </header>

      {state.status === "loading" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
          <Skeleton className="h-72 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      )}

      {state.status === "unauthenticated" && (
        <Card>
          <CardContent className="flex flex-col items-start gap-4">
            <Alert>
              <AlertCircle />
              <AlertTitle>Sessão necessária</AlertTitle>
              <AlertDescription>
                Faça login para editar esta página.
              </AlertDescription>
            </Alert>
            <Button asChild className="min-h-[44px] font-semibold">
              <Link href="/login">Ir para o login</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {state.status === "error" && (
        <Card>
          <CardContent className="flex flex-col items-start gap-4">
            <Alert variant="destructive">
              <AlertCircle />
              <AlertTitle>Erro ao carregar página</AlertTitle>
              <AlertDescription>{state.message}</AlertDescription>
            </Alert>
            <Button
              type="button"
              variant="outline"
              onClick={() => void loadBlocks()}
              className="min-h-[44px]"
            >
              <RefreshCw className="size-4" />
              Tentar novamente
            </Button>
          </CardContent>
        </Card>
      )}

      {state.status === "ready" && state.blocks.length === 0 && (
        <Card>
          <CardContent>
            <p className="text-sm text-[var(--text-soft)]">
              Nenhuma seção foi inicializada para esta página no banco de dados.
            </p>
          </CardContent>
        </Card>
      )}

      {state.status === "ready" && state.blocks.length > 0 && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
          <nav
            aria-label="Seções editáveis da página"
            className="flex flex-col gap-2"
          >
            {state.blocks.map((block) => {
              const blockLabel =
                pageMeta.blockLabels[block.blockKey] ?? block.blockKey;
              const isActive = block.blockKey === activeBlock?.blockKey;
              return (
                <button
                  key={block.blockKey}
                  type="button"
                  data-testid={`block-tab-${block.blockKey}`}
                  onClick={() => handleSelectBlock(block.blockKey)}
                  className={cn(
                    "flex min-h-[44px] items-center justify-between gap-2 rounded-[5px] border px-3.5 py-2.5 text-left text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-on-light)]",
                    isActive
                      ? "border-[var(--black)] bg-[var(--black)] text-[var(--white)]"
                      : "border-[var(--border-light)] bg-[var(--white)] text-[var(--text)] hover:bg-[var(--surface-warm)]",
                  )}
                >
                  <span className="truncate">{blockLabel}</span>
                  {block.hasUnpublishedChanges && (
                    <span
                      aria-label="Possui alteração em rascunho"
                      className={cn(
                        "size-2 shrink-0 rounded-full",
                        isActive
                          ? "bg-[var(--yellow)]"
                          : "bg-[var(--accent-on-light)]",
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
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <CardTitle className="text-xl">
                      {pageMeta.blockLabels[activeBlock.blockKey] ??
                        activeBlock.blockKey}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      Salve suas alterações em rascunho. O site só muda após
                      publicar.
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {activeBlock.hasUnpublishedChanges && (
                      <Badge
                        variant="outline"
                        className="border-[var(--accent-on-light)] text-[var(--accent-on-light)]"
                      >
                        Alteração em rascunho
                      </Badge>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setRevisionsOpen(true)}
                      className="min-h-[38px]"
                    >
                      <History className="size-3.5" />
                      Ver histórico
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="flex flex-col gap-6">
                {validationError && (
                  <Alert variant="destructive">
                    <AlertCircle />
                    <AlertTitle>Revise os dados</AlertTitle>
                    <AlertDescription>{validationError}</AlertDescription>
                  </Alert>
                )}

                {feedback && (
                  <Alert
                    variant={
                      feedback.type === "error" ? "destructive" : "default"
                    }
                    className={
                      feedback.type === "success"
                        ? "border-[var(--border-light)] bg-[var(--success-bg)] text-[var(--success)]"
                        : undefined
                    }
                  >
                    {feedback.type === "success" ? (
                      <CheckCircle2 />
                    ) : (
                      <AlertCircle />
                    )}
                    <AlertTitle>
                      {feedback.type === "success" ? "Salvo" : "Atenção"}
                    </AlertTitle>
                    <AlertDescription className="text-[var(--text-soft)]">
                      {feedback.message}
                    </AlertDescription>
                  </Alert>
                )}

                {pageKey === "cessao" && activeBlock.blockKey === "faq" ? (
                  <FaqStructuredEditor
                    value={draft}
                    onChange={handleDraftChange}
                  />
                ) : (
                  <BlockFormFields
                    pageKey={pageKey}
                    blockKey={activeBlock.blockKey}
                    value={draft}
                    onChange={handleDraftChange}
                  />
                )}

                <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[var(--border-light)] pt-5">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!dirty || saving}
                    onClick={() => {
                      setDraft(structuredClone(activeBlock.draftData));
                      setDirty(false);
                      setValidationError(null);
                    }}
                    className="min-h-[44px]"
                  >
                    Descartar
                  </Button>
                  <Button
                    type="button"
                    data-testid="save-block-btn"
                    disabled={saving}
                    onClick={() => void handleSave()}
                    className="min-h-[44px] font-semibold"
                  >
                    {saving ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      <Save className="size-4" />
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
            pageMeta.blockLabels[activeBlock.blockKey] ?? activeBlock.blockKey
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
              message:
                "Versão anterior restaurada no rascunho. Revise e publique quando estiver pronto.",
            });
            window.dispatchEvent(new CustomEvent("cms:pending-changed"));
          }}
        />
      )}
    </main>
  );
}
