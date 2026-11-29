import { useQuery, useMutation } from "@tanstack/react-query";
import { type SafeUser } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { Redirect } from "wouter";
import { useToast } from "@/hooks/use-toast";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Switch } from "@/components/ui/switch";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import Header from "@/components/header";
import { LegacyDataTransfer } from "@/components/legacy-data-transfer";

export default function UsersPage() {
  const { user, logoutMutation } = useAuth();
  const { toast } = useToast();

  const {
    data: users = [],
    isLoading,
    isError,
    refetch,
  } = useQuery<SafeUser[]>({
    queryKey: ["/api/users"],
  });

  const updateAdminMutation = useMutation({
    mutationFn: async ({ id, isAdmin }: { id: number; isAdmin: boolean }) => {
      await apiRequest("PATCH", `/api/users/${id}/admin`, { isAdmin });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({ title: "הרשאות עודכנו בהצלחה" });
    },
    onError: (error: Error) => {
      toast({
        title: "שגיאה בעדכון הרשאות",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/users/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({ title: "משתמש נמחק בהצלחה" });
    },
    onError: (error: Error) => {
      toast({
        title: "שגיאה במחיקת משתמש",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  if (!user?.isSuperAdmin) {
    return <Redirect to="/" />;
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main id="main-content" tabIndex={-1} className="container py-8">
        <h1 className="mb-6 text-2xl font-bold">ניהול משתמשים</h1>
        {isError ? (
          <div role="alert" className="rounded-md border border-destructive/40 p-6 text-center">
            <p className="mb-4">לא הצלחנו לטעון את רשימת המשתמשים. בדוק את החיבור ונסה שוב.</p>
            <Button onClick={() => void refetch()}>נסה שוב</Button>
          </div>
        ) : (
          <>
        {!isLoading && <LegacyDataTransfer users={users} />}
        {isLoading ? (
          <>
          <p role="status" aria-live="polite" className="sr-only">טוען משתמשים...</p>
          <Table aria-busy="true">
            <TableHeader>
              <TableRow>
                <TableHead>שם משתמש</TableHead>
                <TableHead>מנהל</TableHead>
                <TableHead>מנהל ראשי</TableHead>
                <TableHead>פעולות</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[1, 2, 3, 4, 5].map((i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-10 rounded-full" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-8" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-14" /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          </>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>שם משתמש</TableHead>
                <TableHead>מנהל</TableHead>
                <TableHead>מנהל ראשי</TableHead>
                <TableHead>פעולות</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id} data-testid={`row-user-${u.id}`}>
                  <TableCell data-testid={`text-username-${u.id}`}>{u.username}</TableCell>
                  <TableCell>
                    <Switch
                      checked={u.isAdmin}
                      onCheckedChange={(isAdmin) =>
                        updateAdminMutation.mutate({ id: u.id, isAdmin })
                      }
                      disabled={u.isSuperAdmin || updateAdminMutation.isPending}
                      data-testid={`switch-admin-${u.id}`}
                    />
                  </TableCell>
                  <TableCell>{u.isSuperAdmin ? "כן" : "לא"}</TableCell>
                  <TableCell>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="destructive"
                          size="sm"
                          disabled={u.isSuperAdmin || deleteUserMutation.isPending}
                          data-testid={`button-delete-user-${u.id}`}
                        >
                          מחק
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>האם אתה בטוח?</AlertDialogTitle>
                          <AlertDialogDescription>
                            פעולה זו תמחק את המשתמש לצמיתות ולא ניתן יהיה לשחזר אותו.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>ביטול</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => deleteUserMutation.mutate(u.id)}
                          >
                            מחק
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))}
              {users.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground">
                    אין משתמשים להצגה.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
          </>
        )}
      </main>
    </div>
  );
}
