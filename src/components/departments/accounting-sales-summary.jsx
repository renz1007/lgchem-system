import { useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { FileSpreadsheet, FileText, PieChart } from 'lucide-react';
import {
  exportDepartmentRecordsCsv,
  summarizeAccountingSales,
} from '@/services/department-records-service';

const PIE_COLORS = [
  '#D20A2E',
  '#8F071F',
  '#E85D75',
  '#F4A261',
  '#2A9D8F',
  '#457B9D',
];

const PERIODS = [
  { key: 'daily', label: 'Daily' },
  { key: 'monthly', label: 'Monthly' },
  { key: 'yearly', label: 'Yearly' },
];

function formatPeso(value) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

function buildPieSlices(breakdown) {
  let cumulative = 0;
  return breakdown.map((item, idx) => {
    const startAngle = (cumulative / 100) * 2 * Math.PI - Math.PI / 2;
    cumulative += item.percentage;
    const endAngle = (cumulative / 100) * 2 * Math.PI - Math.PI / 2;
    const largeArc = item.percentage > 50 ? 1 : 0;

    const r = 80;
    const cx = 95;
    const cy = 95;
    const x1 = cx + r * Math.cos(startAngle);
    const y1 = cy + r * Math.sin(startAngle);
    const x2 = cx + r * Math.cos(endAngle);
    const y2 = cy + r * Math.sin(endAngle);

    const path =
      item.percentage >= 99.99
        ? `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`
        : `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;

    return {
      ...item,
      color: PIE_COLORS[idx % PIE_COLORS.length],
      path,
    };
  });
}

export function AccountingSalesSummary({ records }) {
  const [period, setPeriod] = useState('monthly');

  const dailySummary = useMemo(
    () => summarizeAccountingSales(records, 'daily'),
    [records]
  );
  const monthlySummary = useMemo(
    () => summarizeAccountingSales(records, 'monthly'),
    [records]
  );
  const yearlySummary = useMemo(
    () => summarizeAccountingSales(records, 'yearly'),
    [records]
  );

  const summary =
    period === 'daily'
      ? dailySummary
      : period === 'yearly'
        ? yearlySummary
        : monthlySummary;

  const slices = useMemo(
    () => buildPieSlices(summary.breakdown),
    [summary.breakdown]
  );

  function handleExportPdf() {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });
    const periodLabel = PERIODS.find((p) => p.key === period)?.label || period;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(163, 8, 36);
    doc.text('LGChem Trading & Manufacturing — Sales Summary', 14, 18);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(90, 90, 90);
    doc.text(
      `Period: ${periodLabel} | Generated: ${new Date().toLocaleString('en-PH')}`,
      14,
      25
    );

    autoTable(doc, {
      startY: 32,
      head: [['Category', 'Total (PHP)', 'Share (%)']],
      body: summary.breakdown.map((item) => [
        item.category,
        Number(item.total).toLocaleString('en-PH', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }),
        `${item.percentage.toFixed(1)}%`,
      ]),
      foot: [
        [
          `Total (${summary.count} records)`,
          Number(summary.grandTotal).toLocaleString('en-PH', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }),
          '100.0%',
        ],
      ],
      headStyles: { fillColor: [210, 10, 46] },
      footStyles: { fillColor: [251, 225, 231], textColor: [143, 7, 31] },
    });

    doc.save(
      `lgchem-accounting-${period}-${new Date().toISOString().slice(0, 10)}.pdf`
    );
  }

  return (
    <section className="dept-card" aria-label="Accounting Sales Summary">
      <div className="dept-header">
        <h3>
          <PieChart size={18} aria-hidden="true" /> Sales Summary (
          {PERIODS.find((p) => p.key === period)?.label})
        </h3>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <div className="dept-period-tabs" role="tablist">
            {PERIODS.map((p) => (
              <button
                key={p.key}
                type="button"
                role="tab"
                aria-selected={period === p.key}
                className={`dept-tab-btn${period === p.key ? ' active' : ''}`}
                onClick={() => setPeriod(p.key)}
              >
                {p.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="dept-btn dept-btn-soft"
            onClick={() => exportDepartmentRecordsCsv('accounting-sales', records)}
          >
            <FileSpreadsheet size={14} aria-hidden="true" /> Export CSV
          </button>
          <button
            type="button"
            className="dept-btn"
            onClick={handleExportPdf}
          >
            <FileText size={14} aria-hidden="true" /> Export PDF
          </button>
        </div>
      </div>

      <div className="dept-kpi-grid">
        <div className="dept-kpi-card">
          <small>Today&apos;s Sales</small>
          <strong>{formatPeso(dailySummary.grandTotal)}</strong>
        </div>
        <div className="dept-kpi-card">
          <small>Month-to-Date</small>
          <strong>{formatPeso(monthlySummary.grandTotal)}</strong>
        </div>
        <div className="dept-kpi-card">
          <small>Year-to-Date</small>
          <strong>{formatPeso(yearlySummary.grandTotal)}</strong>
        </div>
      </div>

      {summary.breakdown.length === 0 ? (
        <p className="dept-empty">
          No active accounting sales records for this {period} period yet.
        </p>
      ) : (
        <div className="dept-summary-layout">
          <div className="dept-pie-wrap">
            <svg
              width="190"
              height="190"
              viewBox="0 0 190 190"
              role="img"
              aria-label="Sales breakdown pie chart"
            >
              {slices.map((slice) => (
                <path
                  key={slice.category}
                  d={slice.path}
                  fill={slice.color}
                  stroke="#fff"
                  strokeWidth="1.5"
                >
                  <title>
                    {slice.category}: {formatPeso(slice.total)} (
                    {slice.percentage.toFixed(1)}%)
                  </title>
                </path>
              ))}
            </svg>
            <div className="dept-pie-total">{formatPeso(summary.grandTotal)}</div>
            <small style={{ color: 'var(--color-text-muted)' }}>
              {summary.count} {summary.count === 1 ? 'record' : 'records'}
            </small>
          </div>

          <div className="dept-legend">
            {slices.map((slice) => (
              <div key={slice.category} className="dept-legend-item">
                <span
                  className="dept-swatch"
                  style={{ background: slice.color }}
                />
                <strong>{slice.category}</strong>
                <span>{formatPeso(slice.total)}</span>
                <span style={{ color: 'var(--color-text-muted)' }}>
                  {slice.percentage.toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
