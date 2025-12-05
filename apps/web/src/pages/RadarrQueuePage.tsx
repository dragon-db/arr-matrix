import { useRadarrQueue, useRadarrQueueRemove } from '@/api/hooks';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/useToast';
import { formatBytes, calculateProgress, formatTimeLeft } from '@/lib/utils';
import { Trash2, RefreshCw, AlertCircle, Film } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/hooks';

interface QueueRecord {
  id: number;
  title: string;
  size: number;
  sizeleft: number;
  status: string;
  trackedDownloadStatus?: string;
  trackedDownloadState?: string;
  timeleft?: string;
  protocol: string;
  indexer?: string;
  downloadClient?: string;
  movie?: {
    title: string;
    year: number;
  };
}

export function RadarrQueuePage() {
  const { data, isLoading, isFetching } = useRadarrQueue();
  const removeMutation = useRadarrQueueRemove();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const records: QueueRecord[] = (data?.data?.records as QueueRecord[]) ?? [];

  const handleRemove = async (id: number, title: string) => {
    try {
      await removeMutation.mutateAsync(id);
      toast({
        title: 'Removed from queue',
        description: `${title} has been removed`,
      });
    } catch {
      toast({
        variant: 'destructive',
        title: 'Failed to remove',
        description: 'Could not remove item from queue',
      });
    }
  };

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.radarrQueue });
  };

  const getStatusBadge = (record: QueueRecord) => {
    const status = record.trackedDownloadStatus || record.status;
    const state = record.trackedDownloadState;

    if (status === 'warning' || state === 'importPending') {
      return <Badge variant="warning">Warning</Badge>;
    }
    if (status === 'error' || state === 'importFailed') {
      return <Badge variant="destructive">Error</Badge>;
    }
    if (state === 'downloading') {
      return <Badge variant="default">Downloading</Badge>;
    }
    if (state === 'importPending') {
      return <Badge variant="secondary">Import Pending</Badge>;
    }
    return <Badge variant="outline">{status}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Radarr Queue</h1>
          <p className="text-muted-foreground">
            Manage your movie download queue
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={isFetching}
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${isFetching ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[35%]">Movie</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Progress</TableHead>
              <TableHead>Size</TableHead>
              <TableHead>ETA</TableHead>
              <TableHead>Indexer</TableHead>
              <TableHead className="w-[80px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-full" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-16" /></TableCell>
                </TableRow>
              ))
            ) : records.length > 0 ? (
              records.map((record) => {
                const progress = calculateProgress(record.size, record.sizeleft);
                return (
                  <TableRow key={record.id}>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <span className="font-medium line-clamp-1">
                          {record.movie?.title || record.title}
                        </span>
                        {record.movie?.year && (
                          <span className="text-xs text-muted-foreground">
                            {record.movie.year}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{getStatusBadge(record)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="w-24 h-2 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary transition-all"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                        <span className="text-xs text-muted-foreground w-10">
                          {progress}%
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm whitespace-nowrap">
                        {formatBytes(record.size)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm whitespace-nowrap">
                        {formatTimeLeft(record.timeleft)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm truncate max-w-[100px] block">
                        {record.indexer || '-'}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleRemove(record.id, record.title)}
                        disabled={removeMutation.isPending}
                        title="Remove from queue"
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="h-32 text-center">
                  <Film className="h-12 w-12 mx-auto text-muted-foreground/50 mb-2" />
                  <p className="text-muted-foreground">Queue is empty</p>
                  <p className="text-sm text-muted-foreground">
                    No movies are currently downloading
                  </p>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {data?.data && (
        <div className="text-sm text-muted-foreground">
          {data.data.totalRecords} items in queue
        </div>
      )}
    </div>
  );
}

