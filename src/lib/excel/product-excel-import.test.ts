import { describe, expect, it, vi, beforeEach } from "vitest";
import JSZip from "jszip";
import * as XLSX from "xlsx";
import { parseProductExcelFile } from "./product-excel-import";

describe("parseProductExcelFile", () => {
  beforeEach(() => {
    if (!globalThis.URL.createObjectURL) {
      globalThis.URL.createObjectURL = vi.fn(() => "blob:mock-preview");
    }
    if (!globalThis.URL.revokeObjectURL) {
      globalThis.URL.revokeObjectURL = vi.fn();
    }
  });

  it("extracts product rows and embedded images from an xlsx archive", async () => {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([
      [
        "Tên sản phẩm *",
        "Danh mục (ID hoặc Tên) *",
        "Mô tả",
        "Giá bán (VNĐ) *",
        "Tồn kho *",
        "Mã SKU",
        "Tên phân loại 1",
        "Giá trị phân loại 1",
      ],
      [
        "Bàn Phím Cơ Excel Test",
        "Phụ kiện",
        "Bàn phím cơ không dây 75%",
        990000,
        25,
        "BP-EXCEL-01",
        "Màu sắc",
        "Đen",
      ],
      [
        "Bàn Phím Cơ Excel Test",
        "Phụ kiện",
        "Bàn phím cơ không dây 75%",
        1050000,
        15,
        "BP-EXCEL-02",
        "Màu sắc",
        "Trắng",
      ],
    ]);
    XLSX.utils.book_append_sheet(wb, ws, "SanPham");

    const baseBuffer = XLSX.write(wb, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
    const zip = await JSZip.loadAsync(baseBuffer);

    // Inject drawing rels, drawing1.xml (row 1 = second row), and a 1x1 PNG in xl/media/image1.png
    zip.file(
      "xl/worksheets/_rels/sheet1.xml.rels",
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
      <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
        <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/>
      </Relationships>`,
    );
    zip.file(
      "xl/drawings/_rels/drawing1.xml.rels",
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
      <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
        <Relationship Id="rIdImg1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image1.png"/>
      </Relationships>`,
    );
    zip.file(
      "xl/drawings/drawing1.xml",
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
      <xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing"
                xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
                xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
        <xdr:twoCellAnchor>
          <xdr:from><xdr:col>10</xdr:col><xdr:row>1</xdr:row></xdr:from>
          <xdr:to><xdr:col>11</xdr:col><xdr:row>2</xdr:row></xdr:to>
          <xdr:pic>
            <xdr:blipFill><a:blip r:embed="rIdImg1"/></xdr:blipFill>
          </xdr:pic>
        </xdr:twoCellAnchor>
      </xdr:wsDr>`,
    );
    const pngBytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
    zip.file("xl/media/image1.png", pngBytes);

    const finalBuf = await zip.generateAsync({ type: "arraybuffer" });
    const file = new File([finalBuf], "products.xlsx", {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    const parsed = await parseProductExcelFile(file, [
      { id: 1, name: "Điện thoại", slug: "dien-thoai" },
      { id: 5, name: "Phụ kiện", slug: "phu-kien" },
    ]);

    expect(parsed).toHaveLength(1);
    expect(parsed[0].name).toBe("Bàn Phím Cơ Excel Test");
    expect(parsed[0].categoryId).toBe(5);
    expect(parsed[0].variants).toHaveLength(2);
    expect(parsed[0].variants[0].sku).toBe("BP-EXCEL-01");
    expect(parsed[0].variants[1].originalPrice).toBe(1050000);
    expect(parsed[0].imageBlobs).toHaveLength(1);
    expect(parsed[0].imageBlobs[0].type).toBe("image/png");
  });
});
