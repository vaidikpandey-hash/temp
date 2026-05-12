import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';

const data = [
  { name: 'Approved', value: 234, color: 'hsl(145, 60%, 35%)' },
  { name: 'Pending Review', value: 47, color: 'hsl(38, 90%, 50%)' },
  { name: 'Under Review', value: 28, color: 'hsl(205, 80%, 45%)' },
  { name: 'Denied', value: 18, color: 'hsl(0, 70%, 50%)' },
  { name: 'Needs Info', value: 12, color: 'hsl(220, 10%, 45%)' },
];

export function StatusChart() {
  return (
    <div className="gov-card p-5">
      <h3 className="font-semibold text-foreground mb-4">Application Status Distribution</h3>
      <div className="h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={90}
              paddingAngle={2}
              dataKey="value"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px',
                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
              }}
              formatter={(value: number, name: string) => [value, name]}
            />
            <Legend
              verticalAlign="bottom"
              height={36}
              formatter={(value) => <span className="text-sm text-muted-foreground">{value}</span>}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
