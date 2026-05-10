import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function RulesPage() {
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Rules</h1>
        <p className="text-sm text-muted-foreground">
          Visual builder for alarms and triggers — coming next.
        </p>
      </header>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Where the no-code promise lives</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          The rule builder will let users compose conditions like
          <code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-xs">
            inlet_temp &gt; 25°C for 5 min
          </code>
          and bind them to alarm actions (email, webhook, Slack). Stay tuned.
        </CardContent>
      </Card>
    </div>
  );
}
