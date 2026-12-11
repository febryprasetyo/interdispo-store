import { useCallback, useState } from "react"
import { RoutePermissionGuard } from "../../../components/rbac/route-permission-guard"
import { AccountActionDialogs, type AccountDialogKind } from "../../../components/team-access/account-action-dialogs"
import { AuditLogTab } from "../../../components/team-access/audit-log-tab"
import { CreateStaffModal } from "../../../components/team-access/create-staff-modal"
import { CredentialResultModal } from "../../../components/team-access/credential-result-modal"
import { EditStaffModal } from "../../../components/team-access/edit-staff-modal"
import { RoleEditorPanel } from "../../../components/team-access/role-editor-panel"
import { RoleListPanel } from "../../../components/team-access/role-list-panel"
import { StaffUsersTab } from "../../../components/team-access/staff-users-tab"
import { TeamAccessTabs, type TeamAccessTab } from "../../../components/team-access/team-access-tabs"
import type { RbacUserRecord } from "../../../components/team-access/types"
import { useRoleEditor } from "../../../components/team-access/use-role-editor"
import { useStaffAccounts } from "../../../components/team-access/use-staff-accounts"
import { useTeamAccess } from "../../../components/team-access/use-team-access"
import { AdminFeedbackBanner, AdminPageHeader, ShieldCheck } from "../../../components/ui"
import "../../../styles/interdispo-admin.css"

function TeamAccessContent() {
  const team = useTeamAccess()
  const [activeTab, setActiveTab] = useState<TeamAccessTab>("users")
  const [createOpen, setCreateOpen] = useState(false)
  const [editUser, setEditUser] = useState<RbacUserRecord | null>(null)
  const [actionTarget, setActionTarget] = useState<{ user: RbacUserRecord; kind: AccountDialogKind } | null>(null)

  const accounts = useStaffAccounts({ onChanged: team.reloadAll, setFeedback: team.setFeedback })
  const roleEditor = useRoleEditor({ roles: team.roles, onChanged: team.reloadAll, setFeedback: team.setFeedback })

  const changeTab = useCallback(
    (tab: TeamAccessTab) => {
      setActiveTab(tab)
      team.setFeedback(null)
      if (tab === "audit") void team.loadAuditLogs()
    },
    [team]
  )

  return (
    <div className="w-full flex flex-col gap-y-5">
      <AdminPageHeader
        badge="Keamanan & Tata Kelola Staf"
        badgeIcon={<ShieldCheck className="w-4 h-4" />}
        title="Tim & Hak Akses"
        subtitle="Kelola akun staf, role, dan matriks hak akses per menu maupun per aksi sensitif."
      />

      <TeamAccessTabs
        value={activeTab}
        onChange={changeTab}
        userCount={team.users.length}
        roleCount={team.roles.length}
      />

      {team.feedback ? (
        <AdminFeedbackBanner
          type={team.feedback.type}
          message={team.feedback.text}
          onClose={() => team.setFeedback(null)}
        />
      ) : null}

      {activeTab === "users" ? (
        <StaffUsersTab
          users={team.filteredUsers}
          allUsers={team.users}
          roles={team.roles}
          loading={team.loading}
          currentUserId={team.currentAdmin?.user_id}
          actorIsSuperAdmin={team.isSuperAdmin}
          searchQuery={team.searchQuery}
          onSearchChange={team.setSearchQuery}
          roleFilter={team.roleFilter}
          onRoleFilterChange={team.setRoleFilter}
          statusFilter={team.statusFilter}
          onStatusFilterChange={team.setStatusFilter}
          onCreate={team.isSuperAdmin ? () => setCreateOpen(true) : undefined}
          onEdit={setEditUser}
          onAction={(user, kind) => setActionTarget({ user, kind })}
        />
      ) : null}

      {activeTab === "roles" ? (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12 items-start">
          <div className="xl:col-span-4">
            <RoleListPanel
              roles={team.roles}
              loading={team.rolesLoading}
              selectedKey={roleEditor.selectedKey}
              onSelect={roleEditor.setSelectedKey}
              onCreate={team.isSuperAdmin ? roleEditor.startNew : undefined}
            />
          </div>
          <div className="xl:col-span-8">
            <RoleEditorPanel
              role={roleEditor.selectedRole}
              isNew={roleEditor.isNew}
              draft={roleEditor.draft}
              onDraftChange={roleEditor.setDraft}
              onToggle={roleEditor.togglePermission}
              dirty={roleEditor.dirty}
              saving={roleEditor.saving}
              canEdit={team.isSuperAdmin}
              onSave={() => void roleEditor.save()}
              onCancelNew={() => roleEditor.setSelectedKey(null)}
              onDelete={roleEditor.remove}
            />
          </div>
        </div>
      ) : null}

      {activeTab === "audit" ? (
        <AuditLogTab
          logs={team.auditLogs}
          loading={team.logsLoading}
          onRefresh={() => void team.loadAuditLogs()}
          roles={team.roles}
        />
      ) : null}

      <CreateStaffModal
        open={createOpen}
        roles={team.roles}
        busy={accounts.busy}
        onClose={() => setCreateOpen(false)}
        onSubmit={accounts.createStaff}
      />
      <EditStaffModal
        user={editUser}
        roles={team.roles}
        currentUserId={team.currentAdmin?.user_id}
        actorIsSuperAdmin={team.isSuperAdmin}
        superAdminCount={team.superAdminCount}
        busy={accounts.busy}
        onClose={() => setEditUser(null)}
        onSubmit={accounts.updateStaff}
      />
      <AccountActionDialogs
        target={actionTarget}
        busy={accounts.busy}
        onClose={() => setActionTarget(null)}
        onResetPassword={accounts.resetPassword}
        onSetActive={accounts.setAccountActive}
        onDelete={accounts.deleteStaff}
      />
      <CredentialResultModal result={accounts.credentialResult} onClose={accounts.clearCredentialResult} />
    </div>
  )
}

export default function TeamAccessPage() {
  return (
    <RoutePermissionGuard requiredPermission="module.team_access">
      <TeamAccessContent />
    </RoutePermissionGuard>
  )
}
