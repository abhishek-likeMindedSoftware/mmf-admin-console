import type { ReportListDto, ReportParams, ReportResultDto } from '@mmf/shared';
import { baseApi } from './baseApi';
import { fetchFile, saveFile } from './fileDownload';
import { ReportRoutes } from './routes';

/** Report figures older than this are fetched again when a report opens (`refetchOnMountOrArgChange`). */
export const REPORT_MAX_AGE_SECONDS = 60;

/** The standard reports. Every console role; the API scopes college users to their college and their three reports. */
export const reportsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    reports: build.query<ReportListDto, void>({
      query: () => ({ url: ReportRoutes.list }),
      providesTags: ['SavedReports'],
    }),
    report: build.query<ReportResultDto, { code: string; params: ReportParams }>({
      query: ({ code, params }) => ({ url: ReportRoutes.report(code), params: { ...params } }),
    }),
  }),
});

export const { useReportsQuery, useReportQuery } = reportsApi;

/** Downloads a report as CSV or Excel with the same filters, saved with the server's file name. The API audits the download. */
export async function downloadReport(code: string, params: ReportParams, format: 'csv' | 'xlsx'): Promise<void> {
  const query = new URLSearchParams(Object.entries(params).filter((entry): entry is [string, string] => !!entry[1]));
  query.set('format', format);
  saveFile(await fetchFile(`${ReportRoutes.report(code)}?${query.toString()}`, `${code}.${format}`));
}
