import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { InteractionForm } from "@/components/forms/InteractionForm";
import { Interaction } from "@/data/mockData";
import { Mail, Phone, MessageCircle, Video, Plus, Search, TrendingUp, TrendingDown, Minus, Edit, Trash2, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { toast } from "sonner";
import { useInteractions } from "@/hooks/useApi";
import api from "@/lib/api";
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

type InteractionType = 'email' | 'call' | 'whatsapp' | 'meeting';
type Sentiment = 'positive' | 'neutral' | 'negative';

const Interactions = () => {
  const { data: apiInteractions, loading, error, refetch } = useInteractions();
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [contacts, setContacts] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [filterSentiment, setFilterSentiment] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingInteraction, setEditingInteraction] = useState<Interaction | undefined>();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [interactionToDelete, setInteractionToDelete] = useState<string | null>(null);

  useEffect(() => {
    if (apiInteractions?.interactions) {
      const formattedInteractions = apiInteractions.interactions.map((i: any) => ({
        ...i,
        date: new Date(i.date || i.timestamp),
        contactId: i.contact_id || i.contactId,
      }));
      setInteractions(formattedInteractions);
    }
  }, [apiInteractions]);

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

  const getTypeIcon = (type: InteractionType) => {
    const icons = {
      email: <Mail className="h-4 w-4" />,
      call: <Phone className="h-4 w-4" />,
      whatsapp: <MessageCircle className="h-4 w-4" />,
      meeting: <Video className="h-4 w-4" />,
    };
    return icons[type];
  };

  const getTypeColor = (type: InteractionType) => {
    const colors = {
      email: 'bg-blue-100 text-blue-800 border-blue-200',
      call: 'bg-green-100 text-green-800 border-green-200',
      whatsapp: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      meeting: 'bg-purple-100 text-purple-800 border-purple-200',
    };
    return colors[type];
  };

  const getSentimentInfo = (sentiment: Sentiment) => {
    const info = {
      positive: {
        emoji: '😊',
        icon: <TrendingUp className="h-4 w-4 text-success" />,
        color: 'text-success',
        label: 'Positive'
      },
      neutral: {
        emoji: '😐',
        icon: <Minus className="h-4 w-4 text-muted-foreground" />,
        color: 'text-muted-foreground',
        label: 'Neutral'
      },
      negative: {
        emoji: '😟',
        icon: <TrendingDown className="h-4 w-4 text-destructive" />,
        color: 'text-destructive',
        label: 'Negative'
      },
    };
    return info[sentiment];
  };

  const filteredInteractions = interactions.filter(interaction => {
    const contact = contacts.find(c => c.id === interaction.contactId);
    const matchesSearch = 
      interaction.summary.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contact?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contact?.company.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === "all" || interaction.type === filterType;
    const matchesSentiment = filterSentiment === "all" || interaction.sentiment === filterSentiment;

    return matchesSearch && matchesType && matchesSentiment;
  });

  const groupedByDate = filteredInteractions.reduce((groups, interaction) => {
    const dateKey = format(interaction.date, "yyyy-MM-dd");
    if (!groups[dateKey]) {
      groups[dateKey] = [];
    }
    groups[dateKey].push(interaction);
    return groups;
  }, {} as Record<string, typeof interactions>);

  const sortedDates = Object.keys(groupedByDate).sort((a, b) => 
    new Date(b).getTime() - new Date(a).getTime()
  );

  const totalInteractions = filteredInteractions.length;
  const positiveCount = filteredInteractions.filter(i => i.sentiment === 'positive').length;
  const neutralCount = filteredInteractions.filter(i => i.sentiment === 'neutral').length;
  const negativeCount = filteredInteractions.filter(i => i.sentiment === 'negative').length;

  const typeStats = {
    email: filteredInteractions.filter(i => i.type === 'email').length,
    call: filteredInteractions.filter(i => i.type === 'call').length,
    whatsapp: filteredInteractions.filter(i => i.type === 'whatsapp').length,
    meeting: filteredInteractions.filter(i => i.type === 'meeting').length,
  };

  const handleSubmit = async (data: any) => {
    try {
      if (editingInteraction) {
        await api.updateInteraction(editingInteraction.id, data);
        toast.success("Interaction updated successfully!");
      } else {
        await api.createInteraction(data);
        toast.success("Interaction logged successfully!");
      }
      await refetch();
      setDialogOpen(false);
      setEditingInteraction(undefined);
    } catch (error: any) {
      toast.error(error.message || 'Failed to save interaction');
    }
  };

  const handleEdit = (interaction: Interaction) => {
    setEditingInteraction(interaction);
    setDialogOpen(true);
  };

  const handleDeleteClick = (interactionId: string) => {
    setInteractionToDelete(interactionId);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (interactionToDelete) {
      try {
        await api.deleteInteraction(interactionToDelete);
        await refetch();
        toast.success("Interaction deleted successfully!");
      } catch (error: any) {
        toast.error(error.message || 'Failed to delete interaction');
      }
      setDeleteDialogOpen(false);
      setInteractionToDelete(null);
    }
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
        <p className="text-destructive">Error loading interactions: {error}</p>
        <Button onClick={() => refetch()}>Retry</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Interactions</h1>
          <p className="text-muted-foreground">
            Track all your communications and touchpoints
          </p>
        </div>
        <Button onClick={() => { setEditingInteraction(undefined); setDialogOpen(true); }}>
          <Plus className="h-4 w-4 mr-2" />
          Log Interaction
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold">{totalInteractions}</div>
                <p className="text-xs text-muted-foreground">Total Interactions</p>
              </div>
              <MessageCircle className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-success">{positiveCount}</div>
                <p className="text-xs text-muted-foreground">Positive</p>
              </div>
              <TrendingUp className="h-8 w-8 text-success" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold">{neutralCount}</div>
                <p className="text-xs text-muted-foreground">Neutral</p>
              </div>
              <Minus className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-destructive">{negativeCount}</div>
                <p className="text-xs text-muted-foreground">Negative</p>
              </div>
              <TrendingDown className="h-8 w-8 text-destructive" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">By Channel</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Object.entries(typeStats).map(([type, count]) => (
              <div key={type} className="flex items-center gap-3 p-3 rounded-lg border">
                <div className={`p-2 rounded-lg ${getTypeColor(type as InteractionType)}`}>
                  {getTypeIcon(type as InteractionType)}
                </div>
                <div>
                  <div className="font-bold text-lg">{count}</div>
                  <div className="text-xs text-muted-foreground capitalize">{type}</div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[250px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search interactions, contacts, or companies..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
            
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="All types" />
              </SelectTrigger>
              <SelectContent className="bg-popover z-50">
                <SelectItem value="all">All types</SelectItem>
                <SelectItem value="email">Email</SelectItem>
                <SelectItem value="call">Call</SelectItem>
                <SelectItem value="whatsapp">WhatsApp</SelectItem>
                <SelectItem value="meeting">Meeting</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filterSentiment} onValueChange={setFilterSentiment}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="All sentiments" />
              </SelectTrigger>
              <SelectContent className="bg-popover z-50">
                <SelectItem value="all">All sentiments</SelectItem>
                <SelectItem value="positive">Positive</SelectItem>
                <SelectItem value="neutral">Neutral</SelectItem>
                <SelectItem value="negative">Negative</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-6">
        {sortedDates.map(dateKey => {
          const date = new Date(dateKey);
          const dayInteractions = groupedByDate[dateKey].sort((a, b) => 
            b.date.getTime() - a.date.getTime()
          );

          return (
            <div key={dateKey}>
              <div className="flex items-center gap-3 mb-4">
                <h2 className="text-lg font-semibold">
                  {format(date, "EEEE, MMMM dd, yyyy", { locale: es })}
                </h2>
                <Badge variant="secondary">{dayInteractions.length}</Badge>
              </div>

              <div className="space-y-3">
                {dayInteractions.map(interaction => {
                  const contact = contacts.find(c => c.id === interaction.contactId);
                  const sentimentInfo = getSentimentInfo(interaction.sentiment);

                  return (
                    <Card key={interaction.id} className="hover:shadow-md transition-shadow group">
                      <CardContent className="p-4">
                        <div className="flex items-start gap-4">
                          <div className="text-xs text-muted-foreground whitespace-nowrap pt-1">
                            {format(interaction.date, "HH:mm")}
                          </div>

                          <Badge variant="outline" className={getTypeColor(interaction.type)}>
                            <span className="flex items-center gap-1">
                              {getTypeIcon(interaction.type)}
                              <span className="capitalize">{interaction.type}</span>
                            </span>
                          </Badge>

                          <div className="flex-1">
                            <div className="flex items-start justify-between gap-4">
                              <div>
                                <h3 className="font-medium">{contact?.name || 'Unknown Contact'}</h3>
                                <p className="text-sm text-muted-foreground">{contact?.company || ''}</p>
                              </div>
                              
                              <div className="flex items-center gap-2">
                                {sentimentInfo.icon}
                                <span className={`text-xs font-medium ${sentimentInfo.color}`}>
                                  {sentimentInfo.label}
                                </span>
                              </div>
                            </div>

                            <p className="text-sm mt-2">{interaction.summary}</p>

                            {interaction.notes && (
                              <p className="text-xs text-muted-foreground mt-2 italic">
                                Note: {interaction.notes}
                              </p>
                            )}
                          </div>

                          <div className="text-2xl">
                            {sentimentInfo.emoji}
                          </div>

                          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => handleEdit(interaction)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive"
                              onClick={() => handleDeleteClick(interaction.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>
              {editingInteraction ? "Edit Interaction" : "Log New Interaction"}
            </DialogTitle>
          </DialogHeader>
          <InteractionForm
            interaction={editingInteraction}
            onSubmit={handleSubmit}
            onCancel={() => {
              setDialogOpen(false);
              setEditingInteraction(undefined);
            }}
          />
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Interaction?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the interaction record.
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

export default Interactions;
