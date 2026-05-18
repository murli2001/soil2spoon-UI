package com.soil2spoon.service;

import com.soil2spoon.domain.Order;
import com.soil2spoon.domain.OrderItem;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Generates a simple order invoice PDF (line items, totals, ship-to, payment).
 * Uses ASCII-safe text for Helvetica compatibility.
 */
@Service
public class OrderInvoicePdfService {

    private static final ZoneId REPORT_ZONE = ZoneId.of("Asia/Kolkata");
    private static final DateTimeFormatter ORDER_DATE_FMT =
            DateTimeFormatter.ofPattern("dd MMM yyyy, HH:mm", Locale.ENGLISH).withZone(REPORT_ZONE);

    private static final float MARGIN = 48;
    private static final float ROW = 13;

    public byte[] buildPdf(Order order) throws IOException {
        try (PDDocument doc = new PDDocument();
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PDPage page = new PDPage(PDRectangle.A4);
            doc.addPage(page);
            float pageW = page.getMediaBox().getWidth();
            float y = page.getMediaBox().getHeight() - MARGIN;

            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                cs.setNonStrokingColor(0, 0, 0);

                cs.setFont(PDType1Font.HELVETICA_BOLD, 18);
                y = drawRow(cs, MARGIN, y, "Soil2Spoon - Invoice");

                cs.setFont(PDType1Font.HELVETICA, 10);
                y -= ROW;
                String orderId = order.getId() != null ? order.getId().toString() : "-";
                y = drawRow(cs, MARGIN, y, "Order #: " + orderId);

                Instant when = order.getOrderDate();
                String whenStr = when != null ? ORDER_DATE_FMT.format(when) : "-";
                y = drawRow(cs, MARGIN, y, "Ordered on: " + whenStr);

                String status = order.getStatus() != null ? order.getStatus().name() : "-";
                y = drawRow(cs, MARGIN, y, "Status: " + status);

                y -= ROW;
                cs.setFont(PDType1Font.HELVETICA_OBLIQUE, 9);
                y = drawRow(cs, MARGIN, y, "This document is a purchase record for your order.");

                y -= ROW * 2;
                cs.setFont(PDType1Font.HELVETICA_BOLD, 11);
                y = drawRow(cs, MARGIN, y, "Deliver to");

                cs.setFont(PDType1Font.HELVETICA, 10);
                y = emitAddress(cs, MARGIN, pageW, y, order);

                y -= ROW * 2;
                y = emitLineItems(cs, pageW, y, order);

                y -= ROW * 2;
                y = emitTotalsAndPayment(cs, pageW, y, order);
            }

            doc.save(out);
            return out.toByteArray();
        }
    }

    private static float emitTotalsAndPayment(PDPageContentStream cs, float pageW, float y, Order order)
            throws IOException {
        List<OrderItem> items = order.getItems() != null ? order.getItems() : List.of();
        int derivedLineSum = 0;
        for (OrderItem oi : items) {
            int q = oi.getQuantity() != null ? oi.getQuantity() : 0;
            int p = oi.getPriceAtOrder() != null ? oi.getPriceAtOrder() : 0;
            derivedLineSum += p * q;
        }

        Integer snapSub = order.getItemsSubtotalAfterCatalog();
        int itemsAfterCatalog = snapSub != null ? snapSub : derivedLineSum;
        Integer couponDiscObj = order.getCouponDiscountAmount();
        int couponDisc = nz(couponDiscObj);
        Integer shippingObj = order.getShippingAmount();
        Integer marketplaceObj = order.getMarketplaceFeeAmount();
        Integer taxAmtObj = order.getTaxAmount();
        int shipping = nz(shippingObj);
        int marketplace = nz(marketplaceObj);
        int taxAmt = nz(taxAmtObj);
        Integer pctObj = order.getTaxPercentSnapshot();
        int pct = nz(pctObj);

        float xLabel = pageW - MARGIN - 238;
        float xVal = pageW - MARGIN;

        cs.setFont(PDType1Font.HELVETICA, 10);
        y = drawRowRight(cs, xLabel, xVal, y, "Items (after catalog):", "Rs. " + formatInr(itemsAfterCatalog));

        String promoLabel = (order.getAppliedCouponCode() != null && !order.getAppliedCouponCode().isBlank())
                ? "Promotion (" + order.getAppliedCouponCode() + "):"
                : "Promotion:";
        String promoVal =
                (couponDiscObj != null && couponDisc > 0) ? ("- Rs. " + formatInr(couponDisc)) : "-";
        y = drawRowRight(cs, xLabel, xVal, y, promoLabel, promoVal);

        String shipVal = shippingObj == null ? "-" : ("Rs. " + formatInr(shipping));
        y = drawRowRight(cs, xLabel, xVal, y, "Shipping:", shipVal);

        String mpVal = marketplaceObj == null ? "-" : ("Rs. " + formatInr(marketplace));
        y = drawRowRight(cs, xLabel, xVal, y, "Marketplace fee:", mpVal);

        int preTaxEff = Math.max(0, itemsAfterCatalog - couponDisc + shipping + marketplace);
        String taxLabel = pctObj != null && pct > 0 ? "Tax on items (blended ~" + pct + "%):" : "Tax on items:";
        String taxVal = taxAmtObj == null ? "-" : ("Rs. " + formatInr(taxAmt));
        y = drawRowRight(cs, xLabel, xVal, y, taxLabel, taxVal);

        int totalStored = nz(order.getTotalAmount());
        if (totalStored <= 0) {
            totalStored = Math.max(0, preTaxEff + taxAmt);
        }

        cs.setFont(PDType1Font.HELVETICA_BOLD, 11);
        y -= ROW / 3;
        y = drawRowRight(cs, xLabel, xVal, y, "Grand total:", "Rs. " + formatInr(totalStored));

        y -= ROW * 2;
        cs.setFont(PDType1Font.HELVETICA, 10);
        String pay = describePayment(order.getPaymentMethod());
        y = drawRow(cs, MARGIN, y, "Payment: " + pay);

        return y;
    }

    private static int nz(Integer i) {
        return i != null ? i : 0;
    }

    private static String describePayment(String code) {
        if (code == null || code.isBlank()) {
            return "-";
        }
        return switch (code) {
            case "COD" -> "Cash on Delivery (COD)";
            case "CARD" -> "Credit / Debit Card";
            case "UPI" -> "UPI";
            case "NETBANKING" -> "Net Banking";
            default -> code;
        };
    }

    private static float emitLineItems(PDPageContentStream cs, float pageW, float y, Order order)
            throws IOException {
        float xDesc = MARGIN;
        // Right edges for numeric columns so wide values (e.g. "1,23,456") do not overlap.
        float xQtyRight = pageW - MARGIN - 158;
        float xRateRight = pageW - MARGIN - 82;
        float xAmtRight = pageW - MARGIN;

        cs.setFont(PDType1Font.HELVETICA_BOLD, 10);
        drawCell(cs, xDesc, y, "Description");
        drawCellRight(cs, xQtyRight, y, "Qty");
        drawCellRight(cs, xRateRight, y, "Rate");
        drawCellRight(cs, xAmtRight, y, "Amount");
        y -= ROW / 2;
        hLine(cs, MARGIN, pageW - MARGIN, y + ROW * 0.35f);
        y -= ROW;

        List<OrderItem> items = order.getItems() != null ? order.getItems() : List.of();
        cs.setFont(PDType1Font.HELVETICA, 10);
        if (items.isEmpty()) {
            return drawRow(cs, xDesc, y, "(No line items)");
        }

        float descWidth = xQtyRight - xDesc - 12 - 28;
        int maxChars = estimateCharsPerLine(descWidth, 10);

        for (OrderItem oi : items) {
            String rawName = oi.getProduct() != null ? oi.getProduct().getName() : null;
            String name = (rawName != null && !rawName.isBlank()) ? rawName : "-";
            Integer mrpShot = oi.getMrpAtOrder();
            Integer catShot = oi.getCatalogDiscountPercentAtOrder();

            List<String> lines = new ArrayList<>(wrapText(asciiSafe(name), maxChars));
            if (lines.isEmpty()) {
                lines = new ArrayList<>(List.of("-"));
            }
            String mrpNote;
            if (mrpShot != null && mrpShot > 0) {
                mrpNote = "MRP Rs. "
                        + formatInr(mrpShot)
                        + (catShot != null && catShot > 0 ? " (-" + catShot + "% catalog)" : "");
            } else {
                mrpNote = "MRP: -";
            }
            lines.addAll(wrapText(asciiSafe(mrpNote), maxChars));

            int q = oi.getQuantity() != null ? oi.getQuantity() : 0;
            Integer pObj = oi.getPriceAtOrder();
            int p = pObj != null ? pObj : 0;
            String rateStr = pObj == null ? "-" : formatInr(p);
            String amtStr = (pObj == null || q == 0) ? "-" : formatInr(p * q);

            for (int i = 0; i < lines.size(); i++) {
                drawCell(cs, xDesc, y, lines.get(i));
                if (i == 0) {
                    drawCellRight(cs, xQtyRight, y, q > 0 ? String.valueOf(q) : "-");
                    drawCellRight(cs, xRateRight, y, rateStr);
                    drawCellRight(cs, xAmtRight, y, amtStr);
                }
                y -= ROW;
            }
            y -= 3;
        }

        hLine(cs, MARGIN, pageW - MARGIN, y + ROW * 0.7f);
        return y;
    }

    private static float emitAddress(PDPageContentStream cs, float margin, float pageW, float y, Order order)
            throws IOException {
        int maxChars = estimateCharsPerLine(pageW - 2 * margin, 10);
        String cityLine = joinParts(order.getShippingCity(), order.getShippingState(), order.getShippingPincode());

        String[] pieces = {
                dashIfBlank(order.getShippingName()),
                dashIfBlank(order.getShippingPhone()),
                dashIfBlank(order.getShippingAddressLine1()),
                dashIfBlank(order.getShippingAddressLine2()),
                cityLine.isBlank() ? "-" : cityLine.trim(),
        };
        for (String piece : pieces) {
            for (String ln : wrapText(asciiSafe(piece), maxChars)) {
                y = drawRow(cs, margin, y, ln);
            }
        }
        return y;
    }

    private static String dashIfBlank(String s) {
        if (s == null || s.isBlank()) {
            return "-";
        }
        return s.trim();
    }

    private static String joinParts(String... parts) {
        StringBuilder b = new StringBuilder();
        for (String p : parts) {
            if (p == null || p.isBlank()) {
                continue;
            }
            if (b.length() > 0) {
                b.append(", ");
            }
            b.append(p.trim());
        }
        return b.toString();
    }

    private static String formatInr(int amount) {
        return String.format(Locale.ENGLISH, "%,d", amount);
    }

    private static int estimateCharsPerLine(float widthPt, float fontSize) {
        return Math.max(12, (int) (widthPt / (fontSize * 0.48f)));
    }

    private static List<String> wrapText(String s, int maxChars) {
        List<String> out = new ArrayList<>();
        String t = s.replace('\t', ' ').trim();
        if (t.isEmpty()) {
            return out;
        }
        while (!t.isEmpty()) {
            if (t.length() <= maxChars) {
                out.add(t);
                break;
            }
            int cut = t.lastIndexOf(' ', maxChars);
            if (cut <= 0) {
                cut = maxChars;
            }
            out.add(t.substring(0, cut).trim());
            t = t.substring(cut).trim();
        }
        return out;
    }

    private static String asciiSafe(String s) {
        if (s == null) {
            return "";
        }
        StringBuilder b = new StringBuilder(s.length());
        for (char c : s.toCharArray()) {
            if (c >= 32 && c < 127) {
                b.append(c);
            } else if (Character.isWhitespace(c)) {
                b.append(' ');
            } else {
                b.append('?');
            }
        }
        return b.toString().replaceAll("\\s+", " ").trim();
    }

    private static float drawRow(PDPageContentStream cs, float x, float y, String text) throws IOException {
        drawCell(cs, x, y, text);
        return y - ROW;
    }

    private static float drawRowRight(PDPageContentStream cs, float xLab, float xVal, float y, String lab, String val)
            throws IOException {
        drawCell(cs, xLab, y, lab);
        drawCell(cs, xVal - estimateTextWidth(val), y, val);
        return y - ROW;
    }

    private static float estimateTextWidth(String text) {
        return text.length() * 5.9f;
    }

    private static void drawCell(PDPageContentStream cs, float x, float y, String raw) throws IOException {
        cs.beginText();
        cs.newLineAtOffset(x, y);
        cs.showText(sanitizePdfText(raw != null && !raw.isBlank() ? raw : " "));
        cs.endText();
    }

    /** Draw text right-aligned so its right edge sits at {@code rightX}. */
    private static void drawCellRight(PDPageContentStream cs, float rightX, float y, String raw) throws IOException {
        String text = raw != null && !raw.isBlank() ? raw : " ";
        float leftX = rightX - estimateTextWidth(text);
        drawCell(cs, leftX, y, text);
    }

    private static void hLine(PDPageContentStream cs, float x1, float x2, float y) throws IOException {
        cs.setStrokingColor(0.55f, 0.55f, 0.55f);
        cs.setLineWidth(0.6f);
        cs.moveTo(x1, y);
        cs.lineTo(x2, y);
        cs.stroke();
        cs.setStrokingColor(0f, 0f, 0f);
    }

    private static String sanitizePdfText(String s) {
        return s.replace("\\", "\\\\")
                .replace("(", "\\(")
                .replace(")", "\\)")
                .replace('\r', ' ')
                .replace('\n', ' ');
    }
}
