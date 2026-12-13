import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { api } from "../api";
import { loadDashboardData } from "../dashboardData";
import { useAuth } from "../context/AuthContext";
import Forecast from "../components/Forecast";
import RingkasanAI from "../components/RingkasanAI";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  TrendingUp,
  TrendingDown,
  Upload,
  Download,
  Filter,
  Calendar,
  Coins,
  ShoppingBag,
  Scale,
  Receipt,
  AlertCircle,
  Info,
  Database,
} from "lucide-react";

// ============================================================
// 1. KONFIGURASI WARNA & KONSTANTA (GOLDTRACK)
// ============================================================
const GOLD = "#D4AF37";
const COPPER = "#B87333";
const PALETTE = [
  "#D4AF37",
  "#B87333",
  "#8C8577",
  "#E8C766",
  "#9C7A1E",
  "#A67C52",
];

const REQUIRED_TX = [
  "tanggal",
  "nama_barang",
  "kategori_barang",
  "jenis_emas",
  "ongkos_bikin",
  "berat_emas",
  "harga_emas",
  "total_harga_emas",
  "total_bayar",
];

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];
const WEEKDAY_NAMES = [
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
  "Minggu",
];

// ============================================================
// 2. FUNGSI PARSING CSV & FORMATTING
// ============================================================
function parseCSV(text) {
  if (!text) return [];
  const cleanText = text.replace(/^\uFEFF/, "").trim();
  const lines = cleanText.split(/\r?\n/);
  if (lines.length < 2) return [];

  const splitLine = (line) => {
    const result = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === "," && !inQuotes) {
        result.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    result.push(cur.trim());
    return result;
  };

  const headers = splitLine(lines[0]);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    const vals = splitLine(lines[i]);
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = vals[idx] !== undefined ? vals[idx] : "";
    });
    rows.push(obj);
  }
  return rows;
}

function rupiah(value, compact = false) {
  if (value === null || value === undefined || Number.isNaN(Number(value)))
    return "—";
  const num = Number(value);
  if (compact) {
    if (Math.abs(num) >= 1e9) {
      return "Rp" + (num / 1e9).toFixed(2).replace(".", ",") + " M";
    }
    if (Math.abs(num) >= 1e6) {
      return "Rp" + (num / 1e6).toFixed(1).replace(".", ",") + " jt";
    }
  }
  return "Rp" + Math.round(num).toLocaleString("id-ID");
}

function formatNumber(value, decimals = 0) {
  if (value === null || value === undefined || Number.isNaN(Number(value)))
    return "—";
  return Number(value).toLocaleString("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function formatDateID(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(dateStr + "T00:00:00");
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function normalizeDateStr(raw) {
  if (!raw) return null;
  const s = String(raw).trim().split(" ")[0].split("T")[0];
  const d = new Date(s + "T00:00:00");
  if (Number.isNaN(d.getTime())) return null;
  return s;
}

function getMondayOfWeek(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  const day = d.getDay(); // 0 = Sun, 1 = Mon
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const mon = new Date(d.setDate(diff));
  return mon.toISOString().slice(0, 10);
}

function calcMetricDelta(now, old) {
  if (old === null || old === undefined || old === 0 || Number.isNaN(old))
    return null;
  const pct = (now / old - 1) * 100;
  return {
    text: `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}% vs periode sebelumnya`,
    positive: pct >= 0,
  };
}

function pearsonCorrelation(xs, ys) {
  if (xs.length < 2 || xs.length !== ys.length) return NaN;
  const n = xs.length;
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0,
    denX = 0,
    denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const den = Math.sqrt(denX * denY);
  return den === 0 ? NaN : num / den;
}

// ============================================================
// 3. SUB-KOMPONEN UI
// ============================================================
function MetricCard({ title, value, delta, icon: Icon, subtitle }) {
  return (
    <div className="rounded-xl border border-[#343944] bg-gradient-to-br from-[#1b2029] to-[#242832] p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-[#c4c7ce]">{title}</p>
        {Icon && <Icon size={16} className="text-[#D4AF37]" />}
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight text-white tabular-nums">
        {value}
      </p>
      {delta && (
        <div
          className={`mt-1.5 flex items-center gap-1 text-xs font-medium ${delta.positive ? "text-emerald-400" : "text-rose-400"}`}
        >
          {delta.positive ? (
            <TrendingUp size={13} />
          ) : (
            <TrendingDown size={13} />
          )}
          <span>{delta.text}</span>
        </div>
      )}
      {subtitle && <p className="mt-1 text-xs text-[#8c919e]">{subtitle}</p>}
    </div>
  );
}

function CustomTooltip({ active, payload, label, valueFormatter = rupiah }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="rounded-lg border border-[#343944] bg-[#20242d] px-3 py-2 text-xs text-[#e8e8e8] shadow-lg">
      <p className="mb-1 font-semibold text-[#D4AF37]">{label}</p>
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-[#c4c7ce]">
            <span
              className="inline-block size-2 rounded-full"
              style={{ backgroundColor: entry.color || GOLD }}
            />
            {entry.name}:
          </span>
          <span className="font-semibold tabular-nums text-white">
            {typeof valueFormatter === "function"
              ? valueFormatter(entry.value, entry.dataKey)
              : entry.value}
          </span>
        </div>
      ))}
    </div>
  );
}

// ============================================================
// 4. KOMPONEN UTAMA DASHBOARD
// ============================================================
export default function Dashboard() {
  const { user } = useAuth();
  const owner = user?.peran === "owner";
  // State dataset mentah
  const [rawTxRows, setRawTxRows] = useState(null);
  const [forecastRows, setForecastRows] = useState(null);
  const [dailyAggRows, setDailyAggRows] = useState(null);
  const [trainRows, setTrainRows] = useState(null);
  const [testRows, setTestRows] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // State Filter
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [granularity, setGranularity] = useState("Bulanan"); // 'Harian' | 'Mingguan' | 'Bulanan'
  const [activeTab, setActiveTab] = useState("ringkasan");
  const [showUploader, setShowUploader] = useState(false);

  // Fetch otomatis file CSV tim Data Science dari folder public/data/
  useEffect(() => {
    let isMounted = true;
    const loadOptionalCSV = async (path) => {
      try {
        const res = await axios.get(path, { responseType: "text", transformResponse: [(data) => data] });
        const text = res.data;
        if (
          text.trim().startsWith("<!DOCTYPE") ||
          text.trim().startsWith("<html")
        )
          return null;
        return parseCSV(text);
      } catch {
        return null;
      }
    };

    Promise.all([
      loadDashboardData(api.get),
      loadOptionalCSV("/data/prediksi_7_hari.csv"),
      loadOptionalCSV("/data/harian_agregat.csv"),
      loadOptionalCSV("/data/fitur_harian_train.csv"),
      loadOptionalCSV("/data/fitur_harian_test.csv"),
    ]).then(([tx, fc, agg, tr, ts]) => {
      if (!isMounted) return;
      setRawTxRows(tx);
      setForecastRows(fc);
      setDailyAggRows(agg);
      setTrainRows(tr);
      setTestRows(ts);
      setLoading(false);
    }).catch((error) => {
      if (!isMounted) return;
      setLoadError(error.message);
      setLoading(false);
    });

    return () => {
      isMounted = false;
    };
  }, []);

  // Validasi kolom wajib & pembersihan data transaksi
  const { tx, droppedRows, missingCols } = useMemo(() => {
    if (!rawTxRows || !rawTxRows.length)
      return { tx: [], droppedRows: 0, missingCols: [] };

    const cols = Object.keys(rawTxRows[0]);
    const missing = REQUIRED_TX.filter((c) => !cols.includes(c));
    if (missing.length > 0)
      return { tx: [], droppedRows: 0, missingCols: missing };

    let dropped = 0;
    const cleaned = [];

    for (const row of rawTxRows) {
      const tanggal = normalizeDateStr(row.tanggal);
      const total_bayar = Number(row.total_bayar);
      const berat_emas = Number(row.berat_emas);

      if (!tanggal || Number.isNaN(total_bayar) || Number.isNaN(berat_emas)) {
        dropped++;
        continue;
      }

      cleaned.push({
        tanggal,
        nama_barang: row.nama_barang
          ? String(row.nama_barang)
          : "Tidak diketahui",
        kategori_barang: row.kategori_barang
          ? String(row.kategori_barang)
          : "Tidak diketahui",
        jenis_emas: row.jenis_emas ? String(row.jenis_emas) : "Tidak diketahui",
        ongkos_bikin: Number(row.ongkos_bikin) || 0,
        berat_emas,
        harga_emas:
          row.harga_emas !== "" && !Number.isNaN(Number(row.harga_emas))
            ? Number(row.harga_emas)
            : null,
        total_harga_emas: Number(row.total_harga_emas) || 0,
        total_bayar,
      });
    }

    cleaned.sort((a, b) => a.tanggal.localeCompare(b.tanggal));
    return { tx: cleaned, droppedRows: dropped, missingCols: [] };
  }, [rawTxRows]);

  // Daftar kategori, jenis emas, dan rentang tanggal global
  const { allCategories, allTypes, minDate, maxDate } = useMemo(() => {
    if (!tx.length)
      return { allCategories: [], allTypes: [], minDate: "", maxDate: "" };
    const cats = Array.from(new Set(tx.map((r) => r.kategori_barang))).sort();
    const types = Array.from(new Set(tx.map((r) => r.jenis_emas))).sort();
    return {
      allCategories: cats,
      allTypes: types,
      minDate: tx[0].tanggal,
      maxDate: tx[tx.length - 1].tanggal,
    };
  }, [tx]);

  // Inisialisasi nilai default filter saat data tersedia
  useEffect(() => {
    if (minDate && maxDate) {
      setStartDate(minDate);
      setEndDate(maxDate);
    }
    if (allCategories.length) setSelectedCategories(allCategories);
    if (allTypes.length) setSelectedTypes(allTypes);
  }, [minDate, maxDate, allCategories, allTypes]);

  // Normalisasi dataset prediksi & test
  const forecast = useMemo(() => {
    if (!forecastRows) return null;
    return forecastRows
      .map((r) => ({
        tanggal: normalizeDateStr(r.tanggal),
        total_pendapatan: Number(r.total_pendapatan) || 0,
        jumlah_transaksi: Number(r.jumlah_transaksi) || 0,
        total_berat: Number(r.total_berat) || 0,
      }))
      .filter((r) => r.tanggal)
      .sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  }, [forecastRows]);

  const testSeries = useMemo(() => {
    if (!testRows) return [];
    return testRows
      .map((r) => ({
        tanggal: normalizeDateStr(r.tanggal),
        total_pendapatan: Number(r.total_pendapatan) || 0,
      }))
      .filter((r) => r.tanggal)
      .sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  }, [testRows]);

  // Filtering transaksi utama + periode sebelumnya
  const { current, previous, daysCount } = useMemo(() => {
    if (!tx.length || !startDate || !endDate)
      return { current: [], previous: [], daysCount: 1 };

    const catSet = new Set(selectedCategories);
    const typeSet = new Set(selectedTypes);
    const filteredBase = tx.filter(
      (r) => catSet.has(r.kategori_barang) && typeSet.has(r.jenis_emas),
    );

    const curr = filteredBase.filter(
      (r) => r.tanggal >= startDate && r.tanggal <= endDate,
    );

    const dStart = new Date(startDate + "T00:00:00");
    const dEnd = new Date(endDate + "T00:00:00");
    const days = Math.max(Math.round((dEnd - dStart) / 86400000) + 1, 1);

    const prevEnd = new Date(dStart.getTime() - 86400000);
    const prevStart = new Date(prevEnd.getTime() - (days - 1) * 86400000);
    const prevStartStr = prevStart.toISOString().slice(0, 10);
    const prevEndStr = prevEnd.toISOString().slice(0, 10);

    const prev = filteredBase.filter(
      (r) => r.tanggal >= prevStartStr && r.tanggal <= prevEndStr,
    );
    return { current: curr, previous: prev, daysCount: days };
  }, [tx, startDate, endDate, selectedCategories, selectedTypes]);

  // Agregasi harian (mengisi tanggal kosong dengan 0 seperti reindex di pandas)
  const daily = useMemo(() => {
    if (!startDate || !endDate || startDate > endDate) return [];
    const byDate = new Map();
    for (const r of current) {
      if (!byDate.has(r.tanggal)) {
        byDate.set(r.tanggal, {
          transaksi: 0,
          pendapatan: 0,
          berat: 0,
          hargaSum: 0,
          hargaCount: 0,
        });
      }
      const acc = byDate.get(r.tanggal);
      acc.transaksi += 1;
      acc.pendapatan += r.total_bayar;
      acc.berat += r.berat_emas;
      if (r.harga_emas !== null) {
        acc.hargaSum += r.harga_emas;
        acc.hargaCount += 1;
      }
    }

    const result = [];
    let cur = new Date(startDate + "T00:00:00");
    const end = new Date(endDate + "T00:00:00");
    let guard = 0;
    while (cur <= end && guard < 3650) {
      const ds = cur.toISOString().slice(0, 10);
      const item = byDate.get(ds);
      result.push({
        tanggal: ds,
        transaksi: item ? item.transaksi : 0,
        pendapatan: item ? item.pendapatan : 0,
        berat: item ? item.berat : 0,
        harga_emas:
          item && item.hargaCount > 0 ? item.hargaSum / item.hargaCount : null,
      });
      cur = new Date(cur.getTime() + 86400000);
      guard++;
    }
    return result;
  }, [current, startDate, endDate]);

  // Agregasi berdasarkan granularitas (Harian / Mingguan / Bulanan)
  const agg = useMemo(() => {
    if (!daily.length) return [];
    const map = new Map();

    for (const d of daily) {
      let periode = d.tanggal;
      if (granularity === "Mingguan") periode = getMondayOfWeek(d.tanggal);
      else if (granularity === "Bulanan")
        periode = d.tanggal.slice(0, 7) + "-01";

      if (!map.has(periode)) {
        map.set(periode, {
          periode,
          transaksi: 0,
          pendapatan: 0,
          berat: 0,
          hargaSum: 0,
          hargaCount: 0,
        });
      }
      const acc = map.get(periode);
      acc.transaksi += d.transaksi;
      acc.pendapatan += d.pendapatan;
      acc.berat += d.berat;
      if (d.harga_emas !== null) {
        acc.hargaSum += d.harga_emas;
        acc.hargaCount += 1;
      }
    }

    return Array.from(map.values())
      .sort((a, b) => a.periode.localeCompare(b.periode))
      .map((item) => ({
        ...item,
        label:
          granularity === "Bulanan"
            ? new Date(item.periode + "T00:00:00").toLocaleDateString("id-ID", {
                month: "short",
                year: "numeric",
              })
            : formatDateID(item.periode),
        harga_emas:
          item.hargaCount > 0 ? item.hargaSum / item.hargaCount : null,
      }));
  }, [daily, granularity]);

  // Handler upload file CSV manual
  const handleFileUpload = (e, setter) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setter(parseCSV(ev.target.result));
    };
    reader.readAsText(file, "utf-8");
  };

  // Handler unduh CSV terfilter
  const handleDownloadFiltered = () => {
    if (!current.length) return;
    const headers = Object.keys(current[0]);
    const csvLines = [
      headers.join(","),
      ...current.map((row) =>
        headers
          .map((h) => `"${String(row[h] ?? "").replace(/"/g, '""')}"`)
          .join(","),
      ),
    ];
    const blob = new Blob(["\uFEFF" + csvLines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "goldtrack_transaksi_terfilter.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  // ============================================================
  // 5. KALKULASI ANALITIK TIAP TAB
  // ============================================================
  const kpi = useMemo(() => {
    const totalRevenue = current.reduce((s, r) => s + r.total_bayar, 0);
    const totalTx = current.length;
    const totalWeight = current.reduce((s, r) => s + r.berat_emas, 0);
    const avgTx = totalTx > 0 ? totalRevenue / totalTx : 0;

    const prevRevenue = previous.length
      ? previous.reduce((s, r) => s + r.total_bayar, 0)
      : null;
    const prevCount = previous.length ? previous.length : null;
    const prevWeight = previous.length
      ? previous.reduce((s, r) => s + r.berat_emas, 0)
      : null;

    const sortedVals = [...current.map((r) => r.total_bayar)].sort(
      (a, b) => a - b,
    );
    const medianTx = sortedVals.length
      ? sortedVals.length % 2 === 1
        ? sortedVals[Math.floor(sortedVals.length / 2)]
        : (sortedVals[sortedVals.length / 2 - 1] +
            sortedVals[sortedVals.length / 2]) /
          2
      : 0;

    return {
      totalRevenue,
      totalTx,
      totalWeight,
      avgTx,
      medianTx,
      maxTx: sortedVals.length ? sortedVals[sortedVals.length - 1] : 0,
      minTx: sortedVals.length ? sortedVals[0] : 0,
      revDelta: calcMetricDelta(totalRevenue, prevRevenue),
      txDelta: calcMetricDelta(totalTx, prevCount),
      weightDelta: calcMetricDelta(totalWeight, prevWeight),
    };
  }, [current, previous]);

  // Komposisi jenis emas & histogram nilai transaksi (Tab 1)
  const { mixJenisEmas, histogramData, peakPeriod, lowPeriod } = useMemo(() => {
    const map = new Map();
    for (const r of current) {
      map.set(r.jenis_emas, (map.get(r.jenis_emas) || 0) + r.total_bayar);
    }
    const mix = Array.from(map.entries()).map(([name, value]) => ({
      name,
      value,
    }));

    // Histogram 20 bins
    let hist = [];
    if (current.length > 0) {
      const vals = current.map((r) => r.total_bayar);
      const minV = Math.min(...vals);
      const maxV = Math.max(...vals);
      const bins = 20;
      const step = maxV > minV ? (maxV - minV) / bins : 1;
      hist = Array.from({ length: bins }, (_, i) => ({
        range: rupiah(minV + i * step, true),
        count: 0,
      }));
      for (const v of vals) {
        const idx =
          maxV > minV ? Math.min(Math.floor((v - minV) / step), bins - 1) : 0;
        hist[idx].count++;
      }
    }

    let peak = null,
      low = null;
    for (const item of agg) {
      if (!peak || item.pendapatan > peak.pendapatan) peak = item;
      if (!low || item.pendapatan < low.pendapatan) low = item;
    }

    return {
      mixJenisEmas: mix,
      histogramData: hist,
      peakPeriod: peak,
      lowPeriod: low,
    };
  }, [current, agg]);

  // Pola penjualan bulanan & mingguan (Tab 2)
  const { monthlyPattern, yearsList, weekdayPattern, bestDay } = useMemo(() => {
    const ymMap = new Map();
    const yearsSet = new Set();

    for (const d of daily) {
      const year = d.tanggal.slice(0, 4);
      const monthIdx = parseInt(d.tanggal.slice(5, 7), 10) - 1;
      yearsSet.add(year);
      const key = `${year}-${monthIdx}`;
      if (!ymMap.has(key)) ymMap.set(key, { sumRev: 0, count: 0 });
      const acc = ymMap.get(key);
      acc.sumRev += d.pendapatan;
      acc.count += 1;
    }

    const years = Array.from(yearsSet).sort();
    const mPattern = MONTH_NAMES.map((mName, idx) => {
      const row = { bulan: mName };
      for (const y of years) {
        const cell = ymMap.get(`${y}-${idx}`);
        row[y] = cell && cell.count > 0 ? cell.sumRev / cell.count : null;
      }
      return row;
    });

    const wdAcc = Array.from({ length: 7 }, (_, i) => ({
      hari: WEEKDAY_NAMES[i],
      sumTx: 0,
      sumRev: 0,
      count: 0,
    }));

    for (const d of daily) {
      const dt = new Date(d.tanggal + "T00:00:00");
      const jsDay = dt.getDay(); // 0=Sun..6=Sat
      const pyDay = jsDay === 0 ? 6 : jsDay - 1; // 0=Mon..6=Sun
      wdAcc[pyDay].sumTx += d.transaksi;
      wdAcc[pyDay].sumRev += d.pendapatan;
      wdAcc[pyDay].count += 1;
    }

    const wPattern = wdAcc.map((w) => ({
      hari: w.hari,
      transaksi: w.count > 0 ? Number((w.sumTx / w.count).toFixed(2)) : 0,
      pendapatan: w.count > 0 ? w.sumRev / w.count : 0,
    }));

    const best = wPattern.reduce(
      (max, cur) => (cur.pendapatan > max.pendapatan ? cur : max),
      wPattern[0] || { hari: "—", pendapatan: 0 },
    );
    return {
      monthlyPattern: mPattern,
      yearsList: years,
      weekdayPattern: wPattern,
      bestDay: best?.hari,
    };
  }, [daily]);

  // Analisis Produk & Kategori (Tab 3)
  const { categorySummary, topProducts, typeSummary } = useMemo(() => {
    const catMap = new Map();
    const prodMap = new Map();
    const typeMap = new Map();

    for (const r of current) {
      // Kategori
      if (!catMap.has(r.kategori_barang)) {
        catMap.set(r.kategori_barang, {
          kategori_barang: r.kategori_barang,
          pendapatan: 0,
          transaksi: 0,
          berat: 0,
        });
      }
      const c = catMap.get(r.kategori_barang);
      c.pendapatan += r.total_bayar;
      c.transaksi += 1;
      c.berat += r.berat_emas;

      // Produk
      if (!prodMap.has(r.nama_barang)) {
        prodMap.set(r.nama_barang, {
          nama_barang: r.nama_barang,
          transaksi: 0,
          pendapatan: 0,
          berat: 0,
        });
      }
      const p = prodMap.get(r.nama_barang);
      p.transaksi += 1;
      p.pendapatan += r.total_bayar;
      p.berat += r.berat_emas;

      // Jenis Emas
      if (!typeMap.has(r.jenis_emas)) {
        typeMap.set(r.jenis_emas, {
          jenis_emas: r.jenis_emas,
          transaksi: 0,
          pendapatan: 0,
          total_ongkos: 0,
          berat: 0,
        });
      }
      const t = typeMap.get(r.jenis_emas);
      t.transaksi += 1;
      t.pendapatan += r.total_bayar;
      t.total_ongkos += r.ongkos_bikin;
      t.berat += r.berat_emas;
    }

    const cats = Array.from(catMap.values()).sort(
      (a, b) => b.pendapatan - a.pendapatan,
    );
    const prods = Array.from(prodMap.values())
      .sort((a, b) => b.transaksi - a.transaksi)
      .slice(0, 10);
    const types = Array.from(typeMap.values());
    const totalTypeRev = types.reduce((s, t) => s + t.pendapatan, 0);
    types.forEach((t) => {
      t.kontribusi = totalTypeRev > 0 ? (t.pendapatan / totalTypeRev) * 100 : 0;
    });

    return { categorySummary: cats, topProducts: prods, typeSummary: types };
  }, [current]);

  // Pergerakan Harga Emas & Korelasi (Tab 4)
  const goldStats = useMemo(() => {
    const valid = daily.filter((d) => d.harga_emas !== null);
    if (!valid.length) return null;
    const avgPrice = valid.reduce((s, d) => s + d.harga_emas, 0) / valid.length;
    const changePct =
      valid.length > 1
        ? (valid[valid.length - 1].harga_emas / valid[0].harga_emas - 1) * 100
        : null;

    const prices = valid.map((d) => d.harga_emas);
    const revs = valid.map((d) => d.pendapatan);
    const txs = valid.map((d) => d.transaksi);

    return {
      series: valid,
      avgPrice,
      changePct,
      corrRev: pearsonCorrelation(prices, revs),
      corrTx: pearsonCorrelation(prices, txs),
    };
  }, [daily]);

  // ============================================================
  // 6. RENDER KONDISI LOADING / KOSONG
  // ============================================================
  if (loading) {
    return (
      <div className="rounded-2xl border border-[#343944] bg-[#171a21] p-8 text-sm text-[#a8a8a8]">
        Memuat dataset analitik GoldTrack...
      </div>
    );
  }

  return (
    <div className="min-h-screen rounded-2xl bg-[#0e1117] p-4 text-[#e8e8e8] sm:p-6">
      {/* HEADER */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#262b36] pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-wide text-[#D4AF37] sm:text-3xl">
            GoldTrack | Toko Emas Cahaya Alam
          </h1>
          <p className="mt-1 text-sm text-[#a8a8a8]">
            Dashboard Analitik Toko Emas Cahaya Alam ·{" "}
            <span className="text-xs italic">Data transaksi backend</span>
          </p>
          {tx.length > 0 && (
            <p className="mt-1.5 text-xs text-[#8c919e]">
              Periode data: {formatDateID(minDate)} – {formatDateID(maxDate)} |
              Menampilkan{" "}
              <span className="font-semibold text-white">
                {formatNumber(current.length)}
              </span>{" "}
              transaksi terfilter
            </p>
          )}
        </div>

        <button
          onClick={() => setShowUploader(!showUploader)}
          className="flex items-center gap-2 rounded-xl border border-[#343944] bg-[#1b2029] px-3.5 py-2 text-xs font-medium text-[#D4AF37] transition hover:border-[#D4AF37]"
        >
          <Upload size={14} />
          {showUploader ? "Tutup Panel CSV" : "Perbarui Data CSV"}
        </button>
      </div>

      {/* PANEL UNGGAH CSV (PENGGANTI ST.SIDEBAR FILE_UPLOADER) */}
      {showUploader && (
        <div className="mt-4 grid gap-4 rounded-xl border border-[#343944] bg-[#171a21] p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-medium text-[#c4c7ce]">
              Transaksi bersumber dari backend PostgreSQL.
            </label>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#c4c7ce]">
              Prediksi 7 Hari (CSV)
            </label>
            <input
              type="file"
              accept=".csv"
              onChange={(e) => handleFileUpload(e, setForecastRows)}
              className="mt-1.5 block w-full text-xs text-[#a8a8a8] file:mr-2 file:rounded-lg file:border-0 file:bg-[#242832] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#c4c7ce]">
              Fitur Train (CSV)
            </label>
            <input
              type="file"
              accept=".csv"
              onChange={(e) => handleFileUpload(e, setTrainRows)}
              className="mt-1.5 block w-full text-xs text-[#a8a8a8] file:mr-2 file:rounded-lg file:border-0 file:bg-[#242832] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#c4c7ce]">
              Fitur Test (CSV)
            </label>
            <input
              type="file"
              accept=".csv"
              onChange={(e) => handleFileUpload(e, setTestRows)}
              className="mt-1.5 block w-full text-xs text-[#a8a8a8] file:mr-2 file:rounded-lg file:border-0 file:bg-[#242832] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white"
            />
          </div>
        </div>
      )}

      {owner && <button type="button" onClick={() => setActiveTab(activeTab === "prediksi" ? "ringkasan" : "prediksi")} className="mt-4 rounded-lg border border-[#D4AF37] px-4 py-2 text-sm text-[#D4AF37]">{activeTab === "prediksi" ? "Kembali ke Analitik" : "Prediksi"}</button>}
      {owner && activeTab === "prediksi" && <Forecast />}
      {/* VALIDASI DATASET */}
      {activeTab !== "prediksi" && (!rawTxRows || tx.length === 0 ? (
        <div className="mt-6 rounded-xl border border-amber-500/30 bg-amber-500/10 p-6 text-sm text-amber-200">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle size={18} />
            <span>
              {loadError || "Data transaksi backend kosong atau tidak valid."}
            </span>
          </div>
          {missingCols.length > 0 && (
            <p className="mt-2 text-xs text-rose-300">
              Kolom wajib tidak ditemukan: {missingCols.join(", ")}
            </p>
          )}
          <p className="mt-2 text-xs text-[#c4c7ce]">
            Periksa koneksi dan respons endpoint dashboard backend.
          </p>
        </div>
      ) : (
        <>
          {droppedRows > 0 && (
            <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-200">
              {droppedRows} baris transaksi tidak digunakan karena tanggal atau
              nilai transaksi tidak valid.
            </div>
          )}

          {/* FILTER ANALISIS */}
          <div className="mt-5 rounded-xl border border-[#343944] bg-[#171a21] p-4">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
              <Filter size={14} />
              <span>Filter Analisis</span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {/* Periode Tanggal */}
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs text-[#c4c7ce]">
                  <Calendar size={12} /> Periode Transaksi
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={startDate}
                    min={minDate}
                    max={endDate || maxDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-lg border border-[#343944] bg-[#0e1117] px-2.5 py-1.5 text-xs text-white"
                  />
                  <span className="text-xs text-[#8c919e]">–</span>
                  <input
                    type="date"
                    value={endDate}
                    min={startDate || minDate}
                    max={maxDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full rounded-lg border border-[#343944] bg-[#0e1117] px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
              </div>

              {/* Agregasi Grafik */}
              <div>
                <label className="mb-1 block text-xs text-[#c4c7ce]">
                  Agregasi Grafik
                </label>
                <select
                  value={granularity}
                  onChange={(e) => setGranularity(e.target.value)}
                  className="w-full rounded-lg border border-[#343944] bg-[#0e1117] px-3 py-1.5 text-xs text-white"
                >
                  <option value="Harian">Harian</option>
                  <option value="Mingguan">Mingguan</option>
                  <option value="Bulanan">Bulanan</option>
                </select>
              </div>

              {/* Kategori Barang */}
              <div>
                <div className="mb-1 flex items-center justify-between text-xs text-[#c4c7ce]">
                  <span>
                    Kategori Barang ({selectedCategories.length}/
                    {allCategories.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedCategories(
                        selectedCategories.length === allCategories.length
                          ? []
                          : allCategories,
                      )
                    }
                    className="text-[11px] text-[#D4AF37] hover:underline"
                  >
                    {selectedCategories.length === allCategories.length
                      ? "Reset"
                      : "Semua"}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {allCategories.map((cat) => {
                    const active = selectedCategories.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() =>
                          setSelectedCategories((prev) =>
                            prev.includes(cat)
                              ? prev.filter((x) => x !== cat)
                              : [...prev, cat],
                          )
                        }
                        className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                          active
                            ? "bg-[#D4AF37] text-[#0e1117]"
                            : "border border-[#343944] bg-[#0e1117] text-[#a8a8a8]"
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Jenis Emas */}
              <div>
                <div className="mb-1 flex items-center justify-between text-xs text-[#c4c7ce]">
                  <span>
                    Jenis Emas ({selectedTypes.length}/{allTypes.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedTypes(
                        selectedTypes.length === allTypes.length
                          ? []
                          : allTypes,
                      )
                    }
                    className="text-[11px] text-[#D4AF37] hover:underline"
                  >
                    {selectedTypes.length === allTypes.length
                      ? "Reset"
                      : "Semua"}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {allTypes.map((tp) => {
                    const active = selectedTypes.includes(tp);
                    return (
                      <button
                        key={tp}
                        type="button"
                        onClick={() =>
                          setSelectedTypes((prev) =>
                            prev.includes(tp)
                              ? prev.filter((x) => x !== tp)
                              : [...prev, tp],
                          )
                        }
                        className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                          active
                            ? "bg-[#B87333] text-white"
                            : "border border-[#343944] bg-[#0e1117] text-[#a8a8a8]"
                        }`}
                      >
                        {tp}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* KPI DASHBOARD (4 KOLOM) */}
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              title="Total Pendapatan"
              value={rupiah(kpi.totalRevenue, true)}
              delta={kpi.revDelta}
              icon={Coins}
            />
            <MetricCard
              title="Jumlah Transaksi"
              value={formatNumber(kpi.totalTx)}
              delta={kpi.txDelta}
              icon={ShoppingBag}
            />
            <MetricCard
              title="Berat Emas Terjual"
              value={`${formatNumber(kpi.totalWeight, 2)} gram`}
              delta={kpi.weightDelta}
              icon={Scale}
            />
            <MetricCard
              title="Rata-rata Transaksi"
              value={rupiah(kpi.avgTx, true)}
              subtitle={`Dalam rentang ${daysCount} hari`}
              icon={Receipt}
            />
          </div>

          {/* NAVIGASI TAB */}
          <div className="mt-6 flex flex-wrap gap-1 border-b border-[#262b36]">
            {[
              { id: "ringkasan", label: "Ringkasan" },
              { id: "pola", label: "Pola Penjualan" },
              { id: "produk", label: "Produk" },
              { id: "harga", label: "Harga Emas" },

              { id: "data", label: "Data" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
                  activeTab === tab.id
                    ? "border-[#D4AF37] text-[#D4AF37]"
                    : "border-transparent text-[#a8a8a8] hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* ============================================================ */}
          {/* KONTEN TAB                                                   */}
          {/* ============================================================ */}
          {current.length === 0 ? (
            <div className="mt-6 rounded-xl border border-amber-500/30 bg-amber-500/10 p-5 text-sm text-amber-200">
              Tidak ada transaksi pada kombinasi filter dan periode yang
              dipilih.
            </div>
          ) : (
            <div className="mt-6 space-y-6">
              {/* TAB 1: RINGKASAN */}
              {activeTab === "ringkasan" && (
                <>
                  <div className="grid gap-6 lg:grid-cols-3">
                    <div className="rounded-xl border border-[#343944] bg-[#171a21] p-5 lg:col-span-2">
                      <h3 className="mb-4 text-base font-semibold text-white">
                        Tren Pendapatan {granularity}
                      </h3>
                      <div className="h-80">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={agg}>
                            <defs>
                              <linearGradient
                                id="goldArea"
                                x1="0"
                                y1="0"
                                x2="0"
                                y2="1"
                              >
                                <stop
                                  offset="5%"
                                  stopColor={GOLD}
                                  stopOpacity={0.35}
                                />
                                <stop
                                  offset="95%"
                                  stopColor={GOLD}
                                  stopOpacity={0.0}
                                />
                              </linearGradient>
                            </defs>
                            <CartesianGrid
                              strokeDasharray="3 3"
                              stroke="#262b36"
                            />
                            <XAxis
                              dataKey="label"
                              tick={{ fill: "#a8a8a8", fontSize: 11 }}
                            />
                            <YAxis
                              tickFormatter={(v) => rupiah(v, true)}
                              tick={{ fill: "#a8a8a8", fontSize: 11 }}
                              width={80}
                            />
                            <Tooltip
                              content={
                                <CustomTooltip
                                  valueFormatter={(v) => rupiah(v)}
                                />
                              }
                            />
                            <Area
                              type="monotone"
                              dataKey="pendapatan"
                              name="Pendapatan"
                              stroke={GOLD}
                              strokeWidth={2}
                              fill="url(#goldArea)"
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#343944] bg-[#171a21] p-5">
                      <h3 className="mb-4 text-base font-semibold text-white">
                        Komposisi Jenis Emas
                      </h3>
                      <div className="h-80">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={mixJenisEmas}
                              dataKey="value"
                              nameKey="name"
                              innerRadius={65}
                              outerRadius={100}
                              paddingAngle={3}
                            >
                              {mixJenisEmas.map((_, idx) => (
                                <Cell
                                  key={idx}
                                  fill={PALETTE[idx % PALETTE.length]}
                                />
                              ))}
                            </Pie>
                            <Tooltip
                              content={
                                <CustomTooltip
                                  valueFormatter={(v) => rupiah(v)}
                                />
                              }
                            />
                            <Legend
                              wrapperStyle={{
                                fontSize: "12px",
                                color: "#e8e8e8",
                              }}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-6 lg:grid-cols-2">
                    <div className="rounded-xl border border-[#343944] bg-[#171a21] p-5">
                      <h3 className="mb-4 text-base font-semibold text-white">
                        Distribusi Nilai Transaksi
                      </h3>
                      <div className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={histogramData}>
                            <CartesianGrid
                              strokeDasharray="3 3"
                              stroke="#262b36"
                            />
                            <XAxis
                              dataKey="range"
                              tick={{ fill: "#a8a8a8", fontSize: 10 }}
                            />
                            <YAxis tick={{ fill: "#a8a8a8", fontSize: 11 }} />
                            <Tooltip
                              content={
                                <CustomTooltip
                                  valueFormatter={(v) =>
                                    `${formatNumber(v)} transaksi`
                                  }
                                />
                              }
                            />
                            <Bar
                              dataKey="count"
                              name="Frekuensi"
                              fill={COPPER}
                              radius={[4, 4, 0, 0]}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#343944] bg-[#171a21] p-5">
                      <h3 className="mb-4 text-base font-semibold text-white">
                        Ringkasan Periode
                      </h3>
                      <div className="grid grid-cols-2 gap-4">
                        <MetricCard
                          title="Median Transaksi"
                          value={rupiah(kpi.medianTx)}
                        />
                        <MetricCard
                          title="Transaksi Tertinggi"
                          value={rupiah(kpi.maxTx)}
                        />
                        <MetricCard
                          title="Transaksi Terendah"
                          value={rupiah(kpi.minTx)}
                        />
                        <MetricCard
                          title="Rata-rata Transaksi / Hari"
                          value={formatNumber(kpi.totalTx / daysCount, 1)}
                        />
                      </div>
                    </div>
                  </div>

                  {peakPeriod && lowPeriod && (
                    <div className="flex items-start gap-3 rounded-xl border border-sky-500/30 bg-sky-500/10 p-4 text-sm text-sky-200">
                      <Info
                        size={18}
                        className="mt-0.5 shrink-0 text-sky-400"
                      />
                      <RingkasanAI owner={owner}>
                        Pendapatan tertinggi terjadi pada <strong>{peakPeriod.label}</strong> (
                        {rupiah(peakPeriod.pendapatan)}), sedangkan terendah
                        pada <strong>{lowPeriod.label}</strong> (
                        {rupiah(lowPeriod.pendapatan)}).
                      </RingkasanAI>
                    </div>
                  )}
                </>
              )}

              {/* TAB 2: POLA PENJUALAN */}
              {activeTab === "pola" && (
                <>
                  <div className="rounded-xl border border-[#343944] bg-[#171a21] p-5">
                    <h3 className="mb-4 text-base font-semibold text-white">
                      Pola Rata-rata Pendapatan Harian per Bulan
                    </h3>
                    <div className="h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={monthlyPattern}>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#262b36"
                          />
                          <XAxis
                            dataKey="bulan"
                            tick={{ fill: "#a8a8a8", fontSize: 12 }}
                          />
                          <YAxis
                            tickFormatter={(v) => rupiah(v, true)}
                            tick={{ fill: "#a8a8a8", fontSize: 11 }}
                            width={80}
                          />
                          <Tooltip
                            content={
                              <CustomTooltip
                                valueFormatter={(v) => rupiah(v)}
                              />
                            }
                          />
                          <Legend wrapperStyle={{ fontSize: "12px" }} />
                          {yearsList.map((yr, idx) => (
                            <Line
                              key={yr}
                              type="monotone"
                              dataKey={yr}
                              name={`Tahun ${yr}`}
                              stroke={PALETTE[idx % PALETTE.length]}
                              strokeWidth={2.5}
                              dot={{ r: 4 }}
                              connectNulls
                            />
                          ))}
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="grid gap-6 lg:grid-cols-2">
                    <div className="rounded-xl border border-[#343944] bg-[#171a21] p-5">
                      <h3 className="mb-4 text-base font-semibold text-white">
                        Rata-rata Transaksi per Hari
                      </h3>
                      <div className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={weekdayPattern}>
                            <CartesianGrid
                              strokeDasharray="3 3"
                              stroke="#262b36"
                            />
                            <XAxis
                              dataKey="hari"
                              tick={{ fill: "#a8a8a8", fontSize: 11 }}
                            />
                            <YAxis tick={{ fill: "#a8a8a8", fontSize: 11 }} />
                            <Tooltip
                              content={
                                <CustomTooltip
                                  valueFormatter={(v) =>
                                    `${formatNumber(v, 2)} tx`
                                  }
                                />
                              }
                            />
                            <Bar
                              dataKey="transaksi"
                              name="Rata-rata Transaksi"
                              fill={GOLD}
                              radius={[4, 4, 0, 0]}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#343944] bg-[#171a21] p-5">
                      <h3 className="mb-4 text-base font-semibold text-white">
                        Rata-rata Pendapatan per Hari
                      </h3>
                      <div className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={weekdayPattern}>
                            <CartesianGrid
                              strokeDasharray="3 3"
                              stroke="#262b36"
                            />
                            <XAxis
                              dataKey="hari"
                              tick={{ fill: "#a8a8a8", fontSize: 11 }}
                            />
                            <YAxis
                              tickFormatter={(v) => rupiah(v, true)}
                              tick={{ fill: "#a8a8a8", fontSize: 11 }}
                              width={80}
                            />
                            <Tooltip
                              content={
                                <CustomTooltip
                                  valueFormatter={(v) => rupiah(v)}
                                />
                              }
                            />
                            <Bar
                              dataKey="pendapatan"
                              name="Rata-rata Pendapatan"
                              fill={COPPER}
                              radius={[4, 4, 0, 0]}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-xl border border-sky-500/30 bg-sky-500/10 p-4 text-sm text-sky-200">
                    <Info size={18} className="mt-0.5 shrink-0 text-sky-400" />
                    <p>
                      <strong>Insight:</strong> Rata-rata pendapatan harian
                      tertinggi terjadi pada hari <strong>{bestDay}</strong>.
                    </p>
                  </div>
                </>
              )}

              {/* TAB 3: PRODUK */}
              {activeTab === "produk" && (
                <>
                  <div className="grid gap-6 lg:grid-cols-3">
                    <div className="rounded-xl border border-[#343944] bg-[#171a21] p-5 lg:col-span-2">
                      <h3 className="mb-4 text-base font-semibold text-white">
                        Pendapatan per Kategori Barang
                      </h3>
                      <div className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={categorySummary}>
                            <CartesianGrid
                              strokeDasharray="3 3"
                              stroke="#262b36"
                            />
                            <XAxis
                              dataKey="kategori_barang"
                              tick={{ fill: "#a8a8a8", fontSize: 11 }}
                            />
                            <YAxis
                              tickFormatter={(v) => rupiah(v, true)}
                              tick={{ fill: "#a8a8a8", fontSize: 11 }}
                              width={80}
                            />
                            <Tooltip
                              content={
                                <CustomTooltip
                                  valueFormatter={(v) => rupiah(v)}
                                />
                              }
                            />
                            <Bar
                              dataKey="pendapatan"
                              name="Pendapatan"
                              fill={GOLD}
                              radius={[4, 4, 0, 0]}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#343944] bg-[#171a21] p-5">
                      <h3 className="mb-4 text-base font-semibold text-white">
                        Porsi Transaksi Kategori
                      </h3>
                      <div className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={categorySummary}
                              dataKey="transaksi"
                              nameKey="kategori_barang"
                              innerRadius={55}
                              outerRadius={90}
                              paddingAngle={3}
                            >
                              {categorySummary.map((_, idx) => (
                                <Cell
                                  key={idx}
                                  fill={PALETTE[idx % PALETTE.length]}
                                />
                              ))}
                            </Pie>
                            <Tooltip
                              content={
                                <CustomTooltip
                                  valueFormatter={(v) =>
                                    `${formatNumber(v)} transaksi`
                                  }
                                />
                              }
                            />
                            <Legend wrapperStyle={{ fontSize: "12px" }} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>

                  {/* Top 10 Produk */}
                  <div className="rounded-xl border border-[#343944] bg-[#171a21] p-5">
                    <h3 className="mb-4 text-base font-semibold text-white">
                      10 Produk dengan Transaksi Terbanyak
                    </h3>
                    <div className="h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={topProducts}
                          layout="vertical"
                          margin={{ left: 30 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#262b36"
                          />
                          <XAxis
                            type="number"
                            tick={{ fill: "#a8a8a8", fontSize: 11 }}
                          />
                          <YAxis
                            type="category"
                            dataKey="nama_barang"
                            width={150}
                            tick={{ fill: "#e8e8e8", fontSize: 11 }}
                          />
                          <Tooltip
                            content={
                              <CustomTooltip
                                valueFormatter={(v) =>
                                  `${formatNumber(v)} transaksi`
                                }
                              />
                            }
                          />
                          <Bar
                            dataKey="transaksi"
                            name="Jumlah Transaksi"
                            fill={COPPER}
                            radius={[0, 4, 4, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Tabel Ringkasan Kategori & Jenis Emas */}
                  <div className="grid gap-6 lg:grid-cols-2">
                    <div className="overflow-x-auto rounded-xl border border-[#343944] bg-[#171a21] p-5">
                      <h3 className="mb-3 text-base font-semibold text-white">
                        Ringkasan Kategori Barang
                      </h3>
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-[#343944] text-[#a8a8a8]">
                          <tr>
                            <th className="py-2">Kategori</th>
                            <th className="py-2 text-right">Pendapatan</th>
                            <th className="py-2 text-right">Transaksi</th>
                            <th className="py-2 text-right">Berat (g)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#262b36]">
                          {categorySummary.map((row) => (
                            <tr key={row.kategori_barang}>
                              <td className="py-2 font-medium text-white">
                                {row.kategori_barang}
                              </td>
                              <td className="py-2 text-right tabular-nums">
                                {rupiah(row.pendapatan)}
                              </td>
                              <td className="py-2 text-right tabular-nums">
                                {formatNumber(row.transaksi)}
                              </td>
                              <td className="py-2 text-right tabular-nums">
                                {formatNumber(row.berat, 2)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="overflow-x-auto rounded-xl border border-[#343944] bg-[#171a21] p-5">
                      <h3 className="mb-3 text-base font-semibold text-white">
                        Perbandingan Barang Lama dan Barang Baru
                      </h3>
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-[#343944] text-[#a8a8a8]">
                          <tr>
                            <th className="py-2">Jenis Emas</th>
                            <th className="py-2 text-right">Transaksi</th>
                            <th className="py-2 text-right">Pendapatan</th>
                            <th className="py-2 text-right">Ongkos Bikin</th>
                            <th className="py-2 text-right">Kontribusi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#262b36]">
                          {typeSummary.map((row) => (
                            <tr key={row.jenis_emas}>
                              <td className="py-2 font-medium text-white">
                                {row.jenis_emas}
                              </td>
                              <td className="py-2 text-right tabular-nums">
                                {formatNumber(row.transaksi)}
                              </td>
                              <td className="py-2 text-right tabular-nums">
                                {rupiah(row.pendapatan)}
                              </td>
                              <td className="py-2 text-right tabular-nums">
                                {rupiah(row.total_ongkos)}
                              </td>
                              <td className="py-2 text-right tabular-nums text-[#D4AF37]">
                                {formatNumber(row.kontribusi, 1)}%
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}

              {/* TAB 4: HARGA EMAS */}
              {activeTab === "harga" && (
                <div className="space-y-6">
                  {!goldStats ? (
                    <div className="rounded-xl border border-[#343944] bg-[#171a21] p-5 text-sm text-[#a8a8a8]">
                      Data harga emas tidak tersedia pada periode yang dipilih.
                    </div>
                  ) : (
                    <>
                      <div className="rounded-xl border border-[#343944] bg-[#171a21] p-5">
                        <h3 className="mb-4 text-base font-semibold text-white">
                          Pergerakan Harga Emas per Gram (Rp)
                        </h3>
                        <div className="h-80">
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={goldStats.series}>
                              <CartesianGrid
                                strokeDasharray="3 3"
                                stroke="#262b36"
                              />
                              <XAxis
                                dataKey="tanggal"
                                tick={{ fill: "#a8a8a8", fontSize: 11 }}
                              />
                              <YAxis
                                domain={["auto", "auto"]}
                                tickFormatter={(v) => rupiah(v, true)}
                                tick={{ fill: "#a8a8a8", fontSize: 11 }}
                                width={80}
                              />
                              <Tooltip
                                content={
                                  <CustomTooltip
                                    valueFormatter={(v) => rupiah(v)}
                                  />
                                }
                              />
                              <Line
                                type="monotone"
                                dataKey="harga_emas"
                                name="Harga Emas / gram"
                                stroke={GOLD}
                                strokeWidth={2.5}
                                dot={false}
                              />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <MetricCard
                          title="Harga Emas Rata-rata"
                          value={rupiah(goldStats.avgPrice)}
                        />
                        <MetricCard
                          title="Perubahan Harga dalam Periode"
                          value={
                            goldStats.changePct !== null
                              ? `${goldStats.changePct >= 0 ? "+" : ""}${goldStats.changePct.toFixed(2)}%`
                              : "—"
                          }
                        />
                        <MetricCard
                          title="Korelasi dengan Pendapatan"
                          value={formatNumber(goldStats.corrRev, 3)}
                        />
                        <MetricCard
                          title="Korelasi dengan Jumlah Transaksi"
                          value={formatNumber(goldStats.corrTx, 3)}
                        />
                      </div>

                      <p className="text-xs text-[#8c919e]">
                        Catatan: Korelasi menunjukkan hubungan statistik, bukan
                        bukti bahwa perubahan harga menyebabkan perubahan
                        penjualan.
                      </p>
                    </>
                  )}
                </div>
              )}

              {/* TAB 5: PREDIKSI */}
              {activeTab === "prediksi" && (
                <div className="space-y-6">
                  <div className="rounded-xl border border-[#343944] bg-[#171a21] p-5">
                    <h3 className="text-base font-semibold text-white">
                      Prediksi Pendapatan 7 Hari ke Depan
                    </h3>
                    <p className="mb-4 text-xs text-[#8c919e]">
                      Prediksi ditampilkan berdasarkan file{" "}
                      <code className="text-[#D4AF37]">
                        prediksi_7_hari.csv
                      </code>
                      .
                    </p>

                    {!forecast || forecast.length === 0 ? (
                      <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
                        File dataset belum ditemukan:{" "}
                        <strong>prediksi_7_hari.csv</strong>. Unggah melalui
                        tombol Perbarui Data CSV di atas.
                      </div>
                    ) : (
                      <>
                        <div className="h-72">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={forecast}>
                              <CartesianGrid
                                strokeDasharray="3 3"
                                stroke="#262b36"
                              />
                              <XAxis
                                dataKey="tanggal"
                                tick={{ fill: "#a8a8a8", fontSize: 11 }}
                              />
                              <YAxis
                                tickFormatter={(v) => rupiah(v, true)}
                                tick={{ fill: "#a8a8a8", fontSize: 11 }}
                                width={80}
                              />
                              <Tooltip
                                content={
                                  <CustomTooltip
                                    valueFormatter={(v) => rupiah(v)}
                                  />
                                }
                              />
                              <Bar
                                dataKey="total_pendapatan"
                                name="Prediksi Pendapatan"
                                fill={GOLD}
                                radius={[4, 4, 0, 0]}
                              />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>

                        <div className="mt-5 grid gap-4 sm:grid-cols-3">
                          <MetricCard
                            title="Total Prediksi Pendapatan"
                            value={rupiah(
                              forecast.reduce(
                                (s, r) => s + r.total_pendapatan,
                                0,
                              ),
                              true,
                            )}
                          />
                          <MetricCard
                            title="Rata-rata Pendapatan / Hari"
                            value={rupiah(
                              forecast.reduce(
                                (s, r) => s + r.total_pendapatan,
                                0,
                              ) / forecast.length,
                              true,
                            )}
                          />
                          <MetricCard
                            title="Prediksi Berat Emas"
                            value={`${formatNumber(
                              forecast.reduce((s, r) => s + r.total_berat, 0),
                              2,
                            )} gram`}
                          />
                        </div>

                        <div className="mt-5 overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="border-b border-[#343944] text-[#a8a8a8]">
                              <tr>
                                <th className="py-2">Tanggal</th>
                                <th className="py-2 text-right">
                                  Prediksi Pendapatan (Rp)
                                </th>
                                <th className="py-2 text-right">
                                  Prediksi Jumlah Transaksi
                                </th>
                                <th className="py-2 text-right">
                                  Prediksi Berat (gram)
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#262b36]">
                              {forecast.map((r) => (
                                <tr key={r.tanggal}>
                                  <td className="py-2 font-medium text-white">
                                    {formatDateID(r.tanggal)}
                                  </td>
                                  <td className="py-2 text-right tabular-nums text-[#D4AF37]">
                                    {rupiah(r.total_pendapatan)}
                                  </td>
                                  <td className="py-2 text-right tabular-nums">
                                    {formatNumber(r.jumlah_transaksi, 1)}
                                  </td>
                                  <td className="py-2 text-right tabular-nums">
                                    {formatNumber(r.total_berat, 2)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Informasi Dataset Test */}
                  <div className="rounded-xl border border-[#343944] bg-[#171a21] p-5">
                    <h3 className="text-base font-semibold text-white">
                      Informasi Dataset Pengujian Model
                    </h3>
                    {testSeries.length > 0 ? (
                      <>
                        <p className="mb-4 text-xs text-[#8c919e]">
                          Dataset pengujian tersedia:{" "}
                          {formatNumber(testSeries.length)} baris.
                        </p>
                        <div className="h-64">
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={testSeries}>
                              <CartesianGrid
                                strokeDasharray="3 3"
                                stroke="#262b36"
                              />
                              <XAxis
                                dataKey="tanggal"
                                tick={{ fill: "#a8a8a8", fontSize: 11 }}
                              />
                              <YAxis
                                tickFormatter={(v) => rupiah(v, true)}
                                tick={{ fill: "#a8a8a8", fontSize: 11 }}
                                width={80}
                              />
                              <Tooltip
                                content={
                                  <CustomTooltip
                                    valueFormatter={(v) => rupiah(v)}
                                  />
                                }
                              />
                              <Line
                                type="monotone"
                                dataKey="total_pendapatan"
                                name="Pendapatan Aktual (Test)"
                                stroke={COPPER}
                                strokeWidth={2}
                                dot={false}
                              />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      </>
                    ) : (
                      <p className="mt-2 text-xs text-[#8c919e]">
                        File dataset pengujian (
                        <code className="text-[#D4AF37]">
                          fitur_harian_test.csv
                        </code>
                        ) belum dimuat.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 6: DATA & MODEL */}
              {activeTab === "data" && (
                <div className="space-y-6">
                  {/* Ringkasan Dataset */}
                  <div className="overflow-x-auto rounded-xl border border-[#343944] bg-[#171a21] p-5">
                    <div className="mb-3 flex items-center gap-2">
                      <Database size={16} className="text-[#D4AF37]" />
                      <h3 className="text-base font-semibold text-white">
                        Ringkasan Dataset Analitik
                      </h3>
                    </div>
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#343944] text-[#a8a8a8]">
                        <tr>
                          <th className="py-2">Dataset</th>
                          <th className="py-2 text-right">Jumlah Baris</th>
                          <th className="py-2 text-right">Jumlah Kolom</th>
                          <th className="py-2 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#262b36]">
                        {[
                          { label: "Transaksi bersih", rows: tx },
                          { label: "Prediksi 7 hari", rows: forecastRows },
                          { label: "Agregat harian", rows: dailyAggRows },
                          { label: "Fitur train", rows: trainRows },
                          { label: "Fitur test", rows: testRows },
                        ].map((ds) => {
                          const ok = ds.rows && ds.rows.length > 0;
                          return (
                            <tr key={ds.label}>
                              <td className="py-2 font-medium text-white">
                                {ds.label}
                              </td>
                              <td className="py-2 text-right tabular-nums">
                                {ok ? formatNumber(ds.rows.length) : 0}
                              </td>
                              <td className="py-2 text-right tabular-nums">
                                {ok ? Object.keys(ds.rows[0]).length : 0}
                              </td>
                              <td className="py-2 text-right">
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                    ok
                                      ? "bg-emerald-500/15 text-emerald-400"
                                      : "bg-rose-500/15 text-rose-400"
                                  }`}
                                >
                                  {ok ? "Tersedia" : "Tidak ditemukan"}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Pratinjau Data Transaksi + Download */}
                  <div className="rounded-xl border border-[#343944] bg-[#171a21] p-5">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-base font-semibold text-white">
                          Pratinjau Data Transaksi
                        </h3>
                        <p className="text-xs text-[#8c919e]">
                          Menampilkan maksimal 100 dari{" "}
                          {formatNumber(current.length)} transaksi terfilter.
                        </p>
                      </div>
                      <button
                        onClick={handleDownloadFiltered}
                        className="flex items-center gap-2 rounded-xl bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#0e1117] transition hover:bg-[#e8c766]"
                      >
                        <Download size={14} /> Unduh Transaksi Terfilter (CSV)
                      </button>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-[#343944] text-[#a8a8a8]">
                          <tr>
                            <th className="py-2">Tanggal</th>
                            <th className="py-2">Nama Barang</th>
                            <th className="py-2">Kategori</th>
                            <th className="py-2">Jenis Emas</th>
                            <th className="py-2 text-right">Berat (g)</th>
                            <th className="py-2 text-right">Harga Emas</th>
                            <th className="py-2 text-right">Ongkos</th>
                            <th className="py-2 text-right">Total Bayar</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#262b36]">
                          {current.slice(0, 100).map((row, idx) => (
                            <tr key={idx} className="hover:bg-[#1e222b]">
                              <td className="py-2 whitespace-nowrap text-[#c4c7ce]">
                                {row.tanggal}
                              </td>
                              <td className="py-2 font-medium text-white">
                                {row.nama_barang}
                              </td>
                              <td className="py-2 text-[#c4c7ce]">
                                {row.kategori_barang}
                              </td>
                              <td className="py-2 text-[#c4c7ce]">
                                {row.jenis_emas}
                              </td>
                              <td className="py-2 text-right tabular-nums">
                                {formatNumber(row.berat_emas, 2)}
                              </td>
                              <td className="py-2 text-right tabular-nums">
                                {rupiah(row.harga_emas)}
                              </td>
                              <td className="py-2 text-right tabular-nums">
                                {rupiah(row.ongkos_bikin)}
                              </td>
                              <td className="py-2 text-right font-semibold tabular-nums text-[#D4AF37]">
                                {rupiah(row.total_bayar)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      ))}
    </div>
  );
}
