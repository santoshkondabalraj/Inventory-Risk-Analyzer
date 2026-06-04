import Papa from 'papaparse';
import fs from 'fs';
import path from 'path';

type Row = Record<string, string>;

interface DictRow {
  columnName: string;
  description: string;
}

interface DataStore {
  mainData: Row[];
  summaryData: Row[];
  dictionary: DictRow[];
}

export interface QueryFilters {
  city?: string;
  category?: string;
  productId?: string;
  productName?: string;        // case-insensitive contains match
  dayType?: string;
  timeBand?: string;
  promoIntensity?: string;
  inventoryHealth?: string;
  demandVelocityBand?: string;
  dateFrom?: string;
  dateTo?: string;
  stockoutOccurredInSlot?: boolean;
}

export interface QueryOptions {
  filters?: QueryFilters;
  groupBy?: string[];
  metrics?: string[];
  limit?: number;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}

function getDataDir(): string {
  return process.env.DATA_DIR ?? path.join(process.cwd(), '..');
}

function dataPath(file: string) {
  return path.join(getDataDir(), file);
}

function parseCSV(filePath: string): Promise<Row[]> {
  return new Promise((resolve, reject) => {
    const rows: Row[] = [];
    const stream = fs.createReadStream(filePath);
    Papa.parse(stream, {
      header: true,
      skipEmptyLines: true,
      step: (result) => rows.push(result.data as Row),
      complete: () => resolve(rows),
      error: (err: Error) => reject(err),
    });
  });
}

// Use global to survive Next.js hot-reload in dev
const g = global as typeof globalThis & { __zeptoStore?: Promise<DataStore> };

export function loadData(): Promise<DataStore> {
  if (!g.__zeptoStore) {
    const dir = getDataDir();
    console.log('[csv-store] Loading CSV files from', dir);
    const p = (async () => {
      const [mainData, summaryData, dictRaw] = await Promise.all([
        parseCSV(dataPath('zepto_synthetic_combined_sku_daily_inventory_pricing.csv')),
        parseCSV(dataPath('zepto_synthetic_combined_summary.csv')),
        parseCSV(dataPath('zepto_synthetic_combined_data_dictionary.csv')),
      ]);
      const dictionary = dictRaw as unknown as DictRow[];
      console.log(`[csv-store] Loaded: ${mainData.length} main rows, ${summaryData.length} summary rows`);
      return { mainData, summaryData, dictionary };
    })();
    // Clear cache on failure so the next request retries
    p.catch(() => { g.__zeptoStore = undefined; });
    g.__zeptoStore = p;
  }
  return g.__zeptoStore;
}

function matches(row: Row, filters: QueryFilters): boolean {
  if (filters.city && row.city !== filters.city) return false;
  if (filters.category && row.category !== filters.category) return false;
  if (filters.productId && row.productId !== filters.productId) return false;
  if (filters.productName &&
      !row.productName?.toLowerCase().includes(filters.productName.toLowerCase())) return false;
  if (filters.dayType && row.dayType !== filters.dayType) return false;
  if (filters.timeBand && row.timeBand !== filters.timeBand) return false;
  if (filters.promoIntensity && row.promoIntensity !== filters.promoIntensity) return false;
  if (filters.inventoryHealth && row.inventoryHealth !== filters.inventoryHealth) return false;
  if (filters.demandVelocityBand && row.demandVelocityBand !== filters.demandVelocityBand) return false;
  if (filters.dateFrom && row.date < filters.dateFrom) return false;
  if (filters.dateTo && row.date > filters.dateTo) return false;
  if (filters.stockoutOccurredInSlot !== undefined) {
    const val = row.stockoutOccurredInSlot?.toLowerCase();
    const expected = filters.stockoutOccurredInSlot ? 'true' : 'false';
    if (val !== expected) return false;
  }
  return true;
}

function num(v: string | undefined): number {
  const n = parseFloat(v ?? '0');
  return isNaN(n) ? 0 : n;
}

function groupAndAggregate(
  rows: Row[],
  groupBy: string[],
  metrics: string[],
  limit: number,
  sortBy?: string,
  sortDir: 'asc' | 'desc' = 'desc',
): Record<string, unknown>[] {
  const groups = new Map<string, Row[]>();

  for (const row of rows) {
    const key = groupBy.map((col) => row[col] ?? '').join('||');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(row);
  }

  const results: Record<string, unknown>[] = [];

  for (const [, grpRows] of groups) {
    const agg: Record<string, unknown> = {};
    for (const col of groupBy) agg[col] = grpRows[0][col];

    for (const metric of metrics) {
      if (metric === 'count') {
        agg.count = grpRows.length;
      } else if (metric === 'stockout_rate') {
        const stockouts = grpRows.filter(
          (r) => r.stockoutOccurredInSlot?.toLowerCase() === 'true',
        ).length;
        agg.stockout_rate = parseFloat(((stockouts / grpRows.length) * 100).toFixed(2));
      } else if (metric.startsWith('avg_')) {
        const col = metric.slice(4);
        const avg = grpRows.reduce((s, r) => s + num(r[col]), 0) / grpRows.length;
        agg[metric] = parseFloat(avg.toFixed(2));
      } else if (metric.startsWith('sum_')) {
        const col = metric.slice(4);
        agg[metric] = parseFloat(grpRows.reduce((s, r) => s + num(r[col]), 0).toFixed(2));
      }
    }

    results.push(agg);
  }

  const sortKey = sortBy ?? (metrics.includes('count') ? 'count' : metrics[0]);
  results.sort((a, b) => {
    const av = Number(a[sortKey] ?? 0);
    const bv = Number(b[sortKey] ?? 0);
    return sortDir === 'desc' ? bv - av : av - bv;
  });

  return results.slice(0, limit);
}

const RAW_COLS = [
  // identifiers & time dimensions
  'date', 'productId', 'productName', 'city', 'category',
  'dayOfWeek', 'weekNumber', 'timeBand', 'dayType',
  // pricing
  'mrp', 'discountPercent', 'discountBand', 'promoIntensity',
  'discountedSellingPrice', 'priceCut',
  // promo context
  'promoFlag', 'promoDiscountPercent',
  // inventory
  'openingInventoryUnits', 'replenishmentReceivedUnits',
  'intradayDemandUnits', 'dailyDemandUnits',
  'closingInventoryUnits', 'projectedEndOfSlotInventory',
  'reorderPointUnits', 'leadTimeHours',
  // derived
  'daysOfCoverAtSlotDemand', 'demandVelocityBand',
  'inventoryHealth', 'impliedStockoutRisk',
  // stockout
  'stockoutOccurredInSlot', 'stockoutOccurred', 'lostSalesUnits',
];

export async function queryData(options: QueryOptions): Promise<Record<string, unknown>[]> {
  const store = await loadData();
  const { filters = {}, groupBy, metrics, limit = 50, sortBy, sortDir = 'desc' } = options;

  let rows = store.mainData;
  if (Object.keys(filters).length > 0) {
    rows = rows.filter((r) => matches(r, filters));
  }

  if (groupBy && groupBy.length > 0) {
    return groupAndAggregate(rows, groupBy, metrics ?? ['count'], Math.min(limit, 500), sortBy, sortDir);
  }

  // Raw rows
  let sorted = rows;
  if (sortBy) {
    sorted = [...rows].sort((a, b) => {
      const av = num(a[sortBy]);
      const bv = num(b[sortBy]);
      return sortDir === 'desc' ? bv - av : av - bv;
    });
  }

  return sorted.slice(0, Math.min(limit, 500)).map((row) =>
    Object.fromEntries(RAW_COLS.map((col) => [col, row[col]])),
  );
}

export async function querySummary(options: {
  filters?: Partial<{ city: string; category: string; promoIntensity: string; inventoryHealth: string }>;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
  limit?: number;
}): Promise<Record<string, unknown>[]> {
  const store = await loadData();
  const { filters = {}, sortBy = 'avgImpliedRisk', sortDir = 'desc', limit = 50 } = options;

  let rows = store.summaryData as Row[];
  if (filters.city) rows = rows.filter((r) => r.city === filters.city);
  if (filters.category) rows = rows.filter((r) => r.category === filters.category);
  if (filters.promoIntensity) rows = rows.filter((r) => r.promoIntensity === filters.promoIntensity);
  if (filters.inventoryHealth) rows = rows.filter((r) => r.inventoryHealth === filters.inventoryHealth);

  rows = [...rows].sort((a, b) => {
    const av = num(a[sortBy]);
    const bv = num(b[sortBy]);
    return sortDir === 'desc' ? bv - av : av - bv;
  });

  return rows.slice(0, Math.min(limit, 376));
}

export async function getDictionary(): Promise<DictRow[]> {
  const store = await loadData();
  return store.dictionary;
}
