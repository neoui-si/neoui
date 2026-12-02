"use client";

import { PaymentsApp, type PaymentsAppInvoice, type PaymentsAppPayee, type PaymentsAppTransfer } from "@/components/neo/payments-app";
import { LookDemo } from "./_look-demo";

const accent = "#2457c5";

// Halden Joinery: a made-up workshop paying its suppliers and people, late November 2026.
const haldenPayees: PaymentsAppPayee[] = [
  { id: "oakline", name: "Oakline Timber", kind: "Supplier", favourite: true },
  { id: "jonas", name: "Jonas Rask", shortName: "Jonas R.", kind: "Person", favourite: true },
  { id: "hartley", name: "Hartley Van Hire", kind: "Supplier" },
  { id: "pennant", name: "Pennant Glass", kind: "Supplier" },
  { id: "cobb", name: "Cobb Fixings", kind: "Supplier" },
  { id: "rates", name: "West Rates", kind: "Council" },
];

const haldenTransfers: PaymentsAppTransfer[] = [
  { id: "t1", payeeId: "oakline", amount: 1312.8, date: "2026-11-27", reference: "Oak boards" },
  { id: "t2", payeeId: "jonas", amount: 640, date: "2026-11-26", reference: "Fitting" },
  { id: "t3", payeeId: "rates", amount: 2140, date: "2026-11-25", reference: "Business rates" },
  { id: "t4", payeeId: "hartley", amount: 218.4, date: "2026-11-23", reference: "Van, 3 days" },
  { id: "t5", payeeId: "oakline", amount: 884.1, date: "2026-11-20", reference: "Ash veneer" },
  { id: "t6", payeeId: "pennant", amount: 96, date: "2026-11-18", reference: "Cabinet glass" },
  { id: "t7", payeeId: "cobb", amount: 58.2, date: "2026-11-12", reference: "Hinges and screws" },
  { id: "t8", payeeId: "jonas", amount: 520, date: "2026-11-11", reference: "Stair fitting" },
];

const haldenInvoices: PaymentsAppInvoice[] = [
  { id: "i1", number: "INV-318", customer: "Marlow & Dene Architects", amount: 4280, due: "2026-11-24" },
  { id: "i2", number: "INV-321", customer: "Fenwick Row Bakery", amount: 1165.5, due: "2026-11-30" },
  { id: "i3", number: "INV-322", customer: "Priya Anand", amount: 2390, due: "2026-12-02" },
  { id: "i4", number: "INV-324", customer: "Saltings Primary School", amount: 3720, due: "2026-12-04" },
  { id: "i5", number: "INV-325", customer: "Tom Ellery", amount: 480, due: "2026-12-07" },
  { id: "i6", number: "INV-326", customer: "The Lantern Rooms", amount: 5940, due: "2026-12-11" },
  { id: "i7", number: "INV-327", customer: "Orchard Gate Surgery", amount: 1810, due: "2026-12-15" },
];

const haldenScheduled: PaymentsAppTransfer[] = [
  { id: "s1", payeeId: "jonas", amount: 640, date: "2026-12-03", reference: "Fitting" },
  { id: "s2", payeeId: "hartley", amount: 218.4, date: "2026-12-07", reference: "Van, 3 days" },
  { id: "s3", payeeId: "rates", amount: 2140, date: "2026-12-24", reference: "Business rates" },
];

const wait = () => new Promise<void>((resolve) => window.setTimeout(resolve, 900));

export default function PaymentsAppDemo() {
  return (
    <LookDemo initial="vivid" wide>
      {(look) => (
        <PaymentsApp
          look={look}
          accent={accent}
          business="Halden Joinery"
          balance={18624.43}
          today="2026-11-28"
          payees={haldenPayees}
          transfers={haldenTransfers}
          invoices={haldenInvoices}
          scheduled={haldenScheduled}
          onSend={wait}
        />
      )}
    </LookDemo>
  );
}
