import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const data = [
  { date: 'Dec 1', approvals: 12, denials: 2 },
  { date: 'Dec 8', approvals: 18, denials: 3 },
  { date: 'Dec 15', approvals: 15, denials: 4 },
  { date: 'Dec 22', approvals: 22, denials: 2 },
  { date: 'Dec 29', approvals: 28, denials: 5 },
  { date: 'Jan 5', approvals: 35, denials: 4 },
];

export function TrendChart() {
  return (
    <div className="gov-card p-5">
      <h3 className="font-semibold text-foreground mb-4">Review Trends (Last 6 Weeks)</h3>
      <div className="h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="colorApprovals" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(145, 60%, 35%)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="hsl(145, 60%, 35%)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="colorDenials" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(0, 70%, 50%)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="hsl(0, 70%, 50%)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis
              dataKey="date"
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
              tickLine={false}
              axisLine={{ stroke: 'hsl(var(--border))' }}
            />
            <YAxis
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
              tickLine={false}
              axisLine={{ stroke: 'hsl(var(--border))' }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px',
                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
              }}
            />
            <Area
              type="monotone"
              dataKey="approvals"
              stroke="hsl(145, 60%, 35%)"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorApprovals)"
              name="Approvals"
            />
            <Area
              type="monotone"
              dataKey="denials"
              stroke="hsl(0, 70%, 50%)"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorDenials)"
              name="Denials"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
