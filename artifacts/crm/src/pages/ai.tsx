import { useState } from "react";
import { useGetAiInsights, useGenerateEmail } from "@workspace/api-client-react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Sparkles, Lightbulb, AlertTriangle, TrendingUp, Mail, Copy } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Label } from "@/components/ui/label";

export default function AiInsights() {
  const { data: insights, isLoading: insightsLoading } = useGetAiInsights();
  const generateEmail = useGenerateEmail();
  const { toast } = useToast();
  
  const [emailContext, setEmailContext] = useState("");
  const [generatedEmail, setGeneratedEmail] = useState<{subject: string, body: string} | null>(null);

  const getIcon = (type: string) => {
    switch(type) {
      case 'opportunity': return <Lightbulb className="h-5 w-5 text-yellow-500" />;
      case 'warning': return <AlertTriangle className="h-5 w-5 text-destructive" />;
      case 'recommendation': return <Sparkles className="h-5 w-5 text-primary" />;
      case 'trend': return <TrendingUp className="h-5 w-5 text-blue-500" />;
      default: return <Sparkles className="h-5 w-5 text-primary" />;
    }
  };

  const handleGenerate = () => {
    generateEmail.mutate(
      { data: { type: 'first_outreach', context: emailContext } },
      { 
        onSuccess: (data) => setGeneratedEmail(data)
      }
    );
  };

  const handleCopy = () => {
    if (generatedEmail) {
      navigator.clipboard.writeText(`${generatedEmail.subject}\n\n${generatedEmail.body}`);
      toast({ description: "Email copied to clipboard" });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">AI Workspace</h1>
          <p className="text-muted-foreground mt-1">AI-powered insights and tools to close more deals.</p>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                Smart Email Generator
              </CardTitle>
              <CardDescription>Generate personalized outreach emails based on context.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>What is this email about?</Label>
                <Textarea 
                  placeholder="e.g. Follow up on our meeting yesterday about the enterprise plan. Emphasize the ROI."
                  value={emailContext}
                  onChange={(e) => setEmailContext(e.target.value)}
                  className="min-h-[100px]"
                />
              </div>
              <Button onClick={handleGenerate} disabled={generateEmail.isPending || !emailContext}>
                {generateEmail.isPending ? "Generating..." : "Generate Email"}
              </Button>

              {generatedEmail && (
                <div className="mt-6 space-y-4 pt-6 border-t">
                  <div className="bg-muted p-4 rounded-md font-mono text-sm relative group">
                    <Button size="icon" variant="ghost" className="absolute top-2 right-2 h-8 w-8" onClick={handleCopy}>
                      <Copy className="h-4 w-4" />
                    </Button>
                    <div className="font-semibold mb-2 text-foreground">Subject: {generatedEmail.subject}</div>
                    <div className="whitespace-pre-wrap text-muted-foreground">{generatedEmail.body}</div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Actionable Insights</h2>
          {insightsLoading ? (
            [1, 2, 3].map(i => <Skeleton key={i} className="h-32 w-full" />)
          ) : insights?.map(insight => (
            <Card key={insight.id} className="overflow-hidden">
              <div className={`h-1 w-full bg-${insight.impact === 'high' ? 'destructive' : insight.impact === 'medium' ? 'yellow-500' : 'blue-500'}`} />
              <CardHeader className="p-4 pb-2">
                <div className="flex items-center gap-2">
                  {getIcon(insight.type)}
                  <CardTitle className="text-base">{insight.title}</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <p className="text-sm text-muted-foreground">{insight.description}</p>
                {insight.metric && insight.value && (
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span className="font-medium text-foreground">{insight.metric}</span>
                    <Badge variant="secondary">{insight.value}</Badge>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
