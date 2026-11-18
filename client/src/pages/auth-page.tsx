import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import { getQueryFn } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertUserSchema, loginSchema } from "@shared/schema";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLocation } from "wouter";
import { useEffect } from "react";
import Header from "@/components/header";

type SetupStatus = {
  requiresAdminBootstrap: boolean;
  bootstrapConfigured: boolean;
};

export default function AuthPage() {
  const { user, loginMutation, registerMutation } = useAuth();
  const [, setLocation] = useLocation();
  const {
    data: setupStatus,
    isLoading: isSetupStatusLoading,
    isError: isSetupStatusError,
  } = useQuery<SetupStatus>({
    queryKey: ["/api/setup-status"],
    queryFn: getQueryFn({ on401: "throw" }),
    staleTime: 0,
  });

  useEffect(() => {
    if (user) {
      setLocation(user.isAdmin ? "/admin" : "/");
    }
  }, [user, setLocation]);

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-gray-900 dark:to-gray-800">
      <Header />
      <main id="main-content" tabIndex={-1} className="flex-1 flex">
      <div className="flex-1 flex items-center justify-center p-4">
        <Card className="w-full max-w-[400px] shadow-xl">
          <CardHeader className="space-y-2 text-center">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-indigo-600 bg-clip-text text-transparent">
              ברוכים הבאים לחידון טריוויה
            </h1>
            <CardDescription className="text-base">
              התחברו או צרו חשבון חדש כדי להמשיך
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-8">
                <TabsTrigger value="login" className="text-lg" data-testid="tab-login">התחברות</TabsTrigger>
                <TabsTrigger value="register" className="text-lg" data-testid="tab-register">הרשמה</TabsTrigger>
              </TabsList>

              <TabsContent value="login" className="mt-0">
                <AuthForm
                  key="login"
                  onSubmit={(data) => loginMutation.mutate(data)}
                  isLoading={loginMutation.isPending}
                  type="login"
                  setupStatus={setupStatus}
                  setupStatusLoading={isSetupStatusLoading}
                  setupStatusError={isSetupStatusError}
                />
              </TabsContent>

              <TabsContent value="register" className="mt-0">
                <AuthForm
                  key="register"
                  onSubmit={(data) => registerMutation.mutate(data)}
                  isLoading={registerMutation.isPending}
                  type="register"
                  setupStatus={setupStatus}
                  setupStatusLoading={isSetupStatusLoading}
                  setupStatusError={isSetupStatusError}
                />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

        <div className="flex-1 bg-gradient-to-br from-primary to-indigo-600 hidden lg:flex items-center justify-center text-white p-8">
          <div className="max-w-md space-y-6">
            <h2 className="text-5xl font-bold mb-4 leading-tight">
              חידון טריוויה מאתגר
            </h2>
            <p className="text-xl opacity-90">
              בחנו את הידע שלכם בנושאים מגוונים, התחרו עם חברים ולמדו דברים חדשים
            </p>
            <div className="grid grid-cols-2 gap-4 pt-8">
              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
                <h3 className="font-semibold mb-2">שאלות מגוונות</h3>
                <p className="text-sm opacity-75">מאגר שאלות עשיר במגוון נושאים</p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
                <h3 className="font-semibold mb-2">משוב מיידי</h3>
                <p className="text-sm opacity-75">קבלו תשובות ולמדו מהטעויות</p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function AuthForm({ 
  onSubmit, 
  isLoading, 
  type,
  setupStatus,
  setupStatusLoading,
  setupStatusError,
}: { 
  onSubmit: (data: any) => void; 
  isLoading: boolean;
  type: "login" | "register";
  setupStatus?: SetupStatus;
  setupStatusLoading: boolean;
  setupStatusError: boolean;
}) {
  const needsAdminBootstrap = type === "register" && setupStatus?.requiresAdminBootstrap === true;
  const registrationBlocked = type === "register" && (
    setupStatusLoading
    || setupStatusError
    || (needsAdminBootstrap && !setupStatus?.bootstrapConfigured)
  );
  const form = useForm<any>({
    resolver: zodResolver(type === "login" ? loginSchema : insertUserSchema),
    defaultValues: {
      username: "",
      password: "",
      confirmPassword: "",
      adminBootstrapToken: "",
    },
  });

  useEffect(() => {
    form.reset();
  }, [type, form]);

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="username"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-base">שם משתמש</FormLabel>
              <FormControl>
                <Input type="text" autoComplete="username" {...field} className="h-11" disabled={isLoading} data-testid="input-username" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-base">סיסמה</FormLabel>
              <FormControl>
                <Input type="password" autoComplete={type === "register" ? "new-password" : "current-password"} {...field} className="h-11" disabled={isLoading} data-testid="input-password" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {type === "register" && (
          <FormField
            control={form.control}
            name="confirmPassword"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-base">אימות סיסמה</FormLabel>
                <FormControl>
                  <Input type="password" autoComplete="new-password" {...field} className="h-11" disabled={isLoading} data-testid="input-confirm-password" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        {needsAdminBootstrap && setupStatus?.bootstrapConfigured && (
          <FormField
            control={form.control}
            name="adminBootstrapToken"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-base">קוד הקמת מנהל ראשי</FormLabel>
                <FormControl>
                  <Input
                    type="password"
                    autoComplete="off"
                    {...field}
                    className="h-11"
                    disabled={isLoading}
                    data-testid="input-admin-bootstrap-token"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        {type === "register" && (
          <p className="text-sm text-muted-foreground mt-4 text-center" role="status">
            {setupStatusLoading
              ? "בודק את הגדרות ההרשמה..."
              : setupStatusError
                ? "לא ניתן לבדוק כרגע את מצב ההרשמה. נסו שוב מאוחר יותר."
                : needsAdminBootstrap
                  ? setupStatus?.bootstrapConfigured
                    ? "החשבון הראשון יוגדר כמנהל ראשי רק לאחר הזנת קוד ההקמה המאובטח."
                    : "ההרשמה הראשונית חסומה עד להגדרת קוד מנהל ראשי מאובטח."
                  : "חשבונות חדשים נפתחים בהרשאות משתמש רגיל."}
          </p>
        )}

        <Button type="submit" className="w-full h-11 text-base font-medium" disabled={isLoading || registrationBlocked} data-testid={`button-${type}`}>
          {isLoading ? (
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              טוען...
            </span>
          ) : type === "login" ? "התחבר" : "הרשם"}
        </Button>

      </form>
    </Form>
  );
}