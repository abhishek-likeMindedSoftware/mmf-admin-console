import type {
  ConsoleLookupsDto,
  ConsoleUserDto,
  CreateUserRequest,
  ReasonRequest,
  RoleDto,
  SaveRoleRequest,
  TemporaryPasswordDto,
  UpdateUserRequest,
} from '@mmf/shared';
import { baseApi } from './baseApi';
import { AdminRoutes } from './routes';

/** The Users grid (`DataGrid` resource), refreshed by every change to a user or a role name. */
export const USERS_GRID_RESOURCE = 'users';
const USERS_GRID = { type: 'Grid' as const, id: USERS_GRID_RESOURCE };

/** Security > Users and Roles, and the pick lists the forms use. */
export const adminApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    lookups: build.query<ConsoleLookupsDto, void>({
      query: () => ({ url: AdminRoutes.lookups }),
      providesTags: ['Lookups'],
    }),

    createUser: build.mutation<ConsoleUserDto, CreateUserRequest>({
      query: (body) => ({ url: AdminRoutes.users, method: 'POST', body }),
      invalidatesTags: [USERS_GRID, 'Roles'],
    }),

    updateUser: build.mutation<ConsoleUserDto, { id: string; body: UpdateUserRequest }>({
      query: ({ id, body }) => ({ url: AdminRoutes.user(id), method: 'PUT', body }),
      invalidatesTags: [USERS_GRID, 'Roles'],
    }),

    resetUserPassword: build.mutation<TemporaryPasswordDto, { id: string; body: ReasonRequest }>({
      query: ({ id, body }) => ({ url: AdminRoutes.resetPassword(id), method: 'POST', body }),
      invalidatesTags: [USERS_GRID],
    }),

    roles: build.query<RoleDto[], void>({
      query: () => ({ url: AdminRoutes.roles }),
      providesTags: ['Roles'],
    }),

    createRole: build.mutation<RoleDto, SaveRoleRequest>({
      query: (body) => ({ url: AdminRoutes.roles, method: 'POST', body }),
      invalidatesTags: ['Roles'],
    }),

    updateRole: build.mutation<RoleDto, { key: string; body: SaveRoleRequest }>({
      query: ({ key, body }) => ({ url: AdminRoutes.role(key), method: 'PUT', body }),
      invalidatesTags: ['Roles', USERS_GRID],
    }),
  }),
});

export const {
  useLookupsQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useResetUserPasswordMutation,
  useRolesQuery,
  useCreateRoleMutation,
  useUpdateRoleMutation,
} = adminApi;
