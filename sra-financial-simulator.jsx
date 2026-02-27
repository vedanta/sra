import { useState, useMemo, useCallback } from "react";
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine, ComposedChart } from "recharts";

const DEFAULTS = {
  certFee: 2.2,
  varCost: 0.6,
  fixedCost: 65,
  monitoringRev: 0.45,
  monitoringCost: 0.155,
  y1Certs: 40,
  growthRate: 0,
  years: 10,
  retentionRate: 95,
  crossSectorYear: 4,
  crossSectorCerts: 15,
};

function fmt(n, decimals = 1) {
  if (Math.abs(n) >= 1000) return `$${(n / 1000).toFixed(1)}B`;
  return `$${n.toFixed(decimals)}M`;
}

function pct(n) {
  return `${(n * 100).toFixed(1)}%`;
}

function SliderInput({ label, value, onChange, min, max, step, unit = "", prefix = "", tooltip }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 4 }}>
        <label style={{ fontSize: 11, fontFamily: "'DM Sans', sans-serif", color: "#8a8f98", letterSpacing: "0.05em", textTransform: "uppercase", fontWeight: 600 }}>
          {label}
          {tooltip && <span style={{ marginLeft: 4, cursor: "help", opacity: 0.5 }} title={tooltip}>ⓘ</span>}
        </label>
        <span style={{ fontSize: 18, fontFamily: "'Instrument Serif', Georgia, serif", color: "#e8e6e1", fontWeight: 400 }}>
          {prefix}{typeof value === "number" ? (step < 1 ? value.toFixed(step === 0.01 ? 2 : 1) : value) : value}{unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        style={{ width: "100%", accentColor: "#c9a96e", height: 2, cursor: "pointer" }}
      />
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9, color: "#555", fontFamily: "'DM Sans', sans-serif" }}>
        <span>{prefix}{min}{unit}</span>
        <span>{prefix}{max}{unit}</span>
      </div>
    </div>
  );
}

function MetricCard({ label, value, sub, accent = false, warning = false }) {
  return (
    <div style={{
      background: warning ? "rgba(180,80,60,0.08)" : accent ? "rgba(201,169,110,0.06)" : "rgba(255,255,255,0.02)",
      border: `1px solid ${warning ? "rgba(180,80,60,0.25)" : accent ? "rgba(201,169,110,0.2)" : "rgba(255,255,255,0.06)"}`,
      borderRadius: 8,
      padding: "16px 18px",
      flex: 1,
      minWidth: 140,
    }}>
      <div style={{ fontSize: 10, color: "#6b7080", textTransform: "uppercase", letterSpacing: "0.08em", fontFamily: "'DM Sans', sans-serif", fontWeight: 600, marginBottom: 6 }}>
        {label}
      </div>
      <div style={{
        fontSize: 26,
        fontFamily: "'Instrument Serif', Georgia, serif",
        color: warning ? "#b8503c" : accent ? "#c9a96e" : "#e8e6e1",
        lineHeight: 1.1,
      }}>
        {value}
      </div>
      {sub && <div style={{ fontSize: 11, color: "#6b7080", marginTop: 4, fontFamily: "'DM Sans', sans-serif" }}>{sub}</div>}
    </div>
  );
}

function TabButton({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      style={{
        background: active ? "rgba(201,169,110,0.12)" : "transparent",
        border: `1px solid ${active ? "rgba(201,169,110,0.3)" : "rgba(255,255,255,0.06)"}`,
        color: active ? "#c9a96e" : "#6b7080",
        padding: "8px 18px",
        borderRadius: 6,
        cursor: "pointer",
        fontSize: 12,
        fontFamily: "'DM Sans', sans-serif",
        fontWeight: 600,
        letterSpacing: "0.03em",
        transition: "all 0.2s",
      }}
    >
      {children}
    </button>
  );
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: "#1a1b1f",
      border: "1px solid rgba(201,169,110,0.2)",
      borderRadius: 8,
      padding: "12px 16px",
      fontFamily: "'DM Sans', sans-serif",
      fontSize: 12,
    }}>
      <div style={{ color: "#c9a96e", fontWeight: 600, marginBottom: 6 }}>Year {label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color || "#e8e6e1", marginBottom: 2, display: "flex", justifyContent: "space-between", gap: 20 }}>
          <span style={{ opacity: 0.7 }}>{p.name}</span>
          <span style={{ fontWeight: 600 }}>{typeof p.value === "number" ? fmt(p.value) : p.value}</span>
        </div>
      ))}
    </div>
  );
};

export default function SRASimulator() {
  const [params, setParams] = useState(DEFAULTS);
  const [activeTab, setActiveTab] = useState("overview");
  const [showCrossSector, setShowCrossSector] = useState(true);

  const set = useCallback((key) => (val) => setParams((p) => ({ ...p, [key]: val })), []);

  const model = useMemo(() => {
    const {
      certFee, varCost, fixedCost, monitoringRev, monitoringCost,
      y1Certs, growthRate, years, retentionRate, crossSectorYear, crossSectorCerts
    } = params;

    const contributionPerCert = certFee - varCost;
    const monitoringProfit = monitoringRev - monitoringCost;
    const breakeven = Math.floor(fixedCost / contributionPerCert);
    const grossMargin = (certFee - varCost) / certFee;

    const yearlyData = [];
    let cumulativeRevenue = 0;
    let cumulativeProfit = 0;
    let activeProjects = 0;
    let firstProfitYear = null;

    for (let y = 1; y <= years; y++) {
      const coreCerts = Math.round(y1Certs * Math.pow(1 + growthRate / 100, y - 1));
      const xSectorCerts = showCrossSector && y >= crossSectorYear ? Math.round(crossSectorCerts * Math.pow(1 + growthRate / 100, y - crossSectorYear)) : 0;
      const totalNewCerts = coreCerts + xSectorCerts;

      // Retention: some projects drop off monitoring
      activeProjects = Math.round(activeProjects * (retentionRate / 100)) + totalNewCerts;

      const certRevenue = totalNewCerts * certFee;
      const monitoringRevTotal = activeProjects * monitoringRev;
      const totalRevenue = certRevenue + monitoringRevTotal;

      const certCost = totalNewCerts * varCost;
      const monitoringCostTotal = activeProjects * monitoringCost;
      const totalVarCost = certCost + monitoringCostTotal;
      const totalCost = fixedCost + totalVarCost;

      const grossProfit = totalRevenue - totalVarCost;
      const operatingProfit = grossProfit - fixedCost;

      // Estimated headcount: base 80 + 3 per certification capacity
      const estHeadcount = 80 + Math.round(totalNewCerts * 3);
      const maxCapacity = Math.round(estHeadcount * 0.6); // ~60% of staff are cert-facing
      const capacityUtilization = maxCapacity > 0 ? Math.min(totalNewCerts / maxCapacity, 1.5) : 0;
      const fixedCostAbsorption = grossProfit / fixedCost;
      const monitoringDensity = monitoringRevTotal / fixedCost;
      const revenuePerEmployee = estHeadcount > 0 ? totalRevenue / estHeadcount : 0;
      const revenuePerProject = activeProjects > 0 ? totalRevenue / activeProjects : 0;

      // Operating leverage: % change in op profit vs % change in revenue (from Y2+)
      let operatingLeverage = null;

      cumulativeRevenue += totalRevenue;
      cumulativeProfit += operatingProfit;

      if (operatingProfit > 0 && firstProfitYear === null) firstProfitYear = y;

      yearlyData.push({
        year: y,
        newCerts: totalNewCerts,
        coreCerts,
        xSectorCerts,
        activeProjects,
        certRevenue,
        monitoringRevenue: monitoringRevTotal,
        totalRevenue,
        fixedCost,
        variableCost: totalVarCost,
        totalCost,
        grossProfit,
        operatingProfit,
        cumulativeRevenue,
        cumulativeProfit,
        operatingMargin: totalRevenue > 0 ? operatingProfit / totalRevenue : 0,
        estHeadcount,
        capacityUtilization,
        fixedCostAbsorption,
        monitoringDensity,
        revenuePerEmployee,
        revenuePerProject,
      });
    }

    // Post-process: operating leverage (Y2+)
    for (let i = 1; i < yearlyData.length; i++) {
      const prev = yearlyData[i - 1];
      const curr = yearlyData[i];
      if (prev.totalRevenue > 0 && prev.operatingProfit !== 0) {
        const revChange = (curr.totalRevenue - prev.totalRevenue) / prev.totalRevenue;
        const profitChange = (curr.operatingProfit - prev.operatingProfit) / Math.abs(prev.operatingProfit);
        curr.operatingLeverage = revChange !== 0 ? profitChange / revChange : null;
      } else {
        curr.operatingLeverage = null;
      }
    }

    return { yearlyData, breakeven, contributionPerCert, grossMargin, monitoringProfit, firstProfitYear };
  }, [params, showCrossSector]);

  const lastYear = model.yearlyData[model.yearlyData.length - 1];
  const y3 = model.yearlyData[2];

  return (
    <div style={{
      minHeight: "100vh",
      background: "#111214",
      color: "#e8e6e1",
      fontFamily: "'DM Sans', sans-serif",
    }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet" />

      {/* Header */}
      <div style={{
        borderBottom: "1px solid rgba(201,169,110,0.15)",
        padding: "24px 32px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
        flexWrap: "wrap",
        gap: 16,
      }}>
        <div style={{ flex: 1, minWidth: 280 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 6 }}>
            <div style={{
              width: 8, height: 8, borderRadius: "50%",
              background: model.firstProfitYear && model.firstProfitYear <= 3 ? "#5a9a6a" : "#c9a96e",
              boxShadow: `0 0 8px ${model.firstProfitYear && model.firstProfitYear <= 3 ? "rgba(90,154,106,0.5)" : "rgba(201,169,110,0.5)"}`,
            }} />
            <span style={{ fontSize: 10, color: "#6b7080", textTransform: "uppercase", letterSpacing: "0.12em", fontWeight: 600 }}>
              ExxonMobil
            </span>
          </div>
          <h1 style={{
            fontSize: 32,
            fontFamily: "'Instrument Serif', Georgia, serif",
            fontWeight: 400,
            margin: 0,
            color: "#c9a96e",
            letterSpacing: "-0.01em",
          }}>
            Subsurface Risk Authority
          </h1>
          <div style={{ fontSize: 16, fontFamily: "'Instrument Serif', Georgia, serif", color: "#e8e6e1", marginTop: 2, fontWeight: 400 }}>
            Financial Model Simulator
          </div>
          <div style={{ display: "inline-block", marginTop: 6 }}>
            <span style={{
              fontSize: 9,
              fontFamily: "'DM Sans', sans-serif",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.1em",
              color: "#c9a96e",
              background: "rgba(201,169,110,0.12)",
              border: "1px solid rgba(201,169,110,0.25)",
              borderRadius: 3,
              padding: "2px 8px",
              marginRight: 10,
            }}>Alpha</span>
            <span style={{ fontSize: 11, color: "#6b7080", fontFamily: "'DM Sans', sans-serif" }}>
              Business Model Innovation Proposal · CU Denver Executive MBA
            </span>
          </div>
          <div style={{ fontSize: 10, color: "#555", marginTop: 3, fontFamily: "'DM Sans', sans-serif" }}>
            V. Barooah · J. Cross · B. Ramirez · D. Wright
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 12, minWidth: 280 }}>
          <div style={{
            fontSize: 10,
            color: "#8a7a5a",
            fontFamily: "'DM Sans', sans-serif",
            background: "rgba(201,169,110,0.06)",
            border: "1px solid rgba(201,169,110,0.12)",
            borderRadius: 4,
            padding: "6px 10px",
            maxWidth: 420,
            lineHeight: 1.5,
            textAlign: "right",
          }}>
            ⚠ This simulator is for exploratory purposes only. Outputs are approximations — refer to the original proposal document as the authoritative source. Verify key figures before use in any presentation or decision context.
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <TabButton active={activeTab === "overview"} onClick={() => setActiveTab("overview")}>Overview</TabButton>
            <TabButton active={activeTab === "breakeven"} onClick={() => setActiveTab("breakeven")}>Breakeven</TabButton>
            <TabButton active={activeTab === "revenue"} onClick={() => setActiveTab("revenue")}>Revenue</TabButton>
            <TabButton active={activeTab === "profitability"} onClick={() => setActiveTab("profitability")}>Profitability</TabButton>
            <TabButton active={activeTab === "sensitivity"} onClick={() => setActiveTab("sensitivity")}>Unit Economics</TabButton>
            <TabButton active={activeTab === "efficiency"} onClick={() => setActiveTab("efficiency")}>Efficiency</TabButton>
          </div>
        </div>
      </div>

      <div style={{ display: "flex", minHeight: "calc(100vh - 85px)", flexWrap: "wrap" }}>

        {/* Sidebar Controls */}
        <div style={{
          width: 320,
          minWidth: 280,
          borderRight: "1px solid rgba(255,255,255,0.06)",
          padding: "24px 20px",
          overflowY: "auto",
          background: "rgba(0,0,0,0.15)",
          flexShrink: 0,
        }}>
          <div style={{ fontSize: 10, color: "#c9a96e", textTransform: "uppercase", letterSpacing: "0.12em", fontWeight: 700, marginBottom: 16 }}>
            ◆ Certification Economics
          </div>
          <SliderInput label="Certification Fee" value={params.certFee} onChange={set("certFee")} min={1} max={5} step={0.1} prefix="$" unit="M" tooltip="Revenue per project certification" />
          <SliderInput label="Variable Cost / Cert" value={params.varCost} onChange={set("varCost")} min={0.2} max={2} step={0.1} prefix="$" unit="M" tooltip="Direct cost per certification" />
          <SliderInput label="Annual Fixed Costs" value={params.fixedCost} onChange={set("fixedCost")} min={30} max={120} step={5} prefix="$" unit="M" tooltip="Platform operations, staff, governance" />

          <div style={{ height: 1, background: "rgba(255,255,255,0.06)", margin: "20px 0" }} />

          <div style={{ fontSize: 10, color: "#c9a96e", textTransform: "uppercase", letterSpacing: "0.12em", fontWeight: 700, marginBottom: 16 }}>
            ◆ Monitoring & Assurance
          </div>
          <SliderInput label="Monitoring Revenue" value={params.monitoringRev} onChange={set("monitoringRev")} min={0.1} max={1} step={0.05} prefix="$" unit="M/yr" tooltip="Annual monitoring revenue per active project" />
          <SliderInput label="Monitoring Cost" value={params.monitoringCost} onChange={set("monitoringCost")} min={0.05} max={0.5} step={0.01} prefix="$" unit="M/yr" tooltip="Annual monitoring cost per active project" />
          <SliderInput label="Retention Rate" value={params.retentionRate} onChange={set("retentionRate")} min={70} max={100} step={1} unit="%" tooltip="Annual project retention on monitoring" />

          <div style={{ height: 1, background: "rgba(255,255,255,0.06)", margin: "20px 0" }} />

          <div style={{ fontSize: 10, color: "#c9a96e", textTransform: "uppercase", letterSpacing: "0.12em", fontWeight: 700, marginBottom: 16 }}>
            ◆ Adoption & Growth
          </div>
          <SliderInput label="Year 1 Certifications" value={params.y1Certs} onChange={set("y1Certs")} min={5} max={80} step={1} tooltip="New certifications in launch year" />
          <SliderInput label="Annual Growth Rate" value={params.growthRate} onChange={set("growthRate")} min={-10} max={30} step={1} unit="%" tooltip="Year-over-year certification growth" />
          <SliderInput label="Projection Horizon" value={params.years} onChange={set("years")} min={3} max={15} step={1} unit=" yrs" />

          <div style={{ height: 1, background: "rgba(255,255,255,0.06)", margin: "20px 0" }} />

          <div style={{ fontSize: 10, color: "#c9a96e", textTransform: "uppercase", letterSpacing: "0.12em", fontWeight: 700, marginBottom: 16 }}>
            ◆ Cross-Sector Expansion
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", marginBottom: 12, fontSize: 12, color: "#8a8f98" }}>
            <input
              type="checkbox"
              checked={showCrossSector}
              onChange={(e) => setShowCrossSector(e.target.checked)}
              style={{ accentColor: "#c9a96e" }}
            />
            Enable cross-sector (wind, H₂, subsea)
          </label>
          {showCrossSector && (
            <>
              <SliderInput label="Expansion Start Year" value={params.crossSectorYear} onChange={set("crossSectorYear")} min={2} max={8} step={1} unit="" tooltip="Year cross-sector certifications begin" />
              <SliderInput label="Additional Certs / Year" value={params.crossSectorCerts} onChange={set("crossSectorCerts")} min={5} max={50} step={1} tooltip="New cross-sector certifications per year at launch" />
            </>
          )}

          <div style={{ marginTop: 20 }}>
            <button
              onClick={() => { setParams(DEFAULTS); setShowCrossSector(true); }}
              style={{
                width: "100%",
                padding: "10px",
                background: "transparent",
                border: "1px solid rgba(255,255,255,0.1)",
                color: "#6b7080",
                borderRadius: 6,
                cursor: "pointer",
                fontSize: 11,
                fontFamily: "'DM Sans', sans-serif",
                fontWeight: 600,
                letterSpacing: "0.05em",
                textTransform: "uppercase",
              }}
            >
              Reset to Base Case
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div style={{ flex: 1, padding: "24px 32px", minWidth: 0, overflowX: "hidden" }}>

          {/* KPI Row */}
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 28 }}>
            <MetricCard label="Breakeven Volume" value={`~${model.breakeven} certs`} sub="Annual certifications required" accent />
            <MetricCard
              label="First Profitable Year"
              value={model.firstProfitYear ? `Year ${model.firstProfitYear}` : "N/A"}
              sub={model.firstProfitYear ? `At ${model.yearlyData[model.firstProfitYear - 1]?.newCerts} certs/yr` : "Below breakeven"}
              warning={!model.firstProfitYear}
            />
            <MetricCard label={`Year ${params.years} Revenue`} value={fmt(lastYear.totalRevenue)} sub={`${fmt(lastYear.monitoringRevenue)} recurring`} />
            <MetricCard label="Cumulative Revenue" value={fmt(lastYear.cumulativeRevenue)} sub={`Over ${params.years} years`} accent />
            <MetricCard
              label="Cumulative Op. Profit"
              value={fmt(lastYear.cumulativeProfit)}
              sub={lastYear.cumulativeProfit > 0 ? `${pct(lastYear.cumulativeProfit / lastYear.cumulativeRevenue)} margin` : "Net loss"}
              warning={lastYear.cumulativeProfit < 0}
            />
          </div>
          <div style={{ fontSize: 12, color: "#e8e6e1", fontFamily: "'DM Sans', sans-serif", fontStyle: "italic", marginBottom: 4, paddingLeft: 2 }}>
            Note: Breakeven is rounded to ~{model.breakeven} certifications for simplicity. Exact breakeven is {(params.fixedCost / model.contributionPerCert).toFixed(1)} certifications at current assumptions.
          </div>
          <div style={{ fontSize: 12, color: "#e8e6e1", fontFamily: "'DM Sans', sans-serif", fontStyle: "italic", marginBottom: 24, paddingLeft: 2 }}>
            Base case assumes {params.y1Certs} certifications/year from launch. The proposal targets breakeven within 3 years under conservative adoption scenarios.
          </div>
          {activeTab === "overview" && (
            <div>
              {/* Narrative */}
              <div style={{
                background: "rgba(201,169,110,0.04)",
                border: "1px solid rgba(201,169,110,0.12)",
                borderRadius: 8,
                padding: "20px 24px",
                marginBottom: 28,
                lineHeight: 1.7,
                fontSize: 13,
                fontFamily: "'DM Sans', sans-serif",
                color: "#c8c4bc",
              }}>
                <div style={{ fontSize: 14, fontFamily: "'Instrument Serif', Georgia, serif", color: "#c9a96e", marginBottom: 12, fontWeight: 400 }}>
                  How the SRA Financial Model Works
                </div>
                <p style={{ margin: "0 0 10px" }}>
                  The Subsurface Risk Authority generates revenue by certifying subsurface risk evidence for offshore projects. Each certification produces ~$2.2M in revenue at ~73% gross margin. Once certified, projects enter a recurring monitoring cycle generating ~$0.45M/year per active project.
                </p>
                <p style={{ margin: "0 0 10px" }}>
                  The platform requires ~$65M/year in fixed operating costs. At base-case unit economics, this means ~40 certifications per year to break even on operations.
                </p>
                <p style={{ margin: "0 0 10px" }}>
                  The proposal's deployment strategy targets breakeven within 3 years, reflecting a phased ramp: securing anchor partners, establishing standards, and building institutional adoption before reaching full certification volume. The financial model assumes steady-state volume from Year 1 — <span style={{ color: "#c9a96e" }}>adjust the Year 1 Certifications slider to model a slower ramp</span> (try 15–20 to see the 3-year breakeven scenario).
                </p>
                <p style={{ margin: 0 }}>
                  As the certified base grows, recurring monitoring revenue compounds, creating operating leverage. With cross-sector expansion into offshore wind, hydrogen storage, and subsea infrastructure, the model supports a path toward $1B+ in cumulative revenue over a 10-year horizon.
                </p>
              </div>

              <div style={{ marginBottom: 32 }}>
                <h3 style={{ fontFamily: "'Instrument Serif', Georgia, serif", fontWeight: 400, fontSize: 20, marginBottom: 4, color: "#e8e6e1" }}>
                  Revenue vs. Total Cost
                </h3>
                <p style={{ fontSize: 11, color: "#6b7080", margin: "0 0 16px" }}>Operating breakeven at ~{model.breakeven} annual certifications</p>
                <ResponsiveContainer width="100%" height={340}>
                  <ComposedChart data={model.yearlyData} margin={{ top: 10, right: 20, bottom: 0, left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                    <XAxis dataKey="year" tick={{ fill: "#6b7080", fontSize: 11 }} axisLine={{ stroke: "rgba(255,255,255,0.08)" }} />
                    <YAxis tick={{ fill: "#6b7080", fontSize: 11 }} axisLine={{ stroke: "rgba(255,255,255,0.08)" }} tickFormatter={(v) => `$${v}M`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area type="monotone" dataKey="totalRevenue" fill="rgba(201,169,110,0.1)" stroke="#c9a96e" strokeWidth={2} name="Total Revenue" />
                    <Line type="monotone" dataKey="totalCost" stroke="#b8503c" strokeWidth={2} strokeDasharray="6 3" dot={false} name="Total Cost" />
                    <Line type="monotone" dataKey="fixedCost" stroke="#555" strokeWidth={1} strokeDasharray="3 3" dot={false} name="Fixed Cost" />
                    <Legend wrapperStyle={{ fontSize: 11, fontFamily: "'DM Sans', sans-serif" }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              <div>
                <h3 style={{ fontFamily: "'Instrument Serif', Georgia, serif", fontWeight: 400, fontSize: 20, marginBottom: 4, color: "#e8e6e1" }}>
                  Active Certified Projects
                </h3>
                <p style={{ fontSize: 11, color: "#6b7080", margin: "0 0 16px" }}>Cumulative base driving recurring monitoring revenue</p>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={model.yearlyData} margin={{ top: 10, right: 20, bottom: 0, left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                    <XAxis dataKey="year" tick={{ fill: "#6b7080", fontSize: 11 }} axisLine={{ stroke: "rgba(255,255,255,0.08)" }} />
                    <YAxis tick={{ fill: "#6b7080", fontSize: 11 }} axisLine={{ stroke: "rgba(255,255,255,0.08)" }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="coreCerts" stackId="a" fill="rgba(201,169,110,0.6)" name="CCS Certifications" radius={[0, 0, 0, 0]} />
                    {showCrossSector && <Bar dataKey="xSectorCerts" stackId="a" fill="rgba(110,160,201,0.6)" name="Cross-Sector" radius={[3, 3, 0, 0]} />}
                    <Line type="monotone" dataKey="activeProjects" stroke="#e8e6e1" strokeWidth={2} dot={{ fill: "#e8e6e1", r: 3 }} name="Active Projects" yAxisId={0} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {activeTab === "revenue" && (
            <div>
              <h3 style={{ fontFamily: "'Instrument Serif', Georgia, serif", fontWeight: 400, fontSize: 20, marginBottom: 4 }}>Revenue Composition</h3>
              <p style={{ fontSize: 11, color: "#6b7080", margin: "0 0 16px" }}>Certification fees vs. recurring monitoring & assurance</p>
              <ResponsiveContainer width="100%" height={380}>
                <AreaChart data={model.yearlyData} margin={{ top: 10, right: 20, bottom: 0, left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="year" tick={{ fill: "#6b7080", fontSize: 11 }} axisLine={{ stroke: "rgba(255,255,255,0.08)" }} />
                  <YAxis tick={{ fill: "#6b7080", fontSize: 11 }} axisLine={{ stroke: "rgba(255,255,255,0.08)" }} tickFormatter={(v) => `$${v}M`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="certRevenue" stackId="1" fill="rgba(201,169,110,0.3)" stroke="#c9a96e" strokeWidth={1.5} name="Certification Revenue" />
                  <Area type="monotone" dataKey="monitoringRevenue" stackId="1" fill="rgba(110,160,201,0.3)" stroke="#6ea0c9" strokeWidth={1.5} name="Monitoring Revenue" />
                  <Legend wrapperStyle={{ fontSize: 11, fontFamily: "'DM Sans', sans-serif" }} />
                </AreaChart>
              </ResponsiveContainer>

              <div style={{ marginTop: 32 }}>
                <h3 style={{ fontFamily: "'Instrument Serif', Georgia, serif", fontWeight: 400, fontSize: 20, marginBottom: 4 }}>Cumulative Revenue</h3>
                <p style={{ fontSize: 11, color: "#6b7080", margin: "0 0 16px" }}>Path to {fmt(lastYear.cumulativeRevenue)} over {params.years} years</p>
                <ResponsiveContainer width="100%" height={280}>
                  <AreaChart data={model.yearlyData} margin={{ top: 10, right: 20, bottom: 0, left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                    <XAxis dataKey="year" tick={{ fill: "#6b7080", fontSize: 11 }} axisLine={{ stroke: "rgba(255,255,255,0.08)" }} />
                    <YAxis tick={{ fill: "#6b7080", fontSize: 11 }} axisLine={{ stroke: "rgba(255,255,255,0.08)" }} tickFormatter={(v) => `$${v}M`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area type="monotone" dataKey="cumulativeRevenue" fill="rgba(201,169,110,0.08)" stroke="#c9a96e" strokeWidth={2} name="Cumulative Revenue" />
                    {lastYear.cumulativeRevenue > 1000 && <ReferenceLine y={1000} stroke="rgba(201,169,110,0.3)" strokeDasharray="6 3" label={{ value: "$1B", fill: "#c9a96e", fontSize: 11, position: "right" }} />}
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {activeTab === "profitability" && (
            <div>
              <h3 style={{ fontFamily: "'Instrument Serif', Georgia, serif", fontWeight: 400, fontSize: 20, marginBottom: 4 }}>Operating Profit</h3>
              <p style={{ fontSize: 11, color: "#6b7080", margin: "0 0 16px" }}>Annual operating profit after fixed costs</p>
              <ResponsiveContainer width="100%" height={340}>
                <ComposedChart data={model.yearlyData} margin={{ top: 10, right: 20, bottom: 0, left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="year" tick={{ fill: "#6b7080", fontSize: 11 }} axisLine={{ stroke: "rgba(255,255,255,0.08)" }} />
                  <YAxis tick={{ fill: "#6b7080", fontSize: 11 }} axisLine={{ stroke: "rgba(255,255,255,0.08)" }} tickFormatter={(v) => `$${v}M`} />
                  <Tooltip content={<CustomTooltip />} />
                  <ReferenceLine y={0} stroke="rgba(255,255,255,0.15)" strokeWidth={1} />
                  <Bar dataKey="operatingProfit" name="Operating Profit" radius={[4, 4, 0, 0]}>
                    {model.yearlyData.map((entry, i) => (
                      <rect key={i} fill={entry.operatingProfit >= 0 ? "rgba(90,154,106,0.7)" : "rgba(184,80,60,0.7)"} />
                    ))}
                  </Bar>
                  <Line type="monotone" dataKey="operatingMargin" stroke="#c9a96e" strokeWidth={2} dot={false} name="Operating Margin" yAxisId={0} />
                  <Legend wrapperStyle={{ fontSize: 11, fontFamily: "'DM Sans', sans-serif" }} />
                </ComposedChart>
              </ResponsiveContainer>

              <div style={{ marginTop: 32 }}>
                <h3 style={{ fontFamily: "'Instrument Serif', Georgia, serif", fontWeight: 400, fontSize: 20, marginBottom: 4 }}>Cumulative P&L</h3>
                <ResponsiveContainer width="100%" height={280}>
                  <AreaChart data={model.yearlyData} margin={{ top: 10, right: 20, bottom: 0, left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                    <XAxis dataKey="year" tick={{ fill: "#6b7080", fontSize: 11 }} axisLine={{ stroke: "rgba(255,255,255,0.08)" }} />
                    <YAxis tick={{ fill: "#6b7080", fontSize: 11 }} axisLine={{ stroke: "rgba(255,255,255,0.08)" }} tickFormatter={(v) => `$${v}M`} />
                    <Tooltip content={<CustomTooltip />} />
                    <ReferenceLine y={0} stroke="rgba(255,255,255,0.15)" />
                    <Area type="monotone" dataKey="cumulativeProfit" fill="rgba(90,154,106,0.1)" stroke="#5a9a6a" strokeWidth={2} name="Cumulative Op. Profit" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {activeTab === "sensitivity" && (
            <div>
              <h3 style={{ fontFamily: "'Instrument Serif', Georgia, serif", fontWeight: 400, fontSize: 20, marginBottom: 4 }}>Unit Economics</h3>
              <p style={{ fontSize: 11, color: "#6b7080", margin: "0 0 20px" }}>Per-certification and per-monitoring economics</p>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12, marginBottom: 32 }}>
                <MetricCard label="Certification Fee" value={fmt(params.certFee)} accent />
                <MetricCard label="Variable Cost" value={fmt(params.varCost)} />
                <MetricCard label="Contribution Margin" value={fmt(model.contributionPerCert)} sub={pct(model.grossMargin) + " gross margin"} accent />
                <MetricCard label="Monitoring Profit" value={fmt(model.monitoringProfit)} sub={`${fmt(params.monitoringRev)} rev – ${fmt(params.monitoringCost)} cost`} />
              </div>

              <h3 style={{ fontFamily: "'Instrument Serif', Georgia, serif", fontWeight: 400, fontSize: 20, marginBottom: 4 }}>Breakeven Sensitivity</h3>
              <p style={{ fontSize: 11, color: "#6b7080", margin: "0 0 16px" }}>Certifications needed to cover fixed costs</p>

              <ResponsiveContainer width="100%" height={300}>
                <ComposedChart
                  data={[30, 40, 50, 60, 70, 80, 90, 100, 110, 120].map((fc) => ({
                    fixedCost: fc,
                    breakeven: Math.ceil(fc / model.contributionPerCert),
                    current: fc === Math.round(params.fixedCost / 5) * 5 ? Math.ceil(fc / model.contributionPerCert) : null,
                  }))}
                  margin={{ top: 10, right: 20, bottom: 0, left: 10 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="fixedCost" tick={{ fill: "#6b7080", fontSize: 11 }} axisLine={{ stroke: "rgba(255,255,255,0.08)" }} label={{ value: "Fixed Cost ($M)", position: "bottom", fill: "#6b7080", fontSize: 10, dy: 10 }} />
                  <YAxis tick={{ fill: "#6b7080", fontSize: 11 }} axisLine={{ stroke: "rgba(255,255,255,0.08)" }} label={{ value: "Certs Needed", angle: -90, position: "insideLeft", fill: "#6b7080", fontSize: 10 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="breakeven" fill="rgba(201,169,110,0.3)" name="Breakeven Certs" radius={[4, 4, 0, 0]} />
                  <ReferenceLine y={params.y1Certs} stroke="#5a9a6a" strokeDasharray="6 3" label={{ value: `Y1 Target: ${params.y1Certs}`, fill: "#5a9a6a", fontSize: 10, position: "right" }} />
                </ComposedChart>
              </ResponsiveContainer>

              {/* Data Table */}
              <div style={{ marginTop: 32 }}>
                <h3 style={{ fontFamily: "'Instrument Serif', Georgia, serif", fontWeight: 400, fontSize: 20, marginBottom: 12 }}>Projection Table</h3>
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, fontFamily: "'DM Sans', sans-serif" }}>
                    <thead>
                      <tr style={{ borderBottom: "1px solid rgba(201,169,110,0.2)" }}>
                        {["Year", "New Certs", "Active", "Revenue", "Mon. Rev", "Op. Profit", "Margin", "Cum. Rev"].map((h) => (
                          <th key={h} style={{ padding: "8px 10px", textAlign: "right", color: "#c9a96e", fontWeight: 600, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.05em" }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {model.yearlyData.map((d) => (
                        <tr key={d.year} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                          <td style={{ padding: "7px 10px", textAlign: "right", color: "#c9a96e" }}>{d.year}</td>
                          <td style={{ padding: "7px 10px", textAlign: "right" }}>{d.newCerts}</td>
                          <td style={{ padding: "7px 10px", textAlign: "right" }}>{d.activeProjects}</td>
                          <td style={{ padding: "7px 10px", textAlign: "right" }}>{fmt(d.totalRevenue)}</td>
                          <td style={{ padding: "7px 10px", textAlign: "right", color: "#6ea0c9" }}>{fmt(d.monitoringRevenue)}</td>
                          <td style={{ padding: "7px 10px", textAlign: "right", color: d.operatingProfit >= 0 ? "#5a9a6a" : "#b8503c" }}>{fmt(d.operatingProfit)}</td>
                          <td style={{ padding: "7px 10px", textAlign: "right", color: "#6b7080" }}>{d.totalRevenue > 0 ? pct(d.operatingMargin) : "—"}</td>
                          <td style={{ padding: "7px 10px", textAlign: "right", fontWeight: 600 }}>{fmt(d.cumulativeRevenue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === "breakeven" && (() => {
            // Generate breakeven curve data: revenue & cost across certification volumes
            const beCurveData = [];
            for (let c = 0; c <= 100; c += 1) {
              const rev = c * params.certFee;
              const cost = params.fixedCost + c * params.varCost;
              beCurveData.push({
                certs: c,
                revenue: rev,
                totalCost: cost,
                fixedCost: params.fixedCost,
                profit: rev - cost,
              });
            }

            // Sensitivity: breakeven at different fee levels
            const feeSensitivity = [1.5, 1.8, 2.0, 2.2, 2.5, 3.0, 3.5].map((fee) => {
              const contrib = fee - params.varCost;
              return {
                fee: `$${fee}M`,
                breakeven: contrib > 0 ? Math.floor(params.fixedCost / contrib) : 999,
                contribution: contrib,
              };
            });

            // Cumulative P&L for payback view
            const paybackData = model.yearlyData.map((d) => ({
              year: d.year,
              cumulativeProfit: d.cumulativeProfit,
              annualProfit: d.operatingProfit,
            }));

            return (
              <div>
                <h3 style={{ fontFamily: "'Instrument Serif', Georgia, serif", fontWeight: 400, fontSize: 20, marginBottom: 4 }}>
                  Breakeven Analysis
                </h3>
                <p style={{ fontSize: 11, color: "#6b7080", margin: "0 0 16px" }}>
                  Revenue vs. total cost across certification volumes — breakeven at ~{model.breakeven} certifications
                </p>
                <ResponsiveContainer width="100%" height={400}>
                  <ComposedChart data={beCurveData} margin={{ top: 20, right: 30, bottom: 30, left: 20 }}>
                    <defs>
                      <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#c9a96e" stopOpacity={0.25} />
                        <stop offset="100%" stopColor="#c9a96e" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="profitGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#5a9a6a" stopOpacity={0.3} />
                        <stop offset="100%" stopColor="#5a9a6a" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis
                      dataKey="certs"
                      tick={{ fill: "#8a8f98", fontSize: 11 }}
                      axisLine={{ stroke: "rgba(255,255,255,0.1)" }}
                      label={{ value: "Annual Certifications", position: "bottom", fill: "#8a8f98", fontSize: 11, dy: 14 }}
                    />
                    <YAxis
                      tick={{ fill: "#8a8f98", fontSize: 11 }}
                      axisLine={{ stroke: "rgba(255,255,255,0.1)" }}
                      tickFormatter={(v) => `$${v}M`}
                    />
                    <Tooltip content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null;
                      const rev = payload.find(p => p.dataKey === "revenue")?.value || 0;
                      const cost = payload.find(p => p.dataKey === "totalCost")?.value || 0;
                      const profit = rev - cost;
                      return (
                        <div style={{ background: "#1a1b1f", border: "1px solid rgba(201,169,110,0.2)", borderRadius: 8, padding: "14px 18px", fontFamily: "'DM Sans', sans-serif", fontSize: 12 }}>
                          <div style={{ color: "#c9a96e", fontWeight: 600, marginBottom: 8, fontSize: 13 }}>{label} Certifications</div>
                          {payload.filter(p => p.dataKey !== "profit").map((p, i) => (
                            <div key={i} style={{ color: p.color, marginBottom: 3, display: "flex", justifyContent: "space-between", gap: 24 }}>
                              <span style={{ opacity: 0.7 }}>{p.name}</span>
                              <span style={{ fontWeight: 600 }}>${p.value.toFixed(1)}M</span>
                            </div>
                          ))}
                          <div style={{ borderTop: "1px solid rgba(255,255,255,0.1)", marginTop: 8, paddingTop: 8, color: profit >= 0 ? "#5a9a6a" : "#b8503c", display: "flex", justifyContent: "space-between", gap: 24, fontWeight: 700, fontSize: 13 }}>
                            <span>{profit >= 0 ? "Profit" : "Loss"}</span>
                            <span>${Math.abs(profit).toFixed(1)}M</span>
                          </div>
                        </div>
                      );
                    }} />
                    <ReferenceLine
                      x={model.breakeven}
                      stroke="#c9a96e"
                      strokeWidth={2}
                      strokeDasharray="8 4"
                      label={{ value: `Breakeven ≈ ${model.breakeven} certs`, fill: "#c9a96e", fontSize: 12, fontWeight: 600, position: "insideTopRight" }}
                    />
                    <ReferenceLine
                      x={params.y1Certs}
                      stroke="#5a9a6a"
                      strokeWidth={2}
                      strokeDasharray="8 4"
                      label={{ value: `Y1 Target: ${params.y1Certs}`, fill: "#5a9a6a", fontSize: 12, fontWeight: 600, position: "insideTopLeft" }}
                    />
                    <Area type="monotone" dataKey="revenue" fill="url(#revenueGrad)" stroke="#c9a96e" strokeWidth={2.5} name="Revenue" dot={false} />
                    <Line type="monotone" dataKey="totalCost" stroke="#e05545" strokeWidth={2.5} dot={false} name="Total Cost" />
                    <Line type="monotone" dataKey="fixedCost" stroke="#666" strokeWidth={1.5} strokeDasharray="4 4" dot={false} name="Fixed Cost" />
                    <Legend wrapperStyle={{ fontSize: 12, fontFamily: "'DM Sans', sans-serif", paddingTop: 8 }} />
                  </ComposedChart>
                </ResponsiveContainer>

                {/* Profit/Loss zone chart */}
                <div style={{ marginTop: 32 }}>
                  <h3 style={{ fontFamily: "'Instrument Serif', Georgia, serif", fontWeight: 400, fontSize: 20, marginBottom: 4 }}>
                    Profit / Loss by Volume
                  </h3>
                  <p style={{ fontSize: 11, color: "#6b7080", margin: "0 0 16px" }}>
                    Operating profit at each certification volume — green above breakeven, red below
                  </p>
                  <ResponsiveContainer width="100%" height={260}>
                    <AreaChart data={beCurveData.filter((_, i) => i % 2 === 0)} margin={{ top: 10, right: 30, bottom: 20, left: 20 }}>
                      <defs>
                        <linearGradient id="profitZoneGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#5a9a6a" stopOpacity={0.4} />
                          <stop offset="100%" stopColor="#5a9a6a" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="certs" tick={{ fill: "#8a8f98", fontSize: 11 }} axisLine={{ stroke: "rgba(255,255,255,0.1)" }} label={{ value: "Annual Certifications", position: "bottom", fill: "#8a8f98", fontSize: 11, dy: 14 }} />
                      <YAxis tick={{ fill: "#8a8f98", fontSize: 11 }} axisLine={{ stroke: "rgba(255,255,255,0.1)" }} tickFormatter={(v) => `$${v}M`} />
                      <Tooltip content={({ active, payload, label }) => {
                        if (!active || !payload?.length) return null;
                        const val = payload[0]?.value || 0;
                        return (
                          <div style={{ background: "#1a1b1f", border: "1px solid rgba(201,169,110,0.2)", borderRadius: 8, padding: "12px 16px", fontFamily: "'DM Sans', sans-serif", fontSize: 12 }}>
                            <div style={{ color: "#c9a96e", fontWeight: 600, marginBottom: 6 }}>{label} Certifications</div>
                            <div style={{ color: val >= 0 ? "#5a9a6a" : "#e05545", fontWeight: 700 }}>{val >= 0 ? "Profit" : "Loss"}: ${Math.abs(val).toFixed(1)}M</div>
                          </div>
                        );
                      }} />
                      <ReferenceLine y={0} stroke="rgba(255,255,255,0.2)" strokeWidth={1.5} />
                      <ReferenceLine x={model.breakeven} stroke="#c9a96e" strokeDasharray="8 4" strokeWidth={1.5} />
                      <Area type="monotone" dataKey="profit" fill="url(#profitZoneGrad)" stroke="#5a9a6a" strokeWidth={2} name="Operating Profit" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                {/* Fee Sensitivity */}
                <div style={{ marginTop: 32 }}>
                  <h3 style={{ fontFamily: "'Instrument Serif', Georgia, serif", fontWeight: 400, fontSize: 20, marginBottom: 4 }}>
                    Breakeven Sensitivity by Certification Fee
                  </h3>
                  <p style={{ fontSize: 11, color: "#6b7080", margin: "0 0 16px" }}>
                    How fee changes shift the breakeven volume (at ${params.fixedCost}M fixed cost, ${params.varCost}M variable cost)
                  </p>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={feeSensitivity} margin={{ top: 10, right: 20, bottom: 20, left: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                      <XAxis
                        dataKey="fee"
                        tick={{ fill: "#6b7080", fontSize: 11 }}
                        axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
                        label={{ value: "Certification Fee", position: "bottom", fill: "#6b7080", fontSize: 10, dy: 10 }}
                      />
                      <YAxis
                        tick={{ fill: "#6b7080", fontSize: 11 }}
                        axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
                        label={{ value: "Certs to Breakeven", angle: -90, position: "insideLeft", fill: "#6b7080", fontSize: 10 }}
                      />
                      <Tooltip content={({ active, payload, label }) => {
                        if (!active || !payload?.length) return null;
                        return (
                          <div style={{ background: "#1a1b1f", border: "1px solid rgba(201,169,110,0.2)", borderRadius: 8, padding: "12px 16px", fontFamily: "'DM Sans', sans-serif", fontSize: 12 }}>
                            <div style={{ color: "#c9a96e", fontWeight: 600, marginBottom: 6 }}>Fee: {label}</div>
                            <div style={{ color: "#e8e6e1", marginBottom: 2 }}>Breakeven: {payload[0].value} certifications</div>
                            <div style={{ color: "#6b7080" }}>Contribution: ${feeSensitivity.find(f => f.fee === label)?.contribution.toFixed(1)}M/cert</div>
                          </div>
                        );
                      }} />
                      <ReferenceLine y={params.y1Certs} stroke="rgba(90,154,106,0.4)" strokeDasharray="6 3" label={{ value: `Y1 Target: ${params.y1Certs}`, fill: "#5a9a6a", fontSize: 10, position: "right" }} />
                      <Bar dataKey="breakeven" name="Certs to Breakeven" radius={[4, 4, 0, 0]}>
                        {feeSensitivity.map((entry, i) => (
                          <rect key={i} fill={entry.breakeven <= params.y1Certs ? "rgba(90,154,106,0.6)" : "rgba(184,80,60,0.5)"} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Payback Timeline */}
                <div style={{ marginTop: 32 }}>
                  <h3 style={{ fontFamily: "'Instrument Serif', Georgia, serif", fontWeight: 400, fontSize: 20, marginBottom: 4 }}>
                    Cumulative Payback
                  </h3>
                  <p style={{ fontSize: 11, color: "#6b7080", margin: "0 0 16px" }}>
                    Cumulative operating profit over time — shows when total investment is recovered
                  </p>
                  <ResponsiveContainer width="100%" height={300}>
                    <ComposedChart data={paybackData} margin={{ top: 10, right: 20, bottom: 0, left: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                      <XAxis dataKey="year" tick={{ fill: "#6b7080", fontSize: 11 }} axisLine={{ stroke: "rgba(255,255,255,0.08)" }} />
                      <YAxis tick={{ fill: "#6b7080", fontSize: 11 }} axisLine={{ stroke: "rgba(255,255,255,0.08)" }} tickFormatter={(v) => `$${v}M`} />
                      <Tooltip content={({ active, payload, label }) => {
                        if (!active || !payload?.length) return null;
                        return (
                          <div style={{ background: "#1a1b1f", border: "1px solid rgba(201,169,110,0.2)", borderRadius: 8, padding: "12px 16px", fontFamily: "'DM Sans', sans-serif", fontSize: 12 }}>
                            <div style={{ color: "#c9a96e", fontWeight: 600, marginBottom: 6 }}>Year {label}</div>
                            {payload.map((p, i) => (
                              <div key={i} style={{ color: p.color, marginBottom: 2, display: "flex", justifyContent: "space-between", gap: 20 }}>
                                <span style={{ opacity: 0.7 }}>{p.name}</span>
                                <span style={{ fontWeight: 600 }}>${p.value.toFixed(1)}M</span>
                              </div>
                            ))}
                          </div>
                        );
                      }} />
                      <ReferenceLine y={0} stroke="rgba(255,255,255,0.15)" strokeWidth={1} />
                      <Bar dataKey="annualProfit" name="Annual Op. Profit" radius={[4, 4, 0, 0]}>
                        {paybackData.map((entry, i) => (
                          <rect key={i} fill={entry.annualProfit >= 0 ? "rgba(90,154,106,0.3)" : "rgba(184,80,60,0.3)"} />
                        ))}
                      </Bar>
                      <Line type="monotone" dataKey="cumulativeProfit" stroke="#c9a96e" strokeWidth={2.5} dot={{ fill: "#c9a96e", r: 4 }} name="Cumulative Profit" />
                      <Legend wrapperStyle={{ fontSize: 11, fontFamily: "'DM Sans', sans-serif" }} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>
            );
          })()}

          {activeTab === "efficiency" && (
            <div>
              {/* KPI cards for latest year */}
              <h3 style={{ fontFamily: "'Instrument Serif', Georgia, serif", fontWeight: 400, fontSize: 20, marginBottom: 4 }}>
                Platform Efficiency — Year {params.years} Snapshot
              </h3>
              <p style={{ fontSize: 11, color: "#6b7080", margin: "0 0 16px" }}>Key metrics measuring operational leverage, utilization, and revenue density</p>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12, marginBottom: 32 }}>
                <MetricCard
                  label="Fixed Cost Absorption"
                  value={`${(lastYear.fixedCostAbsorption * 100).toFixed(0)}%`}
                  sub={lastYear.fixedCostAbsorption >= 1 ? "Fully absorbed" : "Below breakeven"}
                  accent={lastYear.fixedCostAbsorption >= 1}
                  warning={lastYear.fixedCostAbsorption < 1}
                />
                <MetricCard
                  label="Monitoring Density"
                  value={`${(lastYear.monitoringDensity * 100).toFixed(0)}%`}
                  sub="Recurring rev / fixed costs"
                  accent={lastYear.monitoringDensity > 0.5}
                />
                <MetricCard
                  label="Rev / Employee"
                  value={fmt(lastYear.revenuePerEmployee)}
                  sub={`~${lastYear.estHeadcount} est. headcount`}
                />
                <MetricCard
                  label="Rev / Active Project"
                  value={fmt(lastYear.revenuePerProject)}
                  sub={`${lastYear.activeProjects} active projects`}
                />
              </div>

              {/* Fixed Cost Absorption over time */}
              <h3 style={{ fontFamily: "'Instrument Serif', Georgia, serif", fontWeight: 400, fontSize: 20, marginBottom: 4 }}>
                Fixed Cost Absorption Rate
              </h3>
              <p style={{ fontSize: 11, color: "#6b7080", margin: "0 0 16px" }}>Gross profit as % of fixed costs — 100% = breakeven</p>
              <ResponsiveContainer width="100%" height={280}>
                <ComposedChart data={model.yearlyData} margin={{ top: 10, right: 20, bottom: 0, left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="year" tick={{ fill: "#6b7080", fontSize: 11 }} axisLine={{ stroke: "rgba(255,255,255,0.08)" }} />
                  <YAxis tick={{ fill: "#6b7080", fontSize: 11 }} axisLine={{ stroke: "rgba(255,255,255,0.08)" }} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} />
                  <Tooltip content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    return (
                      <div style={{ background: "#1a1b1f", border: "1px solid rgba(201,169,110,0.2)", borderRadius: 8, padding: "12px 16px", fontFamily: "'DM Sans', sans-serif", fontSize: 12 }}>
                        <div style={{ color: "#c9a96e", fontWeight: 600, marginBottom: 6 }}>Year {label}</div>
                        {payload.map((p, i) => (
                          <div key={i} style={{ color: p.color, marginBottom: 2, display: "flex", justifyContent: "space-between", gap: 20 }}>
                            <span style={{ opacity: 0.7 }}>{p.name}</span>
                            <span style={{ fontWeight: 600 }}>{(p.value * 100).toFixed(1)}%</span>
                          </div>
                        ))}
                      </div>
                    );
                  }} />
                  <ReferenceLine y={1} stroke="rgba(90,154,106,0.4)" strokeDasharray="6 3" label={{ value: "Breakeven", fill: "#5a9a6a", fontSize: 10, position: "right" }} />
                  <Area type="monotone" dataKey="fixedCostAbsorption" fill="rgba(201,169,110,0.08)" stroke="#c9a96e" strokeWidth={2} name="Absorption Rate" />
                  <Legend wrapperStyle={{ fontSize: 11, fontFamily: "'DM Sans', sans-serif" }} />
                </ComposedChart>
              </ResponsiveContainer>

              {/* Monitoring Density */}
              <div style={{ marginTop: 32 }}>
                <h3 style={{ fontFamily: "'Instrument Serif', Georgia, serif", fontWeight: 400, fontSize: 20, marginBottom: 4 }}>
                  Monitoring Density
                </h3>
                <p style={{ fontSize: 11, color: "#6b7080", margin: "0 0 16px" }}>Recurring monitoring revenue as a ratio of fixed costs — shows compounding platform value</p>
                <ResponsiveContainer width="100%" height={280}>
                  <AreaChart data={model.yearlyData} margin={{ top: 10, right: 20, bottom: 0, left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                    <XAxis dataKey="year" tick={{ fill: "#6b7080", fontSize: 11 }} axisLine={{ stroke: "rgba(255,255,255,0.08)" }} />
                    <YAxis tick={{ fill: "#6b7080", fontSize: 11 }} axisLine={{ stroke: "rgba(255,255,255,0.08)" }} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} />
                    <Tooltip content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null;
                      return (
                        <div style={{ background: "#1a1b1f", border: "1px solid rgba(201,169,110,0.2)", borderRadius: 8, padding: "12px 16px", fontFamily: "'DM Sans', sans-serif", fontSize: 12 }}>
                          <div style={{ color: "#c9a96e", fontWeight: 600, marginBottom: 6 }}>Year {label}</div>
                          {payload.map((p, i) => (
                            <div key={i} style={{ color: p.color, marginBottom: 2, display: "flex", justifyContent: "space-between", gap: 20 }}>
                              <span style={{ opacity: 0.7 }}>{p.name}</span>
                              <span style={{ fontWeight: 600 }}>{(p.value * 100).toFixed(1)}%</span>
                            </div>
                          ))}
                        </div>
                      );
                    }} />
                    <Area type="monotone" dataKey="monitoringDensity" fill="rgba(110,160,201,0.1)" stroke="#6ea0c9" strokeWidth={2} name="Monitoring Density" />
                    <Legend wrapperStyle={{ fontSize: 11, fontFamily: "'DM Sans', sans-serif" }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Revenue per Employee & per Project */}
              <div style={{ marginTop: 32 }}>
                <h3 style={{ fontFamily: "'Instrument Serif', Georgia, serif", fontWeight: 400, fontSize: 20, marginBottom: 4 }}>
                  Revenue Efficiency
                </h3>
                <p style={{ fontSize: 11, color: "#6b7080", margin: "0 0 16px" }}>Revenue per employee and per active project over time</p>
                <ResponsiveContainer width="100%" height={300}>
                  <ComposedChart data={model.yearlyData} margin={{ top: 10, right: 20, bottom: 0, left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                    <XAxis dataKey="year" tick={{ fill: "#6b7080", fontSize: 11 }} axisLine={{ stroke: "rgba(255,255,255,0.08)" }} />
                    <YAxis tick={{ fill: "#6b7080", fontSize: 11 }} axisLine={{ stroke: "rgba(255,255,255,0.08)" }} tickFormatter={(v) => `$${v.toFixed(1)}M`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="revenuePerEmployee" fill="rgba(201,169,110,0.4)" name="Rev / Employee" radius={[4, 4, 0, 0]} />
                    <Line type="monotone" dataKey="revenuePerProject" stroke="#5a9a6a" strokeWidth={2} dot={{ fill: "#5a9a6a", r: 3 }} name="Rev / Active Project" />
                    <Legend wrapperStyle={{ fontSize: 11, fontFamily: "'DM Sans', sans-serif" }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              {/* Efficiency Data Table */}
              <div style={{ marginTop: 32 }}>
                <h3 style={{ fontFamily: "'Instrument Serif', Georgia, serif", fontWeight: 400, fontSize: 20, marginBottom: 12 }}>Efficiency Table</h3>
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, fontFamily: "'DM Sans', sans-serif" }}>
                    <thead>
                      <tr style={{ borderBottom: "1px solid rgba(201,169,110,0.2)" }}>
                        {["Year", "Headcount", "Absorption", "Mon. Density", "Rev/Emp", "Rev/Project", "Op. Leverage"].map((h) => (
                          <th key={h} style={{ padding: "8px 10px", textAlign: "right", color: "#c9a96e", fontWeight: 600, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.05em" }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {model.yearlyData.map((d) => (
                        <tr key={d.year} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                          <td style={{ padding: "7px 10px", textAlign: "right", color: "#c9a96e" }}>{d.year}</td>
                          <td style={{ padding: "7px 10px", textAlign: "right" }}>~{d.estHeadcount}</td>
                          <td style={{ padding: "7px 10px", textAlign: "right", color: d.fixedCostAbsorption >= 1 ? "#5a9a6a" : "#b8503c" }}>{(d.fixedCostAbsorption * 100).toFixed(0)}%</td>
                          <td style={{ padding: "7px 10px", textAlign: "right", color: "#6ea0c9" }}>{(d.monitoringDensity * 100).toFixed(0)}%</td>
                          <td style={{ padding: "7px 10px", textAlign: "right" }}>{fmt(d.revenuePerEmployee)}</td>
                          <td style={{ padding: "7px 10px", textAlign: "right" }}>{fmt(d.revenuePerProject)}</td>
                          <td style={{ padding: "7px 10px", textAlign: "right", color: "#6b7080" }}>{d.operatingLeverage != null ? `${d.operatingLeverage.toFixed(1)}x` : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Footer */}
          <div style={{
            marginTop: 40,
            paddingTop: 16,
            borderTop: "1px solid rgba(255,255,255,0.04)",
            fontSize: 10,
            color: "#444",
            fontFamily: "'DM Sans', sans-serif",
          }}>
            Subsurface Risk Authority — Financial Model Simulator · Based on ExxonMobil SRA Business Model Innovation Proposal · CU Denver eMBA
          </div>
        </div>
      </div>
    </div>
  );
}
