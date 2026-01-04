import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Copy,
  Check,
  Key,
  Loader2,
  Download,
} from 'lucide-react';

export function ApiKeysPage() {
  const queryClient = useQueryClient();
  const [newKeyName, setNewKeyName] = useState('');
  const [newKey, setNewKey] = useState<{ key: string; name: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  const { data: apiKeys, isLoading } = useQuery({
    queryKey: ['api-keys'],
    queryFn: () => api.apiKeys.list(),
  });

  const createMutation = useMutation({
    mutationFn: (name: string) => api.apiKeys.create(name),
    onSuccess: (data) => {
      setNewKey({ key: data.key, name: data.name });
      setNewKeyName('');
      queryClient.invalidateQueries({ queryKey: ['api-keys'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.apiKeys.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['api-keys'] });
    },
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (newKeyName.trim()) {
      createMutation.mutate(newKeyName.trim());
    }
  };

  const copyKey = () => {
    if (newKey) {
      navigator.clipboard.writeText(newKey.key);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2000);
    }
  };

  const downloadPostmanCollection = (apiKey: string, keyName: string) => {
    const baseUrl = window.location.origin;
    const collection = {
      info: {
        name: 'Imagis API',
        schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
        description: 'Imagis Image Hosting API Collection',
      },
      variable: [
        {
          key: 'baseUrl',
          value: baseUrl,
          type: 'string',
        },
        {
          key: 'apiKey',
          value: apiKey,
          type: 'string',
        },
      ],
      item: [
        {
          name: 'Images',
          item: [
            {
              name: 'Upload Image',
              request: {
                method: 'POST',
                header: [{ key: 'X-API-Key', value: '{{apiKey}}', type: 'text' }],
                body: {
                  mode: 'formdata',
                  formdata: [
                    { key: 'file', type: 'file', src: '' },
                    { key: 'isPublic', value: 'true', type: 'text' },
                  ],
                },
                url: { raw: '{{baseUrl}}/api/images/upload', host: ['{{baseUrl}}'], path: ['api', 'images', 'upload'] },
              },
            },
            {
              name: 'List Images',
              request: {
                method: 'GET',
                header: [{ key: 'X-API-Key', value: '{{apiKey}}', type: 'text' }],
                url: {
                  raw: '{{baseUrl}}/api/images?page=1&limit=20',
                  host: ['{{baseUrl}}'],
                  path: ['api', 'images'],
                  query: [
                    { key: 'page', value: '1' },
                    { key: 'limit', value: '20' },
                  ],
                },
              },
            },
            {
              name: 'Delete Image',
              request: {
                method: 'DELETE',
                header: [{ key: 'X-API-Key', value: '{{apiKey}}', type: 'text' }],
                url: { raw: '{{baseUrl}}/api/images/:id', host: ['{{baseUrl}}'], path: ['api', 'images', ':id'] },
              },
            },
            {
              name: 'Bulk Delete Images',
              request: {
                method: 'POST',
                header: [
                  { key: 'X-API-Key', value: '{{apiKey}}', type: 'text' },
                  { key: 'Content-Type', value: 'application/json', type: 'text' },
                ],
                body: {
                  mode: 'raw',
                  raw: JSON.stringify({ imageIds: ['image-id-1', 'image-id-2'] }, null, 2),
                },
                url: { raw: '{{baseUrl}}/api/images/bulk-delete', host: ['{{baseUrl}}'], path: ['api', 'images', 'bulk-delete'] },
              },
            },
          ],
        },
        {
          name: 'Folders',
          item: [
            {
              name: 'List Folders',
              request: {
                method: 'GET',
                header: [{ key: 'X-API-Key', value: '{{apiKey}}', type: 'text' }],
                url: { raw: '{{baseUrl}}/api/folders', host: ['{{baseUrl}}'], path: ['api', 'folders'] },
              },
            },
            {
              name: 'Create Folder',
              request: {
                method: 'POST',
                header: [
                  { key: 'X-API-Key', value: '{{apiKey}}', type: 'text' },
                  { key: 'Content-Type', value: 'application/json', type: 'text' },
                ],
                body: { mode: 'raw', raw: JSON.stringify({ name: 'New Folder' }, null, 2) },
                url: { raw: '{{baseUrl}}/api/folders', host: ['{{baseUrl}}'], path: ['api', 'folders'] },
              },
            },
            {
              name: 'Delete Folder',
              request: {
                method: 'DELETE',
                header: [{ key: 'X-API-Key', value: '{{apiKey}}', type: 'text' }],
                url: { raw: '{{baseUrl}}/api/folders/:id', host: ['{{baseUrl}}'], path: ['api', 'folders', ':id'] },
              },
            },
          ],
        },
        {
          name: 'Tags',
          item: [
            {
              name: 'List Tags',
              request: {
                method: 'GET',
                header: [{ key: 'X-API-Key', value: '{{apiKey}}', type: 'text' }],
                url: { raw: '{{baseUrl}}/api/tags', host: ['{{baseUrl}}'], path: ['api', 'tags'] },
              },
            },
            {
              name: 'Create Tag',
              request: {
                method: 'POST',
                header: [
                  { key: 'X-API-Key', value: '{{apiKey}}', type: 'text' },
                  { key: 'Content-Type', value: 'application/json', type: 'text' },
                ],
                body: { mode: 'raw', raw: JSON.stringify({ name: 'New Tag', color: '#3b82f6' }, null, 2) },
                url: { raw: '{{baseUrl}}/api/tags', host: ['{{baseUrl}}'], path: ['api', 'tags'] },
              },
            },
          ],
        },
      ],
    };

    const blob = new Blob([JSON.stringify(collection, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `imagis-api-${keyName.toLowerCase().replace(/\s+/g, '-')}.postman_collection.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex items-center gap-4">
          <Link to="/">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="Imagis" className="w-8 h-8" />
            <span className="font-semibold text-lg">Imagis</span>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-2xl">
        <h1 className="text-2xl font-bold mb-6">API Keys</h1>

        {/* Create new key */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="text-lg">Create New API Key</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="flex gap-2">
              <Input
                placeholder="Key name (e.g., Production, Mobile App)"
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                className="flex-1"
              />
              <Button type="submit" disabled={createMutation.isPending}>
                <Plus className="w-4 h-4 mr-2" />
                Create
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* New key display */}
        {newKey && (
          <Card className="mb-8 border-primary">
            <CardContent className="p-4">
              <p className="text-sm font-medium mb-2 text-primary">
                New API Key Created: {newKey.name}
              </p>
              <p className="text-xs text-muted-foreground mb-3">
                Make sure to copy this key or download Postman collection now. You won&apos;t be able to see it again!
              </p>
              <div className="flex gap-2">
                <code className="flex-1 p-2 bg-muted rounded text-sm font-mono break-all">
                  {newKey.key}
                </code>
                <Button variant="outline" size="icon" onClick={copyKey} title="Copy API Key">
                  {copiedKey ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => downloadPostmanCollection(newKey.key, newKey.name)}
                  title="Download Postman Collection"
                >
                  <Download className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* API Keys list */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Your API Keys</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : !apiKeys || apiKeys.length === 0 ? (
              <div className="text-center py-8">
                <Key className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
                <p className="text-muted-foreground">No API keys yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {apiKeys.map((key) => (
                  <div
                    key={key.id}
                    className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                  >
                    <div>
                      <p className="font-medium">{key.name}</p>
                      <p className="text-sm text-muted-foreground font-mono">
                        {key.key}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Created:{' '}
                        {new Date(key.createdAt).toLocaleDateString()}
                        {key.lastUsed && (
                          <>
                            {' '}
                            &middot; Last used:{' '}
                            {new Date(key.lastUsed).toLocaleDateString()}
                          </>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Download Postman Collection"
                        onClick={async () => {
                          const fullKey = await api.apiKeys.getFullKey(key.id);
                          downloadPostmanCollection(fullKey.key, fullKey.name);
                        }}
                      >
                        <Download className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        onClick={() => deleteMutation.mutate(key.id)}
                        disabled={deleteMutation.isPending}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Usage example */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="text-lg">Usage Example</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">
              Use your API key in the X-API-Key header:
            </p>
            <pre className="p-4 bg-muted rounded-lg text-sm overflow-x-auto">
              <code>{`curl -X POST \\
  -H "X-API-Key: YOUR_API_KEY" \\
  -F "file=@image.png" \\
  ${window.location.origin}/api/images/upload`}</code>
            </pre>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
