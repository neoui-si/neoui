"use client";

import { BentoFinance } from "@/components/neo/bento-finance";

const history = [
  62620, 64930, 67360, 71110, 74560, 76630, 75760, 76090, 78250, 80650, 83890, 85960, 87460, 85900, 87070, 85000, 86350, 84190, 80860, 84520, 87520, 86320, 83200, 85840, 88120, 85810, 88420, 91210, 92020, 90580, 87550, 84550,
  84370, 86290, 87580, 85780, 88270, 85270, 86380, 84219.4,
];

export default function BentoFinanceDemo() {
  return (
    <BentoFinance
      title="Money that keeps up with the crew."
      image="/assets/neo/bento/card.webp"
      limit={{ label: "Spend limit, per person", amount: 1500, period: "a month" }}
      balance={{ label: "Balance", amount: 84219.4, history }}
      teams={{
        label: "Spend by team",
        items: [
          { name: "Ops", spend: 5400 },
          { name: "Yard", spend: 3800 },
          { name: "Sales", spend: 2600 },
          { name: "Admin", spend: 1400 },
        ],
      }}
      latest={{
        label: "Latest",
        items: [
          { label: "Marine fuel", amount: -412 },
          { label: "Rope and tackle", amount: -86.5 },
          { label: "Harbour dues", amount: -240 },
          { label: "Invoice 2231", amount: 3180 },
        ],
      }}
    />
  );
}
