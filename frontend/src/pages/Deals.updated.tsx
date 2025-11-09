import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useDeals } from "@/hooks/useApi";
import api from "@/lib/api";
import { DollarSign, TrendingUp, RefreshCw } from "lucide-react";
import { toast } from "sonner";

const STAGES = [
  { id: 'lead', label: 'Lead', color: 'bg-gray-500' },
  { id: 'qualified', label: 'Qualified', color: 'bg-blue-500' },
  { id: 'demo', label: 'Demo', color: 'bg-purple-500' },
  { id: 'proposal', label: 'Proposal', color: 'bg-yellow-500' },
  { id: 'negotiation', label: 'Negotiation', color: 'bg-orange-500' },
  { id: 'closed_won', label: 'Closed Won', color: 'bg-green-500' }
];

const Deals = () => {
  const { data, loading, error, refetch } = useDeals();
  const [movingDeal, setMovingDeal] = useState<string | null>(null);

  const handleMoveStage = async (dealId: string, newStage: string) => {
    setMovingDeal(dealId);
    try {
      await api.updateDeal(dealId, { stage: newStage });
      toast.success("Deal stage updated!");
      refetch();
    } catch (error: any) {
      toast.error(error.message || "Failed to update deal");
    } finally {
      setMovingDeal(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <RefreshCw className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <p className="text-red-500 mb-4">Error: {error}</p>
          <Button onClick={refetch}>Retry</Button>
        </div>
      </div>
    );
  }

  const deals = data?.deals || [];
  
  // Group deals by stage
  const dealsByStage = STAGES.reduce((acc, stage) => {
    acc[stage.id] = deals.filter((d: any) => d.stage === stage.id);
    return acc;
  }, {} as Record<string, any[]>);

  const totalPipeline = deals.reduce((sum: number, d: any) => sum + (d.value || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Deals Pipeline</h1>
          <p className="text-muted-foreground">Manage your sales opportunities</p>
        </div>
        <Button onClick={refetch} variant="outline">
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-primary" />
              <div>
                <div className="text-2xl font-bold">${(totalPipeline / 1000).toFixed(0)}k</div>
                <p className="text-xs text-muted-foreground">Total Pipeline</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-success" />
              <div>
                <div className="text-2xl font-bold">{deals.length}</div>
                <p className="text-xs text-muted-foreground">Active Deals</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">
              ${deals.length > 0 ? (totalPipeline / deals.length / 1000).toFixed(0) : 0}k
            </div>
            <p className="text-xs text-muted-foreground">Avg Deal Size</p>
          </CardContent>
        </Card>
      </div>

      {/* Pipeline Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {STAGES.map(stage => {
          const stageDeals = dealsByStage[stage.id] || [];
          const stageValue = stageDeals.reduce((sum, d) => sum + (d.value || 0), 0);

          return (
            <div key={stage.id} className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${stage.color}`} />
                  <h3 className="font-semibold">{stage.label}</h3>
                </div>
                <Badge variant="secondary">{stageDeals.length}</Badge>
              </div>

              <div className="text-sm text-muted-foreground">
                ${(stageValue / 1000).toFixed(0)}k
              </div>

              <div className="space-y-2">
                {stageDeals.map((deal: any) => (
                  <Card key={deal.deal_id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-4">
                      <h4 className="font-medium text-sm mb-2">{deal.title}</h4>
                      <div className="text-xs text-muted-foreground mb-2">
                        {deal.contact_name} • {deal.company}
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-primary">
                          ${(deal.value / 1000).toFixed(0)}k
                        </span>
                        {deal.probability && (
                          <Badge variant="outline" className="text-xs">
                            {deal.probability}%
                          </Badge>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Deals;
