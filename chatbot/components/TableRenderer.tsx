'use client';

import { useState } from 'react';
import { Download, ChevronUp, ChevronDown } from 'lucide-react';

export interface TableConfig {
  title: string;
  columns: string[];
  rows: (string | number)[][];
}

function downloadCSV(config: TableConfig) {
  const header = config.columns.join(',');
  const body = config.rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([header + '\n' + body], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.download = `${config.title.replace(/\s+/g, '_')}.csv`;
  a.href = url;
  a.click();
  URL.revokeObjectURL(url);
}

export default function TableRenderer({ config }: { config: TableConfig }) {
  const [sortCol, setSortCol] = useState<number | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const handleSort = (colIdx: number) => {
    if (sortCol === colIdx) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortCol(colIdx);
      setSortDir('asc');
    }
  };

  const sortedRows = sortCol === null
    ? config.rows
    : [...config.rows].sort((a, b) => {
        const av = a[sortCol];
        const bv = b[sortCol];
        const an = Number(av);
        const bn = Number(bv);
        const cmp = !isNaN(an) && !isNaN(bn) ? an - bn : String(av).localeCompare(String(bv));
        return sortDir === 'asc' ? cmp : -cmp;
      });

  return (
    <div className="rounded-xl border border-gray-200 bg-white my-3 overflow-hidden shadow-sm">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-100 bg-gray-50">
        <h3 className="text-sm font-semibold text-gray-800">{config.title}</h3>
        <button
          onClick={() => downloadCSV(config)}
          className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-gray-400 hover:text-teal-600 hover:bg-white border border-transparent hover:border-gray-200 transition-colors print:hidden"
          title="Download as CSV"
        >
          <Download size={13} />
          CSV
        </button>
      </div>
      <div className="overflow-x-auto max-h-72">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-gray-50 border-b border-gray-100">
            <tr>
              {config.columns.map((col, i) => (
                <th
                  key={i}
                  onClick={() => handleSort(i)}
                  className="px-3 py-2 text-left text-gray-600 font-semibold cursor-pointer hover:text-teal-700 select-none whitespace-nowrap"
                >
                  <span className="flex items-center gap-1">
                    {col}
                    {sortCol === i ? (
                      sortDir === 'asc' ? <ChevronUp size={11} /> : <ChevronDown size={11} />
                    ) : null}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sortedRows.map((row, ri) => (
              <tr key={ri} className="border-t border-gray-50 hover:bg-gray-50 transition-colors">
                {row.map((cell, ci) => (
                  <td key={ci} className="px-3 py-1.5 text-gray-700 whitespace-nowrap">
                    {String(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="px-4 py-1.5 text-xs text-gray-400 border-t border-gray-100 bg-gray-50">
        {config.rows.length} row{config.rows.length !== 1 ? 's' : ''}
      </div>
    </div>
  );
}
