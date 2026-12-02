"use client";

import type * as React from "react";

import { DiagramIcon, DiagramMeta, DiagramNode, DiagramStage, DiagramTitle, diagramTones, edgeOf, useDiagram, type DiagramLayout, type DiagramSurfaceProps, type DiagramWire } from "./diagram-stage";

/**
 * neo/ui: the same devices wired as a star, a mesh or a ring. A packet crosses, then one link is cut
 * and the packet tries again, because what happens next is what each layout is for: a star loses that
 * device, a ring goes the long way round, and a mesh steps through a neighbour. A ring of devices has
 * no direction, so `direction` does nothing here.
 */
export type NetworkShape = "star" | "mesh" | "ring";
export interface NetworkDevice {
  id: string;
  label: string;
  icon?: React.ReactNode;
}
export interface NetworkTopologyProps extends DiagramSurfaceProps {
  topology: NetworkShape;
  devices: NetworkDevice[];
  /** The switch in the middle of a star. */
  hub?: string;
  hubIcon?: React.ReactNode;
  label: string;
}

const pair = (a: string, b: string, order: string[]) => (order.indexOf(a) < order.indexOf(b) ? `${a}|${b}` : `${b}|${a}`);

function routeFor(topology: NetworkShape, ids: string[], cut: string | null): string[] | null {
  const from = ids[0]!;
  const to = ids[Math.floor(ids.length / 2)]!;
  if (topology === "star") return cut && (cut === pair("hub", to, ["hub", ...ids]) || cut === pair("hub", from, ["hub", ...ids])) ? null : [from, "hub", to];
  if (topology === "mesh") {
    if (cut !== pair(from, to, ids)) return [from, to];
    return [from, ids[1] === to ? ids.at(-1)! : ids[1]!, to];
  }
  const index = ids.indexOf(to);
  const forward = ids.slice(0, index + 1);
  const backward = [ids[0]!, ...ids.slice(index).reverse()];
  const blocked = (route: string[]) => route.some((id, i) => i > 0 && cut === pair(route[i - 1]!, id, ids));
  return blocked(forward) ? backward : forward;
}

function NetworkTopology({ topology, devices, hub = "Switch", hubIcon, label, direction: _direction, corners, ...props }: NetworkTopologyProps) {
  const ids = devices.map((device) => device.id);
  const from = devices[0]!;
  const to = devices[Math.floor(devices.length / 2)]!;
  const order = topology === "star" ? ["hub", ...ids] : ids;
  const cut = topology === "star" ? pair("hub", to.id, order) : pair(ids[0]!, topology === "mesh" ? to.id : ids[1]!, order);
  const firstRoute = routeFor(topology, ids, null)!;
  const secondRoute = routeFor(topology, ids, cut);
  const hops = (route: string[] | null) => (route ? route.length - 1 : 0);
  const ending = secondRoute
    ? `Link down: ${hops(firstRoute)} hop${hops(firstRoute) === 1 ? "" : "s"} became ${hops(secondRoute)}, still delivered`
    : `Link down: ${to.label} is cut off, the rest carry on`;
  const walk = async (run: Parameters<Parameters<typeof useDiagram>[0]["script"]>[0], route: string[], color: string) => {
    run.mark(route[0]!, "on");
    for (let index = 1; index < route.length; index++) {
      const [a, b] = [route[index - 1]!, route[index]!];
      await run.beam(pair(a, b, order), { ms: 460, ink: false, reverse: order.indexOf(a) > order.indexOf(b), color });
      run.unmark(a, "on");
      run.mark(b, "on");
      run.ripple(b);
    }
    await run.wait(260);
    run.unmark(route.at(-1)!, "on");
  };
  const diagram = useDiagram({
    initial: { values: { cut: "", hops: 0 }, text: `${devices.length} devices as a ${topology}` },
    settled: { marks: secondRoute ? {} : { [to.id]: ["dim"] }, values: { cut, hops: hops(secondRoute) }, step: "2/2", text: ending },
    settledInk: () => false,
    hold: 2600,
    script: async (run) => {
      await run.wait(500);
      run.say(`${from.label} sends to ${to.label}`, "1/2");
      run.set("hops", hops(firstRoute));
      await walk(run, firstRoute, diagramTones[0]!);
      await run.wait(420);
      run.set("cut", cut);
      run.say("One link goes down", "2/2");
      await run.wait(720);
      if (secondRoute) {
        run.set("hops", hops(secondRoute));
        await walk(run, secondRoute, diagramTones[1]!);
      } else {
        run.set("hops", 0);
        run.mark(to.id, "dim");
      }
      run.say(ending, "2/2");
    },
  });
  const small = diagram.narrow;
  const width = small ? 420 : 620;
  const height = small ? 400 : 390;
  const cx = width / 2;
  const cy = height / 2 - 6;
  const rx = width / 2 - (small ? 60 : 76);
  const ry = height / 2 - 62;
  const size = 56;
  const boxes: DiagramLayout["boxes"] = {};
  devices.forEach((device, index) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / devices.length;
    boxes[device.id] = { x: cx + Math.cos(angle) * rx, y: cy + Math.sin(angle) * ry, w: size, h: size };
  });
  if (topology === "star") boxes.hub = { x: cx, y: cy, w: 112, h: 58 };
  const links: [string, string][] =
    topology === "star"
      ? ids.map((id) => ["hub", id])
      : topology === "ring"
        ? ids.map((id, index) => [id, ids[(index + 1) % ids.length]!] as [string, string]).filter(([a, b], index) => ids.length > 2 || index === 0 || a !== b)
        : ids.flatMap((a, index) => ids.slice(index + 1).map((b) => [a, b] as [string, string]));
  const isCut = diagram.state.values.cut as string;
  const wires: DiagramWire[] = links.map(([a, b]) => {
    const id = pair(a, b, order);
    const [first, second] = id.split("|") as [string, string];
    const start = edgeOf(boxes[first]!, boxes[second]!);
    const end = edgeOf(boxes[second]!, boxes[first]!);
    return { id, d: `M${start[0]} ${start[1]}L${end[0]} ${end[1]}`, start, end, dashed: id === isCut, tint: id === isCut ? "var(--color-destructive)" : undefined };
  });
  const hopCount = (diagram.state.values.hops as number) ?? 0;
  return (
    <DiagramStage diagram={diagram} label={label} layout={{ width, height, vertical: false, boxes }} corners={corners} wires={wires} {...props}>
      {topology === "star" ? (
        <DiagramNode id="hub" className="flex items-center justify-center gap-1.5">
          {hubIcon ? <DiagramIcon tone={0} className="size-[22px] [&>svg]:size-3.5">{hubIcon}</DiagramIcon> : null}
          <DiagramTitle>{hub}</DiagramTitle>
        </DiagramNode>
      ) : (
        <div className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-md bg-[var(--diagram-node)] px-2 py-0.5 text-center shadow-[0_0_0_1px_var(--diagram-line)]" style={{ left: cx, top: cy }}>
          <DiagramTitle data-slot="network-hops" className="tabular-nums">{`${hopCount} hop${hopCount === 1 ? "" : "s"}`}</DiagramTitle>
          <DiagramMeta className="capitalize">{topology}</DiagramMeta>
        </div>
      )}
      {devices.map((device, index) => {
        const box = boxes[device.id]!;
        const below = box.y >= cy - 2;
        return (
          <div key={device.id}>
            <DiagramNode id={device.id} shape={corners === "sharp" ? "rect" : "circle"} className="grid place-items-center p-0">
              {device.icon ? <DiagramIcon tone={index} className="size-[30px] rounded-full bg-transparent [&>svg]:size-[18px]">{device.icon}</DiagramIcon> : null}
            </DiagramNode>
            <span
              className="absolute -translate-x-1/2 rounded-sm bg-[var(--diagram-node)] px-1 text-[10.5px] font-medium whitespace-nowrap"
              style={{ left: box.x, top: below ? box.y + size / 2 + 3 : box.y - size / 2 - 18 }}
            >
              {device.label}
            </span>
          </div>
        );
      })}
    </DiagramStage>
  );
}

export { NetworkTopology };
