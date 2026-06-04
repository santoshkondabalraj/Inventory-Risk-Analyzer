import type Anthropic from '@anthropic-ai/sdk';

export const TOOLS: Anthropic.Tool[] = [
  {
    name: 'query_inventory_data',
    description: `Filter and aggregate the SKU-level inventory dataset (725 K rows).
Use this when the user asks about inventory health, stockout risk, demand, or pricing for specific
cities, categories, SKUs, promo tiers, day types, or time bands.
Always provide groupBy + metrics for aggregate insights (e.g. "by city and promoIntensity").
Return raw rows only when the user asks for specific SKU details.`,
    input_schema: {
      type: 'object' as const,
      properties: {
        filters: {
          type: 'object',
          description: 'All fields optional. Omit a field to skip that filter.',
          properties: {
            city: {
              type: 'string',
              description: 'One of: Bengaluru, Chennai, Delhi NCR, Hyderabad, Mumbai, Pune',
            },
            category: { type: 'string', description: 'Product category (e.g. Beverages, Dairy/Bread/Batter)' },
            productId: { type: 'string', description: 'Exact SKU identifier e.g. ZEP-SYN-0001' },
            productName: { type: 'string', description: 'Case-insensitive partial product name match (e.g. "Amla", "Cheese", "Biscuit")' },
            dayType: { type: 'string', enum: ['Weekday', 'Weekend', 'Festival'] },
            timeBand: { type: 'string', enum: ['Breakfast', 'Lunch', 'Evening', 'Late Night'] },
            promoIntensity: { type: 'string', enum: ['None', 'Light', 'Medium', 'Deep'] },
            inventoryHealth: { type: 'string', enum: ['Healthy', 'Low Stock', 'Out of Stock'] },
            demandVelocityBand: { type: 'string', enum: ['Low', 'Medium', 'High', 'Very High'] },
            dateFrom: { type: 'string', description: 'ISO date YYYY-MM-DD (inclusive)' },
            dateTo: { type: 'string', description: 'ISO date YYYY-MM-DD (inclusive)' },
            stockoutOccurredInSlot: { type: 'boolean' },
          },
        },
        groupBy: {
          type: 'array',
          items: { type: 'string' },
          description: 'Columns to group by. Example: ["city", "promoIntensity"]. Use with metrics.',
        },
        metrics: {
          type: 'array',
          items: {
            type: 'string',
            enum: [
              'count',
              'avg_discountPercent',
              'avg_impliedStockoutRisk',
              'avg_intradayDemandUnits',
              'avg_dailyDemandUnits',
              'avg_openingInventoryUnits',
              'avg_closingInventoryUnits',
              'avg_replenishmentReceivedUnits',
              'avg_projectedEndOfSlotInventory',
              'avg_reorderPointUnits',
              'avg_leadTimeHours',
              'avg_daysOfCoverAtSlotDemand',
              'avg_mrp',
              'stockout_rate',
              'sum_lostSalesUnits',
            ],
          },
          description: 'Aggregation metrics to compute when groupBy is provided.',
        },
        limit: {
          type: 'integer',
          description: 'Max rows to return (default 50, max 500). Use small values for raw rows.',
        },
        sortBy: {
          type: 'string',
          description: 'Column to sort by.',
        },
        sortDir: {
          type: 'string',
          enum: ['asc', 'desc'],
        },
      },
    },
  },
  {
    name: 'query_summary_data',
    description: `Return the pre-aggregated summary table (city × category × promoIntensity × inventoryHealth).
Fast — use this for overview questions like "which cities have the highest stockout rate?".
Applies optional filters then returns matching summary rows.`,
    input_schema: {
      type: 'object' as const,
      properties: {
        filters: {
          type: 'object',
          properties: {
            city: { type: 'string' },
            category: { type: 'string' },
            promoIntensity: { type: 'string', enum: ['None', 'Light', 'Medium', 'Deep'] },
            inventoryHealth: { type: 'string', enum: ['Healthy', 'Low Stock'] },
          },
        },
        sortBy: {
          type: 'string',
          description: 'Column to sort by (e.g. avgImpliedRisk, slotStockoutRate).',
        },
        sortDir: { type: 'string', enum: ['asc', 'desc'] },
        limit: { type: 'integer', description: 'Max rows (default 50).' },
      },
    },
  },
];
