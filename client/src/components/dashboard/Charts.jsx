import { useContext, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { BarChart3, Table2 } from "lucide-react"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { themeContext } from "../../contexts/initialContext"
import { CHART_COLORS } from "../../constants/chart"
import { fadeUp } from "../../constants/motion"
import Segmented from "../ui/Segmented"

// Warna chart ikut tema yang aktif (light/dark dipilih terpisah, bukan dibalik otomatis)
function useChartColors() {
  const { resolved } = useContext(themeContext)
  return CHART_COLORS[resolved] || CHART_COLORS.light
}

function ChartTooltip({ active, payload, label, labelFormatter }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-xs shadow-[var(--shadow-lift)] backdrop-blur dark:border-white/10 dark:bg-slate-900/95">
      <p className="mb-1 font-semibold text-slate-900 dark:text-white">
        {labelFormatter ? labelFormatter(label) : label}
      </p>
      {payload.map((item) => (
        <p key={item.dataKey} className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
          <span className="h-2 w-2 rounded-full" style={{ background: item.color || item.fill }} />
          {item.name}: <span className="font-semibold tabular-nums">{item.value}</span>
        </p>
      ))}
    </div>
  )
}

// Kartu chart dengan toggle Chart/Table (tabel = alternatif aksesibel)
export function ChartCard({ title, description, icon: Icon, columns, rows, legend, children, className = "" }) {
  const [view, setView] = useState("chart")
  const id = title.toLowerCase().replace(/\W+/g, "-")

  return (
    <motion.section variants={fadeUp} className={`surface flex flex-col p-5 ${className}`}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {Icon && (
            <span className="rounded-lg bg-brand-50 p-1.5 text-brand-600 dark:bg-brand-400/10 dark:text-brand-300">
              <Icon className="h-4 w-4" />
            </span>
          )}
          <div>
            <h2 className="text-sm font-semibold">{title}</h2>
            {description && <p className="text-xs text-slate-500">{description}</p>}
          </div>
        </div>
        <Segmented
          id={id}
          size="sm"
          value={view}
          onChange={setView}
          options={[
            { value: "chart", label: "Chart view", icon: BarChart3, iconOnly: true },
            { value: "table", label: "Table view", icon: Table2, iconOnly: true },
          ]}
        />
      </div>

      {legend && view === "chart" && (
        <div className="mb-3 flex flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-400">
          {legend.map((item) => (
            <span key={item.label} className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: item.color }} /> {item.label}
            </span>
          ))}
        </div>
      )}

      <div className="relative min-h-56 flex-1">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="h-full"
          >
            {view === "chart" ? (
              children
            ) : (
              <div className="scrollbar-thin max-h-64 overflow-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-left text-xs text-slate-500 dark:border-white/5">
                      {columns.map((col) => (
                        <th key={col.key} className={`py-2 font-medium ${col.numeric ? "text-right" : ""}`}>
                          {col.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, i) => (
                      <tr key={i} className="border-b border-slate-50 last:border-0 dark:border-white/[0.03]">
                        {columns.map((col) => (
                          <td
                            key={col.key}
                            className={`py-2 ${col.numeric ? "text-right font-semibold tabular-nums" : "text-slate-600 dark:text-slate-300"}`}
                          >
                            {row[col.key]}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.section>
  )
}

export function TrendArea({ data, labelFormatter }) {
  const colors = useChartColors()
  return (
    <ResponsiveContainer width="100%" height={230}>
      <AreaChart data={data} margin={{ top: 18, right: 8, left: -24, bottom: 0 }}>
        <defs>
          <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colors.primary} stopOpacity={0.35} />
            <stop offset="100%" stopColor={colors.primary} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke={colors.grid} />
        <XAxis
          dataKey="date"
          tickFormatter={labelFormatter}
          tick={{ fill: colors.text, fontSize: 11 }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis allowDecimals={false} tick={{ fill: colors.text, fontSize: 11 }} axisLine={false} tickLine={false} />
        <Tooltip
          content={<ChartTooltip labelFormatter={labelFormatter} />}
          cursor={{ stroke: colors.text, strokeDasharray: "4 4" }}
        />
        <Area
          type="monotone"
          dataKey="created"
          name="New tickets"
          stroke={colors.primary}
          strokeWidth={2}
          fill="url(#trendFill)"
          dot={{ r: 3, fill: colors.primary, strokeWidth: 0 }}
          activeDot={{ r: 5, stroke: "var(--color-white)", strokeWidth: 2 }}
          animationDuration={900}
        >
          <LabelList dataKey="created" position="top" offset={8} fill={colors.label} fontSize={11} fontWeight={600} />
        </Area>
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function HorizontalBars({ data }) {
  const colors = useChartColors()
  const height = Math.max(180, data.length * 38)
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 32, left: 0, bottom: 0 }} barCategoryGap={8}>
        <XAxis type="number" hide allowDecimals={false} />
        <YAxis
          type="category"
          dataKey="name"
          width={110}
          tick={{ fill: colors.text, fontSize: 12 }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: colors.cursor }} />
        <Bar
          dataKey="count"
          name="Tickets"
          fill={colors.primary}
          radius={[0, 4, 4, 0]}
          maxBarSize={20}
          animationDuration={800}
        >
          <LabelList dataKey="count" position="right" fill={colors.label} fontSize={12} fontWeight={600} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export function WorkloadBars({ data }) {
  const colors = useChartColors()
  return (
    <ResponsiveContainer width="100%" height={230}>
      <BarChart data={data} margin={{ top: 18, right: 8, left: -24, bottom: 0 }} barGap={2}>
        <CartesianGrid vertical={false} stroke={colors.grid} />
        <XAxis dataKey="username" tick={{ fill: colors.text, fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis allowDecimals={false} tick={{ fill: colors.text, fontSize: 11 }} axisLine={false} tickLine={false} />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: colors.cursor }} />
        <Bar
          dataKey="active"
          name="Active"
          fill={colors.primary}
          radius={[4, 4, 0, 0]}
          maxBarSize={28}
          animationDuration={800}
        >
          <LabelList dataKey="active" position="top" fill={colors.label} fontSize={11} fontWeight={600} />
        </Bar>
        <Bar
          dataKey="done"
          name="Resolved / closed"
          fill={colors.secondary}
          radius={[4, 4, 0, 0]}
          maxBarSize={28}
          animationDuration={800}
        >
          <LabelList dataKey="done" position="top" fill={colors.label} fontSize={11} fontWeight={600} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
