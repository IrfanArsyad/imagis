import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { useQuery, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/auth-context';
import { api } from '@/lib/api';
import type { Folder } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import {
  ImageIcon,
  Upload,
  Trash2,
  Copy,
  Check,
  LogOut,
  Key,
  Eye,
  EyeOff,
  Loader2,
  FolderIcon,
  FolderPlus,
  ChevronRight,
  Home,
  X,
  Grid3X3,
  List,
  Sun,
  Moon,
  CheckSquare,
  Square,
  XCircle,
  Share2,
  ArrowUpDown,
  Shield,
  Search,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTheme } from '@/contexts/theme-context';
import { ImageLightbox } from '@/components/image-lightbox';

const IMAGE_BASE = import.meta.env.DEV ? '/api' : '';

function formatBytes(bytes: number) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function DashboardPage() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const queryClient = useQueryClient();
  const [isDragging, setIsDragging] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [folderPath, setFolderPath] = useState<Folder[]>([]);
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>(() => {
    return (localStorage.getItem('imagis-view-mode') as 'grid' | 'list') || 'grid';
  });
  const [selectedImages, setSelectedImages] = useState<Set<string>>(new Set());
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [sortBy, setSortBy] = useState<string>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [uploadProgress, setUploadProgress] = useState<Map<string, number>>(new Map());
  const [draggedImageId, setDraggedImageId] = useState<string | null>(null);
  const [dropTargetFolderId, setDropTargetFolderId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const toggleViewMode = (mode: 'grid' | 'list') => {
    setViewMode(mode);
    localStorage.setItem('imagis-view-mode', mode);
  };

  const toggleImageSelection = (imageId: string) => {
    setSelectedImages((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(imageId)) {
        newSet.delete(imageId);
      } else {
        newSet.add(imageId);
      }
      return newSet;
    });
  };

  const selectAllImages = () => {
    setSelectedImages(new Set(images.map((img) => img.id)));
  };

  const clearSelection = () => {
    setSelectedImages(new Set());
    setIsSelectionMode(false);
  };

  const { data: foldersData } = useQuery({
    queryKey: ['folders', currentFolderId],
    queryFn: () => api.folders.list(currentFolderId || undefined),
  });

  const {
    data: imagesData,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ['images', currentFolderId, sortBy, sortOrder, debouncedSearch],
    queryFn: ({ pageParam }) =>
      api.images.list(1, 20, currentFolderId, sortBy, sortOrder, debouncedSearch || undefined, undefined, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.meta.nextCursor ?? undefined,
  });

  // Intersection Observer for infinite scroll
  const loadMoreRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { threshold: 0.1 }
    );

    if (loadMoreRef.current) {
      observer.observe(loadMoreRef.current);
    }

    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const { data: stats } = useQuery({
    queryKey: ['stats'],
    queryFn: () => api.users.stats(),
  });

  const uploadFile = async (file: File) => {
    const fileId = `${file.name}-${Date.now()}`;
    setUploadProgress((prev) => new Map(prev).set(fileId, 0));

    try {
      const result = await api.images.upload(
        file,
        { folderId: currentFolderId || undefined },
        (progress) => {
          setUploadProgress((prev) => new Map(prev).set(fileId, progress));
        }
      );
      setUploadProgress((prev) => {
        const newMap = new Map(prev);
        newMap.delete(fileId);
        return newMap;
      });
      queryClient.invalidateQueries({ queryKey: ['images'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      queryClient.invalidateQueries({ queryKey: ['folders'] });
      return result;
    } catch (error) {
      setUploadProgress((prev) => {
        const newMap = new Map(prev);
        newMap.delete(fileId);
        return newMap;
      });
      throw error;
    }
  };

  const uploadMutation = useMutation({
    mutationFn: uploadFile,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.images.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['images'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      queryClient.invalidateQueries({ queryKey: ['folders'] });
      toast.success('Image deleted');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to delete image');
    },
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: string[]) => api.images.bulkDelete(ids),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['images'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      queryClient.invalidateQueries({ queryKey: ['folders'] });
      clearSelection();
      toast.success(`${variables.length} image(s) deleted`);
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to delete images');
    },
  });

  const bulkVisibilityMutation = useMutation({
    mutationFn: async ({ ids, isPublic }: { ids: string[]; isPublic: boolean }) => {
      await Promise.all(ids.map((id) => api.images.updateVisibility(id, isPublic)));
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['images'] });
      clearSelection();
      toast.success(`${variables.ids.length} image(s) set to ${variables.isPublic ? 'public' : 'private'}`);
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to update visibility');
    },
  });

  const moveMutation = useMutation({
    mutationFn: ({ imageId, folderId }: { imageId: string; folderId: string | null }) =>
      api.images.move(imageId, folderId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['images'] });
      queryClient.invalidateQueries({ queryKey: ['folders'] });
    },
  });

  const shareMutation = useMutation({
    mutationFn: (imageId: string) => api.shares.create(imageId),
    onSuccess: (data) => {
      const shareUrl = `${window.location.origin}${IMAGE_BASE}${data.url}`;
      navigator.clipboard.writeText(shareUrl);
      setCopiedId(`share-${data.id}`);
      setTimeout(() => setCopiedId(null), 2000);
      toast.success('Share link copied to clipboard');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to create share link');
    },
  });

  const visibilityMutation = useMutation({
    mutationFn: ({ id, isPublic }: { id: string; isPublic: boolean }) =>
      api.images.updateVisibility(id, isPublic),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['images'] });
      toast.success(variables.isPublic ? 'Image set to public' : 'Image set to private');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to update visibility');
    },
  });

  const createFolderMutation = useMutation({
    mutationFn: (name: string) =>
      api.folders.create(name, currentFolderId || undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['folders'] });
      setShowNewFolder(false);
      setNewFolderName('');
    },
  });

  const deleteFolderMutation = useMutation({
    mutationFn: (id: string) => api.folders.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['folders'] });
    },
  });

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const files = Array.from(e.dataTransfer.files);
      files.forEach((file) => {
        if (file.type.startsWith('image/')) {
          uploadMutation.mutate(file);
        }
      });
    },
    [uploadMutation]
  );

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      uploadMutation.mutate(file);
    });
    e.target.value = '';
  };

  // Paste upload handler
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            // Create a new file with a proper name
            const ext = file.type.split('/')[1] || 'png';
            const newFile = new File([file], `pasted-image-${Date.now()}.${ext}`, {
              type: file.type,
            });
            uploadMutation.mutate(newFile);
          }
        }
      }
    };

    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [uploadMutation]);

  const copyUrl = (filename: string) => {
    const url = `${window.location.origin}${IMAGE_BASE}/i/${filename}`;
    navigator.clipboard.writeText(url);
    setCopiedId(filename);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const navigateToFolder = (folder: Folder) => {
    setCurrentFolderId(folder.id);
    setFolderPath([...folderPath, folder]);
  };

  const navigateToRoot = () => {
    setCurrentFolderId(null);
    setFolderPath([]);
  };

  const navigateToBreadcrumb = (index: number) => {
    if (index === -1) {
      navigateToRoot();
    } else {
      const folder = folderPath[index];
      setCurrentFolderId(folder.id);
      setFolderPath(folderPath.slice(0, index + 1));
    }
  };

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (newFolderName.trim()) {
      createFolderMutation.mutate(newFolderName.trim());
    }
  };

  const folders = foldersData || [];
  const images = useMemo(
    () => imagesData?.pages.flatMap((page) => page.data) || [],
    [imagesData]
  );
  const totalImages = imagesData?.pages[0]?.meta.total || 0;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="Imagis" className="w-8 h-8" />
            <span className="font-semibold text-lg">Imagis</span>
          </div>
          <div className="flex items-center gap-4">
            {user?.isAdmin && (
              <Link to="/admin">
                <Button variant="ghost" size="sm">
                  <Shield className="w-4 h-4 mr-2" />
                  Admin
                </Button>
              </Link>
            )}
            <Link to="/keys">
              <Button variant="ghost" size="sm">
                <Key className="w-4 h-4 mr-2" />
                API Keys
              </Button>
            </Link>
            <Button variant="ghost" size="icon" onClick={toggleTheme}>
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </Button>
            <span className="text-sm text-muted-foreground">{user?.email}</span>
            <Button variant="ghost" size="icon" onClick={logout}>
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <p className="text-2xl font-bold">{stats?.imageCount || 0}</p>
              <p className="text-sm text-muted-foreground">Images</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-2xl font-bold">
                {formatBytes(stats?.totalSize || 0)}
              </p>
              <p className="text-sm text-muted-foreground">Used Storage</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium">Storage Quota</p>
                <p className="text-sm text-muted-foreground">
                  {formatBytes(stats?.totalSize || 0)} / {formatBytes(stats?.storageLimit || 0)}
                </p>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    ((stats?.totalSize || 0) / (stats?.storageLimit || 1)) > 0.9
                      ? 'bg-destructive'
                      : ((stats?.totalSize || 0) / (stats?.storageLimit || 1)) > 0.7
                      ? 'bg-yellow-500'
                      : 'bg-primary'
                  }`}
                  style={{
                    width: `${Math.min(100, ((stats?.totalSize || 0) / (stats?.storageLimit || 1)) * 100)}%`,
                  }}
                />
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {Math.round(((stats?.totalSize || 0) / (stats?.storageLimit || 1)) * 100)}% used
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Breadcrumb */}
        <div className="flex items-center gap-2 mb-4 flex-wrap">
          <Button
            variant="ghost"
            size="sm"
            onClick={navigateToRoot}
            className={`${!currentFolderId ? 'bg-muted' : ''} ${
              dropTargetFolderId === 'root' ? 'ring-2 ring-primary' : ''
            }`}
            onDragOver={(e) => {
              e.preventDefault();
              setDropTargetFolderId('root');
            }}
            onDragLeave={() => setDropTargetFolderId(null)}
            onDrop={(e) => {
              e.preventDefault();
              setDropTargetFolderId(null);
              if (draggedImageId) {
                moveMutation.mutate({ imageId: draggedImageId, folderId: null });
                setDraggedImageId(null);
              }
            }}
          >
            <Home className="w-4 h-4 mr-1" />
            Root
          </Button>
          {folderPath.map((folder, index) => (
            <div key={folder.id} className="flex items-center">
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigateToBreadcrumb(index)}
                className={index === folderPath.length - 1 ? 'bg-muted' : ''}
              >
                {folder.name}
              </Button>
            </div>
          ))}
          <div className="ml-auto flex gap-2">
            {showNewFolder ? (
              <form onSubmit={handleCreateFolder} className="flex gap-2">
                <Input
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="Folder name"
                  className="w-40"
                  autoFocus
                />
                <Button type="submit" size="sm" disabled={createFolderMutation.isPending}>
                  Create
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setShowNewFolder(false);
                    setNewFolderName('');
                  }}
                >
                  <X className="w-4 h-4" />
                </Button>
              </form>
            ) : (
              <Button variant="outline" size="sm" onClick={() => setShowNewFolder(true)}>
                <FolderPlus className="w-4 h-4 mr-2" />
                New Folder
              </Button>
            )}
          </div>
        </div>

        {/* Upload Progress */}
        {uploadProgress.size > 0 && (
          <div className="mb-4 space-y-2">
            {Array.from(uploadProgress.entries()).map(([fileId, progress]) => (
              <div key={fileId} className="bg-muted rounded-lg p-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium truncate max-w-[200px]">
                    {fileId.split('-')[0]}
                  </span>
                  <span className="text-sm text-muted-foreground">{progress}%</span>
                </div>
                <div className="h-2 bg-background rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Upload Area */}
        <div
          className={`border-2 border-dashed rounded-xl p-6 mb-6 text-center transition-colors ${
            isDragging
              ? 'border-primary bg-primary/5'
              : 'border-border hover:border-primary/50'
          }`}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
        >
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileSelect}
            className="hidden"
            id="file-upload"
          />
          <label htmlFor="file-upload" className="cursor-pointer">
            <Upload className="w-10 h-10 mx-auto mb-3 text-muted-foreground" />
            <p className="font-medium mb-1">
              {uploadMutation.isPending
                ? 'Uploading...'
                : 'Drop images here, click to upload, or paste (Ctrl+V)'}
            </p>
            <p className="text-sm text-muted-foreground">
              {currentFolderId
                ? `Uploading to: ${folderPath[folderPath.length - 1]?.name || 'current folder'}`
                : 'Uploading to root'}
            </p>
          </label>
        </div>

        {/* Folders Grid */}
        {folders.length > 0 && (
          <div className="mb-6">
            <h3 className="text-sm font-medium text-muted-foreground mb-3">Folders</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {folders.map((folder) => (
                <Card
                  key={folder.id}
                  className={`group cursor-pointer transition-colors ${
                    dropTargetFolderId === folder.id
                      ? 'border-primary bg-primary/10'
                      : 'hover:border-primary/50'
                  }`}
                  onClick={() => navigateToFolder(folder)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setDropTargetFolderId(folder.id);
                  }}
                  onDragLeave={() => setDropTargetFolderId(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setDropTargetFolderId(null);
                    if (draggedImageId) {
                      moveMutation.mutate({ imageId: draggedImageId, folderId: folder.id });
                      setDraggedImageId(null);
                    }
                  }}
                >
                  <CardContent className="p-4 flex items-center gap-3">
                    <FolderIcon className="w-8 h-8 text-primary" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{folder.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {folder._count.images} images
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="opacity-0 group-hover:opacity-100"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteFolderMutation.mutate(folder.id);
                      }}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Bulk Action Bar */}
        {selectedImages.size > 0 && (
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-card border rounded-lg shadow-lg p-3 flex items-center gap-3">
            <span className="text-sm font-medium">
              {selectedImages.size} selected
            </span>
            <div className="h-4 w-px bg-border" />
            <Button
              variant="ghost"
              size="sm"
              onClick={selectAllImages}
            >
              Select All
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                bulkVisibilityMutation.mutate({
                  ids: Array.from(selectedImages),
                  isPublic: true,
                })
              }
              disabled={bulkVisibilityMutation.isPending}
            >
              <Eye className="w-4 h-4 mr-1" />
              Public
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                bulkVisibilityMutation.mutate({
                  ids: Array.from(selectedImages),
                  isPublic: false,
                })
              }
              disabled={bulkVisibilityMutation.isPending}
            >
              <EyeOff className="w-4 h-4 mr-1" />
              Private
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                if (confirm(`Delete ${selectedImages.size} images?`)) {
                  bulkDeleteMutation.mutate(Array.from(selectedImages));
                }
              }}
              disabled={bulkDeleteMutation.isPending}
            >
              <Trash2 className="w-4 h-4 mr-1" />
              Delete
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={clearSelection}
            >
              <XCircle className="w-4 h-4" />
            </Button>
          </div>
        )}

        {/* Images Section */}
        <div>
          <div className="flex items-center justify-between mb-3 gap-4">
            <h3 className="text-sm font-medium text-muted-foreground">
              Images {totalImages > 0 && `(${images.length}/${totalImages})`}
            </h3>
            <div className="flex items-center gap-2 flex-1 justify-end">
              {/* Search input */}
              <div className="relative max-w-xs flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Search images..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-9"
                />
                {searchQuery && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
                    onClick={() => setSearchQuery('')}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                )}
              </div>
              {/* Sort dropdown */}
              <div className="flex items-center gap-1 border rounded-lg p-1">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="h-7 px-2 text-sm bg-transparent border-none outline-none cursor-pointer"
                >
                  <option value="date">Date</option>
                  <option value="name">Name</option>
                  <option value="size">Size</option>
                </select>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                >
                  <ArrowUpDown className={`w-4 h-4 ${sortOrder === 'asc' ? 'rotate-180' : ''}`} />
                </Button>
              </div>
              {images.length > 0 && (
                <Button
                  variant={isSelectionMode ? 'secondary' : 'outline'}
                  size="sm"
                  onClick={() => {
                    setIsSelectionMode(!isSelectionMode);
                    if (isSelectionMode) clearSelection();
                  }}
                >
                  <CheckSquare className="w-4 h-4 mr-1" />
                  Select
                </Button>
              )}
              <div className="flex gap-1 border rounded-lg p-1">
                <Button
                  variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => toggleViewMode('grid')}
                >
                  <Grid3X3 className="w-4 h-4" />
                </Button>
                <Button
                  variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => toggleViewMode('list')}
                >
                  <List className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
          ) : images.length === 0 ? (
            <div className="text-center py-12 border-2 border-dashed rounded-xl">
              <ImageIcon className="w-12 h-12 mx-auto mb-3 text-muted-foreground/50" />
              <p className="text-muted-foreground">No images in this folder</p>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {images.map((image, index) => (
                <Card
                  key={image.id}
                  className={`group overflow-hidden cursor-pointer transition-all ${
                    selectedImages.has(image.id) ? 'ring-2 ring-primary' : ''
                  } ${draggedImageId === image.id ? 'opacity-50' : ''}`}
                  onClick={() => {
                    if (isSelectionMode) {
                      toggleImageSelection(image.id);
                    } else {
                      setLightboxIndex(index);
                    }
                  }}
                  draggable={!isSelectionMode}
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = 'move';
                    setDraggedImageId(image.id);
                  }}
                  onDragEnd={() => setDraggedImageId(null)}
                >
                  <div className="relative aspect-square">
                    <img
                      src={`${IMAGE_BASE}/i/${image.filename}?thumb=true`}
                      alt={image.originalName}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                    {/* Selection checkbox */}
                    {isSelectionMode && (
                      <div
                        className="absolute top-2 left-2 z-10"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleImageSelection(image.id);
                        }}
                      >
                        {selectedImages.has(image.id) ? (
                          <CheckSquare className="w-6 h-6 text-primary bg-background rounded" />
                        ) : (
                          <Square className="w-6 h-6 text-muted-foreground bg-background/80 rounded" />
                        )}
                      </div>
                    )}
                    {!isSelectionMode && (
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <Button
                          size="icon"
                          variant="secondary"
                          onClick={(e) => {
                            e.stopPropagation();
                            copyUrl(image.filename);
                          }}
                        >
                          {copiedId === image.filename ? (
                            <Check className="w-4 h-4" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </Button>
                        <Button
                          size="icon"
                          variant="secondary"
                          onClick={(e) => {
                            e.stopPropagation();
                            shareMutation.mutate(image.id);
                          }}
                          disabled={shareMutation.isPending}
                        >
                          <Share2 className="w-4 h-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="secondary"
                          onClick={(e) => {
                            e.stopPropagation();
                            visibilityMutation.mutate({
                              id: image.id,
                              isPublic: !image.isPublic,
                            });
                          }}
                          disabled={visibilityMutation.isPending}
                        >
                          {image.isPublic ? (
                            <Eye className="w-4 h-4" />
                          ) : (
                            <EyeOff className="w-4 h-4" />
                          )}
                        </Button>
                        <Button
                          size="icon"
                          variant="destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteMutation.mutate(image.id);
                          }}
                          disabled={deleteMutation.isPending}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                  <CardContent className="p-3">
                    <p className="text-sm font-medium truncate">
                      {image.originalName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatBytes(image.size)}
                      {image.width && image.height && (
                        <> &middot; {image.width}x{image.height}</>
                      )}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {images.map((image, index) => (
                <Card
                  key={image.id}
                  className={`group cursor-pointer transition-all ${
                    selectedImages.has(image.id) ? 'ring-2 ring-primary' : ''
                  } ${draggedImageId === image.id ? 'opacity-50' : ''}`}
                  onClick={() => {
                    if (isSelectionMode) {
                      toggleImageSelection(image.id);
                    } else {
                      setLightboxIndex(index);
                    }
                  }}
                  draggable={!isSelectionMode}
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = 'move';
                    setDraggedImageId(image.id);
                  }}
                  onDragEnd={() => setDraggedImageId(null)}
                >
                  <CardContent className="p-3 flex items-center gap-4">
                    {isSelectionMode && (
                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleImageSelection(image.id);
                        }}
                      >
                        {selectedImages.has(image.id) ? (
                          <CheckSquare className="w-5 h-5 text-primary" />
                        ) : (
                          <Square className="w-5 h-5 text-muted-foreground" />
                        )}
                      </div>
                    )}
                    <img
                      src={`${IMAGE_BASE}/i/${image.filename}?thumb=true`}
                      alt={image.originalName}
                      className="w-16 h-16 object-cover rounded-md flex-shrink-0"
                      loading="lazy"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{image.originalName}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatBytes(image.size)}
                        {image.width && image.height && (
                          <> &middot; {image.width}x{image.height}</>
                        )}
                        <> &middot; {new Date(image.createdAt).toLocaleDateString()}</>
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      {image.isPublic ? (
                        <Eye className="w-4 h-4 text-muted-foreground" />
                      ) : (
                        <EyeOff className="w-4 h-4 text-muted-foreground" />
                      )}
                    </div>
                    {!isSelectionMode && (
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8"
                          onClick={(e) => {
                            e.stopPropagation();
                            copyUrl(image.filename);
                          }}
                        >
                          {copiedId === image.filename ? (
                            <Check className="w-4 h-4" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8"
                          onClick={(e) => {
                            e.stopPropagation();
                            shareMutation.mutate(image.id);
                          }}
                          disabled={shareMutation.isPending}
                        >
                          <Share2 className="w-4 h-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8"
                          onClick={(e) => {
                            e.stopPropagation();
                            visibilityMutation.mutate({
                              id: image.id,
                              isPublic: !image.isPublic,
                            });
                          }}
                          disabled={visibilityMutation.isPending}
                        >
                          {image.isPublic ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteMutation.mutate(image.id);
                          }}
                          disabled={deleteMutation.isPending}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Load more sentinel & indicator */}
          {images.length > 0 && (
            <div ref={loadMoreRef} className="py-8 flex justify-center">
              {isFetchingNextPage ? (
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              ) : hasNextPage ? (
                <span className="text-sm text-muted-foreground">Scroll for more...</span>
              ) : (
                <span className="text-sm text-muted-foreground">No more images</span>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Image Lightbox */}
      <ImageLightbox
        images={images}
        currentIndex={lightboxIndex ?? 0}
        isOpen={lightboxIndex !== null}
        onClose={() => setLightboxIndex(null)}
        onNavigate={setLightboxIndex}
        copiedId={copiedId}
        onCopy={copyUrl}
      />
    </div>
  );
}
