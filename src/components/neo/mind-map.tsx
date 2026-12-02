"use client";

import { DiagramNode, DiagramStage, DiagramTitle, useDiagram, type DiagramLayout, type DiagramSurfaceProps, type DiagramWire } from "./diagram-stage";

/**
 * neo/ui: branches growing from one central idea. There are no boxes on the branches: each word
 * sits on its own line, heavy near the middle and fine at the tips, and each branch keeps one colour.
 * It grows outward on both sides, or down one side on a phone. `direction` does nothing here.
 */
export interface MindMapBranch {
  id: string;
  label: string;
  leaves: string[];
}
export interface MindMapProps extends DiagramSurfaceProps {
  idea: string;
  branches: MindMapBranch[];
  label: string;
}

const LEAF = 30;
const textWidth = (text: string, size: number) => text.length * size * 0.56 + 6;

function MindMap({ idea, branches, label, direction: _direction, corners, ...props }: MindMapProps) {
  const leaves = branches.reduce((sum, branch) => sum + branch.leaves.length, 0);
  const ending = `${branches.length} branches, ${leaves} ideas`;
  const diagram = useDiagram({
    initial: { values: { grown: -1, leafed: -1 }, text: idea },
    settled: { values: { grown: branches.length, leafed: branches.length }, step: `${branches.length}/${branches.length}`, text: ending },
    hold: 2800,
    script: async (run) => {
      await run.wait(450);
      for (const [index, branch] of branches.entries()) {
        const tone = `var(--diagram-${(index % 4) + 1})`;
        run.say(`${branch.label}: ${branch.leaves.length} ideas`, `${index + 1}/${branches.length}`);
        await run.beam(`main:${branch.id}`, { ms: 480, color: tone });
        run.set("grown", index);
        await run.wait(120);
        await Promise.all(branch.leaves.map((_, spot) => run.beam(`leaf:${branch.id}:${spot}`, { ms: 360, color: tone })));
        run.set("leafed", index);
        await run.wait(240);
      }
      run.say(ending, `${branches.length}/${branches.length}`);
    },
  });
  const small = diagram.narrow;
  const width = small ? 430 : 780;
  const spanOf = (branch: MindMapBranch) => Math.max(1, branch.leaves.length) * LEAF + 18;
  const right = small ? branches : branches.filter((_, index) => index % 2 === 0);
  const left = small ? [] : branches.filter((_, index) => index % 2 === 1);
  const sum = (list: MindMapBranch[]) => list.reduce((total, branch) => total + spanOf(branch), 0);
  const height = Math.max(sum(right), sum(left), 120) + 28;
  const cx = small ? 76 : width / 2;
  const cy = height / 2;
  const centre = { w: small ? 112 : 150, h: small ? 60 : 62 };
  const boxes: DiagramLayout["boxes"] = { idea: { x: cx, y: cy, ...centre } };
  const wires: DiagramWire[] = [];
  const spots: { id: string; text: string; x: number; y: number; w: number; index: number; leaf: boolean; side: number }[] = [];
  const grow = (list: MindMapBranch[], side: number) => {
    let cursor = (height - sum(list)) / 2;
    for (const branch of list) {
      const index = branches.indexOf(branch);
      const span = spanOf(branch);
      const y = cursor + span / 2;
      cursor += span;
      const startX = cx + (side * centre.w) / 2 - side * 2;
      const reach = small ? 40 : 66;
      const elbow = startX + side * reach;
      const nameWidth = textWidth(branch.label, 11.5);
      const nameEnd = elbow + side * nameWidth;
      const tint = `var(--diagram-${(index % 4) + 1})`;
      wires.push({
        id: `main:${branch.id}`,
        d: `M${startX} ${cy + (y - cy) * 0.12}C${startX + (side * reach) / 2} ${cy + (y - cy) * 0.12} ${elbow - (side * reach) / 2} ${y} ${elbow} ${y}H${nameEnd}`,
        tint,
        weight: 3,
      });
      spots.push({ id: `name:${branch.id}`, text: branch.label, x: (elbow + nameEnd) / 2, y: y - 10, w: nameWidth, index, leaf: false, side });
      branch.leaves.forEach((leaf, spot) => {
        const leafY = y + (spot - (branch.leaves.length - 1) / 2) * LEAF;
        const leafStart = nameEnd + side * (small ? 14 : 22);
        const leafWidth = textWidth(leaf, 10.5);
        const leafEnd = leafStart + side * leafWidth;
        wires.push({
          id: `leaf:${branch.id}:${spot}`,
          d: `M${nameEnd} ${y}C${nameEnd + side * 10} ${y} ${leafStart - side * 10} ${leafY} ${leafStart} ${leafY}H${leafEnd}`,
          tint,
          weight: 1,
        });
        spots.push({ id: `leaf:${branch.id}:${spot}`, text: leaf, x: (leafStart + leafEnd) / 2, y: leafY - 9, w: leafWidth, index, leaf: true, side });
      });
    }
  };
  grow(right, 1);
  grow(left, -1);
  spots.forEach((spot) => {
    boxes[spot.id] = { x: spot.x, y: spot.y, w: spot.w, h: 18 };
  });
  const { values } = diagram.state;
  const grown = (values.grown as number) ?? -1;
  const leafed = (values.leafed as number) ?? -1;
  return (
    <DiagramStage diagram={diagram} label={label} layout={{ width, height, vertical: false, boxes }} corners={corners} wires={wires} {...props}>
      <DiagramNode
        id="idea"
        shape={corners === "sharp" ? "rect" : "pill"}
        className="grid place-items-center p-2 text-center"
        style={{ background: "var(--diagram-main)", borderColor: "var(--diagram-main)", color: "var(--diagram-on-main)" }}
      >
        <DiagramTitle className="text-[13px] leading-tight whitespace-normal text-inherit">{idea}</DiagramTitle>
      </DiagramNode>
      {spots.map((spot) => {
        const seen = spot.leaf ? spot.index <= leafed : spot.index <= grown;
        return (
          <DiagramNode
            key={spot.id}
            id={spot.id}
            className="border-0 bg-transparent p-0 text-center leading-[18px] whitespace-nowrap shadow-none transition-opacity duration-300 dark:shadow-none"
            style={{ opacity: seen ? 1 : 0, borderWidth: 0 }}
          >
            <span className={spot.leaf ? "text-[10.5px]" : "text-[11.5px] font-semibold"}>{spot.text}</span>
          </DiagramNode>
        );
      })}
    </DiagramStage>
  );
}

export { MindMap };
