import {
  Drawer as RawDrawer,
  Prompt as RawPrompt,
  Select as RawSelect,
} from "@medusajs/ui"
import type { ComponentType, PropsWithChildren, ReactNode } from "react"

export interface MedusaDrawerRootProps extends PropsWithChildren {
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export interface MedusaDrawerCloseProps extends PropsWithChildren {
  asChild?: boolean
}

export interface MedusaDrawerSubProps extends PropsWithChildren {
  className?: string
}

export type MedusaDrawerCompound = ComponentType<MedusaDrawerRootProps> & {
  Content: ComponentType<MedusaDrawerSubProps>
  Header: ComponentType<MedusaDrawerSubProps>
  Title: ComponentType<MedusaDrawerSubProps>
  Description: ComponentType<MedusaDrawerSubProps>
  Body: ComponentType<MedusaDrawerSubProps>
  Footer: ComponentType<MedusaDrawerSubProps>
  Close: ComponentType<MedusaDrawerCloseProps>
}

export interface MedusaPromptRootProps extends PropsWithChildren {
  variant?: "danger" | "confirmation"
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export interface MedusaPromptButtonProps extends PropsWithChildren {
  disabled?: boolean
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void
}

export type MedusaPromptCompound = ComponentType<MedusaPromptRootProps> & {
  Content: ComponentType<MedusaDrawerSubProps>
  Header: ComponentType<MedusaDrawerSubProps>
  Title: ComponentType<MedusaDrawerSubProps>
  Description: ComponentType<MedusaDrawerSubProps>
  Footer: ComponentType<MedusaDrawerSubProps>
  Cancel: ComponentType<MedusaPromptButtonProps>
  Action: ComponentType<MedusaPromptButtonProps>
}

export interface MedusaSelectProps extends PropsWithChildren {
  size?: "base" | "small"
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  disabled?: boolean
}

export interface MedusaSelectTriggerProps extends PropsWithChildren {
  "aria-label"?: string
  className?: string
}

export interface MedusaSelectValueProps {
  placeholder?: ReactNode
}

export interface MedusaSelectItemProps extends PropsWithChildren {
  value: string
  disabled?: boolean
}

export type MedusaSelectCompound = ComponentType<MedusaSelectProps> & {
  Trigger: ComponentType<MedusaSelectTriggerProps>
  Value: ComponentType<MedusaSelectValueProps>
  Content: ComponentType<MedusaDrawerSubProps>
  Item: ComponentType<MedusaSelectItemProps>
}

/**
 * React 18 type-safe aliases for `@medusajs/ui` v4.2 Radix primitives (`Drawer`, `Prompt`, `Select`),
 * whose generated `.d.ts` files omit `children` under `@types/react@18`.
 */
export const MedusaDrawer = RawDrawer as unknown as MedusaDrawerCompound
export const MedusaPrompt = RawPrompt as unknown as MedusaPromptCompound
export const MedusaSelect = RawSelect as unknown as MedusaSelectCompound
