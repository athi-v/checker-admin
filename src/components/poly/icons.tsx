import SvgIcon, { type SvgIconProps } from '@mui/material/SvgIcon';
import * as L from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

/**
 * Lucide icons, wrapped in MUI's SvgIcon so they take `fontSize`, `color` and `sx`
 * and size with the theme like any MUI icon. Lucide draws with strokes, so fill is off.
 */
function lucide(Icon: LucideIcon, name: string) {
  function Wrapped({ sx, ...props }: SvgIconProps) {
    return (
      <SvgIcon
        component={Icon}
        inheritViewBox
        {...props}
        strokeWidth={1.75}
        sx={[{ fill: 'none' }, ...(Array.isArray(sx) ? sx : [sx])]}
      />
    );
  }
  Wrapped.displayName = `${name}Icon`;
  return Wrapped;
}

// Named after the MUI icons they replaced, so pages only change their import line.
export const AccountBalanceOutlined = lucide(L.Landmark, 'Landmark');
export const AddPhotoAlternateOutlined = lucide(L.ImagePlus, 'ImagePlus');
export const ArrowBack = lucide(L.ArrowLeft, 'ArrowLeft');
export const ArrowDownward = lucide(L.ArrowDown, 'ArrowDown');
export const ArrowForward = lucide(L.ArrowRight, 'ArrowRight');
export const ArrowUpward = lucide(L.ArrowUp, 'ArrowUp');
export const ChatBubbleOutlineOutlined = lucide(L.MessageSquare, 'MessageSquare');
export const Check = lucide(L.Check, 'Check');
export const CheckCircleOutlineOutlined = lucide(L.CircleCheck, 'CircleCheck');
export const ChevronDown = lucide(L.ChevronDown, 'ChevronDown');
export const ChevronLeft = lucide(L.ChevronLeft, 'ChevronLeft');
export const ChevronRight = lucide(L.ChevronRight, 'ChevronRight');
export const Close = lucide(L.X, 'X');
export const ContentCopy = lucide(L.Copy, 'Copy');
export const DarkModeOutlined = lucide(L.Moon, 'Moon');
export const EditOutlined = lucide(L.Pencil, 'Pencil');
export const ErrorOutlineOutlined = lucide(L.CircleAlert, 'CircleAlert');
export const FilterListOff = lucide(L.FilterX, 'FilterX');
export const FlagOutlined = lucide(L.Flag, 'Flag');
export const GppBadOutlined = lucide(L.ShieldX, 'ShieldX');
export const GppGoodOutlined = lucide(L.ShieldCheck, 'ShieldCheck');
export const GppMaybeOutlined = lucide(L.ShieldAlert, 'ShieldAlert');
export const GroupsOutlined = lucide(L.Users, 'Users');
export const HelpOutlineOutlined = lucide(L.CircleHelp, 'CircleHelp');
export const InfoOutlined = lucide(L.Info, 'Info');
export const LightModeOutlined = lucide(L.Sun, 'Sun');
export const Link = lucide(L.Link, 'Link');
export const LocalShippingOutlined = lucide(L.Truck, 'Truck');
export const LoginOutlined = lucide(L.LogIn, 'LogIn');
export const LogoutOutlined = lucide(L.LogOut, 'LogOut');
export const Menu = lucide(L.Menu, 'Menu');
export const PanelLeft = lucide(L.PanelLeft, 'PanelLeft');
export const PaymentsOutlined = lucide(L.Banknote, 'Banknote');
export const PersonAddAltOutlined = lucide(L.UserPlus, 'UserPlus');
export const ReceiptLongOutlined = lucide(L.ReceiptText, 'ReceiptText');
export const Replay = lucide(L.RotateCcw, 'RotateCcw');
export const ReportProblemOutlined = lucide(L.TriangleAlert, 'TriangleAlert');
export const RestartAlt = lucide(L.RotateCcw, 'RotateCcw');
export const Search = lucide(L.Search, 'Search');
export const ShieldOutlined = lucide(L.Shield, 'Shield');
export const SmsOutlined = lucide(L.MessageSquareText, 'MessageSquareText');
export const SpaceDashboardOutlined = lucide(L.LayoutDashboard, 'LayoutDashboard');
export const UnfoldMore = lucide(L.ChevronsUpDown, 'ChevronsUpDown');
export const VerifiedOutlined = lucide(L.BadgeCheck, 'BadgeCheck');
export const ViewAgendaOutlined = lucide(L.Rows3, 'Rows3');
export const VisibilityOffOutlined = lucide(L.EyeOff, 'EyeOff');
export const VisibilityOutlined = lucide(L.Eye, 'Eye');
// Lucide has no brand logos; a chat bubble stands in for WhatsApp.
export const WhatsApp = lucide(L.MessageCircle, 'MessageCircle');

// Admin
export const Inbox = lucide(L.Inbox, 'Inbox');
export const Scale = lucide(L.Scale, 'Scale');
export const ScrollText = lucide(L.ScrollText, 'ScrollText');
export const Merge = lucide(L.GitMerge, 'GitMerge');
export const Plus = lucide(L.Plus, 'Plus');
export const UserCog = lucide(L.UserCog, 'UserCog');
export const Eraser = lucide(L.Eraser, 'Eraser');
export const Database = lucide(L.Database, 'Database');
