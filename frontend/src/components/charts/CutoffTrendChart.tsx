'use client';

import React from 'react';
import {
  ResponsiveContainer as RechartsResponsiveContainer,
  LineChart as RechartsLineChart,
  Line as RechartsLine,
  XAxis as RechartsXAxis,
  YAxis as RechartsYAxis,
  Tooltip as RechartsTooltip,
  CartesianGrid as RechartsCartesianGrid,
} from 'recharts';

const ResponsiveContainer = RechartsResponsiveContainer as any;
const LineChart = RechartsLineChart as any;
const Line = RechartsLine as any;
const XAxis = RechartsXAxis as any;
const YAxis = RechartsYAxis as any;
const Tooltip = RechartsTooltip as any;
const CartesianGrid = RechartsCartesianGrid as any;

interface CutoffDataPoint {
  round: string;
  percentile: number;
}

interface CutoffTrendChartProps {
  data: CutoffDataPoint[];
  collegeName: string;
}

export function CutoffTrendChart({ data, collegeName }: CutoffTrendChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="p-6 text-center bg-[#FAF8F5] rounded-2xl border border-[#EFECE4] text-xs text-[#6B7280]">
        No historical cutoff rounds recorded for this programme.
      </div>
    );
  }

  return (
    <div className="w-full bg-white p-5 rounded-2xl border border-[#E2DDD2] shadow-xs space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-bold text-[#123C35] uppercase tracking-wider">
          CET Cutoff Progression ({collegeName})
        </h4>
        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
          Official State CET Rounds
        </span>
      </div>

      <div className="w-full h-48">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#EFECE4" />
            <XAxis dataKey="round" tick={{ fill: '#6B7280', fontSize: 11 }} />
            <YAxis domain={['dataMin - 0.5', 100]} tick={{ fill: '#6B7280', fontSize: 11 }} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#123C35',
                color: '#FFFFFF',
                borderRadius: '12px',
                border: 'none',
                fontSize: '12px',
                fontWeight: 'bold',
              }}
              formatter={(val: number) => [`${val.toFixed(2)} %ile`, 'Cutoff']}
            />
            <Line
              type="monotone"
              dataKey="percentile"
              stroke="#123C35"
              strokeWidth={2.5}
              dot={{ fill: '#D9F36D', stroke: '#123C35', strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6, fill: '#D9F36D' }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
