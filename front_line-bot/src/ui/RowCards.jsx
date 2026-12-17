import React, { useState } from "react";
import { Button } from "antd";
import { Sk } from "./Skeleton";
import { useCopy } from "./copy";
import "./rowcards.css";

/**
 * Phone layout for a table: each row becomes a card built from the table's own
 * columns, so the two layouts never drift. The first column is the card head, a column with
 * key "actions" is the card foot, every other column is a label / value pair (two per line;
 * the keys listed in `wide` take the whole line).
 */
export default function RowCards({ columns, rows, rowKey = "id", loading, empty, rowClassName, pageSize = 20, moreLabel, wide = [] }) {
  const { c } = useCopy();
  const [shown, setShown] = useState(pageSize);
  const cols = columns.filter(Boolean);
  const [head, ...rest] = cols;
  const foot = rest.find((c) => c.key === "actions");
  const pairs = rest.filter((c) => c !== foot);
  const cell = (col, row, i) => (col.render ? col.render(col.dataIndex ? row[col.dataIndex] : undefined, row, i) : row[col.dataIndex]);

  if (loading && rows.length === 0) {
    return (
      <ul className="lb-rowcards" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <li key={i} className="lb-rowcard">
            <Sk w="60%" h={16} />
            <Sk w="100%" h={40} />
            <Sk w="40%" h={12} />
          </li>
        ))}
      </ul>
    );
  }
  if (rows.length === 0) return empty;

  return (
    <>
      <ul className={`lb-rowcards${loading ? " is-reloading" : ""}`}>
        {rows.slice(0, shown).map((row, i) => (
          <li key={typeof rowKey === "function" ? rowKey(row) : row[rowKey]} className={`lb-rowcard ${rowClassName ? rowClassName(row) : ""}`}>
            <div className="lb-rowcard-head">{cell(head, row, i)}</div>
            <dl>
              {pairs.map((col) => (
                <div key={col.key} className={wide.includes(col.key) ? "is-wide" : undefined}>
                  <dt>{col.title}</dt>
                  <dd>{cell(col, row, i)}</dd>
                </div>
              ))}
            </dl>
            {foot && <div className="lb-rowcard-foot">{cell(foot, row, i)}</div>}
          </li>
        ))}
      </ul>
      {rows.length > shown && (
        <Button block className="lb-rowcards-more" onClick={() => setShown((n) => n + pageSize)}>
          {moreLabel || c("rc_more")} <span className="num">({rows.length - shown})</span>
        </Button>
      )}
    </>
  );
}
