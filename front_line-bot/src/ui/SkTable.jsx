import React from "react";
import { Table } from "antd";
import { Sk, skWidth } from "./Skeleton";

// antd Table without the spinner. First load (no rows yet): the real header over skeleton rows in the
// real columns. Reload with rows on screen: the rows stay, dimmed, until the new data lands.
// Accepts loading as a boolean or as antd's { spinning } object, so existing call sites need no change.
const SK_ROWS = 6;

export default function SkTable({ loading, columns, dataSource, rowKey, className = "", skeletonRows = SK_ROWS, ...rest }) {
  const spinning = loading && typeof loading === "object" ? !!loading.spinning : !!loading;
  const empty = !dataSource || dataSource.length === 0;

  if (spinning && empty) {
    const { rowSelection, expandable, pagination, locale, ...plain } = rest;
    const cols = (columns || []).map((col, ci) => ({
      ...col,
      sorter: undefined,
      filters: undefined,
      onFilter: undefined,
      render: (_, __, ri) => <Sk w={skWidth(ri + ci * 2)} h={12} />,
    }));
    const rows = Array.from({ length: skeletonRows }, (_, i) => ({ __sk: `sk-${i}` }));
    return (
      <div aria-busy="true">
        <span className="lb-visually-hidden">Loading</span>
        <Table
          {...plain}
          className={`${className} lb-sk-antd`}
          columns={cols}
          dataSource={rows}
          rowKey="__sk"
          pagination={false}
        />
      </div>
    );
  }

  return (
    <Table
      {...rest}
      className={`${className}${spinning ? " lb-refreshing" : ""}`}
      aria-busy={spinning || undefined}
      columns={columns}
      dataSource={dataSource}
      rowKey={rowKey}
      loading={false}
    />
  );
}
