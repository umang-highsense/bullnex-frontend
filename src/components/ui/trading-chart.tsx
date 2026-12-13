"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AreaSeries,
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  createChart,
  type Time,
  type UTCTimestamp,
} from "lightweight-charts";
import { BarChart3, CandlestickChart, LineChart, Maximize2, Minimize2, MountainSnow } from "lucide-react";
import { useTheme } from "@/components/providers/theme-provider";
import { TIMEFRAMES, generateCandles, sma, type Candle, type Timeframe } from "@/lib/mock/candles";
import { cn, formatAmount } from "@/lib/utils";
import { Tooltip } from "./tooltip";

type ChartType = "candles" | "line" | "area";

export interface TradingChartProps {
  symbol: string;
  /** Last traded price the mock series ends at. */
  lastPrice: number;
  /** Use your own data instead of the generated mock series. */
  data?: Candle[];
  /**
   * Live price: updates the last candle in place (no chart rebuild).
   * Keep `lastPrice` fixed (session price) and feed ticks here.
   */
  livePrice?: number;
  height?: number;
  defaultTimeframe?: Timeframe;
  defaultType?: ChartType;
  /** Hide the toolbar (timeframes, type, indicators). */
  minimal?: boolean;
  className?: string;
}

function cssVar(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

const toTime = (t: number) => t as UTCTimestamp;

/**
 * Advanced price chart (TradingView lightweight-charts): candlestick / line /
 * area, volume, SMA 20/50, OHLC legend on hover, timeframes, fullscreen.
 */
export function TradingChart({
  symbol,
  lastPrice,
  data,
  livePrice,
  height = 420,
  defaultTimeframe = "15m",
  defaultType = "candles",
  minimal,
  className,
}: TradingChartProps) {
  const { theme } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const [timeframe, setTimeframe] = useState<Timeframe>(defaultTimeframe);
  const [type, setType] = useState<ChartType>(defaultType);
  const [showVolume, setShowVolume] = useState(true);
  const [showMA, setShowMA] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);

  const candles = useMemo(
    () => data ?? generateCandles(symbol, lastPrice, timeframe),
    [data, symbol, lastPrice, timeframe],
  );
  const baseLast = candles[candles.length - 1];
  const last: Candle = useMemo(
    () =>
      livePrice === undefined
        ? baseLast
        : { ...baseLast, close: livePrice, high: Math.max(baseLast.high, livePrice), low: Math.min(baseLast.low, livePrice) },
    [baseLast, livePrice],
  );
  const [hover, setHover] = useState<Candle | null>(null);
  const legend = hover ?? last;
  // Set by the chart effect: pushes a new last price into the current series.
  const updateLast = useRef<((c: Candle) => void) | null>(null);
  // Set by the chart effect: re-reads theme colours and repaints in place (no rebuild).
  const recolor = useRef<(() => void) | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const readColors = () => ({
      text: cssVar("--muted"),
      grid: cssVar("--line"),
      up: cssVar("--success"),
      down: cssVar("--danger"),
      primary: cssVar("--primary"),
      warning: cssVar("--warning"),
      info: cssVar("--info"),
    });
    const colors = readColors();

    const chart = createChart(el, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: colors.text,
        fontFamily: "var(--font-inter), ui-sans-serif, system-ui",
        fontSize: 11,
        attributionLogo: false,
      },
      grid: {
        vertLines: { color: colors.grid, style: 1 },
        horzLines: { color: colors.grid, style: 1 },
      },
      rightPriceScale: { borderColor: colors.grid },
      timeScale: { borderColor: colors.grid, timeVisible: timeframe !== "1D" && timeframe !== "1W", rightOffset: 4 },
      crosshair: { mode: CrosshairMode.Normal },
    });

    let main;
    if (type === "candles") {
      main = chart.addSeries(CandlestickSeries, {
        upColor: colors.up,
        downColor: colors.down,
        wickUpColor: colors.up,
        wickDownColor: colors.down,
        borderVisible: false,
      });
      main.setData(candles.map((c) => ({ time: toTime(c.time), open: c.open, high: c.high, low: c.low, close: c.close })));
    } else if (type === "line") {
      main = chart.addSeries(LineSeries, { color: colors.primary, lineWidth: 2 });
      main.setData(candles.map((c) => ({ time: toTime(c.time), value: c.close })));
    } else {
      main = chart.addSeries(AreaSeries, {
        lineColor: colors.primary,
        topColor: `${colors.primary}55`,
        bottomColor: `${colors.primary}00`,
        lineWidth: 2,
      });
      main.setData(candles.map((c) => ({ time: toTime(c.time), value: c.close })));
    }
    main.priceScale().applyOptions({ scaleMargins: { top: 0.08, bottom: showVolume ? 0.24 : 0.06 } });

    let volume: ReturnType<typeof chart.addSeries> | null = null;
    let ma20: ReturnType<typeof chart.addSeries> | null = null;
    let ma50: ReturnType<typeof chart.addSeries> | null = null;
    const volumeData = (c: ReturnType<typeof readColors>) =>
      candles.map((k) => ({ time: toTime(k.time), value: k.volume, color: `${k.close >= k.open ? c.up : c.down}55` }));

    if (showVolume) {
      volume = chart.addSeries(HistogramSeries, { priceFormat: { type: "volume" }, priceScaleId: "" });
      volume.priceScale().applyOptions({ scaleMargins: { top: 0.8, bottom: 0 } });
      volume.setData(volumeData(colors));
    }

    if (showMA) {
      ma20 = chart.addSeries(LineSeries, { color: colors.warning, lineWidth: 1, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
      ma20.setData(sma(candles, 20).map((p) => ({ time: toTime(p.time), value: p.value })));
      ma50 = chart.addSeries(LineSeries, { color: colors.info, lineWidth: 1, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
      ma50.setData(sma(candles, 50).map((p) => ({ time: toTime(p.time), value: p.value })));
    }

    const byTime = new Map(candles.map((c) => [c.time, c]));
    chart.subscribeCrosshairMove((param) => {
      const t = param.time as Time | undefined;
      setHover(t !== undefined ? (byTime.get(t as number) ?? null) : null);
    });

    const series = main;
    updateLast.current = (c: Candle) => {
      if (type === "candles") {
        series.update({ time: toTime(c.time), open: c.open, high: c.high, low: c.low, close: c.close } as never);
      } else {
        series.update({ time: toTime(c.time), value: c.close } as never);
      }
    };

    // Theme change: repaint colours on the existing chart (cheap) instead of rebuilding it.
    recolor.current = () => {
      const c = readColors();
      chart.applyOptions({
        layout: { textColor: c.text },
        grid: { vertLines: { color: c.grid }, horzLines: { color: c.grid } },
        rightPriceScale: { borderColor: c.grid },
        timeScale: { borderColor: c.grid },
      });
      if (type === "candles") {
        series.applyOptions({ upColor: c.up, downColor: c.down, wickUpColor: c.up, wickDownColor: c.down } as never);
      } else if (type === "line") {
        series.applyOptions({ color: c.primary } as never);
      } else {
        series.applyOptions({ lineColor: c.primary, topColor: `${c.primary}55`, bottomColor: `${c.primary}00` } as never);
      }
      volume?.setData(volumeData(c));
      ma20?.applyOptions({ color: c.warning });
      ma50?.applyOptions({ color: c.info });
    };

    chart.timeScale().fitContent();
    return () => {
      updateLast.current = null;
      recolor.current = null;
      chart.remove();
    };
  }, [candles, type, showVolume, showMA, timeframe, fullscreen]);

  // Theme switch: recolour in place.
  useEffect(() => {
    recolor.current?.();
  }, [theme]);

  // Live ticks: update the last bar in place.
  useEffect(() => {
    if (livePrice !== undefined) updateLast.current?.(last);
  }, [livePrice, last]);

  const change = legend.close - legend.open;
  const changePct = (change / legend.open) * 100;
  const up = change >= 0;

  const toolBtn = (active: boolean) =>
    cn(
      "flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium transition-colors [&_svg]:size-3.5",
      active ? "bg-primary-soft text-primary" : "text-muted hover:bg-subtle hover:text-fg",
    );

  return (
    <div
      className={cn(
        "flex flex-col",
        fullscreen && "fixed inset-0 z-50 bg-surface p-4",
        className,
      )}
    >
      {!minimal && (
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
          <div className="flex flex-wrap items-center gap-0.5 rounded-lg border border-line p-0.5">
            {TIMEFRAMES.map((t) => (
              <button key={t.value} type="button" className={toolBtn(timeframe === t.value)} onClick={() => setTimeframe(t.value)}>
                {t.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <div className="flex items-center gap-0.5 rounded-lg border border-line p-0.5">
              <Tooltip content="Candlestick chart"><button type="button" className={toolBtn(type === "candles")} onClick={() => setType("candles")} aria-label="Candlestick chart">
                <CandlestickChart />
              </button></Tooltip>
              <Tooltip content="Line chart"><button type="button" className={toolBtn(type === "line")} onClick={() => setType("line")} aria-label="Line chart">
                <LineChart />
              </button></Tooltip>
              <Tooltip content="Area chart"><button type="button" className={toolBtn(type === "area")} onClick={() => setType("area")} aria-label="Area chart">
                <MountainSnow />
              </button></Tooltip>
            </div>
            <div className="flex items-center gap-0.5 rounded-lg border border-line p-0.5">
              <Tooltip content="Toggle volume bars"><button type="button" className={toolBtn(showVolume)} onClick={() => setShowVolume((v) => !v)}>
                <BarChart3 />
                <span className="hidden sm:inline">Vol</span>
              </button></Tooltip>
              <Tooltip content="Moving averages 20 / 50"><button type="button" className={toolBtn(showMA)} onClick={() => setShowMA((v) => !v)}>
                MA
              </button></Tooltip>
            </div>
            <Tooltip content={fullscreen ? "Exit fullscreen" : "Fullscreen"}>
              <button
                type="button"
                className={cn(toolBtn(false), "border border-line")}
                onClick={() => setFullscreen((f) => !f)}
                aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen"}
              >
                {fullscreen ? <Minimize2 /> : <Maximize2 />}
              </button>
            </Tooltip>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pb-2 text-xs tabular-nums">
        <span className="font-semibold text-fg">{symbol}</span>
        {(["open", "high", "low", "close"] as const).map((k) => (
          <span key={k} className="text-muted">
            {k[0].toUpperCase()} <span className={up ? "text-success" : "text-danger"}>{formatAmount(legend[k])}</span>
          </span>
        ))}
        <span className={up ? "text-success" : "text-danger"}>
          {up ? "+" : ""}
          {formatAmount(change)} ({up ? "+" : ""}
          {changePct.toFixed(2)}%)
        </span>
        {showMA && !minimal && (
          <span className="flex items-center gap-3 text-muted">
            <span className="flex items-center gap-1"><span className="h-0.5 w-3 rounded bg-warning" />MA 20</span>
            <span className="flex items-center gap-1"><span className="h-0.5 w-3 rounded bg-info" />MA 50</span>
          </span>
        )}
      </div>

      <div ref={containerRef} className={cn("w-full", fullscreen && "flex-1")} style={fullscreen ? undefined : { height }} />
    </div>
  );
}
