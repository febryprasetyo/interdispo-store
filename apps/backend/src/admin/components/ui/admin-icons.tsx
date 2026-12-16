import {
  ArchiveBox as RawArchiveBox,
  ArrowDownTray as RawArrowDownTray,
  ArrowLeft as RawArrowLeft,
  ArrowPath as RawArrowPath,
  ArrowUpRightOnBox as RawArrowUpRightOnBox,
  ArrowUturnLeft as RawArrowUturnLeft,
  BellAlert as RawBellAlert,
  BuildingStorefront as RawBuildingStorefront,
  ChatBubbleLeftRight as RawChatBubbleLeftRight,
  CheckCircleSolid as RawCheckCircleSolid,
  ChevronDownMini as RawChevronDownMini,
  ChevronUpMini as RawChevronUpMini,
  ClockSolid as RawClockSolid,
  CreditCard as RawCreditCard,
  CubeSolid as RawCubeSolid,
  DocumentText as RawDocumentText,
  EllipsisHorizontal as RawEllipsisHorizontal,
  ExclamationCircle as RawExclamationCircle,
  ExclamationCircleSolid as RawExclamationCircleSolid,
  Eye as RawEye,
  GlobeEurope as RawGlobeEurope,
  InformationCircle as RawInformationCircle,
  Key as RawKey,
  ListCheckbox as RawListCheckbox,
  LockClosedSolid as RawLockClosedSolid,
  LockOpenSolid as RawLockOpenSolid,
  MagnifyingGlass as RawMagnifyingGlass,
  MapPin as RawMapPin,
  MediaPlay as RawMediaPlay,
  PencilSquare as RawPencilSquare,
  Plus as RawPlus,
  ShieldCheck as RawShieldCheck,
  Tag as RawTag,
  Trash as RawTrash,
  TruckFast as RawTruckFast,
  Users as RawUsers,
  XMark as RawXMark,
} from "@medusajs/icons"
import type { ComponentType } from "react"

export type AdminIconComponent = ComponentType<{ className?: string }>

/* ---------- Typed Wrappers for @medusajs/icons ---------- */

export const ArchiveBox = RawArchiveBox as unknown as AdminIconComponent
export const ArrowDownTray = RawArrowDownTray as unknown as AdminIconComponent
export const ArrowLeft = RawArrowLeft as unknown as AdminIconComponent
export const ArrowPath = RawArrowPath as unknown as AdminIconComponent
export const ArrowUpRightOnBox = RawArrowUpRightOnBox as unknown as AdminIconComponent
export const ArrowUturnLeft = RawArrowUturnLeft as unknown as AdminIconComponent
export const BellAlert = RawBellAlert as unknown as AdminIconComponent
export const BuildingStorefront = RawBuildingStorefront as unknown as AdminIconComponent
export const ChatBubbleLeftRight = RawChatBubbleLeftRight as unknown as AdminIconComponent
export const CheckCircleSolid = RawCheckCircleSolid as unknown as AdminIconComponent
export const ChevronDownMini = RawChevronDownMini as unknown as AdminIconComponent
export const ChevronUpMini = RawChevronUpMini as unknown as AdminIconComponent
export const ClockSolid = RawClockSolid as unknown as AdminIconComponent
export const CreditCard = RawCreditCard as unknown as AdminIconComponent
export const CubeSolid = RawCubeSolid as unknown as AdminIconComponent
export const DocumentText = RawDocumentText as unknown as AdminIconComponent
export const EllipsisHorizontal = RawEllipsisHorizontal as unknown as AdminIconComponent
export const ExclamationCircle = RawExclamationCircle as unknown as AdminIconComponent
export const ExclamationCircleSolid = RawExclamationCircleSolid as unknown as AdminIconComponent
export const Eye = RawEye as unknown as AdminIconComponent
export const GlobeEurope = RawGlobeEurope as unknown as AdminIconComponent
export const InformationCircle = RawInformationCircle as unknown as AdminIconComponent
export const Key = RawKey as unknown as AdminIconComponent
export const ListCheckbox = RawListCheckbox as unknown as AdminIconComponent
export const LockClosedSolid = RawLockClosedSolid as unknown as AdminIconComponent
export const LockOpenSolid = RawLockOpenSolid as unknown as AdminIconComponent
export const MagnifyingGlass = RawMagnifyingGlass as unknown as AdminIconComponent
export const MapPin = RawMapPin as unknown as AdminIconComponent
export const MediaPlay = RawMediaPlay as unknown as AdminIconComponent
export const PencilSquare = RawPencilSquare as unknown as AdminIconComponent
export const Plus = RawPlus as unknown as AdminIconComponent
export const ShieldCheck = RawShieldCheck as unknown as AdminIconComponent
export const Tag = RawTag as unknown as AdminIconComponent
export const Trash = RawTrash as unknown as AdminIconComponent
export const TruckFast = RawTruckFast as unknown as AdminIconComponent
export const Users = RawUsers as unknown as AdminIconComponent
export const XMark = RawXMark as unknown as AdminIconComponent

/* ---------- Reusable Inline Clinical SVG Icons ---------- */

export interface SvgIconProps {
  className?: string
}

export const PlusIcon = ({ className = "w-4 h-4" }: SvgIconProps) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
)

export const SearchIcon = ({ className = "w-4 h-4" }: SvgIconProps) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </svg>
)

export const RefreshIcon = ({ className = "w-4 h-4" }: SvgIconProps) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 12a9 9 0 1 1-2.64-6.36" />
    <polyline points="21 3 21 9 15 9" />
  </svg>
)

export const TrashIcon = ({ className = "w-4 h-4" }: SvgIconProps) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 6h18" />
    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
  </svg>
)

export const EditIcon = ({ className = "w-3.5 h-3.5" }: SvgIconProps) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
    <path d="m15 5 4 4" />
  </svg>
)

export const SpinnerIcon = ({ className = "w-4 h-4 animate-spin" }: SvgIconProps) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
    <path className="opacity-85" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
  </svg>
)

export const ArrowLeftIcon = ({ className = "w-4 h-4" }: SvgIconProps) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m12 19-7-7 7-7" />
    <path d="M19 12H5" />
  </svg>
)

export const UploadCloudIcon = ({ className = "w-7 h-7" }: SvgIconProps) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
    <path d="M12 12v9" />
    <path d="m16 16-4-4-4 4" />
  </svg>
)

export const CheckCircleIcon = ({ className = "w-4 h-4" }: SvgIconProps) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10" />
    <path d="m9 12 2 2 4-4" />
  </svg>
)

export const AlertCircleIcon = ({ className = "w-4 h-4" }: SvgIconProps) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="8" x2="12" y2="12" />
    <line x1="12" y1="16" x2="12.01" y2="16" />
  </svg>
)

export const StarIcon = ({
  className = "w-3.5 h-3.5",
  filled = false,
}: SvgIconProps & { filled?: boolean }) => (
  <svg className={className} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
)

export const ShieldCheckIcon = ({ className = "w-4 h-4" }: SvgIconProps) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
)

export const ImageFallbackIcon = ({ className = "w-5 h-5" }: SvgIconProps) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <circle cx="8.5" cy="8.5" r="1.5" />
    <path d="m21 15-5-5L5 21" />
  </svg>
)

export const DownloadIcon = ({ className = "w-4 h-4" }: SvgIconProps) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>
)
