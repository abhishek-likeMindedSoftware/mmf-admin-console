// @mmf/shared: the building blocks the console and (later) the student portal share. Import from '@mmf/shared' only;
// the folder becomes its own package when the portal starts, and only the import alias changes.

// API
export type {
  ApiResponse,
  Paged,
  IsoDate,
  IsoDateTime,
  Money,
  Segment,
  Region,
  ActorType,
  LookupItem,
} from './api/types';
export * from './api/console-types';
export * from './api/content-types';
export * from './api/data-source-types';
export * from './api/delivery-types';
export * from './api/document-template-types';
export * from './api/settings-types';
export * from './api/overview-types';
export * from './api/attention-types';
export * from './api/report-types';
export {
  type ApiError,
  ClientErrorCodes,
  isApiError,
  type ThrowableApiError,
  toApiError,
  toThrowableApiError,
} from './api/errors';
export { type ApiClient, type ApiClientOptions, createApiClient } from './api/apiClient';
export { type ApiRequest, createAxiosBaseQuery } from './api/axiosBaseQuery';
export { tokenStore } from './auth/tokenStore';

// Errors, formatting, hooks, storage
export { type ErrorMessageMap, useErrorMessage } from './errors/errorMessages';
export { ErrorMessagesProvider } from './errors/ErrorMessagesProvider';
export {
  EASTERN_TIME_ZONE,
  easternToday,
  easternToUtc,
  formatDate,
  formatDateTime,
  formatTypedUsDate,
  isoToUsDate,
  isTime,
  toEasternParts,
  US_DATE_PLACEHOLDER,
  usDateToIso,
} from './format/dates';
export { formatMoney, type MoneyLabel } from './format/money';
export { formatNumber, humanize, initials, sasidEnding } from './format/text';
export { DocumentTitleProvider } from './hooks/DocumentTitleProvider';
export { useDocumentTitle } from './hooks/documentTitle';
export { focusableIn, useFocusTrap } from './hooks/useFocusTrap';
export { useMediaQuery } from './hooks/useMediaQuery';
export { useDebouncedValue } from './hooks/useDebouncedValue';
export { readPreference, writePreference } from './storage/preferences';
export { REASON_MAX, REASON_MIN, type ReasonForm, reasonFormSchema, reasonSchema } from './validation/reason';
export {
  checkForm,
  type FormCheckError,
  type FormEntries,
  type FormValues,
  factsFor,
  factsWithCalculations,
  initialValues,
  isAnswerable,
  NOT_ANSWERED_TYPES,
  progressOf,
  validatedQuestion,
} from './profile/form';
export { answerErrorMessage } from './profile/messages';
export {
  CONFIG_KEYS,
  CONFIG_LIMITS,
  type ConfigContext,
  type ConfigQuestionRef,
  DEFAULT_UPLOAD_TYPES,
  KNOWN_FACTS,
  NO_ANSWER_TYPES,
  normalizeConfig,
  PROFILE_FIELD_TYPES,
  validateConfig,
} from './profile/config';
export {
  type AnswerErrorCode,
  isIsoDate,
  TEXT_LIMITS,
  US_STATES,
  validateAnswer,
  type ValidatedQuestion,
} from './profile/validate';
export {
  calculate,
  calculationReferences,
  calcText,
  convertCalculation,
  evaluateCalculation,
  parseCalculation,
} from './profile/calculate';
export { answerFact, conditionMatches, groupMatches, isRequiredNow, isShown, type RuleFacts } from './profile/rules';

// Components
export { Avatar, type AvatarProps } from './components/Avatar';
export { DateText, type DateTextProps } from './components/DateText';
export { DynamicForm, type DynamicFormProps, type DynamicFormState } from './components/DynamicForm';
export { type DropdownEntry, DropdownMenu, type DropdownMenuProps } from './components/DropdownMenu';
export { EditOffcanvas, type EditOffcanvasProps } from './components/EditOffcanvas';
export { EmptyState, type EmptyStateProps } from './components/EmptyState';
export { ErrorState, type ErrorStateProps } from './components/ErrorState';
export { BusyIndicator, type BusyIndicatorProps } from './components/busy/BusyIndicator';
export { BusyOverlay, type BusyOverlayProps } from './components/busy/BusyOverlay';
export { BusyProvider, type BusyProviderProps } from './components/busy/BusyProvider';
export { type BusyApi, useBusyIndicator } from './components/busy/busyContext';
export { MoneyText, type MoneyTextProps } from './components/MoneyText';
export { type Breadcrumb, PageHeader, type PageHeaderProps } from './components/PageHeader';
export { SectionCard, type SectionCardProps } from './components/SectionCard';
export { ToastProvider } from './components/toast/ToastProvider';
export { type ToastApi, type ToastOptions, type ToastTone, useToast } from './components/toast/toastContext';
export { StatCard, type StatCardProps } from './components/StatCard';
export { PriorityBadge, StatusBadge, type StatusBadgeProps, ToneBadge } from './components/StatusBadge';
export { type BadgeTone, type Priority, statusTone } from './components/statusTones';
export {
  AddressAutocompleteField,
  type AddressAutocompleteFieldProps,
} from './components/forms/AddressAutocompleteField';
export { type LatLngBounds, type LookedUpAddress, addressFromComponents } from './maps/googlePlaces';
export { CheckboxField, type CheckboxFieldProps } from './components/forms/CheckboxField';
export { DateField, type DateFieldProps } from './components/forms/DateField';
export { DateInput, type DateInputProps } from './components/forms/DateInput';
export { CheckboxGroup, type CheckboxGroupProps, type CheckboxOption } from './components/forms/CheckboxGroup';
export { FormAlert, type FormAlertProps } from './components/forms/FormAlert';
export { PasswordField, type PasswordFieldProps } from './components/forms/PasswordField';
export { ReasonField, type ReasonFieldProps } from './components/forms/ReasonField';
export { SubmitButton, type SubmitButtonProps } from './components/forms/SubmitButton';
export { SelectField, type SelectFieldProps, type SelectOption } from './components/forms/SelectField';
export { TextAreaField, type TextAreaFieldProps } from './components/forms/TextAreaField';
export { TextField, type TextFieldProps } from './components/forms/TextField';
