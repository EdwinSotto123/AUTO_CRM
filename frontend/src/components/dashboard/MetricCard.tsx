import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LucideIcon, TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  title: string;
  value: string | number;
  change?: number;
  icon: LucideIcon;
  trend?: 'up' | 'down' | 'neutral';
  subtitle?: string;
}

export function MetricCard({ title, value, change, icon: Icon, trend, subtitle }: MetricCardProps) {
  const getTrendColor = () => {
    if (!change) return 'text-muted-foreground';
    if (trend === 'up' && change > 0) return 'text-success';
    if (trend === 'down' && change < 0) return 'text-destructive';
    return 'text-muted-foreground';
  };

  const isPositive = change && change > 0;

  return (
    <Card className="gradient-card border-border/50 hover:shadow-lg transition-smooth overflow-hidden relative group">
      <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16 group-hover:bg-primary/10 transition-smooth" />
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <div className="h-11 w-11 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/15 transition-smooth">
          <Icon className="h-5 w-5 text-primary" />
        </div>
      </CardHeader>
      <CardContent className="relative z-10">
        <div className="text-3xl font-bold bg-gradient-to-br from-foreground to-foreground/70 bg-clip-text text-transparent">
          {value}
        </div>
        {(change !== undefined || subtitle) && (
          <p className={cn("text-xs mt-2 flex items-center gap-1 font-medium", getTrendColor())}>
            {change !== undefined && (
              <>
                {isPositive ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                <span>
                  {change > 0 ? '+' : ''}{change}% from last month
                </span>
              </>
            )}
            {subtitle && <span className="text-muted-foreground">{subtitle}</span>}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
