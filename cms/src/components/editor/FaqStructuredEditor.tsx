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
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="faq-title">Título da seção</Label>
            <span className="text-xs text-[#8d8d98] tabular-nums">
              {(data.title ?? "").length}/80
            </span>
          </div>
          <Input
            id="faq-title"
            value={data.title ?? ""}
            maxLength={80}
            onChange={(event) => patchRoot({ title: event.target.value })}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="faq-subtitle">Subtítulo</Label>
            <span className="text-xs text-[#8d8d98] tabular-nums">
              {(data.subtitle ?? "").length}/220
            </span>
          </div>
          <Input
            id="faq-subtitle"
            value={data.subtitle ?? ""}
            maxLength={220}
            onChange={(event) => patchRoot({ subtitle: event.target.value })}
          />
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {items.map((item, itemIdx) => (
          <div
            key={`${item.id}-${itemIdx}`}
            className="flex flex-col gap-4 rounded-[14px] border border-white/[0.07] bg-[#121217] p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[0.7rem] font-semibold uppercase tracking-[0.08em] text-[#ffd500] tabular-nums">
                Pergunta {itemIdx + 1}
              </span>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Subir pergunta ${itemIdx + 1}`}
                  disabled={itemIdx === 0}
                  onClick={() =>
                    patchRoot({ items: moveItem(items, itemIdx, itemIdx - 1) })
                  }
                >
                  <ArrowUp className="size-3.5" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Descer pergunta ${itemIdx + 1}`}
                  disabled={itemIdx === items.length - 1}
                  onClick={() =>
                    patchRoot({ items: moveItem(items, itemIdx, itemIdx + 1) })
                  }
                >
                  <ArrowDown className="size-3.5" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remover pergunta ${itemIdx + 1}`}
                  disabled={items.length <= 1}
                  onClick={() =>
                    patchRoot({
                      items: items.filter((_, i) => i !== itemIdx),
                    })
                  }
                  className="text-red-400 hover:bg-red-500/15 hover:text-red-300"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                </Button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor={`faq-q-${itemIdx}`}>Pergunta</Label>
                <span className="text-xs text-[#8d8d98] tabular-nums">
                  {item.question.length}/200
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
              />
            </div>

            <div className="flex flex-col gap-3">
              {item.paragraphs.map((paragraph, pIdx) => (
                <div
                  key={pIdx}
                  className="flex flex-col gap-3 border-l border-white/[0.08] pl-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#9e9ea9]">
                      Parágrafo {pIdx + 1}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      disabled={item.paragraphs.length <= 1}
                      onClick={() =>
                        updateItem(itemIdx, {
                          ...item,
                          paragraphs: item.paragraphs.filter(
                            (_, i) => i !== pIdx,
                          ),
                        })
                      }
                      className="text-red-400 hover:bg-red-500/15 hover:text-red-300"
                    >
                      Remover
                    </Button>
                  </div>

                  {paragraph.segments.map((segment, sIdx) => (
                    <div
                      key={sIdx}
                      className="flex flex-col gap-2 rounded-[10px] border border-white/[0.06] bg-[#101014] p-3"
                    >
                      <Label htmlFor={`faq-seg-${itemIdx}-${pIdx}-${sIdx}`}>
                        Trecho {sIdx + 1}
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
                        className="w-full rounded-[8px] border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-foreground outline-none focus-visible:border-[#ffd500] focus-visible:ring-2 focus-visible:ring-[#ffd500]/25"
                      />

                      <div className="flex flex-wrap items-center gap-3">
                        <label className="flex items-center gap-2 text-xs text-[#9e9ea9]">
                          <Switch
                            size="sm"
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
                          className="h-8 max-w-xs flex-1 text-xs"
                        />

                        {paragraph.segments.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            onClick={() => {
                              updateParagraph(itemIdx, pIdx, {
                                segments: paragraph.segments.filter(
                                  (_, i) => i !== sIdx,
                                ),
                              });
                            }}
                            className="text-red-400 hover:bg-red-500/15 hover:text-red-300"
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
                    size="xs"
                    onClick={() => {
                      updateParagraph(itemIdx, pIdx, {
                        segments: [...paragraph.segments, { text: "" }],
                      });
                    }}
                    className="w-fit"
                  >
                    <Plus className="size-3" aria-hidden="true" />
                    Trecho
                  </Button>
                </div>
              ))}

              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => {
                  updateItem(itemIdx, {
                    ...item,
                    paragraphs: [
                      ...item.paragraphs,
                      { segments: [{ text: "" }] },
                    ],
                  });
                }}
                className="w-fit"
              >
                <Plus className="size-3" aria-hidden="true" />
                Parágrafo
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
        className="w-fit"
      >
        <Plus className="size-4" aria-hidden="true" />
        Adicionar pergunta
      </Button>
    </div>
  );
}
