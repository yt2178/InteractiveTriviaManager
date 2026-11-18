
import { useQuery, useMutation } from "@tanstack/react-query";
import { RetryRequest } from "@shared/schema";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function RetryRequestsPage() {
  const { toast } = useToast();
  
  const { data: requests = [] } = useQuery<RetryRequest[]>({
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

  return (
    <main id="main-content" tabIndex={-1} className="container">
      <h1 className="text-2xl font-bold mb-4">בקשות חוזרות</h1>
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
                  data-testid={`button-approve-${request.id}`}
                >
                  {request.status === 'approved' ? 'אושר' : approveMutation.isPending ? 'מאשר...' : 'אשר'}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </main>
  );
}
