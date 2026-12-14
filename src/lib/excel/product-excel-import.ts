import JSZip from "jszip";
import * as XLSX from "xlsx";
import XLSXStyle from "xlsx-js-style";
import type {
  CategoryItem,
  CreateProductPayload,
  CreateProductVariantDto,
  TierVariationConfig,
} from "@/types/seller";

export interface ExtractedExcelImage {
  row: number; // 0-based Excel row index
  col: number; // 0-based Excel col index
  fileName: string;
  mimeType: string;
  blob: Blob;
  previewUrl: string;
}

export type BulkImportRowStatus = "pending" | "importing" | "success" | "error";

export interface ParsedExcelProduct {
  id: string;
  rowNumbers: number[]; // 1-based Excel row numbers
  name: string;
  categoryId: number;
  categoryName: string;
  rawCategoryInput: string;
  categoryMatched: boolean;
  description: string;
  tierVariationConfigs: TierVariationConfig[];
  variants: CreateProductVariantDto[];
  imageBlobs: Blob[];
  imageUrls: string[];
  previewUrls: string[];
  status: BulkImportRowStatus;
  createdProductId?: number;
  errorMessage?: string;
  warnings: string[];
}

const MIME_BY_EXT: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  bmp: "image/bmp",
};

function getMimeTypeFromPath(path: string): string {
  const ext = path.split(".").pop()?.toLowerCase() ?? "";
  return MIME_BY_EXT[ext] || "image/png";
}

function normalizeZipPath(baseDir: string, target: string): string {
  const cleanTarget = target.replace(/^\/+/, "");
  if (cleanTarget.startsWith("xl/")) return cleanTarget;
  const parts = `${baseDir}/${cleanTarget}`.split("/");
  const resolved: string[] = [];
  for (const part of parts) {
    if (!part || part === ".") continue;
    if (part === "..") {
      resolved.pop();
    } else {
      resolved.push(part);
    }
  }
  return resolved.join("/");
}

function parseRelationships(xmlText: string): Record<string, string> {
  const map: Record<string, string> = {};
  const doc = new DOMParser().parseFromString(xmlText, "application/xml");
  const rels = doc.getElementsByTagName("Relationship");
  for (let i = 0; i < rels.length; i++) {
    const el = rels[i];
    const id = el.getAttribute("Id");
    const target = el.getAttribute("Target");
    if (id && target) {
      map[id] = target;
    }
  }
  return map;
}

function getFirstTagText(parent: Element, localName: string): string | null {
  const byNs = parent.getElementsByTagNameNS("*", localName);
  if (byNs.length > 0 && byNs[0]?.textContent != null) {
    return byNs[0].textContent.trim();
  }
  const all = parent.getElementsByTagName("*");
  for (let i = 0; i < all.length; i++) {
    const el = all[i];
    if (el.localName === localName || el.tagName.endsWith(`:${localName}`)) {
      return el.textContent?.trim() ?? null;
    }
  }
  return null;
}

function getFirstElementByLocalName(parent: Document | Element, localName: string): Element | null {
  const byNs = parent.getElementsByTagNameNS("*", localName);
  if (byNs.length > 0) return byNs[0];
  const all = parent.getElementsByTagName("*");
  for (let i = 0; i < all.length; i++) {
    const el = all[i];
    if (el.localName === localName || el.tagName.endsWith(`:${localName}`)) {
      return el;
    }
  }
  return null;
}

function getAllElementsByLocalName(parent: Document | Element, localName: string): Element[] {
  const result: Element[] = [];
  const all = parent.getElementsByTagName("*");
  for (let i = 0; i < all.length; i++) {
    const el = all[i];
    if (el.localName === localName || el.tagName.endsWith(`:${localName}`)) {
      result.push(el);
    }
  }
  return result;
}

function colLettersToIndex(letters: string): number {
  let col = 0;
  for (let i = 0; i < letters.length; i++) {
    col = col * 26 + (letters.charCodeAt(i) - 64);
  }
  return col - 1;
}

function parseCellRef(ref: string): { row: number; col: number } | null {
  const match = /^([A-Z]+)(\d+)$/i.exec(ref.trim());
  if (!match) return null;
  return {
    col: colLettersToIndex(match[1].toUpperCase()),
    row: Number.parseInt(match[2], 10) - 1,
  };
}

/**
 * Trích xuất toàn bộ ảnh nhúng trong file .xlsx theo đúng chỉ số dòng (0-based).
 * Hỗ trợ cả ảnh thả vào sheet (twoCellAnchor / oneCellAnchor) và ảnh Place-in-Cell của Excel 365.
 */
export async function extractEmbeddedImagesFromXlsx(
  arrayBuffer: ArrayBuffer,
): Promise<Map<number, ExtractedExcelImage[]>> {
  const imagesByRow = new Map<number, ExtractedExcelImage[]>();
  const zip = await JSZip.loadAsync(arrayBuffer);

  const addImage = async (row: number, col: number, mediaPath: string) => {
    const file = zip.file(mediaPath);
    if (!file) return;
    const bytes = await file.async("uint8array");
    const mimeType = getMimeTypeFromPath(mediaPath);
    const buffer = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength,
    ) as ArrayBuffer;
    const blob = new Blob([buffer], { type: mimeType });
    const previewUrl = URL.createObjectURL(blob);
    const fileName = mediaPath.split("/").pop() || `image-${row + 1}.png`;

    const existing = imagesByRow.get(row) ?? [];
    existing.push({ row, col, fileName, mimeType, blob, previewUrl });
    imagesByRow.set(row, existing);
  };

  // 1. Standard Excel drawings: xl/worksheets/sheet1.xml -> drawing*.xml
  const sheetRelsFile = zip.file("xl/worksheets/_rels/sheet1.xml.rels");
  const drawingPaths: string[] = [];
  if (sheetRelsFile) {
    const relsMap = parseRelationships(await sheetRelsFile.async("text"));
    for (const target of Object.values(relsMap)) {
      if (target.includes("drawing")) {
        drawingPaths.push(normalizeZipPath("xl/worksheets", target));
      }
    }
  }
  if (drawingPaths.length === 0) {
    zip.forEach((relativePath) => {
      if (/^xl\/drawings\/drawing\d+\.xml$/i.test(relativePath)) {
        drawingPaths.push(relativePath);
      }
    });
  }

  for (const drawingPath of drawingPaths) {
    const drawingFile = zip.file(drawingPath);
    if (!drawingFile) continue;
    const drawingName = drawingPath.split("/").pop();
    const drawingRelsFile = zip.file(`xl/drawings/_rels/${drawingName}.rels`);
    if (!drawingRelsFile) continue;

    const relsMap = parseRelationships(await drawingRelsFile.async("text"));
    const drawingDoc = new DOMParser().parseFromString(
      await drawingFile.async("text"),
      "application/xml",
    );

    const anchors = [
      ...getAllElementsByLocalName(drawingDoc, "twoCellAnchor"),
      ...getAllElementsByLocalName(drawingDoc, "oneCellAnchor"),
    ];

    for (const anchor of anchors) {
      const fromEl = getFirstElementByLocalName(anchor, "from");
      const blipEl = getFirstElementByLocalName(anchor, "blip");
      if (!fromEl || !blipEl) continue;

      const rowStr = getFirstTagText(fromEl, "row");
      const colStr = getFirstTagText(fromEl, "col");
      const embedId =
        blipEl.getAttribute("r:embed") ||
        blipEl.getAttributeNS(
          "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
          "embed",
        );

      if (rowStr == null || !embedId) continue;
      const row = Number.parseInt(rowStr, 10);
      const col = colStr != null ? Number.parseInt(colStr, 10) : 0;
      const target = relsMap[embedId];
      if (!target || Number.isNaN(row)) continue;

      const mediaPath = normalizeZipPath("xl/drawings", target);
      await addImage(row, col, mediaPath);
    }
  }

  // 2. Excel 365 "Place in Cell" (richData + vm attribute on <c>)
  const sheet1File = zip.file("xl/worksheets/sheet1.xml");
  const richValRelFile = zip.file("xl/richData/richValueRel.xml");
  const richValRelRelsFile = zip.file("xl/richData/_rels/richValueRel.xml.rels");
  const richValFile = zip.file("xl/richData/rdrichvalue.xml");

  if (sheet1File && richValRelFile && richValRelRelsFile && richValFile) {
    const relsMap = parseRelationships(await richValRelRelsFile.async("text"));
    const richValRelDoc = new DOMParser().parseFromString(
      await richValRelFile.async("text"),
      "application/xml",
    );
    const relElements = getAllElementsByLocalName(richValRelDoc, "rel");
    const relIndexToMedia: string[] = [];
    for (const relEl of relElements) {
      const rId =
        relEl.getAttribute("r:id") ||
        relEl.getAttributeNS(
          "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
          "id",
        );
      if (rId && relsMap[rId]) {
        relIndexToMedia.push(normalizeZipPath("xl/richData", relsMap[rId]));
      } else {
        relIndexToMedia.push("");
      }
    }

    const richValDoc = new DOMParser().parseFromString(
      await richValFile.async("text"),
      "application/xml",
    );
    const rvList = getAllElementsByLocalName(richValDoc, "rv");
    const vmToMedia = new Map<number, string>();
    rvList.forEach((rv, idx) => {
      const vTags = getAllElementsByLocalName(rv, "v");
      for (const v of vTags) {
        const relIdx = Number.parseInt(v.textContent?.trim() || "", 10);
        if (!Number.isNaN(relIdx) && relIndexToMedia[relIdx]) {
          vmToMedia.set(idx + 1, relIndexToMedia[relIdx]);
          break;
        }
      }
    });

    const sheetDoc = new DOMParser().parseFromString(
      await sheet1File.async("text"),
      "application/xml",
    );
    const cells = getAllElementsByLocalName(sheetDoc, "c");
    for (const cell of cells) {
      const vmAttr = cell.getAttribute("vm");
      const refAttr = cell.getAttribute("r");
      if (!vmAttr || !refAttr) continue;
      const vm = Number.parseInt(vmAttr, 10);
      const mediaPath = vmToMedia.get(vm);
      const pos = parseCellRef(refAttr);
      if (mediaPath && pos) {
        await addImage(pos.row, pos.col, mediaPath);
      }
    }
  }

  // Sort images on each row by column index left-to-right
  imagesByRow.forEach((list, row) => {
    list.sort((a, b) => a.col - b.col);
    imagesByRow.set(row, list);
  });

  return imagesByRow;
}

function normalizeHeader(h: string): string {
  return h
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function matchColumnKey(header: string): string | null {
  const n = normalizeHeader(header);
  if (!n) return null;
  if (n.includes("ten san pham") || n === "name" || n === "product name") return "name";
  if (n.includes("danh muc") || n === "category" || n === "categoryid" || n === "category id")
    return "category";
  if (n.includes("mo ta") || n === "description") return "description";
  if (n.includes("gia ban") || n.includes("gia goc") || n === "price" || n === "originalprice")
    return "price";
  if (n.includes("ton kho") || n.includes("so luong") || n === "stock" || n === "stockquantity")
    return "stock";
  if (n.includes("ma sku") || n === "sku") return "sku";
  const tierNameMatch = /^(?:ten phan loai|phan loai)\s*(\d+)$|^tier\s*(\d+)\s*name$/.exec(n);
  if (tierNameMatch) {
    const idx = tierNameMatch[1] || tierNameMatch[2];
    return `tierName:${idx}`;
  }
  const tierValMatch = /^(?:gia tri phan loai|gia tri)\s*(\d+)$|^tier\s*(\d+)\s*value$/.exec(n);
  if (tierValMatch) {
    const idx = tierValMatch[1] || tierValMatch[2];
    return `tierValue:${idx}`;
  }
  if (n.includes("hinh anh") || n.includes("anh san pham") || n.includes("image"))
    return "image";
  return null;
}

function parseNumberValue(raw: unknown): number {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  const cleaned = String(raw ?? "")
    .replace(/[^\d.-]/g, "")
    .trim();
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

function resolveCategory(
  rawCategory: string,
  categories: CategoryItem[],
): { categoryId: number; categoryName: string; matched: boolean } {
  const trimmed = rawCategory.trim();
  if (categories.length === 0) {
    const asNum = Number.parseInt(trimmed, 10);
    return {
      categoryId: Number.isFinite(asNum) && asNum > 0 ? asNum : 1,
      categoryName: trimmed || "Mặc định",
      matched: Boolean(trimmed),
    };
  }

  const num = Number.parseInt(trimmed, 10);
  if (Number.isFinite(num) && String(num) === trimmed) {
    const foundById = categories.find((c) => c.id === num);
    if (foundById) {
      return { categoryId: foundById.id, categoryName: foundById.name, matched: true };
    }
  }

  const normInput = normalizeHeader(trimmed);
  if (normInput) {
    const exact = categories.find(
      (c) => normalizeHeader(c.name) === normInput || normalizeHeader(c.slug) === normInput,
    );
    if (exact) {
      return { categoryId: exact.id, categoryName: exact.name, matched: true };
    }
    const partial = categories.find(
      (c) =>
        normalizeHeader(c.name).includes(normInput) ||
        normInput.includes(normalizeHeader(c.name)),
    );
    if (partial) {
      return { categoryId: partial.id, categoryName: partial.name, matched: true };
    }
  }

  return {
    categoryId: categories[0].id,
    categoryName: categories[0].name,
    matched: false,
  };
}

function sanitizeSkuPart(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toUpperCase()
    .slice(0, 14);
}

/**
 * Đọc file Excel (.xlsx) và gom nhóm thành danh sách sản phẩm sẵn sàng nhập lên Backend,
 * bao gồm ảnh nhúng trong Excel (Blob) và link ảnh URL nếu có.
 */
async function readFileAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  if (typeof file.arrayBuffer === "function") {
    return file.arrayBuffer();
  }
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error ?? new Error("Không thể đọc file"));
    reader.readAsArrayBuffer(file);
  });
}

export async function parseProductExcelFile(
  file: File,
  categories: CategoryItem[],
): Promise<ParsedExcelProduct[]> {
  const arrayBuffer = await readFileAsArrayBuffer(file);
  const workbook = XLSX.read(arrayBuffer, { type: "array" });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error("File Excel không có sheet dữ liệu nào.");
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rawMatrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: "",
    blankrows: false,
  });

  if (rawMatrix.length < 2) {
    throw new Error("File Excel chưa có dòng dữ liệu sản phẩm nào (cần ít nhất 1 dòng tiêu đề và 1 dòng sản phẩm).");
  }

  // Locate header row (first row containing "Tên sản phẩm" or "name")
  let headerRowIdx = 0;
  for (let i = 0; i < Math.min(rawMatrix.length, 5); i++) {
    const row = rawMatrix[i] ?? [];
    if (row.some((cell) => matchColumnKey(String(cell ?? "")) === "name")) {
      headerRowIdx = i;
      break;
    }
  }

  const headerRow = rawMatrix[headerRowIdx] ?? [];
  const colMap: Record<string, number> = {};
  headerRow.forEach((cell, colIdx) => {
    const key = matchColumnKey(String(cell ?? ""));
    if (key && colMap[key] == null) {
      colMap[key] = colIdx;
    }
  });

  if (colMap.name == null) {
    throw new Error("Không tìm thấy cột 'Tên sản phẩm *' trong file Excel. Vui lòng tải file mẫu để đúng định dạng.");
  }

  // Extract embedded images mapped by 0-based Excel row index
  let imagesByRow = new Map<number, ExtractedExcelImage[]>();
  if (file.name.toLowerCase().endsWith(".xlsx")) {
    try {
      imagesByRow = await extractEmbeddedImagesFromXlsx(arrayBuffer);
    } catch {
      // Fallback safely if zip/drawing XML is malformed
    }
  }

  // Map worksheet cell coordinates (because XLSX blankrows:false might skip empty rows)
  // Re-read using range to map actual 0-based Excel row index reliably
  const ref = sheet["!ref"];
  const range = ref ? XLSX.utils.decode_range(ref) : { s: { r: 0, c: 0 }, e: { r: rawMatrix.length - 1, c: 12 } };

  const tierIndexSet = new Set<number>();
  Object.keys(colMap).forEach((k) => {
    const m = /^tier(?:Name|Value):(\d+)$/.exec(k);
    if (m) tierIndexSet.add(Number.parseInt(m[1], 10));
  });
  const tierIndices = Array.from(tierIndexSet).sort((a, b) => a - b);

  interface RawParsedRow {
    excelRow0: number;
    name: string;
    category: string;
    description: string;
    price: number;
    stock: number;
    sku: string;
    tiers: Record<number, { name: string; value: string }>;
    imageText: string;
    embeddedImages: ExtractedExcelImage[];
  }

  const parsedRows: RawParsedRow[] = [];
  for (let r = range.s.r + headerRowIdx + 1; r <= range.e.r; r++) {
    const getCell = (colIdx: number | undefined): string => {
      if (colIdx == null) return "";
      const addr = XLSX.utils.encode_cell({ r, c: colIdx });
      const cell = sheet[addr];
      return cell && cell.v != null ? String(cell.v).trim() : "";
    };

    const name = getCell(colMap.name);
    const price = parseNumberValue(getCell(colMap.price));
    const stock = Math.max(0, Math.floor(parseNumberValue(getCell(colMap.stock))));
    const embeddedImages = imagesByRow.get(r) ?? [];

    // Skip completely empty rows
    if (!name && price === 0 && embeddedImages.length === 0) continue;

    const rowTiers: Record<number, { name: string; value: string }> = {};
    for (const tIdx of tierIndices) {
      rowTiers[tIdx] = {
        name: getCell(colMap[`tierName:${tIdx}`]),
        value: getCell(colMap[`tierValue:${tIdx}`]),
      };
    }

    parsedRows.push({
      excelRow0: r,
      name,
      category: getCell(colMap.category),
      description: getCell(colMap.description),
      price,
      stock,
      sku: getCell(colMap.sku),
      tiers: rowTiers,
      imageText: getCell(colMap.image),
      embeddedImages,
    });
  }

  if (parsedRows.length === 0) {
    throw new Error("Không tìm thấy dòng sản phẩm hợp lệ nào trong file Excel.");
  }

  // Group rows with identical product name into one SPU with multiple SKU variants
  const grouped = new Map<string, RawParsedRow[]>();
  parsedRows.forEach((row, idx) => {
    const key = row.name ? row.name.toLowerCase() : `__row_${idx}`;
    const list = grouped.get(key) ?? [];
    list.push(row);
    grouped.set(key, list);
  });

  const products: ParsedExcelProduct[] = [];
  let groupIdx = 0;

  grouped.forEach((rows) => {
    groupIdx++;
    const first = rows[0];
    const warnings: string[] = [];

    const name = first.name || `Sản phẩm Excel #${groupIdx}`;
    const cat = resolveCategory(first.category, categories);
    if (!cat.matched && first.category) {
      warnings.push(`Danh mục mới "${first.category}" sẽ được tự động tạo khi nhập lên web.`);
    } else if (!first.category) {
      warnings.push(`Chưa nhập danh mục, tạm dùng "${cat.categoryName}".`);
    }

    const tierConfigsMap = new Map<number, { name: string; options: string[] }>();
    for (const tIdx of tierIndices) {
      const tName = rows.find((r) => r.tiers[tIdx]?.name)?.tiers[tIdx]?.name || "";
      if (tName) {
        tierConfigsMap.set(tIdx, { name: tName, options: [] });
      }
    }

    const variants: CreateProductVariantDto[] = rows.map((r, vIdx) => {
      const attributes: Record<string, string> = {};
      const variantNameParts: string[] = [];

      tierIndices.forEach((tIdx) => {
        const cfg = tierConfigsMap.get(tIdx);
        if (!cfg) return;
        const rawVal = r.tiers[tIdx]?.value || "";
        const val = rawVal || (tIdx === tierIndices[0] ? `Loại ${vIdx + 1}` : "");
        if (!val) return;
        if (!cfg.options.includes(val)) cfg.options.push(val);
        attributes[cfg.name] = val;
        variantNameParts.push(val);
      });

      const variantName = variantNameParts.join(", ") || "Mặc định";
      const safeSku =
        r.sku ||
        `${sanitizeSkuPart(name) || "SP"}-${groupIdx}-${vIdx + 1}-${Date.now().toString().slice(-4)}`;

      const safePrice = r.price >= 1000 ? r.price : 100000;
      if (r.price < 1000) {
        warnings.push(`Dòng ${r.excelRow0 + 1}: Giá bán < 1.000đ, tự động đặt 100.000đ.`);
      }

      return {
        sku: safeSku,
        variantName,
        attributes: Object.keys(attributes).length > 0 ? attributes : undefined,
        originalPrice: safePrice,
        stockQuantity: r.stock > 0 ? r.stock : 10,
        status: "ACTIVE",
      };
    });

    const tierVariationConfigs: TierVariationConfig[] = [];
    tierConfigsMap.forEach((cfg) => {
      if (cfg.options.length > 0) {
        tierVariationConfigs.push(cfg);
      }
    });

    const imageBlobs: Blob[] = [];
    const imageUrls: string[] = [];
    const previewUrls: string[] = [];

    for (const r of rows) {
      for (const img of r.embeddedImages) {
        if (imageBlobs.length < 9) {
          imageBlobs.push(img.blob);
          previewUrls.push(img.previewUrl);
        }
      }
      if (r.imageText) {
        const urls = r.imageText
          .split(/[\n,;]+/)
          .map((u) => u.trim())
          .filter((u) => /^https?:\/\//i.test(u));
        for (const u of urls) {
          if (!imageUrls.includes(u)) {
            imageUrls.push(u);
            if (previewUrls.length < 9) previewUrls.push(u);
          }
        }
      }
    }

    if (imageBlobs.length === 0 && imageUrls.length === 0) {
      warnings.push("Chưa có ảnh nhúng hoặc URL ảnh trong file Excel.");
    }

    const description =
      first.description ||
      `${name} - Sản phẩm nhập hàng loạt từ Excel trên Vibe Mart.`;

    products.push({
      id: `excel-prod-${groupIdx}-${first.excelRow0}`,
      rowNumbers: rows.map((r) => r.excelRow0 + 1),
      name,
      categoryId: cat.categoryId,
      categoryName: cat.matched ? cat.categoryName : (first.category || cat.categoryName),
      rawCategoryInput: first.category,
      categoryMatched: cat.matched,
      description,
      tierVariationConfigs,
      variants,
      imageBlobs,
      imageUrls,
      previewUrls,
      status: "pending",
      warnings,
    });
  });

  return products;
}

export function buildCreateProductPayload(item: ParsedExcelProduct): CreateProductPayload {
  return {
    categoryId: item.categoryId,
    name: item.name,
    description: item.description,
    imageUrl: item.imageUrls[0] || undefined,
    imageUrls: item.imageUrls.length > 0 ? item.imageUrls : undefined,
    tierVariationConfigs: item.tierVariationConfigs,
    variants: item.variants,
  };
}

/**
 * Tạo và tải xuống file Excel mẫu (.xlsx) có hướng dẫn rõ ràng để người bán chèn ảnh trực tiếp vào cột Hình ảnh.
 */
export function downloadProductExcelTemplate(categories: CategoryItem[]): void {
  const headers = [
    "Tên sản phẩm *",
    "Danh mục (ID hoặc Tên) *",
    "Mô tả",
    "Giá bán (VNĐ) *",
    "Tồn kho *",
    "Mã SKU",
    "Tên phân loại 1",
    "Giá trị phân loại 1",
    "Tên phân loại 2",
    "Giá trị phân loại 2",
    "Hình ảnh (Chèn ảnh vào ô hoặc dán URL)",
  ];

  const defaultCat = categories[0]?.name || "1";
  const sampleRows = [
    [
      "Tai Nghe Bluetooth Chụp Tai ANC Pro",
      defaultCat,
      "Chống ồn chủ động ANC, pin 40 giờ, kết nối Bluetooth 5.3 ổn định.",
      890000,
      50,
      "TN-ANC-DEN",
      "Màu sắc",
      "Đen Nhám",
      "",
      "",
      "(Chèn trực tiếp ảnh sản phẩm vào ô này trong Excel)",
    ],
    [
      "Tai Nghe Bluetooth Chụp Tai ANC Pro",
      defaultCat,
      "Chống ồn chủ động ANC, pin 40 giờ, kết nối Bluetooth 5.3 ổn định.",
      890000,
      35,
      "TN-ANC-TRANG",
      "Màu sắc",
      "Trắng Sữa",
      "",
      "",
      "",
    ],
    [
      "Áo Khoác Gió Thể Thao Chống Nước",
      categories[1]?.name || defaultCat,
      "Chất liệu dù 2 lớp thoáng khí, chống nước nhẹ, phù hợp chạy bộ và đi phượt.",
      249000,
      100,
      "AK-THE-THAO-L",
      "Kích cỡ",
      "Size L",
      "",
      "",
      "(Hoặc dán URL https://... nếu không chèn ảnh file)",
    ],
  ];

  const wsData = [headers, ...sampleRows];
  const ws = XLSXStyle.utils.aoa_to_sheet(wsData);

  ws["!cols"] = [
    { wch: 34 },
    { wch: 24 },
    { wch: 42 },
    { wch: 16 },
    { wch: 12 },
    { wch: 18 },
    { wch: 18 },
    { wch: 20 },
    { wch: 18 },
    { wch: 20 },
    { wch: 38 },
  ];

  ws["!rows"] = [{ hpt: 28 }, { hpt: 60 }, { hpt: 60 }, { hpt: 60 }];

  // Style header row
  for (let c = 0; c < headers.length; c++) {
    const addr = XLSXStyle.utils.encode_cell({ r: 0, c });
    if (ws[addr]) {
      ws[addr].s = {
        font: { bold: true, color: { rgb: "FFFFFF" } },
        fill: { fgColor: { rgb: "0F766E" } },
        alignment: { vertical: "center", horizontal: "center", wrapText: true },
      };
    }
  }

  const wb = XLSXStyle.utils.book_new();
  XLSXStyle.utils.book_append_sheet(wb, ws, "SanPham");

  if (categories.length > 0) {
    const catSheetData = [
      ["ID Danh mục", "Tên Danh mục", "Slug"],
      ...categories.map((c) => [c.id, c.name, c.slug]),
    ];
    const catWs = XLSXStyle.utils.aoa_to_sheet(catSheetData);
    catWs["!cols"] = [{ wch: 14 }, { wch: 32 }, { wch: 28 }];
    XLSXStyle.utils.book_append_sheet(wb, catWs, "DanhMucHopLe");
  }

  XLSXStyle.writeFile(wb, "mau-nhap-san-pham-vibemart.xlsx");
}
