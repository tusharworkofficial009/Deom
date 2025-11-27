import React, { useState, useMemo, useEffect } from "react";
import { FaSearch } from "react-icons/fa";
import "./App.css";

export default function App() {
  // --- tree (unchanged) ---
  const tree = [
    {
      id: "pfizer",
      label: "Pfizer",
      type: "Enterprise",
      children: [
        {
          id: "emea",
          label: "EMEA",
          type: "Geo",
          children: [
            {
              id: "grange",
              label: "Grange Castle",
              type: "Site",
              children: [
                {
                  id: "drug",
                  label: "Drug Substance",
                  type: "Area",
                  children: [
                    { id: "purif2", label: "PURIF2_CELL", type: "Process Cell" },
                    { id: "lyo", label: "LYOSFRZ", type: "Process Cell" }
                  ]
                }
              ]
            }
          ]
        }
      ]
    },
    {
      id: "puurs",
      label: "Puurs",
      type: "Site",
      children: [
        { id: "pc1", label: "Process Cell1", type: "Process Cell" }
      ]
    }
  ];

  // --- state ---
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(new Set(["pfizer"]));
  const [sel, setSel] = useState(null);

  // data from API
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // --- toggle expand/collapse ---
  const toggle = (id, e) => {
    e.stopPropagation();
    setOpen(s => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  };

  // --- search filter keeping parents ---
  const filterTree = (nodes, term) => {
    if (!term) return nodes;
    term = term.trim().toLowerCase();
    const rec = list => {
      const out = [];
      for (const n of list) {
        const kids = n.children ? rec(n.children) : [];
        if (n.label.toLowerCase().includes(term) || kids.length) out.push({ ...n, children: kids });
      }
      return out;
    };
    return rec(nodes);
  };
  const filtered = useMemo(() => filterTree(tree, q), [tree, q]);

  // --- map node id -> free API endpoint (JSONPlaceholder) ---
  // Feel free to change mappings to any public API or endpoint.
  const API_BASE = "https://jsonplaceholder.typicode.com";
  const apiMap = {
    pfizer: "/users/1",           // enterprise info (single object)
    emea: "/users/2",             // regional manager (single object)
    grange: "/albums?userId=1",   // site: albums (array)
    drug: "/todos?userId=1",      // area: tasks (array)
    purif2: "/posts?userId=1",    // process cell: posts (array)
    lyo: "/posts?userId=2",       // process cell: posts (array)
    puurs: "/users/3",            // site-level user
    pc1: "/posts?userId=3"        // process cell: posts
  };

  // --- fetch records when selected node changes ---
  useEffect(() => {
    if (!sel) {
      setRecords([]);
      setError(null);
      setLoading(false);
      return;
    }

    const path = apiMap[sel.id] || "/posts"; // fallback endpoint
    const url = `${API_BASE}${path}`;

    setLoading(true);
    setError(null);
    setRecords([]);

    fetch(url)
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(data => {
        setRecords(Array.isArray(data) ? data : [data]); // normalize to array
        setLoading(false);
      })
      .catch(err => {
        setError(err.message || "Fetch error");
        setLoading(false);
      });
  }, [sel]);

  // --- recursive renderer (unchanged behavior) ---
  function NodeList({ nodes = [], depth = 0 }) {
    return (
      <ul className="node-list" style={{ paddingLeft: depth ? 12 : 0 }}>
        {nodes.map(n => (
          <li key={n.id}>
            <div
              className={"node-row " + (sel?.id === n.id ? "selected" : "")}
              onClick={() => setSel(n)}
            >
              <div className="arrow" onClick={(e) => n.children && toggle(n.id, e)}>
                {n.children ? <span className={"chev " + (open.has(n.id) ? "open" : "")}>▸</span> : <span className="dot">•</span>}
              </div>
              <div className="node-text">
                <div className="node-label">{n.label}</div>
                <div className="node-type">{n.type}</div>
              </div>
            </div>

            {n.children && open.has(n.id) && <div style={{ marginLeft: 8 }}><NodeList nodes={n.children} depth={depth + 1} /></div>}
          </li>
        ))}
      </ul>
    );
  }

  // --- render table for array of objects ---
  function DataTable({ rows = [] }) {
    if (!rows.length) return null;
    const headers = Object.keys(rows[0]);
    return (
      <table className="data-table">
        <thead>
          <tr>{headers.map(h => <th key={h}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {headers.map((h, j) => (
                <td key={j}>
                  { typeof r[h] === "object" ? JSON.stringify(r[h]) : String(r[h]) }
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  return (
    <div className="app-shell">
      <aside className="menu">
        <h3 className="menu-title">ISA-95 Hierarchy</h3>

        <div className="input-bar">
          <input
            className="search-input"
            placeholder="type to search"
            value={q}
            onChange={e => setQ(e.target.value)}
          />
          <button className="btn1" onClick={() => { /* no-op, search is live */ }}><FaSearch /></button>
        </div>

        <div className="quick-row">
          {["Pfizer", "EMEA", "Grange Castle", "Drug Substance", "PURIF2_CELL"].map(t => (
            <div key={t} className="chip" onClick={() => setQ(t)}>{t}</div>
          ))}
        </div>

        <div className="tree-wrap">
          <NodeList nodes={filtered} />
        </div>
      </aside>

      <main className="main-area">
        <div className="header">
          <div>Data for {sel ? `${sel.label} (${sel.type})` : "— select a node —"}</div>
          <div className="count">Total: {records.length}</div>
        </div>

        <div className="panel">
          {loading && <div className="empty">Loading data…</div>}
          {error && <div className="empty error">Error: {error}</div>}

          {!loading && !error && !sel && (
            <div className="empty">Select a tree node to view data from the sample API.</div>
          )}

          {!loading && !error && sel && records.length === 0 && (
            <div className="empty">No records found for {sel.label}.</div>
          )}

          {!loading && !error && records.length > 0 && (
            <DataTable rows={records} />
          )}
        </div>
      </main>
    </div>
  );
}
