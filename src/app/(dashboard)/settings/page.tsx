'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Settings, Cpu, Save } from 'lucide-react';
import { GROK_MODELS, type GrokModel } from '@/lib/grok/types';
import { getSettings, saveSettings } from '@/lib/settings';

const MODEL_DESCRIPTIONS: Record<GrokModel, { label: string; description: string }> = {
  'grok-3': {
    label: 'Grok 3',
    description: 'Higher quality outputs, better reasoning. Slower and more expensive.',
  },
  'grok-3-mini': {
    label: 'Grok 3 Mini',
    description: 'Faster responses, lower cost. Good for most tasks.',
  },
};

export default function SettingsPage() {
  const [selectedModel, setSelectedModel] = useState<GrokModel>('grok-3-mini');
  const [hasChanges, setHasChanges] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load settings from localStorage on mount
  useEffect(() => {
    const settings = getSettings();
    setSelectedModel(settings.selectedModel);
    setIsLoaded(true);
  }, []);

  function handleModelChange(value: string) {
    setSelectedModel(value as GrokModel);
    setHasChanges(true);
  }

  function handleSave() {
    saveSettings({ selectedModel });
    setHasChanges(false);
    toast.success(`Settings saved — using ${MODEL_DESCRIPTIONS[selectedModel].label}`);
  }

  if (!isLoaded) {
    return (
      <div>
        <h1 className="text-3xl font-bold mb-6">Settings</h1>
        <Card>
          <CardContent className="pt-6">
            <div className="animate-pulse space-y-4">
              <div className="h-4 bg-gray-200 rounded w-1/3" />
              <div className="h-10 bg-gray-200 rounded w-1/2" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Settings className="h-8 w-8" />
          <h1 className="text-3xl font-bold">Settings</h1>
        </div>
        <Button onClick={handleSave} disabled={!hasChanges}>
          <Save className="mr-2 h-4 w-4" />
          {hasChanges ? 'Save Changes' : 'Saved'}
        </Button>
      </div>

      {/* Model Selection */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Cpu className="h-5 w-5" />
            AI Model
          </CardTitle>
          <CardDescription>
            Choose which Grok model to use when running the AI qualification chain on your leads.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="model-select">Active Model</Label>
            <Select value={selectedModel} onValueChange={handleModelChange}>
              <SelectTrigger id="model-select" className="w-full max-w-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {GROK_MODELS.map((model) => (
                  <SelectItem key={model} value={model}>
                    {MODEL_DESCRIPTIONS[model].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Model comparison cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            {GROK_MODELS.map((model) => {
              const info = MODEL_DESCRIPTIONS[model];
              const isActive = model === selectedModel;

              return (
                <div
                  key={model}
                  className={`rounded-lg border p-4 cursor-pointer transition-colors ${
                    isActive
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950 dark:border-blue-400'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                  onClick={() => handleModelChange(model)}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold">{info.label}</span>
                    {isActive && (
                      <Badge className="bg-blue-600 text-white text-xs">Active</Badge>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{info.description}</p>
                  <code className="text-xs text-gray-500 mt-2 block font-mono">{model}</code>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
