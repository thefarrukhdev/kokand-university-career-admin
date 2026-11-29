import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  vacancyService,
  Vacancy,
  CreateVacancyPayload,
} from "@/services/vacancyService";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { QueryErrorState } from "@/components/QueryErrorState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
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
import { useToast } from "@/hooks/use-toast";
import { useClampedPagination, useListQueryParams } from "@/hooks/useListQueryParams";
import { formatDateUz } from "@/lib/date";
import { getApiErrorMessage } from "@/lib/error";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Plus,
  Search,
  Edit,
  Trash2,
  ChevronLeft,
  ChevronRight,
  X,
  Briefcase,
  Eye,
  LayoutGrid,
  List,
  MapPin,
  Clock,
} from "lucide-react";

const ITEMS_PER_PAGE = 10;

const vacancySchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Sarlavha kamida 3 ta belgidan iborat bo'lishi kerak")
    .max(255, "Sarlavha 255 belgidan oshmasligi kerak"),
  description: z
    .string()
    .trim()
    .min(5, "Tavsif kamida 5 ta belgidan iborat bo'lishi kerak")
    .max(10000, "Tavsif 10000 belgidan oshmasligi kerak"),
  location: z
    .string()
    .trim()
    .max(255, "Manzil 255 belgidan oshmasligi kerak")
    .optional(),
  experience: z
    .string()
    .trim()
    .max(255, "Tajriba 255 belgidan oshmasligi kerak")
    .optional(),
  requirement: z
    .string()
    .trim()
    .max(2000, "Talablar 2000 belgidan oshmasligi kerak")
    .optional(),
});

type VacancyFormData = z.infer<typeof vacancySchema>;

const EMPTY_FORM_VALUES: VacancyFormData = {
  title: "",
  description: "",
  location: "",
  experience: "",
  requirement: "",
};

const GRID_SKELETON_ITEMS = Array.from({ length: 6 }, (_, index) => index);
const TABLE_SKELETON_ROWS = Array.from({ length: 5 }, (_, index) => index);

function VacancyTableHeader() {
  return (
    <TableHeader>
      <TableRow className="bg-muted/30">
        <TableHead className="w-12 text-center">#</TableHead>
        <TableHead className="w-[30%]">Sarlavha</TableHead>
        <TableHead>Tavsif</TableHead>
        <TableHead>Manzil / Tajriba</TableHead>
        <TableHead className="w-32">Sana</TableHead>
        <TableHead className="w-24 text-right">Amallar</TableHead>
      </TableRow>
    </TableHeader>
  );
}

export default function Vacancies() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const {
    search: searchTerm,
    page: rawPage,
    setSearch: handleSearchChange,
    setPage: setCurrentPage,
  } = useListQueryParams();
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingVacancy, setEditingVacancy] = useState<Vacancy | null>(null);
  const [deletingVacancy, setDeletingVacancy] = useState<Vacancy | null>(null);
  const [previewVacancy, setPreviewVacancy] = useState<Vacancy | null>(null);

  const {
    data: vacancies = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["vacancies"],
    queryFn: () => vacancyService.getVacancies(),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<VacancyFormData>({
    resolver: zodResolver(vacancySchema),
    defaultValues: EMPTY_FORM_VALUES,
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateVacancyPayload) => vacancyService.createVacancy(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vacancies"] });
      toast({ title: "Muvaffaqiyatli", description: "Yangi vakansiya yaratildi" });
      setIsDialogOpen(false);
      setEditingVacancy(null);
      reset(EMPTY_FORM_VALUES);
    },
    onError: (err) => {
      toast({
        title: "Xatolik",
        description: getApiErrorMessage(err, "Vakansiya yaratishda xatolik yuz berdi"),
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<VacancyFormData> }) =>
      vacancyService.updateVacancy(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vacancies"] });
      toast({ title: "Yangilandi", description: "Vakansiya muvaffaqiyatli yangilandi" });
      setIsDialogOpen(false);
      setEditingVacancy(null);
      reset(EMPTY_FORM_VALUES);
    },
    onError: (err) => {
      toast({
        title: "Xatolik",
        description: getApiErrorMessage(err, "Vakansiyani yangilashda xatolik yuz berdi"),
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: ({ id }: { id: string; title: string }) =>
      vacancyService.deleteVacancy(id),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["vacancies"] });
      toast({
        title: "O'chirildi",
        description: variables.title
          ? `${variables.title} vakansiyasi o'chirildi`
          : "Vakansiya muvaffaqiyatli o'chirildi",
      });
      setDeletingVacancy(null);
    },
    onError: (err) => {
      toast({
        title: "Xatolik",
        description: getApiErrorMessage(err, "Vakansiyani o'chirishda xatolik yuz berdi"),
        variant: "destructive",
      });
      setDeletingVacancy(null);
    },
  });

  const isSaving = createMutation.isPending || updateMutation.isPending;

  const handleDialogOpenChange = (open: boolean) => {
    if (!open && isSaving) return;
    setIsDialogOpen(open);
    if (!open) {
      setEditingVacancy(null);
      reset(EMPTY_FORM_VALUES);
    }
  };

  const handleOpenCreate = () => {
    setEditingVacancy(null);
    reset(EMPTY_FORM_VALUES);
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (v: Vacancy) => {
    setEditingVacancy(v);
    reset({
      title: v.title || "",
      description: v.description || "",
      location: v.location || "",
      experience: v.experience || "",
      requirement: v.requirement || "",
    });
    setIsDialogOpen(true);
  };

  const onSubmit = (data: VacancyFormData) => {
    if (editingVacancy?.id) {
      updateMutation.mutate({ id: editingVacancy.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const filteredVacancies = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return vacancies;

    return vacancies.filter(
      (v) =>
        (v.title || "").toLowerCase().includes(q) ||
        (v.description || "").toLowerCase().includes(q) ||
        (v.location || "").toLowerCase().includes(q) ||
        (v.experience || "").toLowerCase().includes(q) ||
        (v.requirement || "").toLowerCase().includes(q)
    );
  }, [vacancies, searchTerm]);

  const {
    page: currentPage,
    totalItems,
    totalPages,
    startIndex,
    paginatedItems,
  } = useClampedPagination(filteredVacancies, {
    page: rawPage,
    pageSize: ITEMS_PER_PAGE,
    setPage: setCurrentPage,
    ready: !isLoading && !isError,
  });

  return (
    <DashboardLayout>
      <div className="space-y-5">
        {/* Sarlavha va yangi qo'shish */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Vakansiyalar
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Universitetda e'lon qilingan bo'sh ish o'rinlari ro'yxati
            </p>
          </div>

          <Button
            type="button"
            onClick={handleOpenCreate}
            className="w-full sm:w-auto gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Yangi vakansiya qo'shish</span>
          </Button>
        </div>

        {/* Qidiruv va ko'rinish tanlash */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Vakansiya sarlavhasi, tavsifi yoki manzil bo'yicha qidirish..."
              value={searchTerm}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="pl-9 pr-9"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => handleSearchChange("")}
                aria-label="Qidiruvni tozalash"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Grid vs Table Ko'rinish tugmalari */}
          <div className="flex items-center rounded-lg border border-border/70 bg-muted/30 p-0.5 self-end sm:self-auto shrink-0">
            <Button
              type="button"
              variant={viewMode === "grid" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewMode("grid")}
              className="h-8 px-2.5 gap-1.5 text-xs font-medium"
              title="Katakchalar (Grid) ko'rinishi"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Kataklar</span>
            </Button>
            <Button
              type="button"
              variant={viewMode === "table" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewMode("table")}
              className="h-8 px-2.5 gap-1.5 text-xs font-medium"
              title="Jadval (Table) ko'rinishi"
            >
              <List className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Jadval</span>
            </Button>
          </div>
        </div>

        {/* Vakansiyalar ro'yxati (Grid yoki Table) */}
        <Card className="border-border/70 overflow-hidden shadow-xs">
          <CardHeader className="py-3 px-5 border-b bg-muted/20 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-medium">
              {isLoading ? "Vakansiyalar" : `Jami: ${totalItems} ta vakansiya`}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              viewMode === "grid" ? (
                <div
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4"
                  aria-busy="true"
                  aria-label="Vakansiyalar yuklanmoqda"
                >
                  {GRID_SKELETON_ITEMS.map((item) => (
                    <div
                      key={item}
                      className="rounded-xl border border-border/70 bg-card p-4 flex flex-col justify-between space-y-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <Skeleton className="h-4 w-3/4" />
                          <Skeleton className="h-3.5 w-7 shrink-0" />
                        </div>
                        <div className="flex items-center gap-3">
                          <Skeleton className="h-3 w-20" />
                          <Skeleton className="h-3 w-16" />
                        </div>
                        <div className="space-y-1.5">
                          <Skeleton className="h-3 w-full" />
                          <Skeleton className="h-3 w-11/12" />
                          <Skeleton className="h-3 w-2/3" />
                        </div>
                      </div>
                      <div className="pt-3 border-t border-border/50 flex items-center justify-between">
                        <Skeleton className="h-3 w-20" />
                        <div className="flex items-center gap-1">
                          <Skeleton className="h-7 w-7 rounded-md" />
                          <Skeleton className="h-7 w-7 rounded-md" />
                          <Skeleton className="h-7 w-7 rounded-md" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div
                  className="overflow-x-auto"
                  aria-busy="true"
                  aria-label="Vakansiyalar yuklanmoqda"
                >
                  <Table>
                    <VacancyTableHeader />
                    <TableBody>
                      {TABLE_SKELETON_ROWS.map((row) => (
                        <TableRow key={row}>
                          <TableCell className="text-center">
                            <Skeleton className="h-3.5 w-5 mx-auto" />
                          </TableCell>
                          <TableCell>
                            <Skeleton className="h-4 w-40" />
                          </TableCell>
                          <TableCell>
                            <Skeleton className="h-3.5 w-64 max-w-full" />
                          </TableCell>
                          <TableCell>
                            <Skeleton className="h-3.5 w-28" />
                          </TableCell>
                          <TableCell>
                            <Skeleton className="h-3.5 w-20" />
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Skeleton className="h-8 w-8 rounded-md" />
                              <Skeleton className="h-8 w-8 rounded-md" />
                              <Skeleton className="h-8 w-8 rounded-md" />
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )
            ) : isError ? (
              <QueryErrorState
                message={getApiErrorMessage(
                  error,
                  "Vakansiyalarni yuklashda xatolik yuz berdi"
                )}
                onRetry={() => void refetch()}
              />
            ) : paginatedItems.length === 0 ? (
              <div className="py-16 text-center space-y-2">
                <Briefcase className="w-10 h-10 text-muted-foreground/40 mx-auto" />
                <p className="text-sm text-muted-foreground">
                  {searchTerm
                    ? "Qidiruv bo'yicha vakansiya topilmadi"
                    : "Hozircha vakansiyalar mavjud emas"}
                </p>
              </div>
            ) : viewMode === "grid" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
                {paginatedItems.map((vacancy, index) => {
                  const rowNum = startIndex + index + 1;
                  return (
                    <div
                      key={vacancy.id || index}
                      className="rounded-xl border border-border/70 bg-card p-4 flex flex-col justify-between hover:border-primary/40 hover:shadow-xs transition-all duration-200"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setPreviewVacancy(vacancy)}
                            className="text-left font-semibold text-sm text-foreground hover:text-primary cursor-pointer line-clamp-1 leading-snug focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
                          >
                            {vacancy.title}
                          </button>
                          <span className="text-[11px] font-mono text-muted-foreground/70 shrink-0">
                            #{rowNum}
                          </span>
                        </div>
                        {(vacancy.location || vacancy.experience) && (
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                            {vacancy.location && (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-3 h-3 shrink-0" />
                                <span className="truncate max-w-[140px]">
                                  {vacancy.location}
                                </span>
                              </span>
                            )}
                            {vacancy.experience && (
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3 h-3 shrink-0" />
                                <span className="truncate max-w-[120px]">
                                  {vacancy.experience}
                                </span>
                              </span>
                            )}
                          </div>
                        )}
                        <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed">
                          {vacancy.description}
                        </p>
                      </div>

                      <div className="pt-3 mt-3 border-t border-border/50 flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">
                          {formatDateUz(vacancy.created_at)}
                        </span>

                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setPreviewVacancy(vacancy)}
                            className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                            title="Ko'rish"
                            aria-label={`${vacancy.title} vakansiyasini ko'rish`}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenEdit(vacancy)}
                            className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                            title="Tahrirlash"
                            aria-label={`${vacancy.title} vakansiyasini tahrirlash`}
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeletingVacancy(vacancy)}
                            className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            title="O'chirish"
                            aria-label={`${vacancy.title} vakansiyasini o'chirish`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <VacancyTableHeader />
                  <TableBody>
                    {paginatedItems.map((vacancy, index) => {
                      const rowNum = startIndex + index + 1;

                      return (
                        <TableRow
                          key={vacancy.id || index}
                          className="hover:bg-muted/40 transition-colors"
                        >
                          <TableCell className="text-center text-xs text-muted-foreground font-mono">
                            {rowNum}
                          </TableCell>
                          <TableCell>
                            <button
                              type="button"
                              onClick={() => setPreviewVacancy(vacancy)}
                              className="text-left font-medium text-foreground hover:text-primary cursor-pointer line-clamp-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
                            >
                              {vacancy.title}
                            </button>
                          </TableCell>
                          <TableCell>
                            <p className="text-xs text-muted-foreground line-clamp-1 max-w-xl">
                              {vacancy.description}
                            </p>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {[vacancy.location, vacancy.experience]
                              .filter(Boolean)
                              .join(" • ") || "—"}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                            {formatDateUz(vacancy.created_at)}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setPreviewVacancy(vacancy)}
                                className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                                title="Ko'rish"
                                aria-label={`${vacancy.title} vakansiyasini ko'rish`}
                              >
                                <Eye className="w-4 h-4" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => handleOpenEdit(vacancy)}
                                className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                                title="Tahrirlash"
                                aria-label={`${vacancy.title} vakansiyasini tahrirlash`}
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setDeletingVacancy(vacancy)}
                                className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                title="O'chirish"
                                aria-label={`${vacancy.title} vakansiyasini o'chirish`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 border-t text-xs text-muted-foreground">
                <div>
                  {startIndex + 1}–{Math.min(startIndex + ITEMS_PER_PAGE, totalItems)} /{" "}
                  {totalItems} ta
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="h-8 px-2.5"
                  >
                    <ChevronLeft className="w-4 h-4 mr-1" />
                    Oldingi
                  </Button>
                  <span className="px-2 font-medium">
                    {currentPage} / {totalPages}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="h-8 px-2.5"
                  >
                    Keyingi
                    <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Yaratish / Tahrirlash Dialogi */}
      <Dialog open={isDialogOpen} onOpenChange={handleDialogOpenChange}>
        <DialogContent className="w-[95vw] sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingVacancy ? "Vakansiyani tahrirlash" : "Yangi vakansiya yaratish"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="title" className="text-sm font-medium">
                Vakansiya sarlavhasi <span className="text-destructive">*</span>
              </Label>
              <Input
                id="title"
                maxLength={255}
                placeholder="Masalan: Dasturlash o'qituvchisi"
                {...register("title")}
              />
              {errors.title && (
                <p className="text-xs text-destructive">{errors.title.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="location" className="text-sm font-medium">
                  Manzil
                </Label>
                <Input
                  id="location"
                  maxLength={255}
                  placeholder="Masalan: Qo'qon shahri"
                  {...register("location")}
                />
                {errors.location && (
                  <p className="text-xs text-destructive">{errors.location.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="experience" className="text-sm font-medium">
                  Tajriba
                </Label>
                <Input
                  id="experience"
                  maxLength={255}
                  placeholder="Masalan: 1-3 yil"
                  {...register("experience")}
                />
                {errors.experience && (
                  <p className="text-xs text-destructive">{errors.experience.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="requirement" className="text-sm font-medium">
                Asosiy talablar
              </Label>
              <Input
                id="requirement"
                maxLength={2000}
                placeholder="Masalan: Oliy ma'lumot, Ingliz tili B2+"
                {...register("requirement")}
              />
              {errors.requirement && (
                <p className="text-xs text-destructive">{errors.requirement.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description" className="text-sm font-medium">
                Tavsif va shartlar <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="description"
                rows={6}
                maxLength={10000}
                placeholder="Vakansiya haqida batafsil ma'lumot..."
                {...register("description")}
              />
              {errors.description && (
                <p className="text-xs text-destructive">{errors.description.message}</p>
              )}
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleDialogOpenChange(false)}
                disabled={isSaving}
              >
                Bekor qilish
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving
                  ? "Saqlanmoqda..."
                  : editingVacancy
                  ? "O'zgarishlarni saqlash"
                  : "E'lon qilish"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Batafsil ko'rish dialogi */}
      {previewVacancy && (
        <Dialog open={true} onOpenChange={() => setPreviewVacancy(null)}>
          <DialogContent className="w-[95vw] sm:max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader className="min-w-0 pr-6">
              <DialogTitle className="text-lg leading-snug break-words">
                {previewVacancy.title}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2 text-sm min-w-0">
              {(previewVacancy.location ||
                previewVacancy.experience ||
                previewVacancy.requirement) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-lg border bg-muted/20 p-3 text-xs">
                  {previewVacancy.location && (
                    <div className="min-w-0">
                      <span className="text-muted-foreground block">Manzil</span>
                      <span className="font-medium text-foreground break-words block">
                        {previewVacancy.location}
                      </span>
                    </div>
                  )}
                  {previewVacancy.experience && (
                    <div className="min-w-0">
                      <span className="text-muted-foreground block">Tajriba</span>
                      <span className="font-medium text-foreground break-words block">
                        {previewVacancy.experience}
                      </span>
                    </div>
                  )}
                  {previewVacancy.requirement && (
                    <div className="sm:col-span-2 min-w-0">
                      <span className="text-muted-foreground block">Talablar</span>
                      <span className="font-medium text-foreground break-words block">
                        {previewVacancy.requirement}
                      </span>
                    </div>
                  )}
                </div>
              )}
              <div className="whitespace-pre-wrap break-words leading-relaxed text-muted-foreground bg-muted/20 p-4 rounded-lg border">
                {previewVacancy.description}
              </div>
              <div className="text-xs text-muted-foreground flex items-center justify-between border-t pt-2">
                <span>Yaratilgan sana:</span>
                <span className="font-medium text-foreground">
                  {formatDateUz(previewVacancy.created_at)}
                </span>
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setPreviewVacancy(null)}
              >
                Yopish
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* O'chirishni tasdiqlash */}
      <AlertDialog
        open={!!deletingVacancy}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) {
            setDeletingVacancy(null);
          }
        }}
      >
        <AlertDialogContent className="w-[95vw] sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Vakansiyani o'chirish</AlertDialogTitle>
            <AlertDialogDescription>
              Haqiqatan ham <strong>{deletingVacancy?.title}</strong> vakansiyasini
              o'chirmoqchimisiz?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>
              Bekor qilish
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                if (deletingVacancy?.id) {
                  deleteMutation.mutate({
                    id: deletingVacancy.id,
                    title: deletingVacancy.title,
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
