import {
  EmptyState,
  ErrorState,
  LoadingPlaceholder,
  PageHeader,
  type RoleDto,
  SectionCard,
  ToneBadge,
} from '@mmf/shared';
import { useState } from 'react';
import { useRolesQuery } from '@/api/adminApi';
import { paths } from '@/app/paths';
import { allPermissions } from '@/auth/permissions';
import { useCan } from '@/auth/useCan';
import { RoleOffcanvas } from './RoleOffcanvas';

/**
 * `/admin/roles` Roles: what each role lets its users do. A Super Administrator (roles.manage) adds and edits roles;
 * a Program Administrator sees them read only.
 */
export function RolesPage() {
  const roles = useRolesQuery();
  const canManage = useCan()('roles.manage');
  const [editing, setEditing] = useState<RoleDto | 'new' | null>(null);

  return (
    <>
      <PageHeader
        title="Roles"
        subtitle="A role is a set of permissions. Give users roles on the Users page."
        breadcrumbs={[{ label: 'Home', to: paths.overview }, { label: 'Roles' }]}
        actions={
          canManage && (
            <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>
              <i className="bi bi-plus-lg me-1" aria-hidden="true" />
              Add role
            </button>
          )
        }
      />
      <div className="row g-4">
        <div className="col-12">
          <SectionCard title="All roles">
            {roles.isLoading ? (
              <LoadingPlaceholder label="Loading roles" lines={5} />
            ) : roles.error ? (
              <ErrorState error={roles.error} onRetry={() => void roles.refetch()} />
            ) : !roles.data || roles.data.length === 0 ? (
              <EmptyState title="No roles yet" icon="bi-shield-lock" />
            ) : (
              <div className="table-responsive">
                <table className="table align-middle mb-0">
                  <caption className="visually-hidden">Console roles</caption>
                  <thead>
                    <tr>
                      <th scope="col">Role</th>
                      <th scope="col">Who it is for</th>
                      <th scope="col">Permissions</th>
                      <th scope="col">Users</th>
                      <th scope="col">Type</th>
                      <th scope="col">
                        <span className="visually-hidden">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {roles.data.map((role) => {
                      const editable = canManage && !role.isLocked;
                      return (
                        <tr key={role.key}>
                          <td>
                            <span className="d-block fw-semibold">{role.name}</span>
                            <span className="d-block small text-secondary">{role.description}</span>
                          </td>
                          <td>{role.audience === 'Institution' ? 'College users' : 'DHE staff'}</td>
                          <td className="tabular-nums">
                            {role.isLocked ? 'All' : `${role.permissions.length} of ${allPermissions.length}`}
                          </td>
                          <td className="tabular-nums">{role.userCount}</td>
                          <td>
                            {role.isLocked ? (
                              <ToneBadge tone="primary" label="Locked" />
                            ) : role.isSystem ? (
                              <ToneBadge tone="secondary" label="Built in" />
                            ) : (
                              <ToneBadge tone="info" label="Custom" />
                            )}
                          </td>
                          <td className="text-end">
                            <button
                              type="button"
                              className="btn btn-outline-primary btn-sm"
                              aria-label={`${editable ? 'Edit' : 'View'} ${role.name}`}
                              onClick={() => setEditing(role)}
                            >
                              {editable ? 'Edit' : 'View'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>
        </div>
      </div>
      {editing && (
        <RoleOffcanvas
          key={editing === 'new' ? 'new' : editing.key}
          role={editing === 'new' ? null : editing}
          canManage={canManage}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
