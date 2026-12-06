"use client";

import { ArrowRight, ClipboardCheck, FileText, RotateCcw, ScanLine, ShieldCheck } from "lucide-react";
import { useState } from "react";

type Review = "uncompared" | "held" | "returned" | "approved";

const stage = {
  uncompared: { status: "Awaiting comparison", detail: "Compare the invoice against the purchase order and the approved freight rule.", current: 0 },
  held: { status: "Held for controller review", detail: "Quantity and base price match. The freight surcharge is 2.8%, above the 2.0% limit.", current: 1 },
  returned: { status: "Returned to the exception queue", detail: "The simulated invoice remains on hold. Request a corrected invoice or supporting evidence.", current: 2 },
  approved: { status: "Exception approval recorded in the preview", detail: "The sample receipt records the reviewer’s approval and the freight variance. A ledger posting would require separate authorization.", current: 2 },
} as const;

export function DriveInvoicePreview() {
  const [review, setReview] = useState<Review>("uncompared");
  const current = stage[review];

  return (
    <section className="ed-wrap pd-drive-preview" id="invoice-preview" aria-labelledby="drive-preview-heading">
      <div className="pd-drive-preview-head">
        <div>
          <p className="pd-context-label">Drive product concept</p>
          <h2 id="drive-preview-heading">Review an invoice outside policy.</h2>
        </div>
        <p>Illustrative workflow · Synthetic data</p>
      </div>
      <ol className="pd-drive-preview-steps" aria-label="Invoice review progress">
        {[{ label: "Read the invoice", Icon: ScanLine }, { label: "Apply the rule", Icon: ShieldCheck }, { label: "Record the decision", Icon: ClipboardCheck }].map(({ label, Icon }, index) => (
          <li key={label} aria-current={index === current.current ? "step" : undefined}>
            <Icon size={19} strokeWidth={1.6} aria-hidden="true" /> {label}
          </li>
        ))}
      </ol>
      <div className="pd-drive-preview-work">
        <div className="pd-drive-invoice">
          <h3><FileText size={20} strokeWidth={1.6} aria-hidden="true" /> Supplier invoice</h3>
          <dl>
            <div><dt>Quantity</dt><dd>120 items</dd></div>
            <div><dt>Base subtotal</dt><dd>₹1,42,500</dd></div>
            <div><dt>Freight surcharge</dt><dd>₹3,990</dd></div>
            <div><dt>Invoice total</dt><dd>₹1,46,490</dd></div>
          </dl>
        </div>
        <div className="pd-drive-invoice pd-drive-rules">
          <h3><ShieldCheck size={20} strokeWidth={1.6} aria-hidden="true" /> Purchase order and policy</h3>
          <dl>
            <div><dt>Authorized quantity</dt><dd>120 items</dd></div>
            <div><dt>Approved base subtotal</dt><dd>₹1,42,500</dd></div>
            <div><dt>Freight review threshold</dt><dd>2.0%</dd></div>
          </dl>
          <p>The controller reviews freight over 2.0% of the base subtotal.</p>
        </div>
        <div className="pd-drive-gate">
          <div className="pd-drive-status" role="status" aria-live="polite" aria-atomic="true">
            <h3>{current.status}</h3>
            <p>{current.detail}</p>
          </div>
          <div className="pd-drive-controls">
            {review === "uncompared" && (
              <button type="button" className="ed-btn" onClick={() => setReview("held")}>
                Compare invoice and purchase order <ArrowRight size={16} aria-hidden="true" />
              </button>
            )}
            {review === "held" && (
              <>
                <button type="button" className="ed-btn" onClick={() => setReview("approved")}>Approve this variance</button>
                <button type="button" className="pd-quiet-button" onClick={() => setReview("returned")}>Keep invoice on hold</button>
              </>
            )}
            {review !== "uncompared" && (
              <button type="button" className="pd-quiet-button" onClick={() => setReview("uncompared")}><RotateCcw size={15} aria-hidden="true" /> Reset example</button>
            )}
          </div>
        </div>
      </div>
      <noscript><p className="pd-commitment-static">The invoice matches the 120-item purchase order. Freight is 2.8% of the subtotal. The 2.0% threshold sends the variance to a controller.</p></noscript>
    </section>
  );
}
