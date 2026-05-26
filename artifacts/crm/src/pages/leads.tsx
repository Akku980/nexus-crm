import { useState } from "react";
import { useListLeads } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Plus, Flame, ThermometerSun, Snowflake } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export default function Leads() {
  const [search, setSearch] = useState("");
  const { data, isLoading } = useListLeads({ search, limit: 50 });

  const getScoreIcon = (label?: string) => {
    switch(label) {
      case 'hot': return <Flame className="h-4 w-4 text-orange-500" />;
      case 'warm': return <ThermometerSun className="h-4 w-4 text-yellow-500" />;
      case 'cold': return <Snowflake className="h-4 w-4 text-blue-500" />;
      default: return null;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Leads</h1>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search leads..." 
              className="pl-8" 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            New Lead
          </Button>
        </div>
      </div>

      <Card>
        <div className="divide-y">
          {isLoading ? (
            [1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="p-4 flex items-center justify-between">
                <div className="space-y-2 flex-1"><Skeleton className="h-5 w-1/4" /><Skeleton className="h-4 w-1/3" /></div>
              </div>
            ))
          ) : data?.data && data.data.length > 0 ? (
            data.data.map((lead) => (
              <div key={lead.id} className="p-4 hover:bg-muted/50 transition-colors flex items-center justify-between cursor-pointer">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-lg">{lead.name}</span>
                    <Badge variant="outline" className="capitalize">{lead.stage}</Badge>
                    {lead.priority && <Badge variant="secondary" className="capitalize">{lead.priority}</Badge>}
                  </div>
                  <div className="text-sm text-muted-foreground mt-1">
                    {lead.company && `${lead.company} • `}{lead.email}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <div className="flex items-center gap-1 font-medium">
                    {getScoreIcon(lead.scoreLabel)}
                    {lead.score}
                  </div>
                  {lead.value && <div className="text-sm font-semibold">${lead.value.toLocaleString()}</div>}
                </div>
              </div>
            ))
          ) : (
            <div className="p-8 text-center text-muted-foreground">
              No leads found.
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
