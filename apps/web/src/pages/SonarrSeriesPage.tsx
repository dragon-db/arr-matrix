import { useState } from 'react';
import { useSonarrSeries, useSonarrInteractiveSearch, useSonarrDownload } from '@/api/hooks';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/useToast';
import { formatBytes, formatAge } from '@/lib/utils';
import { Search, Tv, Download, Loader2 } from 'lucide-react';

interface Series {
  id: number;
  title: string;
  year: number;
  monitored: boolean;
  status: string;
  network?: string;
  statistics?: {
    seasonCount: number;
    episodeCount: number;
    episodeFileCount: number;
    sizeOnDisk: number;
    percentOfEpisodes: number;
  };
}

interface Release {
  guid: string;
  title: string;
  indexerId: number;
  indexer: string;
  size: number;
  ageHours: number;
  seeders?: number;
  leechers?: number;
  quality: {
    quality: {
      name: string;
    };
  };
  fullSeason: boolean;
  seasonNumber: number;
  episodeNumbers: number[];
  approved: boolean;
  rejected: boolean;
  rejections?: string[];
}

export function SonarrSeriesPage() {
  const [filter, setFilter] = useState('');
  const [selectedSeries, setSelectedSeries] = useState<Series | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  const { data: seriesData, isLoading } = useSonarrSeries();
  const { data: searchData, isLoading: searchLoading } = useSonarrInteractiveSearch(
    selectedSeries?.id ?? 0,
    undefined,
    undefined,
    searchOpen && !!selectedSeries
  );
  const downloadMutation = useSonarrDownload();
  const { toast } = useToast();

  const series: Series[] = (seriesData?.data as Series[]) ?? [];
  const releases: Release[] = (searchData?.data as Release[]) ?? [];

  const filteredSeries = series.filter((s) =>
    s.title.toLowerCase().includes(filter.toLowerCase())
  );

  const handleSearch = (s: Series) => {
    setSelectedSeries(s);
    setSearchOpen(true);
  };

  const handleDownload = async (release: Release) => {
    if (!selectedSeries) return;

    try {
      await downloadMutation.mutateAsync({
        seriesId: selectedSeries.id,
        guid: release.guid,
        indexerId: release.indexerId,
        seasonNumber: release.fullSeason ? release.seasonNumber : undefined,
      });
      toast({
        title: 'Download started',
        description: `${release.title} has been sent to the download client`,
      });
      setSearchOpen(false);
    } catch {
      toast({
        variant: 'destructive',
        title: 'Download failed',
        description: 'Failed to send release to download client',
      });
    }
  };

  const getStatusBadge = (s: Series) => {
    switch (s.status) {
      case 'continuing':
        return <Badge variant="success">Continuing</Badge>;
      case 'ended':
        return <Badge variant="secondary">Ended</Badge>;
      case 'upcoming':
        return <Badge variant="default">Upcoming</Badge>;
      default:
        return <Badge variant="outline">{s.status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Series</h1>
        <p className="text-muted-foreground">
          Browse your Sonarr library and search for releases
        </p>
      </div>

      {/* Filter */}
      <div className="flex gap-4">
        <Input
          placeholder="Filter series..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="max-w-sm"
        />
      </div>

      {/* Series Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[35%]">Title</TableHead>
              <TableHead>Network</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Episodes</TableHead>
              <TableHead>Size</TableHead>
              <TableHead className="w-[100px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 10 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-full" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-16" /></TableCell>
                </TableRow>
              ))
            ) : filteredSeries.length > 0 ? (
              filteredSeries.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{s.title}</span>
                      <span className="text-muted-foreground">({s.year})</span>
                      {!s.monitored && (
                        <Badge variant="outline" className="text-xs">
                          Unmonitored
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm">{s.network || '-'}</span>
                  </TableCell>
                  <TableCell>{getStatusBadge(s)}</TableCell>
                  <TableCell>
                    {s.statistics ? (
                      <div className="flex flex-col">
                        <span className="text-sm">
                          {s.statistics.episodeFileCount}/{s.statistics.episodeCount}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {Math.round(s.statistics.percentOfEpisodes)}%
                        </span>
                      </div>
                    ) : (
                      '-'
                    )}
                  </TableCell>
                  <TableCell>
                    {s.statistics ? formatBytes(s.statistics.sizeOnDisk) : '-'}
                  </TableCell>
                  <TableCell>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleSearch(s)}
                      title="Interactive Search"
                    >
                      <Search className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center">
                  <Tv className="h-12 w-12 mx-auto text-muted-foreground/50 mb-2" />
                  <p className="text-muted-foreground">No series found</p>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Interactive Search Dialog */}
      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>
              Interactive Search: {selectedSeries?.title} ({selectedSeries?.year})
            </DialogTitle>
            <DialogDescription>
              Select a release to download
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[40%]">Release</TableHead>
                  <TableHead>Quality</TableHead>
                  <TableHead>Size</TableHead>
                  <TableHead>Age</TableHead>
                  <TableHead>S/L</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {searchLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-full" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-16" /></TableCell>
                    </TableRow>
                  ))
                ) : releases.length > 0 ? (
                  releases.map((release) => (
                    <TableRow key={release.guid}>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <span className="font-medium line-clamp-2 text-sm">
                            {release.title}
                          </span>
                          <div className="flex gap-2">
                            <span className="text-xs text-muted-foreground">
                              {release.indexer}
                            </span>
                            {release.fullSeason && (
                              <Badge variant="outline" className="text-xs">
                                Full Season
                              </Badge>
                            )}
                          </div>
                          {release.rejected && release.rejections && (
                            <span className="text-xs text-destructive">
                              {release.rejections[0]}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={release.approved ? 'default' : 'outline'}>
                          {release.quality?.quality?.name || 'Unknown'}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {formatBytes(release.size)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {formatAge(release.ageHours)}
                      </TableCell>
                      <TableCell>
                        {release.seeders !== undefined ? (
                          <span className="text-sm">
                            <span className="text-green-500">{release.seeders}</span>
                            {' / '}
                            <span className="text-red-400">{release.leechers ?? 0}</span>
                          </span>
                        ) : (
                          '-'
                        )}
                      </TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDownload(release)}
                          disabled={downloadMutation.isPending || release.rejected}
                          title="Download"
                        >
                          {downloadMutation.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Download className="h-4 w-4" />
                          )}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      <p className="text-muted-foreground">No releases found</p>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>

      <div className="text-sm text-muted-foreground">
        {filteredSeries.length} of {series.length} series
      </div>
    </div>
  );
}

