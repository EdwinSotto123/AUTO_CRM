import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

interface ChannelConfigDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  channel: 'gmail' | 'whatsapp' | 'meet';
}

export function ChannelConfigDialog({ open, onOpenChange, channel }: ChannelConfigDialogProps) {
  const [loading, setLoading] = useState(false);

  const handleSave = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      toast.success(`${channel.charAt(0).toUpperCase() + channel.slice(1)} configuration saved successfully!`);
      onOpenChange(false);
    }, 1000);
  };

  const renderGmailConfig = () => (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Email Account</Label>
        <Input value="diego@startup.com" disabled />
      </div>

      <div className="space-y-2">
        <Label>Process Frequency</Label>
        <Select defaultValue="5min">
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-popover">
            <SelectItem value="5min">Every 5 minutes</SelectItem>
            <SelectItem value="15min">Every 15 minutes</SelectItem>
            <SelectItem value="1hour">Every hour</SelectItem>
            <SelectItem value="manual">Manual only</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label htmlFor="auto-process">Auto-process new emails</Label>
          <Switch id="auto-process" defaultChecked />
        </div>

        <div className="flex items-center justify-between">
          <Label htmlFor="auto-create">Auto-create contacts</Label>
          <Switch id="auto-create" defaultChecked />
        </div>

        <div className="flex items-center justify-between">
          <Label htmlFor="auto-update">Auto-update deals</Label>
          <Switch id="auto-update" />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Filter by labels (comma separated)</Label>
        <Input placeholder="Important, Sales, Client" />
      </div>

      <div className="space-y-2">
        <Label>Only process emails from domain</Label>
        <Input placeholder="@company.com (leave empty for all)" />
      </div>
    </div>
  );

  const renderWhatsAppConfig = () => (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Phone Number</Label>
        <Input placeholder="+1 (555) 123-4567" />
      </div>

      <div className="space-y-2">
        <Label>WhatsApp Business API Key</Label>
        <Input type="password" placeholder="Enter your API key" />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label htmlFor="process-voice">Process voice notes</Label>
          <Switch id="process-voice" defaultChecked />
        </div>

        <div className="flex items-center justify-between">
          <Label htmlFor="process-text">Process text messages</Label>
          <Switch id="process-text" defaultChecked />
        </div>

        <div className="flex items-center justify-between">
          <Label htmlFor="auto-reply">Enable auto-reply</Label>
          <Switch id="auto-reply" />
        </div>
      </div>

      <Button variant="outline" className="w-full">
        Test Connection
      </Button>
    </div>
  );

  const renderMeetConfig = () => (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Storage Location</Label>
        <Select defaultValue="drive">
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-popover">
            <SelectItem value="drive">Google Drive</SelectItem>
            <SelectItem value="local">Local Storage</SelectItem>
            <SelectItem value="cloud">Cloud Storage</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label htmlFor="auto-record">Auto-record meetings</Label>
          <Switch id="auto-record" defaultChecked />
        </div>

        <div className="flex items-center justify-between">
          <Label htmlFor="auto-transcribe">Auto-transcribe recordings</Label>
          <Switch id="auto-transcribe" defaultChecked />
        </div>

        <div className="flex items-center justify-between">
          <Label htmlFor="extract-items">Auto-extract action items</Label>
          <Switch id="extract-items" defaultChecked />
        </div>

        <div className="flex items-center justify-between">
          <Label htmlFor="create-tasks">Auto-create tasks from action items</Label>
          <Switch id="create-tasks" />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Meeting reminder (minutes before)</Label>
        <Input type="number" defaultValue="10" min="0" max="60" />
      </div>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            Configure {channel.charAt(0).toUpperCase() + channel.slice(1)}
          </DialogTitle>
          <DialogDescription>
            Customize how this integration processes and syncs your data.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          {channel === 'gmail' && renderGmailConfig()}
          {channel === 'whatsapp' && renderWhatsAppConfig()}
          {channel === 'meet' && renderMeetConfig()}
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={loading}>
            {loading ? "Saving..." : "Save Configuration"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
