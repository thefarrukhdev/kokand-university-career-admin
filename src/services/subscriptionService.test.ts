import { describe, it, expect, vi, afterEach } from "vitest";
import { AxiosError, AxiosHeaders } from "axios";
import axiosInstance from "./axiosInstance";
import { subscriptionService } from "./subscriptionService";
import { getApiErrorMessage } from "@/lib/error";

describe("subscriptionService legacy + post-PDF-removal compatibility", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("maps both minimal new applications (fullName, phone, major) and legacy records (age, gender, email, resume_file)", async () => {
    vi.spyOn(axiosInstance, "get").mockResolvedValueOnce({
      data: {
        data: [
          {
            id: "sub-new",
            fullName: "Yangi Nomzod",
            phone: "+998901112233",
            major: "Software Engineering",
            vacancy: { id: "vac-1", title: "Frontend Dev", is_deleted: false },
            created_at: "2026-11-28T10:00:00.000Z",
          },
          {
            id: "sub-legacy",
            fullName: "Eski Nomzod",
            age: "24",
            gender: "male",
            email: "legacy@kokand.uz",
            resume_file: "https://univer-production.up.railway.app/files/abc_cv.pdf",
            phone: "+998909998877",
            major: "Finance",
            vacansy_id: "vac-2",
          },
        ],
      },
    });

    const list = await subscriptionService.getSubscriptions();

    expect(list[0]).toMatchObject({
      id: "sub-new",
      fullName: "Yangi Nomzod",
      phone: "+998901112233",
      major: "Software Engineering",
      vacansy_id: "vac-1",
    });
    expect(list[0].resume_file).toBeUndefined();
    expect(list[0].age).toBeUndefined();
    expect(list[0].gender).toBeUndefined();
    expect(list[0].email).toBeUndefined();

    expect(list[1]).toMatchObject({
      id: "sub-legacy",
      fullName: "Eski Nomzod",
      age: "24",
      gender: "male",
      email: "legacy@kokand.uz",
      resume_file: "abc_cv.pdf",
      vacansy_id: "vac-2",
    });
  });

  it("rejects empty resume_file before making network calls", async () => {
    const getSpy = vi.spyOn(axiosInstance, "get");
    await expect(subscriptionService.downloadResume("  ")).rejects.toThrow(
      "Rezyume fayli nomi topilmadi"
    );
    expect(getSpy).not.toHaveBeenCalled();
  });

  it("unwraps JSON error Blob on downloadResume failure so Uzbek message surfaces cleanly", async () => {
    const headers = new AxiosHeaders();
    const config = { headers };
    const blobPayload = new Blob(
      [JSON.stringify({ statusCode: 400, message: "Noto'g'ri fayl formati" })],
      { type: "application/json" }
    );
    const err = new AxiosError("Bad Request", "ERR_BAD_REQUEST", config, undefined, {
      status: 400,
      statusText: "Bad Request",
      headers,
      config,
      data: blobPayload,
    });
    vi.spyOn(axiosInstance, "get").mockRejectedValueOnce(err);

    await expect(subscriptionService.downloadResume("bad.txt")).rejects.toSatisfy(
      (caught: unknown) =>
        getApiErrorMessage(caught, "Fallback") === "Noto'g'ri fayl formati"
    );
  });
});
