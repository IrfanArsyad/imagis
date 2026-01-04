import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/auth-context';
import { useTheme } from '@/contexts/theme-context';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import {
  Users,
  ImageIcon,
  HardDrive,
  ArrowLeft,
  Shield,
  ShieldOff,
  Trash2,
  Save,
  Sun,
  Moon,
  UserPlus,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';

function formatBytes(bytes: number) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function bytesToMB(bytes: number) {
  return Math.round(bytes / 1024 / 1024);
}

function mbToBytes(mb: number) {
  return mb * 1024 * 1024;
}

export function AdminPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const queryClient = useQueryClient();
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [newStorageLimit, setNewStorageLimit] = useState<number>(0);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserIsAdmin, setNewUserIsAdmin] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const { data: stats } = useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: () => api.admin.getStats(),
  });

  const { data: diskStats } = useQuery({
    queryKey: ['admin', 'disk'],
    queryFn: () => api.admin.getDiskStats(),
  });

  const { data: users, isLoading } = useQuery({
    queryKey: ['admin', 'users'],
    queryFn: () => api.admin.getUsers(),
  });

  const updateStorageMutation = useMutation({
    mutationFn: ({ id, storageLimit }: { id: string; storageLimit: number }) =>
      api.admin.updateStorageLimit(id, storageLimit),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      setEditingUserId(null);
    },
  });

  const toggleAdminMutation = useMutation({
    mutationFn: ({ id, isAdmin }: { id: string; isAdmin: boolean }) =>
      api.admin.setAdminStatus(id, isAdmin),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: (id: string) => api.admin.deleteUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
    },
  });

  const createUserMutation = useMutation({
    mutationFn: (data: {
      email: string;
      password: string;
      name?: string;
      isAdmin?: boolean;
    }) => api.admin.createUser(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
      setShowCreateForm(false);
      setNewUserEmail('');
      setNewUserPassword('');
      setNewUserName('');
      setNewUserIsAdmin(false);
      setCreateError(null);
    },
    onError: (error: Error) => {
      setCreateError(error.message);
    },
  });

  const startEditing = (userId: string, currentLimit: number) => {
    setEditingUserId(userId);
    setNewStorageLimit(bytesToMB(currentLimit));
  };

  const saveStorageLimit = (userId: string) => {
    updateStorageMutation.mutate({
      id: userId,
      storageLimit: mbToBytes(newStorageLimit),
    });
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    createUserMutation.mutate({
      email: newUserEmail,
      password: newUserPassword,
      name: newUserName || undefined,
      isAdmin: newUserIsAdmin,
    });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="w-4 h-4" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <div className="p-2 bg-primary rounded-lg">
                <Shield className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="font-semibold text-lg">Admin Panel</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={toggleTheme}>
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
            <span className="text-sm text-muted-foreground">{user?.email}</span>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* System Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 bg-blue-500/10 rounded-lg">
                <Users className="w-6 h-6 text-blue-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats?.userCount || 0}</p>
                <p className="text-sm text-muted-foreground">Total Users</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 bg-green-500/10 rounded-lg">
                <ImageIcon className="w-6 h-6 text-green-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats?.imageCount || 0}</p>
                <p className="text-sm text-muted-foreground">Total Images</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 bg-purple-500/10 rounded-lg">
                <HardDrive className="w-6 h-6 text-purple-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{formatBytes(stats?.totalStorage || 0)}</p>
                <p className="text-sm text-muted-foreground">Images Storage</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-4 mb-3">
                <div className="p-3 bg-orange-500/10 rounded-lg">
                  <HardDrive className="w-6 h-6 text-orange-500" />
                </div>
                <div>
                  <p className="text-sm font-medium">Server Disk</p>
                  <p className="text-xs text-muted-foreground">
                    {formatBytes(diskStats?.used || 0)} / {formatBytes(diskStats?.total || 0)}
                  </p>
                </div>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    (diskStats?.usedPercent || 0) > 90
                      ? 'bg-red-500'
                      : (diskStats?.usedPercent || 0) > 70
                      ? 'bg-yellow-500'
                      : 'bg-orange-500'
                  }`}
                  style={{ width: `${diskStats?.usedPercent || 0}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {diskStats?.usedPercent || 0}% used &middot; {formatBytes(diskStats?.available || 0)} available
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Users Table */}
        <Card>
          <CardContent className="p-0">
            <div className="p-4 border-b flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">User Management</h2>
                <p className="text-sm text-muted-foreground">Manage user storage limits and permissions</p>
              </div>
              <Button onClick={() => setShowCreateForm(!showCreateForm)}>
                {showCreateForm ? (
                  <>
                    <X className="w-4 h-4 mr-2" />
                    Cancel
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4 mr-2" />
                    Add User
                  </>
                )}
              </Button>
            </div>

            {/* Create User Form */}
            {showCreateForm && (
              <div className="p-4 border-b bg-muted/30">
                <form onSubmit={handleCreateUser} className="space-y-4">
                  {createError && (
                    <div className="p-3 text-sm text-destructive bg-destructive/10 rounded-md">
                      {createError}
                    </div>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Email *</label>
                      <Input
                        type="email"
                        placeholder="user@example.com"
                        value={newUserEmail}
                        onChange={(e) => setNewUserEmail(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Password *</label>
                      <Input
                        type="password"
                        placeholder="Min 6 characters"
                        value={newUserPassword}
                        onChange={(e) => setNewUserPassword(e.target.value)}
                        required
                        minLength={6}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Name</label>
                      <Input
                        type="text"
                        placeholder="Optional"
                        value={newUserName}
                        onChange={(e) => setNewUserName(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Role</label>
                      <div className="flex items-center gap-2 h-10">
                        <input
                          type="checkbox"
                          id="isAdmin"
                          checked={newUserIsAdmin}
                          onChange={(e) => setNewUserIsAdmin(e.target.checked)}
                          className="w-4 h-4"
                        />
                        <label htmlFor="isAdmin" className="text-sm">
                          Make Admin
                        </label>
                      </div>
                    </div>
                  </div>
                  <Button type="submit" disabled={createUserMutation.isPending}>
                    {createUserMutation.isPending ? 'Creating...' : 'Create User'}
                  </Button>
                </form>
              </div>
            )}
            {isLoading ? (
              <div className="p-8 text-center text-muted-foreground">Loading...</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b bg-muted/50">
                      <th className="text-left p-4 font-medium">User</th>
                      <th className="text-left p-4 font-medium">Images</th>
                      <th className="text-left p-4 font-medium">Storage Used</th>
                      <th className="text-left p-4 font-medium">Storage Limit</th>
                      <th className="text-left p-4 font-medium">Usage</th>
                      <th className="text-left p-4 font-medium">Role</th>
                      <th className="text-left p-4 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users?.map((u) => (
                      <tr key={u.id} className="border-b hover:bg-muted/30">
                        <td className="p-4">
                          <div>
                            <p className="font-medium">{u.name || 'No name'}</p>
                            <p className="text-sm text-muted-foreground">{u.email}</p>
                          </div>
                        </td>
                        <td className="p-4">{u._count.images}</td>
                        <td className="p-4">{formatBytes(u.storageUsed)}</td>
                        <td className="p-4">
                          {editingUserId === u.id ? (
                            <div className="flex items-center gap-2">
                              <Input
                                type="number"
                                value={newStorageLimit}
                                onChange={(e) => setNewStorageLimit(Number(e.target.value))}
                                className="w-24"
                              />
                              <span className="text-sm text-muted-foreground">MB</span>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => saveStorageLimit(u.id)}
                                disabled={updateStorageMutation.isPending}
                              >
                                <Save className="w-4 h-4" />
                              </Button>
                            </div>
                          ) : (
                            <button
                              onClick={() => startEditing(u.id, u.storageLimit)}
                              className="hover:underline"
                            >
                              {formatBytes(u.storageLimit)}
                            </button>
                          )}
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <div className="w-24 h-2 bg-muted rounded-full overflow-hidden">
                              <div
                                className={`h-full ${
                                  u.storageUsed / u.storageLimit > 0.9
                                    ? 'bg-red-500'
                                    : u.storageUsed / u.storageLimit > 0.7
                                    ? 'bg-yellow-500'
                                    : 'bg-green-500'
                                }`}
                                style={{ width: `${Math.min(100, (u.storageUsed / u.storageLimit) * 100)}%` }}
                              />
                            </div>
                            <span className="text-sm text-muted-foreground">
                              {Math.round((u.storageUsed / u.storageLimit) * 100)}%
                            </span>
                          </div>
                        </td>
                        <td className="p-4">
                          {u.isAdmin ? (
                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium">
                              <Shield className="w-3 h-3" />
                              Admin
                            </span>
                          ) : (
                            <span className="text-sm text-muted-foreground">User</span>
                          )}
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() =>
                                toggleAdminMutation.mutate({ id: u.id, isAdmin: !u.isAdmin })
                              }
                              disabled={toggleAdminMutation.isPending || u.id === user?.id}
                              title={u.isAdmin ? 'Remove admin' : 'Make admin'}
                            >
                              {u.isAdmin ? (
                                <ShieldOff className="w-4 h-4" />
                              ) : (
                                <Shield className="w-4 h-4" />
                              )}
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="text-destructive hover:text-destructive"
                              onClick={() => {
                                if (confirm(`Delete user ${u.email}? This will delete all their images.`)) {
                                  deleteUserMutation.mutate(u.id);
                                }
                              }}
                              disabled={deleteUserMutation.isPending || u.id === user?.id}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
