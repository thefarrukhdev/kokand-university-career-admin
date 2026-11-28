import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="glass-card max-w-md w-full rounded-2xl p-8 text-center space-y-5 border border-border/80">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <FileQuestion className="h-7 w-7" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-4xl font-bold tracking-tight text-foreground">404</h1>
          <p className="text-base font-medium text-foreground">Sahifa topilmadi</p>
          <p className="text-sm text-muted-foreground">
            Siz qidirayotgan sahifa mavjud emas yoki ko'chirilgan bo'lishi mumkin.
          </p>
        </div>
        <Button asChild className="gap-2">
          <Link to="/">
            <ArrowLeft className="h-4 w-4" />
            <span>Bosh sahifaga qaytish</span>
          </Link>
        </Button>
      </div>
    </div>
  );
};

export default NotFound;
