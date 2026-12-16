import type { DatasetDto, ReportBuilderQuery, ReportBuilderResultDto, SavedReportDto, SaveReportRequest } from '@mmf/shared';
import { baseApi } from './baseApi';
import { postFile, saveFile } from './fileDownload';
import { ReportBuilderRoutes } from './routes';

/** The report builder and saved reports. The API decides which datasets each role may use and scopes college users. */
export const reportBuilderApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    reportDatasets: build.query<DatasetDto[], void>({
      query: () => ({ url: ReportBuilderRoutes.datasets }),
    }),
    /** A run is asked for on demand (the Run button), so it is a mutation and not cached. */
    runReportBuilder: build.mutation<ReportBuilderResultDto, ReportBuilderQuery>({
      query: (body) => ({ url: ReportBuilderRoutes.query, method: 'POST', body }),
    }),
    savedReport: build.query<SavedReportDto, string>({
      query: (id) => ({ url: ReportBuilderRoutes.savedReport(id) }),
      providesTags: (_result, _error, id) => [{ type: 'SavedReports', id }],
    }),
    createSavedReport: build.mutation<SavedReportDto, SaveReportRequest>({
      query: (body) => ({ url: ReportBuilderRoutes.savedReports, method: 'POST', body }),
      invalidatesTags: ['SavedReports'],
    }),
    updateSavedReport: build.mutation<SavedReportDto, { id: string; body: SaveReportRequest }>({
      query: ({ id, body }) => ({ url: ReportBuilderRoutes.savedReport(id), method: 'PUT', body }),
      invalidatesTags: ['SavedReports'],
    }),
    deleteSavedReport: build.mutation<void, string>({
      query: (id) => ({ url: ReportBuilderRoutes.savedReport(id), method: 'DELETE' }),
      invalidatesTags: ['SavedReports'],
    }),
  }),
});

export const {
  useReportDatasetsQuery,
  useRunReportBuilderMutation,
  useSavedReportQuery,
  useCreateSavedReportMutation,
  useUpdateSavedReportMutation,
  useDeleteSavedReportMutation,
} = reportBuilderApi;

/** Downloads a report builder run as CSV or Excel, saved with the server's file name. The API audits the download. */
export async function downloadReportBuilder(query: ReportBuilderQuery, format: 'csv' | 'xlsx'): Promise<void> {
  saveFile(await postFile(`${ReportBuilderRoutes.query}?format=${format}`, query, `report.${format}`));
}
