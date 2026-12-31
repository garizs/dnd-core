import {
  IconAlertTriangle, IconArrowBackUp, IconArrowBarToDown, IconArrowForwardUp, IconArrowLeft, IconArrowRight, IconBolt,
  IconBook, IconBookmark, IconBoxAlignTopLeft, IconBrush, IconBucketDroplet, IconBuildingCastle, IconBulb, IconCheck,
  IconChevronDown, IconChevronRight, IconChevronUp, IconCircleDashed, IconClockHour4, IconCloudFog, IconColorPicker,
  IconCopy, IconCrown, IconCube, IconDeviceMobile, IconDeviceTv, IconDice5, IconDoor, IconDownload, IconEraser, IconEye, IconEyeOff,
  IconFilter, IconFlag, IconGrave2, IconGridDots, IconGripVertical, IconHandStop, IconHeart, IconHeartBroken, IconHeartPlus, IconHourglass,
  IconInfinity, IconInfoCircle, IconLink, IconMap2, IconMapPin, IconMapPinCheck, IconMaximize, IconMessageQuestion,
  IconMinus, IconMoon, IconMountain, IconMusic, IconNote, IconPaw, IconPencil, IconPhotoPlus, IconPlayerPlay,
  IconPlayerTrackNext, IconPlus, IconPointer, IconPolygon, IconRectangle, IconRefresh, IconRoute, IconRuler2, IconRun,
  IconSearch, IconShield, IconShieldPlus, IconSparkles, IconStairs, IconStar, IconSun, IconSwords, IconTarget, IconTrash,
  IconTrees, IconTriangle, IconUpload, IconUser, IconUserExclamation, IconUsers, IconUsersPlus, IconWall, IconWand, IconWifiOff, IconWindow, IconX,
} from "@tabler/icons-react";

// Named imports keep the icon package tree-shakeable. This is the only file of the folder
// that knows it: everything else asks for a sign by its meaning.
const signs = {
  pointer: IconPointer, area: IconCircleDashed, ruler: IconRuler2, fog: IconCloudFog, ask: IconMessageQuestion,
  undo: IconArrowBackUp, redo: IconArrowForwardUp, wave: IconUsersPlus, flag: IconFlag, pin: IconMapPin,
  "pin-done": IconMapPinCheck, dice: IconDice5, play: IconPlayerPlay, next: IconPlayerTrackNext, phone: IconDeviceMobile,
  tv: IconDeviceTv, eye: IconEye, "eye-off": IconEyeOff, heal: IconHeartPlus, hurt: IconHeartBroken, heart: IconHeart, temp: IconShieldPlus,
  info: IconInfoCircle, shield: IconShield, swords: IconSwords, grave: IconGrave2, back: IconArrowLeft,
  forward: IconArrowRight, copy: IconCopy, door: IconDoor, window: IconWindow, wall: IconWall, erase: IconEraser,
  cover: IconTrees, grid: IconGridDots, map: IconMap2, paw: IconPaw, plus: IconPlus, minus: IconMinus, photo: IconPhotoPlus,
  search: IconSearch, trash: IconTrash, mountain: IconMountain, route: IconRoute, corner: IconBoxAlignTopLeft,
  book: IconBook, check: IconCheck, close: IconX, clock: IconClockHour4, infinity: IconInfinity, link: IconLink,
  refresh: IconRefresh, run: IconRun, sun: IconSun, moon: IconMoon, light: IconBulb, target: IconTarget, cone: IconTriangle,
  cube: IconCube, user: IconUser, users: IconUsers, sparkles: IconSparkles, bolt: IconBolt, edit: IconPencil,
  wand: IconWand, alert: IconAlertTriangle, music: IconMusic, mark: IconBookmark, note: IconNote, crown: IconCrown,
  lair: IconBuildingCastle, star: IconStar, brush: IconBrush, polygon: IconPolygon, rect: IconRectangle,
  fill: IconBucketDroplet, sample: IconColorPicker, fit: IconMaximize, hand: IconHandStop, down: IconChevronDown,
  up: IconChevronUp, right: IconChevronRight, hourglass: IconHourglass, surprised: IconUserExclamation,
  prone: IconArrowBarToDown, grip: IconGripVertical, filter: IconFilter, stairs: IconStairs, offline: IconWifiOff,
  download: IconDownload, upload: IconUpload,
};

export type SignId = keyof typeof signs;
export const signIds = Object.keys(signs) as readonly SignId[];

/** Decorative and coloured by its surroundings. The control around it supplies the name. */
export function Sign({ id, size, stroke }: { id: SignId; size?: number; stroke?: number }) {
  const Icon = signs[id];
  return <Icon data-sign={id} aria-hidden="true" focusable="false" size={size} stroke={stroke}/>;
}
