"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

interface FaqSegment {
  text: string;
  bold?: boolean;
  href?: string;
  external?: boolean;
}

interface FaqParagraph {
  segments: FaqSegment[];
}

interface FaqItem {
  id: string;
  question: string;
  paragraphs: FaqParagraph[];
}

interface FaqBlockData {
  title: string;
  subtitle: string;
  items: FaqItem[];
}

interface FaqStructuredEditorProps {
  value: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
}

function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length) return items;
  const copy = [...items];
  const [moved] = copy.splice(from, 1);
  if (moved === undefined) return items;
  copy.splice(to, 0, moved);
  return copy;
}

export function FaqStructuredEditor({
  value,
  onChange,
}: FaqStructuredEditorProps) {
  const data = value as unknown as FaqBlockData;
  const items = Array.isArray(data.items) ? data.items : [];

  function patchRoot(partial: Partial<FaqBlockData>) {
    onChange({ ...data, ...partial });
  }

  function updateItem(index: number, nextItem: FaqItem) {
    const nextItems = items.map((item, i) => (i === index ? nextItem : item));
    patchRoot({ items: nextItems });
  }

  function updateParagraph(
    itemIndex: number,
    paragraphIndex: number,
    nextParagraph: FaqParagraph,
  ) {
    const item = items[itemIndex];
    if (!item) return;
    const paragraphs = item.paragraphs.map((p, i) =>
      i === paragraphIndex ? nextParagraph : p,
    );
    updateItem(itemIndex, { ...item, paragraphs });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="faq-title">Título da seção</Label>
            <span className="text-xs tabular-nums text-[var(--muted)]">
              {(data.title ?? "").length} / 80
            </span>
          </div>
          <Input
            id="faq-title"
            value={data.title ?? ""}
            maxLength={80}
            onChange={(event) => patchRoot({ title: event.target.value })}
            className="min-h-[44px] bg-[var(--white)]"
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="faq-subtitle">Subtítulo</Label>
            <span className="text-xs tabular-nums text-[var(--muted)]">
              {(data.subtitle ?? "").length} / 220
            </span>
          </div>
          <Input
            id="faq-subtitle"
            value={data.subtitle ?? ""}
            maxLength={220}
            onChange={(event) => patchRoot({ subtitle: event.target.value })}
            className="min-h-[44px] bg-[var(--white)]"
          />
        </div>
      </div>

      <p className="rounded-[5px] border border-[var(--border-light)] bg-[var(--surface-warm)] px-4 py-3 text-xs leading-[1.6] text-[var(--text-soft)]">
        As respostas são estruturadas em parágrafos seguros (sem tags HTML).
        Para destacar uma palavra ou inserir um link, adicione um trecho abaixo.
      </p>

      <div className="flex flex-col gap-5">
        {items.map((item, itemIdx) => (
          <div
            key={`${item.id}-${itemIdx}`}
            className="flex flex-col gap-4 rounded-[5px] border border-[var(--border-light)] bg-[var(--white)] p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--accent-on-light)] tabular-nums">
                Pergunta {itemIdx + 1}
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label={`Subir pergunta ${itemIdx + 1}`}
                  disabled={itemIdx === 0}
                  onClick={() =>
                    patchRoot({ items: moveItem(items, itemIdx, itemIdx - 1) })
                  }
                  className="min-h-[36px]"
                >
                  <ArrowUp className="size-3.5" />
                  Subir
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label={`Descer pergunta ${itemIdx + 1}`}
                  disabled={itemIdx === items.length - 1}
                  onClick={() =>
                    patchRoot({ items: moveItem(items, itemIdx, itemIdx + 1) })
                  }
                  className="min-h-[36px]"
                >
                  <ArrowDown className="size-3.5" />
                  Descer
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label={`Remover pergunta ${itemIdx + 1}`}
                  disabled={items.length <= 1}
                  onClick={() =>
                    patchRoot({
                      items: items.filter((_, i) => i !== itemIdx),
                    })
                  }
                  className="min-h-[36px] text-[var(--danger)]"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <Label htmlFor={`faq-q-${itemIdx}`}>Pergunta</Label>
                <span className="text-xs tabular-nums text-[var(--muted)]">
                  {item.question.length} / 200
                </span>
              </div>
              <Input
                id={`faq-q-${itemIdx}`}
                data-testid={`faq-question-${itemIdx}`}
                value={item.question}
                maxLength={200}
                onChange={(event) =>
                  updateItem(itemIdx, { ...item, question: event.target.value })
                }
                className="min-h-[44px]"
              />
            </div>

            <div className="flex flex-col gap-3">
              {item.paragraphs.map((paragraph, pIdx) => (
                <div
                  key={pIdx}
                  className="flex flex-col gap-3 rounded-[5px] border border-[var(--border-light)] bg-[var(--gray-bg)] p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--text-soft)]">
                      Parágrafo {pIdx + 1}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={item.paragraphs.length <= 1}
                      onClick={() =>
                        updateItem(itemIdx, {
                          ...item,
                          paragraphs: item.paragraphs.filter(
                            (_, i) => i !== pIdx,
                          ),
                        })
                      }
                      className="text-xs text-[var(--danger)]"
                    >
                      Remover parágrafo
                    </Button>
                  </div>

                  {paragraph.segments.map((segment, sIdx) => (
                    <div
                      key={sIdx}
                      className="flex flex-col gap-2 rounded-[5px] border border-[var(--border-light)] bg-[var(--white)] p-3"
                    >
                      <div className="flex flex-col gap-1.5">
                        <Label htmlFor={`faq-seg-${itemIdx}-${pIdx}-${sIdx}`}>
                          Texto do trecho {sIdx + 1}
                        </Label>
                        <textarea
                          id={`faq-seg-${itemIdx}-${pIdx}-${sIdx}`}
                          data-testid={`faq-segment-${itemIdx}-${pIdx}-${sIdx}`}
                          value={segment.text}
                          maxLength={600}
                          rows={2}
                          onChange={(event) => {
                            const nextSegments = paragraph.segments.map(
                              (seg, i) =>
                                i === sIdx
                                  ? { ...seg, text: event.target.value }
                                  : seg,
                            );
                            updateParagraph(itemIdx, pIdx, {
                              segments: nextSegments,
                            });
                          }}
                          className="w-full rounded-[5px] border border-input bg-[var(--white)] px-3 py-2 text-sm text-[var(--text)] focus-visible:outline-2 focus-visible:outline-[var(--accent-on-light)]"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-4">
                        <label className="flex items-center gap-2 text-xs text-[var(--text-soft)]">
                          <Switch
                            checked={Boolean(segment.bold)}
                            onCheckedChange={(checked) => {
                              const nextSegments = paragraph.segments.map(
                                (seg, i) => {
                                  if (i !== sIdx) return seg;
                                  const next: FaqSegment = { ...seg };
                                  if (checked) next.bold = true;
                                  else delete next.bold;
                                  return next;
                                },
                              );
                              updateParagraph(itemIdx, pIdx, {
                                segments: nextSegments,
                              });
                            }}
                          />
                          Negrito
                        </label>

                        <Input
                          placeholder="Link opcional (/contato.html ou https://...)"
                          value={segment.href ?? ""}
                          onChange={(event) => {
                            const val = event.target.value;
                            const nextSegments = paragraph.segments.map(
                              (seg, i) => {
                                if (i !== sIdx) return seg;
                                const next: FaqSegment = { ...seg };
                                if (val.trim()) next.href = val;
                                else {
                                  delete next.href;
                                  delete next.external;
                                }
                                return next;
                              },
                            );
                            updateParagraph(itemIdx, pIdx, {
                              segments: nextSegments,
                            });
                          }}
                          className="min-h-[38px] max-w-xs flex-1 text-xs"
                        />

                        {paragraph.segments.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              updateParagraph(itemIdx, pIdx, {
                                segments: paragraph.segments.filter(
                                  (_, i) => i !== sIdx,
                                ),
                              });
                            }}
                            className="text-xs text-[var(--danger)]"
                          >
                            Remover trecho
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      updateParagraph(itemIdx, pIdx, {
                        segments: [...paragraph.segments, { text: "" }],
                      });
                    }}
                    className="w-fit min-h-[36px]"
                  >
                    <Plus className="size-3.5" />
                    Adicionar trecho
                  </Button>
                </div>
              ))}

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  updateItem(itemIdx, {
                    ...item,
                    paragraphs: [
                      ...item.paragraphs,
                      { segments: [{ text: "" }] },
                    ],
                  });
                }}
                className="w-fit min-h-[36px]"
              >
                <Plus className="size-3.5" />
                Adicionar parágrafo
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Button
        type="button"
        variant="outline"
        onClick={() =>
          patchRoot({
            items: [
              ...items,
              {
                id: `pergunta-${items.length + 1}`,
                question: "Nova pergunta",
                paragraphs: [{ segments: [{ text: "Resposta aqui." }] }],
              },
            ],
          })
        }
        className="w-fit min-h-[44px]"
      >
        <Plus className="size-4" />
        Adicionar pergunta
      </Button>
    </div>
  );
}
