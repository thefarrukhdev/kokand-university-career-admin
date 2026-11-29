"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { subscriptionService, Subscription } from "@/services/subscriptionService";
import { vacancyService } from "@/services/vacancyService";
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
import {
  Dialog,
  DialogContent,
  DialogFooter,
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
import { useToast } from "@/hooks/use-toast";
import { triggerBlobDownload } from "@/lib/download";
import { getApiErrorMessage } from "@/lib/error";
import { resolveVacancyTitle } from "@/lib/vacancyUtils";
import {
  Search,
  FileSpreadsheet,
  Trash2,
  Phone,
  ChevronLeft,
  ChevronRight,
  X,
  Inbox,
  FileDown,
  Loader2,
  Eye,
  Mail,
} from "lucide-react";

const ITEMS_PER_PAGE = 10;

function formatGender(gender?: string): string {
  if (!gender) return "—";
  const normalized = gender.trim().toLowerCase();
  if (normalized === "male") return "Erkak";
  if (normalized === "female") return "Ayol";
  return gender;
}

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export default function Subscriptions() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<Subscription | null>(null);
  const [detailTarget, setDetailTarget] = useState<Subscription | null>(null);
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);

  const {
    data: subscriptions = [],
    isLoading: isLoadingSubs,
    isError: isErrorSubs,
    error: subsError,
    refetch: refetchSubs,
  } = useQuery({
    queryKey: ["subscriptions"],
    queryFn: () => subscriptionService.getSubscriptions(),
  });

  const { data: vacancies = [] } = useQuery({
    queryKey: ["vacancies"],
    queryFn: () => vacancyService.getVacancies(),
  });

  const { data: deletedVacancies = [] } = useQuery({
    queryKey: ["vacancies", "deleted"],
    queryFn: () => vacancyService.getDeletedVacancies().catch(() => []),
  });

  const vacanciesMap = useMemo(() => {
    const map = new Map<string, string>();
    vacancies.forEach((v) => {
      if (v.id) map.set(String(v.id), v.title);
    });
    return map;
  }, [vacancies]);

  const deletedVacanciesMap = useMemo(() => {
    const map = new Map<string, string>();
    deletedVacancies.forEach((v) => {
      if (v.id) map.set(String(v.id), v.title);
    });
    return map;
  }, [deletedVacancies]);

  const deleteMutation = useMutation({
    mutationFn: ({ id }: { id: string; fullName: string }) =>
      subscriptionService.deleteSubscription(id),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["subscriptions"] });
      toast({
        title: "Ariza o'chirildi",
        description: variables.fullName
          ? `${variables.fullName} arizasi o'chirildi.`
          : "",
      });
      setDeleteTarget(null);
    },
    onError: (err) => {
      toast({
        title: "Xatolik",
        description: getApiErrorMessage(err, "Arizani o'chirishda xatolik yuz berdi."),
        variant: "destructive",
      });
      setDeleteTarget(null);
    },
  });

  const handleDownloadResume = async (sub: Subscription) => {
    if (!sub.resume_file || downloadingKey) return;
    const key = sub.id || sub.resume_file;
    setDownloadingKey(key);
    toast({
      title: "Yuklanmoqda...",
      description: "Rezyume PDF fayli yuklab olinmoqda.",
    });

    try {
      await subscriptionService.downloadResume(sub.resume_file);
      toast({
        title: "Muvaffaqiyatli",
        description: "Rezyume fayli yuklab olindi.",
      });
    } catch (err) {
      toast({
        title: "Yuklab olishda xatolik",
        description: getApiErrorMessage(
          err,
          "Rezyumeni yuklab olishda xatolik yuz berdi.",
          {
            notFoundMessage: "Rezyume fayli serverda topilmadi (404).",
          }
        ),
        variant: "destructive",
      });
    } finally {
      setDownloadingKey(null);
    }
  };

  const hasLegacyResumeColumn = useMemo(
    () => subscriptions.some((sub) => Boolean(sub.resume_file)),
    [subscriptions]
  );

  const filteredSubscriptions = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return subscriptions;

    return subscriptions.filter((sub) => {
      const name = (sub.fullName || "").toLowerCase();
      const phone = (sub.phone || "").toLowerCase();
      const email = (sub.email || "").toLowerCase();
      const major = (sub.major || "").toLowerCase();
      const vacTitle = resolveVacancyTitle(
        sub,
        vacanciesMap,
        deletedVacanciesMap
      ).toLowerCase();
      return (
        name.includes(q) ||
        phone.includes(q) ||
        email.includes(q) ||
        major.includes(q) ||
        vacTitle.includes(q)
      );
    });
  }, [subscriptions, searchQuery, vacanciesMap, deletedVacanciesMap]);

  const totalItems = filteredSubscriptions.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE));
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedItems = filteredSubscriptions.slice(
    startIndex,
    startIndex + ITEMS_PER_PAGE
  );

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    setCurrentPage(1);
  };

  const handleExportCSV = () => {
    if (!filteredSubscriptions.length) {
      toast({
        title: "Eksport uchun ma'lumot yo'q",
        variant: "destructive",
      });
      return;
    }

    const hasAnyEmail = filteredSubscriptions.some((sub) => Boolean(sub.email));
    const hasAnyAge = filteredSubscriptions.some((sub) => Boolean(sub.age));
    const hasAnyGender = filteredSubscriptions.some((sub) => Boolean(sub.gender));

    const headers = [
      "#",
      "Ism-familiya",
      "Telefon raqami",
      ...(hasAnyEmail ? ["Elektron pochta"] : []),
      ...(hasAnyAge ? ["Yoshi"] : []),
      ...(hasAnyGender ? ["Jinsi"] : []),
      "Yo'nalishi",
      "Vakansiya",
      "Sana",
    ];

    const rows = filteredSubscriptions.map((sub, idx) => {
      const vacTitle = resolveVacancyTitle(sub, vacanciesMap, deletedVacanciesMap);
      const date = sub.created_at
        ? new Date(sub.created_at).toLocaleDateString("uz-UZ")
        : "—";
      return [
        idx + 1,
        sub.fullName || "—",
        sub.phone || "—",
        ...(hasAnyEmail ? [sub.email || "—"] : []),
        ...(hasAnyAge ? [sub.age || "—"] : []),
        ...(hasAnyGender ? [formatGender(sub.gender)] : []),
        sub.major || "—",
        vacTitle,
        date,
      ];
    });

    const csvContent =
      "\uFEFF" +
      [
        headers.map(escapeCsvCell).join(";"),
        ...rows.map((row) => row.map(escapeCsvCell).join(";")),
      ].join("\r\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    triggerBlobDownload(blob, `Arizalar_${new Date().toISOString().slice(0, 10)}.csv`);

    toast({
      title: "Muvaffaqiyatli",
      description: `${filteredSubscriptions.length} ta ariza yuklab olindi.`,
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-5">
        {/* Sarlavha va harakatlar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Arizalar
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Sayt orqali kelib tushgan barcha nomzod arizalari
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={handleExportCSV}
            disabled={!filteredSubscriptions.length}
            className="w-full sm:w-auto gap-2"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Excelga yuklab olish</span>
          </Button>
        </div>

        {/* Qidiruv qatori */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Ism, telefon, email, yo'nalish yoki vakansiya bo'yicha qidirish..."
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="pl-9 pr-9"
          />
          {searchQuery && (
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

        {/* Arizalar jadvali */}
        <Card className="border-border/70 overflow-hidden shadow-xs">
          <CardHeader className="py-3 px-5 border-b bg-muted/20 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-medium">
              Jami: {totalItems} ta ariza
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoadingSubs ? (
              <div className="py-16 text-center text-sm text-muted-foreground">
                Yuklanmoqda...
              </div>
            ) : isErrorSubs ? (
              <QueryErrorState
                message={getApiErrorMessage(
                  subsError,
                  "Arizalarni yuklashda xatolik yuz berdi."
                )}
                onRetry={() => void refetchSubs()}
              />
            ) : paginatedItems.length === 0 ? (
              <div className="py-16 text-center space-y-2">
                <Inbox className="w-10 h-10 text-muted-foreground/40 mx-auto" />
                <p className="text-sm text-muted-foreground">
                  {searchQuery
                    ? "Qidiruv bo'yicha hech qanday ariza topilmadi"
                    : "Hozircha arizalar mavjud emas"}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead className="w-12 text-center">#</TableHead>
                      <TableHead>Ism-familiya</TableHead>
                      <TableHead>Aloqa</TableHead>
                      <TableHead>Yo'nalishi</TableHead>
                      <TableHead>Topshirgan vakansiyasi</TableHead>
                      {hasLegacyResumeColumn && <TableHead>Rezyume</TableHead>}
                      <TableHead>Sana</TableHead>
                      <TableHead className="w-24 text-right">Amallar</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedItems.map((sub, index) => {
                      const rowNum = startIndex + index + 1;
                      const vacTitle = resolveVacancyTitle(
                        sub,
                        vacanciesMap,
                        deletedVacanciesMap
                      );
                      const rowKey = sub.id || `${sub.phone}-${sub.created_at || index}`;
                      const isDownloading = downloadingKey === (sub.id || sub.resume_file);
                      const metaParts = [
                        sub.age ? `${sub.age} yosh` : null,
                        sub.gender ? formatGender(sub.gender) : null,
                      ].filter(Boolean);

                      return (
                        <TableRow
                          key={rowKey}
                          className="hover:bg-muted/40 transition-colors"
                        >
                          <TableCell className="text-center text-xs text-muted-foreground font-mono">
                            {rowNum}
                          </TableCell>
                          <TableCell>
                            <div className="font-medium text-foreground">
                              {sub.fullName}
                            </div>
                            {metaParts.length > 0 && (
                              <div className="text-xs text-muted-foreground">
                                {metaParts.join(" • ")}
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="space-y-0.5">
                              <a
                                href={`tel:${sub.phone}`}
                                className="text-foreground/90 hover:text-primary transition-colors flex items-center gap-1.5 font-mono text-xs"
                              >
                                <Phone className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                                {sub.phone}
                              </a>
                              {sub.email && (
                                <a
                                  href={`mailto:${sub.email}`}
                                  className="text-xs text-muted-foreground hover:text-primary transition-colors flex items-center gap-1.5 truncate max-w-[200px]"
                                >
                                  <Mail className="w-3 h-3 shrink-0" />
                                  <span className="truncate">{sub.email}</span>
                                </a>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {sub.major || "—"}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {vacTitle}
                          </TableCell>
                          {hasLegacyResumeColumn && (
                            <TableCell>
                              {sub.resume_file ? (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  disabled={Boolean(downloadingKey)}
                                  onClick={() => void handleDownloadResume(sub)}
                                  className="h-8 px-2.5 gap-1.5 text-xs"
                                  aria-label={`${sub.fullName} rezyumesini yuklab olish`}
                                >
                                  {isDownloading ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <FileDown className="w-3.5 h-3.5 text-primary" />
                                  )}
                                  <span>PDF</span>
                                </Button>
                              ) : (
                                <span className="text-xs text-muted-foreground">—</span>
                              )}
                            </TableCell>
                          )}
                          <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                            {sub.created_at
                              ? new Date(sub.created_at).toLocaleDateString("uz-UZ", {
                                  year: "numeric",
                                  month: "2-digit",
                                  day: "2-digit",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })
                              : "—"}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setDetailTarget(sub)}
                                className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                                title="Batafsil"
                                aria-label={`${sub.fullName} ma'lumotlarini ko'rish`}
                              >
                                <Eye className="w-4 h-4" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setDeleteTarget(sub)}
                                className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                title="O'chirish"
                                aria-label={`${sub.fullName} arizasini o'chirish`}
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

      {/* Nomzod batafsil ma'lumotlari */}
      <Dialog
        open={!!detailTarget}
        onOpenChange={(open) => {
          if (!open) setDetailTarget(null);
        }}
      >
        <DialogContent className="w-[95vw] sm:max-w-md max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{detailTarget?.fullName || "Nomzod ma'lumotlari"}</DialogTitle>
          </DialogHeader>
          {detailTarget && (
            <div className="space-y-3 py-2 text-sm">
              <div className="grid grid-cols-2 gap-3 rounded-lg border bg-muted/20 p-3.5 text-xs">
                <div>
                  <span className="text-muted-foreground block">Telefon</span>
                  <a
                    href={`tel:${detailTarget.phone}`}
                    className="font-mono font-medium text-foreground hover:text-primary"
                  >
                    {detailTarget.phone || "—"}
                  </a>
                </div>
                {detailTarget.email && (
                  <div>
                    <span className="text-muted-foreground block">Elektron pochta</span>
                    <a
                      href={`mailto:${detailTarget.email}`}
                      className="font-medium text-foreground hover:text-primary break-all"
                    >
                      {detailTarget.email}
                    </a>
                  </div>
                )}
                {detailTarget.age && (
                  <div>
                    <span className="text-muted-foreground block">Yoshi</span>
                    <span className="font-medium text-foreground">
                      {detailTarget.age}
                    </span>
                  </div>
                )}
                {detailTarget.gender && (
                  <div>
                    <span className="text-muted-foreground block">Jinsi</span>
                    <span className="font-medium text-foreground">
                      {formatGender(detailTarget.gender)}
                    </span>
                  </div>
                )}
                <div>
                  <span className="text-muted-foreground block">Yo'nalishi</span>
                  <span className="font-medium text-foreground">
                    {detailTarget.major || "—"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Sana</span>
                  <span className="font-medium text-foreground">
                    {detailTarget.created_at
                      ? new Date(detailTarget.created_at).toLocaleDateString("uz-UZ", {
                          year: "numeric",
                          month: "2-digit",
                          day: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "—"}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-muted-foreground block">Vakansiya</span>
                  <span className="font-medium text-foreground">
                    {resolveVacancyTitle(detailTarget, vacanciesMap, deletedVacanciesMap)}
                  </span>
                </div>
              </div>

              {detailTarget.resume_file && (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full gap-2"
                  disabled={Boolean(downloadingKey)}
                  onClick={() => void handleDownloadResume(detailTarget)}
                >
                  {downloadingKey === (detailTarget.id || detailTarget.resume_file) ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <FileDown className="w-4 h-4 text-primary" />
                  )}
                  <span>Rezyumeni yuklab olish (PDF)</span>
                </Button>
              )}
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDetailTarget(null)}>
              Yopish
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* O'chirishni tasdiqlash dialogi */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) {
            setDeleteTarget(null);
          }
        }}
      >
        <AlertDialogContent className="w-[95vw] sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Arizani o'chirish</AlertDialogTitle>
            <AlertDialogDescription>
              Haqiqatan ham <strong>{deleteTarget?.fullName}</strong> nomzod arizasini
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
                if (deleteTarget?.id) {
                  deleteMutation.mutate({
                    id: deleteTarget.id,
                    fullName: deleteTarget.fullName,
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
