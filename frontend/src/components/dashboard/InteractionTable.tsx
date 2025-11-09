import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { mockInteractions, mockContacts } from "@/data/mockData";
import { Mail, Phone, MessageCircle, Video } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";

const getTypeIcon = (type: string) => {
  switch (type) {
    case 'email':
      return <Mail className="h-4 w-4" />;
    case 'call':
      return <Phone className="h-4 w-4" />;
    case 'whatsapp':
      return <MessageCircle className="h-4 w-4" />;
    case 'meeting':
      return <Video className="h-4 w-4" />;
    default:
      return null;
  }
};

const getTypeColor = (type: string) => {
  switch (type) {
    case 'email':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'call':
      return 'bg-green-100 text-green-800 border-green-200';
    case 'whatsapp':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    case 'meeting':
      return 'bg-purple-100 text-purple-800 border-purple-200';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200';
  }
};

const getSentimentEmoji = (sentiment: string) => {
  switch (sentiment) {
    case 'positive':
      return '😊';
    case 'neutral':
      return '😐';
    case 'negative':
      return '😟';
    default:
      return '😐';
  }
};

export function InteractionTable() {
  const recentInteractions = mockInteractions.slice(0, 10);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Interactions</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {recentInteractions.map((interaction) => {
            const contact = mockContacts.find(c => c.id === interaction.contactId);
            return (
              <div
                key={interaction.id}
                className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent/50 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-4 flex-1">
                  <Badge variant="outline" className={getTypeColor(interaction.type)}>
                    <span className="flex items-center gap-1">
                      {getTypeIcon(interaction.type)}
                      <span className="capitalize">{interaction.type}</span>
                    </span>
                  </Badge>
                  <div className="flex-1">
                    <p className="font-medium text-sm">{contact?.name}</p>
                    <p className="text-xs text-muted-foreground">{contact?.company}</p>
                  </div>
                  <div className="flex-1 max-w-md">
                    <p className="text-sm text-foreground">{interaction.summary}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-lg">{getSentimentEmoji(interaction.sentiment)}</span>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {formatDistanceToNow(interaction.date, { addSuffix: true, locale: es })}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
