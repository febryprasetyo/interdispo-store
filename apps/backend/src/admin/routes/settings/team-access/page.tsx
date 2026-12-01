import { useState } from "react"
import { RoutePermissionGuard } from "../../../components/rbac/route-permission-guard"
import { AuditLogTab } from "../../../components/team-access/audit-log-tab"
import { PermissionEditorPanel } from "../../../components/team-access/permission-editor-panel"
import { StaffListPanel } from "../../../components/team-access/staff-list-panel"
import { useTeamAccess } from "../../../components/team-access/use-team-access"
import {
  AdminFeedbackBanner,
  AdminPageHeader,
  ShieldCheck,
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
    loadAuditLogs,
    handleTogglePermission,
    handleResetToDefault,
    handleSave,
  } = useTeamAccess()

  const openAuditTab = () => {
    setActiveTab("audit")
    void loadAuditLogs()
  }

  return (
    <div className="w-full flex flex-col gap-y-5">
      <AdminPageHeader
        badge="Keamanan & Tata Kelola Staf"
        badgeIcon={<ShieldCheck className="w-4 h-4" />}
        title="Tim & Hak Akses (RBAC)"
        subtitle="Atur Role Utama dan toggle ON/OFF hak akses per modul serta aksi sensitif untuk setiap staf operasional."
        actions={
          <div
            className="inline-flex p-1 rounded-lg"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.14)",
              border: "1px solid rgba(255, 255, 255, 0.24)",
            }}
          >
            <button
              type="button"
              onClick={() => setActiveTab("editor")}
              className="px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer"
              style={
                activeTab === "editor"
                  ? { backgroundColor: "#ffffff", color: "#01244d" }
                  : { color: "#ffffff" }
              }
            >
              Kelola Akses
            </button>
            <button
              type="button"
              onClick={openAuditTab}
              className="px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer"
              style={
                activeTab === "audit"
                  ? { backgroundColor: "#ffffff", color: "#01244d" }
                  : { color: "#ffffff" }
              }
            >
              Audit Log
            </button>
          </div>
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
            />
          </div>
          <div className="xl:col-span-8">
            <PermissionEditorPanel
              selectedUser={selectedUser}
              currentUserId={currentAdmin?.user_id}
              actorIsSuperAdmin={Boolean(currentAdmin?.access.isSuperAdmin)}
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
