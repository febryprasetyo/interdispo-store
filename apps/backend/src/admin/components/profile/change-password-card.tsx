import { Button, Container, Heading, Input, Label, Text } from "@medusajs/ui"
import { FormEvent, useState } from "react"
import { rbacFetch } from "../../lib/admin-access"
import { AdminFeedbackBanner } from "../ui"

/** Self-service password change for the signed-in staff member (Profile page). */
export function ChangePasswordCard() {
  const [current, setCurrent] = useState("")
  const [next, setNext] = useState("")
  const [confirm, setConfirm] = useState("")
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFeedback(null)
    if (next !== confirm) {
      setFeedback({ type: "error", text: "Konfirmasi kata sandi baru tidak sama." })
      return
    }
    setSaving(true)
    try {
      const res = await rbacFetch("/admin/rbac/me/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current_password: current, new_password: next }),
      })
      const body = (await res.json().catch(() => ({}))) as { message?: string }
      if (!res.ok) {
        throw new Error(body.message || "Gagal mengubah kata sandi.")
      }
      setCurrent("")
      setNext("")
      setConfirm("")
      setFeedback({ type: "success", text: "Kata sandi berhasil diganti. Gunakan kata sandi baru saat login berikutnya." })
    } catch (error) {
      setFeedback({
        type: "error",
        text: error instanceof Error ? error.message : "Gagal mengubah kata sandi.",
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Container className="divide-y p-0">
      <div className="px-6 py-4">
        <Heading level="h2">Ubah Kata Sandi</Heading>
        <Text size="small" className="text-ui-fg-subtle mt-1">
          Minimal 10 karakter, kombinasi huruf dan angka. Perubahan tercatat di audit log.
        </Text>
      </div>
      <form className="px-6 py-4 space-y-4" onSubmit={handleSubmit}>
        {feedback ? (
          <AdminFeedbackBanner type={feedback.type} message={feedback.text} onClose={() => setFeedback(null)} />
        ) : null}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="profile-current-password" size="small" weight="plus">
              Kata sandi saat ini
            </Label>
            <Input
              id="profile-current-password"
              type="password"
              autoComplete="current-password"
              required
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="profile-new-password" size="small" weight="plus">
              Kata sandi baru
            </Label>
            <Input
              id="profile-new-password"
              type="password"
              autoComplete="new-password"
              required
              value={next}
              onChange={(e) => setNext(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="profile-confirm-password" size="small" weight="plus">
              Ulangi kata sandi baru
            </Label>
            <Input
              id="profile-confirm-password"
              type="password"
              autoComplete="new-password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </div>
        </div>
        <div className="flex justify-end">
          <Button type="submit" size="small" isLoading={saving}>
            Simpan Kata Sandi
          </Button>
        </div>
      </form>
    </Container>
  )
}
