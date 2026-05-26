import { useState } from "react";
import { useGetPipeline, useUpdateLeadStage } from "@workspace/api-client-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { LeadStageUpdateStage } from "@workspace/api-client-react";

export default function Pipeline() {
  const { data: pipeline, isLoading, refetch } = useGetPipeline();
  const updateStage = useUpdateLeadStage();

  const handleDragStart = (e: React.DragEvent, leadId: number) => {
    e.dataTransfer.setData("leadId", leadId.toString());
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, targetStage: string) => {
    e.preventDefault();
    const leadId = parseInt(e.dataTransfer.getData("leadId"));
    if (leadId) {
      updateStage.mutate(
        { id: leadId, data: { stage: targetStage as LeadStageUpdateStage } },
        {
          onSuccess: () => refetch(),
        }
      );
    }
  };

  if (isLoading) {
    return (
      <div className="flex gap-4 h-[calc(100vh-8rem)] overflow-x-auto pb-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="min-w-[300px] w-[300px] space-y-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Pipeline</h1>
      </div>

      <div className="flex gap-4 h-[calc(100vh-10rem)] overflow-x-auto pb-4">
        {pipeline?.columns.map((column) => (
          <div 
            key={column.stage} 
            className="flex flex-col min-w-[320px] w-[320px] bg-muted/30 rounded-lg p-3"
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, column.stage)}
          >
            <div className="flex items-center justify-between mb-4 px-1">
              <h3 className="font-semibold capitalize text-sm">{column.stage.replace('_', ' ')}</h3>
              <Badge variant="secondary" className="text-xs">{column.count}</Badge>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {column.leads.map((lead) => (
                <Card 
                  key={lead.id} 
                  className="cursor-grab active:cursor-grabbing hover:border-primary/50 transition-colors shadow-sm"
                  draggable
                  onDragStart={(e) => handleDragStart(e, lead.id)}
                >
                  <CardContent className="p-3">
                    <div className="font-medium text-sm mb-1">{lead.name}</div>
                    {lead.company && <div className="text-xs text-muted-foreground mb-2">{lead.company}</div>}
                    <div className="flex items-center justify-between mt-2">
                      <Badge variant="outline" className="text-[10px]">{lead.score} pts</Badge>
                      {lead.value && <span className="text-xs font-semibold">${lead.value.toLocaleString()}</span>}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            
            <div className="mt-3 pt-3 border-t px-1 text-xs text-muted-foreground flex justify-between font-medium">
              <span>Total Value</span>
              <span>${column.totalValue.toLocaleString()}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
