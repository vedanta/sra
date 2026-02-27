# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Is

A standalone React JSX component (`sra-financial-simulator.jsx`) that implements an interactive financial model simulator for the **Subsurface Risk Authority (SRA)** — an ExxonMobil business model innovation proposal from the CU Denver Executive MBA program.

There is no build system, package.json, or test suite. This file is designed to be imported into an existing React application.

## Dependencies

The component expects these as peer dependencies from the host app:
- **React** (useState, useMemo, useCallback)
- **Recharts** (LineChart, AreaChart, BarChart, ComposedChart, and related sub-components)
- **Google Fonts**: DM Sans and Instrument Serif (loaded via `<link>` tag inside the component)

## Architecture

Everything lives in a single ~1025-line file with this structure:

- **`DEFAULTS` constant** (line ~4): Base-case financial assumptions (cert fees, costs, growth rates, etc.)
- **Utility functions**: `fmt()` for currency formatting, `pct()` for percentages
- **UI primitives**: `SliderInput`, `MetricCard`, `TabButton`, `CustomTooltip` — all use inline styles with a dark theme (background `#111214`, accent `#c9a96e`)
- **`SRASimulator` (default export)**: Main component containing:
  - **State**: `params` (all slider values), `activeTab`, `showCrossSector`
  - **`model` (useMemo)**: Core financial computation — iterates year-by-year calculating certifications, revenue, costs, margins, breakeven, operating leverage, headcount estimates, and efficiency metrics
  - **Layout**: Fixed sidebar (320px) with grouped sliders + main content area with 6 tabs

## Tab Views

| Tab | What it shows |
|-----|--------------|
| Overview | Narrative explanation, Revenue vs Cost chart, Active Projects bar chart |
| Breakeven | Volume-based breakeven curves, profit/loss zones, fee sensitivity, payback timeline |
| Revenue | Revenue composition (cert vs monitoring), cumulative revenue |
| Profitability | Operating profit bars, cumulative P&L |
| Unit Economics | Per-cert metrics, breakeven sensitivity table, full projection data table |
| Efficiency | Fixed cost absorption, monitoring density, revenue per employee/project |

## Styling Conventions

All styling is inline (no CSS files or CSS-in-JS library). The design system uses:
- Dark background: `#111214`
- Gold accent: `#c9a96e`
- Text: `#e8e6e1` (primary), `#6b7080` (secondary), `#8a8f98` (labels)
- Green (positive): `#5a9a6a`
- Red (negative/warning): `#b8503c`
- Fonts: `'Instrument Serif'` for headings/values, `'DM Sans'` for labels/body

## Financial Model Notes

All monetary values are in **millions USD**. The model computes year-over-year projections where:
- New certifications generate one-time revenue at `certFee` per cert
- Certified projects enter recurring monitoring (revenue `monitoringRev`, cost `monitoringCost` per project/year)
- Projects churn based on `retentionRate`
- Cross-sector expansion adds additional certs starting at `crossSectorYear`
- Breakeven = `fixedCost / (certFee - varCost)`
