import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminService, Admin } from "@/services/adminService";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { QueryErrorState } from "@/components/QueryErrorState";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { getApiErrorMessage } from "@/lib/error";
import { Plus, Edit, Shield, Mail, User, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

function createAdminSchema(isEditing: boolean) {
  return z.object({
    email: z
      .string()
      .trim()
      .email("Noto'g'ri elektron pochta manzili")
      .max(255, "Email 255 belgidan oshmasligi kerak"),
    name: z
      .string()
      .trim()
      .min(1, "Ism majburiy")
      .max(255, "Ism 255 belgidan oshmasligi kerak"),
    password: isEditing
      ? z
          .string()
          .refine(
            (val) => val === "" || (val.length >= 6 && val.length <= 128),
            "Parol 6 dan 128 tagacha belgidan iborat bo'lishi kerak"
          )
      : z
          .string()
          .min(6, "Parol kamida 6 ta belgidan iborat bo'lishi kerak")
          .max(128, "Parol 128 belgidan oshmasligi kerak"),
  });
}

type AdminFormData = {
  email: string;
  name: string;
  password: string;
};

const EMPTY_ADMIN_FORM: AdminFormData = {
  email: "",
  name: "",
  password: "",
};

const SKELETON_ROWS = Array.from({ length: 4 }, (_, index) => index);

function AdminTableHeader() {
  return (
    <TableHeader>
      <TableRow className="bg-muted/10 hover:bg-muted/10">
        <TableHead>Email</TableHead>
        <TableHead>Ism</TableHead>
        <TableHead>Rol</TableHead>
        <TableHead className="w-[120px] text-right">Amallar</TableHead>
      </TableRow>
    </TableHeader>
  );
}

export default function Admins() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<Admin | null>(null);
  const [deletingAdmin, setDeletingAdmin] = useState<Admin | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const {
    data: admins = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["admins"],
    queryFn: () => adminService.getAdmins(),
  });

  const adminSchema = useMemo(
    () => createAdminSchema(Boolean(editingAdmin)),
    [editingAdmin]
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AdminFormData>({
    resolver: zodResolver(adminSchema),
    defaultValues: EMPTY_ADMIN_FORM,
  });

  const createMutation = useMutation({
    mutationFn: (data: AdminFormData) => adminService.createAdmin(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admins"] });
      toast({
        title: "Muvaffaqiyatli",
        description: "Admin muvaffaqiyatli yaratildi",
      });
      setIsDialogOpen(false);
      setEditingAdmin(null);
      reset(EMPTY_ADMIN_FORM);
    },
    onError: (err) => {
      toast({
        title: "Xato",
        description: getApiErrorMessage(err, "Admin yaratishda xatolik yuz berdi"),
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      email,
      data,
    }: {
      email: string;
      data: Partial<Pick<Admin, "name" | "password">>;
    }) => adminService.updateAdmin(email, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admins"] });
      toast({
        title: "Muvaffaqiyatli",
        description: "Admin muvaffaqiyatli yangilandi",
      });
      setIsDialogOpen(false);
      setEditingAdmin(null);
      reset(EMPTY_ADMIN_FORM);
    },
    onError: (err) => {
      toast({
        title: "Xato",
        description: getApiErrorMessage(err, "Adminni yangilashda xatolik yuz berdi"),
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: ({ email }: { email: string; name: string }) =>
      adminService.deleteAdmin(email),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admins"] });
      toast({
        title: "O'chirildi",
        description: `${variables.name || variables.email} administratorlar ro'yxatidan o'chirildi`,
      });
      setDeletingAdmin(null);
    },
    onError: (err) => {
      toast({
        title: "Xato",
        description: getApiErrorMessage(err, "Adminni o'chirishda xatolik yuz berdi"),
        variant: "destructive",
      });
      setDeletingAdmin(null);
    },
  });

  const isSaving = createMutation.isPending || updateMutation.isPending;

  const handleDialogOpenChange = (open: boolean) => {
    if (!open && isSaving) return;
    setIsDialogOpen(open);
    if (!open) {
      setEditingAdmin(null);
      reset(EMPTY_ADMIN_FORM);
    }
  };

  const handleOpenCreate = () => {
    setEditingAdmin(null);
    reset(EMPTY_ADMIN_FORM);
    setIsDialogOpen(true);
  };

  const handleEdit = (admin: Admin) => {
    if (admin.role === "super_admin") return;
    setEditingAdmin(admin);
    reset({
      email: admin.email,
      name: admin.name || "",
      password: "",
    });
    setIsDialogOpen(true);
  };

  const handleOpenDelete = (admin: Admin) => {
    if (admin.role === "super_admin") return;
    setDeletingAdmin(admin);
  };

  const onSubmit = (data: AdminFormData) => {
    if (editingAdmin) {
      const updateData: Partial<Pick<Admin, "name" | "password">> = {
        name: data.name,
      };
      if (data.password && data.password.length > 0) {
        updateData.password = data.password;
      }
      updateMutation.mutate({ email: editingAdmin.email, data: updateData });
    } else {
      createMutation.mutate(data);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
              <Shield className="w-6 h-6 sm:w-7 sm:h-7 text-primary shrink-0" />
              <span>Adminlarni boshqarish</span>
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Tizim administratorlarini boshqarish
            </p>
          </div>
          <Button
            type="button"
            onClick={handleOpenCreate}
            className="bg-primary hover:bg-primary/90 text-primary-foreground min-h-[40px] w-full sm:w-auto gap-2 shadow-xs"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span>Admin qo'shish</span>
          </Button>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={handleDialogOpenChange}>
          <DialogContent className="w-[95vw] sm:max-w-md max-h-[90vh] overflow-y-auto p-4 sm:p-6">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold flex items-center gap-2">
                <Shield className="w-5 h-5 text-primary" />
                <span>{editingAdmin ? "Adminni tahrirlash" : "Yangi admin yaratish"}</span>
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
              <div className="space-y-1.5">
                <Label
                  htmlFor="email"
                  className="text-xs sm:text-sm font-medium flex items-center gap-1.5"
                >
                  <Mail className="w-3.5 h-3.5 text-muted-foreground" />
                  <span>Email</span>
                </Label>
                <Input
                  id="email"
                  type="email"
                  maxLength={255}
                  {...register("email")}
                  disabled={!!editingAdmin}
                  className="min-h-[40px] text-sm"
                  placeholder="email@example.uz"
                />
                {errors.email && (
                  <p className="text-xs text-destructive">{errors.email.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label
                  htmlFor="name"
                  className="text-xs sm:text-sm font-medium flex items-center gap-1.5"
                >
                  <User className="w-3.5 h-3.5 text-muted-foreground" />
                  <span>Ism</span>
                </Label>
                <Input
                  id="name"
                  maxLength={255}
                  {...register("name")}
                  className="min-h-[40px] text-sm"
                  placeholder="Ism-familiya"
                />
                {errors.name && (
                  <p className="text-xs text-destructive">{errors.name.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-xs sm:text-sm font-medium">
                  {editingAdmin
                    ? "Yangi parol (joriyni saqlash uchun bo'sh qoldiring)"
                    : "Parol"}
                </Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  maxLength={128}
                  {...register("password")}
                  className="min-h-[40px] text-sm"
                  placeholder="••••••••"
                />
                {errors.password && (
                  <p className="text-xs text-destructive">{errors.password.message}</p>
                )}
              </div>
              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleDialogOpenChange(false)}
                  disabled={isSaving}
                  className="min-h-[38px]"
                >
                  Bekor qilish
                </Button>
                <Button type="submit" className="min-h-[38px]" disabled={isSaving}>
                  {isSaving
                    ? "Saqlanmoqda..."
                    : editingAdmin
                    ? "Yangilash"
                    : "Yaratish"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <Card className="shadow-xs overflow-hidden">
          <CardHeader className="py-3 sm:py-4 px-4 sm:px-6 border-b bg-muted/20">
            <CardTitle className="text-base font-semibold">
              {isLoading ? "Administratorlar" : `Administratorlar (${admins.length})`}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div
                className="overflow-x-auto"
                aria-busy="true"
                aria-label="Administratorlar yuklanmoqda"
              >
                <Table className="min-w-[540px]">
                  <AdminTableHeader />
                  <TableBody>
                    {SKELETON_ROWS.map((row) => (
                      <TableRow key={row}>
                        <TableCell>
                          <Skeleton className="h-4 w-44" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-28" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-5 w-20 rounded-full" />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Skeleton className="h-8 w-8 rounded-md" />
                            <Skeleton className="h-8 w-8 rounded-md" />
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : isError ? (
              <QueryErrorState
                message={getApiErrorMessage(
                  error,
                  "Administratorlar ro'yxatini yuklashda xatolik yuz berdi"
                )}
                onRetry={() => void refetch()}
              />
            ) : admins.length === 0 ? (
              <div className="text-center py-8 text-sm text-muted-foreground">
                Administratorlar topilmadi
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table className="min-w-[540px]">
                  <AdminTableHeader />
                  <TableBody>
                    {admins.map((admin) => {
                      const isRowSuperAdmin = admin.role === "super_admin";
                      return (
                        <TableRow
                          key={admin.email}
                          className="hover:bg-muted/30 transition-colors"
                        >
                          <TableCell className="font-medium text-sm">
                            {admin.email}
                          </TableCell>
                          <TableCell className="text-sm">{admin.name || "—"}</TableCell>
                          <TableCell>
                            {isRowSuperAdmin ? (
                              <Badge className="bg-primary hover:bg-primary/90 text-primary-foreground text-[11px] font-semibold">
                                Super Admin
                              </Badge>
                            ) : (
                              <Badge variant="secondary" className="text-[11px] font-medium">
                                Admin
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            {isRowSuperAdmin ? (
                              <span className="text-xs text-muted-foreground">
                                Himoyalangan
                              </span>
                            ) : (
                              <div className="flex items-center justify-end gap-1.5">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleEdit(admin)}
                                  className="h-8 w-8 p-0"
                                  title="Tahrirlash"
                                  aria-label={`${admin.email} adminini tahrirlash`}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleOpenDelete(admin)}
                                  className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:border-destructive/40"
                                  title="O'chirish"
                                  aria-label={`${admin.email} adminini o'chirish`}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* O'chirishni tasdiqlash */}
      <AlertDialog
        open={!!deletingAdmin}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) {
            setDeletingAdmin(null);
          }
        }}
      >
        <AlertDialogContent className="w-[95vw] sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Adminni o'chirish</AlertDialogTitle>
            <AlertDialogDescription>
              Haqiqatan ham <strong>{deletingAdmin?.name || deletingAdmin?.email}</strong>{" "}
              administratorini o'chirmoqchimisiz?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>
              Bekor qilish
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                if (deletingAdmin?.email) {
                  deleteMutation.mutate({
                    email: deletingAdmin.email,
                    name: deletingAdmin.name,
                  });
                }
              }}
              disabled={deleteMutation.isPending}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            >
              {deleteMutation.isPending ? "O'chirilmoqda..." : "Ha, o'chirish"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
