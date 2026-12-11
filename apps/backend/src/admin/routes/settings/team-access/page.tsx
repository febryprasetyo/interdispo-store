import { useCallback, useState } from "react"
import { RoutePermissionGuard } from "../../../components/rbac/route-permission-guard"
import { AccountStatusCard } from "../../../components/team-access/account-status-card"
import { CreateStaffModal } from "../../../components/team-access/create-staff-modal"
import { CredentialResultModal } from "../../../components/team-access/credential-result-modal"
import { useStaffAccounts } from "../../../components/team-access/use-staff-accounts"
import { AuditLogTab } from "../../../components/team-access/audit-log-tab"
import { PermissionEditorPanel } from "../../../components/team-access/permission-editor-panel"
import { StaffListPanel } from "../../../components/team-access/staff-list-panel"
import { useTeamAccess } from "../../../components/team-access/use-team-access"
import {
  AdminFeedbackBanner,
  AdminPageHeader,
  ShieldCheck,
  AdminSegmentedControl,
} from "../../../components/ui"
import "../../../styles/interdispo-admin.css"

function TeamAccessContent() {
  const [activeTab, setActiveTab] = useState<"editor" | "audit">("editor")
  const {
    currentAdmin,
    filteredUsers,
    selectedUser,
    selectedUserId,
    setSelectedUserId,
    superAdminCount,
    presets,
    auditLogs,
    loading,
    logsLoading,
    saving,
    feedback,
    setFeedback,
    searchQuery,
    setSearchQuery,
    roleFilter,
    setRoleFilter,
    draftRole,
    setDraftRole,
    draftOverrides,
    effectiveDraftPermissions,
    reason,
    setReason,
    loadUsers,
    loadAuditLogs,
    handleTogglePermission,
    handleResetToDefault,
    handleSave,
  } = useTeamAccess()

  const [createOpen, setCreateOpen] = useState(false)
  const isSuperAdmin = Boolean(currentAdmin?.access.isSuperAdmin)
  const handleAccountChanged = useCallback(
    async (userId: string) => {
      await loadUsers()
      setSelectedUserId(userId)
    },
    [loadUsers, setSelectedUserId]
  )
  const accounts = useStaffAccounts({
    onChanged: handleAccountChanged,
    setFeedback,
  })

  const openAuditTab = () => {
    setActiveTab("audit")
    void loadAuditLogs()
  }

  return (
    <div className="w-full flex flex-col gap-y-5">
      <AdminPageHeader
        badge="Keamanan & Tata Kelola Staf"
        badgeIcon={<ShieldCheck className="w-4 h-4" />}
        title="Tim & Hak Akses"
        subtitle="Tambah akun staf, kelola status akun, serta atur peran dan hak akses per menu maupun per aksi sensitif."
        actions={
          <AdminSegmentedControl
            label="Tampilan akses tim"
            value={activeTab}
            onChange={(tab) => (tab === "audit" ? openAuditTab() : setActiveTab("editor"))}
            options={[
              { value: "editor", label: "Kelola Akses" },
              { value: "audit", label: "Audit Log" },
            ]}
          />
        }
      />

      {feedback ? (
        <AdminFeedbackBanner
          type={feedback.type}
          message={feedback.text}
          onClose={() => setFeedback(null)}
        />
      ) : null}

      {activeTab === "editor" ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-4">
            <StaffListPanel
              users={filteredUsers}
              selectedUserId={selectedUserId}
              onSelectUser={setSelectedUserId}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              roleFilter={roleFilter}
              onRoleFilterChange={setRoleFilter}
              loading={loading}
              onCreateStaff={isSuperAdmin ? () => setCreateOpen(true) : undefined}
            />
          </div>
          <div className="xl:col-span-8 flex flex-col gap-y-5">
            {selectedUser ? (
              <AccountStatusCard
                user={selectedUser}
                currentUserId={currentAdmin?.user_id}
                actorIsSuperAdmin={isSuperAdmin}
                busy={accounts.busy}
                onResetPassword={accounts.resetPassword}
                onSetActive={accounts.setAccountActive}
              />
            ) : null}
            <PermissionEditorPanel
              selectedUser={selectedUser}
              currentUserId={currentAdmin?.user_id}
              actorIsSuperAdmin={isSuperAdmin}
              superAdminCount={superAdminCount}
              presets={presets}
              draftRole={draftRole}
              onChangeRole={setDraftRole}
              draftOverrides={draftOverrides}
              effectivePermissions={effectiveDraftPermissions}
              onTogglePermission={handleTogglePermission}
              onResetToDefault={handleResetToDefault}
              reason={reason}
              onChangeReason={setReason}
              onSave={handleSave}
              saving={saving}
            />
          </div>
        </div>
      ) : (
        <AuditLogTab
          logs={auditLogs}
          loading={logsLoading}
          onRefresh={() => void loadAuditLogs()}
        />
      )}

      <CreateStaffModal
        open={createOpen}
        busy={accounts.busy}
        onClose={() => setCreateOpen(false)}
        onSubmit={accounts.createStaff}
      />
      <CredentialResultModal
        result={accounts.credentialResult}
        onClose={accounts.clearCredentialResult}
      />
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
