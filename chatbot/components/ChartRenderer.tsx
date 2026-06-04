'use client';

import { useRef } from 'react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { Download } from 'lucide-react';

export interface ChartConfig {
  chartType: 'bar' | 'line' | 'pie';
  title: string;
  description?: string;
  xKey?: string;
  yKeys: string[];
  data: Record<string, string | number>[];
}

const COLORS = ['#0d9488', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#10b981', '#f97316'];

function downloadSVGasPNG(svgEl: SVGSVGElement, title: string) {
  const width = svgEl.clientWidth || 800;
  const height = svgEl.clientHeight || 400;
  const svgData = new XMLSerializer().serializeToString(svgEl);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const img = new Image();
  img.onload = () => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0);
    const a = document.createElement('a');
    a.download = `${title.replace(/\s+/g, '_')}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
  };
  img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
}

export default function ChartRenderer({ config }: { config: ChartConfig }) {
  const containerRef = useRef<HTMLDivElement>(null);

  const handleDownload = () => {
    const svg = containerRef.current?.querySelector('svg');
    if (svg) downloadSVGasPNG(svg as SVGSVGElement, config.title);
  };

  const tooltipStyle = {
    background: '#fff',
    border: '1px solid #e5e7eb',
    borderRadius: 8,
    fontSize: 12,
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
  };

  const renderChart = () => {
    if (config.chartType === 'pie') {
      return (
        <PieChart>
          <Pie
            data={config.data}
            dataKey={config.yKeys[0]}
            nameKey={config.xKey ?? config.yKeys[0]}
            cx="50%"
            cy="50%"
            outerRadius={110}
            label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
          >
            {config.data.map((_, i) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} />
          <Legend />
        </PieChart>
      );
    }

    if (config.chartType === 'line') {
      return (
        <LineChart data={config.data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey={config.xKey} tick={{ fill: '#6b7280', fontSize: 11 }} />
          <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} />
          <Tooltip contentStyle={tooltipStyle} />
          <Legend />
          {config.yKeys.map((key, i) => (
            <Line key={key} type="monotone" dataKey={key} stroke={COLORS[i % COLORS.length]} strokeWidth={2} dot={false} />
          ))}
        </LineChart>
      );
    }

    return (
      <BarChart data={config.data} layout={config.data.length > 8 ? 'vertical' : 'horizontal'}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        {config.data.length > 8 ? (
          <>
            <XAxis type="number" tick={{ fill: '#6b7280', fontSize: 11 }} />
            <YAxis type="category" dataKey={config.xKey} width={130} tick={{ fill: '#6b7280', fontSize: 11 }} />
          </>
        ) : (
          <>
            <XAxis dataKey={config.xKey} tick={{ fill: '#6b7280', fontSize: 11 }} />
            <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} />
          </>
        )}
        <Tooltip contentStyle={tooltipStyle} />
        <Legend />
        {config.yKeys.map((key, i) => (
          <Bar key={key} dataKey={key} fill={COLORS[i % COLORS.length]} radius={[4, 4, 0, 0]} />
        ))}
      </BarChart>
    );
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 my-3">
      <div className="flex items-start justify-between mb-1">
        <div>
          <h3 className="text-sm font-semibold text-gray-800">{config.title}</h3>
          {config.description && (
            <p className="text-xs text-gray-500 mt-0.5">{config.description}</p>
          )}
        </div>
        <button
          onClick={handleDownload}
          title="Download as PNG"
          className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-gray-400 hover:text-teal-600 hover:bg-white transition-colors border border-transparent hover:border-gray-200 print:hidden"
        >
          <Download size={13} />
          PNG
        </button>
      </div>
      <div ref={containerRef} className="mt-2">
        <ResponsiveContainer width="100%" height={280}>
          {renderChart()}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
