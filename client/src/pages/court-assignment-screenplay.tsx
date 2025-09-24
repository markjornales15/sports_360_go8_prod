import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, ExternalLink } from "lucide-react";

export default function CourtAssignmentScreenplay() {
  const handleOpenScreenplay = () => {
    // This will open the screenplay in a separate window
    // For now, we'll just show a placeholder
    window.open("/court-assignment-screenplay-view", "_blank", "width=1200,height=800");
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="border-b pb-6">
        <h1 className="text-3xl font-bold text-foreground">Court Assignment Screenplay</h1>
        <p className="text-muted-foreground mt-2">
          Generate and view detailed court assignment reports for your sessions
        </p>
      </div>

      {/* Main Content */}
      <div className="grid gap-6">
        {/* Quick Access Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Screenplay Generator
            </CardTitle>
            <CardDescription>
              Create a comprehensive court assignment screenplay showing all players assigned to each court
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <h3 className="font-medium">Generate Current Sessions</h3>
                <p className="text-sm text-muted-foreground">
                  View all active court assignments and player distributions
                </p>
              </div>
              <Button 
                onClick={handleOpenScreenplay}
                className="flex items-center gap-2"
                data-testid="button-open-screenplay"
              >
                <ExternalLink className="h-4 w-4" />
                Open Screenplay
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Info Card */}
        <Card>
          <CardHeader>
            <CardTitle>About Court Assignment Screenplay</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm text-muted-foreground">
              <p>
                The Court Assignment Screenplay provides a detailed view of how players are distributed 
                across different courts for your Open Play sessions.
              </p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>View all registered players and admin-added players</li>
                <li>See court assignments and player distributions</li>
                <li>Export or print for facility management</li>
                <li>Real-time updates as assignments change</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}