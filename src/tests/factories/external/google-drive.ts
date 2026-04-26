import { http, HttpResponse, type HttpHandler } from "msw";

/**
 * Canonical Google Drive API mock factory.
 *
 * The whiteboard app uses `googleapis/drive/v3` to persist board
 * exports. Tests that touch that pathway can import
 * `googleDriveHandlers()` into their `setupServer(...)` to avoid live
 * HTTP and OAuth.
 *
 * Endpoints covered: files.list, files.get, files.create, files.update,
 * files.delete. Extend as additional call-sites land.
 */

export type MakeDriveFileOptions = {
  id?: string;
  name?: string;
  mimeType?: string;
  parents?: string[];
};

export function makeDriveFile(options: MakeDriveFileOptions = {}) {
  const id = options.id ?? "drivefile_test_canonical";
  return {
    kind: "drive#file",
    id,
    name: options.name ?? "Canonical Board Export.png",
    mimeType: options.mimeType ?? "image/png",
    parents: options.parents ?? ["root"],
    webViewLink: `https://drive.google.com/file/d/${id}/view`,
    webContentLink: `https://drive.google.com/uc?id=${id}&export=download`,
    size: "1024",
    createdTime: new Date().toISOString(),
    modifiedTime: new Date().toISOString(),
  };
}

/**
 * MSW handlers for `www.googleapis.com/drive/v3`. Compose into
 * `setupServer(...)`.
 */
export function googleDriveHandlers(): HttpHandler[] {
  return [
    http.get("https://www.googleapis.com/drive/v3/files", () =>
      HttpResponse.json({
        kind: "drive#fileList",
        files: [makeDriveFile()],
        nextPageToken: undefined,
      }),
    ),
    http.get("https://www.googleapis.com/drive/v3/files/:fileId", ({ params }) =>
      HttpResponse.json(makeDriveFile({ id: String(params.fileId) })),
    ),
    http.post("https://www.googleapis.com/drive/v3/files", async () =>
      HttpResponse.json(makeDriveFile()),
    ),
    http.post("https://www.googleapis.com/upload/drive/v3/files", async () =>
      HttpResponse.json(makeDriveFile()),
    ),
    http.patch(
      "https://www.googleapis.com/drive/v3/files/:fileId",
      async ({ params }) =>
        HttpResponse.json(makeDriveFile({ id: String(params.fileId) })),
    ),
    http.delete("https://www.googleapis.com/drive/v3/files/:fileId", () =>
      HttpResponse.json({}, { status: 204 }),
    ),
  ];
}
