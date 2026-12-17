import React, { useState as use, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Box,
  LayoutDashboard,
  BrainCircuit,
  ChartNoAxesCombined,
  MapPin,
  Plus,
  Search,
  ChevronRight,
  Clock3,
  DoorOpen,
  CheckCircle2,
  CircleX,
  Sparkles,
  ArrowUpRight,
  Settings2,
  X,
  RefreshCw,
  History,
  SlidersHorizontal,
  Navigation,
  PackageCheck,
} from "lucide-react";
import "@fontsource-variable/inter/index.css";
import "./style.css";
import { sites, gates, slots, reasons, describe, plan } from "./model.js";
async function call(path, data = {}) {
  const r = await fetch("/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!r.ok) throw Error("Could not save. Refresh and try again.");
  return r.json();
}
function MapArt() {
  return (
    <div className="map">
      <svg
        viewBox="0 0 400 160"
        preserveAspectRatio="xMidYMid slice"
        width="100%"
        height="100%"
      >
        <defs>
          <pattern
            id="blocks"
            width="87"
            height="58"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(-26)"
          >
            <rect width="87" height="58" fill="#f1f3ec" />
            <path
              d="M0 0H87V58H0ZM36 0V58M36 28H87"
              stroke="white"
              strokeWidth="5"
              fill="none"
            />
            <path
              d="M8 9H27V48H8ZM44 6H76V19H44ZM46 36H69V50H46Z"
              fill="#e4e9e3"
            />
          </pattern>
        </defs>
        <rect width="400" height="160" fill="url(#blocks)" />
        <path
          d="M0 65L86 22L107 62L21 104ZM245 160L328 119L350 160M231 0L249 28L306 0"
          fill="#c2e6c8"
        />
        <path
          d="M377 -10Q347 65 388 90T398 190"
          fill="none"
          stroke="#b5dfee"
          strokeWidth="21"
        />
        {[
          "M-12 142L306 -14M90 180L410 23M149 -10L238 170M16 -15L108 172M321 -10L405 156",
          "M0 33Q128 80 167 71T409 128",
        ].map((d, k) => (
          <g key={k}>
            <path d={d} stroke="#d6dbd5" strokeWidth="13" fill="none" />
            <path d={d} stroke="white" strokeWidth="10" fill="none" />
          </g>
        ))}
        <path
          d="M90 113L78 98L171 53L198 102L296 54"
          stroke="#00866c"
          strokeWidth="5"
          strokeDasharray="8 6"
          strokeLinecap="round"
          fill="none"
        />
        <circle
          cx="90"
          cy="113"
          r="8"
          fill="#00866c"
          stroke="white"
          strokeWidth="4"
        />
        <g transform="translate(296 54)">
          <path
            d="M0 0Q-33 -33 -13 -46A22 22 0 0 1 13 -46Q33 -33 0 0"
            fill="#007c62"
            stroke="white"
            strokeWidth="2"
          />
          <circle cy="-29" r="7" fill="white" />
        </g>
      </svg>
      <small>Illustrative route</small>
    </div>
  );
}
function Evidence({ events, full = false }) {
  return (
    <div>
      {events.length === 0 && <p>No memories to display.</p>}
      {events.map((e) => (
        <div className="event row" key={e.id}>
          {e.ok ? (
            <CheckCircle2 color="#008466" />
          ) : (
            <CircleX color="#df7047" />
          )}
          <div className="grow">
            <strong>
              {e.shared
                ? "Building access"
                : full
                  ? sites[e.i].name + " · #" + e.id
                  : e.ok
                    ? "Successful delivery"
                    : e.reason}
            </strong>
            <p>
              {e.shared
                ? gates[e.gate] + (e.ok ? " accepted" : " denied")
                : full
                  ? describe(e)
                  : [slots[e.slot], gates[e.gate], e.note]
                      .filter(Boolean)
                      .join(" · ")}
            </p>
          </div>
          <small>
            {new Date(e.date).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
            })}
          </small>
        </div>
      ))}
    </div>
  );
}
function Select({ label, list, value, onChange }) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(+e.target.value)}>
        {list.map((v, i) => (
          <option key={i} value={i}>
            {v}
          </option>
        ))}
      </select>
    </label>
  );
}
function App() {
  const [db, set] = use(null),
    [page, go] = use(0),
    [id, pick] = use(1024),
    [memory, toggle] = use(true),
    [data, show] = use(null),
    [q, search] = use(""),
    [filter, filterBy] = use(""),
    [modal, open] = use(""),
    [slot, time] = use(0),
    [gate, entry] = use(0),
    [i, site] = use(0),
    [ok, success] = use(true),
    [reason, why] = use(0),
    [note, write] = use(""),
    [error, fail] = use(""),
    [busy, wait] = use(false),
    [question, ask] = use(""),
    [reply, say] = use(""),
    [retry, refresh] = use(0);
  useEffect(() => {
    call("state")
      .then((s) => {
        set(s);
        pick(s.orders.find((o) => !o.done)?.id);
      })
      .catch((e) => fail(e.message));
  }, []);
  const orders = db?.orders.filter((o) => !o.done) || [],
    o = orders.find((x) => x.id === id),
    s = sites[o?.i];
  useEffect(() => {
    let active = true;
    show(null);
    say("");
    ask("");
    if (o)
      call("plan", { id, memory, question: "" })
        .then((r) => {
          if (active) show(r);
        })
        .catch((e) => {
          if (active) fail(e.message);
        });
    return () => {
      active = false;
    };
  }, [o, memory, retry]);
  useEffect(() => {
    function esc(e) {
      if (e.key === "Escape" && !busy) open("");
    }
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [busy]);
  if (!db) return <main>{error || "Opening dispatch…"}</main>;
  const p = data?.p,
    events = db.events.slice().sort((a, b) => b.date.localeCompare(a.date)),
    done = events.filter((e) => e.ok).length;
  const queue = orders
    .map((x) => ({
      ...x,
      ...sites[x.i],
      risk: memory ? plan(x, events).risk : "Unknown",
    }))
    .filter(
      (x) =>
        (!filter || x.risk === filter) &&
        [x.id, x.area, x.name, x.building]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase().replace("#", "")),
    );
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    wait(true);
    fail("");
    try {
      if (modal === "Ask assistant") {
        const r = await call("plan", { id, memory, question });
        say(r.answer + " (" + r.engine + " · " + r.source + ")");
        return;
      }
      const add = modal === "New delivery";
      const result = await call(
        add ? "add" : "outcome",
        add
          ? { i, slot }
          : { id, ok, gate, slot, note, reason: reasons[reason] },
      );
      const next = await call("state");
      set(next);
      pick(add ? result.id : next.orders.find((x) => !x.done)?.id);
      go(0);
      search("");
      filterBy("");
      open("");
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  function add() {
    site(o?.i ?? 0);
    time(1);
    open("New delivery");
  }
  const pages = ["Dispatch", "Memory bank", "Analytics"];
  return (
    <>
      <header>
        <div className="bar row">
          <div className="brand row">
            <b>
              <Box />
            </b>
            DeliveryMind <em>AI</em>
          </div>
          <nav>
            {pages.map((name, k) => {
              const Icon = [LayoutDashboard, BrainCircuit, ChartNoAxesCombined][
                k
              ];
              return (
                <button
                  className={page === k ? "active" : ""}
                  key={name}
                  onClick={() => go(k)}
                >
                  <Icon />
                  {name}
                </button>
              );
            })}
          </nav>
          <div className="row end">
            <button aria-label="Settings" onClick={() => open("Connections")}>
              <Settings2 />
            </button>
            <span className="avatar">DM</span>
          </div>
        </div>
      </header>
      <main>
        <div className="row title">
          <div className="grow">
            <h1>
              {["Dispatch board", "Memory bank", "Delivery analytics"][page]}
            </h1>
            <p className="row">
              <MapPin />
              Hyderabad, IN <span>·</span> Synthetic demo data
            </p>
          </div>
          <button className="primary" onClick={add}>
            <Plus />
            New delivery
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        {page === 0 ? (
          <div className="grid">
            <aside className="panel">
              <div className="pad">
                <h2>
                  Delivery queue <em>{orders.length}</em>
                </h2>
                <div className="row find">
                  <label className="row grow">
                    <Search />
                    <input
                      placeholder="Search deliveries"
                      value={q}
                      onChange={(e) => search(e.target.value)}
                    />
                  </label>
                  <label className={"filter " + (filter ? "active" : "")}>
                    <SlidersHorizontal />
                    <select
                      aria-label="Risk filter"
                      value={filter}
                      onChange={(e) => filterBy(e.target.value)}
                    >
                      <option value="">All risks</option>
                      {["High", "Medium", "Low"].map((r) => (
                        <option key={r}>{r}</option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
              {filter && (
                <button onClick={() => filterBy("")}>
                  {filter} risk <X />
                </button>
              )}
              {!queue.length && <p className="pad">No matching deliveries.</p>}
              {queue.map((x) => (
                <button
                  key={x.id}
                  onClick={() => pick(x.id)}
                  className={"order " + (id === x.id ? "selected" : "")}
                >
                  <div className="row">
                    <strong>#{x.id}</strong>
                    <small className={x.risk}>{x.risk} risk</small>
                  </div>
                  <div className="row">
                    <div className="grow">
                      <h3>{x.name}</h3>
                      <p>
                        {x.area} · {slots[x.slot]}
                      </p>
                    </div>
                    <ChevronRight />
                  </div>
                </button>
              ))}
            </aside>
            {!s ? (
              <section className="panel pad">
                Queue complete. Create a new delivery to continue.
              </section>
            ) : (
              <section>
                <article className="panel location">
                  <div className="pad">
                    <div className="row code">
                      <Box /> DELIVERY #{id}
                    </div>
                    <h2>{s.name}</h2>
                    <p>
                      {s.building}, {s.area}
                    </p>
                    <p className="row">
                      <Clock3 /> Scheduled for {slots[o.slot]}
                    </p>
                  </div>
                  <MapArt />
                </article>
                <article className="panel pad rec">
                  <div className="row">
                    <b className="icon">
                      <Sparkles />
                    </b>
                    <div className="grow">
                      <h2>Delivery plan</h2>
                      <p>
                        {data
                          ? data.source === "Off"
                            ? "Standard dispatch"
                            : data.source +
                              " memory · " +
                              data.events.length +
                              " records"
                          : "Retrieving evidence…"}
                      </p>
                    </div>
                    <button
                      role="switch"
                      aria-checked={memory}
                      onClick={() => {
                        filterBy("");
                        toggle(!memory);
                      }}
                    >
                      Memory{" "}
                      <span className={"switch " + (memory ? "on" : "")} />
                    </button>
                  </div>
                  {data?.warning && (
                    <button className="warn" onClick={() => refresh(retry + 1)}>
                      <RefreshCw />
                      {data.warning}
                    </button>
                  )}
                  {p && (
                    <>
                      <div className="metrics">
                        {[
                          [Clock3, "Delivery window", slots[p.slot]],
                          [DoorOpen, "Entrance", gates[p.gate]],
                          [
                            Navigation,
                            "Scheduled risk",
                            memory && data.events.length ? p.risk : "Unknown",
                          ],
                        ].map(([Icon, k, v]) => (
                          <div key={k}>
                            <p className="row">
                              <Icon />
                              {k}
                            </p>
                            <h3>{v}</h3>
                          </div>
                        ))}
                      </div>
                      <div className="advice row">
                        <BrainCircuit />
                        <div>
                          <strong>
                            {memory
                              ? "Driver briefing"
                              : "Standard instructions"}
                          </strong>
                          <p>{p.instruction}</p>
                        </div>
                      </div>
                      <div className="actions row">
                        <button
                          className="outline"
                          onClick={() => open("Ask assistant")}
                        >
                          <Sparkles />
                          Ask assistant
                        </button>
                        <button
                          className="primary"
                          onClick={() => {
                            time(p.slot);
                            entry(p.gate);
                            success(true);
                            write("");
                            why(0);
                            open("Log outcome");
                          }}
                        >
                          <PackageCheck />
                          Log outcome
                        </button>
                      </div>
                    </>
                  )}
                </article>
                {memory && data && (
                  <article className="panel pad">
                    <div className="row">
                      <h2 className="grow row">
                        <History />
                        Memory evidence
                      </h2>
                      <button className="link" onClick={() => go(1)}>
                        View all <ArrowUpRight />
                      </button>
                    </div>
                    <Evidence events={data.events} />
                    {!!data.facts?.length && (
                      <details>
                        <summary>Raw Hindsight recall</summary>
                        {data.facts.map((f, k) => (
                          <p key={k}>{f}</p>
                        ))}
                      </details>
                    )}
                  </article>
                )}
              </section>
            )}
          </div>
        ) : page === 1 ? (
          <article className="panel pad">
            <h2>All recorded attempts · {events.length}</h2>
            <p>
              Local ledger across all recipients, including unsuccessful
              attempts
            </p>
            <Evidence full events={events} />
          </article>
        ) : (
          <article className="panel pad">
            <h2>Recorded delivery outcomes</h2>
            <div className="metrics">
              {[
                ["Total attempts", events.length],
                ["Delivered", done],
                [
                  "Success rate",
                  Math.round((100 * done) / events.length) + "%",
                ],
              ].map(([k, v]) => (
                <div key={k}>
                  <p>{k}</p>
                  <h2>{v}</h2>
                </div>
              ))}
            </div>
            <h2>Reasons for failed attempts</h2>
            {reasons.map((r) => {
              const n = events.filter((e) => e.reason === r).length;
              return (
                <div className="event" key={r}>
                  {r} · {n}
                  <progress value={n} max={events.length - done || 1} />
                </div>
              );
            })}
          </article>
        )}
      </main>
      {modal && (
        <div
          className="back"
          onClick={(e) => {
            if (e.target === e.currentTarget && !busy) open("");
          }}
        >
          <form role="dialog" className="panel pad" onSubmit={submit}>
            <div className="row">
              <h2 className="grow">{modal}</h2>
              <button
                type="button"
                aria-label="Close"
                disabled={busy}
                onClick={() => open("")}
              >
                <X />
              </button>
            </div>
            {modal === "Connections" ? (
              <>
                <p>
                  Hindsight ·{" "}
                  {db.cloud
                    ? "Configured, check plan for recall status"
                    : "Offline — using the local ledger"}
                </p>
                <p>
                  Groq · {db.ai ? "Configured" : "Offline — using local rules"}
                </p>
                <p>
                  Set API credentials in .env and restart the server. Use
                  synthetic data only.
                </p>
              </>
            ) : (
              <>
                {modal === "Ask assistant" ? (
                  <>
                    <p>
                      Ask about the gate, time or failed attempts for #{id}.
                    </p>
                    <input
                      autoFocus
                      required
                      maxLength={300}
                      value={question}
                      onChange={(e) => ask(e.target.value)}
                      placeholder="Why this delivery window?"
                    />
                    {reply && <p className="advice">{reply}</p>}
                  </>
                ) : (
                  <>
                    {modal === "New delivery" ? (
                      <Select
                        label="Recipient"
                        list={sites.map((x) => x.name + " · " + x.area)}
                        value={i}
                        onChange={site}
                      />
                    ) : (
                      <>
                        <p>
                          #{id} · {s.name}
                        </p>
                        <Select
                          label="Outcome"
                          list={["Delivered", "Failed"]}
                          value={+!ok}
                          onChange={(v) => success(!v)}
                        />
                        {!ok && (
                          <Select
                            label="Reason"
                            list={reasons}
                            value={reason}
                            onChange={why}
                          />
                        )}
                        <Select
                          label="Entrance"
                          list={gates}
                          value={gate}
                          onChange={entry}
                        />
                      </>
                    )}
                    <Select
                      label="Delivery window"
                      list={slots}
                      value={slot}
                      onChange={time}
                    />
                    {modal === "Log outcome" && (
                      <label>
                        Driver note
                        <input
                          maxLength={180}
                          value={note}
                          onChange={(e) => write(e.target.value)}
                          placeholder="Example: Call 10 minutes ahead"
                        />
                      </label>
                    )}
                  </>
                )}
                {error && <p>{error}</p>}
                <button className="primary" disabled={busy}>
                  {busy
                    ? "Working…"
                    : modal === "New delivery"
                      ? "Create delivery"
                      : modal === "Log outcome"
                        ? "Save outcome"
                        : "Ask"}
                </button>
              </>
            )}
          </form>
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
