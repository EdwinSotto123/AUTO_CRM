import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DealForm } from "@/components/forms/DealForm";
import { Deal } from "@/data/mockData";
import { DollarSign, TrendingUp, Filter, Plus, Search, Edit, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useDeals } from "@/hooks/useApi";
import api from "@/lib/api";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type Stage = 'lead' | 'qualified' | 'demo' | 'proposal' | 'negotiation' | 'closed-won' | 'closed-lost';

const stageLabels: Record<Stage, string> = {
  lead: 'Lead',
  qualified: 'Qualified',
  demo: 'Demo',
  proposal: 'Proposal',
  negotiation: 'Negotiation',
  'closed-won': 'Closed Won',
  'closed-lost': 'Closed Lost',
};

const Deals = () => {
  const { data: apiDeals, loading, error, refetch } = useDeals();
  const [deals, setDeals] = useState<Deal[]>([]);
  const [contacts, setContacts] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStage, setFilterStage] = useState<string>("all");
  const [filterValue, setFilterValue] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingDeal, setEditingDeal] = useState<Deal | undefined>();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [dealToDelete, setDealToDelete] = useState<string | null>(null);
  const [activeDealId, setActiveDealId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  // Cargar deals desde API
  useEffect(() => {
    if (apiDeals?.deals) {
      const formattedDeals = apiDeals.deals.map((d: any) => ({
        ...d,
        createdAt: new Date(d.created_at || d.createdAt),
        expectedCloseDate: new Date(d.expected_close_date || d.expectedCloseDate),
      }));
      setDeals(formattedDeals);
    }
  }, [apiDeals]);

  // Cargar contactos para mostrar nombres
  useEffect(() => {
    const loadContacts = async () => {
      try {
        const response = await api.getContacts();
        setContacts(response.contacts || []);
      } catch (err) {
        console.error('Error loading contacts:', err);
      }
    };
    loadContacts();
  }, []);

  const stages: Stage[] = ['lead', 'qualified', 'demo', 'proposal', 'negotiation', 'closed-won'];

  const filteredDeals = deals.filter(deal => {
    const matchesSearch = deal.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         deal.company.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStage = filterStage === "all" || deal.stage === filterStage;
    const matchesValue = filterValue === "all" || 
                        (filterValue === "high" && deal.value >= 100000) ||
                        (filterValue === "medium" && deal.value >= 50000 && deal.value < 100000) ||
                        (filterValue === "low" && deal.value < 50000);
    
    return matchesSearch && matchesStage && matchesValue;
  });

  const getDealsByStage = (stage: Stage) => {
    return filteredDeals.filter(deal => deal.stage === stage);
  };

  const getTotalValueByStage = (stage: Stage) => {
    return getDealsByStage(stage).reduce((sum, deal) => sum + deal.value, 0);
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveDealId(event.active.id as string);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    
    if (!over) {
      setActiveDealId(null);
      return;
    }

    const dealId = active.id as string;
    const newStage = over.id as Stage;
    
    const deal = deals.find(d => d.id === dealId);
    if (!deal || deal.stage === newStage) {
      setActiveDealId(null);
      return;
    }

    try {
      // Actualizar en backend
      await api.updateDeal(dealId, {
        stage: newStage,
        probability: getStageProbability(newStage)
      });

      // Actualizar localmente
      const updated = deals.map(d =>
        d.id === dealId
          ? { ...d, stage: newStage, probability: getStageProbability(newStage) }
          : d
      );
      
      setDeals(updated);
      toast.success(`Deal moved to ${stageLabels[newStage]}!`);
    } catch (error) {
      toast.error('Failed to update deal');
      console.error(error);
    }
    
    setActiveDealId(null);
  };

  const getStageProbability = (stage: Stage): number => {
    const probabilities: Record<Stage, number> = {
      lead: 20,
      qualified: 30,
      demo: 40,
      proposal: 60,
      negotiation: 80,
      'closed-won': 100,
      'closed-lost': 0,
    };
    return probabilities[stage];
  };

  const handleSubmit = async (data: any) => {
    try {
      if (editingDeal) {
        await api.updateDeal(editingDeal.id, data);
        toast.success("Deal updated successfully!");
      } else {
        await api.createDeal(data);
        toast.success("Deal created successfully!");
      }
      await refetch();
      setDialogOpen(false);
      setEditingDeal(undefined);
    } catch (error: any) {
      toast.error(error.message || 'Failed to save deal');
    }
  };

  const handleEdit = (deal: Deal, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingDeal(deal);
    setDialogOpen(true);
  };

  const handleDeleteClick = (dealId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDealToDelete(dealId);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (dealToDelete) {
      try {
        await api.deleteDeal(dealToDelete);
        await refetch();
        toast.success("Deal deleted successfully!");
      } catch (error: any) {
        toast.error(error.message || 'Failed to delete deal');
      }
      setDeleteDialogOpen(false);
      setDealToDelete(null);
    }
  };

  const DealCard = ({ deal, isDragging = false }: { deal: Deal; isDragging?: boolean }) => {
    const contact = contacts.find(c => c.id === deal.contactId);
    
    return (
      <Card
        className={`cursor-move hover:shadow-md transition-shadow group ${
          isDragging ? 'opacity-50' : ''
        }`}
        id={deal.id}
      >
        <CardContent className="p-4">
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1">
                <h3 className="font-medium text-sm line-clamp-2">
                  {deal.name}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {deal.company}
                </p>
              </div>
              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={(e) => handleEdit(deal, e)}
                >
                  <Edit className="h-3 w-3" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-destructive"
                  onClick={(e) => handleDeleteClick(deal.id, e)}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-lg font-bold text-primary">
                ${(deal.value / 1000).toFixed(0)}k
              </span>
              <Badge variant="outline" className="text-xs">
                {deal.probability}%
              </Badge>
            </div>

            {contact && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <TrendingUp className="h-3 w-3" />
                <span>{contact.name}</span>
              </div>
            )}

            <div className="w-full bg-secondary h-1 rounded-full overflow-hidden">
              <div
                className="h-full bg-primary transition-all"
                style={{ width: `${deal.probability}%` }}
              />
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4">
        <p className="text-destructive">Error loading deals: {error}</p>
        <Button onClick={() => refetch()}>Retry</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Deals Pipeline</h1>
          <p className="text-muted-foreground">
            Manage and track your sales opportunities
          </p>
        </div>
        <Button onClick={() => { setEditingDeal(undefined); setDialogOpen(true); }}>
          <Plus className="h-4 w-4 mr-2" />
          New Deal
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[250px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search deals or companies..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
            
            <Select value={filterStage} onValueChange={setFilterStage}>
              <SelectTrigger className="w-[180px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="All stages" />
              </SelectTrigger>
              <SelectContent className="bg-popover z-50">
                <SelectItem value="all">All stages</SelectItem>
                {stages.map(stage => (
                  <SelectItem key={stage} value={stage}>
                    {stageLabels[stage]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filterValue} onValueChange={setFilterValue}>
              <SelectTrigger className="w-[180px]">
                <DollarSign className="h-4 w-4 mr-2" />
                <SelectValue placeholder="All values" />
              </SelectTrigger>
              <SelectContent className="bg-popover z-50">
                <SelectItem value="all">All values</SelectItem>
                <SelectItem value="high">$100k+</SelectItem>
                <SelectItem value="medium">$50k - $100k</SelectItem>
                <SelectItem value="low">&lt; $50k</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Kanban Board with Drag & Drop */}
      <DndContext
        sensors={sensors}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {stages.map(stage => {
            const stageDeals = getDealsByStage(stage);
            const totalValue = getTotalValueByStage(stage);
            
            return (
              <div key={stage} className="flex flex-col" id={stage}>
                <Card className="mb-2">
                  <CardHeader className="p-4">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-medium">
                        {stageLabels[stage]}
                      </CardTitle>
                      <Badge variant="secondary" className="text-xs">
                        {stageDeals.length}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      ${(totalValue / 1000).toFixed(0)}k
                    </p>
                  </CardHeader>
                </Card>

                <div className="space-y-3 flex-1 min-h-[400px] p-2 rounded-lg border-2 border-dashed border-muted">
                  {stageDeals.map(deal => (
                    <div key={deal.id} draggable onDragStart={() => setActiveDealId(deal.id)}>
                      <DealCard deal={deal} isDragging={activeDealId === deal.id} />
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <DragOverlay>
          {activeDealId ? (
            <DealCard deal={deals.find(d => d.id === activeDealId)!} />
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* Stats Summary */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">
              ${(filteredDeals.reduce((sum, d) => sum + d.value, 0) / 1000).toFixed(0)}k
            </div>
            <p className="text-xs text-muted-foreground">Total Pipeline Value</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{filteredDeals.length}</div>
            <p className="text-xs text-muted-foreground">Active Deals</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">
              {filteredDeals.length > 0
                ? Math.round(
                    filteredDeals.reduce((sum, d) => sum + d.probability, 0) / filteredDeals.length
                  )
                : 0}%
            </div>
            <p className="text-xs text-muted-foreground">Average Probability</p>
          </CardContent>
        </Card>
      </div>

      {/* Deal Form Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>
              {editingDeal ? "Edit Deal" : "New Deal"}
            </DialogTitle>
          </DialogHeader>
          <DealForm
            deal={editingDeal}
            onSubmit={handleSubmit}
            onCancel={() => {
              setDialogOpen(false);
              setEditingDeal(undefined);
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Deal?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the deal.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm} className="bg-destructive text-destructive-foreground">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Deals;
