import { useState } from "react";
import { useListTasks, useUpdateTask } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Calendar, Clock, CheckCircle2, Circle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export default function Tasks() {
  const { data: tasks, isLoading, refetch } = useListTasks();
  const updateTask = useUpdateTask();

  const toggleTask = (id: number, currentStatus: string) => {
    const newStatus = currentStatus === 'done' ? 'pending' : 'done';
    updateTask.mutate({ id, data: { status: newStatus as any } }, { onSuccess: () => refetch() });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Tasks</h1>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Add Task
        </Button>
      </div>

      <Card>
        <div className="divide-y">
          {isLoading ? (
            [1, 2, 3, 4].map(i => <div key={i} className="p-4"><Skeleton className="h-6 w-1/2" /></div>)
          ) : tasks?.length ? (
            tasks.map(task => (
              <div key={task.id} className={cn("p-4 flex items-start gap-4 transition-colors hover:bg-muted/50", task.status === 'done' && "opacity-60")}>
                <button 
                  onClick={() => toggleTask(task.id, task.status)}
                  className="mt-0.5 text-muted-foreground hover:text-primary transition-colors"
                >
                  {task.status === 'done' ? (
                    <CheckCircle2 className="h-5 w-5 text-primary" />
                  ) : (
                    <Circle className="h-5 w-5" />
                  )}
                </button>
                <div className="flex-1 space-y-1">
                  <div className={cn("font-medium", task.status === 'done' && "line-through")}>
                    {task.title}
                  </div>
                  {task.description && (
                    <div className="text-sm text-muted-foreground line-clamp-1">{task.description}</div>
                  )}
                  <div className="flex items-center gap-4 mt-2">
                    {task.dueAt && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Calendar className="h-3.5 w-3.5" />
                        {new Date(task.dueAt).toLocaleDateString()}
                      </div>
                    )}
                    {task.priority && (
                      <Badge variant="outline" className="text-[10px] capitalize">
                        {task.priority} Priority
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="p-8 text-center text-muted-foreground">No tasks found.</div>
          )}
        </div>
      </Card>
    </div>
  );
}
