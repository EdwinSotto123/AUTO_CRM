import { TrendingUp, DollarSign, CheckCircle, Target, RefreshCw } from "lucide-react";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { InteractionTable } from "@/components/dashboard/InteractionTable";
import { FunnelChart } from "@/components/dashboard/FunnelChart";
import { PipelineTrend } from "@/components/dashboard/PipelineTrend";
import { ActionItems } from "@/components/dashboard/ActionItems";
import { useDashboard } from "@/hooks/useApi";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

const Dashboard = () => {
  const { data: dashboardData, loading, error, refetch } = useDashboard();
  const { toast } = useToast();

  const handleRefresh = async () => {
    toast({
      title: "Refreshing dashboard...",
      description: "Fetching latest data from analytics service",
    });
    await refetch();
    toast({
      title: "Dashboard refreshed",
      description: "All metrics have been updated",
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <p className="text-red-500 mb-4">Error loading dashboard: {error}</p>
          <Button onClick={refetch}>Retry</Button>
        </div>
      </div>
    );
  }

  const metrics = dashboardData?.metrics || {};
  const activeDeals = metrics.active_deals || 0;
  const totalPipeline = metrics.total_pipeline?.total_value || 0;
  const tasksDueToday = metrics.tasks_due_today || 0;
  const winRate = metrics.win_rate?.win_rate || 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-primary-glow bg-clip-text text-transparent">
          Dashboard
        </h1>
        <p className="text-muted-foreground mt-2">
          Welcome back, Diego! 👋 Here's what's happening with your sales today.
        </p>
      </div>

      {/* Metrics Row */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Active Deals"
          value={activeDeals}
          change={12}
          icon={TrendingUp}
          trend="up"
        />
        <MetricCard
          title="Total Pipeline"
          value={`$${(totalPipeline / 1000).toFixed(0)}k`}
          change={8.2}
          icon={DollarSign}
          trend="up"
        />
        <MetricCard
          title="Tasks Due Today"
          value={tasksDueToday}
          icon={CheckCircle}
          subtitle={tasksDueToday > 5 ? "🔴 High volume" : ""}
        />
        <MetricCard
          title="Win Rate"
          value={`${winRate}%`}
          change={3.1}
          icon={Target}
          trend="up"
        />
      </div>

      {/* Main Content Row */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <InteractionTable />
        </div>
        <div className="space-y-4">
          <FunnelChart />
          <ActionItems />
        </div>
      </div>

      {/* Pipeline Trend */}
      <PipelineTrend />
    </div>
  );
};

export default Dashboard;
