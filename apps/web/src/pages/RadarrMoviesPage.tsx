import { useState } from 'react';
import { useRadarrMovies, useRadarrInteractiveSearch, useRadarrDownload } from '@/api/hooks';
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
import { Search, Film, Download, Loader2, CheckCircle2, XCircle } from 'lucide-react';

interface Movie {
  id: number;
  title: string;
  year: number;
  monitored: boolean;
  hasFile: boolean;
  sizeOnDisk: number;
  status: string;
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
  approved: boolean;
  rejected: boolean;
  rejections?: string[];
}

export function RadarrMoviesPage() {
  const [filter, setFilter] = useState('');
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  const { data: moviesData, isLoading } = useRadarrMovies();
  const { data: searchData, isLoading: searchLoading, refetch: refetchSearch } = 
    useRadarrInteractiveSearch(selectedMovie?.id ?? 0, searchOpen && !!selectedMovie);
  const downloadMutation = useRadarrDownload();
  const { toast } = useToast();

  const movies: Movie[] = (moviesData?.data as Movie[]) ?? [];
  const releases: Release[] = (searchData?.data as Release[]) ?? [];

  const filteredMovies = movies.filter((movie) =>
    movie.title.toLowerCase().includes(filter.toLowerCase())
  );

  const handleSearch = (movie: Movie) => {
    setSelectedMovie(movie);
    setSearchOpen(true);
  };

  const handleDownload = async (release: Release) => {
    if (!selectedMovie) return;

    try {
      await downloadMutation.mutateAsync({
        movieId: selectedMovie.id,
        guid: release.guid,
        indexerId: release.indexerId,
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Movies</h1>
        <p className="text-muted-foreground">
          Browse your Radarr library and search for releases
        </p>
      </div>

      {/* Filter */}
      <div className="flex gap-4">
        <Input
          placeholder="Filter movies..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="max-w-sm"
        />
      </div>

      {/* Movies Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[40%]">Title</TableHead>
              <TableHead>Year</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Size</TableHead>
              <TableHead className="w-[100px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 10 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-full" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-16" /></TableCell>
                </TableRow>
              ))
            ) : filteredMovies.length > 0 ? (
              filteredMovies.map((movie) => (
                <TableRow key={movie.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{movie.title}</span>
                      {!movie.monitored && (
                        <Badge variant="outline" className="text-xs">
                          Unmonitored
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{movie.year}</TableCell>
                  <TableCell>
                    {movie.hasFile ? (
                      <Badge variant="success">
                        <CheckCircle2 className="h-3 w-3 mr-1" />
                        Downloaded
                      </Badge>
                    ) : (
                      <Badge variant="secondary">
                        <XCircle className="h-3 w-3 mr-1" />
                        Missing
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {movie.hasFile ? formatBytes(movie.sizeOnDisk) : '-'}
                  </TableCell>
                  <TableCell>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleSearch(movie)}
                      title="Interactive Search"
                    >
                      <Search className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center">
                  <Film className="h-12 w-12 mx-auto text-muted-foreground/50 mb-2" />
                  <p className="text-muted-foreground">No movies found</p>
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
              Interactive Search: {selectedMovie?.title} ({selectedMovie?.year})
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
                          <span className="text-xs text-muted-foreground">
                            {release.indexer}
                          </span>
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
        {filteredMovies.length} of {movies.length} movies
      </div>
    </div>
  );
}

