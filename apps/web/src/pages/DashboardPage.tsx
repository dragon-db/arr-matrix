import { useHealth, useRadarrQueue, useSonarrQueue, useConfig } from '@/api/hooks';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import {
  Activity,
  Film,
  Tv,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  Settings,
  Search,
} from 'lucide-react';

export function DashboardPage() {
  const { data: health, isLoading: healthLoading } = useHealth();
  const { data: config, isLoading: configLoading } = useConfig();
  const { data: radarrQueue, isLoading: radarrLoading } = useRadarrQueue();
  const { data: sonarrQueue, isLoading: sonarrLoading } = useSonarrQueue();

  const radarrQueueCount = radarrQueue?.data?.totalRecords ?? 0;
  const sonarrQueueCount = sonarrQueue?.data?.totalRecords ?? 0;

  // Check if any search service is configured
  const searchServicesConfigured = config?.data?.services?.some(
    (s) => (s.name === 'Prowlarr' || s.name === 'Jackett') && s.isConfigured
  );

  // Check how many services are configured
  const configuredCount = config?.data?.services?.filter((s) => s.isConfigured).length ?? 0;
  const totalServices = config?.data?.services?.length ?? 4;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Overview of your ARR services status
        </p>
      </div>

      {/* Configuration Warning */}
      {!configLoading && configuredCount === 0 && (
        <Card className="border-yellow-500/50 bg-yellow-500/5">
          <CardContent className="flex items-center gap-4 py-4">
            <AlertTriangle className="h-8 w-8 text-yellow-500" />
            <div className="flex-1">
              <h3 className="font-semibold">No Services Configured</h3>
              <p className="text-sm text-muted-foreground">
                Configure at least one ARR service to get started. Set the environment variables and restart the server.
              </p>
            </div>
            <Button asChild variant="outline">
              <Link to="/settings">
                <Settings className="h-4 w-4 mr-2" />
                View Settings
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Quick Actions */}
      {searchServicesConfigured && (
        <Card>
          <CardContent className="flex items-center gap-4 py-4">
            <Search className="h-8 w-8 text-primary" />
            <div className="flex-1">
              <h3 className="font-semibold">Search for Releases</h3>
              <p className="text-sm text-muted-foreground">
                Search across your configured indexers (Prowlarr/Jackett)
              </p>
            </div>
            <Button asChild>
              <Link to="/search">
                <Search className="h-4 w-4 mr-2" />
                Go to Search
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* Configuration Status */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Services</CardTitle>
            <Settings className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {configLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <div className="text-2xl font-bold">
                {configuredCount}/{totalServices}
              </div>
            )}
            <p className="text-xs text-muted-foreground">configured</p>
          </CardContent>
        </Card>

        {/* Radarr Queue */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Radarr Queue</CardTitle>
            <Film className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {radarrLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <div className="text-2xl font-bold">{radarrQueueCount}</div>
            )}
            <p className="text-xs text-muted-foreground">items in queue</p>
          </CardContent>
        </Card>

        {/* Sonarr Queue */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Sonarr Queue</CardTitle>
            <Tv className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {sonarrLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <div className="text-2xl font-bold">{sonarrQueueCount}</div>
            )}
            <p className="text-xs text-muted-foreground">items in queue</p>
          </CardContent>
        </Card>

        {/* System Status */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">System Status</CardTitle>
            {health?.status === 'healthy' ? (
              <CheckCircle2 className="h-4 w-4 text-green-500" />
            ) : health?.status === 'degraded' ? (
              <AlertTriangle className="h-4 w-4 text-yellow-500" />
            ) : (
              <AlertCircle className="h-4 w-4 text-red-500" />
            )}
          </CardHeader>
          <CardContent>
            {healthLoading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <Badge
                variant={
                  health?.status === 'healthy'
                    ? 'success'
                    : health?.status === 'degraded'
                    ? 'warning'
                    : 'destructive'
                }
                className="text-sm"
              >
                {health?.status ?? 'Unknown'}
              </Badge>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              {health?.services?.filter((s) => s.healthy).length ?? 0} of{' '}
              {configuredCount} online
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Services Health */}
      <Card>
        <CardHeader>
          <CardTitle>Services Health</CardTitle>
          <CardDescription>Status of connected ARR services</CardDescription>
        </CardHeader>
        <CardContent>
          {healthLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : health?.services && health.services.length > 0 ? (
            <div className="space-y-3">
              {health.services.map((service) => {
                const isNotConfigured = service.error?.includes('Not configured');
                return (
                  <div
                    key={service.name}
                    className="flex items-center justify-between rounded-lg border p-3"
                  >
                    <div className="flex items-center gap-3">
                      {service.healthy ? (
                        <CheckCircle2 className="h-5 w-5 text-green-500" />
                      ) : isNotConfigured ? (
                        <AlertTriangle className="h-5 w-5 text-yellow-500" />
                      ) : (
                        <AlertCircle className="h-5 w-5 text-red-500" />
                      )}
                      <div>
                        <p className="font-medium">{service.name}</p>
                        <p className="text-xs text-muted-foreground truncate max-w-[200px]">
                          {service.url}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge
                        variant={
                          service.healthy
                            ? 'success'
                            : isNotConfigured
                            ? 'warning'
                            : 'destructive'
                        }
                      >
                        {service.healthy
                          ? 'Online'
                          : isNotConfigured
                          ? 'Not Set'
                          : 'Offline'}
                      </Badge>
                      {service.version && (
                        <p className="text-xs text-muted-foreground mt-1">
                          v{service.version}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <AlertCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Unable to check services</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
