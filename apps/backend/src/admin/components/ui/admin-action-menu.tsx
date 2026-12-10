import { DropdownMenu, IconButton, clx } from "@medusajs/ui"
import type { ReactNode } from "react"
import { EllipsisHorizontal } from "./admin-icons"

export interface AdminActionMenuItem {
  label: string
  icon?: ReactNode
  onClick?: () => void
  href?: string
  external?: boolean
  disabled?: boolean
  danger?: boolean
}

export interface AdminActionMenuGroup {
  actions: AdminActionMenuItem[]
}

export interface AdminActionMenuProps {
  groups: AdminActionMenuGroup[]
  variant?: "transparent" | "primary"
  ariaLabel?: string
  disabled?: boolean
}

/**
 * Medusa-native overflow action menu built on `DropdownMenu`, `IconButton`, and `EllipsisHorizontal`.
 * Stops click propagation so row-level menus inside clickable table rows never trigger row navigation.
 */
export function AdminActionMenu({
  groups,
  variant = "transparent",
  ariaLabel = "Menu aksi",
  disabled = false,
}: AdminActionMenuProps) {
  const nonEmptyGroups = groups.filter((group) => group.actions.length > 0)
  if (nonEmptyGroups.length === 0) return null

  return (
    <DropdownMenu>
      <DropdownMenu.Trigger asChild disabled={disabled}>
        <IconButton
          size="small"
          variant={variant}
          aria-label={ariaLabel}
          disabled={disabled}
          onClick={(e) => e.stopPropagation()}
        >
          <EllipsisHorizontal className="w-4 h-4" />
        </IconButton>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content align="end" onClick={(e) => e.stopPropagation()}>
        {nonEmptyGroups.map((group, groupIdx) => {
          const isLast = groupIdx === nonEmptyGroups.length - 1
          return (
            <DropdownMenu.Group key={`group-${groupIdx}`}>
              {group.actions.map((action, itemIdx) => {
                const itemClass = clx(
                  "flex items-center gap-x-2",
                  action.danger
                    ? "text-ui-fg-error [&_svg]:text-ui-fg-error"
                    : "[&_svg]:text-ui-fg-subtle",
                  {
                    "[&_svg]:text-ui-fg-disabled": action.disabled,
                  }
                )

                if (action.href) {
                  return (
                    <DropdownMenu.Item
                      key={`${action.label}-${itemIdx}`}
                      asChild
                      disabled={action.disabled}
                      className={itemClass}
                    >
                      <a
                        href={action.href}
                        target={action.external ? "_blank" : undefined}
                        rel={action.external ? "noreferrer" : undefined}
                        onClick={(e) => e.stopPropagation()}
                      >
                        {action.icon}
                        <span>{action.label}</span>
                      </a>
                    </DropdownMenu.Item>
                  )
                }

                return (
                  <DropdownMenu.Item
                    key={`${action.label}-${itemIdx}`}
                    disabled={action.disabled}
                    className={itemClass}
                    onClick={(e) => {
                      e.stopPropagation()
                      action.onClick?.()
                    }}
                  >
                    {action.icon}
                    <span>{action.label}</span>
                  </DropdownMenu.Item>
                )
              })}
              {!isLast ? <DropdownMenu.Separator /> : null}
            </DropdownMenu.Group>
          )
        })}
      </DropdownMenu.Content>
    </DropdownMenu>
  )
}
