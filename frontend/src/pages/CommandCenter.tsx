import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Send, Mic, Zap, CheckCircle, Mail, Calendar } from "lucide-react";

interface Message {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  actions?: Array<{ label: string; icon: any }>;
}

const CommandCenter = () => {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      type: 'assistant',
      content: '¡Hola! Soy tu asistente AI. Puedo ayudarte a gestionar tu CRM con comandos en lenguaje natural. ¿Qué te gustaría hacer?',
      timestamp: new Date(),
    }
  ]);

  const handleSendCommand = () => {
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: input,
      timestamp: new Date(),
    };

    // Simulated AI response
    const aiMessage: Message = {
      id: (Date.now() + 1).toString(),
      type: 'assistant',
      content: `Procesando comando: "${input}". En la versión completa, aquí se ejecutaría la acción solicitada.`,
      timestamp: new Date(),
      actions: [
        { label: 'View Result', icon: CheckCircle },
        { label: 'Schedule Follow-up', icon: Calendar },
        { label: 'Send Email', icon: Mail },
      ]
    };

    setMessages(prev => [...prev, userMessage, aiMessage]);
    setInput("");
  };

  const exampleCommands = [
    "Envía un correo a María sobre la demo del viernes",
    "Muestra todos los deals mayores a $50k",
    "Crea una tarea para llamar a Juan mañana",
    "¿Cuál es mi pipeline este mes?",
    "Actualiza el deal de TechCorp a negotiation",
    "Agenda reunión con Carlos para el lunes 10am"
  ];

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col">
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <Zap className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold tracking-tight">AI Command Center</h1>
        </div>
        <p className="text-muted-foreground">
          Control your CRM with natural language commands
        </p>
      </div>

      {/* Chat Area */}
      <Card className="flex-1 mb-4 flex flex-col">
        <CardContent className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] rounded-lg p-4 ${
                  message.type === 'user'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted'
                }`}
              >
                <p className="text-sm">{message.content}</p>
                
                {message.actions && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {message.actions.map((action, idx) => (
                      <Button
                        key={idx}
                        variant={message.type === 'user' ? 'secondary' : 'outline'}
                        size="sm"
                        className="h-8"
                      >
                        <action.icon className="h-3 w-3 mr-1" />
                        {action.label}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Command Input */}
      <Card>
        <CardContent className="p-4">
          <div className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSendCommand()}
              placeholder="Type a command... (e.g., 'Send email to María about the demo')"
              className="flex-1"
            />
            <Button onClick={handleSendCommand} size="icon">
              <Send className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon">
              <Mic className="h-4 w-4" />
            </Button>
          </div>

          {/* Example Commands */}
          <div className="mt-4">
            <p className="text-sm text-muted-foreground mb-2">Try these examples:</p>
            <div className="flex flex-wrap gap-2">
              {exampleCommands.map((command, idx) => (
                <Badge
                  key={idx}
                  variant="secondary"
                  className="cursor-pointer hover:bg-secondary/80"
                  onClick={() => setInput(command)}
                >
                  {command}
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default CommandCenter;
