export const slots = ["9–11 AM", "12–2 PM", "3–5 PM", "6–8 PM"];
export const gates = ["Main gate", "Gate 2", "Gate 3", "Service gate"];
export const reasons = [
  "Unavailable",
  "Access denied",
  "Wrong address",
  "Other",
];
export const locations = [
  ["Aarav Mehta", "Skyline Heights", "Gachibowli"],
  ["Priya Reddy", "Lotus Residency", "Madhapur"],
  ["Rohan Rao", "Orchid Towers", "Kondapur"],
  ["Sneha Iyer", "Palm Meadows", "Jubilee Hills"],
  ["Arjun Singh", "Green Park", "HITEC City"],
  ["Ananya Shah", "Skyline Heights", "Gachibowli"],
  ["Vikram Das", "Lake View", "Manikonda"],
  ["Kavya Nair", "Maple Court", "Kukatpally"],
];
export const sites = locations.map(([name, building, area], i) => ({
  name,
  building,
  area,
  i,
}));
export function seed() {
  const orders = sites.map(({ i }) => ({
    id: 1024 + i,
    i,
    slot: [1, 0, 2, 1, 2, 3, 0, 1][i],
    done: false,
  }));
  const events = [];
  for (let [i, pattern] of [
    "1u 1u 0a 3s 3s",
    "0s 0s 0s",
    "2a 2s 2s",
    "1u 2s",
    "2s 2s 2s",
    "3s",
    "0u 0u 1s",
    "1s 1s",
  ].entries()) {
    for (let [j, p] of pattern.split(" ").entries()) {
      const ok = p[1] === "s";
      events.push({
        id: 900 + events.length,
        i,
        slot: +p[0],
        ok,
        gate: ok ? [2, 0, 3, 1, 0, 2, 1, 0][i] : 0,
        reason: ok ? "" : p[1] === "a" ? reasons[1] : reasons[0],
        note:
          ok && i === 0
            ? "Call 10 minutes before arrival."
            : p[1] === "a"
              ? "Main gate closed to couriers."
              : "",
        date: new Date(
          Date.now() - (14 - j * 2 - (i % 2)) * 86400000,
        ).toISOString(),
      });
    }
  }
  return { orders, events };
}
export function describe(e) {
  return [e.ok ? "Delivered" : e.reason, slots[e.slot], gates[e.gate], e.note]
    .filter(Boolean)
    .join(" · ");
}
export function relevant(events, i) {
  return events
    .filter(
      (e) =>
        e.i === i ||
        (sites[e.i].building === sites[i].building &&
          (e.ok || e.reason === "Access denied")),
    )
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
}
export function plan(o, events) {
  const history = relevant(events, o.i);
  const own = history.filter((e) => e.i === o.i);
  function best(rows, key, defaultValue, n) {
    const scores = Array(n).fill(0);
    rows.forEach((e, index) => {
      scores[e[key]] += (e.ok ? 1 : -1.5) * Math.pow(0.55, index);
    });
    return scores.reduce(
      (winner, v, i) => (v > scores[winner] ? i : winner),
      defaultValue,
    );
  }
  const timed = own.filter((e) => e.ok || e.reason === "Unavailable");
  const access = history.filter((e) => e.ok || e.reason === "Access denied");
  const slot = best(timed, "slot", o.slot, slots.length);
  const gate = best(access, "gate", 0, gates.length);
  const failed = own.filter((e) => !e.ok && e.slot === o.slot).length;
  const denied = access.some((e) => !e.ok && e.gate === 0);
  const risk = failed >= 2 ? "High" : failed || denied ? "Medium" : "Low";
  const note = own.find((e) => e.ok && e.note)?.note;
  return {
    slot,
    gate,
    risk,
    failed,
    instruction:
      [
        failed
          ? failed +
            " failed attempt" +
            (failed === 1 ? "" : "s") +
            " in the scheduled window."
          : "",
        denied && gate ? "Use " + gates[gate] + " to avoid the main gate." : "",
        note ||
          (!own.length
            ? "Confirm availability before departure."
            : !timed.some((e) => e.ok && e.slot === slot)
              ? "Confirm the new time with the recipient."
              : ""),
      ]
        .filter(Boolean)
        .join(" ") || "Follow the last successful handoff plan.",
  };
}
