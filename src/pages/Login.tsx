"use client";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Lock, Mail, Loader2, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getApiErrorMessage } from "@/lib/error";

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Noto'g'ri elektron pochta manzili")
    .max(255, "Email 255 belgidan oshmasligi kerak"),
  password: z
    .string()
    .min(6, "Parol kamida 6 ta belgidan iborat bo'lishi kerak")
    .max(128, "Parol 128 belgidan oshmasligi kerak"),
});

type LoginFormData = z.infer<typeof loginSchema>;

export default function Login() {
  const [isLoading, setIsLoading] = useState(false);
  const [isWakingUp, setIsWakingUp] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (!isLoading) {
      setIsWakingUp(false);
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setIsWakingUp(true);
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [isLoading]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true);
    try {
      await login(data.email, data.password);
      toast({
        title: "Xush kelibsiz!",
        description: "Tizimga muvaffaqiyatli kirdingiz",
      });
      navigate("/");
    } catch (error) {
      toast({
        title: "Kirishda xatolik",
        description: getApiErrorMessage(
          error,
          "Elektron pochta yoki parol noto'g'ri. Iltimos, qaytadan tekshiring.",
          {
            unauthorizedMessage:
              "Elektron pochta yoki parol noto'g'ri. Iltimos, qaytadan tekshiring.",
          }
        ),
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-background px-4 py-12 overflow-hidden selection:bg-primary/20">
      {/* Ambient Burgundy Glow Background Accents */}
      <div className="absolute top-1/4 -left-32 h-96 w-96 rounded-full bg-primary/15 blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-32 h-96 w-96 rounded-full bg-primary/10 blur-3xl pointer-events-none" />

      {/* Top Bar Theme Toggle */}
      <div className="absolute top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      {/* Login Card */}
      <div className="w-full max-w-md relative z-10">
        <div className="glass-card rounded-2xl p-6 sm:p-8 shadow-2xl border border-border/80 transition-all duration-300">
          {/* University Branding Header */}
          <div className="text-center space-y-3 mb-6">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20 p-2 shadow-inner">
              <img
                src="/ku-white.png"
                alt="Kokand University"
                className="hidden dark:block h-10 w-10 object-contain"
              />
              <img
                src="/ku-black.png"
                alt="Kokand University"
                className="block dark:hidden h-10 w-10 object-contain"
              />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Kokand University
              </h1>
              <p className="text-xs font-semibold uppercase tracking-wider text-primary mt-0.5">
                Karyera Markazi
              </p>
            </div>
            <p className="text-xs text-muted-foreground">
              Boshqaruv tizimiga kirish
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Email Field */}
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs font-medium text-foreground">
                Elektron pochta
              </Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="email@example.uz"
                  className="pl-10 h-10 bg-background/50 border-border/80 focus-visible:ring-primary focus-visible:border-primary text-sm rounded-lg"
                  {...register("email")}
                />
              </div>
              {errors.email && (
                <p className="text-xs text-destructive mt-1">
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Password Field with Show/Hide Toggle */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-xs font-medium text-foreground">
                  Parol
                </Label>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="pl-10 pr-10 h-10 bg-background/50 border-border/80 focus-visible:ring-primary focus-visible:border-primary text-sm rounded-lg"
                  {...register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-0.5 rounded focus:outline-none focus:ring-1 focus:ring-primary"
                  aria-label={showPassword ? "Parolni yashirish" : "Parolni ko'rsatish"}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-destructive mt-1">
                  {errors.password.message}
                </p>
              )}
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              className="w-full h-10 font-semibold bg-primary hover:bg-primary/90 text-primary-foreground shadow-md shadow-primary/20 transition-all rounded-lg mt-2"
              disabled={isLoading}
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Tekshirilmoqda...
                </span>
              ) : (
                "Tizimga kirish"
              )}
            </Button>

            {isWakingUp && (
              <p
                role="status"
                aria-live="polite"
                className="text-[11px] text-center text-muted-foreground animate-pulse"
              >
                Server uyqu holatidan uyg'onmoqda, iltimos bir necha soniya kuting...
              </p>
            )}
          </form>

          {/* Bottom Security Assurance */}
          <div className="mt-6 pt-4 border-t border-border/60 flex items-center justify-center gap-2 text-[11px] text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" />
            <span>Xavfsiz Kokand University ATS & Career boshqaruv portali</span>
          </div>
        </div>
      </div>
    </div>
  );
}
