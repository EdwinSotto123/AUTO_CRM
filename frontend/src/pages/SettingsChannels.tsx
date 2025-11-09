import { useState } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ChannelConfigDialog } from "@/components/dialogs/ChannelConfigDialog";
import { Mail, MessageCircle, Video, Check, AlertCircle } from "lucide-react";
import { toast } from "sonner";

const SettingsChannels = () => {
  const [configDialogOpen, setConfigDialogOpen] = useState(false);
  const [selectedChannel, setSelectedChannel] = useState<'gmail' | 'whatsapp' | 'meet'>('gmail');
  const [gmailConnected, setGmailConnected] = useState(true);
  const [whatsappConnected, setWhatsappConnected] = useState(false);
  const [meetConnected, setMeetConnected] = useState(true);

  const handleConfigure = (channel: 'gmail' | 'whatsapp' | 'meet') => {
    setSelectedChannel(channel);
    setConfigDialogOpen(true);
  };

  const handleDisconnect = (channel: string) => {
    if (channel === 'gmail') setGmailConnected(false);
    if (channel === 'meet') setMeetConnected(false);
    toast.success(`${channel.charAt(0).toUpperCase() + channel.slice(1)} disconnected successfully`);
  };

  const handleSetup = () => {
    setWhatsappConnected(true);
    toast.success("WhatsApp connected successfully!");
  };
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-primary-glow bg-clip-text text-transparent">
          Configure Data Sources
        </h1>
        <p className="text-muted-foreground mt-2">
          Connect channels to automatically populate your CRM with AI-powered data extraction
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Gmail Card */}
        <Card className="gradient-card border-border/50 hover:shadow-xl transition-smooth overflow-hidden relative group">
          <div className="absolute inset-0 bg-gradient-to-br from-red-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-smooth" />
          <CardHeader className="relative z-10">
            <div className="flex items-center justify-between">
              <div className="h-14 w-14 rounded-xl bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center shadow-lg shadow-red-500/20">
                <Mail className="h-7 w-7 text-white" />
              </div>
              <Badge variant="outline" className={gmailConnected ? "bg-success/10 text-success border-success/20 font-medium" : "bg-warning/10 text-warning border-warning/20 font-medium"}>
                {gmailConnected ? <Check className="h-3 w-3 mr-1" /> : <AlertCircle className="h-3 w-3 mr-1" />}
                {gmailConnected ? "Connected" : "Not Connected"}
              </Badge>
            </div>
            <CardTitle className="mt-4 text-lg">Gmail</CardTitle>
            <CardDescription>{gmailConnected ? "diego@startup.com" : "Connect your Gmail account"}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {gmailConnected ? (
              <>
                <div className="text-sm text-muted-foreground">
                  Last sync: <span className="font-medium text-foreground">2 minutes ago</span>
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="gmail-auto" className="text-sm">Auto-process emails</Label>
                    <Switch id="gmail-auto" defaultChecked />
                  </div>
                  
                  <div className="space-y-1">
                    <Label className="text-sm text-muted-foreground">Process frequency</Label>
                    <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                      <option>Every 5 minutes</option>
                      <option>Every 15 minutes</option>
                      <option>Every hour</option>
                    </select>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                Connect your Gmail to automatically process emails and sync contacts.
              </p>
            )}
          </CardContent>
          <CardFooter className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => handleConfigure('gmail')}>
              Configure
            </Button>
            {gmailConnected && (
              <Button variant="ghost" className="flex-1" onClick={() => handleDisconnect('gmail')}>
                Disconnect
              </Button>
            )}
          </CardFooter>
        </Card>

        {/* WhatsApp Card */}
        <Card className="gradient-card border-border/50 hover:shadow-xl transition-smooth overflow-hidden relative group">
          <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-smooth" />
          <CardHeader className="relative z-10">
            <div className="flex items-center justify-between">
              <div className="h-14 w-14 rounded-xl bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center shadow-lg shadow-green-500/20">
                <MessageCircle className="h-7 w-7 text-white" />
              </div>
              <Badge variant="outline" className={whatsappConnected ? "bg-success/10 text-success border-success/20 font-medium" : "bg-warning/10 text-warning border-warning/20 font-medium"}>
                {whatsappConnected ? <Check className="h-3 w-3 mr-1" /> : <AlertCircle className="h-3 w-3 mr-1" />}
                {whatsappConnected ? "Connected" : "Not Connected"}
              </Badge>
            </div>
            <CardTitle className="mt-4 text-lg">WhatsApp Business</CardTitle>
            <CardDescription>Process messages & voice notes</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Connect your WhatsApp Business account to process voice notes and messages automatically.
            </p>
            
            {!whatsappConnected && (
              <div className="space-y-2 text-sm">
                <p className="font-medium">Requirements:</p>
                <ul className="list-disc list-inside text-muted-foreground space-y-1">
                  <li>WhatsApp Business API access</li>
                  <li>Phone number verified</li>
                </ul>
              </div>
            )}
          </CardContent>
          <CardFooter className="flex gap-2">
            {whatsappConnected ? (
              <>
                <Button variant="outline" className="flex-1" onClick={() => handleConfigure('whatsapp')}>
                  Configure
                </Button>
                <Button variant="ghost" className="flex-1" onClick={() => setWhatsappConnected(false)}>
                  Disconnect
                </Button>
              </>
            ) : (
              <Button className="w-full" onClick={handleSetup}>Setup WhatsApp</Button>
            )}
          </CardFooter>
        </Card>

        {/* Google Meet Card */}
        <Card className="gradient-card border-border/50 hover:shadow-xl transition-smooth overflow-hidden relative group">
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-smooth" />
          <CardHeader className="relative z-10">
            <div className="flex items-center justify-between">
              <div className="h-14 w-14 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center shadow-lg shadow-purple-500/20">
                <Video className="h-7 w-7 text-white" />
              </div>
              <Badge variant="outline" className={meetConnected ? "bg-success/10 text-success border-success/20 font-medium" : "bg-warning/10 text-warning border-warning/20 font-medium"}>
                {meetConnected ? <Check className="h-3 w-3 mr-1" /> : <AlertCircle className="h-3 w-3 mr-1" />}
                {meetConnected ? "Connected" : "Not Connected"}
              </Badge>
            </div>
            <CardTitle className="mt-4 text-lg">Google Meet</CardTitle>
            <CardDescription>{meetConnected ? "Recording to: Google Drive" : "Connect to start recording"}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {meetConnected ? (
              <>
                <div className="text-sm text-muted-foreground">
                  Last meeting: <span className="font-medium text-foreground">3 hours ago</span>
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="meet-transcribe" className="text-sm">Auto-transcribe</Label>
                    <Switch id="meet-transcribe" defaultChecked />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <Label htmlFor="meet-extract" className="text-sm">Auto-extract action items</Label>
                    <Switch id="meet-extract" defaultChecked />
                  </div>
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                Connect Google Meet to automatically record and transcribe meetings.
              </p>
            )}
          </CardContent>
          <CardFooter className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => handleConfigure('meet')}>
              Configure
            </Button>
            {meetConnected ? (
              <Button variant="ghost" className="flex-1" onClick={() => handleDisconnect('meet')}>
                Disconnect
              </Button>
            ) : (
              <Button variant="secondary" className="flex-1" onClick={() => setMeetConnected(true)}>
                Connect
              </Button>
            )}
          </CardFooter>
        </Card>
      </div>

      {/* Integration Info */}
      <Card className="border-primary/30 gradient-card overflow-hidden relative">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-primary/5" />
        <CardHeader className="relative z-10">
          <CardTitle className="text-xl font-bold">How integrations work</CardTitle>
        </CardHeader>
        <CardContent className="relative z-10">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary shadow-lg shadow-primary/30 text-primary-foreground text-base font-bold">
                  1
                </div>
                <h3 className="font-semibold text-base">Connect</h3>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Authenticate your accounts securely using OAuth 2.0 protocol
              </p>
            </div>
            
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary shadow-lg shadow-primary/30 text-primary-foreground text-base font-bold">
                  2
                </div>
                <h3 className="font-semibold text-base">Auto-Process</h3>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                AI analyzes your communications and extracts key information automatically
              </p>
            </div>
            
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary shadow-lg shadow-primary/30 text-primary-foreground text-base font-bold">
                  3
                </div>
                <h3 className="font-semibold text-base">Update CRM</h3>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Contacts, deals, and tasks are automatically created and kept up-to-date
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Configuration Dialog */}
      <ChannelConfigDialog
        open={configDialogOpen}
        onOpenChange={setConfigDialogOpen}
        channel={selectedChannel}
      />
    </div>
  );
};

export default SettingsChannels;
