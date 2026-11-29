
import { useQuery, useMutation } from "@tanstack/react-query";
import { RetryRequest } from "@shared/schema";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/header";
import { useAuth } from "@/hooks/use-auth";
import { Redirect } from "wouter";

export default function RetryRequestsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const {
    data: requests = [],
    isLoading,
    isError,
    refetch,
  } = useQuery<RetryRequest[]>({
    queryKey: ["/api/retry-requests"],
  });

  const approveMutation = useMutation({
    mutationFn: (requestId: number) =>
      apiRequest("POST", `/api/retry-requests/${requestId}/approve`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/retry-requests"] });
      toast({ title: "הבקשה אושרה בהצלחה" });
    },
    onError: (error: Error) => {
      toast({
        title: "שגיאה באישור הבקשה",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  if (!user?.isAdmin) {
    return <Redirect to="/" />;
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main id="main-content" tabIndex={-1} className="container py-8">
      <h1 className="text-2xl font-bold mb-4">בקשות ניסיון חוזר</h1>
      {isError ? (
        <div role="alert" className="rounded-md border border-destructive/40 p-6 text-center">
          <p className="mb-4">לא הצלחנו לטעון את הבקשות. בדוק את החיבור ונסה שוב.</p>
          <Button onClick={() => void refetch()}>נסה שוב</Button>
        </div>
      ) : isLoading ? (
        <p role="status" aria-live="polite">טוען בקשות...</p>
      ) : requests.length === 0 ? (
        <p role="status" className="text-muted-foreground">אין בקשות ניסיון חוזר ממתינות.</p>
      ) : (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>משתמש</TableHead>
            <TableHead>שאלה</TableHead>
            <TableHead>תאריך</TableHead>
            <TableHead>פעולות</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {requests.map((request) => (
            <TableRow key={request.id}>
              <TableCell>{request.userId}</TableCell>
              <TableCell>{request.questionId}</TableCell>
              <TableCell>{new Date(request.createdAt).toLocaleString()}</TableCell>
              <TableCell>
                <Button
                  variant="outline"
                  onClick={() => approveMutation.mutate(request.id)}
                  disabled={request.status !== 'pending' || approveMutation.isPending}
                  aria-label={`אישור בקשת ניסיון חוזר לשאלה ${request.questionId}`}
                  data-testid={`button-approve-${request.id}`}
                >
                  {request.status === 'approved' ? 'אושר' : approveMutation.isPending ? 'מאשר...' : 'אשר'}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      )}
      </main>
    </div>
  );
}
