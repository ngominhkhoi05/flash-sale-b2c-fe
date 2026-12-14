"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { MaterialSymbol } from "@/components/ui/material-symbol";
import { formatVND } from "@/lib/utils";
import {
  createSellerCategory,
  createSellerProduct,
  uploadSellerProductImage,
} from "@/lib/api/seller";
import {
  buildCreateProductPayload,
  downloadProductExcelTemplate,
  parseProductExcelFile,
  type ParsedExcelProduct,
} from "@/lib/excel/product-excel-import";
import type { CategoryItem } from "@/types/seller";

interface ExcelBulkImportModalProps {
  open: boolean;
  onClose: () => void;
  categories: CategoryItem[];
  onCategoryCreated?: (category: CategoryItem) => void;
  onImportedSuccess?: (createdCount: number) => void;
}

export function ExcelBulkImportModal({
  open,
  onClose,
  categories,
  onCategoryCreated,
  onImportedSuccess,
}: ExcelBulkImportModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [autoImport, setAutoImport] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [items, setItems] = useState<ParsedExcelProduct[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [progress, setProgress] = useState({ current: 0, total: 0 });

  const revokePreviews = useCallback((list: ParsedExcelProduct[]) => {
    list.forEach((p) => {
      p.previewUrls.forEach((u) => {
        if (u.startsWith("blob:")) URL.revokeObjectURL(u);
      });
    });
  }, []);

  useEffect(() => {
    return () => {
      revokePreviews(items);
    };
  }, [items, revokePreviews]);

  const runImport = useCallback(
    async (targetItems: ParsedExcelProduct[], selectedSet: Set<string>) => {
      const toPublish = targetItems.filter(
        (item) => selectedSet.has(item.id) && item.status !== "success",
      );
      if (toPublish.length === 0) {
        toast.info("Vui lòng tích chọn ít nhất 1 sản phẩm để xác nhận đăng bán.");
        return;
      }

      setIsImporting(true);
      setProgress({ current: 0, total: toPublish.length });

      let successCount = 0;
      let processedCount = 0;
      const working = [...targetItems];
      const createdCategoriesCache = new Map<string, CategoryItem>();

      for (let i = 0; i < working.length; i++) {
        const currentItem = working[i];
        if (!selectedSet.has(currentItem.id) || currentItem.status === "success") {
          continue;
        }

        working[i] = { ...currentItem, status: "importing", errorMessage: undefined };
        setItems([...working]);

        try {
          let resolvedCategoryId = currentItem.categoryId;
          let resolvedCategoryName = currentItem.categoryName;

          if (!currentItem.categoryMatched && currentItem.rawCategoryInput.trim()) {
            const rawCat = currentItem.rawCategoryInput.trim();
            if (!/^\d+$/.test(rawCat)) {
              const cacheKey = rawCat.toLowerCase();
              let newCat = createdCategoriesCache.get(cacheKey);
              if (!newCat) {
                newCat = await createSellerCategory({ name: rawCat });
                createdCategoriesCache.set(cacheKey, newCat);
                onCategoryCreated?.(newCat);
              }
              resolvedCategoryId = newCat.id;
              resolvedCategoryName = newCat.name;
            }
          }

          const payload = {
            ...buildCreateProductPayload(currentItem),
            categoryId: resolvedCategoryId,
          };
          const created = await createSellerProduct(payload);
          const createdId = created?.id;

          if (createdId && currentItem.imageBlobs.length > 0) {
            for (let imgIdx = 0; imgIdx < currentItem.imageBlobs.length; imgIdx++) {
              const blob = currentItem.imageBlobs[imgIdx];
              await uploadSellerProductImage(createdId, blob, imgIdx === 0, imgIdx);
            }
          }

          working[i] = {
            ...working[i],
            categoryId: resolvedCategoryId,
            categoryName: resolvedCategoryName,
            categoryMatched: true,
            status: "success",
            createdProductId: createdId,
          };
          successCount++;
        } catch (err) {
          const message =
            err instanceof Error ? err.message : "Không thể tạo sản phẩm từ dòng này";
          working[i] = {
            ...working[i],
            status: "error",
            errorMessage: message,
          };
        }

        processedCount++;
        setItems([...working]);
        setProgress({ current: processedCount, total: toPublish.length });
      }

      setIsImporting(false);

      if (successCount > 0) {
        if (typeof window !== "undefined") {
          try {
            window.sessionStorage.setItem("seller_products_need_reload", Date.now().toString());
            window.dispatchEvent(
              new CustomEvent("seller_products_updated", {
                detail: { count: successCount, source: "excel", timestamp: Date.now() },
              }),
            );
          } catch {
            // ignore storage errors
          }
        }
        toast.success(
          `Đã xác nhận đăng bán thành công ${successCount}/${toPublish.length} sản phẩm!`,
        );
        onImportedSuccess?.(successCount);
      } else {
        toast.error("Đăng bán thất bại. Vui lòng kiểm tra lỗi từng dòng.");
      }
    },
    [onCategoryCreated, onImportedSuccess],
  );

  const handleFileSelected = useCallback(
    async (file: File) => {
      if (!/\.(xlsx|xls)$/i.test(file.name)) {
        setParseError("Vui lòng chọn file Excel định dạng .xlsx hoặc .xls.");
        return;
      }

      revokePreviews(items);
      setFileName(file.name);
      setParseError(null);
      setIsParsing(true);
      setItems([]);
      setSelectedIds(new Set());
      setProgress({ current: 0, total: 0 });

      try {
        const parsed = await parseProductExcelFile(file, categories);
        const allIds = new Set(parsed.map((p) => p.id));
        setItems(parsed);
        setSelectedIds(allIds);
        setIsParsing(false);

        if (autoImport) {
          await runImport(parsed, allIds);
        } else {
          toast.info(
            `Đã tải ${parsed.length} sản phẩm để duyệt. Hãy kiểm tra thông tin, ảnh và bấm "Xác nhận đăng bán".`,
          );
        }
      } catch (err) {
        setIsParsing(false);
        const msg = err instanceof Error ? err.message : "Không thể đọc file Excel.";
        setParseError(msg);
        toast.error(msg);
      }
    },
    [autoImport, categories, items, revokePreviews, runImport],
  );

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleAll = () => {
    const pendingItems = items.filter((i) => i.status !== "success");
    const allPendingSelected =
      pendingItems.length > 0 && pendingItems.every((i) => selectedIds.has(i.id));
    if (allPendingSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(pendingItems.map((i) => i.id)));
    }
  };

  const handleUpdateItemName = (id: string, name: string) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, name } : it)));
  };

  const handleUpdateItemCategory = (id: string, categoryId: number) => {
    const found = categories.find((c) => c.id === categoryId);
    if (!found) return;
    setItems((prev) =>
      prev.map((it) =>
        it.id === id
          ? {
              ...it,
              categoryId: found.id,
              categoryName: found.name,
              categoryMatched: true,
              rawCategoryInput: found.name,
              warnings: it.warnings.filter((w) => !w.includes("Danh mục")),
            }
          : it,
      ),
    );
  };

  const handleAttachImagesToRow = (id: string, files: FileList | null) => {
    if (!files || files.length === 0) return;
    const validFiles = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (validFiles.length === 0) return;

    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== id) return it;
        const newBlobs = [...it.imageBlobs];
        const newPreviews = [...it.previewUrls];
        for (const f of validFiles) {
          if (newBlobs.length >= 9) break;
          newBlobs.push(f);
          newPreviews.push(URL.createObjectURL(f));
        }
        return {
          ...it,
          imageBlobs: newBlobs,
          previewUrls: newPreviews,
          warnings: it.warnings.filter((w) => !w.includes("Chưa có ảnh")),
        };
      }),
    );
  };

  const handleReset = () => {
    if (isImporting) return;
    revokePreviews(items);
    setItems([]);
    setSelectedIds(new Set());
    setFileName(null);
    setParseError(null);
    setProgress({ current: 0, total: 0 });
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  if (!open) return null;

  const successCount = items.filter((i) => i.status === "success").length;
  const errorCount = items.filter((i) => i.status === "error").length;
  const pendingItems = items.filter((i) => i.status !== "success");
  const selectedPendingCount = pendingItems.filter((i) => selectedIds.has(i.id)).length;
  const allPendingSelected =
    pendingItems.length > 0 && pendingItems.every((i) => selectedIds.has(i.id));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="excel-import-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-surface-container-lowest shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-outline-variant/40 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <MaterialSymbol name="table_view" size="[22px]" label="Excel" />
            </span>
            <div>
              <h2 id="excel-import-title" className="text-lg font-bold text-on-surface">
                Nhập Excel hàng loạt — Duyệt trước khi đăng bán
              </h2>
              <p className="text-xs text-secondary">
                Tải file <code>.xlsx</code> lên để kiểm tra dữ liệu, ảnh sản phẩm, chỉnh sửa nhanh rồi bấm{" "}
                <strong>Xác nhận đăng bán</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => !isImporting && onClose()}
            disabled={isImporting}
            className="rounded-lg p-1.5 text-secondary hover:bg-surface-container-low hover:text-on-surface disabled:opacity-40 cursor-pointer"
            aria-label="Đóng"
          >
            <MaterialSymbol name="close" size="[22px]" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Top toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-emerald-950">
                Chưa có file đúng chuẩn? Tải file mẫu có sẵn hướng dẫn &amp; danh mục
              </p>
              <p className="text-xs text-emerald-800">
                Hỗ trợ trích xuất ảnh nhúng trong Excel, hoặc bổ sung ảnh trực tiếp ở bước duyệt bên dưới.
              </p>
            </div>
            <button
              type="button"
              onClick={() => downloadProductExcelTemplate(categories)}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 cursor-pointer"
            >
              <MaterialSymbol name="download" size="[18px]" />
              Tải file mẫu (.xlsx)
            </button>
          </div>

          <label className="flex items-center gap-2.5 text-xs font-medium text-secondary cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoImport}
              onChange={(e) => setAutoImport(e.target.checked)}
              disabled={isImporting}
              className="h-4 w-4 rounded border-outline accent-emerald-600"
            />
            <span>Bỏ qua bước duyệt (tự động đăng bán ngay khi chọn file Excel)</span>
          </label>

          {/* Upload / Dropzone */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFileSelected(f);
            }}
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (!isImporting) setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              if (isImporting) return;
              const f = e.dataTransfer.files?.[0];
              if (f) void handleFileSelected(f);
            }}
            onClick={() => !isImporting && fileInputRef.current?.click()}
            className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-colors cursor-pointer ${
              isDragging
                ? "border-emerald-500 bg-emerald-50"
                : "border-outline-variant bg-surface-container-low/40 hover:border-emerald-500 hover:bg-emerald-50/40"
            } ${isImporting ? "pointer-events-none opacity-60" : ""}`}
          >
            <span className="mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <MaterialSymbol name="upload_file" size="[24px]" />
            </span>
            <p className="text-sm font-semibold text-on-surface">
              {fileName ? `Đã tải file: ${fileName}` : "Bấm để chọn file Excel (.xlsx) hoặc kéo thả vào đây"}
            </p>
            <p className="mt-1 text-xs text-secondary">
              Sau khi tải lên, danh sách sẽ hiển thị ở bảng duyệt bên dưới để bạn kiểm tra trước khi đăng bán
            </p>
          </div>

          {isParsing && (
            <div className="flex items-center gap-2 rounded-lg bg-surface-container-low px-4 py-3 text-sm text-secondary">
              <MaterialSymbol name="progress_activity" size="[18px]" className="animate-spin text-emerald-600" />
              Đang đọc dữ liệu và trích xuất hình ảnh từ file Excel...
            </div>
          )}

          {parseError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {parseError}
            </div>
          )}

          {/* Progress bar */}
          {items.length > 0 && (isImporting || progress.total > 0) && (
            <div className="space-y-1.5 rounded-xl bg-surface-container-low p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-on-surface">
                <span>
                  {isImporting
                    ? `Đang đăng bán sản phẩm (${progress.current}/${progress.total})...`
                    : `Hoàn tất: ${successCount} đã đăng bán${errorCount > 0 ? `, ${errorCount} lỗi` : ""}`}
                </span>
                <span>
                  {progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : 0}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container">
                <div
                  className="h-full bg-emerald-600 transition-all duration-300"
                  style={{
                    width: `${progress.total > 0 ? (progress.current / progress.total) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Review & Approve Table */}
          {items.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-outline-variant/50">
              <div className="flex items-center justify-between bg-surface-container-low px-4 py-2.5 border-b border-outline-variant/30">
                <span className="text-xs font-bold text-on-surface uppercase tracking-wide">
                  Danh sách duyệt ({items.length} sản phẩm) · Đã chọn {selectedPendingCount}
                </span>
                <span className="text-[11px] text-secondary">
                  Có thể sửa tên, đổi danh mục hoặc bổ sung ảnh trước khi bấm Xác nhận đăng bán
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-surface-container-low/70 text-secondary uppercase">
                    <tr>
                      <th className="w-10 px-3 py-2.5 text-center">
                        <input
                          type="checkbox"
                          checked={allPendingSelected}
                          onChange={handleToggleAll}
                          disabled={isImporting || pendingItems.length === 0}
                          aria-label="Chọn tất cả"
                          className="h-4 w-4 rounded accent-emerald-600 cursor-pointer"
                        />
                      </th>
                      <th className="px-3 py-2.5">Ảnh</th>
                      <th className="px-3 py-2.5">Tên sản phẩm &amp; Danh mục</th>
                      <th className="px-3 py-2.5">Biến thể / Giá / Kho</th>
                      <th className="px-3 py-2.5">Trạng thái duyệt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/30">
                    {items.map((item) => {
                      const minPrice = Math.min(...item.variants.map((v) => v.originalPrice));
                      const totalStock = item.variants.reduce((sum, v) => sum + v.stockQuantity, 0);
                      const isEditable = item.status === "pending" || item.status === "error";
                      const isChecked = selectedIds.has(item.id);

                      return (
                        <tr
                          key={item.id}
                          className={
                            item.status === "success"
                              ? "bg-emerald-50/30"
                              : isChecked
                              ? "bg-surface-container-lowest"
                              : "bg-surface-container-low/30 opacity-70"
                          }
                        >
                          <td className="px-3 py-2.5 align-top text-center">
                            {item.status !== "success" ? (
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => handleToggleSelect(item.id)}
                                disabled={isImporting}
                                className="mt-1 h-4 w-4 rounded accent-emerald-600 cursor-pointer"
                              />
                            ) : (
                              <MaterialSymbol
                                name="check_circle"
                                size="[18px]"
                                className="mt-1 text-emerald-600"
                              />
                            )}
                          </td>
                          <td className="px-3 py-2.5 align-top">
                            <div className="flex flex-col gap-1.5">
                              {item.previewUrls.length > 0 ? (
                                <div className="flex items-center gap-1">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={item.previewUrls[0]}
                                    alt={item.name}
                                    className="h-12 w-12 rounded-lg border border-outline-variant/40 object-cover"
                                  />
                                  {item.previewUrls.length > 1 && (
                                    <span className="rounded bg-surface-container px-1.5 py-0.5 text-[10px] font-semibold text-secondary">
                                      +{item.previewUrls.length - 1}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <span className="flex h-12 w-12 items-center justify-center rounded-lg border border-dashed border-outline-variant bg-surface-container-low text-[10px] text-secondary">
                                  Chưa có
                                </span>
                              )}
                              {isEditable && (
                                <label className="inline-flex w-fit items-center gap-1 rounded bg-surface-container px-2 py-0.5 text-[10px] font-semibold text-primary hover:bg-surface-container-high cursor-pointer">
                                  <MaterialSymbol name="add_photo_alternate" size="[12px]" />
                                  <span>{item.previewUrls.length > 0 ? "Thêm ảnh" : "Tải ảnh"}</span>
                                  <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp,image/gif"
                                    multiple
                                    className="hidden"
                                    onChange={(e) => {
                                      handleAttachImagesToRow(item.id, e.target.files);
                                      e.target.value = "";
                                    }}
                                  />
                                </label>
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 align-top min-w-[240px]">
                            {isEditable ? (
                              <input
                                type="text"
                                value={item.name}
                                onChange={(e) => handleUpdateItemName(item.id, e.target.value)}
                                className="w-full rounded border border-outline-variant/60 bg-surface px-2 py-1 text-xs font-semibold text-on-surface focus:border-emerald-500 focus:outline-none"
                              />
                            ) : (
                              <p className="font-semibold text-on-surface line-clamp-2">{item.name}</p>
                            )}

                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              {isEditable && categories.length > 0 ? (
                                <select
                                  value={item.categoryMatched ? item.categoryId : ""}
                                  onChange={(e) => {
                                    const val = Number(e.target.value);
                                    if (val) handleUpdateItemCategory(item.id, val);
                                  }}
                                  className="rounded border border-outline-variant/50 bg-surface-container-low px-2 py-0.5 text-[11px] text-on-surface focus:border-emerald-500 focus:outline-none"
                                >
                                  {!item.categoryMatched && (
                                    <option value="">
                                      + Tạo mới: {item.categoryName}
                                    </option>
                                  )}
                                  {categories.map((c) => (
                                    <option key={c.id} value={c.id}>
                                      {c.name}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <span className="text-[11px] text-secondary">
                                  Danh mục: <span className="font-medium">{item.categoryName}</span>
                                </span>
                              )}
                              <span className="text-[11px] text-secondary">
                                · Dòng {item.rowNumbers.join(", ")}
                              </span>
                            </div>

                            {item.warnings.length > 0 && (
                              <p className="mt-1 text-[11px] text-amber-700">{item.warnings[0]}</p>
                            )}
                          </td>
                          <td className="px-3 py-2.5 align-top">
                            <p className="font-semibold text-on-surface">{formatVND(minPrice)}</p>
                            <p className="text-[11px] text-secondary">
                              {item.variants.length} SKU · Tồn: {totalStock}
                            </p>
                            {item.tierVariationConfigs.length > 0 && (
                              <p className="mt-0.5 text-[10px] text-emerald-700">
                                {item.tierVariationConfigs.map((t) => `${t.name} (${t.options.length})`).join(" × ")}
                              </p>
                            )}
                          </td>
                          <td className="px-3 py-2.5 align-top">
                            {item.status === "pending" && (
                              <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold text-amber-800">
                                Chờ duyệt
                              </span>
                            )}
                            {item.status === "importing" && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-0.5 font-semibold text-sky-800">
                                <MaterialSymbol name="progress_activity" size="[14px]" className="animate-spin" />
                                Đang đăng bán...
                              </span>
                            )}
                            {item.status === "success" && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-800">
                                <MaterialSymbol name="check_circle" size="[14px]" />
                                Đã đăng bán {item.createdProductId ? `#${item.createdProductId}` : ""}
                              </span>
                            )}
                            {item.status === "error" && (
                              <div className="space-y-0.5">
                                <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 font-semibold text-red-700">
                                  Lỗi
                                </span>
                                {item.errorMessage && (
                                  <p className="text-[11px] text-red-600">{item.errorMessage}</p>
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/40 bg-surface-container-low/50 px-6 py-4">
          <div className="flex items-center gap-2">
            {items.length > 0 && !isImporting && (
              <button
                type="button"
                onClick={handleReset}
                className="rounded-lg border border-outline-variant px-3.5 py-2 text-xs font-semibold text-on-surface hover:bg-surface-container cursor-pointer"
              >
                Chọn file khác
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => !isImporting && onClose()}
              disabled={isImporting}
              className="rounded-lg px-4 py-2 text-xs font-semibold text-secondary hover:bg-surface-container disabled:opacity-40 cursor-pointer"
            >
              Đóng
            </button>

            {pendingItems.length > 0 && (
              <button
                type="button"
                onClick={() => void runImport(items, selectedIds)}
                disabled={isImporting || selectedPendingCount === 0}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer shadow-sm"
              >
                <MaterialSymbol name="check_circle" size="[16px]" />
                {isImporting
                  ? "Đang đăng bán..."
                  : `Xác nhận đăng bán (${selectedPendingCount} sản phẩm)`}
              </button>
            )}

            {successCount > 0 && !isImporting && (
              <Link
                href="/seller/products"
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-container"
              >
                Xem danh sách sản phẩm
                <MaterialSymbol name="arrow_forward" size="[16px]" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
