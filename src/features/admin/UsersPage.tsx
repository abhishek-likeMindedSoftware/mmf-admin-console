import { type ConsoleUserDto, DateText, type InstitutionRef, PageHeader, type RoleDto, StatusBadge } from '@mmf/shared';
import { useMemo, useState } from 'react';
import { USERS_GRID_RESOURCE, useLookupsQuery, useRolesQuery } from '@/api/adminApi';
import { paths } from '@/app/paths';
import { useCan } from '@/auth/useCan';
import { DataGrid, type GridColumn, type GridView } from '@/components/grid';
import { UserOffcanvas } from './UserOffcanvas';

const views: GridView[] = [
  { key: 'all', label: 'All users', state: {} },
  { key: 'active', label: 'Active', state: { filters: [{ field: 'isActive', op: 'in', values: ['true'] }] } },
  { key: 'inactive', label: 'Deactivated', state: { filters: [{ field: 'isActive', op: 'in', values: ['false'] }] } },
  {
    key: 'college',
    label: 'College users',
    state: { filters: [{ field: 'institution.code', op: 'notnull', values: [] }] },
  },
  {
    key: 'never',
    label: 'Never signed in',
    state: { filters: [{ field: 'lastSignInAt', op: 'isnull', values: [] }] },
  },
];

const rowKey = (user: ConsoleUserDto) => user.id;

function userColumns(
  roles: RoleDto[] | undefined,
  institutions: InstitutionRef[] | undefined,
  onEdit: ((user: ConsoleUserDto) => void) | null,
): GridColumn<ConsoleUserDto>[] {
  const columns: GridColumn<ConsoleUserDto>[] = [
    {
      field: 'displayName',
      header: 'User',
      value: (user) => user.displayName,
      render: (user) => (
        <>
          <span className="d-block fw-semibold">{user.displayName}</span>
          <span className="d-block small text-secondary">{user.email}</span>
        </>
      ),
      filter: 'text',
      exportFields: ['displayName', 'email'],
      width: 240,
    },
    {
      field: 'userName',
      header: 'Username',
      value: (user) => user.userName,
      filter: 'text',
      width: 160,
    },
    {
      field: 'phoneNumber',
      header: 'Phone',
      value: (user) => user.phoneNumber ?? '',
      filter: 'text',
      width: 140,
    },
    {
      field: 'roles',
      header: 'Roles',
      value: (user) => user.roles.map((role) => role.name).join(', '),
      valueLabel: (key) => roles?.find((role) => role.key === key)?.name ?? key,
      filter: 'values',
      sortable: false,
    },
    {
      field: 'institution.code',
      header: 'College',
      value: (user) => user.institution?.code ?? null,
      render: (user) => user.institution?.shortName ?? <span className="text-secondary">Every college</span>,
      valueLabel: (code) => institutions?.find((item) => item.code === code)?.shortName ?? code,
      filter: 'values',
      groupable: true,
      exportFields: ['institution.shortName'],
    },
    {
      field: 'isActive',
      header: 'Status',
      value: (user) => String(user.isActive),
      render: (user) => (
        <>
          <StatusBadge status={user.isActive ? 'Active' : 'Inactive'} />
          {user.mustChangePassword && <span className="d-block small text-secondary mt-1">Must set a password</span>}
        </>
      ),
      valueLabel: (value) => (value === 'true' ? 'Active' : 'Inactive'),
      filter: 'values',
      groupable: true,
      exportFields: ['isActive', 'mustChangePassword'],
    },
    {
      field: 'lastSignInAt',
      header: 'Last sign-in',
      value: (user) => user.lastSignInAt,
      render: (user) => <DateText value={user.lastSignInAt} empty="Never" />,
      filter: 'date',
    },
  ];
  if (onEdit) {
    columns.push({
      field: 'actions',
      header: 'Actions',
      sortable: false,
      exportFields: [],
      align: 'end',
      render: (user) => (
        <button
          type="button"
          className="btn btn-outline-primary btn-sm"
          aria-label={`Edit ${user.displayName}`}
          onClick={() => onEdit(user)}
        >
          Edit
        </button>
      ),
    });
  }
  return columns;
}

/** `/admin/users` Users (DHE_CONSOLE_PLAN.md section 11): every console account, with add, edit and reset password. */
export function UsersPage() {
  const roles = useRolesQuery();
  const lookups = useLookupsQuery();
  const allowed = useCan();
  const [editing, setEditing] = useState<ConsoleUserDto | 'new' | null>(null);
  const ready = !!roles.data && !!lookups.data;
  const columns = useMemo(
    () => userColumns(roles.data, lookups.data?.institutions, ready ? setEditing : null),
    [roles.data, lookups.data, ready],
  );

  return (
    <>
      <PageHeader
        title="Users"
        subtitle="Everyone who can sign in to the console, and what their roles let them do."
        breadcrumbs={[{ label: 'Home', to: paths.overview }, { label: 'Users' }]}
        actions={
          <button type="button" className="btn btn-primary" disabled={!ready} onClick={() => setEditing('new')}>
            <i className="bi bi-person-plus me-1" aria-hidden="true" />
            Add user
          </button>
        }
      />
      <DataGrid
        resource={USERS_GRID_RESOURCE}
        label="Console users"
        columns={columns}
        rowKey={rowKey}
        views={views}
        searchPlaceholder="Name, email or role"
        emptyTitle="No users match"
      />
      {editing && roles.data && lookups.data && (
        <UserOffcanvas
          key={editing === 'new' ? 'new' : editing.id}
          user={editing === 'new' ? null : editing}
          roles={roles.data}
          institutions={lookups.data.institutions}
          canGrantSuperAdmin={allowed('roles.manage')}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
