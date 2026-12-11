import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { ChangePasswordCard } from "../components/profile/change-password-card"

/** Adds the self-service "Ubah Kata Sandi" card below the Medusa profile details. */
const ProfileChangePasswordWidget = () => <ChangePasswordCard />

export const config = defineWidgetConfig({
  zone: "profile.details.after",
})

export default ProfileChangePasswordWidget
